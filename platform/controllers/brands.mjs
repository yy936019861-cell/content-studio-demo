import { brandConfigurationRoute } from "../services/routing.mjs";
import * as M from "../domain/model.mjs";
import * as L from "../domain/localization.mjs";
import * as B from "../domain/brands.mjs";
import * as V from "../domain/validation.mjs";
import { createTrial, recordTrialReceipt, registerTestSerials, testSerials } from "../domain/trials.mjs";
import { PARAMETER_DEFS, parameterValues } from "../domain/parameters.mjs";
import { buildCandidate, candidateDatabase } from "../domain/changes.mjs";
import { compatibleAsset } from "../domain/asset-policy.mjs";
import { assetVisual, audioFileControls, lexiconEditModal, audioEditModal } from "../views/assets.mjs";
import * as media from "../services/media.mjs";
import { modal, field, select, esc, button, badge } from "../views/ui.mjs";
export function brandControllers(ctx) {
  const { db, tx, ui, current, open, close, go, render, toast } = ctx;
  function brandDestination(config, tab = "overview") {
    const params = new URLSearchParams(location.hash.split("?")[1]);
    const base = db().standards.find(item => item.id === config.standardId);
    return brandConfigurationRoute(config, tab, {
      product: params.get("product") || base.lineId,
      baseline: params.get("baseline") || "",
      q: params.get("q") || "",
    }).slice(1);
  }
  function remember() {
    const id = current().id,
      p = db().profiles.find(
        (p) => p.id === M.configuration(db(), id).customerProfileId,
      );
    ui.undo ||= {};
    ui.redo ||= {};
    (ui.undo[id] ||= []).push(
      M.clone({
        overrides: p.overrides,
        parameters: p.parameters,
        audioOverrides: p.audioOverrides,
      }),
    );
    ui.redo[id] = [];
  }
  function history(from, to) {
    const id = current().id,
      stack = ui[from]?.[id];
    if (!stack?.length) return;
    const prev = stack.pop();
    ui[to] ||= {};
    tx((d) => {
      M.allow(d, "edit");
      const p = d.profiles.find(
        (p) => p.id === M.configuration(d, id).customerProfileId,
      );
      (ui[to][id] ||= []).push(
        M.clone({
          overrides: p.overrides,
          parameters: p.parameters,
          audioOverrides: p.audioOverrides,
        }),
      );
      Object.assign(p, prev);
      p.revision++;
      for (const c of d.configurations.filter((c) =>
        c.profileIds.includes(p.id),
      ))
        M.invalidate(d, c.id);
      M.audit(d, "撤销/重做", id, "内容编辑");
    });
  }
  function validationForm(id, target, selected) {
    const brand = M.configuration(db(), id).brandId;
    if (
      Object.keys(ui.draftText || {}).some(
        (k) => M.configuration(db(), k.split("|")[0]).brandId === brand,
      )
    )
      throw Error("该品牌有未保存文案，请保存后生成验证版本");
    const snap = buildCandidate(db(), id, target, selected),
      report = V.check(candidateDatabase(db(), snap), id, target);
    if (report.errors.length) {
      open(
        modal(
          "检查未通过",
          `<div class="issue-list">${report.errors.map((e) => button("jump-issue", esc(e.message), `data-configuration="${id}" data-page="${esc(e.page || "")}" data-slot="${esc(e.slot || "")}" data-parameter="${esc(e.parameter || "")}" data-locale="${esc(e.message.match(/缺少 ([\w-]+) 文案/)?.[1] || "")}"`)).join("")}</div>`,
          "",
          "关闭",
        ),
      );
      return;
    }
    const site = M.targetForConfiguration(db(), id, target);
    const serials = testSerials(site);
    const operatorZone = db().settings.operatorZone || "Asia/Shanghai";
    open(
      modal(
        "安排测试机试发",
        `<input type="hidden" name="id" value="${id}"><input type="hidden" name="target" value="${target}"><input type="hidden" name="selection" value="${esc(JSON.stringify(selected))}"><p>${snap.selectedChanges.length} 项变更 · ${snap.delivery.files.length} 个待传输文件</p><ul>${snap.delivery.changes.map((i) => `<li>${esc(PARAMETER_DEFS.find((d) => d.key === i.name)?.name || i.name)}</li>`).join("")}</ul><div class="form-grid">${select(
          "assignee",
          "执行人",
          M.MEMBERS.filter((m) =>
            ["owner", "editor", "reviewer"].includes(m.role),
          ).map((m) => [m.id, m.name]),
          db().settings.actor,
        )}${select("mode", "试发时间", [["window", "指定站点当地时间窗口"], ["immediate", "随时可试发"]], "window")}</div>
        <fieldset><legend>测试机 SN</legend>${serials.map(sn => `<label class="check"><input type="checkbox" name="testSn" value="${esc(sn)}">${esc(sn)}</label>`).join("") || "<p>此站点还没有测试机。请先到「站点与设备」登记 SN。</p>"}</fieldset>
        <p>${esc(site.name)}的当地时区是 <b>${esc(site.zone)}</b>。安排现场人员值班时间内的窗口，避免夜间临时配合。</p>
        <div class="form-grid">${field("start", "当地开始时间", "", "datetime-local")}${field("end", "当地结束时间", "", "datetime-local")}
        ${field("contact", "现场协作人（需要确认时填写）")}</div>
        <label class="check"><input type="checkbox" name="confirmOnSite">现场协作人确认后才可试发</label>
        <p>保存后可查看站点时间及操作员时间（${esc(operatorZone)}）。当前由页面模拟下发与恢复。</p>`,
        "brand-validate",
        "保存试发安排",
      ),
    );
  }
  async function generateAudio(form, fd, lang) {
    const text = String(fd.get(`text::${lang}`) || "").trim(),
      voice = fd.get(`voice::${lang}`) || fd.get("voice");
    if (!text) throw Error(`${lang} 文案为空`);
    if (!voice) throw Error(`${lang} 缺少可用音色`);
    const response = await fetch("/api/tts/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        locale: lang,
        voice,
        rate: Number(fd.get("rate")),
        volume: Number(fd.get("volume")),
        bitrate: Number(fd.get("bitrate")),
      }),
    });
    if (!response.ok) throw Error((await response.json()).error || "生成失败");
    const file = new File(
      [await response.blob()],
      `${fd.get("audio")}.${lang}.${fd.get("bitrate")}k.ogg`,
      { type: "audio/ogg" },
    );
    const asset = await media.importAsset(file, {
      source: "Azure Speech",
      owner: M.actor(db()).name,
      rights: "自有内容",
    });
    tx((d) => {
      d.assets.unshift(asset);
      M.audit(d, "Azure Speech 生成 OGG", asset.id);
    });
    let hidden = form.querySelector(`[name="generated::${lang}"]`);
    if (!hidden) {
      hidden = document.createElement("input");
      hidden.type = "hidden";
      hidden.name = `generated::${lang}`;
      form.append(hidden);
    }
    hidden.value = asset.id;
    const languagePreview = form.querySelector(`[data-language-preview="${lang}"]`);
    if (languagePreview) languagePreview.innerHTML = assetVisual(asset);
    const list = form.querySelector("#generated-audio-list");
    list?.insertAdjacentHTML(
      "beforeend",
      `<div><b>${esc(lang)}</b> ${assetVisual(asset)} <small>${esc(asset.name)}</small></div>`,
    );
    if (lang === fd.get("locale")) {
      form
        .querySelector('[name="file"]')
        .insertAdjacentHTML(
          "afterbegin",
          `<option value="${esc(asset.id)}">${esc(asset.name)}</option>`,
        );
      form.querySelector('[name="file"]').value = asset.id;
      form.querySelector("#selected-audio-preview").innerHTML =
        assetVisual(asset);
    }
    return asset;
  }
  const actions = {
    "test-devices": b => {
      const site = db().sites.find(item => item.id === b.dataset.id);
      open(modal("登记测试机",
        `<input type="hidden" name="site" value="${esc(site.id)}"><label>测试机 SN<textarea name="serials" rows="5">${esc(testSerials(site).join("\n"))}</textarea></label><p>每行一个 SN。登记与该站点客户端、机型和基线匹配的测试机。</p>`,
        "test-devices"));
    },
    "trial-receipt": b => {
      const { id, sn, result } = b.dataset;
      const trial = db().trials.find(item => item.id === id);
      const sends = ["applied", "failed"].includes(result);
      const title = { applied: "模拟下发成功", failed: "模拟下发失败", restored: "恢复试发前配置", cancelled: "取消试发" }[result];
      open(modal(title, `<input type="hidden" name="id" value="${esc(id)}"><input type="hidden" name="sn" value="${esc(sn)}"><input type="hidden" name="result" value="${esc(result)}"><p>测试机 ${esc(sn)}</p>
        ${sends && trial.mode === "window" ? "<p>原型可模拟到达预约窗口后执行。</p>" : ""}
        ${sends && trial.requiresConfirmation ? `<label class="check"><input type="checkbox" name="confirmed" required>确认现场协作人 ${esc(trial.contact)} 已就绪</label>` : ""}`,
        "trial-receipt", "确认"));
    },
    "brand-term": (b) => {
      const config = M.configuration(db(), b.dataset.configuration);
      const t = M.configurationLexicon(db(), config).entries.find(x => x.id === b.dataset.term);
      if (!t) throw Error("当前基线没有此词条");
      const langs = db().locales.filter(l => config.locales.includes(l.id)).map(l => [l.id, l.name]);
      open(
        modal(
          `词条 · ${t.id}`,
          `<input type="hidden" name="term" value="${esc(t.id)}"><input type="hidden" name="configuration" value="${esc(config.id)}"><p>中文源文案：${esc(t.text?.["zh-Hans"] || "")}</p><p>来源：${esc((t.sourceEnds || []).join("、") || "全端")} · R${t.revision || 1} · ${t.status === "deprecated" ? "弃用" : "使用中"}</p>${langs.map(([id, name]) => `<label>${name}<textarea name="text::${id}" rows="2">${esc(t.text?.[id] || "")}</textarea></label>`).join("")}`,
          "brand-term",
          "保存译文",
        ),
      );
    },
    "jump-issue": (b) => {
      close();
      const c = M.configuration(db(), b.dataset.configuration);
      if (b.dataset.locale) ui.locale = b.dataset.locale;
      go(
        `brands/${c.brandId}?config=${c.id}&tab=${b.dataset.parameter ? "parameters" : b.dataset.page ? "editor" : "text"}${b.dataset.page ? "&page=" + encodeURIComponent(b.dataset.page) + "&slot=" + encodeURIComponent(b.dataset.slot || "") : ""}`,
      );
    },
    "lexicon-edit": (b) => {
      const entry = db().globalLexicon.find((e) => e.id === b.dataset.id);
      if (!entry) return;
      const editable = M.ROLES[M.actor(db()).role].edit;
      open(modal(
        (editable ? "编辑词条 · " : "查看词条 · ") + entry.label,
        lexiconEditModal(db(), entry, editable),
        editable ? "global-lexicon" : "",
        editable ? "保存译文" : "关闭",
      ));
    },
    "audio-edit": async (b) => {
      const entry = db().audioCatalog.find((e) => e.id === b.dataset.id);
      if (!entry) return;
      const service = async (path) => {
        try {
          const response = await fetch(path);
          return response.ok ? await response.json() : {};
        } catch { return {}; }
      };
      const [speech, translation] = await Promise.all([service("/api/tts/voices"), service("/api/translate/status")]);
      open(
        modal(
          "编辑音频 · " + entry.name,
          audioEditModal(db(), entry, b.dataset.model, speech.voices || [], translation.connected, b.dataset.language),
          "global-audio",
          "保存音频",
        ),
      );
    },
    "brand-create": (b) => {
      const baselines = db().standards.filter(s => s.status === "published");
      const selected = baselines.find(s => s.id === b.dataset.baseline);
      if (!selected) throw Error("请选择已发布的基线");
      open(
        modal(
          "新建品牌",
          `<p class="modal-hint">品牌代表客户/商标实体。现场差异和产品端配置将在创建后分别建立，不会混成一个配置。</p><div class="form-grid">${field("name", "品牌 / 商标名称", "", "text", 'required placeholder="例如：Acme Robotics"')}${field("customer", "客户实体（可选）", "")}</div>
          <fieldset class="creation-scope"><legend>创建范围</legend>
          <p>${selected.lineId === "app" ? "掌上高仙版本线" : "机器人端 · GMIND / 高仙部署工具"}</p>
          <label>来源基线<input value="${esc(selected.name)}" readonly></label>
          <input type="hidden" name="baselineId" value="${esc(selected.id)}">
          </fieldset>
          <div class="form-grid">${field("agent", "合作方（选填）", "", "text", 'placeholder="代理商或经销商，留空按直营处理"')}<label>初始范围<input value="品牌通用" readonly></label></div>
          <fieldset class="creation-options"><legend>支持语言</legend>${db().locales.map(l => `<label class="check"><input type="checkbox" name="locales" value="${esc(l.id)}" ${l.id === "zh-Hans" ? "checked" : ""}>${esc(l.name)}</label>`).join("")}</fieldset>`,
          "brand-create",
          "创建品牌",
        ),
      );
    },
    "scene-copy": (b) =>
      open(
        modal(
          "复制现场配置",
          `<input type="hidden" name="brand" value="${b.dataset.brand}">${select(
            "source",
            "来源场景",
            db()
              .brands.find((x) => x.id === b.dataset.brand)
              .scenes.map((s) => [s.id, s.name]),
            db().brands.find((x) => x.id === b.dataset.brand).scenes[0]?.id,
          )}${field("name", "新配置名称", "", "text", "required")}<p class="modal-hint">复制所选现场配置的页面、参数和音频差异；品牌公共配置保持不变。不同产品端仍分别维护。</p>`,
          "scene-copy",
          "复制配置",
        ),
      ),
    "scene-create": (b) =>
      open(
        modal(
          "新增现场配置",
          `<input type="hidden" name="brand" value="${b.dataset.brand}"><p class="modal-hint">为当前品牌增加一套可独立维护的现场/场景配置。创建后可在工作区分别切换产品端。</p>${field("name", "现场或场景名称", "", "text", 'required placeholder="例如：柏林酒店 / 夜间清洁"')}`,
          "scene-create",
          "创建现场配置",
        ),
      ),
    "brand-settings": (b) => {
      const brand = db().brands.find((x) => x.id === b.dataset.brand);
      open(
        modal(
          "品牌设置",
          `<input type="hidden" name="brand" value="${brand.id}">${field("name", "品牌名称", brand.name, "text", brand.systemBrand ? "readonly" : "required")}<fieldset><legend>支持语言</legend>${db()
            .locales.map(
              (l) =>
                `<label class="check"><input name="locales" type="checkbox" value="${l.id}" ${brand.locales.includes(l.id) ? "checked" : ""}>${esc(l.name)}</label>`,
            )
            .join("")}</fieldset>`,
          "brand-settings",
        ),
      );
    },
    "baseline-detail": (b) => {
      const base = db().standards.find((s) => s.id === b.dataset.id);
      open(
        modal(
          base.name,
          `<p>${base.lineId === "app" ? "适用客户端：掌上高仙" : "适用客户端：Gmind、高仙部署工具"}</p><table><thead><tr><th>页面</th><th>可定制内容位</th></tr></thead><tbody>${Object.values(
            base.pages,
          )
            .filter((p) => base.ends.includes(p.end))
            .map(
              (p) =>
                `<tr><td>${B.END_NAMES[p.end]} / ${esc(p.name)}</td><td>${p.slots.length}</td></tr>`,
            )
            .join("")}</tbody></table><h3>参数规格</h3>${PARAMETER_DEFS.filter(
            (p) => p.ends.some((e) => base.ends.includes(e)),
          )
            .map(
              (p) =>
                `<p>${p.name} · ${p.type === "number" ? `${p.min}–${p.max} ${p.unit}` : "已启用语言"}</p>`,
            )
            .join("")}`,
          "",
          "关闭",
        ),
      );
    },
    "brand-upgrade": (b) => {
      const brand = db().brands.find((x) => x.id === b.dataset.brand);
      const end = b.dataset.end;
      const current = db().standards.find(s => s.id === db().configurations.find(c => c.brandId === brand.id && c.end === end && !c.sceneId)?.standardId);
      const list = db()
        .standards.filter(
          (s) =>
            s.ends.includes(end) &&
            s.id !== current?.id &&
            s.status === "published" &&
            (s.version || 0) > (current?.version || 0),
        )
        .sort((a, c) => (c.version || 0) - (a.version || 0));
      if (!list.length) {
        open(modal("升级基线", "<p>当前已使用最新可用基线。</p>", "", "关闭"));
        return;
      }
      const from = current;
      const to = list[0];
      const configs = B.brandConfigs(db(), brand.id).filter(c => c.end === end);
      const isCustomized = (pid, sid) =>
        configs.some((c) =>
          c.profileIds.some(
            (id) =>
              db().profiles.find((p) => p.id === id)?.overrides?.[
                M.keyFor(pid, sid)
              ],
          ),
        );
      const addedPages = [];
      const addedSlots = [];
      const removed = [];
      const changed = [];
      const conflicts = [];
      const blocking = [];
      for (const [pid, page] of Object.entries(to.pages || {})) {
        if (page.end !== end) continue;
        const old = from.pages?.[pid];
        if (!old) {
          addedPages.push(page.name);
          continue;
        }
        const oldSlots = new Map(old.slots.map((x) => [x.id, x]));
        for (const slot of page.slots) {
          const prev = oldSlots.get(slot.id);
          const customized = isCustomized(pid, slot.id);
          if (!prev) {
            addedSlots.push(`${page.name} / ${slot.label}`);
            continue;
          }
          const valueChanged =
            prev.asset !== slot.asset ||
            JSON.stringify(prev.text || {}) !== JSON.stringify(slot.text || {});
          if (!valueChanged) continue;
          if (customized)
            conflicts.push(`${page.name} / ${slot.label}：品牌覆盖会保留，新基线值不生效`);
          else changed.push(`${page.name} / ${slot.label}`);
        }
        for (const slot of old.slots)
          if (!page.slots.some((x) => x.id === slot.id)) {
            if (isCustomized(pid, slot.id))
              blocking.push(`${page.name} / ${slot.label}：已定制但新基线移除`);
            else removed.push(`${page.name} / ${slot.label}`);
          }
      }
      const listHtml = (items, cls) =>
        items.length
          ? `<ul class="upgrade-list ${cls}">${items.slice(0, 12).map((x) => `<li>${esc(x)}</li>`).join("")}${items.length > 12 ? `<li>… 共 ${items.length} 项</li>` : ""}</ul>`
          : '<p class="muted">无</p>';
      open(
        modal(
          "升级基线",
          `<input type="hidden" name="brand" value="${brand.id}"><input type="hidden" name="baseline" value="${to.id}"><input type="hidden" name="end" value="${esc(end)}">
          <p class="modal-hint">${esc(from.name)} → <b>${esc(to.name)}</b>。升级只改变下一版内容的来源，已发布快照和设备当前版本不变；品牌差异会保留。</p>
          <div class="upgrade-summary">${badge(`新增页面 ${addedPages.length}`, addedPages.length ? "good" : "")}${badge(`新增内容位 ${addedSlots.length}`, addedSlots.length ? "good" : "")}${badge(`基线变更 ${changed.length}`, changed.length ? "amber" : "")}${badge(`移除 ${removed.length}`, removed.length ? "amber" : "")}${badge(`冲突 ${blocking.length + conflicts.length}`, blocking.length ? "red" : conflicts.length ? "amber" : "good")}</div>
          ${blocking.length ? `<div class="upgrade-block"><b>需要先处理 ${blocking.length} 个冲突</b>${listHtml(blocking, "blocking")}<p class="form-hint">这些内容位已被本品牌定制，但新基线不再提供。请先在旧基线版本里恢复继承或调整，升级后才能继续。</p></div>` : ""}
          <details open><summary>基线新增（自动可用）</summary>${listHtml([...addedPages.map((p) => p + "（整页新增）"), ...addedSlots])}</details>
          <details><summary>基线变更（未定制的位置自动生效）</summary>${listHtml(changed)}</details>
          <details><summary>品牌覆盖与新基线冲突（保留品牌值）</summary>${listHtml(conflicts)}</details>
          <details><summary>新基线移除（未定制，直接删除）</summary>${listHtml(removed)}</details>`,
          blocking.length ? "" : "brand-upgrade",
          blocking.length ? "先处理冲突" : "确认升级",
        ),
      );
    },
    "parameter-edit": (b) => {
      const c = M.configuration(db(), b.dataset.id),
        def = PARAMETER_DEFS.find((p) => p.key === b.dataset.key),
        p = parameterValues(db(), c.id)[def.key];
      open(
        modal(
          def.name,
          `<input type="hidden" name="id" value="${c.id}"><input type="hidden" name="key" value="${def.key}">${
            def.type === "locale"
              ? select(
                  "value",
                  "默认语言",
                  c.locales.map((l) => [
                    l,
                    db().locales.find((x) => x.id === l)?.name || l,
                  ]),
                  p.value,
                )
              : field(
                  "value",
                  "配置值 · " + def.unit,
                  p.value,
                  "number",
                  `required min="${def.min}" max="${def.max}"`,
                )
          }${select(
            "policy",
            "现场已有设置",
            [
              ["preserve", "保留现场设置，仅提供默认值"],
              ["enforce", "强制应用本次配置"],
            ],
            p.policy,
          )}`,
          "parameter",
        ),
      );
    },
    "parameter-restore": (b) =>
      tx((d) =>
        B.setParameter(d, b.dataset.id, b.dataset.key, null, "preserve", true),
      ),
    "material-tab": (b) => {
      ui.materialTab = b.dataset.tab;
      render();
    },
    "replace-material": (b) => {
      const { id, page, slot: slotId } = current(),
        c = M.configuration(db(), id),
        slot = M.resolved(db(), id)[page].slots.find(
          (s) => s.id === slotId,
        ),
        a = db().assets.find((a) => a.id === b.dataset.asset);
      if (!a || a.retired || (!a.brandId && a.reviewStatus && a.reviewStatus !== "approved") || (a.brandId && a.brandId !== M.configuration(db(), c.id).brandId) || !compatibleAsset(slot, a, c, db().standards.find(base => base.id === c.standardId))) throw Error("素材与当前位置不兼容");
      remember();
      tx((d) => M.updateSlot(d, id, page, slotId, { asset: a.id }));
      toast("已替换当前位置");
    },
    "discard-text": () => {
      const c = current();
      delete ui.draftText?.[[c.id, c.page, c.slot, c.locale].join("|")];
      render();
    },
    "edit-undo": () => history("undo", "redo"),
    "edit-redo": () => history("redo", "undo"),
    "canvas-edit": () => {
      ui.canvasMode = "edit";
      ui.runSelectedMode = "";
      render();
    },
    "canvas-run": () => {
      ui.canvasMode = "run";
      ui.runSelectedMode = "";
      render();
    },
    "zoom-fit": () => {
      ui.zoom = 1;
      render();
    },
    "zoom-in": () => {
      ui.zoom = Math.min(2, (ui.zoom || 1) + 0.2);
      render();
    },
    "zoom-out": () => {
      ui.zoom = Math.max(0.4, (ui.zoom || 1) - 0.2);
      render();
    },
    "audio-translate": async (b) => {
      const form = b.closest("form"),
        target = b.dataset.locale;
      const source = form.querySelector('[name="text::zh-Hans"]').value.trim();
      if (!source) throw Error("请先填写中文源文案");
      b.disabled = true;
      try {
        const response = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: source,
            targets: target
              ? [{ en: "en", ja: "ja", de: "de", fr: "fr", es: "es", ko: "ko" }[target]].filter(Boolean)
              : ["en", "ja", "de", "fr", "es", "ko"],
          }),
        });
        const data = await response.json();
        if (!response.ok) throw Error(data.error || "翻译失败");
        const languageByTarget = { en: "en", ja: "ja", de: "de", fr: "fr", es: "es", ko: "ko" };
        for (const [code, text] of Object.entries(data.translations || {})) {
          const lang = languageByTarget[code] || code;
          const field = form.querySelector(`[name="text::${lang}"]`);
          if (field) field.value = text;
        }
        toast(target ? `${target} 翻译候选已填入` : "所有语种翻译候选已填入");
      } finally {
        b.disabled = false;
      }
    },
    "azure-generate": async (b) => {
      const form = b.closest("form"),
        fd = new FormData(form),
        lang = fd.get("locale");
      b.disabled = true;
      b.textContent = "生成中…";
      try {
        await generateAudio(form, fd, lang);
        toast("OGG 音频已生成，请试听后保存");
      } finally {
        b.disabled = false;
        b.textContent = "生成当前语种";
      }
    },
    "azure-generate-language": async (b) => {
      const form = b.closest("form"),
        lang = b.dataset.locale;
      b.disabled = true;
      try {
        const asset = await generateAudio(form, new FormData(form), lang);
        form.querySelector(`[data-language-preview="${lang}"]`).innerHTML =
          audioFileControls(asset);
        toast(`${lang} OGG 已生成，可试听`);
      } finally {
        b.disabled = false;
      }
    },
    "azure-batch": async (b) => {
      const form = b.closest("form"),
        fd = new FormData(form);
      const langs = ["zh-Hans", "en", "ja", "de", "fr", "es", "ko"].filter(
        (lang) => String(fd.get(`text::${lang}`) || "").trim(),
      );
      if (!langs.length) throw Error("没有可生成的文案");
      b.disabled = true;
      const failed = [];
      try {
        for (const [index, lang] of langs.entries()) {
          b.textContent = `生成中 ${index + 1}/${langs.length}`;
          try {
            await generateAudio(form, new FormData(form), lang);
          } catch (e) {
            failed.push(`${lang}: ${e.message}`);
          }
        }
        toast(
          failed.length
            ? `已生成 ${langs.length - failed.length} 条；${failed.join("；")}`
            : `已生成 ${langs.length} 条，请逐条试听后保存`,
        );
      } finally {
        b.disabled = false;
          b.textContent = "一键生成已填写语种";
      }
    },
    "audio-bulk-open": async () => {
      const ids = [
        ...document.querySelectorAll("[data-audio-select]:checked"),
      ].map((x) => x.value);
      if (!ids.length) throw Error("请先勾选要生成的语音");
      const c = M.configuration(db(), current().id),
        lang = ui.locale;
      const audio = M.audioSnapshotFor(db(), c.id).filter((a) =>
        ids.includes(a.id),
      );
      const missing = audio.filter((a) => !String(a.text?.[lang] || "").trim());
      if (missing.length)
        throw Error(
          `${missing.map((a) => a.id).join("、")} 缺少 ${lang} 文案，请先填写`,
        );
      const codes = {
        "zh-Hans": "zh-CN",
        en: "en-US",
        ja: "ja-JP",
        de: "de-DE",
        fr: "fr-FR",
        es: "es-ES",
        ko: "ko-KR",
      };
      const response = await fetch("/api/tts/voices");
      if (!response.ok)
        throw Error((await response.json()).error || "TTS 服务未连接");
      const voices = (await response.json()).voices
        .filter((v) => v.locale === codes[lang])
        .map((v) => [v.id, v.name]);
      if (!voices.length) throw Error(`${lang} 暂无可用音色`);
      open(
        modal(
          "批量生成音频",
          `<input type="hidden" name="id" value="${c.id}"><input type="hidden" name="locale" value="${lang}"><input type="hidden" name="ids" value="${esc(ids.join(","))}"><p>${ids.length} 条语音 · ${esc(lang)} · 生成 OGG Opus。生成后逐条试听确认。</p><ul>${audio.map((a) => `<li>${esc(a.id)} · ${esc(a.text?.[lang] || "")}</li>`).join("")}</ul><div class="form-grid">${select("voice", "音色", voices, voices[0][0])}${field("rate", "语速", 1, "number", 'min="0.5" max="2" step="0.1"')}${field("volume", "生成音量 %", 100, "number", 'min="0" max="100" step="1"')}${select(
            "bitrate",
            "OGG Opus 码率",
            [
              [24, "24 kbps"],
              [32, "32 kbps"],
              [48, "48 kbps"],
              [64, "64 kbps"],
              [96, "96 kbps"],
            ],
            48,
          )}</div>`,
          "audio-bulk",
          "开始生成",
        ),
      );
    },
    "apply-custom-voice": b => {
      const form = b.closest("form");
      const fields = form.elements;
      const lang = fields.locale.value;
      const model = M.targetForConfiguration(db(), fields.namedItem("id").value).model;
      const item = db().audioCatalog.find(x => x.custom && x.id === fields.customVoice.value);
      const asset = item?.audioFiles?.[model]?.[lang];
      if (!asset || !item.confirmationsByModel?.[model]?.[lang]) throw Error("请选择已确认的自定义语音");
      if (!Array.from(fields.file.options).some(o => o.value === asset)) throw Error("音频文件不存在");
      fields.namedItem("text::"+lang).value = item.textByModel?.[model]?.[lang] ?? item.text[lang];
      fields.namedItem("generated::"+lang)?.remove();
      fields.namedItem("confirmed::"+lang).checked = false;
      fields.file.value = asset;
      fields.file.dispatchEvent(new Event("change",{bubbles:true}));
      form.querySelector("[data-language-preview="+lang+"]").innerHTML = audioFileControls(db().assets.find(x=>x.id===asset));
    },
    "brand-audio": async (b) => {
      const c = M.configuration(db(), b.dataset.id),
        a = M.audioSnapshotFor(db(), c.id).find(
          (a) => a.id === b.dataset.audio,
        ),
        l = b.dataset.locale;
      const model = a.models[0];
      const customOptions = db().audioCatalog.filter(x => x.custom && x.models.includes(model) && x.confirmationsByModel?.[model]?.[l] && x.audioFiles?.[model]?.[l])
        .map(x => [x.id, x.batch+" · "+x.name]);
      const customPicker = customOptions.length ? select("customVoice", "自定义语音 · "+esc(model), customOptions, "") + button("apply-custom-voice","带入当前语种文案和音频") : "";
      let allVoices = [];
      let translateReady = false;
      try {
        const r = await fetch("/api/tts/voices");
        if (r.ok) allVoices = (await r.json()).voices;
      } catch {}
      try {
        const r = await fetch("/api/translate/status");
        if (r.ok) translateReady = (await r.json()).connected;
      } catch {}
      const localeCodes = {
        "zh-Hans": "zh-CN",
        en: "en-US",
        ja: "ja-JP",
        de: "de-DE",
        fr: "fr-FR",
        es: "es-ES",
        ko: "ko-KR",
      };
      const voiceOptions = allVoices
        .filter((v) => v.locale === localeCodes[l])
        .map((v) => [v.id, v.name]);
      const voicesByLanguage = [
        ["zh-Hans", "中文"],
        ["en", "英语"],
        ["ja", "日语"],
        ["de", "德语"],
        ["fr", "法语"],
        ["es", "西班牙语"],
        ["ko", "韩语"],
      ]
        .map(([lang, name]) =>
          select(
            `voice::${lang}`,
            `${name}音色`,
            allVoices
              .filter((v) => v.locale === localeCodes[lang])
              .map((v) => [v.id, v.name]).length
              ? allVoices
                  .filter((v) => v.locale === localeCodes[lang])
                  .map((v) => [v.id, v.name])
              : [["", "无可用音色"]],
            allVoices.find((v) => v.locale === localeCodes[lang])?.id || " ",
          ),
        )
        .join("");
      open(
        modal(
          "音频与播报文案",
      `<div class="audio-editor-modal"><input type="hidden" name="id" value="${c.id}"><input type="hidden" name="audio" value="${a.id}"><input type="hidden" name="locale" value="${l}"><p class="audio-modal-meta">${esc(a.id)} · 当前音频：${esc(l)} <span>输出格式：OGG Opus</span></p>${customPicker}<div class="audio-global-actions">${button("audio-translate", "一键翻译全部语种", translateReady ? "" : "disabled")}${button("azure-batch", "一键生成已填写语种", allVoices.length ? "" : "disabled")}</div><div class="form-grid audio-global-settings">${field("rate", "语速", 1, "number", 'min="0.5" max="2" step="0.1"')}${field("volume", "生成音量 %", 100, "number", 'min="0" max="100" step="1"')}${select(
            "bitrate",
            "OGG Opus 码率",
            [
              [24, "24 kbps"],
              [32, "32 kbps"],
              [48, "48 kbps"],
              [64, "64 kbps"],
              [96, "96 kbps"],
            ],
            48,
          )}</div><div class="audio-translations">${[
            ["zh-Hans", "中文"],
            ["en", "英语"],
            ["ja", "日语"],
            ["de", "德语"],
            ["fr", "法语"],
            ["es", "西班牙语"],
            ["ko", "韩语"],
          ]
            .map(
              ([lang, name]) =>
                `<section class="audio-language-card"><header><b>${name}${lang === l ? " · 当前语种" : ""}</b><div class="language-actions">${button("audio-translate", "翻译此语种", `data-locale="${lang}" ${lang === "zh-Hans" || !translateReady ? "disabled" : ""}`)}${button("azure-generate-language", "单独生成", `data-locale="${lang}" ${!allVoices.some((v) => v.locale === localeCodes[lang]) ? "disabled" : ""}`)}</div></header><textarea aria-label="${name}文案" name="text::${lang}" rows="2">${esc(a.text?.[lang] || "")}</textarea>${select(`voice::${lang}`, "音色", allVoices.filter((v) => v.locale === localeCodes[lang]).map((v) => [v.id, v.name]).length ? allVoices.filter((v) => v.locale === localeCodes[lang]).map((v) => [v.id, v.name]) : [["", "无可用音色"]], db().voiceDefaults?.[model]?.[lang] || allVoices.find((v) => v.locale === localeCodes[lang])?.id || "")}<div class="language-preview" data-language-preview="${lang}">${a.audioFiles?.[lang] ? assetVisual(db().assets.find((x) => x.id === a.audioFiles[lang])) : "尚未生成音频"}</div><label class="check"><input name="confirmed::${lang}" type="checkbox" ${a.confirmations?.[lang] ? "checked" : ""}>已试听并确认</label></section>`,
            )
            .join(
              "",
          )}</div><small>${translateReady ? "翻译结果为候选，请校对" : "翻译服务暂不可用；可手动填写各语种文案"}</small>${select(
            "file",
            "交付音频文件",
            [
              ["", "未关联文件"],
              ...db()
                .assets.filter((a) => a.kind === "audio")
                .map((a) => [a.id, a.name]),
            ],
            a.audioFiles?.[l] || "",
            "data-audio-preview",
          )}<div id="selected-audio-preview">${a.audioFiles?.[l] ? assetVisual(db().assets.find((x) => x.id === a.audioFiles[l])) : ""}</div><div id="generated-audio-list" class="generated-audio-list"></div></div>`,
          "brand-audio",
          "保存",
        ),
      );
    },
  };
  const forms = {
    "test-devices": async fd => tx(d => registerTestSerials(d, fd.get("site"),
      String(fd.get("serials") || "").split(/[,，\s]+/).filter(Boolean))),
    "trial-receipt": async fd => tx(d => recordTrialReceipt(d, fd.get("id"), fd.get("sn"),
      fd.get("result"), fd.has("confirmed"))),
    "brand-term": async (fd) => tx(d => {
      M.allow(d, "edit");
      const config = M.configuration(d, fd.get("configuration"));
      const key = fd.get("term");
      const term = M.configurationLexicon(d, config).entries.find(entry => entry.id === key);
      if (!term) throw Error("当前基线没有此词条");
      const profile = d.profiles.find(p => p.id === config.customerProfileId);
      const overrides = { ...profile.lexiconOverrides?.[key] };
      for (const locale of config.locales) {
        const value = fd.get("text::" + locale);
        if (typeof value === "string" && value.trim() !== (term.text?.[locale] || ""))
          overrides[locale] = value.trim();
      }
      (profile.lexiconOverrides ||= {})[key] = overrides;
      for (const item of d.configurations.filter(c => c.profileIds.includes(profile.id))) M.invalidate(d, item.id);
      M.audit(d, "修改范围专属词条", config.id, key);
    }),
    "scene-copy": async (fd) => {
      const brandId = fd.get("brand");
      const scene = tx((d) =>
        B.copyScene(d, brandId, fd.get("source"), fd.get("name")),
      );
      const c = B.brandConfigs(db(), brandId).find(
        (x) => x.sceneId === scene.id,
      );
      go(brandDestination(c));
    },
    "brand-create": async (fd) => {
      const b = tx((d) =>
        B.createBrand(d, {
          name: fd.get("name"),
          customer: fd.get("customer"),
          agent: fd.get("agent"),
          baselineId: fd.get("baselineId"),
          locales: fd.getAll("locales"),
        }),
      );
      const config = B.brandConfigs(db(), b.id).find(c => c.standardId === b.baselineId && !c.sceneId);
      go(brandDestination(config));
    },
    "scene-create": async (fd) => {
      const preferredEnd = M.configuration(db(), current().id).end;
      const scene = tx((d) =>
        B.createScene(d, fd.get("brand"), fd.get("name")),
      );
      const c = B.brandConfigs(db(), fd.get("brand")).find(
        (c) => c.sceneId === scene.id && c.end === preferredEnd,
      );
      go(brandDestination(c));
    },
    "brand-settings": async (fd) =>
      tx((d) => {
        M.allow(d, "edit");
        const b = d.brands.find((b) => b.id === fd.get("brand")),
          locales = fd.getAll("locales");
        if (!locales.length) throw Error("至少保留一种语言");
        if (!fd.get("name").trim()) throw Error("品牌名称不能为空");
        if (!b.systemBrand) b.name = fd.get("name").trim();
        b.locales = locales;
        for (const c of B.brandConfigs(d, b.id)) {
          c.locales = [...locales];
          c.name = b.name + " / " + (c.sceneId ? c.scene : "品牌通用");
          M.invalidate(d, c.id);
        }
        M.audit(d, "修改品牌设置", b.id);
      }),
    "brand-upgrade": async (fd) =>
      tx((d) => B.upgradeBrand(d, fd.get("brand"), fd.get("baseline"), fd.get("end"))),
    parameter: async (fd) =>
      tx((d) =>
        B.setParameter(
          d,
          fd.get("id"),
          fd.get("key"),
          fd.get("value"),
          fd.get("policy"),
        ),
      ),
    "slot-upload": async (fd, f) => {
      M.allow(db(), "edit");
      const c = M.configuration(db(), f.dataset.configuration),
        slot = M.resolved(db(), c.id)[f.dataset.page].slots.find(
          (s) => s.id === f.dataset.slot,
        );
      const a = await media.importAsset(fd.get("file"), {
        source: fd.get("source"),
        rights: fd.get("rights"),
        expiry: fd.get("expiry"),
        owner: M.actor(db()).name,
      });
      a.brandId = c.brandId;
      if (fd.has("sharePublic")) {
        a.shareRequested = true;
        a.reviewStatus = "pending";
        a.reviewHistory = [{ status: "pending", actor: M.actor(db()).name, at: M.now(), revision: a.revision }];
      }
      if (slot.kind === "icon" || slot.kind === "mode") a.kind = "icon";
      if (!compatibleAsset(slot, a, c, db().standards.find(base => base.id === c.standardId))) throw Error("上传文件的格式或尺寸不匹配");
      remember();
      tx((d) => {
        d.assets.unshift(a);
        M.updateSlot(d, c.id, f.dataset.page, slot.id, { asset: a.id });
      });
      ui.materialTab = "library";
    },
    candidate: async (fd, f) => {
      const brand = M.configuration(db(), f.dataset.configuration).brandId;
      if (
        Object.keys(ui.draftText || {}).some(
          (k) => M.configuration(db(), k.split("|")[0]).brandId === brand,
        )
      )
        throw Error("该品牌有未保存文案，请先保存");
      ui.openAfterSubmit = () =>
        validationForm(
          f.dataset.configuration,
          f.dataset.target,
          fd.getAll("changes"),
        );
    },
    "brand-validate": async (fd) => {
      tx((d) =>
        createTrial(d, fd.get("id"), {
          assignee: fd.get("assignee"),
          siteId: fd.get("target"),
          serials: fd.getAll("testSn"),
          mode: fd.get("mode"),
          start: fd.get("start"),
          end: fd.get("end"),
          contact: fd.get("contact"),
          requiresConfirmation: fd.has("confirmOnSite"),
          selectedChanges: JSON.parse(fd.get("selection")),
        }),
      );
      const c = M.configuration(db(), fd.get("id"));
      go(brandDestination(c, "changes"));
    },
    "audio-bulk": async (fd) => {
      const ids = String(fd.get("ids") || "")
          .split(",")
          .filter(Boolean),
        c = M.configuration(db(), fd.get("id")),
        lang = fd.get("locale"),
        entries = M.audioSnapshotFor(db(), c.id).filter((a) =>
          ids.includes(a.id),
        );
      const created = [],
        failed = [];
      for (const a of entries) {
        try {
          const response = await fetch("/api/tts/generate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text: a.text?.[lang],
              locale: lang,
              voice: fd.get("voice"),
              rate: Number(fd.get("rate")),
              volume: Number(fd.get("volume")),
              bitrate: Number(fd.get("bitrate")),
            }),
          });
          if (!response.ok)
            throw Error((await response.json()).error || "生成失败");
          const file = new File(
            [await response.blob()],
            `${a.id}.${lang}.${fd.get("bitrate")}k.ogg`,
            { type: "audio/ogg" },
          );
          const asset = await media.importAsset(file, {
            source: "Azure Speech",
            owner: M.actor(db()).name,
            rights: "自有内容",
          });
          created.push({ a, asset });
        } catch (e) {
          failed.push(`${a.id}: ${e.message}`);
        }
      }
      if (created.length)
        tx((d) => {
          M.allow(d, "edit");
          const profile = d.profiles.find((p) => p.id === c.customerProfileId);
          profile.audioOverrides ||= {};
          for (const { a, asset } of created) {
            d.assets.unshift(asset);
            profile.audioOverrides[a.id] ||= {};
            profile.audioOverrides[a.id][lang] = {
              text: a.text[lang],
              assetId: asset.id,
              confirmed: false,
            };
            M.audit(d, "批量生成 OGG", asset.id);
          }
          profile.revision++;
          for (const x of d.configurations.filter((x) =>
            x.profileIds.includes(profile.id),
          ))
            M.invalidate(d, x.id);
        });
      toast(
        failed.length
          ? `已生成 ${created.length} 条，失败：${failed.join("；")}`
          : `已生成 ${created.length} 条，请逐条试听确认`,
      );
    },
    "brand-audio": async (fd) =>
      tx((d) => {
        M.allow(d, "edit");
        const c = M.configuration(d, fd.get("id")),
          p = d.profiles.find((p) => p.id === c.customerProfileId),
          file = fd.get("file"),
          current = M.audioSnapshotFor(d, c.id).find(
            (a) => a.id === fd.get("audio"),
          );
        if (!String(fd.get(`text::${fd.get("locale")}`) || "").trim())
          throw Error("请填写当前语种文案");
        if (file && !d.assets.some((a) => a.id === file && a.kind === "audio"))
          throw Error("音频文件不存在");
        p.audioOverrides ||= {};
        p.audioOverrides[fd.get("audio")] ||= {};
        for (const [key, value] of fd.entries()) {
          if (!key.startsWith("text::")) continue;
          const lang = key.slice(6),
            text = String(value).trim();
          if (!text && !current.text?.[lang]) continue;
          const previous = p.audioOverrides[fd.get("audio")][lang];
          const oldText = current.text?.[lang] || "";
          const oldFile = current.audioFiles?.[lang] || null;
          const generated = fd.get(`generated::${lang}`);
          if (
            generated &&
            !d.assets.some((a) => a.id === generated && a.kind === "audio")
          )
            throw Error(`${lang} 生成文件不存在`);
          p.audioOverrides[fd.get("audio")][lang] = {
            text,
            assetId:
              generated ||
              (lang === fd.get("locale")
                ? file || null
                : (previous?.assetId ?? oldFile)),
            confirmed: fd.has(`confirmed::${lang}`),
          };
        }
        p.revision++;
        for (const c of d.configurations.filter((c) =>
          c.profileIds.includes(p.id),
        ))
          M.invalidate(d, c.id);
        M.audit(d, "修改场景音频", c.id, fd.get("audio"));
      }),
  };
  return { actions, forms, remember };
}
