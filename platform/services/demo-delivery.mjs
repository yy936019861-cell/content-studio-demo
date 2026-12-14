import { brandConfigs, createBrand, createScene } from "../domain/brands.mjs";
import { clone, resolved, updateSlot } from "../domain/model.mjs";
import { createTasks, taskResult } from "../domain/validation.mjs";
import { reviewRelease, submitRelease } from "../domain/config-releases.mjs";
import { approvePlan, createPlan, launch, receipt, rollback } from "../domain/releases.mjs";

function verify(db, config, site, evidence, devicePassed = true) {
  const snapshot = createTasks(db, config.id, {
    assignee: "lin",
    deadline: new Date(Date.now() + 7 * 86400000).toISOString(),
    devices: site.devices[0],
    targetId: site.id,
  });
  for (const task of db.tasks.filter(item => item.snapshotId === snapshot.id)) {
    const isDevice = task.kind === "device";
    taskResult(db, task.id, {
      status: isDevice && !devicePassed ? "failed" : "passed",
      evidence: "示例：" + (isDevice ? evidence : "网页预览中已检查入口文案和页面布局。"),
    });
  }
}

function completeDevice(db, plan, sn) {
  for (const state of ["downloading", "verifying", "ready", "applied"])
    receipt(db, plan.id, plan.batches[0].id, sn, state);
}

function deploy(db, release, site, name, partial = false) {
  const plan = createPlan(db, {
    name: name + "（示例）", releaseId: release.id,
    configurationIds: [site.configurationId], sites: [site.id],
    devices: { [site.id]: site.devices }, mode: "immediate", activation: "idle",
    notify: "none", recipients: [], confirmDevelopmentBuild: true,
  });
  approvePlan(db, plan.id, "示例：确认站点、设备 SN 和生效方式。");
  launch(db, plan.id);
  completeDevice(db, plan, site.devices[0]);
  if (partial) {
    receipt(db, plan.id, plan.batches[0].id, site.devices[1], "downloading");
    receipt(db, plan.id, plan.batches[0].id, site.devices[1], "failed", {
      reason: "示例：设备下载超时，保留上一个生效版本。",
    });
  } else completeDevice(db, plan, site.devices[1]);
  return plan;
}

function seedScenario(db, brand, sceneName, code, partial) {
  const scene = createScene(db, brand.id, sceneName);
  const config = brandConfigs(db, brand.id).find(item => item.sceneId === scene.id && item.end === "gmind");
  const group = db.groups.find(item => item.end === config.end);
  const site = {
    id: "DEMO-FLOW-" + code, name: sceneName + "站点（示例）",
    customer: config.customer, agent: config.agent, zone: "Asia/Shanghai", group: group.id,
    model: "S", clientBuild: group.versions[0], configurationId: config.id,
    devices: [`DEMO-FLOW-${code}-01`, `DEMO-FLOW-${code}-02`], current: null, demo: true,
  };
  db.sites.push(site);
  const page = Object.values(resolved(db, config.id)).find(item =>
    item.slots.some(slot => slot.kind === "text" && slot.text?.["zh-Hans"]));
  const slot = page.slots.find(item => item.kind === "text" && item.text?.["zh-Hans"]);
  const edit = text => updateSlot(db, config.id, page.id, slot.id, {
    text: { ...slot.text, "zh-Hans": text },
  });
  edit(sceneName + "清洁");
  verify(db, config, site, "设备空闲后完成试用，入口可点击。");
  const initial = submitRelease(db, config.id, site.id);
  reviewRelease(db, initial.id, "示例：文案已确认，可部署到两台样机。");
  deploy(db, initial, site, sceneName + "首次发布");

  edit(sceneName + "模式");
  verify(db, config, site, "现场确认入口可操作，等待审核文案。");
  const rejected = submitRelease(db, config.id, site.id);
  reviewRelease(db, rejected.id, "示例：入口名称缺少「清洁」，请补齐后重新验证。", "rejected");

  edit(sceneName + "清洁模式");
  verify(db, config, site, "首次试用时离线，未拿到候选配置。", false);
  verify(db, config, site, "恢复网络后复测通过，已确认修改后的入口文案。");
  const approved = submitRelease(db, config.id, site.id);
  reviewRelease(db, approved.id, "示例：退回问题已修复，同意重新发布。");
  const plan = deploy(db, approved, site, sceneName + "复测后发布", partial);
  const targets = plan.batches[0].devices.filter(item => item.state === "applied");
  const recovery = rollback(db, plan.id, targets.map(item => JSON.stringify([plan.batches[0].id, item.sn])),
    partial ? "示例：一台下载失败，已升级设备先恢复到原版本。" : "示例：现场要求恢复上一版入口文案。");
  approvePlan(db, recovery.id, "示例：确认设备当前版本和回滚目标。");
  launch(db, recovery.id);
  for (const device of targets) completeDevice(db, recovery, device.sn);
}

export function installDemoDelivery(db) {
  if (db.demoDeliveryVersion) return false;
  const next = clone(db);
  next.settings.actor = "lead";
  try {
    const brand = createBrand(next, { name: "远山园区（交付示例）", baselineId: "BASE-A6-7" });
    brand.demo = true;
    seedScenario(next, brand, "园区大堂", "LOBBY", false);
    seedScenario(next, brand, "园区连廊", "HALL", true);
    // Keep the samples behind existing configurations in default selectors.
    const existingIds = new Set(db.configurations.map(item => item.id));
    next.configurations = [...db.configurations, ...next.configurations.filter(item => !existingIds.has(item.id))];
    next.settings.actor = db.settings.actor;
    next.demoDeliveryVersion = 1;
    Object.assign(db, next);
    return true;
  } catch (error) {
    console.warn("未能预置交付示例，已有工作区数据未修改。", error);
    return false;
  }
}
