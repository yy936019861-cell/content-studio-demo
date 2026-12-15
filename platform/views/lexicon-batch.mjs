import { actor, ROLES } from "../domain/model.mjs";
import { badge, button, date, esc, modal } from "./ui.mjs";

const catalogName = catalog => catalog === "mobile" ? "掌上高仙独立词库" : "部署工具 / GMIND 共享词库";

export function lexiconImportDialog(catalog, note = "") {
  const attrs = `data-catalog="${esc(catalog)}"`;
  return modal("批量编辑词库",
    `<input type="hidden" name="catalog" value="${esc(catalog)}">
    <p class="modal-hint">${catalogName(catalog)} · 每次上传一个 .xlsx 或 .xls 文件</p>
    <label class="upload-zone">上传 Excel<input type="file" name="workbook" accept=".xlsx,.xls" required></label>
    <div class="actions">${button("lexicon-template", "下载空模板", attrs)}</div>
    <p class="modal-hint">源词条由各端 Git 项目提供。Excel 仅用于更新已有词条的译文。</p>
    <label>导入备注<textarea name="note" rows="3" required maxlength="200" placeholder="记录这批词条的用途">${esc(note)}</textarea></label>
    <p class="modal-hint">词条 ID 用于匹配已有记录。留空时按简体中文匹配，留空的译文保留原值。变更译文提交后进入待验证。</p>`,
    "lexicon-preview-import", "预览变更");
}

export function lexiconImportPreview(db, preview) {
  const { catalog, changes, issues, note, unchanged } = preview;
  const locales = new Map(db.locales.map(locale => [locale.id, locale.name]));
  const current = new Map(db.globalLexicon.map(entry => [entry.id, entry]));
  const ready = !issues.length && changes.length;
  return modal("预览词库变更",
    `<p class="modal-hint">${catalogName(catalog)} · ${esc(note)}</p>
    <div class="actions">${badge(`更新 ${changes.length}`)}${badge(`无变化 ${unchanged}`)}${badge(`问题 ${issues.length}`, issues.length ? "red" : "")}</div>
    ${issues.length ? `<ul class="lexicon-import-issues">${issues.map(issue => `<li>第 ${issue.line} 行 · ${esc(issue.message)}</li>`).join("")}</ul>` : ""}
    ${changes.length ? `<div class="table-wrap lexicon-import-diff"><table><thead><tr><th>行号</th><th>操作</th><th>简体中文与译文</th></tr></thead>
      <tbody>${changes.map(change => `<tr><td>${change.line}</td><td>${change.id ? "更新" : "新增"}</td><td><b>${esc(change.source)}</b>
      ${Object.entries(change.translations).map(([locale, value]) => `<p><strong>${esc(locales.get(locale) || locale)}</strong> · ${change.id ? `<del>${esc(current.get(change.id)?.text?.[locale] || "空")}</del> → ` : ""}${esc(value)}</p>`).join("")}</td></tr>`).join("")}</tbody></table></div>` : ""}
    <p class="modal-hint">${issues.length ? "请修正文件后重新上传。" : changes.length ? "提交后只更新词库。品牌可在配置中同步并重新校验。" : "文件中没有可提交的变更。"}</p>
    ${button("lexicon-import-open", "重新选文件", `data-catalog="${esc(catalog)}" data-note="${esc(note)}"`)}`,
    ready ? "lexicon-commit-import" : "", ready ? "确认导入" : "关闭");
}

export function lexiconHistory(db, catalog) {
  const entries = new Map(db.globalLexicon.filter(entry => entry.catalog === catalog)
    .map(entry => [entry.id, entry]));
  const canEdit = ROLES[actor(db).role].edit;
  const batches = (db.lexiconImports || []).filter(batch => batch.catalog === catalog);
  const events = db.audit.filter(event => entries.has(event.object));
  const rows = [
    ...batches.map(batch => ({
      at: batch.at, actor: batch.actor, action: "批量导入", remark: batch.note,
      result: `新增 ${batch.records.filter(record => record.added ?? !record.before).length} / 共 ${batch.records.length} 条`,
      controls: batch.undoneAt
        ? `已撤销 · ${esc(batch.undoneBy)} · ${date(batch.undoneAt)}`
        : canEdit ? button("lexicon-undo-open", "撤销导入", `data-id="${esc(batch.id)}"`, "small") : "",
    })),
    ...events.map(event => ({ at: event.at, actor: event.actor, action: event.action,
      remark: event.detail === catalog ? "" : event.detail, result: entries.get(event.object)?.label })),
  ].sort((a,b) => b.at.localeCompare(a.at));
  return modal("词库操作记录", `<p class="modal-hint">${catalogName(catalog)}</p>
    <div class="table-wrap lexicon-import-diff"><table><thead><tr><th>时间</th><th>操作人</th><th>操作</th><th>备注</th><th>结果</th><th></th></tr></thead><tbody>
    ${rows.map(row => `<tr><td>${date(row.at)}</td><td>${esc(row.actor)}</td><td>${esc(row.action)}</td><td>${esc(row.remark || "—")}</td><td>${esc(row.result)}</td><td>${row.controls || ""}</td></tr>`).join("") ||
    '<tr><td colspan="6">暂无操作记录。</td></tr>'}</tbody></table></div>`, "", "关闭");
}
