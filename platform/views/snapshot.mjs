import { heading, button, badge, esc, icon } from "./ui.mjs";
import { canExportManifest } from "../domain/package-manifest.mjs";
import { cachedUrl } from "../services/media.mjs";
export function snapshot(db, id, ui, native) {
  const snap = db.snapshots.find((s) => s.id === id);
  if (!snap) throw Error("快照不存在");
  const config = snap.configuration || snap.scheme;
  const canExport = canExportManifest(db, snap);
  const keys = Object.keys(snap.pages);
  ui.page = snap.pages[ui.page] ? ui.page : keys[0];
  const p = snap.pages[ui.page];
  ui.locale = config.locales.includes(ui.locale)
    ? ui.locale
    : config.locales[0];
  const w = p.designWidth,
    h = Math.round(w / p.ratio);
  const html = native.render(p, {
    state: { locale: ui.locale, model: config.model || "S" },
    value: (_, id) => p.slots.find((s) => s.id === id) || {},
    assetOf: (v) => snap.assets.find((a) => a.id === v.asset),
    imageUrl: (id) => {
      const a = snap.assets.find((a) => a.id === id);
      return cachedUrl(a?.fileId) || a?.src || null;
    },
    svg: icon,
    esc,
    published: false,
    interactive: false,
  });
  return (
    heading(
      "VERIFIED SNAPSHOT",
      config.name,
      "只读验证快照 · " + snap.id,
      `<a class="button" href="#tests?scheme=${snap.configurationId}">返回验证任务</a> ${canExport ? button("download-manifest", "下载配置包清单", `data-id="${esc(snap.id)}"`, "primary") : ""}`,
    ) +
    `<div class="scheme-context"><span>${badge("不可变快照")} ${new Date(snap.created).toLocaleString("zh-CN")}</span><label>预览语言<select data-editor-locale>${config.locales.map((l) => `<option ${l === ui.locale ? "selected" : ""}>${l}</option>`).join("")}</select></label></div><div class="editor-layout snapshot-layout"><aside class="editor-pages"><h3>快照页面</h3>${keys.map((id) => button("page", esc(snap.pages[id].name), `data-page="${esc(id)}"`, id === ui.page ? "selected" : "")).join("")}</aside><section class="canvas-section"><div class="canvas-caption"><b>${esc(p.name)}</b>${badge("仅预览，不可编辑")}</div><div class="canvas-area"><div class="canvas-size" data-width="${w}" data-height="${h}"><div class="canvas-render" style="width:${w}px;height:${h}px">${html}</div></div></div><p class="canvas-foot">HTML 案例预览 · 快照素材与当前草稿独立</p></section></div>`
  );
}
