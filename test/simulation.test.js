import test from "node:test";
import assert from "node:assert/strict";
import { SimulationEngine } from "../server/simulation/engine.js";
import { evaluateTask, labTasks, validateReport } from "../src/lib/taskFlow.js";

test("simulation produces a complete operational snapshot", () => {
  const engine = new SimulationEngine();
  const snapshot = engine.snapshot();

  assert.equal(snapshot.nodes.length, 8);
  assert.equal(snapshot.edges.length, 8);
  assert.ok(snapshot.metrics.totalGenerationMw > 0);
  assert.ok(snapshot.metrics.totalDemandMw > 0);
  assert.ok(snapshot.metrics.stabilityScore >= 0);
  assert.ok(snapshot.recommendations.length >= 1);
});

test("operator action can activate backup generation", () => {
  const engine = new SimulationEngine();
  engine.applyAction({ type: "activate_backup", nodeId: "gen-backup" });
  const backup = engine.snapshot().nodes.find((node) => node.id === "gen-backup");

  assert.equal(backup.online, true);
  assert.ok(backup.outputMw > 0);
});

test("hospital priority scenario creates a recoverable feeder failure", () => {
  const engine = new SimulationEngine();
  engine.triggerScenario("hospital_priority");
  const afterScenario = engine.snapshot();
  const failedLine = afterScenario.edges.find((edge) => edge.id === "line-b-hospital");

  assert.equal(failedLine.failed, true);
  assert.ok(afterScenario.scenarioLog[0].name.includes("Hospital"));

  engine.applyAction({ type: "toggle_line", edgeId: "line-b-hospital", enabled: true });
  const recoveredLine = engine.snapshot().edges.find((edge) => edge.id === "line-b-hospital");

  assert.equal(recoveredLine.failed, false);
  assert.equal(recoveredLine.enabled, true);
});

test("load shedding lowers effective demand and records an operator action", () => {
  const engine = new SimulationEngine();
  const before = engine.snapshot().metrics.totalDemandMw;
  engine.applyAction({ type: "shed_load", nodeId: "load-ind" });
  engine.step();
  const after = engine.snapshot();

  assert.ok(after.metrics.totalDemandMw < before);
  assert.equal(after.actionLog[0].type, "shed_load");
});

test("hospital priority action protects critical feeders and sheds industrial load", () => {
  const engine = new SimulationEngine();
  engine.triggerScenario("hospital_priority");
  engine.applyAction({ type: "prioritize_hospital" });
  engine.step();
  const snapshot = engine.snapshot();
  const hospital = snapshot.nodes.find((node) => node.id === "load-hospital");
  const industrial = snapshot.nodes.find((node) => node.id === "load-ind");
  const hospitalFeeders = snapshot.edges.filter((edge) => edge.to === "load-hospital" || edge.from === "load-hospital");

  assert.equal(industrial.shed, true);
  assert.ok(hospital.servedMw >= hospital.demandMw * 0.98);
  assert.ok(hospitalFeeders.every((edge) => edge.enabled && !edge.failed));
});

test("simulation exposes sustainability and critical infrastructure metrics", () => {
  const engine = new SimulationEngine();
  const snapshot = engine.snapshot();

  assert.ok(snapshot.metrics.renewableSharePct >= 0);
  assert.ok(snapshot.metrics.carbonIntensityKgMwh > 0);
  assert.ok(snapshot.metrics.emissionsKgCo2 >= 0);
  assert.ok(snapshot.metrics.unservedCriticalMw >= 0);
});

test("baseline lab does not auto-trigger a crisis before the learner starts a task", () => {
  const engine = new SimulationEngine();

  for (let index = 0; index < 8; index += 1) {
    engine.step();
  }

  const snapshot = engine.snapshot();
  assert.equal(snapshot.activeScenario, null);
  assert.equal(snapshot.scenarioLog.length, 0);
  assert.ok(snapshot.frequencyHz >= 59.7);
});

test("task reports require both operational completion and written evidence", () => {
  const engine = new SimulationEngine();
  const orientation = labTasks[0];
  const shortReport = "The grid is stable.";
  const fullReport = Array.from({ length: 82 }, (_, index) => `evidence${index}`).join(" ");

  assert.equal(validateReport(shortReport), false);
  assert.equal(validateReport(fullReport), true);

  const incomplete = evaluateTask(orientation, engine.snapshot(), {
    hasSelectedAsset: false,
    hasStartedTask: false,
    reportText: fullReport
  });
  const complete = evaluateTask(orientation, engine.snapshot(), {
    hasSelectedAsset: true,
    hasStartedTask: true,
    reportText: fullReport
  });

  assert.equal(incomplete.canSubmit, false);
  assert.equal(complete.canSubmit, true);
});
