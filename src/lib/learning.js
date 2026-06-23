export function buildLearningModel(snapshot) {
  const metrics = snapshot?.metrics ?? {}
  const nodes = snapshot?.nodes ?? []
  const edges = snapshot?.edges ?? []
  const hospital = nodes.find((node) => node.id === 'load-hospital')
  const industrial = nodes.find((node) => node.id === 'load-ind')
  const backup = nodes.find((node) => node.id === 'gen-backup')
  const failedFeeders = edges.filter((edge) => edge.failed)
  const hospitalServedPct = hospital?.demandMw > 0 ? (hospital.servedMw / hospital.demandMw) * 100 : 100
  const elapsed = snapshot?.elapsedSeconds ?? 0

  const chapter = getChapter(snapshot, hospitalServedPct)
  const objectives = [
    {
      label: 'Keep hospital energized',
      detail: `${Math.round(hospitalServedPct)}% critical load served`,
      complete: hospitalServedPct >= 98,
      urgent: hospitalServedPct < 80
    },
    {
      label: 'Restore reserve margin',
      detail: `${Math.round(metrics.reserveMarginMw ?? 0)} MW reserve`,
      complete: (metrics.reserveMarginMw ?? 0) >= 12,
      urgent: (metrics.reserveMarginMw ?? 0) < 0
    },
    {
      label: 'Contain cascading risk',
      detail: `${metrics.overloadedLines ?? 0} overloaded, ${metrics.failedLines ?? 0} failed`,
      complete: (metrics.overloadedLines ?? 0) === 0 && (metrics.failedLines ?? 0) <= 1,
      urgent: (metrics.overloadedLines ?? 0) > 0 || (metrics.failedLines ?? 0) > 2
    },
    {
      label: 'Use least-cost intervention',
      detail: `${Math.round(metrics.shedMw ?? 0)} MW intentionally shed`,
      complete: (metrics.shedMw ?? 0) <= 80,
      urgent: (metrics.shedMw ?? 0) > 120
    }
  ]
  const concepts = getConcepts(snapshot, { hospitalServedPct, backup, industrial })
  const quality = getDecisionQuality(snapshot, objectives)

  return {
    chapter,
    elapsedLabel: formatClock(elapsed),
    grade: scoreGrade(metrics.stabilityScore ?? 100),
    objectives,
    concepts,
    quality,
    teachingMoment: getTeachingMoment(snapshot, { hospital, industrial, backup, failedFeeders, hospitalServedPct }),
    demoBeat: getDemoBeat(snapshot, { hospitalServedPct, backup, industrial }),
    debrief: getDebrief(snapshot, objectives)
  }
}

function getConcepts(snapshot, context) {
  const metrics = snapshot?.metrics ?? {}
  return [
    {
      code: 'EEE 321',
      title: 'Power-system stability',
      active: (metrics.reserveMarginMw ?? 0) < 15 || (snapshot?.frequencyHz ?? 60) < 59.92,
      evidence: `${(snapshot?.frequencyHz ?? 60).toFixed(2)} Hz frequency`
    },
    {
      code: 'EEE 413',
      title: 'Protection and relays',
      active: (metrics.overloadedLines ?? 0) > 0 || (metrics.failedLines ?? 0) > 0,
      evidence: `${metrics.failedLines ?? 0} failed feeders`
    },
    {
      code: 'EEE 426',
      title: 'Renewable variability',
      active: Boolean(snapshot?.activeScenario?.id === 'renewable_drop'),
      evidence: 'Solar output changes every tick'
    },
    {
      code: 'EEE 451',
      title: 'Demand-side management',
      active: Boolean(context.industrial?.shed || (metrics.shedMw ?? 0) > 0),
      evidence: `${Math.round(metrics.shedMw ?? 0)} MW controlled shed`
    },
    {
      code: 'EEE 499',
      title: 'Critical infrastructure ethics',
      active: context.hospitalServedPct < 98 || Boolean(context.backup?.online),
      evidence: `${Math.round(context.hospitalServedPct)}% hospital served`
    }
  ]
}

