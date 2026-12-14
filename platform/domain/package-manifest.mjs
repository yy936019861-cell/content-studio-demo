import { eligibleSnapshot } from "./validation.mjs";

export function canExportManifest(db, snap) {
  if (!snap?.configuration?.baselineRelease) return false;
  return db.plans.some(plan =>
    plan.batches.some(batch => batch.snapshotId === snap.id && batch.status === "completed")) ||
    eligibleSnapshot(db, snap.configurationId, snap.targetId)?.id === snap.id;
}

export function packageManifest(db, snapshotId) {
  const snap = db.snapshots.find(item => item.id === snapshotId);
  if (!snap) throw Error("交付快照不存在");
  if (!canExportManifest(db, snap)) throw Error("需要包含基线版本的已验证快照");
  return manifestFromSnapshot(snap);
}

function manifestFromSnapshot(snap) {
  const config = snap.configuration;
  const baseline = config.baselineRelease;
  const assets = new Map(snap.assets.map(asset => [asset.id, asset]));
  const binding = id => {
    const asset = assets.get(id);
    if (!asset) throw Error("快照缺少素材：" + id);
    return { asset_id: id, revision: asset.revision };
  };
  return {
    schema_version: 1,
    package_id: snap.id,
    brand_id: config.brandId,
    baseline_id: baseline.id,
    baseline_version: baseline.version,
    target: {
      client: config.end,
      site_id: snap.targetId,
      model: snap.target.model || null,
      app_version: snap.target.clientBuild || null,
    },
    supported_locales: config.locales,
    default_locale: snap.parameters?.defaultLocale?.value || config.locales[0],
    parameters: snap.parameters,
    localization: snap.configuration.lexiconSnapshot?.entries || [],
    slots: Object.entries(snap.pages).flatMap(([pageId, page]) => page.slots.map(slot => ({
      slot_key: config.end + "/" + pageId + "/" + slot.id,
      ...(slot.asset ? { asset: binding(slot.asset) } : {}),
      ...(slot.text ? { text: slot.text } : {}),
    }))),
    audio: (snap.audioSnapshot || []).map(entry => ({
      id: entry.id,
      text: entry.text,
      files: Object.fromEntries(Object.entries(entry.audioFiles || {})
        .filter(([, id]) => id).map(([locale, id]) => [locale, binding(id)])),
    })),
    assets: snap.assets.map(asset => ({
      asset_id: asset.id, revision: asset.revision, name: asset.name,
      mime: asset.mime || null, bytes: asset.bytes || 0,
    })),
  };
}

export function releaseManifest(db, planId) {
  const plan = db.plans.find(item => item.id === planId);
  if (!plan?.batches.length) throw Error("发布计划没有交付批次");
  const groups = new Map();
  for (const batch of plan.batches) {
    const snapshot = db.snapshots.find(item => item.id === batch.snapshotId);
    if (!snapshot?.configuration?.baselineRelease || !snapshot.configuration.brandId)
      throw Error("批次缺少带品牌和基线的交付快照");
    const manifest = manifestFromSnapshot(snapshot);
    const key = batch.releaseId || JSON.stringify([manifest.brand_id, manifest.baseline_id, manifest.baseline_version]);
    if (!groups.has(key)) groups.set(key, {
      release_id: batch.releaseId || plan.id + "-" + (groups.size + 1),
      brand_id: manifest.brand_id,
      baseline_id: manifest.baseline_id,
      baseline_version: manifest.baseline_version,
      targets: [],
    });
    groups.get(key).targets.push({ batch_id: batch.id, ...manifest, target: { ...manifest.target, site_id: batch.siteId }, device_sns: batch.devices.map(device => device.sn) });
  }
  return { schema_version: 1, package_id: plan.id, plan_id: plan.id, created_at: plan.created, releases: [...groups.values()] };
}
