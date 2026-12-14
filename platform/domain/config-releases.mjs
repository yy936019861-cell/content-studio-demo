import { assertDistributionRights } from "./asset-policy.mjs";
import { allow, audit, uid, now, actor } from "./model.mjs";
import { eligibleSnapshot } from "./validation.mjs";

export function migrateReleases(db) {
  if (db.configReleases) {
    const historical = new Set(db.configReleases.filter(item => item.state === "historical").map(item => item.id));
    let changed = false;
    for (const plan of db.plans) for (const batch of plan.batches) {
      if (!historical.has(batch.releaseId) || batch.legacyDeployment !== undefined ||
          batch.devices.some(device => "previousSnapshotId" in device)) continue;
      batch.legacyDeployment = true;
      changed = true;
    }
    return changed;
  }
  db.configReleases = [];
  for (const plan of db.plans) {
    for (const batch of plan.batches) {
      const snapshot = db.snapshots.find(item => item.id === batch.snapshotId);
      const config = snapshot?.configuration;
      if (!config?.brandId || !config.end) continue;
      let release = db.configReleases.find(item => item.snapshotId === snapshot.id);
      if (!release) {
        release = {
          id: uid("REL"), brandId: config.brandId, end: config.end,
          configurationId: snapshot.configurationId, snapshotId: snapshot.id,
          state: "historical", created: snapshot.created,
        };
        db.configReleases.push(release);
      }
      batch.releaseId = release.id;
      batch.legacyDeployment = true;
    }
  }
  return true;
}

export function submitRelease(db, configurationId, siteId) {
  allow(db, "edit");
  const snapshot = eligibleSnapshot(db, configurationId, siteId);
  if (!snapshot || snapshot.targetId !== siteId) throw Error("请先完成此现场配置的两项验证");
  const trial = db.trials?.find(item => item.configurationId === configurationId && item.siteId === siteId);
  if (trial && trial.id !== snapshot.id) throw Error("请先完成最新一轮测试机试发和人工验收");
  assertDistributionRights(db, snapshot);
  const entries = db.configReleases;
  if (entries.some(item => item.snapshotId === snapshot.id && item.state !== "historical"))
    throw Error("此验证快照已提交审核");
  const release = {
    id: uid("REL"), configurationId, snapshotId: snapshot.id,
    brandId: snapshot.configuration.brandId, end: snapshot.configuration.end,
    version: 1 + entries.filter(item => item.configurationId === configurationId && item.version).length,
    state: "review", created: now(), submittedBy: actor(db).name,
    ...(trial ? { trialEvidence: structuredClone(trial) } : {}),
    evidence: db.tasks.filter(task => task.snapshotId === snapshot.id && task.status === "passed")
      .map(task => ({
        kind: task.kind,
        evidence: task.evidence,
        simulated: Boolean(task.simulated),
        history: structuredClone(task.history || []),
      })),
  };
  entries.push(release);
  audit(db, "提交端级版本审核", release.id, snapshot.id);
  return release;
}

export function reviewRelease(db, id, opinion, decision = "approved") {
  allow(db, "approve");
  const release = db.configReleases.find(item => item.id === id);
  if (release?.state !== "review" || !opinion.trim()) throw Error("请选择待审核版本并填写意见");
  if (!["approved", "rejected"].includes(decision)) throw Error("请选择有效审核结果");
  if (decision === "approved")
    assertDistributionRights(db, db.snapshots.find(item => item.id === release.snapshotId));
  release.state = decision;
  release.review = { opinion: opinion.trim(), at: now(), actor: actor(db).name };
  audit(db, decision === "approved" ? "批准端级版本" : "退回端级版本", id, opinion);
}
