import { allow, audit, now, signature, targetForConfiguration } from "./model.mjs";
import { createTasks } from "./validation.mjs";
import { assertDistributionRights } from "./asset-policy.mjs";

export function testSerials(site) {
  return site.testDevices ?? (site.demo || ["BER", "TYO"].includes(site.id)
    ? [`TEST-${site.id}-01`, `TEST-${site.id}-02`] : []);
}

export function registerTestSerials(db, siteId, serials) {
  allow(db, "edit");
  const site = db.sites.find(item => item.id === siteId);
  if (!site) throw Error("站点不存在");
  if (serials.some(sn => db.sites.some(other => other.devices.includes(sn) ||
      (other !== site && testSerials(other).includes(sn)))))
    throw Error("测试机 SN 不能与交付设备或其他站点的测试机重复");
  if ((db.trials || []).some(trial => trial.siteId === siteId &&
      trial.devices.some(device => !["failed", "restored", "cancelled"].includes(device.state) &&
        !serials.includes(device.sn))))
    throw Error("请先恢复或取消仍在试发中的测试机");
  site.testDevices = [...new Set(serials)];
  audit(db, "登记测试机", siteId, site.testDevices.join("、"));
}

export function siteInstant(value, zone) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) throw Error("请选择站点当地日期和时间");
  const local = Date.parse(value + "Z");
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  const matches = [];
  for (let offset = -840; offset <= 840; offset++) {
    const instant = local + offset * 60000;
    const parts = Object.fromEntries(fmt.formatToParts(instant).map(part => [part.type, part.value]));
    if (`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}` === value) matches.push(instant);
  }
  if (matches.length !== 1) throw Error("这个当地时间不存在或遇到夏令时重复，请另选时间");
  return new Date(matches[0]).toISOString();
}

export function createTrial(db, id, input) {
  allow(db, "verify");
  const site = targetForConfiguration(db, id, input.siteId);
  const allowed = testSerials(site);
  if (!input.serials.length || new Set(input.serials).size !== input.serials.length ||
      input.serials.some(sn => !allowed.includes(sn))) throw Error("请选择已登记的测试机 SN");
  const trials = db.trials ||= [];
  if (trials.some(trial => trial.siteId === site.id && trial.devices.some(device =>
    input.serials.includes(device.sn) && ["pending", "applied"].includes(device.state))))
    throw Error("所选测试机还有未结束的试发，请先取消或恢复");
  const config = db.configurations.find(item => item.id === id);
  const group = db.groups.find(item => item.id === site.group);
  const baseline = db.standards.find(item => item.id === config.standardId);
  const compatibility = baseline?.compatibility?.find(item => item.groupId === site.group);
  if (group?.end !== config.end || !group?.versions.includes(site.clientBuild) ||
      (group.models.length && !group.models.includes(site.model)) ||
      (baseline?.compatibility && (!compatibility?.versions.includes(site.clientBuild) ||
        (site.model && !compatibility.models.includes(site.model)))))
    throw Error("站点测试机的机型或客户端版本与当前基线不兼容");
  if (!["window", "immediate"].includes(input.mode)) throw Error("请选择试发时间策略");
  const scheduled = input.mode === "window";
  const startAt = scheduled ? siteInstant(input.start, site.zone) : now();
  const endAt = scheduled ? siteInstant(input.end, site.zone) : "";
  if (scheduled && (endAt <= startAt || endAt <= now())) throw Error("请选择有效且尚未结束的当地时间窗口");
  const contact = input.contact.trim();
  if (input.requiresConfirmation && !contact) throw Error("请填写现场协作人");
  const snapshot = createTasks(db, id, {
    assignee: input.assignee, deadline: scheduled ? endAt : new Date(Date.now() + 86400000).toISOString(),
    devices: input.serials.join("、"), targetId: site.id, selectedChanges: input.selectedChanges,
  });
  const trial = {
    id: snapshot.id, configurationId: id, siteId: site.id, zone: site.zone,
    mode: input.mode, startAt, endAt, contact, requiresConfirmation: input.requiresConfirmation,
    simulated: true,
    devices: input.serials.map(sn => ({
      sn, state: "pending", previous: site.testDeviceVersions?.[sn] ?? null, receipts: [],
    })),
  };
  trials.unshift(trial);
  audit(db, "安排测试机试发", trial.id, input.serials.join("、"));
  return trial;
}

export function recordTrialReceipt(db, id, sn, result, confirmed = false) {
  allow(db, "verify");
  const trial = db.trials?.find(item => item.id === id);
  const device = trial?.devices.find(item => item.sn === sn);
  const site = db.sites.find(item => item.id === trial?.siteId);
  if (!device || !site || !testSerials(site).includes(sn)) throw Error("测试机不存在");
  const active = (site.testDeviceVersions ||= {});
  let at = now();
  if (["applied", "failed"].includes(result) && device.state === "pending") {
    if (trial.requiresConfirmation && !confirmed) throw Error("请先确认现场协作人已就绪");
    if (trial.mode === "window") {
      if (at >= trial.endAt) throw Error("当地试发窗口已结束，请取消后重新安排");
      at = at < trial.startAt ? trial.startAt : at;
    }
    const snapshot = db.snapshots.find(item => item.id === id);
    if (snapshot.signature !== signature(db, trial.configurationId, trial.siteId))
      throw Error("配置已变化，请重新校验后试发");
    assertDistributionRights(db, snapshot);
    if ((active[sn] ?? null) !== device.previous) throw Error("测试机配置已变化，请重新试发");
    if (result === "applied") active[sn] = id;
  } else if (result === "restored" && device.state === "applied") {
    if (active[sn] !== id) throw Error("测试机已应用其他配置");
    active[sn] = device.previous;
    const appliedAt = device.receipts.at(-1).at;
    if (appliedAt > at) at = appliedAt;
  } else if (result !== "cancelled" || device.state !== "pending") {
    throw Error("当前试发状态不支持此操作");
  }
  device.state = result;
  device.receipts.push({ result, at, confirmed, recordedAt: now() });
  audit(db, "模拟试发回执", sn, result);
}

