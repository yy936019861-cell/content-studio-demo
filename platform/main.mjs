import {voiceController} from "./controllers/voice.mjs";
import { resolved } from "./domain/model.mjs";
import { releaseCenter } from "./views/config-releases.mjs";
import { brandControllers } from "./controllers/brands.mjs";
import {
  baselines,
  brandList,
  brandHeader,
  brandOverview,
  parameterView,
  changesView,
  sitesView,
  contentView,
  homeView,
} from "./views/brands.mjs";
import { assetVisual } from "./views/assets.mjs";
import { brandListRoute, journeyContext } from "./services/routing.mjs";
import { createActions } from "./controllers/actions.mjs";
import { createForms } from "./controllers/forms.mjs";
import { snapshot } from "./views/snapshot.mjs";
import { createRepository } from "./services/repository.mjs";
import * as media from "./services/media.mjs";
import { nextWindow, localLabel } from "./domain/schedule.mjs";
import { shell, specs, systemWorkspace } from "./views/workspace.mjs";
import {
  assetList,
  assetDetail,
  globalLexiconView,
  globalAudioView,
  glossaryWorkspace,
} from "./views/assets.mjs";
import { editor } from "./views/editor.mjs";
import { tasks } from "./views/validation.mjs";
import { plans } from "./views/plans.mjs";
import {
  modal,
  field,
  select,
  button,
  esc,
  badge,
  date,
  status,
} from "./views/ui.mjs";
const D = window.APP_DATA,
  app = document.querySelector("#app"),
  dialog = document.querySelector("#modal"),
  toastEl = document.querySelector("#toast");
let repo;
try {
  repo = createRepository(localStorage, D);
} catch (e) {
  app.innerHTML =
    '<div class="fatal"><h1>无法打开本机工作空间</h1><p>' +
    esc(e.message) +
    "</p><p>请检查浏览器存储权限；原数据未被重置。</p></div>";
  throw e;
}
const ui = {
  page: null,
  slot: null,
  locale: "zh-Hans",
  compare: false,
  q: "",
  type: "all",
  assetLocale: "all",
  assetModel: "S",
  profileId: "",
};
let lastRoute = "",
  lastRenderedHash = "",
  busy = false;
const db = () => repo.get();
const buildOptions = (group, selected = "") =>
  (group?.versions || [])
    .map((id) => {
      const branch = db().softwareBranches?.find((item) => item.id === id),
        label = `${id}${branch?.kind === "development" ? " · 开发构建" : ""}`;
      return `<option value="${esc(id)}" ${id === (selected || group?.versions[0]) ? "selected" : ""}>${esc(label)}</option>`;
    })
    .join("");
