export function authorizationIssue(asset) {
  if (asset.retired) return "已停用";
  if (asset.expiry && asset.expiry < new Date().toISOString().slice(0, 10)) return "授权已到期";
  return "";
}

export function compatibleAsset(slot, asset, config, baseline) {
  if (authorizationIssue(asset)) return false;
  if (asset.kind !== (slot.kind === "mode" ? "icon" : slot.kind)) return false;
  if (asset.brandId && asset.brandId !== config?.brandId) return false;
  if (asset.endScope && asset.endScope !== config?.end) return false;
  if (asset.seriesScope && asset.seriesScope !== baseline?.lineId) return false;
  const spec = slot.spec || {};
  return (!spec.width || asset.width === spec.width || asset.kind === "icon") &&
    (!spec.height || asset.height === spec.height || asset.kind === "icon") &&
    (!spec.maxBytes || !asset.bytes || asset.bytes <= spec.maxBytes);
}

export function assertDistributionRights(db, snapshot) {
  for (const frozen of snapshot.assets) {
    const current = db.assets.find(asset => asset.id === frozen.id);
    const issue = current ? authorizationIssue(current) : "资产已不存在";
    if (issue) throw Error(`${frozen.name}：${issue}，不能继续分发`);
    // A newer revision cannot silently renew an older file's license.
    if (frozen.expiry && authorizationIssue({ expiry: frozen.expiry }))
      throw Error(`${frozen.name}：冻结版本授权已到期，请提交新版本`);
  }
}
