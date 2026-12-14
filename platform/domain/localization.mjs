import {
  configurationLexicon,
  allow,
  audit,
  audioSnapshotFor,
  clone,
  configuration,
  invalidate,
  now,
  projectAudioEntry,
  resolved,
  targetForConfiguration,
  uid,
} from "./model.mjs";

const compatibleLexicon = (db, s) =>
  (db.globalLexicon || []).filter(
    (entry) =>
      (entry.status || "in_use") !== "deprecated" &&
      (!entry.sourceEnds?.length || entry.sourceEnds.includes(s.end)),
  );

const compatibleAudio = (db, s) =>
  s.end === "mobile"
    ? []
    : (db.audioCatalog || [])
        .filter(
          (entry) =>
            !entry.sourceEnds?.length || entry.sourceEnds.includes(s.end),
        )
        .map((entry) => clone(entry));

const localeExists = (db, locale) => db.locales?.some((x) => x.id === locale);

export function saveGlossaryTerm(db, input) {
  allow(db, "edit");
  const source = String(input.source || "").trim();
  const preferred = String(input.preferred || "").trim();
  if (!source || !preferred || !localeExists(db, input.locale) || input.locale === "zh-Hans")
    throw Error("请填写中文术语、目标语种和推荐译法");
  const terms = db.glossary ||= [];
  if (input.brandId && !db.brands.some(brand => brand.id === input.brandId))
    throw Error("品牌不存在");
  const existing = terms.find(term => term.source === source && term.locale === input.locale && term.brandId === input.brandId);
  const term = { id: existing?.id || uid("GLOSSARY"), source, locale: input.locale, preferred,
    forbidden: String(input.forbidden || "").trim(), brandId: input.brandId || "", updated: now() };
  if (existing) Object.assign(existing, term);
  else terms.push(term);
  audit(db, existing ? "修改术语" : "新增术语", term.id, source);
}

export function createLexiconEntry(db, input) {
  allow(db, "edit");
  const source = String(input.source || "").trim();
  const catalog = input.catalog;
  if (!source || !["terminal", "mobile"].includes(catalog)) throw Error("请填写中文原文并选择词库");
  if (db.globalLexicon.some(item => item.catalog === catalog && item.text?.["zh-Hans"]?.trim() === source))
    throw Error("当前词库已存在相同中文原文，请搜索并编辑原词条");
  const end = input.end;
  if (catalog === "terminal" && !["both", "gmind", "deploy"].includes(end))
    throw Error("请选择共享词条的适用端");
  const entry = {
    id: uid("TERM"), catalog, label: source,
    sourceEnds: catalog === "mobile" ? ["mobile"] : end === "both" ? ["gmind", "deploy"] : [end],
    text: { "zh-Hans": source }, context: String(input.context || "").trim(),
    required: Boolean(input.required), revision: 1, updated: now(),
  };
  db.globalLexicon.push(entry);
  audit(db, "新增词条", entry.id, catalog);
  return entry;
}

export function updateGlobalLexicon(db, id, locale, text) {
  allow(db, "edit");
  const entry = db.globalLexicon?.find((x) => x.id === id);
  if (!entry) throw Error("全局词条不存在");
  if (!localeExists(db, locale)) throw Error("语种不存在");
  if (locale === "zh-Hans") throw Error("源文案不能通过译文表覆盖");
  entry.text = entry.text || {};
  entry.text[locale] = String(text || "").trim();
  (entry.translationReview ||= {})[locale] = "pending";
  entry.revision = (entry.revision || 1) + 1;
  entry.updated = now();
  audit(db, "更新全局词条", id, locale);
  return entry;
}

