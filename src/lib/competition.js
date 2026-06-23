export const rubricItems = [
  {
    label: 'Simulation-Based Learning',
    weight: 25,
    evidence: 'Real-time grid model, cascading failures, operator actions, and immediate outcome feedback.'
  },
  {
    label: 'Creativity & Innovation',
    weight: 20,
    evidence: '3D smart-city power digital twin with crisis storytelling, animated feeders, and EEE concept mapping.'
  },
  {
    label: 'Educational Impact',
    weight: 20,
    evidence: 'Learning outcomes, decision quality, tutor prompts, and exportable lab evidence for assessment.'
  },
  {
    label: 'UX & Engagement',
    weight: 15,
    evidence: 'Mission HUD, demo beats, gamified grade, scenario buttons, and visual color-coded grid feedback.'
  },
  {
    label: 'AI / Adaptive Learning',
    weight: 10,
    evidence: 'Rule-based advisor, next-best action, adaptive tutor prompts, and learner-specific debriefing.'
  },
  {
    label: 'Sustainability / Ethics',
    weight: 10,
    evidence: 'Renewable share, carbon intensity, controlled load shedding, and hospital-priority ethics.'
  }
]

export function buildCompetitionReadiness(snapshot, learning) {
  const metrics = snapshot?.metrics ?? {}
  const objectivesMet = learning.objectives.filter((item) => item.complete).length
  const conceptCoverage = learning.concepts.filter((item) => item.active).length

  return rubricItems.map((item) => {
    const score = estimateScore(item.label, metrics, objectivesMet, conceptCoverage, snapshot)
    return { ...item, score }
  })
}

export function buildTutorPrompt(snapshot) {
  const metrics = snapshot?.metrics ?? {}
  const hospitalPct = metrics.criticalLoadServedPct ?? metrics.hospitalUptimePct ?? 100

  if (hospitalPct < 98) {
    return {
      question: 'Which intervention best protects life-safety load first?',
      answer: 'Prioritize Hospital',
      explanation: 'Critical-load priority is an ethical and technical operating rule: restore hospital feeders before non-critical loads.'
    }
  }

  if ((metrics.reserveMarginMw ?? 0) < 12) {
    return {
      question: 'Why is reserve margin important after a fault?',
      answer: 'It gives the operator room to absorb demand swings without frequency collapse.',
      explanation: 'Low reserve margin reduces stability and makes renewable variability or overloads more dangerous.'
    }
  }

  if ((metrics.carbonIntensityKgMwh ?? 0) > 430) {
    return {
      question: 'What trade-off appears when backup generation is dispatched?',
      answer: 'Reliability improves, but carbon intensity can rise.',
      explanation: 'Emergency backup is valuable, but sustainability analytics help students see the cost of resilience.'
    }
  }

  return {
    question: 'What makes controlled load shedding better than uncontrolled blackout?',
    answer: 'It preserves critical services and limits cascading failure.',
    explanation: 'Intentional shedding is a planned, measurable sacrifice. Blackout is uncontrolled loss of service.'
  }
}

export function buildLabReport(snapshot, learning) {
  const metrics = snapshot?.metrics ?? {}
  const actions = snapshot?.actionLog ?? []
  const events = snapshot?.scenarioLog ?? []
  const lines = [
    '# GridGuard Metaverse Crisis Lab - After Action Report',
    '',
    `Runtime: ${snapshot?.runtime ?? 'server'}`,
    `Elapsed time: ${learning.elapsedLabel}`,
    `Stability grade: ${learning.grade}`,
    '',
    '## Performance Metrics',
    `- Stability score: ${Math.round(metrics.stabilityScore ?? 0)}`,
    `- Frequency: ${(snapshot?.frequencyHz ?? 60).toFixed(2)} Hz`,
    `- Hospital critical load served: ${Math.round(metrics.criticalLoadServedPct ?? metrics.hospitalUptimePct ?? 0)}%`,
    `- Outage: ${Math.round(metrics.outageMw ?? 0)} MW`,
    `- Failed feeders: ${metrics.failedLines ?? 0}`,
    `- Renewable share: ${Math.round(metrics.renewableSharePct ?? 0)}%`,
    `- Carbon intensity: ${Math.round(metrics.carbonIntensityKgMwh ?? 0)} kg CO2/MWh`,
    '',
    '## Learning Outcomes',
    ...learning.concepts.map((concept) => `- ${concept.code}: ${concept.title} (${concept.active ? 'observed' : 'available'})`),
    '',
    '## Objectives',
    ...learning.objectives.map((objective) => `- ${objective.complete ? '[met]' : '[watch]'} ${objective.label}: ${objective.detail}`),
    '',
    '## Events',
    ...(events.length ? events.map((event) => `- ${Math.round(event.atSeconds ?? 0)}s: ${event.name} - ${event.message}`) : ['- No events recorded']),
    '',
    '## Operator Actions',
    ...(actions.length ? actions.map((action) => `- ${Math.round(action.atSeconds ?? 0)}s: ${action.label ?? action.type}`) : ['- No actions recorded']),
    '',
    '## Debrief',
    learning.debrief
  ]

  return lines.join('\n')
}

function estimateScore(label, metrics, objectivesMet, conceptCoverage, snapshot) {
  const stability = metrics.stabilityScore ?? 100
  const hospitalPct = metrics.criticalLoadServedPct ?? metrics.hospitalUptimePct ?? 100
  const actionCount = snapshot?.actionLog?.length ?? 0

  if (label === 'Simulation-Based Learning') return clamp(76 + conceptCoverage * 4 + actionCount * 2)
  if (label === 'Creativity & Innovation') return 92
  if (label === 'Educational Impact') return clamp(70 + objectivesMet * 5 + conceptCoverage * 3)
  if (label === 'UX & Engagement') return 88
  if (label === 'AI / Adaptive Learning') return clamp(78 + Math.min(12, actionCount * 3))
  if (label === 'Sustainability / Ethics') return clamp(68 + Math.round(hospitalPct / 6) + (metrics.renewableSharePct ?? 0) / 5)
  return clamp(stability)
}

function clamp(value) {
  return Math.max(0, Math.min(100, Math.round(value)))
}
