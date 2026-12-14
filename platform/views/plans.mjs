import { heading, button, badge, empty, esc, date, status } from "./ui.mjs";
import { localLabel } from "../domain/schedule.mjs";
export function deploymentState(plan, releaseId) {
  const devices = plan.batches.filter(batch => !releaseId || batch.releaseId === releaseId)
    .flatMap(batch => batch.devices);
  const applied = devices.filter(device => device.state === "applied").length;
  const failed = devices.filter(device => device.state === "failed").length;
  const progress = `${applied}/${devices.length} 台已生效`;
  if (failed) return {
    label: `${failed === devices.length ? "全部失败" : "部分失败"} · ${failed} 台待重试`,
    tone: "red", action: "查看失败并重试", focus: "retry",
  };
  if (plan.status === "completed" || (devices.length && applied === devices.length))
    return { label: `部署完成 · ${progress}`, tone: "good", action: "查看回执" };
  return {
    review: { label: "部署计划待审核", tone: "amber", action: "审核计划", focus: "approve" },
    approved: { label: "部署计划已通过 · 待启动", tone: "amber", action: "启动部署", focus: "launch" },
    running: { label: `部署中 · ${progress}`, action: "查看设备进度" },
    paused: { label: `部署已暂停 · ${progress}`, tone: "amber", action: "恢复执行", focus: "launch" },
  }[plan.status] || { label: status(plan.status), action: "查看计划" };
}

export function deploymentHref(plan, state = deploymentState(plan)) {
  return "#plans/" + encodeURIComponent(plan.id) + (state.focus ? "?focus=" + state.focus : "");
}

