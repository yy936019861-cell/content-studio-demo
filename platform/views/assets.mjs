import { authorizationIssue } from "../domain/asset-policy.mjs";
import { actor, ROLES } from "../domain/model.mjs";
import {
  heading,
  button,
  icon,
  esc,
  badge,
  empty,
  kindName,
  date,
  field,
  select,
  modal,
} from "./ui.mjs";
import { references } from "../domain/assets.mjs";
import { cachedUrl } from "../services/media.mjs";
export function assetVisual(a) {
  const u = cachedUrl(a.fileId) || a.src;
  return u && typeof u === "string"
    ? a.kind === "video"
      ? `<video controls preload="metadata" src="${esc(u)}"></video>`
      : a.kind === "audio"
        ? `<audio controls preload="metadata" src="${esc(u)}"></audio>`
        : `<img alt="${esc(a.name)}" src="${esc(u)}">`
    : icon(a.glyph || a.kind);
}
export function assetList(db, q = "", type = "all", end = "") {
  const library = db.assets.filter(a => !a.brandId && (!end || a.endScope === end));
  const libraryScopes = [["", "全部产品端"], ["deploy", "高仙部署工具"], ["gmind", "GMIND"], ["mobile", "移动端"]];
  const byQuery = library.filter((a) =>
    [a.name, a.source, a.owner, a.origin]
      .join(" ").toLowerCase().includes(q.toLowerCase()),
  );
  const list = byQuery.filter(a => type === "all" || a.kind === type);
  const statusOf = (a, refs) => {
    const issue = authorizationIssue(a);
    if (issue) return [issue, "red"];
    if (a.reviewStatus && a.reviewStatus !== "approved") return [REVIEW_LABELS[a.reviewStatus], "amber"];
    if (refs) return ["使用中", "good"];
    return ["未引用", ""];
  };
  return (
    '<div class="asset-library">' + heading(
      "CONTENT ASSETS",
      "内容资产中心",
      "",
      ROLES[actor(db).role].edit ? button("upload", "上传素材", "", "primary") : "",
    ) +
    `<div class="asset-library-toolbar">${assetSectionNav(type, end, q)}
      <div class="asset-library-filters">
        <select data-asset-end aria-label="产品端">${libraryScopes.map(([id, label]) =>
          `<option value="${id}" ${end === id ? "selected" : ""}>${label}</option>`).join("")}</select>
        <input data-search aria-label="搜索素材" value="${esc(q)}" placeholder="搜索名称、来源或责任人">
        <span class="muted">${list.length} 项</span>
      </div></div>` +
    `<div class="asset-grid">${list.map((a) => {
      const refs = references(db, a.id).length;
      const [statusLabel, tone] = statusOf(a, refs);
      const incomplete = !(a.rights && a.owner && a.expiry);
      return `<article class="asset-card"><div class="asset-preview">${assetVisual(a)}</div><div class="asset-caption"><h3>${esc(a.name)}</h3><p>${kindName(a.kind)} · R${a.revision} · ${esc(libraryScopes.find(([id]) => id && id === a.endScope)?.[1] || "公共")}</p><div class="asset-meta">${badge(statusLabel, tone)}${incomplete ? badge("资料待补", "amber") : ""}</div><div class="asset-foot"><span>${refs} 处引用</span><a class="button" href="#assets/${encodeURIComponent(a.id)}?${esc(new URLSearchParams({type,...(end?{end}:{}),...(q?{q}:{})}))}">查看详情</a></div></div></article>`;
    }).join("") || empty("没有匹配素材", "可调整产品端、素材类型或搜索关键词。")}</div></div>`
  );
}
const assetSections = [
  ["all", "全部", "files?type=all"],
  ["image", "图片", "files?type=image"],
  ["icon", "图标", "files?type=icon"],
  ["audio", "音频文件", "files?type=audio"],
  ["video", "视频", "files?type=video"],
];

function assetSectionNav(section, end = "", q = "") {
  return `<nav class="asset-tabs" aria-label="内容资产类型">${assetSections
    .map(
      ([id, label, route]) =>
        `<a ${section === id ? 'class="active" aria-current="page"' : ""} href="#assets/${route}${end ? "&end=" + encodeURIComponent(end) : ""}${q?"&q="+encodeURIComponent(q):""}">${label}</a>`,
    )
    .join("")}</nav>`;
}

