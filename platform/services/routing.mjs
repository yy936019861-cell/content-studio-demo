export function journeyContext(db, route) {
  if (
    route.view === "schemes" &&
    db.configurations.some((c) => c.id === route.id)
  )
    return route.id;
  const explicit = route.params.get("scheme");
  if (db.configurations.some((c) => c.id === explicit)) return explicit;
  if (route.view === "snapshot")
    return db.snapshots.find((s) => s.id === route.id)?.configurationId;
  if (route.view === "plans" && route.id) {
    const p = db.plans.find((p) => p.id === route.id);
    const ids = [
      ...new Set(
        p?.batches.map(
          (b) => db.sites.find((s) => s.id === b.siteId)?.configurationId,
        ) || [],
      ),
    ];
    if (ids.length === 1) return ids[0];
  }
  return "";
}

export function brandListRoute({ product = "robot", baseline = "", q = "" } = {}) {
  const params = new URLSearchParams({ product });
  if (baseline) params.set("baseline", baseline);
  if (q) params.set("q", q);
  return "#brands?" + params;
}

export function brandConfigurationRoute(config, tab, filters) {
  const params = new URLSearchParams({ config: config.id, tab });
  if (filters) {
    params.set("product", filters.product || "robot");
    if (filters.baseline) params.set("baseline", filters.baseline);
    if (filters.q) params.set("q", filters.q);
  }
  return "#brands/" + encodeURIComponent(config.brandId) + "?" + params;
}
