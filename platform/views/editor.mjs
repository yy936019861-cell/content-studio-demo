import { previewFilters } from "./brands.mjs";
import { button, badge, esc, icon, kindName } from "./ui.mjs";
import {
  configuration,
  configurationAssets,
  resolveConfiguration,
  keyFor,
  targetForConfiguration,
} from "../domain/model.mjs";
import { references } from "../domain/assets.mjs";
import { assetVisual } from "./assets.mjs";
import { cachedUrl } from "../services/media.mjs";
import { compatibleAsset } from "../domain/asset-policy.mjs";
export function editor(db, id, ui, native) {
  const c = configuration(db, id),
    trace = resolveConfiguration(db, id),
    pages = trace.pages,
    keys = Object.keys(pages);
  if (!keys.length) return "<p>此端暂无页面</p>";
  ui.profileId = c.customerProfileId;
  ui.page = pages[ui.page] ? ui.page : keys[0];
  ui.locale = c.locales.includes(ui.locale) ? ui.locale : c.locales[0];
  if (!ui.slot && pages[ui.page]?.slots?.length)
    ui.slot = pages[ui.page].slots[0].id;
  const page = pages[ui.page],
    slot = page.slots.find((s) => s.id === ui.slot),
    own = db.profiles.find((p) => p.id === c.customerProfileId),
    sites = db.sites.filter((s) => s.configurationId === id);
  ui.targetId = sites.some((s) => s.id === ui.targetId)
    ? ui.targetId
    : sites[0]?.id || "";
  const target = targetForConfiguration(db, id, ui.targetId);
  const previous = db.snapshots.find(
    (s) => s.id === db.sites.find((s) => s.id === ui.targetId)?.current,
  );
  const old =
    previous?.pages[ui.page] ||
    db.standards.find((b) => b.id === c.standardId).pages[ui.page];
  const draftKey = [id, ui.page, ui.slot, ui.locale].join("|");
  if (slot?.kind === "text" && ui.draftText?.[draftKey] !== undefined)
    slot.text = { ...slot.text, [ui.locale]: ui.draftText[draftKey] };
  const template = ui.compare ? old : page,
    width = template.designWidth || 1024,
    height = Math.round(width / template.ratio);
  const previewAssets = configurationAssets(db, c);
  const rendered = native.render(template, {
    state: {
      slot: ui.canvasMode === "run" ? null : slot?.id,
      locale: ui.locale,
      model: ui.previewModel || target.model || "S",
      runSelectedMode: ui.runSelectedMode,
      runRunning: ui.runRunning,
    },
    value: (_, sid) => template.slots.find((s) => s.id === sid) || {},
    assetOf: (v) =>
      (ui.compare && previous ? previous.assets : previewAssets).find(
        (a) => a.id === v.asset,
      ),
    imageUrl: (aid) => {
      const a = (ui.compare && previous ? previous.assets : previewAssets).find(
        (a) => a.id === aid,
      );
      return cachedUrl(a?.fileId) || a?.src || null;
    },
    svg: icon,
    esc,
    published: ui.compare,
    interactive: !ui.compare,
  });
  let inspector = '<div class="inspector-empty">从画板或左侧选择内容位</div>';
  if (slot) {
    const key = keyFor(ui.page, slot.id),
      patch = own.overrides[key],
      source =
        trace.provenance[key]?.["text." + ui.locale] ||
        trace.provenance[key]?.asset;
    const a = previewAssets.find((a) => a.id === slot.asset),
      refs = a ? references(db, a.id) : [];
    const currentName = c.sceneId ? `仅修改当前现场 · ${c.scene}` : "修改品牌通用";
    const layerLabel = c.sceneId ? "本场景覆盖" : "品牌通用覆盖";
    inspector = `<div class="inspector-title"><span>${kindName(slot.kind)}</span><h2>${esc(slot.label)}</h2>${badge(patch ? layerLabel : source ? "继承 " + source.name : "继承基线")}</div><p class="scope-caption">修改范围：${esc(currentName)} / ${esc(page.name)}</p>`;
    if (!ui.compare && !c.sceneId) {
      const field = slot.kind === "text" ? "text." + ui.locale : "asset";
      const peers = db.configurations.filter(item => item.brandId === c.brandId && item.end === c.end && item.sceneId);
      const inherits = [], overrides = [];
      for (const peer of peers) {
        const origin = resolveConfiguration(db, peer.id).provenance[key]?.[field];
        (origin && origin.profileId !== own.id ? overrides : inherits).push(peer.scene);
      }
      if (peers.length) inspector += `<details class="scope-impact" open><summary>场景影响</summary><p>继承本次修改：${esc(inherits.join("、") || "无")}</p><p>保留独立覆盖：${esc(overrides.join("、") || "无")}</p></details>`;
    }
    inspector += `<details class="resource-info"><summary>资源编号与修订</summary><dl class="slot-identity"><dt>资源位</dt><dd><code>${esc(c.end + "/" + key)}</code></dd>${a ? `<dt>素材修订</dt><dd>R${esc(a.revision)}</dd>` : ""}</dl></details>`;
    if (ui.compare) inspector += "<p>正在查看修改前内容</p>";
    else if (slot.kind === "text")
      inspector += `<form data-form="slot" data-configuration="${id}" data-profile="${own.id}" data-page="${ui.page}" data-slot="${slot.id}"><label>显示文案 · ${esc(db.locales.find((l) => l.id === ui.locale)?.name || ui.locale)}<textarea name="text" rows="4" required>${esc(slot.text?.[ui.locale] || "")}</textarea></label><button type="submit" class="primary">保存文案</button><small class="scope-caption">${esc(currentName)}</small>${ui.draftText?.[draftKey] !== undefined ? button("discard-text", "放弃未保存修改") : ""}<p class="form-error" role="alert"></p></form><details><summary>其他语言</summary>${c.locales
        .filter((l) => l !== ui.locale)
        .map(
          (l) => `<p><b>${esc(l)}</b> ${esc(slot.text?.[l] || "待翻译")}</p>`,
        )
        .join("")}</details>${button("tts", "文案与语音制作")}`;
    else {
      const assets = db.assets.filter(
        (a) =>
          !a.retired && (!a.reviewStatus || a.reviewStatus === "approved" || a.brandId === c.brandId) && (!a.brandId || a.brandId === c.brandId) &&
          compatibleAsset(slot, a, c, db.standards.find(base => base.id === c.standardId)) &&
          (a.name || "")
            .toLowerCase()
            .includes((ui.assetQuery || "").toLowerCase()),
      );
      inspector += `<div class="inspector-preview">${a ? assetVisual(a) : icon(slot.kind)}</div><div class="inspector-file">${esc(a?.name || "未关联素材")}</div><nav class="material-tabs">${button("material-tab", "素材库", 'data-tab="library"', ui.materialTab !== "upload" ? "selected" : "")}${button("material-tab", "自定义上传", 'data-tab="upload"', ui.materialTab === "upload" ? "selected" : "")}</nav>${ui.materialTab === "upload" ? `<form data-form="slot-upload" data-configuration="${id}" data-page="${ui.page}" data-slot="${slot.id}"><label class="upload-zone">选择文件<input name="file" type="file" required accept="${slot.kind === "video" ? "video/*" : "image/*"}"></label><label>来源<input name="source" required></label><label>版权说明<input name="rights" required></label><label>有效期<input name="expiry" type="date" required></label><label class="check"><input name="sharePublic" type="checkbox">共享为通用素材</label><button class="primary" type="submit">上传并替换</button><small class="scope-caption">${esc(currentName)}</small><p class="form-error" role="alert"></p></form>` : `<input data-material-search aria-label="搜索兼容素材" placeholder="搜索兼容素材" value="${esc(ui.assetQuery || "")}"><div class="material-grid">${assets.map((a) => `<button type="button" data-action="replace-material" data-asset="${a.id}" class="material-item ${a.id === slot.asset ? "selected" : ""}" title="${esc(a.name)}"><div>${assetVisual(a)}</div><span>${esc(a.name)}</span></button>`).join("") || "<p>暂无兼容素材</p>"}</div>`}`;
    }
    if (patch && !ui.compare)
      inspector += button(
        "restore-slot",
        "恢复继承",
        `data-profile="${own.id}" aria-label="恢复继承 · ${esc(currentName)}"`,
        "quiet",
      );
    if (a)
      inspector += `<details><summary>素材详情 · ${refs.length} 处引用</summary><dl><dt>文件</dt><dd>${esc(a.name)}</dd><dt>规格</dt><dd>${a.width && a.height ? a.width + " × " + a.height : "按内容位规格"} · ${esc(a.format || a.kind)}</dd><dt>大小</dt><dd>${((a.bytes || 0) / 1024).toFixed(1)} KB</dd></dl><p>替换仅影响当前范围；其他引用保持不变。</p>${refs.map((r) => `<a class="reference" href="#schemes/${r.configurationId}?page=${r.page}&slot=${r.slot}">${esc(r.scheme)} / ${esc(r.label)}</a>`).join("")}<a href="#assets/${a.id}?scheme=${id}">素材完整资料</a></details>`;
  }
  return `<div class="editor-toolbar"><div class="actions">${button("edit-undo", "撤销", "", !ui.undo?.[id]?.length ? "disabled-visual" : "")}${button("edit-redo", "重做", "", !ui.redo?.[id]?.length ? "disabled-visual" : "")}${badge(Object.keys(ui.draftText || {}).some((k) => k.startsWith(id + "|")) ? "有未保存文案" : "已保存到本机")}</div><div class="actions">${previewFilters(db, c, ui)}${button("compare", ui.compare ? "当前草稿" : "修改前", "", ui.compare ? "selected" : "")}</div></div><div class="editor-layout brand-editor"><aside class="editor-pages"><h3>页面</h3><div class="page-list">${keys.map((k) => button("page", esc(pages[k].name), `data-page="${k}"`, k === ui.page ? "selected" : "")).join("")}</div><h3>本页可编辑位置</h3><label class="slot-kind-filter">资源类型<select data-slot-kind><option value="">全部类型</option>${[...new Set(page.slots.map(s => s.kind))].map(kind => `<option value="${esc(kind)}" ${ui.slotKind === kind ? "selected" : ""}>${esc(kindName(kind))}</option>`).join("")}</select></label><div class="slot-list">${page.slots.filter(s => !ui.slotKind || s.kind === ui.slotKind).map((s) => { const patched = !!own.overrides[keyFor(ui.page, s.id)]; return button("slot", `${icon(s.kind)}<span>${esc(s.label)}</span>${patched ? '<i class="override-dot" title="本层已覆盖"></i>' : ""}`, `data-slot="${s.id}"`, s.id === ui.slot ? "selected" : ""); }).join("")}</div></aside><section class="canvas-section"><div class="canvas-caption"><b>${esc(page.name)}</b><span><div class="canvas-mode">${button("canvas-edit", "编辑", "", ui.canvasMode !== "run" ? "selected" : "")}${button("canvas-run", "运行", "", ui.canvasMode === "run" ? "selected" : "")}</div><label class="zoom-control">缩放 <strong data-zoom-current>—</strong><select data-zoom-percent><option value="fit" ${!ui.zoomAbsolute ? "selected" : ""}>适应画板</option>${[25, 50, 75, 100, 125, 150, 200].map((n) => `<option value="${n}" ${ui.zoomAbsolute === n ? "selected" : ""}>${n}%</option>`).join("")}</select></label></span></div><div class="canvas-area" data-canvas-mode="${ui.canvasMode === "run" ? "run" : "edit"}"><div class="device-frame ${c.end === "mobile" ? "phone-frame" : "pad-frame"}"><div class="canvas-size" data-width="${width}" data-height="${height}"><div class="canvas-render" style="width:${width}px;height:${height}px">${rendered}</div></div></div></div><div class="canvas-foot">${width} × ${height} · ${ui.compare ? "修改前" : "当前草稿"} · ${ui.canvasMode === "run" ? "运行模拟 · 网页交互" : "编辑预览"}</div></section><aside class="inspector">${inspector}</aside></div>`;
}
