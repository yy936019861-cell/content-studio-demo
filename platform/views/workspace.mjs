import {
  heading,
  icon,
  button,
  badge,
  empty,
  esc,
  date,
  status,
} from "./ui.mjs";
import { MEMBERS, ROLES } from "../domain/model.mjs";
const roleNames = Object.fromEntries(Object.entries(ROLES).map(([key, role])=>[key,role.name]));
export const NAV = [
  ["workbench", "交付工作台", "grid"],
  ["brands", "品牌定制", "box"],
  ["assets", "内容资产中心", "image"],
  ["internationalization", "国际化中心", "globe"],
  ["baselines", "基线引用", "layers"],
  ["releases", "发布交付中心", "check"],
  ["specs", "系统管理", "sliders"],
];
export function shell(db, route, html, context = "") {
  if (route === "compatibility") route = "specs";
  if (route === "home") route = "workbench";
  if (["plans", "tests", "snapshot"].includes(route)) route = "releases";
  const navItem = ([id,name,glyph]) => `<a href="#${id}" ${route===id?'class="active" aria-current="page"':""} aria-label="${name}">${icon(glyph)}<span>${name}</span>${route===id?"<i></i>":""}</a>`;
  return `<div class="platform"><aside class="sidebar"><a href="#workbench" class="brand"><span>R</span><b>Robot BrandOps<small>品牌配置交付平台</small></b></a><nav class="primary-nav">${NAV.slice(0,-1).map(navItem).join("")}<div class="nav-divider"></div>${NAV.slice(-1).map(navItem).join("")}</nav><div class="side-bottom"><span class="prototype">数据保存在本机</span></div></aside><main><header class="topbar"><span><b>${NAV.find((n) => n[0] === route)?.[1] || "品牌工作区"}</b></span><div class="top-meta">${badge("原型环境", "amber")}<label>预览角色 <select id="actor" aria-label="预览角色">${MEMBERS.map((m) => `<option value="${m.id}" ${db.settings.actor === m.id ? "selected" : ""}>${esc(roleNames[m.role]===m.name?m.name:roleNames[m.role] + " · " + m.name)}</option>`).join("")}</select></label></div></header><div class="page">${html}</div></main></div>`;
}
export function systemWorkspace(db,q="") {
  const roles = Object.entries(ROLES).map(([key,role])=>[key,role.name,
    [["edit","编辑"],["verify","验证"],["approve","审核"],["publish","发布"]].filter(([k])=>role[k]).map(([,name])=>name).join(" · ")]);
  const names = new Map([
    ...db.brands, ...db.configurations, ...db.assets, ...db.sites, ...db.plans,
    ...(db.profiles || []), ...(db.standards || []),
  ].filter(item => item.name).map(item => [item.id, item.name]));
  const auditRows = db.audit.filter(e=>[e.actor,e.object,e.detail,e.action,names.get(e.object)].join(" ").toLowerCase().includes(q.trim().toLowerCase())).slice(0,50).map(event => {
    const detail = String(event.detail ?? "").trim();
    const profiles = detail.split(/\s*\/\s*/);
    const profileList = profiles.every(id => /^PROFILE-[\w-]+$/.test(id));
    const name = names.get(event.object);
    const summary = profileList ? `关联 ${profiles.length} 项配置` : detail || "—";
    const showOriginal = Boolean((name && event.object) || profileList);
    return `<tr><td>${esc(date(event.at))}</td><td>${esc(event.actor)}</td><td>${esc(event.action)}</td>
      <td>${esc(name || event.object || "—")}</td><td>${esc(summary)}
      ${showOriginal ? `<details><summary>查看原始记录</summary>
        <p>对象编号：${esc(event.object || "—")}</p>${profileList ? `<p>${esc(detail)}</p>` : ""}
      </details>` : ""}</td></tr>`;
  }).join("");
  return heading("", "系统管理", "",
    '<a class="button" href="#compatibility">客户端适配规范</a>') +
    `<div class="system-workspace"><section><h2>成员与角色</h2>
    <div class="system-role-grid">${roles.map(([key, role, description]) => {
      const members = MEMBERS.filter(member => member.role === key);
      return `<article class="panel padded"><h3>${role} ${badge(members.length)}</h3>
        <p>${description}</p><ul>${members.map(member =>
          `<li>${esc(member.name)} ${member.id === db.settings.actor ? badge("当前身份") : ""}</li>`).join("")}</ul></article>`;
    }).join("")}</div></section>
    <section class="panel table-wrap"><div class="panel-head"><h2>操作日志</h2><input type="search" data-search aria-label="搜索操作日志" placeholder="操作者、对象或操作" value="${esc(q)}"><small>最多显示最近 50 条匹配记录</small></div>
    <table class="system-audit-table"><thead><tr><th>时间</th><th>操作者</th><th>操作</th><th>对象</th><th>说明</th></tr></thead>
    <tbody>${auditRows || '<tr><td colspan="5">暂无匹配的操作记录。</td></tr>'}</tbody></table></section></div>`;
}
export function specs(db) {
  return (
    heading(
      "COMPATIBILITY",
      "适配与规范",
      "",
      '<a class="button" href="#specs">返回系统管理</a>',
    ) +
    `<div class="scheme-grid">${db.groups.map((g) => `<article class="panel spec-card">${icon("sliders")}<h2>${esc(g.name)}</h2><p>${g.width} × ${g.height}</p><div class="tags">${g.versions.map((v) => badge(v)).join("")}</div><p>${g.models.length ? "支持机型：" + g.models.join(" / ") : "适用客户端：掌上高仙"}</p>${badge(g.confirmed ? "已确认" : "待研发确认", "amber")}</article>`).join("")}</div><section class="panel space-top"><div class="panel-head"><h2>媒体与存储规格</h2>${badge("需求规格 · 适用范围待确认")}</div><table><thead><tr><th>内容类型</th><th>要求</th><th>当前检查能力</th></tr></thead><tbody><tr><td>内容总量</td><td>≤ 300 MB</td><td>按已引用文件去重计算；设备缓存预算待确认</td></tr><tr><td>长 / 短视频</td><td>≤ 20 MB / ≤ 5 MB</td><td>目前检查 20 MB；分类与内容位映射待确认</td></tr><tr><td>封面 / 告警图</td><td>≤ 500 KB / 630 × 420 且 &lt; 500 KB</td><td>按内容位校验</td></tr><tr><td>音频</td><td>按客户端编解码与响度规范</td><td>时长、峰值 / RMS</td></tr></tbody></table></section><section class="panel space-top"><div class="panel-head"><h2>站点与时区</h2></div><div class="table-wrap"><table><thead><tr><th>站点</th><th>客户 / 合作伙伴</th><th>配置组合</th><th>客户端构建</th><th>站点时区</th></tr></thead><tbody>${db.sites.map((s) => `<tr><td>${esc(s.name)}</td><td>${esc(s.customer)}<small>${esc(s.agent)}</small></td><td>${esc(db.configurations.find((x) => x.id === s.configurationId)?.name)}</td><td>${esc(s.clientBuild || "未映射")}</td><td>${esc(s.zone)}</td></tr>`).join("")}</tbody></table></div></section>`
  );
}

