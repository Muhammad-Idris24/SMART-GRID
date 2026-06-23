export class GridAdvisor {
  analyze(snapshot) {
    const recommendations = [];
    const { metrics, edges, nodes, frequencyHz } = snapshot;
    const hospital = nodes.find((node) => node.id === "load-hospital");
    const backup = nodes.find((node) => node.id === "gen-backup");
    const stressedLines = edges.filter((edge) => edge.status === "stressed" || edge.status === "overloaded");

    if (hospital && hospital.servedMw < hospital.demandMw) {
      const failedHospitalFeeder = edges.find((edge) => edge.to === "load-hospital" && edge.failed);
      recommendations.push({
        severity: "critical",
        action: "Protect hospital feeder",
        reason: "The hospital is under-supplied. Reclose a failed hospital feeder if available; otherwise shed industrial load to reserve capacity for critical demand.",
        command: failedHospitalFeeder
          ? { type: "toggle_line", edgeId: failedHospitalFeeder.id, enabled: true }
          : { type: "prioritize_hospital" }
      });
    }

    if (backup && !backup.online && metrics.reserveMarginMw < 18) {
      recommendations.push({
        severity: "high",
        action: "Activate mobile backup turbine",
        reason: `Reserve margin is ${metrics.reserveMarginMw.toFixed(1)} MW. Backup dispatch adds up to ${backup.capacityMw} MW of controllable generation.`,
        command: { type: "activate_backup", nodeId: "gen-backup" }
      });
    }

    if (stressedLines.length) {
      const topLine = stressedLines.sort((a, b) => b.loadingPct - a.loadingPct)[0];
      recommendations.push({
        severity: topLine.status === "overloaded" ? "critical" : "medium",
        action: `Relieve ${topLine.id}`,
        reason: `Line loading is ${topLine.loadingPct.toFixed(0)}%. Shed industrial load or close alternate hospital feeder to reduce transfer stress.`,
        command: { type: "shed_load", nodeId: "load-ind" }
      });
    }

    if (frequencyHz < 59.82 && metrics.outageMw > 0) {
      recommendations.push({
        severity: "high",
        action: "Stabilize frequency",
        reason: "Frequency is sagging because demand exceeds available supply. Shed residential load first, then reassess hospital service.",
        command: { type: "shed_load", nodeId: "load-res" }
      });
    }

    if (!recommendations.length) {
      recommendations.push({
        severity: "low",
        action: "Hold current topology",
        reason: "Generation, line loading, and critical-load uptime are within training targets. Keep monitoring renewable variability.",
        command: null
      });
    }

    return recommendations.slice(0, 4);
  }
}
