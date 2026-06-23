import { useGridStore } from '../store/useGridStore'
import { buildLearningModel } from '../lib/learning'
import { buildCompetitionReadiness, buildLabReport, buildTutorPrompt } from '../lib/competition'

const scenarioOrder = ['transformer_failure', 'renewable_drop', 'demand_spike', 'hospital_priority']

export default function ControlPanel() {
  const snapshot = useGridStore((state) => state.snapshot)
  const selectedNodeId = useGridStore((state) => state.selectedNodeId)
  const selectedLineId = useGridStore((state) => state.selectedLineId)
  const applyAction = useGridStore((state) => state.applyAction)
  const triggerScenario = useGridStore((state) => state.triggerScenario)
  const setDemoMode = useGridStore((state) => state.setDemoMode)
  const reset = useGridStore((state) => state.reset)

  if (!snapshot) {
    return (
      <div className="h-full p-5 text-sm text-slate-300">
        Waiting for simulation state from the engine...
      </div>
    )
  }

  const nodes = snapshot.nodes ?? []
  const edges = snapshot.edges ?? []
  const metrics = snapshot.metrics
  const loads = nodes.filter((node) => node.type === 'load')
  const backup = nodes.find((node) => node.id === 'gen-backup')
  const selectedNode = nodes.find((node) => node.id === selectedNodeId)
  const selectedLine = edges.find((edge) => edge.id === selectedLineId)
  const learning = buildLearningModel(snapshot)
  const rubric = buildCompetitionReadiness(snapshot, learning)
  const tutor = buildTutorPrompt(snapshot)
  const scenarios = scenarioOrder
    .map((id) => snapshot.scenarios?.find((scenario) => scenario.id === id))
    .filter(Boolean)

  return (
    <div className="h-full overflow-y-auto p-5 space-y-5">
      <section className="rounded-md border border-cyan-400/20 bg-cyan-950/20 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-300">Demo Storyline</div>
            <h2 className="mt-1 text-base font-black text-slate-50">{learning.demoBeat}</h2>
          </div>
          <span className="rounded border border-emerald-400/20 bg-emerald-400/10 px-2 py-1 text-xs font-black text-emerald-100">
            {learning.grade}
          </span>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-300">{learning.debrief}</p>
      </section>

      <section className="rounded-md border border-emerald-400/20 bg-emerald-950/10 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-300">EEE Learning Outcomes</div>
            <h2 className="mt-1 text-sm font-black text-slate-50">What this scenario teaches</h2>
          </div>
          <span className="rounded border border-cyan-400/20 bg-cyan-400/10 px-2 py-1 text-[11px] font-bold text-cyan-100">
            Degree Lab
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {learning.concepts.map((concept) => (
            <ConceptChip key={concept.code} concept={concept} />
          ))}
        </div>
      </section>

      <section className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-cyan-100">Competition Readiness</h2>
            <p className="mt-1 text-xs text-slate-400">Mapped to the IEEE judging rubric.</p>
          </div>
          <button
            className="control-button bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25"
            onClick={() => downloadLabReport(snapshot, learning)}
          >
            Export Evidence
          </button>
        </div>
        <div className="mt-3 space-y-2">
          {rubric.map((item) => (
            <RubricRow key={item.label} item={item} />
          ))}
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <Metric label="Generation" value={`${Math.round(metrics.totalGenerationMw)} MW`} />
        <Metric label="Demand" value={`${Math.round(metrics.totalDemandMw)} MW`} />
        <Metric label="Served" value={`${Math.round(metrics.servedDemandMw)} MW`} />
        <Metric label="Outage" value={`${Math.round(metrics.outageMw)} MW`} tone={metrics.outageMw > 0 ? 'text-rose-300' : 'text-emerald-300'} />
        <Metric label="Hospital" value={`${Math.round(metrics.criticalLoadServedPct ?? metrics.hospitalUptimePct ?? 100)}%`} tone={(metrics.criticalLoadServedPct ?? 100) >= 98 ? 'text-emerald-300' : 'text-rose-300'} />
        <Metric label="Blackout Ticks" value={metrics.blackoutCount ?? 0} tone={(metrics.blackoutCount ?? 0) > 0 ? 'text-amber-300' : 'text-cyan-100'} />
        <Metric label="Renewables" value={`${Math.round(metrics.renewableSharePct ?? 0)}%`} tone="text-emerald-300" />
        <Metric label="Carbon" value={`${Math.round(metrics.carbonIntensityKgMwh ?? 0)}`} tone={(metrics.carbonIntensityKgMwh ?? 0) > 500 ? 'text-amber-300' : 'text-cyan-100'} />
      </section>

      <section className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-4">
        <h2 className="text-sm font-bold text-cyan-100">Decision Quality</h2>
        <p className="mt-1 text-xs leading-5 text-slate-400">{learning.quality.summary}</p>
        <div className="mt-3 space-y-3">
          <MiniMeter label="Resilience" value={learning.quality.resilience} tone="bg-emerald-400" />
          <MiniMeter label="Efficiency" value={learning.quality.efficiency} tone="bg-cyan-400" />
          <MiniMeter label="Learning Gain" value={learning.quality.learningGain} tone="bg-amber-400" />
        </div>
      </section>

      <section className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-cyan-100">Operator Console</h2>
            <p className="mt-1 text-xs text-slate-400">Survive the crisis while keeping critical load energized.</p>
          </div>
          <span className={`rounded px-2 py-1 text-[11px] font-bold uppercase ${alertClass(snapshot.alertLevel)}`}>
            {snapshot.alertLevel}
          </span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button className="control-button bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25" onClick={() => triggerScenario('transformer_failure')}>
            Start Crisis
          </button>
          <button className="control-button bg-slate-800 text-slate-100 hover:bg-slate-700" onClick={() => reset()}>
            Reset
          </button>
          <button className="control-button bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25" onClick={() => applyAction({ type: 'activate_backup', nodeId: 'gen-backup' })}>
            {backup?.online ? 'Backup Online' : 'Activate Backup'}
          </button>
          <button className="control-button bg-rose-500/15 text-rose-100 hover:bg-rose-500/25" onClick={() => applyAction({ type: 'prioritize_hospital' })}>
            Prioritize Hospital
          </button>
          <button className="control-button bg-amber-500/15 text-amber-100 hover:bg-amber-500/25" onClick={() => setDemoMode(!snapshot.demoRunning)}>
            {snapshot.demoRunning ? 'Stop Demo' : 'Auto Demo'}
          </button>
        </div>
      </section>

      <section className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-4">
        <h2 className="text-sm font-bold text-cyan-100">Learning Feedback</h2>
        <div className="mt-3 rounded border border-slate-700 bg-slate-950/60 p-3">
          <div className="text-xs font-bold text-emerald-300">{learning.teachingMoment.title}</div>
          <p className="mt-1 text-xs leading-5 text-slate-400">{learning.teachingMoment.text}</p>
        </div>
        <div className="mt-3 space-y-2">
          {learning.objectives.map((objective) => (
            <div key={objective.label} className="flex items-center justify-between gap-3 text-xs">
              <span className="text-slate-300">{objective.label}</span>
              <span className={`font-bold ${objective.complete ? 'text-emerald-300' : objective.urgent ? 'text-rose-300' : 'text-amber-300'}`}>
                {objective.complete ? 'Met' : objective.urgent ? 'Urgent' : 'Watch'}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-md border border-amber-400/20 bg-amber-950/10 p-4">
        <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300">Adaptive Tutor Checkpoint</div>
        <h2 className="mt-2 text-sm font-black text-slate-50">{tutor.question}</h2>
        <div className="mt-3 rounded border border-slate-700 bg-slate-950/60 p-3">
          <div className="text-xs font-bold text-amber-200">Expected answer</div>
          <p className="mt-1 text-xs leading-5 text-slate-300">{tutor.answer}</p>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-400">{tutor.explanation}</p>
      </section>

      <section className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-4">
        <h2 className="text-sm font-bold text-cyan-100">Crisis Scenarios</h2>
        <div className="mt-3 space-y-2">
          {scenarios.map((scenario) => (
            <button
              key={scenario.id}
              onClick={() => triggerScenario(scenario.id)}
              className="w-full rounded border border-slate-700 bg-slate-950/60 px-3 py-2 text-left transition hover:border-cyan-400/50 hover:bg-cyan-950/30"
            >
              <div className="text-xs font-bold text-slate-100">{scenario.name}</div>
              <div className="mt-1 text-[11px] leading-4 text-slate-400">{scenario.description}</div>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-4">
        <h2 className="text-sm font-bold text-cyan-100">Load Shedding</h2>
        <div className="mt-3 space-y-2">
          {loads.map((node) => (
            <LoadRow key={node.id} node={node} applyAction={applyAction} />
          ))}
        </div>
      </section>

      <section className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-4">
        <h2 className="text-sm font-bold text-cyan-100">Transmission Lines</h2>
        <div className="mt-3 max-h-44 space-y-2 overflow-y-auto pr-1">
          {edges.map((edge) => (
            <LineRow key={edge.id} edge={edge} applyAction={applyAction} />
          ))}
        </div>
      </section>

      <section className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-4">
        <h2 className="text-sm font-bold text-cyan-100">AI Guidance</h2>
        <div className="mt-3 space-y-3">
          {snapshot.recommendations?.map((item, index) => (
            <div key={`${item.action}-${index}`} className="rounded border border-slate-700 bg-slate-950/60 p-3">
              <div className={`text-xs font-bold uppercase ${severityClass(item.severity)}`}>{item.severity}</div>
              <div className="mt-1 text-sm font-semibold text-slate-100">{item.action}</div>
              <div className="mt-1 text-xs leading-5 text-slate-400">{item.reason}</div>
              {item.command && (
                <button className="mt-3 control-button w-full bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25" onClick={() => applyAction(item.command)}>
                  Apply Recommendation
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-4">
        <h2 className="text-sm font-bold text-cyan-100">Selected Asset</h2>
        <SelectedAsset node={selectedNode} line={selectedLine} />
      </section>

      <section className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-4">
        <h2 className="text-sm font-bold text-cyan-100">Event Log</h2>
        <div className="mt-3 space-y-2">
          {getTimeline(snapshot).slice(0, 6).map((item, index) => (
            <div key={`${item.id ?? item.type}-${index}`} className="border-l-2 border-cyan-400/40 pl-3 text-xs text-slate-300">
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-slate-100">{item.name ?? item.label}</span>
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${item.kind === 'action' ? 'bg-emerald-400/10 text-emerald-200' : 'bg-rose-400/10 text-rose-200'}`}>
                  {item.kind}
                </span>
              </div>
              <div className="text-slate-500">{Math.round(item.atSeconds ?? 0)}s - {item.message ?? item.type}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function Metric({ label, value, tone = 'text-cyan-100' }) {
  return (
    <div className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-3">
      <div className="text-[11px] uppercase tracking-[0.16em] text-slate-500">{label}</div>
      <div className={`mt-1 text-xl font-black ${tone}`}>{value}</div>
    </div>
  )
}

function ConceptChip({ concept }) {
  return (
    <div
      title={concept.evidence}
      className={`rounded border px-2.5 py-2 ${concept.active ? 'border-emerald-400/35 bg-emerald-400/10' : 'border-slate-700 bg-slate-950/60'}`}
    >
      <div className={`text-[10px] font-black ${concept.active ? 'text-emerald-300' : 'text-slate-500'}`}>{concept.code}</div>
      <div className="mt-0.5 max-w-[135px] text-[11px] leading-4 text-slate-200">{concept.title}</div>
    </div>
  )
}

function RubricRow({ item }) {
  return (
    <div className="rounded border border-slate-700 bg-slate-950/60 p-2.5">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="font-bold text-slate-100">{item.label}</span>
        <span className="font-black text-cyan-100">{item.score}%</span>
      </div>
      <div className="mt-1 flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded bg-slate-800">
          <div className="h-full bg-cyan-400" style={{ width: `${item.score}%` }} />
        </div>
        <span className="text-[10px] text-slate-500">{item.weight}% wt.</span>
      </div>
      <p className="mt-1 text-[11px] leading-4 text-slate-400">{item.evidence}</p>
    </div>
  )
}

function MiniMeter({ label, value, tone }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-300">{label}</span>
        <span className="font-black text-slate-100">{value}%</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded bg-slate-800">
        <div className={`h-full ${tone}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
    </div>
  )
}

function LoadRow({ node, applyAction }) {
  const servedPct = node.demandMw > 0 ? Math.min(100, (node.servedMw / node.demandMw) * 100) : 100

  return (
    <div className="rounded border border-slate-700 bg-slate-950/60 p-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-slate-100">{node.name}</div>
          <div className="text-xs text-slate-500">{Math.round(node.servedMw)} / {Math.round(node.demandMw)} MW served</div>
        </div>
        <button
          className={`rounded px-3 py-1.5 text-xs font-bold ${node.shed ? 'bg-slate-700 text-slate-200' : 'bg-amber-500/15 text-amber-100 hover:bg-amber-500/25'}`}
          onClick={() => applyAction({ type: node.shed ? 'restore_load' : 'shed_load', nodeId: node.id })}
        >
          {node.shed ? 'Restore' : 'Shed'}
        </button>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded bg-slate-800">
        <div className={`h-full ${servedPct > 96 ? 'bg-emerald-400' : servedPct > 40 ? 'bg-amber-400' : 'bg-rose-400'}`} style={{ width: `${servedPct}%` }} />
      </div>
    </div>
  )
}

function LineRow({ edge, applyAction }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded border border-slate-700 bg-slate-950/60 px-3 py-2">
      <div className="min-w-0">
        <div className="truncate text-xs font-semibold text-slate-100">{edge.id}</div>
        <div className="text-[11px] text-slate-500">{Math.round(edge.flowMw ?? 0)} / {edge.capacityMw} MW - {edge.status ?? 'stable'}</div>
      </div>
      <button
        className={`rounded px-3 py-1.5 text-xs font-bold ${edge.enabled && !edge.failed ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25'}`}
        onClick={() => applyAction({ type: 'toggle_line', edgeId: edge.id, enabled: !(edge.enabled && !edge.failed) })}
      >
        {edge.enabled && !edge.failed ? 'Open' : 'Close'}
      </button>
    </div>
  )
}

function SelectedAsset({ node, line }) {
  if (!node && !line) {
    return <p className="text-xs leading-5 text-slate-400">Select a 3D node or glowing line to inspect its live telemetry.</p>
  }

  if (node) {
    return (
      <div className="mt-3 text-xs text-slate-300">
        <div className="text-sm font-bold text-slate-100">{node.name}</div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <span>Type: {node.critical ? 'hospital' : node.type}</span>
          <span>Status: {node.status ?? (node.online ? 'online' : 'offline')}</span>
          {'outputMw' in node && <span>Output: {Math.round(node.outputMw)} MW</span>}
          {'demandMw' in node && <span>Demand: {Math.round(node.demandMw)} MW</span>}
          {'servedMw' in node && <span>Served: {Math.round(node.servedMw)} MW</span>}
          <span>Priority: {node.priority}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="mt-3 text-xs text-slate-300">
      <div className="text-sm font-bold text-slate-100">{line.id}</div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <span>From: {line.from}</span>
        <span>To: {line.to}</span>
        <span>Flow: {Math.round(line.flowMw ?? 0)} MW</span>
        <span>Capacity: {line.capacityMw} MW</span>
        <span>Status: {line.failed ? 'failed' : line.status}</span>
        <span>Loading: {Math.round(line.loadingPct ?? 0)}%</span>
      </div>
    </div>
  )
}

function alertClass(level) {
  if (level === 'failure') return 'bg-rose-500/20 text-rose-200'
  if (level === 'stressed') return 'bg-amber-500/20 text-amber-100'
  return 'bg-emerald-500/20 text-emerald-100'
}

function severityClass(severity) {
  if (severity === 'critical') return 'text-rose-300'
  if (severity === 'high') return 'text-orange-300'
  if (severity === 'medium') return 'text-amber-300'
  return 'text-emerald-300'
}

function getTimeline(snapshot) {
  const scenarios = (snapshot.scenarioLog ?? []).map((item) => ({ ...item, kind: 'event' }))
  const actions = (snapshot.actionLog ?? []).map((item) => ({ ...item, kind: 'action' }))
  return [...scenarios, ...actions].sort((a, b) => (b.atSeconds ?? 0) - (a.atSeconds ?? 0))
}

function downloadLabReport(snapshot, learning) {
  const report = buildLabReport(snapshot, learning)
  const blob = new Blob([report], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'gridguard-after-action-report.md'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
