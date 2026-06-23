export function createScoreState() {
  return {
    ticks: 0,
    hospitalPoweredTicks: 0,
    outageMwTicks: 0,
    overloadTicks: 0,
    shedMwTicks: 0,
    blackoutTicks: 0,
    responseSamples: [],
    lastScore: 100
  };
}

export function updateScore(scoreState, grid) {
  scoreState.ticks += 1;

  const hospital = grid.nodes.find((node) => node.id === "load-hospital");
  if (hospital && hospital.servedMw >= hospital.demandMw * 0.98) {
    scoreState.hospitalPoweredTicks += 1;
  }

  scoreState.outageMwTicks += grid.metrics.outageMw;
  scoreState.overloadTicks += grid.metrics.overloadedLines;
  scoreState.shedMwTicks += grid.metrics.shedMw;
  if (grid.metrics.outageMw > grid.metrics.totalDemandMw * 0.38) {
    scoreState.blackoutTicks += 1;
  }

  const hospitalUptimePct = scoreState.ticks
    ? (scoreState.hospitalPoweredTicks / scoreState.ticks) * 100
    : 100;

  const outagePenalty = Math.min(34, scoreState.outageMwTicks / Math.max(1, scoreState.ticks) * 0.18);
  const overloadPenalty = Math.min(18, scoreState.overloadTicks * 0.8);
  const shedPenalty = Math.min(16, scoreState.shedMwTicks / Math.max(1, scoreState.ticks) * 0.12);
  const hospitalPenalty = Math.max(0, 100 - hospitalUptimePct) * 0.55;
  const responsePenalty = average(scoreState.responseSamples) * 0.06;

  const score = clamp(100 - outagePenalty - overloadPenalty - shedPenalty - hospitalPenalty - responsePenalty, 0, 100);
  scoreState.lastScore = score;
  grid.metrics.hospitalUptimePct = hospitalUptimePct;
  grid.metrics.stabilityScore = score;
  grid.metrics.blackoutCount = scoreState.blackoutTicks;
  grid.metrics.criticalLoadServedPct = hospital && hospital.demandMw > 0
    ? (hospital.servedMw / hospital.demandMw) * 100
    : 100;
}

export function recordResponse(scoreState, seconds) {
  scoreState.responseSamples.push(seconds);
  if (scoreState.responseSamples.length > 20) {
    scoreState.responseSamples.shift();
  }
}

function average(values) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
