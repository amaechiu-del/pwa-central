// Server-owned registrations only. Lane configuration alone never verifies a provider.
const kindsByLane = new Map([
  ["source", ["source"]], ["normalize", ["normalize"]],
  ["syllabus", ["syllabus"]], ["lesson", ["course", "lesson"]],
  ["assessment", ["question", "practiceQuestions", "mockExam"]],
  ["visual", ["visualAid", "visualAids", "simulation"]], ["pwa", ["pwa"]],
  ["review", ["review"]], ["test", ["test"]]
]);

export function compileBuilderRegistry(config, registrations) {
  if (config?.schemaVersion !== 1 || config.standard !== "DMAS" ||
      config.productionPublicationAllowed !== false ||
      typeof config.executionEnabled !== "boolean" ||
      !Array.isArray(config.lanes) || config.lanes.length > 100 ||
      !Array.isArray(registrations) || registrations.length > 100) {
    throw Error("Invalid builder configuration");
  }
  const pool = new Map(), lanes = new Set();
  for (const r of registrations) {
    if (typeof r?.id !== "string" || !r.id || r.id.length > 128 || pool.has(r.id) ||
        !Number.isInteger(r.capacity) || r.capacity < 1 || r.capacity > 5 ||
        !(r.executors instanceof Map)) throw Error("Invalid builder registration");
    pool.set(r.id, {...r, executors: new Map(r.executors), kinds: []});
  }
  for (const lane of config.lanes) {
    if (!kindsByLane.has(lane?.id) || lanes.has(lane.id) ||
        typeof lane.capabilityVerified !== "boolean" ||
        !(lane.assignedExecutor === null || typeof lane.assignedExecutor === "string")) {
      throw Error("Invalid builder lane");
    }
    lanes.add(lane.id);
    const builder = pool.get(lane.assignedExecutor);
    if (lane.capabilityVerified !== true || builder?.capabilityVerified !== true ||
        builder.enabled !== true) continue;
    for (const kind of kindsByLane.get(lane.id)) {
      if (typeof builder.executors.get(kind) === "function") builder.kinds.push(kind);
    }
  }
  const builders = config.executionEnabled
    ? [...pool.values()].filter(b => b.kinds.length > 0)
    : [];
  return builders.map(({id, capacity, kinds, executors}) => ({
    id, capacity, kinds, enabled: true, capabilityVerified: true,
    executors: new Map(kinds.map(kind => [kind, executors.get(kind)]))
  }));
}
