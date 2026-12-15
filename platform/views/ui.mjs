export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const paths = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  box: "M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 5 9-5 M12 12v9",
  image: "M3 4h18v16H3z M3 16l5-5 4 4 3-3 6 6",
  layers: "M12 3l9 5-9 5-9-5z M3 13l9 5 9-5",
  check: "M5 12l4 4L19 6",
  calendar: "M4 6h16v14H4z M4 10h16 M8 3v4 M16 3v4",
  sliders: "M4 8h8 M16 8h4 M4 16h4 M12 16h8 M14 5v6 M8 13v6",
  audio: "M9 18V6l10-2v12 M9 18a3 3 0 1 1-3-3 M19 16a3 3 0 1 1-3-3",
  video: "M3 6h13v12H3z M16 10l5-3v10l-5-3",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v6l4 2",
  arrow: "M4 12h16 M14 6l6 6-6 6",
  plus: "M12 4v16 M4 12h16",
  globe:
    "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M3 12h18 M12 3c-5 4-5 14 0 18 M12 3c5 4 5 14 0 18",
  robot: "M6 8h12v9H6z M12 4v4 M9 12h.1 M15 12h.1",
  home: "M3 11l9-8 9 8 M5 10v11h14V10",
  play: "M8 4l12 8-12 8z",
  gear: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3",
  bell: "M6 10a6 6 0 0 1 12 0v6l2 2H4l2-2z M10 21h4",
  wrench: "M14 3a5 5 0 0 0-5 6l-6 8 4 4 8-10a5 5 0 0 0 6-6l-4 3-3-3z",
};
export const icon = (n) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n] || paths.box}"/></svg>`;
export const button = (action, label, attrs = "", cls = "") =>
  `<button type="button" data-action="${action}" ${attrs} class="${cls}">${label}</button>`;
export const badge = (label, tone = "") =>
  `<span class="badge ${tone}">${esc(label)}</span>`;
export const heading = (k, title, desc, actions = "") =>
  `<header class="page-heading"><div><h1>${esc(title)}</h1>${desc ? `<p>${esc(desc)}</p>` : ""}</div><div class="actions">${actions}</div></header>`;
export const empty = (title, desc, action = "") =>
  `<div class="empty">${icon("box")}<h3>${esc(title)}</h3>${desc ? `<p>${esc(desc)}</p>` : ""}${action}</div>`;
export const field = (name, label, value = "", type = "text", extra = "") =>
  `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
export const select = (name, label, options, value, extra = "") =>
  `<label>${label}<select name="${name}" ${extra}>${options.map(([id, text]) => `<option value="${esc(id)}" ${String(id) === String(value) ? "selected" : ""}>${esc(text)}</option>`).join("")}</select></label>`;
export const date = (t) =>
  t
    ? new Date(t).toLocaleString("zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
export const kindName = (k) =>
  ({
    icon: "图标",
    image: "图片",
    audio: "音频",
    video: "视频",
    text: "文案",
    mode: "图标组",
  })[k] || k;
export const status = (s) =>
  ({
    review: "待审核",
    approved: "已审核",
    running: "执行中",
    paused: "已暂停",
    completed: "已完成",
    pending: "待验证",
    passed: "已通过",
    failed: "失败",
    scheduled: "等待窗口",
    ready: "待生效",
    applied: "已应用",
    downloading: "下载中",
    verifying: "校验中",
  })[s] || s;
export function modal(title, body, form, footer = "保存") {
  return `<form data-form="${form}"><div class="dialog-head"><h2>${esc(title)}</h2>${button("close", "×", 'aria-label="关闭"', "quiet")}</div>${body}<p class="form-error" role="alert"></p><div class="dialog-foot">${button("close", "取消")}${form ? `<button type="submit" class="primary">${footer}</button>` : button("close", footer, "", "primary")}</div></form>`;
}

export function deliveryNav(db,active,scope="") {
  const config=db.configurations.find(c=>c.id===scope);
  const links=[["tests","验证任务"],["releases","版本审核"],["plans","部署计划"]];
  return `<nav class="workspace-tabs" aria-label="发布交付">${links.map(([id,label])=>{
    const query=scope?"?"+new URLSearchParams({[id==="releases"?"configuration":"scheme"]:scope}):"";
    return `<a href="#${id}${esc(query)}" ${active===id?'class="active" aria-current="page"':""}>${label}</a>`;
  }).join("")}</nav>${config?`<div class="scope-strip"><span>当前配置 · ${esc(config.name)}</span><a href="#brands/${encodeURIComponent(config.brandId)}?config=${encodeURIComponent(config.id)}&tab=editor">返回配置</a><a href="#${active}">全部配置</a></div>`:""}`;
}
