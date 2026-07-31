export const labTasks = [
  {
    id: 'orientation',
    title: 'Task 1: Map the Stable Grid',
    scenarioId: null,
    estimatedTime: '4 min',
    learningOutcome: 'Identify generation, demand, reserve margin, critical load, and feeder loading before a fault.',
    briefing: 'Before operating a crisis grid, establish the baseline. Inspect the 3D network, select at least one node or line, and explain whether the grid is stable enough to survive a disturbance.',
    actions: [
      'Inspect generation, demand, frequency, and hospital service.',
      'Select a node or line in the 3D scene to view telemetry.',
      'Write a short baseline assessment.'
    ],
    reportPrompt: 'Write 4-6 sentences: What is the initial grid condition? Which load is most critical? What evidence suggests the grid is stable or vulnerable?',
    mentorHint: 'Start with frequency and reserve margin. A stable grid can still be vulnerable if reserve margin is low or feeders are near capacity.',
    isComplete: (snapshot, context) => {
      const metrics = snapshot?.metrics ?? {}
      return Boolean(context.hasSelectedAsset) && (snapshot?.frequencyHz ?? 0) >= 59.7 && (metrics.criticalLoadServedPct ?? 100) >= 95
    }
  },
  {
    id: 'transformer-response',
    title: 'Task 2: Recover from Transformer Failure',
    scenarioId: 'transformer_failure',
    estimatedTime: '6 min',
    learningOutcome: 'Apply critical-load priority and backup dispatch after a transformer fault.',
    briefing: 'A transformer trip has reduced transfer capacity. Your first responsibility is to keep the hospital powered while preventing uncontrolled outage growth.',
    actions: [
      'Start the task to trigger transformer failure.',
      'Dispatch the backup generator.',
      'Prioritize hospital service.',
      'Confirm hospital load is at least 98% served.'
    ],
    reportPrompt: 'Write 5-8 sentences: What failed, what actions did you take, why did hospital load have priority, and what trade-off did you accept?',
    mentorHint: 'A good operator protects life-safety load first, then restores non-critical demand after the system stabilizes.',
    isComplete: (snapshot) => {
      const metrics = snapshot?.metrics ?? {}
      const backup = snapshot?.nodes?.find((node) => node.id === 'gen-backup')
      const industrial = snapshot?.nodes?.find((node) => node.id === 'load-ind')
      return Boolean(backup?.online) && Boolean(industrial?.shed) && (metrics.criticalLoadServedPct ?? 0) >= 98
    }
  },
  {
    id: 'renewable-variability',
    title: 'Task 3: Manage Renewable Drop',
    scenarioId: 'renewable_drop',
    estimatedTime: '5 min',
    learningOutcome: 'Explain how renewable variability affects reserve margin, carbon intensity, and operating decisions.',
    briefing: 'Cloud cover has reduced solar output. Keep frequency inside the safe band while minimizing outage and carbon impact.',
    actions: [
      'Start the task to trigger a solar output drop.',
      'Use backup generation only if reserve margin becomes unsafe.',
      'Compare renewable share and carbon intensity after your action.'
    ],
    reportPrompt: 'Write 5-8 sentences: How did solar variability change reserve margin? Did backup generation improve reliability? What happened to carbon intensity?',
    mentorHint: 'Reliability and sustainability can conflict. Backup improves stability, but it can raise carbon intensity.',
    isComplete: (snapshot, context) => {
      const metrics = snapshot?.metrics ?? {}
      return Boolean(context.hasStartedTask) && (snapshot?.frequencyHz ?? 0) >= 59.75 && (metrics.outageMw ?? 0) < 45
    }
  },
  {
    id: 'cascade-prevention',
    title: 'Task 4: Prevent a Cascading Blackout',
    scenarioId: 'line_overload',
    estimatedTime: '7 min',
    learningOutcome: 'Use controlled load shedding and feeder control to prevent cascading failure.',
    briefing: 'A south transfer line is thermally stressed. Your job is to reduce overload risk before protection trips spread the outage.',
    actions: [
      'Start the task to create an overload condition.',
      'Shed one non-critical load if necessary.',
      'Keep failed feeders at two or fewer.',
      'Keep hospital service above 95%.'
    ],
    reportPrompt: 'Write 6-9 sentences: What overloaded, how did you prevent cascade, and why is controlled shedding better than uncontrolled blackout?',
    mentorHint: 'Controlled shedding is a planned sacrifice. Cascading failure is uncontrolled and can disconnect critical services.',
    isComplete: (snapshot) => {
      const metrics = snapshot?.metrics ?? {}
      return (metrics.failedLines ?? 0) <= 2 && (metrics.criticalLoadServedPct ?? 0) >= 95 && (metrics.overloadedLines ?? 0) === 0
    }
  }
]

export function evaluateTask(task, snapshot, context) {
  const complete = task.isComplete(snapshot, context)
  const reportReady = validateReport(context.reportText)
  return {
    complete,
    reportReady,
    canSubmit: complete && reportReady,
    reportMessage: reportReady
      ? 'Report length looks acceptable.'
      : 'Write at least 80 words with evidence from the simulation.'
  }
}

export function validateReport(text) {
  const words = text.trim().split(/\s+/).filter(Boolean)
  return words.length >= 80
}

export function createReportDownload(task, snapshot, reportText) {
  const metrics = snapshot?.metrics ?? {}
  return [
    `# ${task.title} - Academic Report`,
    '',
    `Learning outcome: ${task.learningOutcome}`,
    '',
    '## Simulation Evidence',
    `- Frequency: ${(snapshot?.frequencyHz ?? 60).toFixed(2)} Hz`,
    `- Stability score: ${Math.round(metrics.stabilityScore ?? 0)}`,
    `- Hospital served: ${Math.round(metrics.criticalLoadServedPct ?? metrics.hospitalUptimePct ?? 0)}%`,
    `- Outage: ${Math.round(metrics.outageMw ?? 0)} MW`,
    `- Failed feeders: ${metrics.failedLines ?? 0}`,
    `- Renewable share: ${Math.round(metrics.renewableSharePct ?? 0)}%`,
    `- Carbon intensity: ${Math.round(metrics.carbonIntensityKgMwh ?? 0)} kg CO2/MWh`,
    '',
    '## Student Response',
    reportText.trim(),
    '',
    '## Operator Actions',
    ...((snapshot?.actionLog?.length ?? 0) > 0
      ? snapshot.actionLog.map((action) => `- ${Math.round(action.atSeconds ?? 0)}s: ${action.label ?? action.type}`)
      : ['- No actions recorded'])
  ].join('\n')
}