function localeOptions(db, selected) {
  return `<option value="all" ${selected === "all" ? "selected" : ""}>全部语种</option>${(
    db.locales || []
  )
    .map(
      (locale) =>
        `<option value="${esc(locale.id)}" ${selected === locale.id ? "selected" : ""}>${esc(locale.name)}</option>`,
    )
    .join("")}`;
}

function scaleBar(filled, total) {
  const pct = total ? Math.round((filled / total) * 100) : 0;
  return `<div class="scale-coverage"><div class="scale-bar"><i style="width:${pct}%"></i></div><span>${filled}/${total}</span></div>`;
}
function missingChips(missing, limit = 4) {
  if (!missing.length) return '<span class="scale-ok">已完整</span>';
  return `<span class="lang-chips">${missing.slice(0, limit).map((l) => `<i title="${esc(l.name)}">${esc(l.short || l.id)}</i>`).join("")}${missing.length > limit ? `<i class="more">+${missing.length - limit}</i>` : ""}</span>`;
}
function pager(total, page, size, base, coverage = "all", q = "") {
  const pages = Math.max(1, Math.ceil(total / size));
  const from = total ? (page - 1) * size + 1 : 0;
  const to = Math.min(page * size, total);
  const href = (n) =>
    `${base}?page=${n}${coverage !== "all" ? `&coverage=${encodeURIComponent(coverage)}` : ""}${q ? "&q=" + encodeURIComponent(q) : ""}`;
  return `<footer class="scale-pager"><span>显示 ${from}–${to} / 共 ${total.toLocaleString()} 条</span><div class="pager-actions">${page > 1 ? `<a class="button" href="${href(page - 1)}">上一页</a>` : '<span class="button disabled">上一页</span>'}<span>第 ${page} / ${pages} 页</span>${page < pages ? `<a class="button" href="${href(page + 1)}">下一页</a>` : '<span class="button disabled">下一页</span>'}</div></footer>`;
}
export function internationalHeader(active, actions = "") {
  const voice = ["audio","effects","custom","tasks"].includes(active);
  const words = ["terminal","mobile"].includes(active);
  const nav = (tabs, current, cls) => `<nav class="${cls}" aria-label="${cls==="workspace-tabs"?"国际化目录":"内容分类"}">${tabs.map(([id,name]) =>
    `<a href="#internationalization/${id}" class="${id===current?"active":""}" ${id===current?'aria-current="page"':""}>${name}</a>`).join("")}</nav>`;
  return heading("", "国际化中心", "", actions)
    + nav([["terminal","词库管理"],["audio","语音管理"],["glossary","术语管理"],["voice-settings","国际化设置"]],voice?"audio":words?"terminal":active,"workspace-tabs")
    + (voice ? nav([["audio","语音库"],["effects","音效库"],["custom","自定义语音"],["tasks","生成任务"]],active,"voice-nav")
      : words ? nav([["terminal","部署工具 / GMIND 共享词库"],["mobile","掌上高仙独立词库"]],active,"voice-nav") : "");
}
export function glossaryWorkspace(db,q="") {
  const localeNames = new Map(db.locales.map(locale => [locale.id, locale.name]));
  return internationalHeader("glossary", ROLES[actor(db).role].edit
    ? button("glossary-term-open", "新增或更新术语", 'aria-haspopup="dialog"', "primary") : "") + `<section class="panel padded"><input type="search" data-search aria-label="搜索术语" placeholder="搜索中文、推荐或禁用译法" value="${esc(q)}">
      <div class="table-wrap"><table><thead><tr><th>中文</th><th>语种</th><th>推荐译法</th><th>禁用译法</th><th>范围</th></tr></thead>
      <tbody>${(db.glossary || []).filter(term=>[term.source,term.preferred,term.forbidden].join(" ").toLowerCase().includes(q.trim().toLowerCase())).map(term => `<tr><td>${esc(term.source)}</td><td>${esc(localeNames.get(term.locale) || term.locale)}</td>
      <td>${esc(term.preferred)}</td><td>${esc(term.forbidden || "—")}</td>
      <td>${esc(term.brandId ? db.brands.find(brand => brand.id === term.brandId)?.name || "历史品牌" : "公共")}</td></tr>`).join("") || '<tr><td colspan="5">暂无匹配的术语。</td></tr>'}</tbody></table></div>
    </section>`;
}
function translationBadge(entry, locale) {
  if (locale === "zh-Hans") return "";
  if (!entry.text?.[locale]?.trim()) return badge("缺译");
  const state = entry.translationReview?.[locale];
  if (state === "approved") return badge("已验证", "good");
  if (state === "pending") return badge("待验证", "amber");
  if (state === "rejected") return badge("已退回", "red");
  return badge("历史译文");
}

