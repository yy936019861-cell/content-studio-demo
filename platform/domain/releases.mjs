import { assertDistributionRights } from "./asset-policy.mjs";
import { effectiveParameter } from "./parameters.mjs";
import { candidateDatabase } from "./changes.mjs";
import { allow, audit, uid, now, clone, actor } from "./model.mjs";
import { eligibleSnapshot, check } from "./validation.mjs";
import { nextWindow, validTime } from "./schedule.mjs";
export function createPlan(db, input) {
  allow(db, "publish");
  const {
    name,
    configurationIds,
    sites,
    mode,
    start,
    end,
    activation,
    notify,
    recipients,
    confirmDevelopmentBuild = false,
  } = input;
  if (!name.trim() || !sites.length) throw Error("请填写计划名称并选择站点");
  if (
    !["immediate", "local", "preload"].includes(mode) ||
    !["idle", "confirm"].includes(activation) ||
    !["none", "before", "summary", "failure"].includes(notify)
  )
    throw Error("发布策略无效");
  if (notify !== "none" && !recipients.length) throw Error("请选择通知对象");
  if (
    mode !== "immediate" &&
    (!validTime(start) || !validTime(end) || start === end)
  )
    throw Error("请设置有效下载窗口");
  const release = db.configReleases?.find(item => item.id === input.releaseId);
  if (input.releaseId && release?.state !== "approved") throw Error("请先审核端级版本");
  const batches = [];
  for (const id of sites) {
    const site = db.sites.find((x) => x.id === id);
    if (!site || !configurationIds.includes(site.configurationId))
      throw Error("站点与定制方案不匹配");
    if (
      db.plans.some(
        (p) =>
          ["review", "approved", "running", "paused"].includes(p.status) &&
          p.batches.some((b) => b.siteId === site.id),
      )
    )
      throw Error(site.name + "已有未结束的发布计划");
    const snap = release
      ? db.snapshots.find(item => item.id === release.snapshotId && item.configurationId === site.configurationId)
      : eligibleSnapshot(db, site.configurationId, site.id);
    const selected = release ? input.devices?.[id] || [] : site.devices;
    if (!selected.length || new Set(selected).size !== selected.length ||
        selected.some(sn => !site.devices.includes(sn)))
      throw Error(site.name + "：请选择有效设备 SN");
    if (release && snap) assertDistributionRights(db, snap);
    if (release && snap?.target.clientBuild !== site.clientBuild)
      throw Error(site.name + "：客户端构建与验证版本不一致");
    if (
      !snap ||
      check(candidateDatabase(db, snap), site.configurationId, site.id).errors
        .length
    )
      throw Error(`${site.name} 没有当前内容的完整验证结果`);
    if (!release && (snap.baseSnapshotId || null) !== (site.current || null))
      throw Error(site.name + "的已应用版本已变化，请重新生成验证版本");
    if (
      snap.configuration.customer !== site.customer ||
      snap.configuration.agent !== site.agent
    )
      throw Error(`${site.name} 的客户或代理商归属与方案不一致`);
    const config = db.configurations.find(
        (item) => item.id === site.configurationId,
      ),
      targetGroup = db.groups.find((group) => group.id === site.group);
    if (!config || targetGroup?.end !== config.end)
      throw Error(`${site.name} 与配置的客户端内容端不兼容`);
    if (snap.target.group !== site.group || snap.target.model !== site.model)
      throw Error(`${site.name} 与方案适配组或机型不兼容`);
    const group = db.groups.find((item) => item.id === site.group),
      build = db.softwareBranches.find((item) => item.id === site.clientBuild);
    const baseline = db.standards.find(
        (b) => b.id === snap.configuration.standardId,
      ),
      compatibility = baseline?.compatibility?.find(
        (g) => g.groupId === site.group,
      );
    if (
      baseline?.compatibility &&
      (!compatibility ||
        !compatibility.versions.includes(site.clientBuild) ||
        (site.model && !compatibility.models.includes(site.model)))
    )
      throw Error(site.name + "不在所选基线的兼容范围内");
    if (!group?.versions.includes(site.clientBuild))
      throw Error(`${site.name} 的客户端构建不属于当前能力档`);
    if (build?.kind === "development" && !confirmDevelopmentBuild)
      throw Error(`${site.name} 使用开发构建，请确认开发构建下发风险`);
    batches.push({
      id: uid("BATCH"),
      siteId: id,
      clientBuild: site.clientBuild,
      snapshotId: snap.id,
      releaseId: release?.id,
      delivery: release ? {
        mode: "initial",
        files: snap.assets.map(asset => ({ id: asset.id, revision: asset.revision, bytes: asset.bytes || 0 })),
      } : clone(snap.delivery || {}),
      zone: site.zone,
      scheduled:
        mode === "immediate" ? now() : nextWindow(site.zone, start, end),
      previous: site.current,
      status: "scheduled",
      devices: selected.map((sn) => ({
        sn,
        state: "pending",
        previousSnapshotId: site.deviceVersions?.[sn] ?? site.current ?? null,
        previousParameters: clone(site.deviceParameters?.[sn] || {}),
        receipts: [],
      })),
    });
  }
  const p = {
    id: uid("PLAN"),
    ...input,
    name: name.trim(),
    status: "review",
    created: now(),
    createdBy: actor(db).name,
    batches,
    reviews: [],
    simulated: true,
  };
  db.plans.unshift(p);
  audit(db, "创建发布计划", p.id);
  return p;
}
export function approvePlan(db, id, opinion) {
  allow(db, "approve");
  const p = db.plans.find((p) => p.id === id);
  if (!p || p.status !== "review") throw Error("计划不在待审核状态");
  if (!opinion.trim()) throw Error("请填写审核意见");
  p.status = "approved";
  p.reviews.push({
    actor: actor(db).name,
    at: now(),
    opinion,
    result: "approved",
  });
  audit(db, "审核通过", id, opinion);
}
export function launch(db, id) {
  allow(db, "publish");
  const p = db.plans.find((p) => p.id === id);
  if (!p || !["approved", "paused"].includes(p.status))
    throw Error("请先审核，或选择已暂停计划");
  for (const batch of p.batches) if (batch.releaseId) {
    assertDistributionRights(db, db.snapshots.find(item => item.id === batch.snapshotId));
    if (!batch.legacyDeployment) for (const device of batch.devices) {
      if (device.state !== "applied") assertDeviceVersion(db, batch, device);
    }
  }
  p.status = "running";
  audit(db, "启动模拟排期", id);
}
function assertDeviceVersion(db, batch, device) {
  const site = db.sites.find(item => item.id === batch.siteId);
  const active = site?.deviceVersions?.[device.sn] ?? site?.current ?? null;
  if (!site?.devices.includes(device.sn) || site.clientBuild !== batch.clientBuild ||
      active !== (device.previousSnapshotId ?? null))
    throw Error(device.sn + " 的目标归属、客户端构建或生效版本已变化，请重新安排");
}
export function receipt(
  db,
  id,
  batchId,
  sn,
  result,
  { idle = true, confirmed = false, reason = "" } = {},
) {
  allow(db, "publish");
  const p = db.plans.find((p) => p.id === id),
    b = p?.batches.find((b) => b.id === batchId),
    d = b?.devices.find((d) => d.sn === sn);
  if (!d || p.status !== "running") throw Error("当前批次不可接收模拟回执");
  const next = {
    pending: "downloading",
    downloading: "verifying",
    verifying: "ready",
    ready: "applied",
  };
  if (result !== "failed" && next[d.state] !== result)
    throw Error("回执顺序不正确");
  if (result === "failed" && ["applied", "failed"].includes(d.state))
    throw Error("该设备已处于终态");
  if (
    result === "applied" &&
    (!idle || (p.activation === "confirm" && !confirmed))
  )
    throw Error("尚未满足设备空闲或现场确认条件");
  if (result === "failed" && !reason.trim()) throw Error("请填写失败原因");
  if (result === "applied" && b.releaseId) {
    assertDistributionRights(db, db.snapshots.find(item => item.id === b.snapshotId));
    if (!b.legacyDeployment) assertDeviceVersion(db, b, d);
  }
  d.state = result;
  if (result === "applied") {
    const site = db.sites.find((s) => s.id === b.siteId);
    site.deviceVersions ||= {};
    site.deviceVersions[sn] = b.snapshotId;
    const snapshot = db.snapshots.find((x) => x.id === b.snapshotId);
    site.deviceParameters ||= {};
    site.deviceParameters[sn] ||= {};
    for (const [key, param] of Object.entries(snapshot?.parameters || {}))
      site.deviceParameters[sn][key] = effectiveParameter(
        param,
        site.deviceParameters[sn][key],
      );
    d.appliedSnapshotId = b.snapshotId;
    d.appliedParameters = clone(site.deviceParameters[sn]);
  }
  d.receipts.push({ at: now(), state: result, reason, simulated: true });
  b.status = b.devices.every((x) => x.state === "applied")
    ? "completed"
    : b.devices.some((x) => x.state === "failed")
      ? "failed"
      : "running";
  const site = db.sites.find(item => item.id === b.siteId);
  if (b.status === "completed" && site.devices.every(sn => site.deviceVersions?.[sn] === b.snapshotId))
    site.current = b.snapshotId;
  if (result === "failed") {
    p.status = "paused";
    audit(db, "失败自动暂停", id, reason);
  } else if (p.batches.every((x) => x.status === "completed"))
    p.status = "completed";
  audit(db, "模拟设备回执", sn, result);
}
export function retry(db, id, batchId, sn) {
  allow(db, "publish");
  const p = db.plans.find((p) => p.id === id),
    b = p?.batches.find((x) => x.id === batchId),
    d = b?.devices.find((x) => x.sn === sn);
  if (!d || d.state !== "failed") throw Error("仅失败设备可重试");
  d.state = "pending";
  b.status = "scheduled";
  d.receipts.push({ at: now(), state: "retry", simulated: true });
  audit(db, "重试设备", sn);
}
export function pause(db, id) {
  allow(db, "publish");
  const p = db.plans.find((p) => p.id === id);
  if (!p || p.status !== "running") throw Error("计划未运行");
  p.status = "paused";
  audit(db, "暂停计划", id);
}
export function rollback(db, id, selection, reason = "") {
  allow(db, "publish");
  const p = db.plans.find((p) => p.id === id);
  if (!p || !["completed", "paused"].includes(p.status))
    throw Error("当前计划不可回滚");
  if (selection && (!selection.length || !reason.trim())) throw Error("请选择回滚设备并填写原因");
  const chosen = (batch, device) => (!batch.releaseId || device.state === "applied") &&
    (!selection || selection.includes(JSON.stringify([batch.id, device.sn])));
  for (const batch of p.batches) for (const device of batch.devices.filter(item => chosen(batch, item))) {
    const inProgress = db.plans.some(other => other.id !== p.id &&
      ["review", "approved", "running", "paused"].includes(other.status) &&
      other.batches.some(target => target.siteId === batch.siteId &&
        target.devices.some(item => item.sn === device.sn && item.state !== "applied")));
    if (inProgress) throw Error(device.sn + " 已有未结束的发布或回滚任务");
  }
  if (p.batches.some((b) => b.devices.some(d => chosen(b, d)) &&
      (!b.releaseId || b.legacyDeployment) && !b.previous))
    throw Error("首次部署没有历史生效快照，不能伪造回滚");
  for (const b of p.batches) {
    if (!b.devices.some(d => chosen(b, d))) continue;
    const site = db.sites.find((s) => s.id === b.siteId);
    if (b.releaseId && !b.legacyDeployment) {
      for (const device of b.devices.filter(device => chosen(b, device))) {
        const previous = db.snapshots.find(item => item.id === device.previousSnapshotId);
        if (!previous || site.deviceVersions?.[device.sn] !== b.snapshotId)
          throw Error(device.sn + " 无可用历史版本或已应用其他版本");
        assertDistributionRights(db, previous);
      }
      continue;
    }
    if (
      site.current &&
      site.current !== b.snapshotId &&
      site.current !== b.previous
    )
      throw Error("站点已有更新的发布，请单独创建回退计划");
  }
  // Rollback is another explicit receipt cycle, never a label-only success.
  const r = {
    ...clone(p),
    id: uid("ROLLBACK"),
    name: p.name + " · 回滚",
    status: "review",
    created: now(),
    createdBy: actor(db).name,
    reviews: [],
    rollbackOf: p.id,
    rollbackReason: reason.trim(),
  };
  r.batches = p.batches.flatMap(batch => {
    const targets = new Map();
    for (const device of batch.devices) {
      if (!chosen(batch, device)) continue;
      const previous = batch.releaseId && !batch.legacyDeployment ? device.previousSnapshotId : batch.previous;
      if (!targets.has(previous)) targets.set(previous, []);
      targets.get(previous).push({
        sn: device.sn, state: "pending",
        previousSnapshotId: batch.snapshotId, receipts: [],
      });
    }
    return Array.from(targets, ([snapshotId, devices]) => {
      const snapshot = db.snapshots.find(item => item.id === snapshotId);
      return {
        ...clone(batch), id: uid("BATCH"), snapshotId, devices, legacyDeployment: false,
        releaseId: db.configReleases?.find(item => item.snapshotId === snapshotId)?.id,
        previous: batch.snapshotId, status: "scheduled",
        delivery: snapshot ? {
          mode: "initial",
          files: snapshot.assets.map(asset => ({ id: asset.id, revision: asset.revision, bytes: asset.bytes || 0 })),
        } : {},
      };
    });
  });
  if (!r.batches.length) throw Error("没有已应用新版本的设备需要回滚");
  db.plans.unshift(r);
  audit(db, "创建回滚计划", r.id, [id, reason.trim()].filter(Boolean).join(" · "));
  return r;
}
