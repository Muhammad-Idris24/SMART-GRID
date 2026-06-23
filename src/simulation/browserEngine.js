import { cloneSnapshot, createInitialGrid, findEdge, findNode, NODE_TYPES } from '../../server/simulation/gridModel.js'
import { GridAdvisor } from '../../server/simulation/aiAdvisor.js'
import { createScoreState, recordResponse, updateScore } from '../../server/simulation/scoring.js'
import { ScenarioEngine } from '../../server/simulation/scenarios.js'

const STEP_SECONDS = 1.5

export class BrowserSimulationEngine {
  constructor() {
    this.listeners = new Set()
    this.timer = null
    this.demoTimer = null
    this.demoRunning = false
    this.demoStep = 0
    this.grid = createInitialGrid()
    this.scoreState = createScoreState()
    this.scenarios = new ScenarioEngine(this.grid)
    this.advisor = new GridAdvisor()
    this.recalculate()
  }

  subscribe(listener) {
    this.listeners.add(listener)
    listener(this.snapshot())
    return () => this.listeners.delete(listener)
  }

  start() {
    if (this.timer) return
    this.timer = window.setInterval(() => this.step(), STEP_SECONDS * 1000)
  }

  stop() {
    window.clearInterval(this.timer)
    window.clearInterval(this.demoTimer)
    this.timer = null
    this.demoTimer = null
    this.demoRunning = false
  }

  reset() {
    this.stop()
    this.grid = createInitialGrid()
    this.scoreState = createScoreState()
    this.scenarios = new ScenarioEngine(this.grid)
    this.demoStep = 0
    this.recalculate()
    this.start()
    this.emit()
  }

  snapshot() {
    const snapshot = cloneSnapshot(this.grid)
    snapshot.recommendations = this.advisor.analyze(snapshot)
    snapshot.scenarios = this.scenarios.list()
    snapshot.demoRunning = this.demoRunning
    snapshot.runtime = 'browser'
    return snapshot
  }

  step() {
    this.grid.tick += 1
    this.grid.elapsedSeconds = Number((this.grid.elapsedSeconds + STEP_SECONDS).toFixed(1))
    this.applyDemandCurve()
    this.applyRenewableVariability()
    this.recalculate()
    this.scenarios.maybeTriggerAutomatic()
    this.applyCascadingFailures()
    this.recalculate()
    updateScore(this.scoreState, this.grid)
    this.emit()
  }

  applyAction(action) {
    const normalized = { ...action, atSeconds: this.grid.elapsedSeconds, tick: this.grid.tick }

    switch (action.type) {
      case 'toggle_line': {
        const edge = findEdge(this.grid, action.edgeId)
        if (!edge) throw new Error('Line not found')
        edge.enabled = typeof action.enabled === 'boolean' ? action.enabled : !edge.enabled
        if (edge.enabled) edge.failed = false
        break
      }
      case 'shed_load': {
        const node = findNode(this.grid, action.nodeId)
        if (!node || node.type !== NODE_TYPES.LOAD) throw new Error('Load not found')
        node.shed = true
        break
      }
      case 'restore_load': {
        const node = findNode(this.grid, action.nodeId)
        if (!node || node.type !== NODE_TYPES.LOAD) throw new Error('Load not found')
        node.shed = false
        break
      }
      case 'activate_backup': {
        const node = findNode(this.grid, action.nodeId ?? 'gen-backup')
        if (!node || !node.backup) throw new Error('Backup generator not found')
        node.online = true
        node.outputMw = action.outputMw ? Number(action.outputMw) : node.capacityMw
        break
      }
      case 'prioritize_hospital': {
        const industrial = findNode(this.grid, 'load-ind')
        const hospitalEdges = this.grid.edges.filter((edge) => edge.to === 'load-hospital' || edge.from === 'load-hospital')
        if (industrial) industrial.shed = true
        for (const edge of hospitalEdges) {
          edge.enabled = true
          edge.failed = false
        }
        break
      }
      case 'set_generator': {
        const node = findNode(this.grid, action.nodeId)
        if (!node || node.type !== NODE_TYPES.GENERATOR) throw new Error('Generator not found')
        node.online = action.outputMw > 0
        node.outputMw = clamp(Number(action.outputMw), node.minOutputMw ?? 0, node.capacityMw)
        break
      }
      case 'reset':
        this.reset()
        return this.snapshot()
      default:
        throw new Error(`Unsupported action: ${action.type}`)
    }

    const responseSeconds = this.scenarios.markResolvedByAction(action)
    if (responseSeconds !== null) recordResponse(this.scoreState, responseSeconds)

    this.grid.actionLog.unshift({
      ...normalized,
      label: action.label ?? labelAction(action)
    })
    this.grid.actionLog = this.grid.actionLog.slice(0, 30)
    this.recalculate()
    updateScore(this.scoreState, this.grid)
    this.emit()
    return this.snapshot()
  }

  triggerScenario(id) {
    const event = this.scenarios.trigger(id, 'manual')
    this.recalculate()
    this.emit()
    return event
  }

