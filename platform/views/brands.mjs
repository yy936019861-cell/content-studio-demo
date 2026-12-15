import { brandConfigurationRoute, brandListRoute } from "../services/routing.mjs";
import { check, eligibleSnapshot } from "../domain/validation.mjs";
import {
  esc,
  button,
  badge,
  heading,
  date,
  status,
  select,
  field,
  modal,
} from "./ui.mjs";
import { brandConfigs, END_NAMES } from "../domain/brands.mjs";
import { parameterValues, PARAMETER_DEFS } from "../domain/parameters.mjs";
import { schemeLocalizationUpdates, localizationCoverage } from "../domain/localization.mjs";
import { changeList } from "../domain/changes.mjs";
import { resolved, audioSnapshotFor, resolveConfiguration, configurationLexicon } from "../domain/model.mjs";
import { assetVisual } from "./assets.mjs";
import { tasks } from "./validation.mjs";
import { deploymentHref, deploymentState } from "./plans.mjs";
import { testSerials } from "../domain/trials.mjs";
import { localLabel } from "../domain/schedule.mjs";
export function baselines(db, q="") {
  const list = db.standards.filter(base=>[base.name,base.id,...base.ends.map(end=>END_NAMES[end]),...(base.compatibility||[]).flatMap(g=>g.versions||[])].join(" ").toLowerCase().includes(q.trim().toLowerCase()));
  const slots = (pages) =>
    pages.reduce((n, p) => n + (p.slots?.length || 0), 0);
  const published = list.filter((s) => s.status === "published").length;
  const pagesOf = (s) =>
    Object.values(s.pages || {}).filter((p) => !s.ends || s.ends.includes(p.end));
  const totalSlots = list.reduce((n, s) => n + slots(pagesOf(s)), 0);
  return (
    heading(
      "OFFICIAL BASELINE",
      "基线引用",
      "",
      `<input type="search" data-search aria-label="搜索基线" placeholder="搜索基线、客户端或构建版本" value="${esc(q)}">`,
    ) +
    `<div class="scale-summary"><b>${list.length}</b><span>基线</span><span class="sep"></span><b>${published}</b><span>已发布</span><span class="sep"></span><b>${list.length - published}</b><span>草稿</span><span class="sep"></span><b>${totalSlots}</b><span>可定制位置</span></div>` +
    `<section class="panel scale-table"><table><thead><tr><th>基线</th><th>适用客户端</th><th>兼容构建</th><th>可定制范围</th><th>状态</th><th></th></tr></thead><tbody>${list
      .map((s) => {
        const versions = [
          ...new Set((s.compatibility || []).flatMap((g) => g.versions || [])),
        ];
        const pages = pagesOf(s);
        return `<tr><td><b>${esc(s.name)}</b><small>${esc(s.id)} · R${s.version}</small></td><td><span class="end-chips">${(s.ends || []).map((e) => `<i>${esc(END_NAMES[e] || e)}</i>`).join("")}</span></td><td>${versions.slice(0, 2).map((v) => `<i class="build-chip">${esc(v)}</i>`).join("")}${versions.length > 2 ? `<i class="build-chip more">+${versions.length - 2}</i>` : ""}</td><td>${pages.length} 个页面<small>${slots(pages)} 个可定制内容位</small></td><td>${badge(s.status === "published" ? "已发布" : "草稿", s.status === "published" ? "good" : "amber")}</td><td><div class="row-actions baseline-row-actions">${button("baseline-detail", "详情", `data-id="${esc(s.id)}" aria-label="详情：${esc(s.name)}"`)}<a class="button" href="${esc(brandListRoute({ product: s.lineId, baseline: s.id }))}">查看定制品牌</a></div></td></tr>`;
      })
      .join("") || '<tr><td colspan="6" class="empty">未找到匹配的基线，请更换关键词。</td></tr>'}</tbody></table></section>`
  );
}
export function brandList(db, filters) {
  const { product, baseline, q } = filters;
  const query = q.trim().toLowerCase();
  const brands = new Map(db.brands.filter(brand => !brand.systemBrand &&
    `${brand.name} ${brand.customer || ""}`.toLowerCase().includes(query))
    .map(brand => [brand.id, brand]));
  const byBaseline = new Map();
  for (const config of db.configurations) {
    if (!brands.has(config.brandId)) continue;
    const entries = byBaseline.get(config.standardId) || new Map();
    const key = `${config.brandId}/${config.end}`;
    if (!entries.has(key) || !config.sceneId) entries.set(key, config);
    byBaseline.set(config.standardId, entries);
  }

  const productBases = db.standards.filter(base => base.lineId === product);
  const visibleBases = (query ? db.standards : productBases).filter(base =>
    (!baseline || query || base.id === baseline) && (!query || byBaseline.has(base.id)));
  const groups = new Map();
  for (const base of visibleBases) {
    const key = base.lineId === "app" ? base.lineId : base.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(base);
  }

  const renderGroup = bases => {
    const isApp = bases[0].lineId === "app";
    const title = isApp ? "掌上高仙版本线" : bases[0].name;
    const entries = new Map();
    for (const base of bases) {
      for (const config of byBaseline.get(base.id)?.values() || []) {
        const brand = brands.get(config.brandId);
        const configs = entries.get(brand) || [];
        configs.push({ config, base });
        entries.set(brand, configs);
      }
    }
    const create = bases.filter(base => base.status === "published").map(base =>
      button("brand-create", isApp && bases.length > 1 ? `新建品牌 · ${base.name}` : "新建品牌",
        `data-baseline="${esc(base.id)}"`, "primary")).join("");
    return `<section class="panel brand-baseline-group">
      <div class="panel-head"><div><h2>${esc(title)}</h2><small>${isApp ? "版本线" : "机器人端基线"} · ${entries.size} 个定制品牌</small></div><div class="actions">${create}</div></div>
      ${[...entries].map(([brand, configs]) => {
        const target = ({ config }) => esc(brandConfigurationRoute(config, "editor", filters));
        return `<div class="brand-group-row"><a class="brand-group-name studio-tile" href="${target(configs[0])}"><strong>${esc(brand.name)}</strong>${brand.customer && brand.customer !== brand.name ? `<small>${esc(brand.customer)}</small>` : ""}</a>
          <div class="actions">${configs.map(entry => `<a class="button" href="${target(entry)}">${esc(END_NAMES[entry.config.end])}${isApp ? " · " + esc(entry.base.name) : ""}${entry.config.sceneId ? " · " + esc(entry.config.scene) : ""}</a>`).join("")}</div></div>`;
      }).join("") || '<p class="padded">该范围暂无定制品牌。</p>'}
    </section>`;
  };

  return heading("", "品牌定制", "") +
    `<div class="filterbar brand-list-toolbar">
      <nav class="tabs" aria-label="产品端">${[["robot", "机器人端"], ["app", "掌上高仙"]].map(([id, label]) =>
        `<a class="button ${product === id ? "primary" : ""}" ${product === id ? 'aria-current="page"' : ""} href="${brandListRoute({ product: id })}">${label}</a>`).join("")}</nav>
      <div class="actions"><label>具体基线 <select data-brand-baseline aria-label="筛选具体基线">${[
        ["", "全部基线"], ...productBases.map(base => [base.id, base.name]),
      ].map(([id, name]) => `<option value="${esc(id)}" ${id === baseline ? "selected" : ""}>${esc(name)}</option>`).join("")}</select></label>
      <input data-search aria-label="搜索品牌" placeholder="搜索全部品牌或客户" value="${esc(q)}"></div>
    </div>
    ${query ? '<p class="brand-search-caption" role="status">正在搜索全部产品端</p>' : ""}
    ${[...groups.values()].map(renderGroup).join("") || '<p class="empty">没有匹配的定制品牌。</p>'}`;
}
export function brandHeader(db, c, tab, filters) {
  const b = db.brands.find((b) => b.id === c.brandId),
    configs = brandConfigs(db, b.id),
    base = db.standards.find((s) => s.id === c.standardId);
  const url = (x, t = tab) => esc(brandConfigurationRoute(x, t, filters));
  const upgrade = `${db.standards.some(standard => standard.ends.includes(c.end) &&
    standard.status === "published" && (standard.version || 0) > (base.version || 0))
    ? button("brand-upgrade", "升级基线", `data-brand="${esc(b.id)}" data-end="${esc(c.end)}"`) : ""}`;
  const brandActions = button("brand-settings", "品牌设置", `data-brand="${esc(b.id)}"`);
  const sceneActions = button("scene-create", "新增现场配置", `data-brand="${esc(b.id)}"`) +
    (b.scenes.length ? button("scene-copy", "复制配置", `data-brand="${esc(b.id)}"`) : "");
  const editing = tab === "editor";
  const moreActions = `<details class="editor-scope-actions">
    <summary class="button">配置操作</summary>
    <div class="panel editor-scope-action-list">${sceneActions}${brandActions}
      <a class="button" href="${url(c, "sites")}">站点与设备</a>
    </div></details>`;
  return `<header class="brand-workspace${editing ? " brand-workspace-editing" : ""}">
    <div class="brand-title"><div><a href="${esc(brandListRoute(filters))}">返回品牌定制</a><h1>${esc(b.name)}</h1></div>
    <div class="actions">${badge(END_NAMES[c.end] + " · " + (c.sceneId ? c.scene : "品牌通用") + " · " + base.name)}
      ${upgrade}${editing ? "" : brandActions}</div></div><div class="brand-context">${tab === "overview" ? "" : `<label>现场配置<select data-brand-route>${configs
    .filter((x) => x.end === c.end)
    .map(
      (x) =>
        `<option value="${url(x)}" ${x.id === c.id ? "selected" : ""}>${esc(x.sceneId ? x.scene : "品牌通用（默认）")}</option>`,
    )
    .join("")}</select></label><label>产品端<select data-brand-route>${configs
    .filter((x) => x.sceneId === c.sceneId)
    .map((x) => `<option value="${url(x, tab==="audio" && x.end==="mobile"?"text":tab)}" ${x.id === c.id ? "selected" : ""}>${END_NAMES[x.end]}</option>`)
    .join("")}</select></label>`}${editing ? moreActions : sceneActions}
    ${tab === "overview" || editing ? "" : `<a href="${url(c, "sites")}">站点与设备</a>`}</div>${tab === "overview" ? "" : `<nav class="workspace-tabs" aria-label="当前配置">${[
    ["overview", "配置总览"],
    ["editor", "页面编辑"],
    ["text", "文案"],
    ...(c.end==="mobile"?[]:[["audio", "音频"]]),
    ["parameters", "基础参数"],
    ["changes", "校验与试发"],
    ["review", "审核与发布"],
    ["history", "部署记录"],
  ]
  .map(
      ([key, name]) =>
        `<a ${key === tab ? 'class="active" aria-current="page"' : ""} href="${key === "review" ? "#releases?configuration=" + encodeURIComponent(c.id) : url(c, key)}">${name}</a>`,
    )
    .join("")}</nav>`}</header>`;
}
export function brandOverview(db, current, filters) {
  const configs = brandConfigs(db, current.brandId);
  const productEnds = Object.entries(END_NAMES).filter(([end]) => configs.some(config => config.end === end));
  const scopes = new Map();
  for (const config of configs) {
    const key = config.sceneId || "";
    if (!scopes.has(key)) scopes.set(key, []);
    scopes.get(key).push(config);
  }
  function cell(config) {
    if (!config) return '<span class="muted">未配置</span>';
    const route = tab => esc(brandConfigurationRoute(config, tab, filters));
    const sites = db.sites.filter(site => site.configurationId === config.id);
    const baseline = db.standards.find(item => item.id === config.standardId);
    const releases = [...(db.configReleases || [])].reverse().filter(item =>
      item.configurationId === config.id && item.state !== "historical");
    const release = releases[0];
    const plans = db.plans.filter(plan => plan.batches.some(batch =>
      sites.some(site => site.id === batch.siteId)));
    const inProgress = plans.find(plan => ["review", "approved", "running", "paused"].includes(plan.status));
    const verified = sites.some(site => {
      const snapshot = eligibleSnapshot(db, config.id, site.id);
      return snapshot && !releases.some(item => item.snapshotId === snapshot.id);
    });
    const validation = db.tasks.some(task => task.configurationId === config.id &&
      !task.stale && task.status === "pending");
    let next = ["编辑配置", route("editor")];
    if (sites.length) next = ["检查变更", route("changes")];
    if (release) next = [release.state === "review" ? "审核版本" : release.state === "rejected" ? "查看退回意见" : "查看版本与部署",
      `#releases/${encodeURIComponent(release.id)}`];
    if (validation) next = ["完成校验", route("changes")];
    if (verified) next = ["提交版本", route("changes")];
    if (inProgress) {
      const state = deploymentState(inProgress);
      next = [state.action, deploymentHref(inProgress, state)];
    }
    return `<div class="scope-cell${config.id === current.id ? " scope-cell-current" : ""}" ${config.id === current.id ? 'aria-current="true"' : ""}>
      <strong>${esc(baseline?.name || "尚未绑定基线")}</strong>
      <span>${sites.length} 个站点 · ${sites.reduce((sum, site) => sum + site.devices.length, 0)} 个 SN</span>
      ${release ? badge(`R${release.version} · ${release.state === "review" ? "待审核" : release.state === "rejected" ? "已退回" : "审核通过"}`) : ""}
      <a class="button" href="${next[1]}">${next[0]}</a>
      ${next[1] !== route("editor") ? `<a href="${route("editor")}">编辑配置</a>` : ""}
      ${sites.length && next[1] !== route("changes") ? `<a href="${route("changes")}">检查变更</a>` : ""}
      <a href="${route("sites")}">站点与设备</a>
    </div>`;
  }
  return `<section class="panel table-wrap scope-matrix">
    <div class="panel-head"><h2>现场与产品端</h2></div>
    <table><thead><tr><th scope="col">配置范围</th>${productEnds.map(([, name]) =>
      `<th scope="col">${esc(name)}</th>`).join("")}</tr></thead><tbody>
      ${Array.from(scopes, ([key, items]) => `<tr><th scope="row">${esc(key ? items[0].scene : "品牌通用")}</th>
        ${productEnds.map(([end]) => `<td>${cell(items.find(item => item.end === end))}</td>`).join("")}</tr>`).join("")}
    </tbody></table></section>`;
}
export function previewFilters(db, c, ui) {
  const models = db.groups.find((g) => g.end === c.end)?.models || [];
  return `<div class="preview-filters">${c.end !== "mobile" ? `<label>机型<select data-preview-model>${models.map((m) => `<option value="${esc(m)}" ${m === (ui.previewModel && models.includes(ui.previewModel) ? ui.previewModel : models[0]) ? "selected" : ""}>${esc(m)}</option>`).join("")}</select></label>` : ""}<label>语言<select data-editor-locale>${c.locales.map((l) => `<option value="${esc(l)}" ${l === ui.locale ? "selected" : ""}>${esc(db.locales.find((x) => x.id === l)?.name || l)}</option>`).join("")}</select></label></div>`;
}
export function parameterView(db, c) {
  const values = parameterValues(db, c.id);
  return `<section class="panel parameter-table"><table><thead><tr><th>参数</th><th>当前配置</th><th>来源</th><th>现场设置</th><th>生效条件</th><th></th></tr></thead><tbody>${PARAMETER_DEFS.filter(
    (d) => d.ends.includes(c.end),
  )
    .map((d) => {
      const p = values[d.key];
      return `<tr><td><b>${d.name}</b><small>${d.type === "number" ? `${d.min}–${d.max} ${d.unit}` : "已启用语言"}</small></td><td>${esc(p.value)} ${d.unit || ""}</td><td>${esc(p.source)}</td><td>${p.policy === "enforce" ? "强制应用" : "保留现场设置"}</td><td>${d.effect}</td><td>${button("parameter-edit", "修改", `data-id="${c.id}" data-key="${d.key}"`)}${p.sourceId === c.customerProfileId ? button("parameter-restore", "恢复继承", `data-id="${c.id}" data-key="${d.key}"`) : ""}</td></tr>`;
    })
    .join("")}</tbody></table></section>`;
}
function summary(value) {
  if (value === undefined || value === null) return "—";
  if (value.text) return Object.values(value.text).slice(0, 2).join(" / ");
  if (value.asset) return value.asset;
  if (value.value !== undefined)
    return `${value.value}${value.policy === "enforce" ? " · 强制应用" : ""}`;
  return "修订更新";
}
export function changesView(db, c, ui) {
  const sites = db.sites.filter((s) => s.configurationId === c.id),
    target = sites.find((s) => s.id === ui.targetId) || sites[0];
  ui.targetId = target?.id || "";
  if (!target)
    return `<div class="section-head"><h2>交付站点</h2>${button("site-create", "添加站点", `data-configuration="${c.id}"`, "primary")}</div><div class="empty">${c.sceneId ? "尚未关联交付站点" : "品牌通用修改会由各场景继承；请切换场景查看交付差异。"}</div>`;
  const delta = changeList(db, c.id, target.id);
  const report = check(db, c.id, target.id);
  const groups = new Map();
  for (const issue of report.errors) {
    const locale = issue.missingLocale || "";
    if (!groups.has(locale)) groups.set(locale, []);
    groups.get(locale).push(issue);
  }
  const languageNames = new Intl.DisplayNames(["zh-CN"], { type: "language" });
  const issueGroups = [...groups].map(([locale, issues]) => `<details class="validation-group">
    <summary>${locale ? esc(languageNames.of(locale)) + "缺译" : "其他阻塞"} · ${issues.length} 项</summary>
    <ul>${issues.map(issue => {
      const link = issue.page
        ? `#brands/${esc(c.brandId)}?config=${esc(c.id)}&tab=editor&page=${encodeURIComponent(issue.page)}&slot=${encodeURIComponent(issue.slot || "")}${locale ? "&locale=" + encodeURIComponent(locale) : ""}`
        : issue.lexicon ? `#internationalization/${c.end === "mobile" ? "mobile" : "terminal"}?q=${encodeURIComponent(issue.lexicon)}` : "";
      return `<li>${esc(issue.label || issue.message)}${link ? ` <a href="${link}">${issue.page ? "打开编辑" : "查看词条"}</a>` : ""}</li>`;
    }).join("")}</ul></details>`).join("");
  const trialRecords = (db.trials || []).filter(trial => trial.configurationId === c.id && trial.siteId === target.id);
  const eligible = eligibleSnapshot(db, c.id, target.id);
  const ready = !trialRecords.length || eligible?.id === trialRecords[0].id ? eligible : null;
  const submitted = db.configReleases.find(release => release.snapshotId === ready?.id);
  const operatorZone = db.settings.operatorZone || "Asia/Shanghai";
  const windowLabel = (trial, zone) => `${localLabel(trial.startAt, zone)} 至 ${localLabel(trial.endAt, zone)}（${zone}）`;
  const receiptLabel = { pending: "待下发", applied: "已生效", failed: "模拟下载失败", restored: "已恢复", cancelled: "已取消" };
  const receiptPanel = `<section class="panel padded"><h2>测试机回执</h2>
    ${trialRecords.map((trial, index) => `<details ${index === 0 ? "open" : ""}><summary>${esc(trial.id)} · 模拟试发 · ${trial.devices.length} 台</summary>
    ${trial.mode === "window" ? `<p>站点窗口 ${esc(windowLabel(trial, trial.zone))}<br>操作员时间 ${esc(windowLabel(trial, operatorZone))}</p>` : "<p>随时可试发</p>"}
    ${trial.requiresConfirmation ? `<p>现场协作人 ${esc(trial.contact)}，下发前须确认就绪。</p>` : ""}
    <div class="table-wrap"><table><thead><tr><th>测试机 SN</th><th>试发前配置</th><th>测试机当前配置</th><th>本次状态</th><th>操作</th></tr></thead>
    <tbody>${trial.devices.map(device => {
      const attrs = `data-id="${esc(trial.id)}" data-sn="${esc(device.sn)}"`;
      const action = (label, result) => button("trial-receipt", label, `${attrs} data-result="${result}"`);
      const history = device.receipts.map(item => `<small>${esc(localLabel(item.at, trial.zone))} · ${esc(receiptLabel[item.result])}${item.confirmed ? " · 现场已确认" : ""}</small>`).join("");
      return `<tr><td>${esc(device.sn)}</td><td>${esc(device.previous || "原始配置")}</td>
        <td>${esc(target.testDeviceVersions?.[device.sn] || "原始配置")}</td><td>${badge(receiptLabel[device.state])}${history}</td>
        <td><div class="actions">${device.state === "pending" ? action("模拟下发成功", "applied") + action("模拟下发失败", "failed") + action("取消", "cancelled") : device.state === "applied" ? action("恢复试发前配置", "restored") : ""}</div></td></tr>`;
    }).join("")}</tbody></table></div></details>`).join("") || "<p>此站点暂无试发回执。校验后可安排测试机试发。</p>"}</section>`;

  const expected = db.plans.filter(plan => ["approved", "running", "paused", "completed"].includes(plan.status))
    .flatMap(plan => plan.batches).filter(batch => batch.siteId === target.id).at(-1);
  const statusPanel = `<section class="panel delivery-scope">
    <div class="delivery-links"><b>当前草稿 · ${delta.items.length} 项变更</b><span>已确认交付 · ${esc(ready?.id || "待验证")}</span><span>设备预期 · ${esc(expected?.snapshotId || "未安排")}</span></div>
    <details><summary>目标设备与实际版本 · ${target.devices.length} 台</summary><ul>${target.devices.map(sn => `<li>${esc(sn)} · ${esc(target.deviceVersions?.[sn] || "未收到应用回执")}</li>`).join("")}</ul></details>
    <section aria-label="当前配置检查"><h3>当前配置检查 ${badge(report.errors.length ? report.errors.length + " 项阻塞" : "未发现阻塞", report.errors.length ? "amber" : "good")}</h3>
    ${report.errors.length ? `<p>${!delta.items.length ? "草稿没有变更，当前配置仍有必填内容需要补齐。" : "展开问题分组，可直接跳到对应内容。"}</p>${issueGroups}` : ""}</section>
  </section>`;
  return statusPanel + `<div class="section-head"><label>交付站点<select data-editor-target>${sites.map((s) => `<option value="${s.id}" ${s.id === target.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label><span>${delta.before.initial ? "首次部署" : "对比 " + esc(target.current)} · ${delta.items.length} 项变更</span></div><form data-form="candidate" data-configuration="${c.id}" data-target="${target.id}"><section class="panel table-wrap"><table><thead><tr><th>发布</th><th>内容</th><th>类型</th><th>当前生效 / 基线</th><th>本次草稿</th><th></th></tr></thead><tbody>${delta.items.map((i) => `<tr><td><input type="checkbox" name="changes" value="${esc(i.id)}" checked aria-label="发布 ${esc(i.name)}"></td><td>${esc(PARAMETER_DEFS.find((p) => p.key === i.name)?.name || i.name)}</td><td>${i.type}</td><td>${esc(summary(i.before))}</td><td>${esc(summary(i.after))}</td><td>${i.page ? `<a href="#brands/${c.brandId}?config=${c.id}&tab=editor&page=${i.page}&slot=${i.slot}">定位</a>` : ""}</td></tr>`).join("") || '<tr><td colspan="6">暂无内容差异</td></tr>'}</tbody></table></section><div class="section-head"><span>${delta.before.initial ? "首次部署包含完整基础资源" : "仅传输变更文件；文案与关联音频同时验证"}</span><button class="primary" type="submit">安排测试机试发</button></div><p class="form-error" role="alert"></p></form>${receiptPanel}<div class="workspace-section"><h2>人工验收</h2>${tasks(db, c.id, target.id, true)}</div><div class="actions">${submitted ? `<a class="button" href="#releases/${esc(submitted.id)}">查看本次审核记录</a>` : ready ? `<form data-form="submit-release"><input type="hidden" name="configuration" value="${esc(c.id)}"><input type="hidden" name="site" value="${esc(target.id)}"><button class="primary">提交端级版本审核</button><p class="form-error" role="alert"></p></form>` : "<span class=muted>完成网页预览、测试机生效和人工验收后，可提交审核。</span>"}</div>`;
}
export function sitesView(db, c) {
  const list = db.sites.filter((s) => s.configurationId === c.id);
  return `<div class="section-head"><h2>交付站点</h2>${button("site-create", "添加站点", `data-configuration="${c.id}"`)}</div><section class="panel table-wrap"><table><thead><tr><th>站点</th><th>机型 / 软件</th><th>时区</th><th>设备实际版本</th><th>测试机</th></tr></thead><tbody>${list.map((s) => `<tr><td>${esc(s.name)}</td><td>${esc(s.model || "App")} / ${esc(s.clientBuild)}</td><td>${esc(s.zone)}</td><td>${s.devices.slice(0, 3).map((sn) => `<small>${esc(sn)} · ${esc(s.deviceVersions?.[sn] || s.current || "尚未应用")}</small>`).join("")}${s.devices.length > 3 ? `<small class="sn-more" title="${esc(s.devices.join(", "))}">+${s.devices.length - 3} 台设备</small>` : ""}</td><td>${testSerials(s).length} 台 ${button("test-devices", "管理测试机", `data-id="${esc(s.id)}"`)}</td></tr>`).join("") || '<tr><td colspan="5">暂无交付站点</td></tr>'}</tbody></table></section>`;
}
export function contentView(db, c, ui, tab = "text") {
  const locale = c.locales.includes(ui.locale) ? ui.locale : c.locales[0];
  ui.locale = locale;
  const pages = resolved(db, c.id),
    audio = audioSnapshotFor(db, c.id);
  const isAudio = tab === "audio";
  const updates = schemeLocalizationUpdates(db, c.id);
  const coverage = localizationCoverage(db, c.id);
  const newEntries = isAudio ? updates.audio : updates.lexicon;
  const catalog = isAudio ? "audio" : c.end === "mobile" ? "mobile" : "terminal";
  const localizationPanel = `<section class="panel padded">
    <h2>${isAudio ? "音频目录引用" : c.end === "mobile" ? "移动端独立词库" : "部署工具与 GMIND 共享词库"}</h2>
    <p>当前配置引用固定内容。同步后需要重新校验，已提交和已发布的交付记录保留原内容。</p>
    <div class="actions"><a class="button" href="#internationalization/${catalog}">打开国际化中心</a>
    ${newEntries.length ? button("sync-localization", "同步词库和音频", `data-id="${esc(c.id)}"`) : badge("当前无目录更新")}</div>
    ${newEntries.length ? `<details><summary>${newEntries.length} 项目录改动</summary><ul>${newEntries.map(entry => `<li>${esc(entry.text?.["zh-Hans"] || entry.label || entry.id)}${entry.removed ? " · 已从目录移除" : ""}</li>`).join("")}</ul></details>` : ""}
    <details><summary>查看启用语种覆盖</summary>
      ${coverage.map(item => `<p>${esc(item.locale)} · 页面文案 ${item.uiFilled}/${item.uiTotal} · 词库 ${item.lexiconFilled}/${item.lexiconTotal}</p>`).join("")}
    </details></section>`;
  const terms = configurationLexicon(db, c).entries.filter(
    (x) => !x.sourceEnds?.length || x.sourceEnds.includes(c.end),
  );
  return localizationPanel + `${
    isAudio
      ? `<div class="section-head"><h2>音频</h2><div class="actions">${button("audio-bulk-open", "批量生成选中语音")}${previewFilters(db, c, ui)}</div></div><section class="panel table-wrap"><table><thead><tr><th>选择</th><th>ID</th><th>文件名</th><th>中文文案</th><th>音频文件</th><th>操作</th></tr></thead><tbody>${audio
          .map((a) => {
            const file = db.assets.find((x) => x.id === a.audioFiles?.[locale]);
            return `<tr><td><input type="checkbox" data-audio-select value="${esc(a.id)}" aria-label="选择 ${esc(a.id)}"></td><td>${esc(a.id)}</td><td>${esc(file?.name || "未关联")}</td><td>${esc(a.text?.["zh-Hans"] || "未填写")}</td><td>${file ? `${assetVisual(file)}` : "—"}</td><td>${button("brand-audio", "编辑", `data-id="${c.id}" data-audio="${a.id}" data-locale="${locale}"`)}</td></tr>`;
          })
          .join("")}</tbody></table></section>`
      : `<div class="section-head"><h2>文案</h2><span>源语言：简体中文 · ${terms.length} 条</span></div><section class="panel table-wrap"><table><thead><tr><th>ID</th><th>中文</th><th>来源</th><th>版本</th><th>状态</th><th>操作</th></tr></thead><tbody>${terms.map((t) => `<tr><td>${esc(t.id)}</td><td>${esc(t.text?.["zh-Hans"] || "")}</td><td>${esc((t.sourceEnds || []).map((e) => END_NAMES[e]).join("、") || "全端")}</td><td>R${t.revision || t.version || 1}</td><td>${badge(t.status === "deprecated" ? "弃用" : "使用中")}</td><td>${button("brand-term", "编辑文案", `data-term="${esc(t.id)}" data-configuration="${esc(c.id)}"`)}</td></tr>`).join("")}</tbody></table></section>`
  }`;
}
export function homeView(db) {
  const configurations = new Map(db.configurations.map(config => [config.id, config]));
  const location = (id) => {
    const config = configurations.get(id);
    return config ? config.name + " / " + END_NAMES[config.end] : "配置任务";
  };
  const validations = [];
  const recheck = new Map();
  const current = new Set();
  for (const task of db.tasks) {
    const config = configurations.get(task.configurationId);
    if (!config || task.assignee !== db.settings.actor) continue;
    const key = JSON.stringify([config.id,task.targetId]);
    const site = db.sites?.find(site=>site.id===task.targetId);
    const label = location(config.id) + (site ? " · "+site.name : "");
    if (task.stale) {
      recheck.set(key,[label, "需要重新验证", brandConfigurationRoute(config,"changes"), "去校验"]);
      continue;
    }
    current.add(key);
    if (task.status === "pending") validations.push([
      label+" · "+(task.kind==="preview"?"页面预览":"测试机验收"), "等待结果",
      "#tests?"+new URLSearchParams({scheme:config.id,task:task.id}),"查看任务"]);
  }
  for (const [key,row] of recheck) if (!current.has(key)) validations.push(row);
  const reviews = db.configReleases.filter(release => ["review", "rejected"].includes(release.state));
  const awaitingDeployment = db.configReleases.filter(release => release.state === "approved" &&
    !db.plans.some(plan => !plan.rollbackOf && plan.batches.some(batch => batch.releaseId === release.id)));
  const deployments = db.plans.filter(plan => ["review", "approved", "paused"].includes(plan.status) || (plan.status==="running" && plan.batches.some(batch=>batch.devices.some(device=>device.state==="failed"))));
  const assets = db.assets.filter(asset => asset.reviewStatus === "pending" ||
    (asset.expiry && asset.expiry < new Date().toISOString().slice(0, 10)));
  const groups = [
    ["我的验证任务", validations],
    ["内容审核与退回", reviews.map(release => [location(release.configurationId)+" · "+(release.version?"R"+release.version:release.id), release.state === "review" ? "待审核" : "已退回",
      "#releases/" + encodeURIComponent(release.id) + (release.state === "review" ? "?focus=review" : ""),
      release.state === "review" ? "审核版本" : "查看退回意见"])],
    ["部署待处理", [
      ...deployments.map(plan => {
        const state = deploymentState(plan);
        return [plan.name, state.label, deploymentHref(plan, state), state.action, state.tone];
      }),
      ...awaitingDeployment.map(release => [location(release.configurationId), "审核通过 · 待部署",
        "#releases/" + encodeURIComponent(release.id) + "?focus=deploy", "选择部署设备"]),
    ]],
    ["素材审核与授权", assets.map(asset => [asset.name, asset.reviewStatus === "pending" ? "待审核" : "授权到期",
      "#assets/" + encodeURIComponent(asset.id)])],
  ];
  const renderTask = ([label,state,href,action,tone]) =>
    `<a class="work-row" href="${esc(href)}"><strong>${esc(label)}</strong>${badge(state,tone||"amber")}${action?`<span>${esc(action)}</span>`:""}</a>`;
  return heading("", "工作台", "") +
    `<div class="task-board">${groups.map(([title, entries]) => `<section class="panel">
      <div class="panel-head"><h2>${title}</h2>${badge(entries.length)}</div>
      ${entries.slice(0, 8).map(renderTask).join("") || '<p class="padded">暂无待办</p>'}
      ${entries.length>8?`<details class="more-tasks"><summary>其余 ${entries.length-8} 条待办</summary>${entries.slice(8).map(renderTask).join("")}</details>`:""}
    </section>`).join("")}</div>`;
}