export function plans(db, id, context = "") {
  const p = db.plans.find((p) => p.id === id);
  if (p) return detail(db, p);
  return (
    heading(
      "DELIVERY PLANNING",
      "Release 与部署",
      "",
      button(
        "create-plan",
        "创建发布计划",
        `data-configuration="${context}"`,
        "primary",
      ),
    ) +
    `<nav class="workspace-tabs"><a href="#tests${context ? "?scheme=" + context : ""}">验证任务</a><a class="active" href="#plans${context ? "?scheme=" + context : ""}">发布计划</a></nav><section class="panel table-wrap"><table><thead><tr><th>发布计划</th><th>站点 / 批次</th><th>生效方式</th><th>状态</th><th></th></tr></thead><tbody>${
      db.plans
        .filter(
          (p) =>
            !context ||
            p.batches.some(
              (b) =>
                db.sites.find((s) => s.id === b.siteId)?.configurationId ===
                context,
            ),
        )
        .map(
          (p) => {
            const state = deploymentState(p);
            return `<tr><td><b>${esc(p.name)}</b><small>${esc(p.id)} · ${date(p.created)}</small></td><td>${p.batches.length} 个站点</td><td>${p.activation === "idle" ? "空闲后切换" : "现场确认后切换"}</td><td>${badge(state.label, state.tone)}</td><td><a href="${deploymentHref(p, state)}">${state.action}</a></td></tr>`;
          },
        )
        .join("") ||
      '<tr><td colspan="5">先完成方案验证，再创建发布计划。</td></tr>'
    }</tbody></table></section>`
  );
}
function detail(db, p) {
  const state = deploymentState(p);
  const exportable = p.batches.length && p.batches.every(batch => {
    const config = db.snapshots.find(snap => snap.id === batch.snapshotId)?.configuration;
    return config?.baselineRelease && config.brandId;
  });
  return (
    heading(
      "PLAN / " + p.id,
      p.name,
      state.label + " · 模拟部署",
      `<a class="button" href="#plans">全部计划</a>${exportable ? button("download-manifest", "下载发布清单", `data-plan="${esc(p.id)}"`) : ""}${p.status === "review" ? button("approve-plan", "审核计划", `data-id="${p.id}"`, "primary") : ["approved", "paused"].includes(p.status) ? button("launch-plan", p.status === "paused" ? "恢复执行" : "启用模拟排期", `data-id="${p.id}"`, "primary") : p.status === "running" ? button("pause-plan", "暂停", `data-id="${p.id}"`) : ""}${["completed", "paused"].includes(p.status) ? button("rollback-plan", "创建回滚计划", `data-id="${p.id}"`) : ""}`,
    ) +
    (p.rollbackOf ? `<section class="panel padded"><h2>回滚依据</h2><p>来源计划 <a href="#plans/${esc(p.rollbackOf)}">${esc(p.rollbackOf)}</a> · ${esc(p.rollbackReason || "历史记录未填写原因")}</p></section>` : "") +
    `<div class="plan-policy"><div><small>下载策略</small><b>${p.mode === "immediate" ? "立即下载" : p.mode === "preload" ? "预下载，等待生效" : "当地维护窗口"} · ${p.silent ? "静默" : "显示下载提示"}</b><span>${p.start} — ${p.end} · ${p.network === "wifi" ? "仅 Wi-Fi" : "允许网络"}</span></div><div><small>生效条件</small><b>${p.activation === "idle" ? "设备空闲且无任务" : "现场确认且设备空闲"}</b><span>忙碌 / 离线顺延至下一窗口</span></div><div><small>通知策略</small><b>${{ none: "不通知现场", before: "提前通知", summary: "完成后汇总", failure: "仅失败通知" }[p.notify]}</b><span>${p.recipients.map(esc).join(" / ") || "无"} · 当地 09:00–18:00</span></div></div>${p.batches
      .map((b) => {
        const site = db.sites.find((s) => s.id === b.siteId);
        return `<section class="panel space-top"><div class="panel-head"><div><h2>${esc(site.name)} ${badge(status(b.status))}</h2><p>${esc(b.zone)} · 当地 ${localLabel(b.scheduled, b.zone)} / 总部 ${localLabel(b.scheduled, db.settings.operatorZone)} (${db.settings.operatorZone})</p><small>能力档 ${esc(site.group)} / ${esc(site.model || "App")} · 客户端构建 ${esc(b.clientBuild || site.clientBuild || "未映射")}</small><small>${b.releaseId ? `<a href="#releases/${esc(b.releaseId)}">查看端级版本</a> · ` : ""}内容快照 <a href="#snapshot/${esc(b.snapshotId)}" title="查看这次发布的不可变快照">${esc(b.snapshotId)}</a> · ${b.delivery?.mode === "initial" ? "首次部署" : "增量更新"} · ${b.delivery?.files?.length || 0} 个传输文件</small></div></div><div class="table-wrap"><table><thead><tr><th>设备 SN</th><th>部署前 / 实际应用</th><th>最新回执</th><th>说明</th><th>模拟操作</th></tr></thead><tbody>${b.devices.map((d) => `<tr><td>${esc(d.sn)}</td><td><small>部署前：${esc(d.previousSnapshotId || "无记录")}</small><small>应用：${esc(d.appliedSnapshotId || (d.state === "applied" ? b.snapshotId : "等待回执"))}</small>${d.appliedParameters ? `<details><summary>现场参数</summary><pre>${esc(JSON.stringify(d.appliedParameters, null, 2))}</pre></details>` : ""}</td><td>${badge(d.state === "pending" ? "等待回执" : status(d.state), d.state === "applied" ? "good" : d.state === "failed" ? "red" : "")}</td><td>${esc(d.receipts.at(-1)?.reason || "—")}</td><td>${d.state === "failed" ? button("retry-device", "重试", `data-plan="${p.id}" data-batch="${b.id}" data-sn="${d.sn}"`) : !["applied"].includes(d.state) ? button("receipt", "模拟下一步回执", `data-plan="${p.id}" data-batch="${b.id}" data-sn="${d.sn}" ${p.status !== "running" ? "disabled" : ""}`) : "已收到应用回执"}</td></tr>`).join("")}</tbody></table></div><details class="padded"><summary>完整回执明细</summary>${b.devices.flatMap((d) => d.receipts.map((r) => `<p>${esc(d.sn)} · ${date(r.at)} · ${status(r.state)} · ${esc(r.reason || "模拟回执")}</p>`)).join("") || "<p>尚未收到回执。</p>"}</details></section>`;
      })
      .join(
        "",
      )}<section class="panel space-top padded"><h2>审批记录</h2><p>创建：${esc(p.createdBy)} · ${date(p.created)}</p>${p.reviews.map((r) => `<p>${esc(r.actor)} · ${date(r.at)} · ${esc(r.opinion)}</p>`).join("") || "<p>等待审核意见。</p>"}</section>`
  );
}
