// Older catalogs used one row for several clients. Split only shared rows
// that included mobile so each catalog can be edited independently.
export function migrateLexiconScopes(db) {
  if (db.lexiconScopeVersion === 1) return false;
  const rows = [];
  for (const entry of db.globalLexicon || []) {
    const ends = entry.sourceEnds?.length ? entry.sourceEnds : ["gmind", "deploy", "mobile"];
    const terminal = ends.filter(end => end === "gmind" || end === "deploy");
    if (terminal.length) rows.push({ ...entry, sourceEnds: terminal, catalog: "terminal" });
    if (ends.includes("mobile")) rows.push({
      ...structuredClone(entry),
      ...(terminal.length ? { id: `${entry.id}/mobile`, originalId: entry.id } : {}),
      sourceEnds: ["mobile"],
      catalog: "mobile",
    });
    if (!terminal.length && !ends.includes("mobile")) rows.push(entry);
  }
  db.globalLexicon = rows;
  db.lexiconScopeVersion = 1;
  return true;
}
