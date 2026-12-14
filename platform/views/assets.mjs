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
    `<div class="asset-library-toolbar">${assetSectionNav(type, end)}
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
      return `<article class="asset-card"><div class="asset-preview">${assetVisual(a)}</div><div class="asset-caption"><h3>${esc(a.name)}</h3><p>${kindName(a.kind)} · R${a.revision} · ${esc(libraryScopes.find(([id]) => id && id === a.endScope)?.[1] || "公共")}</p><div class="asset-meta">${badge(statusLabel, tone)}${incomplete ? badge("资料待补", "amber") : ""}</div><div class="asset-foot"><span>${refs} 处引用</span>${button("asset-detail", "查看详情", `data-id="${esc(a.id)}"`)}</div></div></article>`;
    }).join("") || empty("没有匹配素材", "可调整产品端、素材类型或搜索关键词。")}</div></div>`
  );
}
const assetSections = [
  ["all", "全部", "files?type=all"],
  ["image", "图片", "files?type=image"],
  ["icon", "Icon", "files?type=icon"],
  ["audio", "音频文件", "files?type=audio"],
  ["video", "视频", "files?type=video"],
];

function assetSectionNav(section, end = "") {
  return `<nav class="asset-tabs" aria-label="内容资产类型">${assetSections
    .map(
      ([id, label, route]) =>
        `<a ${section === id ? 'class="active" aria-current="page"' : ""} href="#assets/${route}${end ? "&end=" + encodeURIComponent(end) : ""}">${label}</a>`,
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

function assetWorkspaceHeader(section, title, description, db) {
  return heading("", title, "") + assetSectionNav(section);
}

function scaleBar(filled, total) {
  const pct = total ? Math.round((filled / total) * 100) : 0;
  return `<div class="scale-coverage"><div class="scale-bar"><i style="width:${pct}%"></i></div><span>${filled}/${total}</span></div>`;
}
function missingChips(missing, limit = 4) {
  if (!missing.length) return '<span class="scale-ok">已完整</span>';
  return `<span class="lang-chips">${missing.slice(0, limit).map((l) => `<i title="${esc(l.name)}">${esc(l.short || l.id)}</i>`).join("")}${missing.length > limit ? `<i class="more">+${missing.length - limit}</i>` : ""}</span>`;
}
function pager(total, page, size, base, coverage = "all") {
  const pages = Math.max(1, Math.ceil(total / size));
  const from = total ? (page - 1) * size + 1 : 0;
  const to = Math.min(page * size, total);
  const href = (n) =>
    `${base}?page=${n}${coverage !== "all" ? `&coverage=${coverage}` : ""}`;
  return `<footer class="scale-pager"><span>显示 ${from}–${to} / 共 ${total.toLocaleString()} 条</span><div class="pager-actions">${page > 1 ? `<a class="button" href="${href(page - 1)}">上一页</a>` : '<span class="button disabled">上一页</span>'}<span>第 ${page} / ${pages} 页</span>${page < pages ? `<a class="button" href="${href(page + 1)}">下一页</a>` : '<span class="button disabled">下一页</span>'}</div></footer>`;
}
export function internationalHeader(active, actions = "") {
  const tabs = [["terminal", "部署工具 / GMIND 共享词库"], ["mobile", "移动端独立词库"], ["audio", "共享音频"], ["glossary", "术语表"]];
  return heading("", "国际化中心",
    "词库按中文原文识别。部署工具与 GMIND 共用词库，移动端使用独立词库。", actions) +
    `<nav class="workspace-tabs" aria-label="国际化目录">${tabs.map(([id, name]) =>
      `<a href="#internationalization/${id}" class="${id === active ? "active" : ""}" ${id === active ? 'aria-current="page"' : ""}>${name}</a>`).join("")}</nav>`;
}
export function glossaryWorkspace(db) {
  const localeNames = new Map(db.locales.map(locale => [locale.id, locale.name]));
  return internationalHeader("glossary", ROLES[actor(db).role].edit
    ? button("glossary-term-open", "新增或更新术语", 'aria-haspopup="dialog"', "primary") : "") + `<section class="panel padded"><h2>术语表</h2>
      <div class="table-wrap"><table><thead><tr><th>中文</th><th>语种</th><th>推荐译法</th><th>禁用译法</th><th>范围</th></tr></thead>
      <tbody>${(db.glossary || []).map(term => `<tr><td>${esc(term.source)}</td><td>${esc(localeNames.get(term.locale) || term.locale)}</td>
      <td>${esc(term.preferred)}</td><td>${esc(term.forbidden || "—")}</td>
      <td>${esc(term.brandId ? db.brands.find(brand => brand.id === term.brandId)?.name || "历史品牌" : "公共")}</td></tr>`).join("") || '<tr><td colspan="5">暂无术语。</td></tr>'}</tbody></table></div>
    </section>`;
}
export function globalLexiconView(db, q = "", locale = "all", page = 1, coverage = "all", catalog = "terminal") {
  const base = "#internationalization/" + catalog;
  const canReview = ROLES[actor(db).role].approve;
  const reviewTranslations = (entry) => {
    if (!canReview) return "";
    const count = pendingTranslations(entry).length;
    return count ? button("review-lexicon-open", `审核译文（${count}）`,
      `data-id="${esc(entry.id)}" aria-haspopup="dialog"`, "small") : "";
  };
  const locales = db.locales || [];
  const all = (db.globalLexicon || []).filter(entry => entry.catalog === catalog).filter((entry) =>
    [entry.label, ...Object.values(entry.text || {})]
      .join(" ").toLowerCase().includes(q.toLowerCase()),
  );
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
  const single = locale !== "all" ? locales.find((l) => l.id === locale) : null;
  return (
    internationalHeader(catalog, ROLES[actor(db).role].edit
      ? button("create-lexicon-open", "新增中文词条",
        `data-catalog="${esc(catalog)}" aria-haspopup="dialog"`, "primary") : "") +
    `<div class="scale-summary"><a href="${base}"><b>${stats.length.toLocaleString()}</b><span>词条</span></a><span class="sep"></span><b>${locales.length}</b><span>语言</span><span class="sep"></span><b>${avg}%</b><span>平均覆盖</span><span class="sep"></span><a href="${base}?coverage=missing" class="${missingTotal ? "warn" : ""}"><b>${missingTotal.toLocaleString()}</b><span>缺译</span></a></div>` +
    `<div class="filterbar scale-toolbar"><input data-search aria-label="搜索词条" value="${esc(q)}" placeholder="搜索中文原文或译文"><label>语言视图<select data-asset-locale>${localeOptions(db, locale)}</select></label><div class="scale-tabs"><a class="${coverage === "all" ? "active" : ""}" href="${base}">全部</a><a class="${coverage === "missing" ? "active" : ""}" href="${base}?coverage=missing">仅缺译</a><a class="${coverage === "complete" ? "active" : ""}" href="${base}?coverage=complete">已完整</a></div><span class="muted">${filtered.length.toLocaleString()} 条结果</span></div>` +
    `<section class="panel scale-table"><table><thead><tr><th>词条</th><th>简体中文</th>${single ? `<th>${esc(single.name)}</th>` : "<th>覆盖度</th><th>缺译语言</th>"}<th>来源端</th><th>状态</th><th></th></tr></thead><tbody>${
      rows.map(({ entry, missing, filled }) => `<tr><td><b>${esc(entry.label)}</b><small>r${entry.revision || entry.version || 1}</small></td><td class="cell-text">${esc(entry.text?.["zh-Hans"] || "—")}</td>${single ? `<td class="cell-text">${esc(entry.text?.[single.id] || "缺译")}</td>` : `<td>${scaleBar(filled, locales.length)}</td><td>${missingChips(missing)}</td>`}<td class="cell-muted">${esc((entry.sourceEnds || []).join(" / ") || "跨端")}</td><td>${badge(entry.status === "deprecated" ? "已废弃" : "使用中", entry.status === "deprecated" ? "amber" : "good")}</td><td><button class="small" data-action="lexicon-edit" data-id="${esc(entry.id)}">编辑译文</button>${reviewTranslations(entry)}</td></tr>`).join("") ||
      `<tr><td colspan="7"><div class="empty">没有匹配词条。调整搜索或覆盖筛选。</div></td></tr>`
    }</tbody></table>${pager(filtered.length, current, size, base, coverage)}</section>`
  );
}
export function lexiconCreateDialog(catalog) {
  return modal("新增中文词条",
    `<input type="hidden" name="catalog" value="${esc(catalog)}">
    <p class="modal-hint">${catalog === "terminal" ? "部署工具 / GMIND 共享词库" : "移动端独立词库"}</p>
    <div class="form-grid">${field("source", "中文原文", "", "text", "required")}
    ${field("context", "使用场景", "")}
    ${catalog === "terminal" ? select("end", "适用端", [
      ["both", "高仙部署工具与 GMIND"], ["deploy", "高仙部署工具"], ["gmind", "GMIND"],
    ], "both") : ""}
    <label class="check"><input type="checkbox" name="required">启用语种必填</label></div>`,
    "create-lexicon-entry", "新增词条");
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
export function lexiconEditModal(db, entry) {
  const locales = db.locales || [];
  return `<input type="hidden" name="id" value="${esc(entry.id)}"><p class="modal-hint">${esc(entry.id)} · r${entry.revision || entry.version || 1} · 共 ${locales.length} 种语言。源文案为简体中文，修改后同步到引用它的方案需重新发布。</p><div class="lang-edit-list">${locales.map((l) => `<label class="lang-edit-row"><span><b>${esc(l.name)}</b><small>${esc(l.id)}</small></span><textarea name="text::${esc(l.id)}" rows="2" ${l.id === "zh-Hans" ? "readonly" : ""} placeholder="${l.id === "zh-Hans" ? "" : "缺译"}">${esc(entry.text?.[l.id] || "")}</textarea></label>`).join("")}</div>`;
}
export function globalAudioView(db, q = "", locale = "all", model = "S", page = 1, coverage = "all") {
  if (locale === "all") locale = "zh-Hans";
  const locales = db.locales || [];
  const models = [...new Set((db.audioCatalog || []).flatMap((e) => e.models || []))];
  const selectedModel = (entry) => (model === "all" ? entry.models?.[0] : model);
  const all = (db.audioCatalog || []).filter((entry) =>
    (model === "all" || entry.models?.includes(model)) &&
    [entry.id, entry.name, entry.scene, ...Object.values(entry.text || {})]
      .join(" ").toLowerCase().includes(q.toLowerCase()),
  );
  const stats = all.map((entry) => {
    const m = selectedModel(entry);
    const text = { ...entry.text, ...(entry.textByModel?.[m] || {}) };
    const files = entry.audioFiles?.[m] || {};
    const missingText = locales.filter((l) => !String(text?.[l.id] || "").trim());
    const missingAudio = locales.filter((l) => !files[l.id]);
    return { entry, m, text, missingText, missingAudio, audioFilled: locales.length - missingAudio.length };
  });
  const filtered = stats.filter((s) =>
    coverage === "missing" ? s.missingAudio.length > 0 : coverage === "complete" ? s.missingAudio.length === 0 : true,
  );
  const size = 20;
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const current = Math.min(Math.max(1, Number(page) || 1), pages);
  const rows = filtered.slice((current - 1) * size, current * size);
  return (
    internationalHeader("audio") +
    `<div class="filterbar scale-toolbar"><input data-search aria-label="搜索音频" value="${esc(q)}" placeholder="搜索音频 ID、名称或文案"><label>机型<select data-audio-model>${[["all", "全部机型"], ...models.map((m) => [m, m])].map(([id, label]) => `<option value="${esc(id)}" ${id === model ? "selected" : ""}>${esc(label)}</option>`).join("")}</select></label><div class="scale-tabs"><a class="${coverage === "all" ? "active" : ""}" href="#internationalization/audio">全部</a><a class="${coverage === "missing" ? "active" : ""}" href="#internationalization/audio?coverage=missing">仅缺音频</a><a class="${coverage === "complete" ? "active" : ""}" href="#internationalization/audio?coverage=complete">已完整</a></div><span class="muted">${filtered.length.toLocaleString()} 条结果</span><label style="margin-inline-start:auto">语种<select data-asset-locale>${localeOptions(db, locale).replace(/<option value="all"[^>]*>.*?<\/option>/, "")}</select></label></div>` +
    `<section class="panel scale-table"><table><thead><tr><th>音频条目</th><th>适用机型</th><th>${esc(locales.find(l => l.id === locale)?.name || locale)}文案</th><th>文案覆盖</th><th>音频覆盖</th><th></th></tr></thead><tbody>${
      rows.map(({ entry, m, text, missingText, missingAudio, audioFilled }) => `<tr><td><b>${esc(entry.name)}</b><small>${esc(entry.id)} · ${esc(entry.scene)} · 优先级 ${entry.priority ?? "—"}</small></td><td class="cell-muted">${esc(m || "—")}</td><td class="cell-text">${esc(text[locale] || "—")}</td><td>${scaleBar(locales.length - missingText.length, locales.length)}</td><td>${scaleBar(audioFilled, locales.length)}${missingAudio.length ? `<div class="missing-line">${missingChips(missingAudio, 5)}</div>` : ""}</td><td><button class="small" data-action="audio-edit" data-id="${esc(entry.id)}" data-model="${esc(m || "")}">查看与编辑</button></td></tr>`).join("") ||
      `<tr><td colspan="6"><div class="empty">没有匹配音频。调整机型、语言或覆盖筛选。</div></td></tr>`
    }</tbody></table>${pager(filtered.length, current, size, "#internationalization/audio", coverage)}</section>`
  );
}
export function audioFileControls(asset) {
  const url = asset && (cachedUrl(asset.fileId) || asset.src);
  return url ? `${assetVisual(asset)} <a class="button small" href="${esc(url)}" download="${esc(asset.name)}">下载</a>` : "暂无音频文件";
}
export function audioEditModal(db, entry, model, voices, canTranslate) {
  const m = model || entry.models?.[0];
  const text = { ...entry.text, ...(entry.textByModel?.[m] || {}) };
  const files = entry.audioFiles?.[m] || {};
  const codes = { "zh-Hans": "zh-CN", en: "en-US", ja: "ja-JP", de: "de-DE", fr: "fr-FR", es: "es-ES", ko: "ko-KR" };
  return `<div class="audio-editor-modal"><input type="hidden" name="id" value="${esc(entry.id)}"><input type="hidden" name="audio" value="${esc(entry.id)}"><input type="hidden" name="model" value="${esc(m)}">
    <p>${esc(entry.id)} · ${esc(entry.scene)} · ${esc(m)} · OGG Opus</p>
    ${button("audio-translate", "翻译其他语种", canTranslate ? "" : 'disabled title="翻译服务未连接"')}
    <div class="form-grid audio-global-settings">${field("rate", "语速", 1, "number", 'min="0.5" max="2" step="0.1"')}${field("volume", "生成音量 %", 100, "number", 'min="0" max="100"')}${select("bitrate", "码率", [24,32,48,64,96].map(n => [n, n + " kbps"]), 48)}</div>
    <div class="audio-translations">${db.locales.map(l => {
      const choices = voices.filter(v => v.locale === codes[l.id]);
      return `<section class="audio-language-card"><header><b>${esc(l.name)}</b>${l.id !== "zh-Hans" ? button("audio-translate", "翻译", `data-locale="${esc(l.id)}" ${canTranslate && codes[l.id] ? "" : "disabled"}`) : ""}</header>
      <textarea aria-label="${esc(l.name)}文案" name="text::${esc(l.id)}" rows="2">${esc(text[l.id] || "")}</textarea>
      ${select("voice::" + l.id, "音色", choices.length ? choices.map(v => [v.id, v.name]) : [["", "暂无可用音色"]], choices[0]?.id || "")}
      ${button("azure-generate-language", "重新生成", `data-locale="${esc(l.id)}" ${choices.length ? "" : "disabled"}`)}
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
export function assetDetail(db, id) {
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
    `<a class="button" href="#assets/files?type=${type}">返回素材库</a>` +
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
