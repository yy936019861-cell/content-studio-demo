import { deliveryNav } from "./ui.mjs";
import { deploymentHref, deploymentState } from "./plans.mjs";
import { END_NAMES } from "../domain/brands.mjs";
import { badge, button, esc, heading } from "./ui.mjs";
import { actor, ROLES } from "../domain/model.mjs";
import { localLabel } from "../domain/schedule.mjs";

const reviewLabels = {
  approved: "审核通过", review: "待审核", rejected: "审核退回", historical: "历史版本",
};

function releaseDeployments(db, id) {
  return db.plans.filter(plan => plan.batches.some(batch => batch.releaseId === id));
}

function releaseStatus(release, deployments) {
  const latest = deployments.find(plan => !plan.rollbackOf);
  if (release.state === "approved") {
    return latest ? deploymentState(latest, release.id)
      : { label: "审核通过 · 待部署", tone: "amber", action: "选择部署设备" };
  }
  return { label: reviewLabels[release.state], tone: release.state === "rejected" ? "red" : "amber" };
}

export function releaseCenter(db, id, configurationId = "") {
  const scope = configurationId ? "?configuration="+encodeURIComponent(configurationId) : "";
  if (id) {
    const release = db.configReleases.find(item => item.id === id);
    if (!release) return heading("", "找不到版本", "", '<a href="#releases">返回版本中心</a>');
    const snapshot = db.snapshots.find(item => item.id === release.snapshotId);
    const config = db.configurations.find(item => item.id === release.configurationId);
    const deployments = releaseDeployments(db, id);
    const state = releaseStatus(release, deployments);
    const permissions = ROLES[actor(db).role];
    const review = release.state === "review" && permissions.approve ? `<form class="panel padded" data-form="review-release">
      <input type="hidden" name="id" value="${esc(id)}">
      <label>审核意见<textarea name="opinion" required></textarea></label>
      <label>审核结果<select name="decision"><option value="approved">批准</option><option value="rejected">退回编辑</option></select></label>
      <button class="primary">提交审核结果</button><p class="form-error" role="alert"></p></form>` : "";
    return heading("", `${END_NAMES[release.end]} · ${release.version ? "R" + release.version : "历史版本"}`,
      `${config?.name || ""} · ${state.label}`,
      `<a class="button" href="#releases${scope}">返回版本列表</a>` +
      (release.state === "approved" && permissions.publish ? button("create-plan", "选择站点与设备 SN", `data-release="${esc(id)}"`, "primary") : "")) +
      `<section class="panel padded"><h2>审核依据</h2><p><a href="#snapshot/${esc(release.snapshotId)}">查看冻结内容与验证记录</a></p>
      <p>${badge(reviewLabels[release.state])}</p>
      <p>提交者：${esc(release.submittedBy || "历史记录")} · 目标站点：${esc(snapshot?.target?.name || snapshot?.targetId || "未记录")}</p>
      ${(release.evidence || []).map(item => `<p><b>${item.kind === "device" ? "设备验证" : "网页预览"}${item.simulated ? "（模拟）" : ""}</b> · ${esc(item.evidence)}</p>`).join("")}
      ${release.trialEvidence ? `<h3>测试机生效回执（模拟）</h3><ul>${release.trialEvidence.devices.map(device => {
        const applied = device.receipts.find(receipt => receipt.result === "applied");
        return `<li>${esc(device.sn)} · ${esc(localLabel(applied.at, release.trialEvidence.zone))}（${esc(release.trialEvidence.zone)}）${applied.confirmed ? " · 现场已确认" : ""}</li>`;
      }).join("")}</ul>` : ""}
      ${release.review ? `<p>${esc(release.review.actor)} · ${esc(release.review.opinion)}</p>` : ""}
      <details><summary>冻结的资产修订 · ${snapshot?.assets.length || 0} 项</summary>
      <ul>${(snapshot?.assets || []).map(asset => `<li>${esc(asset.name)} · R${esc(asset.revision)} · ${esc(asset.id)}</li>`).join("")}</ul></details></section>
      ${review}
      ${release.state === "rejected" && config ? `<p><a class="button" href="#brands/${esc(config.brandId)}?config=${esc(config.id)}&tab=editor">回到编辑配置</a></p>` : ""}
      <section class="panel padded"><h2>部署与回滚记录</h2>
      ${deployments.map(plan => {
        const state = deploymentState(plan, id);
        return `<a class="work-row" href="${deploymentHref(plan, state)}"><strong>${esc(plan.name)}</strong>${badge(state.label, state.tone)}<span>${state.action}</span></a>`;
      }).join("") || "<p>暂无关联部署。</p>"}</section>`;
  }
  return heading("", "发布交付中心","") + deliveryNav(db,"releases",configurationId) +
    `<section class="panel padded">${[...db.configReleases].reverse().filter(item => !configurationId || item.configurationId === configurationId).map(item => {
      const config = db.configurations.find(c => c.id === item.configurationId);
      const state = releaseStatus(item, releaseDeployments(db, item.id));
      return `<a class="work-row" href="#releases/${esc(item.id)}${scope}">
        <span>${esc(config?.name || item.configurationId)} · ${esc(END_NAMES[item.end])} · ${item.version ? "R" + item.version : "历史版本"}</span>
        ${state.label !== reviewLabels[item.state] && state.label !== "审核通过 · 待部署" ? badge(reviewLabels[item.state], "good") : ""}
        ${badge(state.label, state.tone)}<span>${item.state==="review"?"查看审核":item.state==="rejected"?"查看退回意见":"查看版本"}</span></a>`;
    }).join("") || '<p>暂无版本。请先在品牌配置中完成验证并提交审核。</p><a href="#brands">打开品牌与配置</a>'}</section>`;
}