export function updateGlobalLexiconTranslations(db, id, translations) {
  allow(db, "edit");
  const entry = db.globalLexicon?.find((x) => x.id === id);
  if (!entry) throw Error("全局词条不存在");
  let changed = false;
  for (const [locale, text] of Object.entries(translations || {})) {
    if (!localeExists(db, locale)) throw Error(`语种不存在：${locale}`);
    if (locale === "zh-Hans") throw Error("源文案不能通过译文表覆盖");
    const value = String(text || "").trim();
    if ((entry.text?.[locale] || "") !== value) {
      entry.text = entry.text || {};
      entry.text[locale] = value;
      (entry.translationReview ||= {})[locale] = "pending";
      changed = true;
    }
  }
  if (changed) {
    entry.revision = (entry.revision || 1) + 1;
    entry.updated = now();
    audit(db, "更新全局词条多语言文案", id);
  }
  return entry;
}

export function reviewLexiconTranslation(db, id, locale, revision, decision, opinion) {
  allow(db, "approve");
  const entry = db.globalLexicon.find(item => item.id === id);
  if (!entry || revision !== entry.revision) throw Error("词条已更新，请刷新后重新审核");
  if (locale === "zh-Hans" || !localeExists(db, locale) ||
      entry.translationReview?.[locale] !== "pending" || !String(entry.text?.[locale] || "").trim())
    throw Error("当前译文没有待审核内容");
  if (!["approved", "rejected"].includes(decision) || !opinion.trim())
    throw Error("请选择结果并填写审核意见");
  entry.translationReview[locale] = decision;
  entry.revision++;
  entry.updated = now();
  audit(db, decision === "approved" ? "批准译文" : "退回译文", entry.id, locale + " · " + opinion.trim());
}

export function updateGlobalAudioEntry(db, id, model, updates) {
  allow(db, "edit");
  const item = db.audioCatalog?.find((x) => x.id === id);
  if (!item) throw Error("全局音频条目不存在");
  if (!item.models?.includes(model)) throw Error("该音频不适用于所选机型");
  item.textByModel = item.textByModel || {};
  item.textByModel[model] = item.textByModel[model] || {};
  item.audioFiles = item.audioFiles || {};
  item.audioFiles[model] = item.audioFiles[model] || {};
  let textChanged = false,
    fileChanged = false,
    reviewChanged = false;
  for (const [locale, value] of Object.entries(updates || {})) {
    if (!localeExists(db, locale)) continue;
    const beforeText = item.textByModel[model][locale] ?? item.text?.[locale] ?? "";
    const beforeFile = item.audioFiles[model][locale];
    if (value.text !== undefined) {
      const next = String(value.text || "").trim(),
        current = item.textByModel[model][locale] ?? item.text?.[locale] ?? "";
      if (current !== next) {
        if (next === (item.text?.[locale] || ""))
          delete item.textByModel[model][locale];
        else item.textByModel[model][locale] = next;
        textChanged = true;
      }
    }
    if (value.audioAssetId === "__clear__") {
      if (item.audioFiles[model][locale]) {
        delete item.audioFiles[model][locale];
        fileChanged = true;
      }
    } else if (value.audioAssetId) {
      const asset = db.assets.find((a) => a.id === value.audioAssetId);
      if (!asset || asset.kind !== "audio" || !asset.fileId)
        throw Error(`${locale} 请关联已入库的真实音频文件`);
      if (item.audioFiles[model][locale] !== asset.id) {
        item.audioFiles[model][locale] = asset.id;
        fileChanged = true;
      }
    }
    const afterText = item.textByModel[model][locale] ?? item.text?.[locale] ?? "";
    const afterFile = item.audioFiles[model][locale];
    const previousReview = item.confirmationsByModel?.[model]?.[locale];
    const previousVoice = item.voicesByModel?.[model]?.[locale] || "";
    const updatedVoice = value.voice || previousVoice;
    const changed = beforeText !== afterText || beforeFile !== afterFile || previousVoice !== updatedVoice;
    if (updatedVoice !== previousVoice)
      ((item.voicesByModel ||= {})[model] ||= {})[locale] = updatedVoice;
    const confirmed = changed ? (afterFile ? false : undefined)
      : afterFile && value.confirmed !== undefined ? Boolean(value.confirmed) : previousReview;
    if (changed || confirmed !== previousReview) {
      const confirmations = (item.confirmationsByModel ||= {})[model] ||= {};
      if (confirmed === undefined) delete confirmations[locale];
      else confirmations[locale] = confirmed;
      reviewChanged = true;
    }
  }
  if (textChanged) {
    item.textVersionByModel = item.textVersionByModel || {};
    item.textVersionByModel[model] =
      (item.textVersionByModel[model] || item.textVersion || 1) + 1;
  }
  if (fileChanged) {
    item.audioVersionByModel = item.audioVersionByModel || {};
    item.audioVersionByModel[model] =
      (item.audioVersionByModel[model] || item.audioVersion || 1) + 1;
  }
  if (textChanged || fileChanged || reviewChanged) {
    item.revision = (item.revision || 1) + 1;
    item.updated = now();
    audit(
      db,
      "更新全局机器人音频",
      id,
      `${model} · ${textChanged ? "多语言文案 " : ""}${fileChanged ? "音频文件" : ""}`,
    );
  }
  return item;
}