const route = () => {
  const [path, q] = location.hash.slice(1).split("?");
  const [view = "home", id] = path.split("/");
  return { view: view || "home", id, params: new URLSearchParams(q || "") };
};
const go = (hash) => {
  if (location.hash === "#" + hash) render();
  else location.hash = hash;
};
function toast(message) {
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (toastEl.hidden = true), 4500);
}
function open(html) {
  dialog.innerHTML = html;
  if (!dialog.open) dialog.showModal();
  const siteModel = dialog.querySelector("[data-site-model]");
  if (siteModel)
    siteModel.closest("label").hidden =
      siteModel.options.length === 1 && !siteModel.value;
  dialog
    .querySelector("input:not([type=hidden]),select,textarea,button")
    ?.focus();
}
function close() {
  window.speechSynthesis?.cancel();
  dialog.close();
  dialog.innerHTML = "";
}
function tx(fn) {
  const result = repo.transact(fn);
  render();
  return result;
}
function fit() {
  const box = document.querySelector(".canvas-size");
  if (!box) return;
  const area = box.closest(".canvas-area"),
    w = Number(box.dataset.width),
    h = Number(box.dataset.height),
    scale = Math.min(
      1,
      (area.clientWidth - 80) / w,
      (Math.max(300, area.clientHeight) - 80) / h,
    );
  const finalScale = ui.zoomAbsolute
    ? ui.zoomAbsolute / 100
    : scale * (ui.zoom || 1);
  const zoomLabel = document.querySelector("[data-zoom-current]");
  if (zoomLabel) zoomLabel.textContent = Math.round(finalScale * 100) + "%";
  box.style.width = w * finalScale + "px";
  box.style.height = h * finalScale + "px";
  box.firstElementChild.style.transform = `scale(${finalScale})`;
}
function render() {
  const r = route();
  const context = configContext(r);
  ui.contextId = context;
  ui.q = r.params.get("q") || "";
  if (lastRoute !== r.view + "/" + r.id + "/" + context) {
    ui.slot = r.params.get("slot");
    ui.slotKind = "";
    ui.assetQuery = "";
    ui.profileId = "";
    ui.targetId = "";
    ui.zoom = 1;
    ui.zoomAbsolute = null;
    ui.canvasMode = "edit";
    ui.runRunning = false;
    ui.page = r.params.get("page");
    if (r.params.has("locale")) ui.locale = r.params.get("locale");
    ui.compare = false;
    lastRoute = r.view + "/" + r.id + "/" + context;
  }
  let body;
  try {
    if (r.view === "brands" || r.view === "schemes") {
      const active = db().configurations.find(config => config.id === context);
      const activeBase = db().standards.find(base => base.id === active?.standardId);
      const filters = {
        product: r.params.has("product") ? (r.params.get("product") === "app" ? "app" : "robot") : activeBase?.lineId || "robot",
        baseline: r.params.get("baseline") || "",
        q: r.params.get("q") || "",
      };
      if (context) {
        const c = db().configurations.find((x) => x.id === context),
          tab = r.params.get("tab") || "overview";
        body =
          brandHeader(db(), c, tab, filters) +
          (tab === "overview"
            ? brandOverview(db(), c, filters)
            : tab === "parameters"
            ? parameterView(db(), c)
            : tab === "changes"
              ? changesView(db(), c, ui)
              : tab === "sites"
                ? sitesView(db(), c)
                : ["text", "audio", "content"].includes(tab)
                  ? contentView(db(), c, ui, tab === "content" ? "text" : tab)
                  : tab === "history"
                    ? plans(db(), null, c.id, true)
                    : editor(db(), c.id, ui, window.NATIVE_PREVIEW));
      } else body = brandList(db(), filters);
    } else if (r.view === "baselines") body = baselines(db(),ui.q);
    else if (r.view === "home" || r.view === "workbench") body = homeView(db());
    else if (r.view === "internationalization") {
      const pageNumber = Number(r.params.get("page") || 1);
      const coverage = r.params.get("coverage") || "all";
      body = ["audio","custom","effects","tasks","voice-settings"].includes(r.id) ? globalAudioView(db(), ui.q, ui.voiceLocale || "zh-Hans", ui.assetModel, pageNumber, coverage, r.id)
        : ["glossary", "languages"].includes(r.id) ? glossaryWorkspace(db(),ui.q)
        : globalLexiconView(db(), ui.q, ui.assetLocale, pageNumber, coverage, r.id === "mobile" ? "mobile" : "terminal");
    }
    else if (r.view === "snapshot")
      body = snapshot(db(), r.id, ui, window.NATIVE_PREVIEW);
    else if (r.view === "assets")
      body =
        r.id === "lexicon"
          ? globalLexiconView(db(), ui.q, ui.assetLocale, Number(r.params.get("page") || 1), r.params.get("coverage") || "all")
          : r.id === "audio"
            ? globalAudioView(db(), ui.q, ui.assetLocale, ui.assetModel, Number(r.params.get("page") || 1), r.params.get("coverage") || "all")
            : r.id && !["files", "docs"].includes(r.id)
              ? assetDetail(db(), r.id, r.params)
              : assetList(db(), ui.q, r.params.get("type") || ui.type, r.params.get("end") || "");
    else if (r.view === "releases") body = releaseCenter(db(), r.id, r.params.get("configuration") || "");
    else if (r.view === "tests") body = tasks(db(), context);
    else if (r.view === "plans") body = plans(db(), r.id, context);
    else if (r.view === "specs") body = systemWorkspace(db(), ui.q);
    else if (r.view === "demo-data") {
      location.replace("#brands");
      return;
    }
    else if (r.view === "compatibility") body = specs(db());
    else body = '<h1>页面不存在</h1><a href="#home">返回工作台</a>';
    if (context && r.view === "assets")
      body =
        '<div class="context-return"><a href="#schemes/' +
        context +
        '">← 返回当前定制任务</a><span>' +
        esc(db().configurations.find((c) => c.id === context).name) +
        "</span></div>" +
        body;
    app.innerHTML = shell(
      db(),
      r.view === "schemes" ? "brands" : r.view === "assets" && ["lexicon", "audio"].includes(r.id) ? "internationalization" : r.view,
      body,
      context,
    );
    if (lastRenderedHash !== location.hash) {
      lastRenderedHash = location.hash;
      const focus = {
        review: 'form[data-form="review-release"] textarea',
        deploy: '[data-action="create-plan"]',
        approve: '[data-action="approve-plan"]',
        launch: '[data-action="launch-plan"]',
        retry: '[data-action="retry-device"]',
      }[r.params.get("focus")];
      if (focus) app.querySelector(focus)?.focus();
      if (r.view==="tests" && r.params.has("task")) {
        const row=app.querySelector(`[data-task-id="${CSS.escape(r.params.get("task"))}"]`);
        row?.querySelector("button")?.focus();
      }
    }
    requestAnimationFrame(fit);
  } catch (e) {
    app.innerHTML = shell(
      db(),
      r.view,
      `<div class="empty"><h2>无法打开此内容</h2><p>${esc(e.message)}</p><a href="#home">返回工作台</a></div>`,
    );
    console.error(e);
  }
}
function current() {
  const r = route();
  return {
    id: configContext(r) || r.id,
    page: ui.page,
    slot: ui.slot,
    locale: ui.locale,
    profileId: ui.profileId,
    targetId: ui.targetId,
  };
}
const brandController = brandControllers({
  db,
  tx,
  ui,
  D,
  dialog,
  current,
  open,
  close,
  toast,
  render,
  go,
});
const voice = voiceController({db,tx,open,ui,toast});
const actions = Object.assign(
  voice.actions,
  createActions({
    db,
    tx,
    ui,
    D,
    dialog,
    current,
    open,
    close,
    toast,
    render,
    go,
  }),
  brandController.actions,
);
document.addEventListener("click", async (e) => {
  const runNavigate = (page) => {
    const cfg = current();
    ui.page = page;
    location.hash = `brands/${db().configurations.find((c) => c.id === cfg.id)?.brandId}?config=${cfg.id}&tab=editor&page=${encodeURIComponent(page)}`;
    render();
  };
  if (ui.canvasMode === "run" && e.target.closest(".canvas-area")) {
    const cfg = current(),
      end = db().configurations.find((c) => c.id === cfg?.id)?.end,
      pages = cfg ? resolved(db(), cfg.id) : {};
    const screen = e.target.closest(".native-screen");
    const nav = e.target.closest(".native-nav-item,.native-mobile-nav>div");
    const back = e.target.closest(".native-back,.video-page-title>button");
    const start = e.target.closest(".manual-start");
    if (back) {
      ui.runRunning = false;
      runNavigate(end === "mobile" ? "mobile.home" : `${end}.home`);
      return;
    }
    if (start) {
      ui.runRunning = !ui.runRunning;
      render();
      return;
    }
    if (nav) {
      const label = nav.textContent.trim();
      const next =
        end === "mobile"
          ? {
              首页: "mobile.home",
              机器人: "mobile.p6",
              产品教程: "mobile.p4",
              我的: "mobile.p7",
            }[label]
          : label.includes("维护")
            ? `${end}.${end === "deploy" ? "p34" : "p25"}`
            : label.includes("快捷")
              ? `${end}.${end === "deploy" ? "p40" : "p29"}`
              : null;
      if (next && pages[next]) {
        ui.runRunning = false;
        runNavigate(next);
        return;
      }
    }
  }
  const native = e.target.closest('[data-act="select-slot"]');
  if (native) {
    if (ui.canvasMode === "run") {
      const id = native.dataset.slot;
      const end = current()?.end;
      const map = {
        "gmind.home.entry_manual": "gmind.p24",
        "deploy.home.entry_manual": "deploy.p33",
        "gmind.home.nav_quick": "gmind.p29",
        "deploy.home.nav_quick": "deploy.p40",
      };
      const next =
        map[id] ||
        (/maintenance|maintain/.test(id)
          ? end === "deploy"
            ? "deploy.p34"
            : "gmind.p25"
          : null);
      if (next) {
        runNavigate(next);
        return;
      }
      ui.runSelectedMode = id;
      render();
      return;
    }
    ui.slot = native.dataset.slot;
    render();
    return;
  }
  if (e.target.closest("[data-close-link]")) {
    close();
    return;
  }
  const b = e.target.closest("[data-action]");
  if (!b || b.disabled || busy) return;
  e.preventDefault();
  try {
    await actions[b.dataset.action]?.(b);
  } catch (err) {
    toast(err.message);
  }
});
document.addEventListener("keydown", (e) => {
  const n = e.target.closest('[data-act="select-slot"]');
  if (n && ["Enter", " "].includes(e.key)) {
    e.preventDefault();
    ui.slot = n.dataset.slot;
    render();
  }
});
window.addEventListener("hashchange", () => {
  close();
  const r = route();
  if (r.params.has("page")) ui.page = r.params.get("page");
  if (r.params.has("slot")) ui.slot = r.params.get("slot");
  if (r.params.has("locale")) ui.locale = r.params.get("locale");
  render();
});
window.addEventListener("resize", fit);
document.addEventListener("input", (e) => {
  if (e.target.matches('form[data-form="slot"] textarea')) {
    const c = current(),
      key = [c.id, c.page, c.slot, c.locale].join("|"),
      start = e.target.selectionStart,
      end = e.target.selectionEnd;
    ui.draftText ||= {};
    ui.draftText[key] = e.target.value;
    render();
    const t = document.querySelector('form[data-form="slot"] textarea');
    t?.focus();
    t?.setSelectionRange(start, end);
    return;
  }
  if (e.target.matches("[data-material-search]")) {
    const pos = e.target.selectionStart;
    ui.assetQuery = e.target.value;
    render();
    const t = document.querySelector("[data-material-search]");
    t?.focus();
    t?.setSelectionRange(pos, pos);
  }
  if (e.target.matches("[data-sn-input]")) {
    const raw = e.target.value.split(/[,，\s]+/).filter(Boolean);
    const uniq = new Set(raw);
    const meta = document.querySelector("[data-sn-meta]");
    if (meta)
      meta.textContent = `已识别 ${uniq.size} 台${raw.length !== uniq.size ? ` · 已去重 ${raw.length - uniq.size}` : ""}`;
  }

  if (e.target.matches("[data-search]")) {
    const pos = e.target.selectionStart;
    ui.q = e.target.value;
    const r = route();
    if (["assets","internationalization","baselines","specs"].includes(r.view)) {
      r.params.delete("page");
      if (ui.q) r.params.set("q", ui.q);
      else r.params.delete("q");
      history.replaceState(history.state, "", `${location.hash.split("?")[0]}${r.params.size?"?"+r.params:""}`);
    }
    if (r.view === "brands" && !r.id) {
      const product = r.params.get("product") || "robot";
      const baseline = r.params.get("baseline") || "";
      history.replaceState(history.state, "", brandListRoute({ product, baseline, q: ui.q }));
    }
    render();
    const t = document.querySelector("[data-search]");
    t?.focus();
    t?.setSelectionRange(pos, pos);
  }
});
document.addEventListener("change", (e) => {
  try {
    if (e.target.matches("[data-asset-end]")) {
      const params = route().params;
      if (e.target.value) params.set("end", e.target.value);
      else params.delete("end");
      go("assets/files" + (params.size ? "?" + params.toString() : ""));
      document.querySelector("[data-asset-end]")?.focus();
      return;
    }
    if (e.target.matches("[data-slot-kind]")) {
      ui.slotKind = e.target.value;
      render();
      document.querySelector("[data-slot-kind]")?.focus();
      return;
    }
    if (e.target.matches("[data-brand-baseline]")) {
      const product = route().params.get("product") || "robot";
      go(brandListRoute({ product, baseline: e.target.value }).slice(1));
      return;
    }
    if (e.target.matches("[data-brand-route]")) {
      location.hash = e.target.value;
      return;
    }
    if (e.target.matches("[data-zoom-percent]")) {
      ui.zoomAbsolute =
        e.target.value === "fit" ? null : Number(e.target.value);
      ui.zoom = 1;
      render();
      return;
    }
    if (e.target.matches("[data-preview-model]")) {
      ui.previewModel = e.target.value;
      render();
    }
    if (e.target.matches("[data-audio-preview]")) {
      const a = db().assets.find((a) => a.id === e.target.value);
      document.querySelector("#selected-audio-preview").innerHTML = a
        ? assetVisual(a)
        : "";
    }
    if (e.target.id === "actor")
      tx((d) => {
        d.settings.actor = e.target.value;
      });
    if (e.target.matches("[data-asset-type]")) {
      ui.type = e.target.value;
      render();
    }
    if (e.target.matches("[data-asset-locale]")) {
      const r=route();
      if(r.params.has("page")){
        r.params.delete("page");
        history.replaceState(history.state,"",location.hash.split("?")[0]+(r.params.size?"?"+r.params:""));
      }
      if (e.target.closest(".voice-library")) ui.voiceLocale = e.target.value;
      else ui.assetLocale = e.target.value;
      render();
    }
    if (e.target.matches("[data-audio-model]")) {
      ui.assetModel = e.target.value;
      render();
    }
    if (e.target.matches("[data-editor-locale]")) {
      ui.locale = e.target.value;
      render();
    }
    if (e.target.matches("[data-editor-target]")) {
      ui.targetId = e.target.value;
      render();
    }
    if (e.target.matches("[data-editor-profile]")) {
      ui.profileId = e.target.value;
      render();
    }
    if (e.target.matches("[data-group-select]")) {
      const group = db().groups.find((g) => g.id === e.target.value),
        model = dialog.querySelector("[data-model-select]");
      model.disabled = group.end === "mobile";
      model.closest("label").hidden = model.disabled;
      const previousModel = model.value;
      model.innerHTML = group.models
        .map(
          (m) =>
            `<option value="${esc(m)}" ${m === previousModel || (!group.models.includes(previousModel) && m === group.models[0]) ? "selected" : ""}>${esc(m)}</option>`,
        )
        .join("");
    }
    if (e.target.matches("[data-site-configuration]")) {
      const config = db().configurations.find(
          (item) => item.id === e.target.value,
        ),
        groups = db().groups.filter((item) => item.end === config?.end),
        groupSelect = dialog.querySelector("[data-site-group]"),
        modelSelect = dialog.querySelector("[data-site-model]"),
        build = dialog.querySelector("[data-site-build]");
      if (groupSelect && modelSelect && build) {
        groupSelect.innerHTML = groups
          .map(
            (group) =>
              `<option value="${esc(group.id)}">${esc(group.name)}</option>`,
          )
          .join("");
        const group = groups[0];
        modelSelect.closest("label").hidden = group.end === "mobile";
        modelSelect.innerHTML = group.models.length
          ? group.models
              .map(
                (model) =>
                  `<option value="${esc(model)}">${esc(model)}</option>`,
              )
              .join("")
          : '<option value="">不区分机型</option>';
        build.innerHTML = buildOptions(group);
      }
    }
    if (e.target.matches("[data-site-group]")) {
      const group = db().groups.find((item) => item.id === e.target.value),
        model = dialog.querySelector("[data-site-model]"),
        build = dialog.querySelector("[data-site-build]");
      if (group && model && build) {
        model.closest("label").hidden = group.end === "mobile";
        model.innerHTML = group.models.length
          ? group.models
              .map(
                (item) => `<option value="${esc(item)}">${esc(item)}</option>`,
              )
              .join("")
          : '<option value="">不区分机型</option>';
        build.innerHTML = buildOptions(group);
      }
    }
    if (e.target.closest('[data-form="plan"]')) {
      const f = e.target.form,
        fd = new FormData(f);
      const lines = db()
        .sites.filter((s) => fd.getAll("sites").includes(s.id))
        .map((s) => {
          const t =
            fd.get("mode") === "immediate"
              ? new Date().toISOString()
              : nextWindow(s.zone, fd.get("start"), fd.get("end"));
          return `${s.name}：当地 ${localLabel(t, s.zone)} (${s.zone}) / 总部 ${localLabel(t, db().settings.operatorZone)}`;
        });
      document.querySelector("#schedule-preview").textContent =
        lines.join("；") || "请选择站点。";
    }
  } catch (err) {
    toast(err.message);
  }
});
const forms = Object.assign(voice.forms,
  createForms({
    db,
    tx,
    ui,
    D,
    dialog,
    current,
    open,
    close,
    toast,
    render,
    go,
  }),
  brandController.forms,
);
document.addEventListener("submit", async (e) => {
  const f = e.target;
  if (!f.dataset.form) return;
  e.preventDefault();
  if (busy) return;
  const err = f.querySelector(".form-error");
  const submit = f.querySelector("[type=submit]");
  busy = true;
  if (submit) submit.disabled = true;
  try {
    const fd = new FormData(f);
    if (f.dataset.form === "slot") brandController.remember();
    await forms[f.dataset.form]?.(fd, f);
    if (f.dataset.form === "slot") {
      delete ui.draftText?.[
        [
          f.dataset.configuration,
          f.dataset.page,
          f.dataset.slot,
          ui.locale,
        ].join("|")
      ];
      render();
    }
    close();
    if (!["lexicon-preview-import","voice-preview"].includes(f.dataset.form)) toast("已保存到本机");
    if (ui.openAfterSubmit) {
      const fn = ui.openAfterSubmit;
      ui.openAfterSubmit = null;
      fn();
    }
  } catch (e) {
    if (err) err.textContent = e.message;
    else toast(e.message);
  } finally {
    busy = false;
    if (submit) submit.disabled = false;
  }
});
window.addEventListener("storage", (e) => {
  if (e.key === "content-studio-platform-v1")
    toast("另一标签页已更新，请刷新后继续编辑");
});
render();
media
  .preload([...db().assets, ...db().assets.flatMap(a => (a.history || []).map(h => h.value)), ...db().snapshots.flatMap((s) => s.assets)])
  .then(render)
  .catch((e) => toast("本机素材读取失败：" + e.message));

function configContext(r) {
  if (r.view === "brands") {
    const requested = db().configurations.find(
      (c) => c.id === r.params.get("config") && c.brandId === r.id,
    );
    return (
      requested?.id ||
      db().configurations.find(
        (c) => c.brandId === r.id && !c.sceneId && c.end === "gmind",
      )?.id ||
      db().configurations.find((c) => c.brandId === r.id && !c.sceneId)?.id ||
      ""
    );
  }
  return journeyContext(db(), r);
}

window.addEventListener("beforeunload", (e) => {
  if (Object.keys(ui.draftText || {}).length) {
    e.preventDefault();
    e.returnValue = "";
  }
});