  setDemoMode(enabled) {
    this.demoRunning = Boolean(enabled)
    window.clearInterval(this.demoTimer)
    this.demoTimer = null
    this.demoStep = 0

    if (this.demoRunning) {
      this.triggerScenario('transformer_failure')
      this.demoTimer = window.setInterval(() => this.advanceDemoScript(), 4500)
    }

    this.emit()
  }

  advanceDemoScript() {
    const script = [
      () => this.applyAction({ type: 'activate_backup', nodeId: 'gen-backup', label: 'Demo: dispatch backup turbine' }),
      () => this.applyAction({ type: 'prioritize_hospital', label: 'Demo: prioritize hospital service' }),
      () => this.applyAction({ type: 'shed_load', nodeId: 'load-ind', label: 'Demo: shed industrial load' }),
      () => this.triggerScenario('renewable_drop'),
      () => this.applyAction({ type: 'restore_load', nodeId: 'load-ind', label: 'Demo: restore industrial load after stabilization' })
    ]

    if (this.demoStep >= script.length) {
      this.setDemoMode(false)
      return
    }

    script[this.demoStep]()
    this.demoStep += 1
  }

  applyDemandCurve() {
    for (const node of this.grid.nodes) {
      if (node.type !== NODE_TYPES.LOAD) continue
      const wave = Math.sin((this.grid.tick / 18) + node.priority) * 0.055
      node.demandMw = Math.max(0, Number((node.baseDemandMw * (1 + wave)).toFixed(1)))
    }
  }

  applyRenewableVariability() {
    const solar = findNode(this.grid, 'gen-solar')
    if (!solar || !solar.online) return
    const cloudCycle = 0.82 + Math.sin(this.grid.tick / 5) * 0.12 + (Math.random() - 0.5) * solar.variability
    solar.outputMw = clamp(Number((solar.capacityMw * cloudCycle).toFixed(1)), 0, solar.capacityMw)
  }

  recalculate() {
    const activeEdges = this.grid.edges.filter((edge) => edge.enabled && !edge.failed)
    const generators = this.grid.nodes.filter((node) => node.type === NODE_TYPES.GENERATOR && node.online)
    const loads = this.grid.nodes.filter((node) => node.type === NODE_TYPES.LOAD && node.online)
    const adjacency = buildAdjacency(this.grid.nodes, activeEdges)

    for (const edge of this.grid.edges) {
      edge.flowMw = 0
      edge.loadingPct = 0
      edge.status = edge.failed ? 'failed' : edge.enabled ? 'stable' : 'offline'
    }

    for (const load of loads) {
      load.servedMw = 0
      load.status = load.shed ? 'shed' : 'stable'
    }

    const availableGeneration = generators.reduce((sum, node) => sum + node.outputMw, 0)
    const totalDemand = loads.reduce((sum, node) => sum + effectiveDemand(node), 0)
    const supplyRatio = totalDemand > 0 ? Math.min(1, availableGeneration / totalDemand) : 1
    const sortedLoads = loads.slice().sort((a, b) => a.priority - b.priority)
    let remainingGeneration = availableGeneration

    for (const load of sortedLoads) {
      const requested = effectiveDemand(load)
      const candidate = Math.min(requested * supplyRatio, remainingGeneration)
      const path = findBestPath(adjacency, generators, load.id)

      if (!path || requested <= 0 || candidate <= 0) {
        load.servedMw = 0
        load.status = load.shed ? 'shed' : 'failed'
        continue
      }

      const pathCapacity = path.edges.reduce((min, edge) => Math.min(min, edge.capacityMw * 1.18 - edge.flowMw), Infinity)
      const served = clamp(candidate, 0, Math.max(0, pathCapacity))
      load.servedMw = Number(served.toFixed(1))
      load.status = load.servedMw >= requested * 0.98 ? 'stable' : load.servedMw > 0 ? 'stressed' : 'failed'
      remainingGeneration -= served

      for (const edge of path.edges) {
        edge.flowMw = Number((edge.flowMw + served).toFixed(1))
      }
    }

    let overloadedLines = 0
    for (const edge of this.grid.edges) {
      if (!edge.enabled || edge.failed) continue
      edge.loadingPct = edge.capacityMw > 0 ? (edge.flowMw / edge.capacityMw) * 100 : 0
      if (edge.loadingPct >= 108) {
        edge.status = 'overloaded'
        overloadedLines += 1
      } else if (edge.loadingPct >= 82) {
        edge.status = 'stressed'
      } else {
        edge.status = 'stable'
      }
    }

    const servedDemand = loads.reduce((sum, node) => sum + node.servedMw, 0)
    const shedMw = loads.reduce((sum, node) => sum + (node.shed ? node.baseDemandMw : 0), 0)
    const outageMw = Math.max(0, totalDemand - servedDemand)
    const reserveMarginMw = availableGeneration - totalDemand
    const frequencyHz = clamp(60 + reserveMarginMw * 0.006 - overloadedLines * 0.035 - outageMw * 0.004, 58.7, 60.18)
    const sustainability = calculateSustainability(generators, loads)

    this.grid.frequencyHz = Number(frequencyHz.toFixed(2))
    this.grid.metrics = {
      ...this.grid.metrics,
      totalGenerationMw: Number(availableGeneration.toFixed(1)),
      totalDemandMw: Number(totalDemand.toFixed(1)),
      servedDemandMw: Number(servedDemand.toFixed(1)),
      reserveMarginMw: Number(reserveMarginMw.toFixed(1)),
      outageMw: Number(outageMw.toFixed(1)),
      overloadedLines,
      failedLines: this.grid.edges.filter((edge) => edge.failed).length,
      shedMw: Number(shedMw.toFixed(1)),
      ...sustainability
    }

    this.grid.alertLevel = outageMw > 15 || overloadedLines > 0 || frequencyHz < 59.8
      ? 'failure'
      : reserveMarginMw < 15 || frequencyHz < 59.92
        ? 'stressed'
        : 'stable'
  }