export function syncSchemeLocalization(db, id) {
  allow(db, "edit");
  const s = configuration(db, id),
    terms = compatibleLexicon(db, s),
    sounds = compatibleAudio(db, s);
  s.lexiconSnapshot = {
    globalVersion: Math.max(1, ...terms.map((x) => x.revision || 1)),
    entries: clone(terms),
  };
  s.audioSnapshot = {
    globalVersion: Math.max(1, ...sounds.map((x) => x.revision || 1)),
    entries: clone(sounds),
  };
  s.updated = now();
  invalidate(db, id);
  audit(
    db,
    "同步全局多语言内容",
    id,
    `词条 ${terms.length} · 音频 ${sounds.length}`,
  );
}

export function schemeLocalizationUpdates(db, id, targetId = "") {
  const s = configuration(db, id),
    terms = compatibleLexicon(db, s),
    sounds = compatibleAudio(db, s),
    oldTerms = new Map(
      (s.lexiconSnapshot?.entries || []).map((x) => [x.id, x]),
    ),
    oldAudio = new Map((s.audioSnapshot?.entries || []).map((x) => [x.id, x]));
  const lexicon = terms.filter(
    (x) =>
      JSON.stringify(oldTerms.get(x.id)?.text || {}) !==
        JSON.stringify(x.text || {}) ||
      oldTerms.get(x.id)?.revision !== x.revision,
  );
  const audio = sounds.filter(
      (x) => JSON.stringify(oldAudio.get(x.id) || {}) !== JSON.stringify(x),
    ),
    target = targetForConfiguration(db, id, targetId),
    relevantAudio = audio.filter((entry) => {
      if (!target.model) return true;
      const previous = oldAudio.get(entry.id);
      return (
        JSON.stringify(projectAudioEntry(previous || {}, target.model)) !==
        JSON.stringify(projectAudioEntry(entry, target.model))
      );
    });
  return {
    lexicon,
    audio: relevantAudio,
    total: lexicon.length + relevantAudio.length,
  };
}

export function localizationCoverage(db, id, targetId = "") {
  const s = configuration(db, id),
    pages = resolved(db, id),
    slots = Object.values(pages).flatMap((p) =>
      p.slots.filter((x) => x.text || x.kind === "mode"),
    ),
    terms = configurationLexicon(db, s).entries,
    audio = audioSnapshotFor(db, id, targetId);
  return s.locales.map((locale) => ({
    locale,
    uiFilled: slots.filter((x) => String(x.text?.[locale] || "").trim()).length,
    uiTotal: slots.length,
    lexiconFilled: terms.filter((x) => String(x.text?.[locale] || "").trim())
      .length,
    lexiconTotal: terms.length,
    audioText: audio.filter((x) => String(x.text?.[locale] || "").trim())
      .length,
    audioTotal: audio.length,
    audioFiles: audio.filter((x) => !!x.audioFiles?.[locale]).length,
  }));
}
