import { actor, allow, audit, clone, now, uid } from "./model.mjs";
import { updateGlobalLexiconTranslations } from "./localization.mjs";

export const MAX_IMPORT_ROWS = 1000;
export const LEXICON_COLUMNS = ["词条 ID", "简体中文", "适用端"];

export function lexiconWorkbookRows(db, catalog, template = false) {
  const locales = db.locales.filter(locale => locale.id !== "zh-Hans").map(locale => locale.id);
  const entries = db.globalLexicon.filter(entry => entry.catalog === catalog);
  return [[...LEXICON_COLUMNS, ...locales], ...(template ? [] : entries.map(entry => [
    entry.id, entry.text?.["zh-Hans"] || "",
    catalog === "mobile" ? "mobile" : entry.sourceEnds?.length === 1 ? entry.sourceEnds[0] : "both",
    ...locales.map(locale => entry.text?.[locale] || ""),
  ]))];
}

export function previewLexiconImport(db, catalog, sheetRows, note) {
  allow(db, "edit");
  if (!["terminal", "mobile"].includes(catalog)) throw Error("请选择有效词库");
  note = String(note || "").trim();
  if (!note || note.length > 200) throw Error("请填写 1–200 字的导入备注");
  const [header = [], ...rows] = sheetRows;
  const headers = header.map(value => String(value ?? "").trim());
  const allowed = new Set(lexiconWorkbookRows(db, catalog, true)[0]);
  if (!headers.includes("简体中文") || new Set(headers).size !== headers.length || headers.some(key => !allowed.has(key)))
    throw Error("表头无效或重复，请使用当前词库的 Excel 模板");
  if (rows.length > MAX_IMPORT_ROWS) throw Error(`每次最多导入 ${MAX_IMPORT_ROWS} 行`);

  const entries = db.globalLexicon.filter(entry => entry.catalog === catalog);
  const byId = new Map(entries.map(entry => [entry.id, entry]));
  const bySource = new Map();
  for (const entry of entries) {
    const source = entry.text?.["zh-Hans"]?.trim();
    const matches = bySource.get(source) || [];
    matches.push(entry);
    bySource.set(source, matches);
  }
  const seen = new Set(), issues = [], changes = [];
  let unchanged = 0;
  for (const [index, row] of rows.entries()) {
    if (!row.some(value => String(value ?? "").trim())) continue;
    const line = index + 2;
    const fail = message => issues.push({ line, message });
    const cells = Object.fromEntries(headers.map((key, col) => [key, String(row[col] ?? "").trim()]));
    const id = cells["词条 ID"], source = cells["简体中文"], end = cells["适用端"];
    if (!source) { fail("简体中文不能为空"); continue; }
    if (row.slice(headers.length).some(value => String(value ?? "").trim())) {
      fail("存在没有表头的数据列"); continue;
    }
    const matches = bySource.get(source) || [];
    const existing = id ? byId.get(id) : matches[0];
    if ((id && !existing) || (!id && matches.length > 1)) {
      fail(id ? "词条 ID 不在当前词库" : "中文原文对应多条，请填写词条 ID"); continue;
    }
    if (existing && (existing.text?.["zh-Hans"]?.trim() !== source || existing.status === "deprecated")) {
      fail("词条已废弃，或中文原文与词条 ID 不一致"); continue;
    }
    if (!existing) { fail("词条尚未由各端 Git 项目同步，不能通过 Excel 新增"); continue; }
    const key = existing.id;
    if (seen.has(key)) { fail("文件中重复填写了同一词条"); continue; }
    seen.add(key);
    const currentEnd = catalog === "mobile" ? "mobile" : existing?.sourceEnds?.length === 1 ? existing.sourceEnds[0] : "both";
    if (end && (existing ? end !== currentEnd : !(catalog === "mobile" ? ["mobile"] : ["both", "gmind", "deploy"]).includes(end))) {
      fail("适用端无效，或与现有词条不一致"); continue;
    }
    const translations = Object.fromEntries(Object.entries(cells).filter(([locale, value]) =>
      !LEXICON_COLUMNS.includes(locale) && value && value !== existing?.text?.[locale]));
    if (existing && !Object.keys(translations).length) { unchanged++; continue; }
    changes.push({ line, id: existing?.id, revision: existing?.revision, source,
      end: end || currentEnd, translations });
  }
  return { catalog, note, issues, changes, unchanged };
}

export function applyLexiconImport(db, rows, preview) {
  const latest = previewLexiconImport(db, preview.catalog, rows, preview.note);
  if (latest.issues.length || !latest.changes.length ||
      JSON.stringify(latest.changes) !== JSON.stringify(preview.changes))
    throw Error("词库已变化或文件有问题，请重新预览");
  const auditLength = db.audit.length;
  const records = latest.changes.map(change => {
    const existing = change.id && db.globalLexicon.find(entry => entry.id === change.id);
    const before = existing ? clone(existing) : null;
    const entry = existing;
    updateGlobalLexiconTranslations(db, entry.id, change.translations);
    return { id: entry.id, before, revision: entry.revision };
  });
  db.audit.splice(0, db.audit.length - auditLength);
  const batch = { id: uid("LEX-IMPORT"), catalog: latest.catalog, note: latest.note,
    at: now(), actor: actor(db).name, records };
  (db.lexiconImports ||= []).unshift(batch);
  audit(db, "批量导入词库", batch.id, `${records.length} 条 · ${batch.note}`);
  return batch;
}

export function undoLexiconImport(db, id) {
  allow(db, "edit");
  const batch = db.lexiconImports?.find(item => item.id === id);
  if (!batch || batch.undoneAt) throw Error("这次导入已撤销或不存在");
  const entries = new Map(db.globalLexicon.map(entry => [entry.id, entry]));
  if (batch.records.some(record => entries.get(record.id)?.revision !== record.revision))
    throw Error("该批次中有词条已编辑或审核，无法整体撤销");
  const removed = new Set();
  for (const record of batch.records) {
    const current = entries.get(record.id);
    if (record.before) {
      const index = db.globalLexicon.indexOf(current);
      db.globalLexicon[index] = { ...clone(record.before), revision: current.revision + 1, updated: now() };
    } else removed.add(record.id);
  }
  db.globalLexicon = db.globalLexicon.filter(entry => !removed.has(entry.id));
  batch.undoneAt = now();
  batch.undoneBy = actor(db).name;
  audit(db, "撤销词库导入", batch.id, batch.note);
  batch.records = batch.records.map(({ id, before }) => ({ id, added: !before }));
}