  applyCascadingFailures() {
    for (const edge of this.grid.edges) {
      if (edge.status !== 'overloaded') continue
      if (edge.from.startsWith('gen-') || edge.to.startsWith('gen-')) continue
      const overloadSeverity = edge.loadingPct - 100
      if (overloadSeverity < 18) continue
      const tripChance = Math.min(0.16, overloadSeverity / 320)
      if (Math.random() < tripChance) {
        edge.failed = true
        edge.enabled = false
        this.grid.scenarioLog.unshift({
          id: 'cascade_trip',
          name: 'Cascading Line Trip',
          source: 'protection relay',
          tick: this.grid.tick,
          atSeconds: this.grid.elapsedSeconds,
          message: `${edge.id} tripped after sustained overload.`
        })
      }
    }
  }

  emit() {
    const snapshot = this.snapshot()
    for (const listener of this.listeners) listener(snapshot)
  }
}

function effectiveDemand(node) {
  if (node.shed) return node.critical ? node.demandMw * 0.65 : 0
  return node.demandMw
}

function buildAdjacency(nodes, edges) {
  const adjacency = new Map(nodes.map((node) => [node.id, []]))
  for (const edge of edges) {
    adjacency.get(edge.from)?.push({ nodeId: edge.to, edge })
    adjacency.get(edge.to)?.push({ nodeId: edge.from, edge })
  }
  return adjacency
}

function findBestPath(adjacency, generators, targetId) {
  const generatorIds = new Set(generators.map((node) => node.id))
  const queue = [...generatorIds].map((id) => ({ id, path: [] }))
  const visited = new Set(generatorIds)
  let best = null

  while (queue.length) {
    const current = queue.shift()
    if (current.id === targetId) {
      const bottleneck = current.path.reduce((min, edge) => Math.min(min, edge.capacityMw - edge.flowMw), Infinity)
      if (!best || bottleneck > best.bottleneck) best = { edges: current.path, bottleneck }
      continue
    }

    for (const next of adjacency.get(current.id) ?? []) {
      const visitKey = `${next.nodeId}:${current.path.map((edge) => edge.id).join(',')}`
      if (visited.has(visitKey) || current.path.includes(next.edge)) continue
      visited.add(visitKey)
      queue.push({ id: next.nodeId, path: [...current.path, next.edge] })
    }
  }

  return best
}

function labelAction(action) {
  const labels = {
    toggle_line: `Toggled ${action.edgeId}`,
    shed_load: `Shed ${action.nodeId}`,
    restore_load: `Restored ${action.nodeId}`,
    activate_backup: 'Activated backup turbine',
    prioritize_hospital: 'Prioritized hospital service',
    set_generator: `Set ${action.nodeId} output`
  }
  return labels[action.type] ?? action.type
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function calculateSustainability(generators, loads) {
  const totalGenerationMw = generators.reduce((sum, node) => sum + node.outputMw, 0)
  const renewableMw = generators
    .filter((node) => node.renewable)
    .reduce((sum, node) => sum + node.outputMw, 0)
  const weightedCarbon = generators.reduce((sum, node) => {
    const factor = node.renewable ? 45 : node.backup ? 680 : 420
    return sum + node.outputMw * factor
  }, 0)
  const criticalOutage = loads
    .filter((node) => node.critical)
    .reduce((sum, node) => sum + Math.max(0, effectiveDemand(node) - node.servedMw), 0)
  const carbonIntensityKgMwh = totalGenerationMw > 0 ? weightedCarbon / totalGenerationMw : 0

  return {
    renewableSharePct: totalGenerationMw > 0 ? Number(((renewableMw / totalGenerationMw) * 100).toFixed(1)) : 0,
    carbonIntensityKgMwh: Number(carbonIntensityKgMwh.toFixed(0)),
    emissionsKgCo2: Number((weightedCarbon * (STEP_SECONDS / 3600)).toFixed(1)),
    unservedCriticalMw: Number(criticalOutage.toFixed(1))
  }
}
