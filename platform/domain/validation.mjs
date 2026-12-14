import { authorizationIssue } from "./asset-policy.mjs";
import { configurationAssets } from "./model.mjs";
import { buildCandidate, candidateDatabase } from "./changes.mjs";
import { parameterErrors } from "./parameters.mjs";
import {
  scheme,
  resolved,
  resolveConfiguration,
  signature,
  capture,
  audioSnapshotFor,
  targetForConfiguration,
  allow,
  audit,
  now,
  uid,
  actor,
  clone,
  MEMBERS,
} from "./model.mjs";
export function check(db, id, targetId = "") {
  const s = scheme(db, id),
    resolvedConfig = resolveConfiguration(db, id),
    pages = resolvedConfig.pages,
    errors = parameterErrors(db, id),
    warnings = [];
  const assets = configurationAssets(db, s);
  const baseline = db.standards.find(base => base.id === s.standardId);
  let bytes = 0;
  const counted = new Set();
  for (const [pid, p] of Object.entries(pages))
    for (const slot of p.slots) {
      if (slot.kind === "text")
        for (const l of s.locales) {
          if (!String(slot.text?.[l] || "").trim())
            errors.push({
              page: pid,
              slot: slot.id,
              missingLocale: l,
              label: slot.label,
              message: `${slot.label} 缺少 ${l} 文案`,
            });
        }
      if (!slot.asset) continue;
      const a = assets.find((x) => x.id === slot.asset);
      if (!a) {
        errors.push({ page: pid, slot: slot.id, message: "素材不存在" });
        continue;
      }
      const liveAsset = db.assets.find(asset => asset.id === a.id);
      const issue = authorizationIssue(liveAsset || a);
      if (issue || (a.brandId && a.brandId !== s.brandId) ||
          (a.endScope && a.endScope !== s.end) ||
          (a.seriesScope && baseline?.lineId && a.seriesScope !== baseline.lineId))
        errors.push({ page: pid, slot: slot.id, message: a.name + "：" + (issue || "资产适用范围不匹配") });
      if (!counted.has(a.id)) {
        bytes += a.bytes || 0;
        counted.add(a.id);
      }
      if (!a.demo) {
        for (const f of ["source", "rights", "owner", "expiry"])
          if (!a[f])
            errors.push({
              page: pid,
              slot: slot.id,
              message: `${a.name} 缺少${{ source: "来源", rights: "版权", owner: "责任人", expiry: "有效期" }[f]}`,
            });
        if (a.expiry && a.expiry < new Date().toISOString().slice(0, 10))
          errors.push({
            page: pid,
            slot: slot.id,
            message: `${a.name} 权益已到期`,
          });
        if (a.missingFile)
          errors.push({
            page: pid,
            slot: slot.id,
            message: `${a.name} 原文件待重新导入`,
          });
      }
      const spec = slot.spec;
      if (spec?.maxBytes && a.bytes > spec.maxBytes)
        errors.push({
          page: pid,
          slot: slot.id,
          message: `${a.name} 超过内容位大小限制`,
        });
      if (spec?.width && a.width && a.width !== spec.width)
        errors.push({
          page: pid,
          slot: slot.id,
          message: `${a.name} 宽度不匹配`,
        });
      if (spec?.height && a.height && a.height !== spec.height)
        errors.push({
          page: pid,
          slot: slot.id,
          message: `${a.name} 高度不匹配`,
        });
      if (a.kind === "video" && (a.bytes || 0) > 20 * 1024 * 1024)
        errors.push({
          page: pid,
          slot: slot.id,
          message: "视频超过 20 MB 示例上限",
        });
    }
  if (bytes > 300 * 1024 * 1024)
    errors.push({ message: "内容总量超过 300 MB 示例上限" });
  for (const conflict of resolvedConfig.conflicts)
    errors.push({
      page: conflict.key.split("/")[0],
      slot: conflict.key.split("/")[1],
      message: `配置层冲突：${conflict.field} 同时由 ${conflict.profiles.join(" / ")} 提供不同值`,
    });
  for (const m of Object.values(s.media || {})) {
    if (
      m.type === "tts" &&
      m.text !==
        pages[m.page]?.slots.find((x) => x.id === m.slot)?.text?.[m.locale]
    )
      errors.push({
        page: m.page,
        slot: m.slot,
        message: "文案与关联音频版本不一致，请重新试听确认",
      });
    if (m.assetId) {
      const a = db.assets.find((a) => a.id === m.assetId);
      if (!a || !a.fileId)
        errors.push({
          page: m.page,
          slot: m.slot,
          message: "语音交付文件缺失",
        });
      else {
        if (!counted.has(a.id)) {
          bytes += a.bytes || 0;
          counted.add(a.id);
        }
        if (
          !a.demo &&
          (!a.source ||
            !a.owner ||
            !a.rights ||
            !a.expiry ||
            a.expiry < new Date().toISOString().slice(0, 10))
        )
          errors.push({
            page: m.page,
            slot: m.slot,
            message: "语音素材权益资料不完整或已过期",
          });
      }
    }
    if (m.stale)
      errors.push({
        page: m.page,
        slot: m.slot,
        message: "音频文案已变化，需要重新生成或上传并试听",
      });
    if (m.type === "tts" && !m.fileId)
      errors.push({
        page: m.page,
        slot: m.slot,
        message: "TTS 仅有试听配置，尚无可交付音频文件",
      });
    if (m.type === "video" && !m.outputId)
      errors.push({
        page: m.page,
        slot: m.slot,
        message: "视频处理配方尚未生成输出文件",
      });
  }
  if (
    bytes > 300 * 1024 * 1024 &&
    !errors.some((e) => e.message.includes("总量"))
  )
    errors.push({ message: "内容总量超过 300 MB 示例上限" });
  const lexicon = s.lexiconSnapshot?.entries || [],
    audio = audioSnapshotFor(db, id, targetId);
  for (const entry of audio)
    for (const [locale, confirmed] of Object.entries(
      entry.confirmations || {},
    )) {
      if (!entry.audioFiles?.[locale] || !confirmed)
        errors.push({
          message: entry.id + " / " + locale + " 音频需关联文件并试听确认",
        });
    }
  const variables = text => [...String(text || "").matchAll(/\{([\w.-]+)\}/g)]
    .map(match => match[1]).sort().join("|");
  for (const entry of lexicon) {
    const source = entry.text?.["zh-Hans"];
    for (const locale of s.locales) {
      const translation = String(entry.text?.[locale] || "").trim();
      if (entry.required && !translation)
        errors.push({ lexicon: source, message: `${source || entry.label} · ${locale} 缺少必填译文` });
      if (translation && ["pending", "rejected"].includes(entry.translationReview?.[locale]))
        errors.push({ lexicon: source, message: `${source || entry.label} · ${locale} 译文尚未通过审核` });
      if (translation && variables(source) !== variables(translation))
        errors.push({ lexicon: source, message: `${source || entry.label} · ${locale} 译文变量与中文原文不一致` });
    }
  }
  const missingLexicon = lexicon.reduce(
    (n, entry) =>
      n +
      s.locales.filter((locale) => !String(entry.text?.[locale] || "").trim())
        .length,
    0,
  );
  const missingAudioText = audio.reduce(
    (n, entry) =>
      n +
      s.locales.filter((locale) => !String(entry.text?.[locale] || "").trim())
        .length,
    0,
  );
  const missingAudioFiles = audio.reduce(
    (n, entry) =>
      n + s.locales.filter((locale) => !entry.audioFiles?.[locale]).length,
    0,
  );
  if (missingLexicon)
    warnings.push(`全局词库有 ${missingLexicon} 项已启用语种缺译`);
  if (missingAudioText)
    warnings.push(`机器人音频有 ${missingAudioText} 条缺少已启用语种文案`);
  if (missingAudioFiles)
    warnings.push(`机器人音频有 ${missingAudioFiles} 条缺少已启用语种文件`);
  warnings.push("适配组与部分内容位规格为原型配置，正式硬上限待研发确认");
  warnings.push("网页预览不能替代 Qt / Android / Flutter 真机验证");
  return { errors, warnings, bytes, pages: Object.keys(pages).length };
}
export function createTasks(
  db,
  id,
  { assignee, deadline, devices, targetId = "", selectedChanges },
) {
  allow(db, "verify");
  if (!MEMBERS.some((m) => m.id === assignee)) throw Error("请选择验证人");
  if (!deadline || new Date(deadline) < new Date())
    throw Error("截止时间须晚于当前时间");
  if (!devices.trim()) throw Error("请填写灰度设备或验证环境");
  const target = targetForConfiguration(db, id, targetId),
    resolvedTargetId = target.id || "",
    candidate = buildCandidate(db, id, resolvedTargetId, selectedChanges),
    report = check(candidateDatabase(db, candidate), id, resolvedTargetId);
  if (report.errors.length)
    throw Error(`有 ${report.errors.length} 项自动检查未通过，请先修复`);
  const snap = candidate;
  db.snapshots.push(snap);
  for (const kind of ["preview", "device"])
    db.tasks.unshift({
      id: uid("TASK"),
      configurationId: id,
      targetId: resolvedTargetId,
      snapshotId: snap.id,
      signature: snap.signature,
      kind,
      assignee,
      deadline,
      devices,
      status: "pending",
      stale: false,
      created: now(),
      evidence: "",
      history: [],
    });
  audit(db, "创建验证任务", id, snap.id);
  return snap;
}
export function taskResult(db, id, { status, evidence }) {
  allow(db, "verify");
  const t = db.tasks.find((x) => x.id === id);
  if (!t) throw Error("任务不存在");
  if (t.assignee !== db.settings.actor && actor(db).role !== "owner")
    throw Error("请由任务执行人提交结果，或转交任务");
  if (t.signature !== signature(db, t.configurationId, t.targetId || ""))
    throw Error("内容已变化，请重新建立验证快照");
  if (!["passed", "failed"].includes(status) || !evidence.trim())
    throw Error("请填写结果与验证证据");
  const trial = t.kind === "device" && db.trials?.find(item => item.id === t.snapshotId);
  if (trial && (trial.devices.some(device => device.state === "pending") ||
      (status === "passed" && !trial.devices.every(device => device.state === "applied"))))
    throw Error("请先记录测试机回执。所有选中测试机生效后才能验收通过。");
  t.status = status;
  t.evidence = evidence.trim();
  t.completed = now();
  t.simulated = t.kind === "device";
  t.history.push({ at: now(), actor: actor(db).name, status, evidence });
  audit(
    db,
    "记录" + (t.kind === "device" ? "模拟真机" : "网页预览") + "验证",
    id,
    status,
  );
}
export function reassign(db, id, assignee) {
  allow(db, "verify");
  const t = db.tasks.find((x) => x.id === id);
  if (!t || !MEMBERS.some((m) => m.id === assignee))
    throw Error("任务或人员不存在");
  t.assignee = assignee;
  t.history.push({
    at: now(),
    actor: actor(db).name,
    status: "转交",
    evidence: assignee,
  });
  audit(db, "转交验证任务", id, assignee);
}
export function eligibleSnapshot(db, id, targetId = "") {
  const sig = signature(db, id, targetId);
  return [...db.snapshots]
    .reverse()
    .find(
      (s) =>
        s.configurationId === id &&
        (targetId ? s.targetId === targetId : true) &&
        s.signature === sig &&
        ["preview", "device"].every((k) =>
          db.tasks.some(
            (t) =>
              t.snapshotId === s.id &&
              t.kind === k &&
              t.status === "passed" &&
              !t.stale,
          ),
        ),
    );
}