function getDecisionQuality(snapshot, objectives) {
  const metrics = snapshot?.metrics ?? {}
  const metCount = objectives.filter((objective) => objective.complete).length
  const actionCount = snapshot?.actionLog?.length ?? 0
  const scenarioCount = snapshot?.scenarioLog?.length ?? 0
  const score = Math.round(metrics.stabilityScore ?? 100)
  const efficiency = Math.max(0, Math.min(100, 100 - (metrics.shedMw ?? 0) * 0.25 - actionCount * 2))
  const resilience = Math.max(0, Math.min(100, score + metCount * 5 - (metrics.failedLines ?? 0) * 8))
  const learningGain = Math.min(100, 42 + scenarioCount * 11 + actionCount * 8 + metCount * 6)

  return {
    efficiency: Math.round(efficiency),
    resilience: Math.round(resilience),
    learningGain: Math.round(learningGain),
    summary: `Operator used ${actionCount} intervention${actionCount === 1 ? '' : 's'} across ${scenarioCount} event${scenarioCount === 1 ? '' : 's'}.`
  }
}

function getChapter(snapshot, hospitalServedPct) {
  if (!snapshot?.activeScenario) {
    return {
      title: 'Mission Briefing',
      subtitle: 'A smart city grid is stable. Your job is to prepare before the first fault.',
      tone: 'stable'
    }
  }

  if (hospitalServedPct < 98) {
    return {
      title: 'Critical Load at Risk',
      subtitle: 'The hospital is undersupplied. The next decision should protect life-safety demand first.',
      tone: 'critical'
    }
  }

  if ((snapshot.metrics?.outageMw ?? 0) > 15) {
    return {
      title: 'Recovery Window',
      subtitle: 'The hospital is protected. Now reduce outage energy without creating a second cascade.',
      tone: 'warning'
    }
  }

  return {
    title: 'System Stabilized',
    subtitle: 'Critical services are online and the operator can begin restoring non-critical demand.',
    tone: 'stable'
  }
}

function getTeachingMoment(snapshot, context) {
  const metrics = snapshot?.metrics ?? {}

  if (context.hospitalServedPct < 98) {
    return {
      title: 'Learning focus: critical-load priority',
      text: 'Power is not restored equally during a crisis. Operators protect hospitals before industrial or residential loads.'
    }
  }

  if (context.backup && !context.backup.online && metrics.reserveMarginMw < 15) {
    return {
      title: 'Learning focus: reserve margin',
      text: 'Backup generation buys time. It improves frequency and gives the operator room to reconfigure feeders.'
    }
  }

  if ((metrics.overloadedLines ?? 0) > 0) {
    return {
      title: 'Learning focus: cascading failure',
      text: 'Overloaded lines are time bombs. Shed non-critical load or reroute before relay protection trips them offline.'
    }
  }

  if (context.industrial?.shed) {
    return {
      title: 'Learning focus: controlled sacrifice',
      text: 'Intentional load shedding is better than uncontrolled blackout because it preserves critical services.'
    }
  }

  return {
    title: 'Learning focus: situational awareness',
    text: 'Watch frequency, reserve margin, and feeder loading together. A good response balances all three.'
  }
}

function getDemoBeat(snapshot, context) {
  if (!snapshot?.activeScenario) return 'Beat 1: Brief the grid, show stable power flow, then trigger transformer failure.'
  if (!context.backup?.online) return 'Beat 2: Explain the fault, then dispatch mobile backup generation.'
  if (context.hospitalServedPct < 98) return 'Beat 3: Prioritize the hospital and shed lower-priority load.'
  if ((snapshot.metrics?.outageMw ?? 0) > 0) return 'Beat 4: Show trade-offs as the city recovers with partial outage contained.'
  return 'Beat 5: Debrief the score and explain what the trainee learned.'
}

function getDebrief(snapshot, objectives) {
  const complete = objectives.filter((objective) => objective.complete).length
  const total = objectives.length
  const score = Math.round(snapshot?.metrics?.stabilityScore ?? 100)

  if (complete === total) return `Excellent response: ${complete}/${total} objectives met with a ${score} stability score.`
  if (complete >= 2) return `Recoverable response: ${complete}/${total} objectives met. Improve by reducing outage and failed feeders.`
  return `Training opportunity: ${complete}/${total} objectives met. Focus on backup dispatch and hospital prioritization first.`
}

function scoreGrade(score) {
  if (score >= 90) return 'A'
  if (score >= 78) return 'B'
  if (score >= 64) return 'C'
  if (score >= 48) return 'D'
  return 'E'
}

function formatClock(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${String(secs).padStart(2, '0')}`
}
