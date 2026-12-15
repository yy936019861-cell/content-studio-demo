import { allow, audit, actor, now } from "../domain/model.mjs";
import { updateGlobalAudioEntry } from "../domain/localization.mjs";
import { modal, field, select, esc } from "../views/ui.mjs";
import { excel, readLexiconWorkbook } from "../services/lexicon-workbook.mjs";
import { importAsset, cachedUrl } from "../services/media.mjs";

const codes = {
  "zh-Hans": "zh-CN",
  en: "en-US",
  ja: "ja-JP",
  ko: "ko-KR",
  fr: "fr-FR",
  es: "es-ES",
  de: "de-DE",
};
const textOf = (entry, m, l) =>
  entry.textByModel?.[m]?.[l] ?? entry.text[l] ?? "";
const getEntry = (db, id) => db.audioCatalog.find((a) => a.id === id);
const selected = () =>
  Array.from(document.querySelectorAll("[data-voice-row]:checked"), (n) => ({
    ...n.dataset,
  }));
const isCustom = () =>
  document.querySelector(".voice-library")?.dataset.section === "custom";
const columns = ["Sound ID", "文件名", "机型"];
async function request(path, data) {
  const r = await fetch(
    "/api/" + path,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
  if (!r.ok)
    throw Error((await r.json().catch(() => ({}))).error || "服务未连接");
  return r;
}
async function voices() {
  const list = (await (await request("tts/voices")).json()).voices;
  if (!list?.length) throw Error("语音服务未连接，请先配置可用音色");
  return list;
}
export function voiceController({ db, tx, open, ui, toast }) {
  document.addEventListener("change", ({ target }) => {
    if (!target.matches("[data-voice-all],[data-voice-row]")) return;
    const rows = document.querySelectorAll("[data-voice-row]");
    if (target.matches("[data-voice-all]"))
      rows.forEach((r) => (r.checked = target.checked));
    const n = selected().length,
      all = document.querySelector("[data-voice-all]"),
      bar = document.querySelector(".voice-batch");
    all.checked = n > 0 && n === rows.length;
    all.indeterminate = n > 0 && !all.checked;
    bar.hidden = !n;
    bar.querySelector("b").textContent = "已选 " + n + " 条";
  });
  const models = () => [...new Set(db().audioCatalog.flatMap((a) => a.models))];
  const checks = (active = []) =>
    `<fieldset><legend>适用机型</legend>${models()
      .map(
        (m) =>
          `<label class="check"><input name="models" type="checkbox" value="${esc(m)}" ${active.includes(m) ? "checked" : ""}>${esc(m)}</label>`,
      )
      .join("")}</fieldset>`;
  const chosen = (f) => {
    const ms = f.getAll("models");
    if (!ms.length) throw Error("请至少选择一个机型");
    return ms;
  };
  const save = (fn) =>
    tx((d) => {
      allow(d, "edit");
      fn(d);
    });
  const metadata = () => ({
    owner: actor(db()).name,
    rights: "自有内容",
    reviewStatus: "draft",
  });
  let pending = [],
    changes = [];
  function batch(generate) {
    allow(db(), "edit");
    pending = selected();
    const lang = pending[0].language;
    if (!generate && !["en", "ja", "ko", "de", "fr", "es"].includes(lang))
      throw Error("请选择翻译服务支持的目标外语");
    open(
      modal(
        generate ? "批量生成音频" : "批量补译",
        `<p>${pending.length} 条 · ${esc(lang)} · ${generate ? "按机型默认音色生成 OGG，替换当前语种绑定并重新确认。" : "只补充缺失译文，保留已有文案。"}</p><input type="hidden" name="mode" value="${generate ? "tts" : "translate"}"><ul>${pending.map((x) => `<li>${esc(x.id)} · ${esc(x.model)}</li>`).join("")}</ul>`,
        "voice-run",
        "确认执行",
      ),
    );
  }
  const actions = {
    "voice-new": () =>
      open(
        modal(
          isCustom() ? "新建自定义语音" : "新建语音",
          `<div class="form-grid">${field("id", "Sound ID", "", "text", "required maxlength=64")}${field("name", "文件名（不含扩展名）", "", "text", "required maxlength=100")}${field("scene", "业务分类", "提示语音")}${field("priority", "优先级", 1, "number", "required min=1")}${isCustom() ? field("batch", "自定义批次", "", "text", "required") : ""}</div><label>中文文案<textarea name="text" required rows="3"></textarea></label>${checks([ui.assetModel])}`,
          "voice-create",
          "创建",
        ),
      ),
    "voice-models": () => {
      pending = selected();
      open(
        modal(
          "关联机型",
          "<p>为所选条目增加适用机型，保留原关联。新机型使用基础文案，音频需单独制作。</p>" +
            checks(),
          "voice-link",
        ),
      );
    },
    "effect-new": (b) => {
      const a = db().assets.find((a) => a.id === b.dataset.id);
      open(
        modal(
          a ? "调整音效机型" : "上传音效",
          (a
            ? `<input type="hidden" name="id" value="${esc(a.id)}">${esc(a.name)}`
            : '<input type="file" name="file" required accept=".wav,.ogg">') +
            checks(a?.models),
          "effect-save",
        ),
      );
    },
    "voice-map": async (b) => {
      const m = b.dataset.model,
        list = await voices();
      open(
        modal(
          "默认音色 · " + m,
          `<input type="hidden" name="model" value="${esc(m)}"><div class="form-grid">${db()
            .locales.map((l) =>
              select(
                l.id,
                esc(l.name),
                [
                  ["", "服务默认"],
                  ...list
                    .filter((v) => v.locale === codes[l.id])
                    .map((v) => [v.id, v.name]),
                ],
                db().voiceDefaults?.[m]?.[l.id],
              ),
            )
            .join("")}</div>`,
          "voice-defaults",
        ),
      );
    },
    "voice-export": async () => {
      const x = await excel(),
        book = x.utils.book_new(),
        langs = db().locales.map((l) => l.id);
      const rows = db()
        .audioCatalog.filter((a) => !!a.custom === isCustom())
        .flatMap((a) =>
          a.models.map((m) => [
            a.id,
            a.name,
            m,
            ...langs.map((l) => textOf(a, m, l)),
          ]),
        );
      x.utils.book_append_sheet(
        book,
        x.utils.aoa_to_sheet([[...columns, ...langs], ...rows]),
        "语音文案",
      );
      x.writeFile(book, isCustom() ? "自定义语音.xlsx" : "语音库.xlsx");
    },
    "voice-import": () =>
      open(
        modal(
          "导入语音文案",
          '<p>使用本库导出的 Excel，保留 Sound ID、文件名、机型和列顺序。空白跳过，变更后需重新确认音频。</p><input type="file" name="file" required accept=".xlsx,.xls">',
          "voice-preview",
          "校验并预览",
        ),
      ),
    "voice-translate": () => batch(false),
    "voice-generate": () => batch(true),
    "voice-download": async () => {
      const rows = selected(),
        { CFB } = await excel(),
        zip = CFB.utils.cfb_new();
      for (const { id, language, model } of rows) {
        const asset = db().assets.find(
          (a) => a.id === getEntry(db(), id).audioFiles?.[model]?.[language],
        );
        const url = asset && (cachedUrl(asset.fileId) || asset.src);
        if (!url) throw Error(id + " · " + model + " 尚未绑定音频，请调整选择");
        const response = await fetch(url);
        if (!response.ok) throw Error(id + " 文件读取失败");
        CFB.utils.cfb_add(
          zip,
          [model, language, id, asset.name]
            .map((v) => v.replace(/[\\/:*?"<>|]/g, "_"))
            .join("_"),
          new Uint8Array(await response.arrayBuffer()),
        );
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([CFB.write(zip, { type: "array", fileType: "zip" })], {
          type: "application/zip",
        }),
      );
      link.download = "语音包.zip";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    },
  };
  const forms = {
    "voice-create": (f) => {
      const val = (k) => String(f.get(k) || "").trim(),
        id = val("id"),
        name = val("name"),
        custom = f.has("batch"),
        ms = chosen(f);
      if (
        !/^[a-zA-Z0-9_-]+$/.test(id) ||
        !name ||
        /[\\/:*?"<>|]/.test(name) ||
        !val("text") ||
        (custom && !val("batch"))
      )
        throw Error(
          "请检查 ID、文件名、批次和文案。ID 支持字母、数字、下划线和短横线",
        );
      save((d) => {
        if (getEntry(d, id) || d.audioCatalog.some((a) => a.name === name))
          throw Error("Sound ID 或文件名已存在");
        d.audioCatalog.push({
          id,
          name,
          custom,
          batch: val("batch"),
          models: ms,
          scene: val("scene"),
          priority: Number(val("priority")),
          text: { "zh-Hans": val("text") },
          sourceEnds: [custom ? "custom" : "gmind"],
          audioFiles: {},
          textVersion: 1,
          audioVersion: 1,
          revision: 1,
          owner: actor(d).name,
          status: "in_use",
          updated: now(),
        });
        audit(d, "创建语音", id, name);
      });
      ui.assetModel = ms[0];
      ui.assetLocale = "zh-Hans";
      location.hash =
        "internationalization/" +
        (custom ? "custom" : "audio") +
        "?q=" +
        encodeURIComponent(id);
    },
    "voice-link": (f) =>
      save((d) => {
        const ms = chosen(f);
        for (const id of new Set(pending.map((x) => x.id))) {
          const a = getEntry(d, id);
          a.models = [...new Set([...a.models, ...ms])];
          a.revision++;
          a.updated = now();
          audit(d, "关联语音机型", id, ms.join("/"));
        }
      }),
    "effect-save": async (f) => {
      allow(db(), "edit");
      const ms = chosen(f),
        id = f.get("id"),
        file = f.get("file");
      if (
        !id &&
        (!/\.(wav|ogg)$/i.test(file.name) || !file.type.startsWith("audio/"))
      )
        throw Error("请选择 WAV 或 OGG 音频");
      const a = id
        ? null
        : await importAsset(file, {
            ...metadata(),
            source: "音效上传",
            isEffect: true,
          });
      save((d) => {
        if (a) d.assets.unshift(a);
        const item = d.assets.find((x) => x.id === (id || a.id));
        item.models = ms;
        audit(d, "保存音效", item.id, ms.join("/"));
      });
    },
    "voice-defaults": (f) =>
      save((d) => {
        const m = f.get("model");
        f.delete("model");
        (d.voiceDefaults ||= {})[m] = Object.fromEntries(
          [...f].filter(([, v]) => v),
        );
        audit(d, "设置机型音色", m);
      }),
    "voice-preview": async (f) => {
      const [header, ...rows] = await readLexiconWorkbook(f.get("file")),
        langs = db().locales.map((l) => l.id),
        seen = new Set();
      if (JSON.stringify(header) !== JSON.stringify([...columns, ...langs]))
        throw Error("表头不匹配，请使用本库导出文件");
      changes = [];
      rows.forEach(([id, name, m, ...values], i) => {
        if (![id, name, m, ...values].some(Boolean)) return;
        const a = getEntry(db(), id),
          key = JSON.stringify([id, m]);
        if (
          !a ||
          !!a.custom !== isCustom() ||
          a.name !== name ||
          !a.models.includes(m) ||
          seen.has(key)
        )
          throw Error("第 " + (i + 2) + " 行重复或与当前库不匹配");
        seen.add(key);
        values.forEach((v, j) => {
          const l = langs[j],
            before = textOf(a, m, l);
          if (v.trim() && v.trim() !== before)
            changes.push({ id, m, l, before, text: v.trim() });
        });
      });
      if (!changes.length) throw Error("没有变更");
      ui.openAfterSubmit = () =>
        open(
          modal(
            "确认更新 " + changes.length + " 处文案",
            changes
              .map(
                (c) =>
                  `<p>${esc(c.id)} · ${esc(c.m)} · ${esc(c.l)}<br>${esc(c.before || "—")} → ${esc(c.text)}</p>`,
              )
              .join(""),
            "voice-apply",
            "确认导入",
          ),
        );
    },
    "voice-apply": () =>
      save((d) => {
        for (const c of changes)
          updateGlobalAudioEntry(d, c.id, c.m, { [c.l]: { text: c.text } });
      }),
    "voice-run": async (f, form) => {
      allow(db(), "edit");
      const generate = f.get("mode") === "tts",
        list = generate ? await voices() : [];
      const job = {
        time: now(),
        name: generate ? "批量生成" : "批量补译",
        owner: actor(db()).name,
        total: pending.length,
        scope: pending
          .map((x) => x.id + " · " + x.model + " · " + x.language)
          .join("，"),
        skipped: 0,
        done: 0,
        errors: [],
      };
      const results = [];
      for (const { id, model: m, language: l } of pending) {
        form.querySelector("[type=submit]").textContent =
          "处理中 " +
          (job.done + job.skipped + job.errors.length + 1) +
          "/" +
          job.total;
        try {
          const a = getEntry(db(), id),
            text = textOf(a, m, l);
          if (generate) {
            const options = list.filter((v) => v.locale === codes[l]),
              voice = db().voiceDefaults?.[m]?.[l] || options[0]?.id;
            if (!text || !options.some((v) => v.id === voice))
              throw Error("缺少文案或可用音色");
            const r = await request("tts/generate", {
              text,
              voice,
              locale: l,
              rate: 1,
              volume: 100,
              bitrate: 48,
            });
            const asset = await importAsset(
              new File([await r.blob()], id + "." + m + "." + l + ".ogg", {
                type: "audio/ogg",
              }),
              { ...metadata(), source: "Azure Speech" },
            );
            results.push({
              id,
              m,
              l,
              asset,
              value: { voice, audioAssetId: asset.id },
            });
          } else if (!text) {
            const source = textOf(a, m, "zh-Hans");
            if (!source) throw Error("缺中文原文");
            const data = await (
              await request("translate", { text: source, targets: [l] })
            ).json();
            if (!data.translations?.[l]) throw Error("无译文");
            results.push({ id, m, l, value: { text: data.translations[l] } });
          } else {
            job.skipped++;
            continue;
          }
          job.done++;
        } catch (e) {
          job.errors.push(id + " · " + m + " · " + l + " " + e.message);
        }
      }
      save((d) => {
        for (const r of results) {
          if (r.asset) d.assets.unshift(r.asset);
          updateGlobalAudioEntry(d, r.id, r.m, { [r.l]: r.value });
        }
        (d.voiceJobs ||= []).unshift(job);
        audit(d, job.name, job.time, job.done + "/" + job.total);
      });
      ui.openAfterSubmit = () => {
        location.hash = "internationalization/tasks";
        toast("完成 " + job.done + " / " + job.total);
      };
    },
  };
  return { actions, forms };
}
