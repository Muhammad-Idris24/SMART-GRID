export const SCENARIOS = [
  {
    id: "transformer_failure",
    name: "Transformer Failure",
    description: "Central transformer trip reduces transfer capacity and forces hospital feed re-routing."
  },
  {
    id: "demand_spike",
    name: "Sudden Demand Spike",
    description: "Industrial demand climbs sharply during an evening restart event."
  },
  {
    id: "renewable_drop",
    name: "Solar Variability Drop",
    description: "Cloud cover cuts solar output and stresses reserve margin."
  },
  {
    id: "line_overload",
    name: "Line Overload",
    description: "South transfer line is pushed past its thermal limit."
  },
  {
    id: "hospital_priority",
    name: "Hospital Priority Drill",
    description: "Hospital feeder is threatened while non-critical loads remain online."
  }
];

export class ScenarioEngine {
  constructor(grid) {
    this.grid = grid;
    this.cooldownTicks = 8;
    this.lastAutomaticTick = -20;
  }

  list() {
    return SCENARIOS;
  }

  maybeTriggerAutomatic() {
    const { grid } = this;
    if (!grid.autoEvents) return null;
    if (grid.tick - this.lastAutomaticTick < this.cooldownTicks) return null;

    if (grid.tick === 6) {
      this.lastAutomaticTick = grid.tick;
      return this.trigger("renewable_drop", "automatic");
    }

    if (grid.activeScenario && grid.tick - grid.activeScenario.tick < 10) return null;

    if (grid.metrics.overloadedLines >= 2 && Math.random() < 0.28) {
      this.lastAutomaticTick = grid.tick;
      return this.trigger("line_overload", "stress");
    }

    if (grid.metrics.reserveMarginMw < 8 && Math.random() < 0.22) {
      this.lastAutomaticTick = grid.tick;
      return this.trigger("demand_spike", "stress");
    }

    return null;
  }

  trigger(id, source = "manual") {
    const scenario = SCENARIOS.find((item) => item.id === id);
    if (!scenario) {
      throw new Error(`Unknown scenario: ${id}`);
    }

    const event = {
      id,
      name: scenario.name,
      source,
      tick: this.grid.tick,
      atSeconds: this.grid.elapsedSeconds,
      message: scenario.description
    };

    switch (id) {
      case "transformer_failure":
        this.failEdge("line-grid-a");
        this.reduceLine("line-a-b", 0.82);
        this.markFailure("transformer_failure");
        break;
      case "demand_spike":
        this.adjustLoad("load-ind", 1.32);
        this.adjustLoad("load-res", 1.14);
        this.markFailure("demand_spike");
        break;
      case "renewable_drop":
        this.derateGenerator("gen-solar", 0.42);
        this.markFailure("renewable_drop");
        break;
      case "line_overload":
        this.reduceLine("line-a-b", 0.54);
        this.adjustLoad("load-ind", 1.18);
        this.markFailure("line_overload");
        break;
      case "hospital_priority":
        this.failEdge("line-b-hospital");
        this.adjustLoad("load-hospital", 1.18);
        this.markFailure("hospital_priority");
        break;
      default:
        break;
    }

    this.grid.activeScenario = event;
    this.grid.scenarioLog.unshift(event);
    this.grid.scenarioLog = this.grid.scenarioLog.slice(0, 20);
    return event;
  }

  markResolvedByAction(action) {
    for (const [key, failure] of this.grid.unresolvedFailures.entries()) {
      if (failure.resolvedBy.includes(action.type)) {
        this.grid.unresolvedFailures.delete(key);
        return this.grid.elapsedSeconds - failure.atSeconds;
      }
    }
    return null;
  }

  markFailure(id) {
    const resolvedBy = {
      transformer_failure: ["toggle_line", "shed_load", "activate_backup", "prioritize_hospital"],
      demand_spike: ["shed_load", "activate_backup"],
      renewable_drop: ["activate_backup", "shed_load"],
      line_overload: ["toggle_line", "shed_load"],
      hospital_priority: ["toggle_line", "shed_load", "activate_backup", "prioritize_hospital"]
    }[id] ?? ["shed_load"];

    this.grid.unresolvedFailures.set(`${id}-${this.grid.tick}`, {
      id,
      atSeconds: this.grid.elapsedSeconds,
      resolvedBy
    });
  }

  failEdge(edgeId) {
    const edge = this.grid.edges.find((item) => item.id === edgeId);
    if (edge) {
      edge.failed = true;
      edge.enabled = false;
    }
  }

  reduceLine(edgeId, factor) {
    const edge = this.grid.edges.find((item) => item.id === edgeId);
    if (edge) {
      edge.capacityMw = Math.max(10, Math.round(edge.capacityMw * factor));
    }
  }

  adjustLoad(nodeId, factor) {
    const node = this.grid.nodes.find((item) => item.id === nodeId);
    if (node) {
      node.baseDemandMw = Math.round(node.baseDemandMw * factor);
      node.demandMw = node.baseDemandMw;
    }
  }

  derateGenerator(nodeId, factor) {
    const node = this.grid.nodes.find((item) => item.id === nodeId);
    if (node) {
      node.outputMw = Math.max(node.minOutputMw, Math.round(node.outputMw * factor));
      node.capacityMw = Math.max(node.outputMw, Math.round(node.capacityMw * factor));
    }
  }
}
