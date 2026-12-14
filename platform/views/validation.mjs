import { heading, button, badge, empty, esc, date, status } from "./ui.mjs";
import { MEMBERS, signature } from "../domain/model.mjs";
export function tasks(db, context = "", targetId = "", embedded = false) {
  return (
    (embedded ? "" : heading("QUALITY & VALIDATION", "测试验证", "") +
    `<nav class="workspace-tabs"><a class="active" href="#tests${context ? "?scheme=" + context : ""}">验证任务</a><a href="#plans${context ? "?scheme=" + context : ""}">发布计划</a></nav>`) + `<section class="panel table-wrap"><table><thead><tr><th>验证对象 / 层级</th><th>执行人</th><th>截止时间</th><th>状态</th><th>操作</th></tr></thead><tbody>${
      db.tasks
        .filter(t => (!context || t.configurationId === context) && (!targetId || t.targetId === targetId))
        .map((t) => {
          const stale =
            t.stale ||
            t.signature !== signature(db, t.configurationId, t.targetId);
          return `<tr><td><b>${esc(db.configurations.find((s) => s.id === t.configurationId)?.name)}</b><small>${t.kind === "preview" ? "页面与媒体预览" : "测试机人工验收 · 模拟"} · ${esc(t.snapshotId)}</small></td><td>${esc(MEMBERS.find((m) => m.id === t.assignee)?.name)}</td><td>${date(t.deadline)}${new Date(t.deadline) < new Date() && t.status === "pending" ? badge("已逾期", "red") : ""}</td><td>${badge(stale ? "内容变化，需重验" : status(t.status), stale ? "amber" : t.status === "passed" ? "good" : "")}</td><td><div class="actions">${button("task-detail", "查看验证内容", `data-id="${t.id}"`)}${button("task-result", "记录结果", `data-id="${t.id}" ${stale ? "disabled" : ""}`)}${button("task-reassign", "转交", `data-id="${t.id}"`)}</div></td></tr>`;
        })
        .join("") ||
      (() => {
        const cfg = context
          ? db.configurations.find((c) => c.id === context)
          : null;
        const href = cfg
          ? `#brands/${cfg.brandId}?config=${cfg.id}&tab=changes`
          : "#brands";
        return `<tr><td colspan="5"><div class="empty"><p>还没有验证任务。在品牌工作区的「校验与试发」里安排测试机试发后，任务会出现在这里。</p><a class="button primary" href="${href}">去发起验证</a></div></td></tr>`;
      })()
    }</tbody></table></section>`
  );
}