export function globalLexiconView(db, q = "", locale = "all", page = 1, coverage = "all", catalog = "terminal") {
  const base = "#internationalization/" + catalog;
  const permission = ROLES[actor(db).role];
  const attrs = `data-catalog="${esc(catalog)}"`;
  const canReview = permission.approve;
  const search = q.trim();
  const url = filter => `${base}?${new URLSearchParams({ coverage: filter, ...(search ? { q: search } : {}) })}`;
  const reviewTranslations = (entry) => {
    if (!canReview) return "";
    const count = pendingTranslations(entry).length;
    return count ? button("review-lexicon-open", `审核译文（${count}）`,
      `data-id="${esc(entry.id)}" aria-haspopup="dialog"`, "small") : "";
  };
  const single = db.locales.find(l=>l.id===locale && l.id!=="zh-Hans");
  const locales = single ? [single] : db.locales;
  const all = (db.globalLexicon || []).filter(entry => entry.catalog === catalog &&
    (entry.text?.["zh-Hans"] || "").includes(search));
  const stats = all.map((entry) => {
    const missing = locales.filter((l) => !String(entry.text?.[l.id] || "").trim());
    return { entry, missing, filled: locales.length - missing.length };
  });
  const filtered = stats.filter((s) =>
    coverage === "missing" ? s.missing.length > 0 : coverage === "complete" ? s.missing.length === 0 : true,
  );
  const size = 25;
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const current = Math.min(Math.max(1, Number(page) || 1), pages);
  const rows = filtered.slice((current - 1) * size, current * size);
  const avg = stats.length ? Math.round(stats.reduce((n, s) => n + s.filled, 0) / (stats.length * Math.max(1, locales.length)) * 100) : 0;
  const missingTotal = stats.reduce((n, s) => n + s.missing.length, 0);
  return (
    internationalHeader(catalog,
      button("lexicon-history", "操作记录", attrs) +
      button("lexicon-export", "导出词库", attrs) +
      (permission.edit ? button("lexicon-import-open", "批量编辑", attrs + ' aria-haspopup="dialog"', "primary") : "")) +
    `<div class="scale-summary"><a href="${esc(url("all"))}"><b>${stats.length.toLocaleString()}</b><span>词条</span></a><span class="sep"></span><b>${locales.length}</b><span>语言</span><span class="sep"></span><b>${avg}%</b><span>${single?esc(single.name)+"覆盖":"平均覆盖"}</span><span class="sep"></span><a href="${esc(url("missing"))}" class="${missingTotal ? "warn" : ""}"><b>${missingTotal.toLocaleString()}</b><span>缺译</span></a></div>` +
    `<div class="filterbar scale-toolbar"><input data-search data-lexicon-search aria-label="搜索词条" value="${esc(q)}" placeholder="搜索简体中文原文">
      ${q ? `<a class="button" href="${base}?coverage=${encodeURIComponent(coverage)}">重置搜索</a>` : ""}
      <label>语言视图<select data-asset-locale>${localeOptions(db, locale).replace(/<option value="zh-Hans"[^>]*>.*?<\/option>/,"")}</select></label>
      <div class="scale-tabs">${[["all", "全部"], ["missing", "仅缺译"], ["complete", "已完整"]].map(([id,label]) =>
        `<a class="${coverage === id ? "active" : ""}" href="${esc(url(id))}">${label}</a>`).join("")}</div>
      <span class="muted">${filtered.length.toLocaleString()} 条结果</span></div>` +
    `<section class="panel scale-table"><table><thead><tr><th>词条</th><th>简体中文</th>${single ? `<th>${esc(single.name)}</th>` : "<th>覆盖度</th><th>缺译语言</th>"}<th>来源端</th><th>状态</th><th></th></tr></thead><tbody>${
      rows.map(({ entry, missing, filled }) => `<tr><td><b>${esc(entry.label)}</b><small>r${entry.revision || entry.version || 1}</small></td><td class="cell-text">${esc(entry.text?.["zh-Hans"] || "—")}</td>${single ? `<td class="cell-text">${esc(entry.text?.[single.id] || "—")} ${translationBadge(entry, single.id)}</td>` : `<td>${scaleBar(filled, locales.length)}</td><td>${missingChips(missing)}</td>`}<td class="cell-muted">${esc((entry.sourceEnds || []).join(" / ") || "跨端")}</td><td>${badge(entry.status === "deprecated" ? "已废弃" : "使用中", entry.status === "deprecated" ? "amber" : "good")}</td><td>${button("lexicon-edit", permission.edit ? "编辑译文" : "查看译文", `data-id="${esc(entry.id)}"`, "small")}${reviewTranslations(entry)}</td></tr>`).join("") ||
      `<tr><td colspan="7"><div class="empty">没有匹配词条。调整搜索或覆盖筛选。</div></td></tr>`
    }</tbody></table>${pager(filtered.length, current, size, base, coverage, search)}</section>`
  );
}
export function glossaryTermDialog(db) {
  return modal("新增或更新术语", `<div class="form-grid">
    ${field("source", "中文术语", "", "text", "required")}
    ${select("locale", "语种", db.locales.filter(l => l.id !== "zh-Hans").map(l => [l.id, l.name]), "en")}
    ${field("preferred", "推荐译法", "", "text", "required")}
    ${field("forbidden", "禁用译法")}
    ${select("brandId", "适用品牌", [["", "公共"], ...db.brands.map(brand => [brand.id, brand.name])], "")}
    </div>`, "save-glossary-term", "保存术语");
}
function pendingTranslations(entry) {
  return Object.entries(entry.translationReview || {}).filter(([id, state]) =>
    state === "pending" && String(entry.text?.[id] || "").trim());
}
export function lexiconReviewDialog(db, entry) {
  const pending = pendingTranslations(entry);
  if (!pending.length) return "";
  return modal("审核译文", `<input type="hidden" name="id" value="${esc(entry.id)}">
    <input type="hidden" name="revision" value="${esc(entry.revision)}">
    <p>中文原文 · ${esc(entry.text["zh-Hans"] || entry.label)}</p>
    <fieldset><legend>选择本次审核的译文</legend>
    ${pending.map(([id], index) => `<label class="check"><input type="radio" name="locale"
      value="${esc(id)}" ${index === 0 ? "checked" : ""} required>
      <span>${esc(db.locales.find(locale => locale.id === id)?.name || id)} · ${esc(entry.text[id])}</span></label>`).join("")}
    </fieldset>
    ${select("decision", "审核结果", [["approved", "批准"], ["rejected", "退回"]], "approved")}
    ${field("opinion", "审核意见", "", "text", "required")}`,
    "review-lexicon", "保存审核结果");
}
export function lexiconEditModal(db, entry, editable = true) {
  const locales=db.locales;
  return `<input type="hidden" name="id" value="${esc(entry.id)}"><p class="modal-hint">${esc(entry.id)} · r${entry.revision || entry.version || 1} · 共 ${locales.length} 种语言。源文案为简体中文，修改后同步到引用它的方案需重新发布。</p><div class="lang-edit-list">${locales.map((l) => `<label class="lang-edit-row"><span><b>${esc(l.name)}</b><small>${esc(l.id)}</small>${translationBadge(entry, l.id)}</span><textarea name="text::${esc(l.id)}" rows="2" ${!editable || l.id === "zh-Hans" ? "readonly" : ""} placeholder="${l.id === "zh-Hans" ? "" : "缺译"}">${esc(entry.text?.[l.id] || "")}</textarea></label>`).join("")}</div>`;
}
export function globalAudioView(db, q = "", locale = "all", model = "S", page = 1, coverage = "all", section = "audio") {
  const edit = ROLES[actor(db).role].edit;
  const custom = section === "custom";
  const models = [...new Set(db.audioCatalog.flatMap(entry => entry.models || []))];
  const table = (cols,rows,message) => `<section class="panel table-wrap"><table><thead><tr>${cols.map(c=>`<th>${c}</th>`).join("")}</tr></thead><tbody>${rows.join("")||`<tr><td class="empty" colspan="${cols.length}">${message}</td></tr>`}</tbody></table></section>`;
  if(section==="effects") return internationalHeader(section,edit?button("effect-new","上传音效","","primary"):"")
    + table(["音效文件","适用机型","试听与下载","操作"],db.assets.filter(a=>a.isEffect).map(a=>`<tr><td>${esc(a.name)}</td><td>${esc(a.models.join(" / "))}</td><td>${audioFileControls(a)}</td><td>${edit?button("effect-new","调整机型",`data-id="${esc(a.id)}"`):""}</td></tr>`),"暂无音效，可上传 WAV 或 OGG 文件");
  if(section==="tasks") return internationalHeader(section)+table(["时间","任务","操作人","完成 / 总数","结果"],(db.voiceJobs||[]).map(j=>`<tr><td>${date(j.time)}</td><td>${esc(j.name)}<small>${esc(j.scope)}</small></td><td>${esc(j.owner)}</td><td>${j.done} / ${j.total}</td><td>${esc(j.errors.join("；") || (j.skipped ? "已跳过 "+j.skipped+" 条已有译文" : "已完成"))}</td></tr>`),"暂无任务，批量翻译与生成结果将显示在这里");
  if(section==="voice-settings") return internationalHeader(section)+table(["机型","默认音色（按语种）","操作"],models.map(m=>`<tr><td>${esc(m)}</td><td>${esc(Object.entries(db.voiceDefaults?.[m]||{}).map(([l,v])=>l+" · "+v).join(" / ")||"跟随语音服务默认音色")}</td><td>${edit?button("voice-map","配置音色",`data-model="${esc(m)}"`):""}</td></tr>`),"暂无机型");
  const header = internationalHeader(section,button("voice-export","导出文案")+(edit?button("voice-import","导入文案")+button("voice-new",custom?"新建自定义语音":"新建语音","","primary"):""));
  const language = db.locales.find(item => item.id === locale) || db.locales.find(item => item.id === "zh-Hans");
  const assets = new Map(db.assets.map(asset => [asset.id, asset]));
  const query = q.trim().toLowerCase();
  const items = [];
  for (const entry of db.audioCatalog) {
    if(Boolean(entry.custom)!==custom) continue;
    for (const machine of entry.models || []) {
      if (model !== "all" && machine !== model) continue;
      const text = { ...entry.text, ...entry.textByModel?.[machine] };
      if (![entry.id, entry.name, entry.scene, entry.batch, ...Object.values(text)].join(" ").toLowerCase().includes(query)) continue;
      const files = entry.audioFiles?.[machine] || {};
      const file = assets.get(files[language.id]);
      const url = file && (cachedUrl(file.fileId) || file.src);
      const sample = entry.src?.[language.id];
      const confirmed = entry.confirmationsByModel?.[machine]?.[language.id] === true;
      const copy = text[language.id]?.trim();
      const state = !copy ? "untranslated" : !url ? "missing" : confirmed ? "complete" : "pending";
      const filled = db.locales.filter(l => files[l.id] && assets.has(files[l.id])).length;
      items.push({ entry, machine, copy, file, url, sample, state, filled });
    }
  }
  const labels = { all: "全部", untranslated: "缺文案", missing: "待配音", pending: "待确认", complete: "已确认" };
  const filtered = items.filter(row => coverage === "all" || row.state === coverage);
  const size = 20;
  const current = Math.max(1, Math.min(Number(page) || 1, Math.ceil(filtered.length / size)));
  const base = "#internationalization/"+section;
  const tabs = Object.entries(labels).map(([key, name]) => {
    const count = key === "all" ? items.length : items.filter(row => row.state === key).length;
    const params = new URLSearchParams({ coverage: key, q });
    return `<a href="${base}?${esc(params)}" ${key === coverage ? 'aria-current="page"' : ""}>${name} <b>${count}</b></a>`;
  }).join("");
  const rows = filtered.slice((current - 1) * size, current * size).map(row => {
    const { entry, machine, copy, file, url, sample, state, filled } = row;
    const source = url || sample;
    const title = url ? file.name : "示例试听 · 未绑定";
    const action = { untranslated: "补文案", missing: "制作音频", pending: "试听确认", complete: "查看与编辑" }[state];
    const attrs = `data-id="${esc(entry.id)}" data-model="${esc(machine)}" data-language="${esc(language.id)}"`;
    return `<tr><td><input type="checkbox" aria-label="选择 ${esc(entry.name)} ${esc(machine)}" data-voice-row ${attrs}></td><td><strong>${esc(entry.name)}</strong><small>${esc(entry.id)} · ${esc(entry.batch || entry.scene)} · ${esc(machine)}</small></td>
      <td>${language.id==="zh-Hans"?"":`<small>${esc(entry.textByModel?.[machine]?.["zh-Hans"] ?? entry.text["zh-Hans"])}</small>`}${esc(copy || "—")}</td>
      <td>${badge(labels[state], state === "complete" ? "good" : "amber")}</td>
      <td>${source ? `<audio preload="none" controls src="${esc(source)}" aria-label="${esc(entry.name)}试听"></audio>
        <small>${esc(title)} ${url ? `<a href="${esc(url)}" download="${esc(file.name)}">下载</a>` : ""}</small>` : "—"}</td>
      <td>${scaleBar(filled, db.locales.length)}</td>
      <td>${edit?button("audio-edit", action, attrs, "small"):"只读"}</td></tr>`;
  }).join("");
  return header + `<section class="panel voice-library" data-section="${section}">
    <div class="voice-filters">
      <input data-search aria-label="搜索音频" value="${esc(q)}" placeholder="搜索 Sound ID、名称或文案">
      <label>机型<select data-audio-model>${["all", ...models].map(id =>
        `<option value="${esc(id)}" ${id === model ? "selected" : ""}>${id === "all" ? "全部机型" : esc(id)}</option>`).join("")}</select></label>
      <label>语种<select data-asset-locale>${localeOptions(db, language.id).replace(/<option value="all"[^>]*>.*?<\/option>/, "")}</select></label>
    </div>
    <nav class="voice-states" aria-label="当前语种制作状态">${tabs}</nav>
    <div class="table-wrap"><table><thead><tr><th><input aria-label="全选本页" type="checkbox" data-voice-all></th><th>音频条目</th><th>${esc(language.name)}文案</th><th>制作状态</th><th>试听与文件</th><th>已绑定语种</th><th>操作</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="7" class="empty">当前筛选下没有音频条目</td></tr>'}</tbody></table></div>
    <div hidden class="voice-batch"><b></b>${edit?button("voice-translate","批量补译")+button("voice-generate","批量生成")+button("voice-models","关联机型"):""}${button("voice-download","打包下载")}</div>
    ${pager(filtered.length, current, size, base, coverage, q)}</section>`;
}
export function audioFileControls(asset) {
  const url = asset && (cachedUrl(asset.fileId) || asset.src);
  return url ? `${assetVisual(asset)} <a class="button small" href="${esc(url)}" download="${esc(asset.name)}">下载</a>` : "暂无音频文件";
}
export function audioEditModal(db, entry, model, voices, canTranslate, language) {
  const m = model || entry.models?.[0];
  const text = { ...entry.text, ...(entry.textByModel?.[m] || {}) };
  const files = entry.audioFiles?.[m] || {};
  const privateFiles = new Set(db.audioCatalog.filter(x=>x.custom).flatMap(x=>Object.values(x.audioFiles||{}).flatMap(group=>Object.values(group))));
  const codes = { "zh-Hans": "zh-CN", en: "en-US", ja: "ja-JP", de: "de-DE", fr: "fr-FR", es: "es-ES", ko: "ko-KR" };
  return `<div class="audio-editor-modal"><input type="hidden" name="id" value="${esc(entry.id)}"><input type="hidden" name="audio" value="${esc(entry.id)}"><input type="hidden" name="model" value="${esc(m)}">
    <p>${esc(entry.id)} · ${esc(entry.scene)} · ${esc(m)} · OGG Opus</p>
    ${voices.length && canTranslate ? "" : `<p class="muted">${!voices.length?"语音服务未连接，可绑定已有音频。":""}${!canTranslate?"翻译服务未连接，可手动填写译文。":""}</p>`}
    ${button("audio-translate", "翻译其他语种", canTranslate ? "" : 'disabled title="翻译服务未连接"')}
    <div class="form-grid audio-global-settings">${field("rate", "语速", 1, "number", 'min="0.5" max="2" step="0.1"')}${field("volume", "生成音量 %", 100, "number", 'min="0" max="100"')}${select("bitrate", "码率", [24,32,48,64,96].map(n => [n, n + " kbps"]), 48)}</div>
    <div class="audio-translations">${[...db.locales].sort((a, b) => Number(b.id === language) - Number(a.id === language)).map(l => {
      const choices = voices.filter(v => v.locale === codes[l.id]);
      return `<section class="audio-language-card"><header><b>${esc(l.name)}</b>${l.id !== "zh-Hans" ? button("audio-translate", "翻译", `data-locale="${esc(l.id)}" ${canTranslate && codes[l.id] ? "" : "disabled"}`) : ""}</header>
      <textarea aria-label="${esc(l.name)}文案" name="text::${esc(l.id)}" rows="2">${esc(text[l.id] || "")}</textarea>
      ${select("voice::" + l.id, "音色", choices.length ? choices.map(v => [v.id, v.name]) : [["", "暂无可用音色"]], db.voiceDefaults?.[m]?.[l.id] || choices[0]?.id || "")}
      ${select("audio::"+l.id,"绑定素材",[["","保留当前文件"],...db.assets.filter(a=>a.kind==="audio" && a.fileId && !a.isEffect && (entry.custom || !privateFiles.has(a.id))).map(a=>[a.id,a.name])],"")}
      ${button("azure-generate-language", files[l.id]?"重新生成":"生成音频", `data-locale="${esc(l.id)}" ${choices.length ? "" : "disabled"}`)}
      <div class="language-preview" data-language-preview="${esc(l.id)}">${audioFileControls(db.assets.find(a => a.id === files[l.id]))}</div>
      ${files[l.id] ? select("listen::" + l.id, "试听状态", [["no", "待试听确认"], ["yes", "已试听确认"]],
        entry.confirmationsByModel?.[m]?.[l.id] === true ? "yes" : "no") : ""}
      ${entry.voicesByModel?.[m]?.[l.id] ? `<small>文件音色：${esc(entry.voicesByModel[m][l.id])}</small>` : ""}</section>`;
    }).join("")}</div></div>`;
}
const REVIEW_LABELS = {
  draft: "待提交", pending: "待审核", approved: "已通过", rejected: "已退回",
};
const ASSET_METADATA_FIELDS = [["source","来源"], ["owner","责任人"], ["rights","版权与授权"], ["expiry","有效期"], ["purpose","用途"], ["locale","语种"], ["seriesScope","产品系列（robot / app，留空为通用）"], ["endScope","适用端（gmind / deploy / mobile）"], ["defaultSlot","继承默认位（页面 ID/资源位 ID）"]];
export function assetMetadataDialog(asset) {
  return modal("编辑资料 · " + asset.name,
    `<input type="hidden" name="assetId" value="${esc(asset.id)}">
    <div class="form-grid">${ASSET_METADATA_FIELDS.map(([key, label]) =>
      field(key, label, asset[key] || "", key === "expiry" ? "date" : "text")).join("")}</div>`,
    "asset-meta", "保存资料");
}
export function assetDetail(db, id, params=new URLSearchParams()) {
  const a = db.assets.find(item => item.id === id);
  if (!a) return empty("素材不存在", "请返回素材库查看可用素材。");
  const refs = references(db, id);
  const permission = ROLES[actor(db).role];
  const attrs = `data-id="${esc(id)}"`;
  const review = a.reviewStatus || (a.brandId ? "draft" : "");
  const reviewButton = (next, label, extra = "") =>
    button("asset-review", label, `${attrs} data-next="${next}" ${extra}`);
  const brand = db.brands.find(item => item.id === a.brandId);
  const type = ["image", "icon", "video", "audio"].includes(a.kind) ? a.kind : "image";
  const url = cachedUrl(a.fileId) || a.src;
  const issue = authorizationIssue(a);
  const download = url && !issue ? `<a class="button" href="${esc(url)}" download="${esc(a.name)}">下载原文件</a>` : "";
  const reviewActions = review === "pending"
    ? permission.approve ? reviewButton("approved", "通过审核") + reviewButton("rejected", "退回") : ""
    : permission.edit && ["draft", "rejected"].includes(review)
      ? reviewButton("pending", a.brandId ? "提交共享审核" : "提交审核", a.brandId ? 'data-share="true"' : "")
      : "";
  const metadata = ASSET_METADATA_FIELDS.map(([key, label]) => `<dt>${label}</dt><dd>${esc(a[key] || "—")}</dd>`).join("");
  const snapshots = db.snapshots.filter(s => s.assets?.some(asset => asset.id === id));
  const revisionsBySnapshot = new Map(snapshots.map(snapshot =>
    [snapshot.id, snapshot.assets.find(asset => asset.id === id).revision]));
  const releases = (db.configReleases || []).filter(item => revisionsBySnapshot.has(item.snapshotId));
  return heading("", a.name, kindName(a.kind) + " · R" + (a.revision || 1),
    `<a class="button" href="#assets/files?${params.size?esc(params):"type="+type}">返回素材库</a>` +
    (permission.edit ? button("asset-meta-open", "编辑资料", attrs + ' aria-haspopup="dialog"', "primary") : "")) +
    `<div class="asset-detail dam-detail">
     <section class="panel dam-preview"><div class="asset-hero">${assetVisual(a)}</div><div class="actions padded">${issue ? badge(issue, "red") : download}${button("asset-copy-link", "复制工作区链接", attrs)}</div></section>
     <section class="panel padded dam-details">
       <div class="section-head"><h2>素材详情</h2>${badge(a.retired ? "已停用" : REVIEW_LABELS[review] || "存量素材", review === "approved" ? "good" : "")}</div>
       <details><summary>交付影响 · ${releases.length} 个版本</summary>
       ${releases.map(item => `<p><a href="#releases/${esc(item.id)}">${esc(item.id)}</a> · 冻结素材 R${esc(revisionsBySnapshot.get(item.snapshotId))}</p>`).join("") || "<p>尚无端级版本引用此素材。</p>"}</details>
       <dl><dt>范围</dt><dd>${a.brandId ? esc(brand?.name || "品牌专属") : "公共素材库"}</dd><dt>格式</dt><dd>${esc(a.mime || kindName(a.kind))}</dd>${a.width && a.height ? `<dt>尺寸</dt><dd>${a.width} × ${a.height}</dd>` : ""}${metadata}</dl>
       <details open><summary>审核与共享</summary><p>${a.brandId ? "通过共享审核后可在公共素材库选用。" : review ? "已通过审核的素材可供品牌选用。" : "沿用入库时的选用状态。"}</p><div class="actions">${reviewActions}${permission.edit && !a.brandId ? button("asset-retire", a.retired ? "恢复选用" : "停用素材", attrs) : ""}</div>${(a.reviewHistory || []).map(h => `<p>R${h.revision} · ${esc(REVIEW_LABELS[h.status])} · ${esc(h.actor)} · ${date(h.at)}</p>`).join("")}</details>
       <details><summary>版本记录 · ${(a.history?.length || 0) + 1}</summary><p>R${a.revision || 1} · 当前修订</p>${(a.history || []).map(h => `<p>R${h.revision} · ${esc(h.value.name)} · ${date(h.at)} ${cachedUrl(h.value.fileId) || h.value.src ? `<a href="${esc(cachedUrl(h.value.fileId) || h.value.src)}" download="${esc(h.value.name)}">下载</a>` : ""}</p>`).join("")}<div class="actions">${permission.edit && a.kind !== "audio" ? button("replace-asset", "上传新修订", attrs) + (a.kind === "image" ? button("derive-image", "生成图片规格", attrs) : "") : ""}</div></details>
       <details><summary>引用 · ${refs.length} 处配置 / ${snapshots.length} 个快照</summary>${refs.map(ref => {
         const config = db.configurations.find(c => c.id === ref.configurationId);
         const route = config ? `#brands/${esc(config.brandId)}?config=${esc(config.id)}&tab=${ref.page === "audio" ? "audio" : "editor"}&page=${encodeURIComponent(ref.page)}&slot=${encodeURIComponent(ref.slot)}` : "#assets/files?type=audio";
         return `<a class="reference" href="${route}">${esc(ref.scheme)}<small>${esc(ref.label)}</small></a>`;
       }).join("")}${snapshots.map(s => `<a class="reference" href="#snapshot/${esc(s.id)}">${esc(s.id)} · R${esc(s.assets.find(asset => asset.id === id)?.revision || "—")}</a>`).join("") || (refs.length ? "" : "<p>暂无引用</p>")}</details>
     </section></div>`;
}
