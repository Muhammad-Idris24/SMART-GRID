export const NODE_TYPES = {
  GENERATOR: "generator",
  SUBSTATION: "substation",
  LOAD: "load"
};

export function createInitialGrid() {
  return {
    tick: 0,
    elapsedSeconds: 0,
    frequencyHz: 60,
    alertLevel: "stable",
    activeScenario: null,
    autoEvents: false,
    scenarioLog: [],
    actionLog: [],
    unresolvedFailures: new Map(),
    nodes: [
      {
        id: "gen-grid",
        name: "North Utility Plant",
        type: NODE_TYPES.GENERATOR,
        x: 14,
        y: 32,
        capacityMw: 155,
        outputMw: 108,
        minOutputMw: 45,
        online: true,
        backup: false,
        priority: 2
      },
      {
        id: "gen-solar",
        name: "East Solar Farm",
        type: NODE_TYPES.GENERATOR,
        x: 22,
        y: 72,
        capacityMw: 52,
        outputMw: 35,
        minOutputMw: 0,
        online: true,
        backup: false,
        renewable: true,
        variability: 0.12,
        priority: 2
      },
      {
        id: "gen-backup",
        name: "Mobile Backup Turbine",
        type: NODE_TYPES.GENERATOR,
        x: 50,
        y: 88,
        capacityMw: 42,
        outputMw: 0,
        minOutputMw: 0,
        online: false,
        backup: true,
        priority: 2
      },
      {
        id: "sub-a",
        name: "Central Substation",
        type: NODE_TYPES.SUBSTATION,
        x: 46,
        y: 42,
        capacityMw: 170,
        online: true,
        priority: 2
      },
      {
        id: "sub-b",
        name: "South Switching Yard",
        type: NODE_TYPES.SUBSTATION,
        x: 69,
        y: 58,
        capacityMw: 115,
        online: true,
        priority: 2
      },
      {
        id: "load-res",
        name: "Residential Zone",
        type: NODE_TYPES.LOAD,
        x: 82,
        y: 30,
        baseDemandMw: 46,
        demandMw: 46,
        servedMw: 46,
        shed: false,
        critical: false,
        online: true,
        priority: 3
      },
      {
        id: "load-ind",
        name: "Industrial Park",
        type: NODE_TYPES.LOAD,
        x: 88,
        y: 63,
        baseDemandMw: 72,
        demandMw: 72,
        servedMw: 72,
        shed: false,
        critical: false,
        online: true,
        priority: 2
      },
      {
        id: "load-hospital",
        name: "Regional Hospital",
        type: NODE_TYPES.LOAD,
        x: 67,
        y: 86,
        baseDemandMw: 28,
        demandMw: 28,
        servedMw: 28,
        shed: false,
        critical: true,
        online: true,
        priority: 1
      }
    ],
    edges: [
      { id: "line-grid-a", from: "gen-grid", to: "sub-a", capacityMw: 120, enabled: true, failed: false, flowMw: 0 },
      { id: "line-solar-a", from: "gen-solar", to: "sub-a", capacityMw: 55, enabled: true, failed: false, flowMw: 0 },
      { id: "line-backup-b", from: "gen-backup", to: "sub-b", capacityMw: 45, enabled: true, failed: false, flowMw: 0 },
      { id: "line-a-b", from: "sub-a", to: "sub-b", capacityMw: 92, enabled: true, failed: false, flowMw: 0 },
      { id: "line-a-res", from: "sub-a", to: "load-res", capacityMw: 58, enabled: true, failed: false, flowMw: 0 },
      { id: "line-b-ind", from: "sub-b", to: "load-ind", capacityMw: 78, enabled: true, failed: false, flowMw: 0 },
      { id: "line-b-hospital", from: "sub-b", to: "load-hospital", capacityMw: 36, enabled: true, failed: false, flowMw: 0 },
      { id: "line-a-hospital", from: "sub-a", to: "load-hospital", capacityMw: 24, enabled: true, failed: false, flowMw: 0 }
    ],
    metrics: {
      totalGenerationMw: 0,
      totalDemandMw: 0,
      servedDemandMw: 0,
      reserveMarginMw: 0,
      outageMw: 0,
      overloadedLines: 0,
      failedLines: 0,
      shedMw: 0,
      renewableSharePct: 0,
      carbonIntensityKgMwh: 0,
      emissionsKgCo2: 0,
      unservedCriticalMw: 0,
      hospitalUptimePct: 100,
      stabilityScore: 100
    }
  };
}

export function cloneSnapshot(grid) {
  return {
    ...grid,
    unresolvedFailures: undefined,
    nodes: grid.nodes.map((node) => ({ ...node })),
    edges: grid.edges.map((edge) => ({ ...edge })),
    metrics: { ...grid.metrics },
    scenarioLog: grid.scenarioLog.slice(-12),
    actionLog: grid.actionLog.slice(-14)
  };
}

export function findNode(grid, id) {
  return grid.nodes.find((node) => node.id === id);
}

export function findEdge(grid, id) {
  return grid.edges.find((edge) => edge.id === id);
}
