import {
  allow,
  audit,
  now,
  clone,
  resolved,
  invalidate,
  audioSnapshotFor,
} from "./model.mjs";
export function references(db, id) {
  const out = [];
  for (const s of db.configurations)
    for (const [pid, p] of Object.entries(resolved(db, s.id)))
      for (const slot of p.slots)
        if (slot.asset === id)
          out.push({
            configurationId: s.id,
            scheme: s.name,
            page: pid,
            slot: slot.id,
            label: slot.label,
          });
  for (const s of db.configurations)
    for (const m of Object.values(s.media || {}))
      if (m.assetId === id)
        out.push({
          configurationId: s.id,
          scheme: s.name,
          page: m.page,
          slot: m.slot,
          label: "语音交付文件",
        });
  for (const c of db.configurations)
    for (const entry of audioSnapshotFor(db, c.id))
      for (const [locale, assetId] of Object.entries(entry.audioFiles || {}))
        if (assetId === id)
          out.push({
            configurationId: c.id,
            scheme: c.name,
            page: "audio",
            slot: entry.id,
            label: entry.id + " / " + locale,
          });
  for (const entry of db.audioCatalog || [])
    for (const [model, locales] of Object.entries(entry.audioFiles || {}))
      for (const [locale, assetId] of Object.entries(locales || {}))
        if (assetId === id)
          out.push({
            configurationId: "",
            scheme: "全局机器人音频",
            page: model,
            slot: locale,
            label: `${entry.id} · ${model} · ${locale}`,
          });
  return out;
}
export function updateAsset(db, id, patch) {
  allow(db, "edit");
  const a = db.assets.find((a) => a.id === id);
  if (!a) throw Error("素材不存在");
  if (patch.seriesScope && !db.standards.some(base => base.lineId === patch.seriesScope))
    throw Error("产品系列不存在");
  if (patch.endScope && !db.groups.some(group => group.end === patch.endScope))
    throw Error("适用端不存在");
  if (patch.defaultSlot && (a.brandId || !patch.endScope))
    throw Error("默认资源需要指定适用端，并由公共或产品系列素材提供");
  a.history.unshift({
    at: now(),
    revision: a.revision,
    value: clone({ ...a, history: [] }),
  });
  Object.assign(a, patch);
  a.revision++;
  a.updated = now();
  if (a.reviewStatus === "pending") a.reviewStatus = "draft";
  for (const p of db.profiles) {
    for (const entry of Object.values(p.audioOverrides || {}))
      for (const v of Object.values(entry))
        if (v.assetId === id) {
          v.confirmed = false;
          p.revision++;
        }
  }

  for (const s of db.configurations) {
    for (const m of Object.values(s.media || {}))
      if (m.assetId === id) m.stale = true;
    const pinned = db.standards.find(base => base.id === s.standardId)?.assetRevisions?.[id];
    if (pinned == null || Object.values(s.media || {}).some(m => m.assetId === id))
      invalidate(db, s.id);
  }
  audit(db, "更新共享素材修订", id, "已发布快照保持固定");
}
export function removeAsset(db, id) {
  allow(db, "edit");
  if (
    references(db, id).length ||
    db.snapshots.some((s) => s.assets.some((a) => a.id === id))
  )
    throw Error("素材被方案或验证/发布快照引用，不能删除");
  db.assets = db.assets.filter((a) => a.id !== id);
  audit(db, "删除未引用素材", id);
}
export function restoreAsset(db, id) {
  const a = db.assets.find((a) => a.id === id),
    prev = a?.history.at(0);
  if (!prev) throw Error("没有上一版");
  const { history, revision, id: _, ...value } = prev.value;
  updateAsset(db, id, value);
}
