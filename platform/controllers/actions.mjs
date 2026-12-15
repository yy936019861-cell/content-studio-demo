import { downloadLexiconWorkbook } from "../services/lexicon-workbook.mjs";
import { lexiconHistory, lexiconImportDialog } from "../views/lexicon-batch.mjs";
import { assetMetadataDialog, glossaryTermDialog, lexiconReviewDialog } from "../views/assets.mjs";
import { packageManifest, releaseManifest } from "../domain/package-manifest.mjs";
import * as media from "../services/media.mjs";
import * as M from "../domain/model.mjs";
import * as A from "../domain/assets.mjs";
import * as V from "../domain/validation.mjs";
import * as R from "../domain/releases.mjs";
import * as L from "../domain/localization.mjs";
import * as F from "../views/forms.mjs";
import {
  modal,
  field,
  select,
  button,
  esc,
  badge,
  date,
  status,
} from "../views/ui.mjs";

function clientBuildOptions(db, config, selected = "") {
  const group =
    db.groups.find((item) => item.id === config?.group) ||
    db.groups.find((item) => item.end === config?.end);
  return (group?.versions || [])
    .map((id) => {
      const branch = db.softwareBranches?.find((item) => item.id === id),
        label = `${id}${branch?.kind === "development" ? " · 开发构建" : ""}`;
      return `<option value="${esc(id)}" ${id === (selected || group?.versions[0]) ? "selected" : ""}>${esc(label)}</option>`;
    })
    .join("");
}

export function createActions({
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
}) {
  return {
    "scheme-settings": (b) => {
      const s = M.configuration(db(), b.dataset.id);
      open(
        modal(
          "定制配置范围",
          `<input type="hidden" name="id" value="${s.id}"><div class="form-grid">${field("name", "配置名称", s.name, "text", "required")}${field("agent", "合作伙伴", s.agent, "text", "required")}${field("customer", "最终客户", s.customer, "text", "required")}${field("scene", "场景", s.scene, "text", "required")}${select(
            "end",
            "客户端内容端",
            [
              ["gmind", "机器人端 Gmind"],
              ["deploy", "部署工具"],
              ["mobile", "移动 App"],
            ],
            s.end,
          )}</div><fieldset><legend>启用语言</legend>${D.locales.map((l) => `<label class="check"><input type="checkbox" name="locales" value="${l.id}" ${s.locales.includes(l.id) ? "checked" : ""}>${l.name}</label>`).join("")}</fieldset>${select(
            "brandProfileId",
            "可选品牌配置层",
            [
              ["", "不使用品牌层"],
              ...db()
                .profiles.filter((profile) => profile.type === "brand")
                .map((profile) => [profile.id, profile.name]),
            ],
            s.brandProfileId || "",
          )}<p class="notice">机型、客户端构建和能力档属于站点部署目标；修改内容端需要确认关联站点兼容。</p>`,
          "scheme-settings",
          "保存设置",
        ),
      );
    },
    "remove-recipe": (b) =>
      tx((d) => {
        M.allow(d, "edit");
        const s = M.configuration(d, current().id);
        delete s.media[b.dataset.key];
        M.invalidate(d, s.id);
        M.audit(d, "取消媒体配方", s.id);
      }),
    "sync-localization": (b) => {
      tx((d) => L.syncSchemeLocalization(d, b.dataset.id));
      toast("已同步方案语言与音频快照；既有验证任务已失效");
    },
    "site-create": (b) => {
      const config =
          db().configurations.find((c) => c.id === b.dataset.configuration) ||
          db().configurations[0],
        groups = db().groups.filter((group) => group.end === config.end),
        group = groups[0];
      open(
        modal(
          "新增交付站点",
          `<p class="modal-hint">站点是客户现场的一批机器。先选它用哪套内容，再填设备信息；发布时会按站点时区生效。</p>
          <div class="form-section"><h3>1 · 站点</h3><div class="form-grid">${field("name", "站点名称", "", "text", 'required placeholder="例如：柏林酒店"')}${select(
            "zone",
            "站点时区",
            [
              ["Europe/Berlin", "Europe/Berlin"],
              ["Asia/Tokyo", "Asia/Tokyo"],
              ["Asia/Shanghai", "Asia/Shanghai"],
              ["America/New_York", "America/New_York"],
              ["America/Los_Angeles", "America/Los_Angeles"],
              ["Australia/Sydney", "Australia/Sydney"],
            ],
            "Europe/Berlin",
          )}</div></div>
          <div class="form-section"><h3>2 · 用哪套内容</h3><div class="form-grid">${select(
            "configurationId",
            "使用内容",
            db().configurations.map((item) => [item.id, item.name]),
            config.id,
            "data-site-configuration",
          )}</div><p class="form-hint">选品牌或场景：品牌通用给所有场景用，场景带自己的差异。</p></div>
          <div class="form-section"><h3>3 · 这批机器</h3><div class="form-grid">${select("model", "机器人机型", group.models.length ? group.models.map((model) => [model, model]) : [["", "不区分机型"]], group.models[0] || "", "data-site-model")}<label>客户端版本<select name="clientBuild" data-site-build>${clientBuildOptions(db(), { group: group.id })}</select></label><label class="form-wide sn-field">设备 SN <span class="sn-hint">每行一个，可从 Excel 直接粘贴</span><textarea name="devices" rows="5" required data-sn-input placeholder="GS-S-0001&#10;GS-S-0002&#10;GS-S-0003"></textarea><small class="sn-meta" data-sn-meta>已识别 0 台</small></label></div></div>
          <details class="site-advanced"><summary>高级：客户端类型</summary><div class="form-grid">${select(
            "group",
            "客户端类型",
            groups.map((item) => [item.id, item.name]),
            group.id,
            "data-site-group",
          )}</div><p class="form-hint">决定这个站点能改哪些页面和内容位；通常与客户端版本对应，不需要单独改。</p></details>`,
          "site",
          "添加站点",
        ),
      );
    },

    close: close,
    "create-profile": () => open(F.profileForm()),
    "create-scheme": () => open(F.schemeForm(db(), D)),
    upload: b => open(F.uploadForm(b.dataset.end || new URLSearchParams(location.hash.split('?')[1]).get('end') || '')),
    page: (b) => {
      ui.page = b.dataset.page;
      ui.slot = null;
      render();
    },
    slot: (b) => {
      ui.slot = b.dataset.slot;
      if (b.dataset.configuration)
        go(
          "schemes/" +
            b.dataset.configuration +
            "?page=" +
            encodeURIComponent(ui.page || "") +
            "&slot=" +
            encodeURIComponent(ui.slot || ""),
        );
      else render();
    },
    compare: () => {
      ui.compare = !ui.compare;
      render();
    },
    "restore-slot": () => {
      const c = current();
      tx((d) => M.restoreSlot(d, c.id, c.page, c.slot, c.profileId));
      toast("已移除此配置层覆盖；旧验证已失效");
    },
    "run-check": (b) =>
      open(
        F.taskForm(
          db(),
          b.dataset.id,
          b.dataset.target || current().targetId || "",
        ),
      ),
    "jump-issue": (b) => {
      close();
      if (b.dataset.locale) ui.locale = b.dataset.locale;
      ui.page = b.dataset.page || ui.page;
      ui.slot = b.dataset.slot;
      if (b.dataset.configuration)
        go(
          "schemes/" +
            b.dataset.configuration +
            "?page=" +
            encodeURIComponent(ui.page || "") +
            "&slot=" +
            encodeURIComponent(ui.slot || ""),
        );
      else render();
    },
    "task-result": (b) => {
      const t = db().tasks.find((t) => t.id === b.dataset.id);
      open(
        modal(
          t.kind === "device" ? "记录人工验收" : "记录页面预览结果",
          `<input type="hidden" name="id" value="${t.id}">${select(
            "status",
            "结果",
            [
              ["passed", "通过"],
              ["failed", "失败"],
            ],
            "passed",
          )}<label>结果与证据 *<textarea name="evidence" required rows="4" placeholder="记录检查项、设备/浏览器、截图位置或失败原因"></textarea></label><p class="notice">${t.kind === "device" ? "当前不连接真实设备，结果只作为交互原型模拟记录。" : "请实际预览对应内容后再记录。"}</p>`,
          "task-result",
          "记录结果",
        ),
      );
    },
    "task-reassign": (b) =>
      open(
        modal(
          "转交任务",
          `<input type="hidden" name="id" value="${b.dataset.id}">${select(
            "assignee",
            "执行人",
            M.MEMBERS.filter((m) => m.role !== "publisher").map((m) => [
              m.id,
              m.name,
            ]),
            db().settings.actor,
          )}`,
          "reassign",
          "转交",
        ),
      ),
    "task-detail": (b) => {
      const t = db().tasks.find((t) => t.id === b.dataset.id);
      open(
        `<div class="dialog-head"><h2>验证任务 ${esc(t.id)}</h2>${button("close", "关闭")}</div><dl><dt>内容快照</dt><dd>${esc(t.snapshotId)}</dd><dt>验证环境</dt><dd>${esc(t.devices)}</dd><dt>状态</dt><dd>${status(t.status)} ${t.stale ? "· 已过期" : ""}</dd></dl><p>${esc(t.evidence || "尚未提交结果")}</p><a class="button primary" href="#snapshot/${t.snapshotId}" data-close-link>查看本次验证快照</a><a class="button" href="#schemes/${t.configurationId}" data-close-link>查看当前方案</a><details><summary>任务操作记录</summary>${t.history.map((h) => `<p>${date(h.at)} · ${esc(h.actor)} · ${esc(h.status)} · ${esc(h.evidence)}</p>`).join("")}</details>`,
      );
    },
    "create-plan": (b) => open(F.planForm(db(), b.dataset.configuration || "", b.dataset.release || "")),
    "approve-plan": (b) =>
      open(
        modal(
          "审核发布计划",
          `<input type="hidden" name="id" value="${b.dataset.id}"><label>审核意见 *<textarea name="opinion" required rows="4"></textarea></label><p>请核对快照、目标站点、当地窗口和通知策略。</p>`,
          "approve",
          "审核通过",
        ),
      ),
    "launch-plan": (b) => {
      tx((d) => R.launch(d, b.dataset.id));
      toast("模拟排期已启用；等待回执，不会自动完成");
    },
    "pause-plan": (b) => tx((d) => R.pause(d, b.dataset.id)),
    "rollback-plan": (b) => {
      const plan = db().plans.find(item => item.id === b.dataset.id);
      const candidates = plan.batches.flatMap(batch => batch.devices
        .filter(device => device.state === "applied")
        .map(device => ({ batch, device })));
      open(modal("选择要回滚的设备", `
        <input type="hidden" name="id" value="${esc(plan.id)}">
        <fieldset><legend>有可用历史内容时才能回滚</legend>
        ${candidates.map(({batch, device}) => {
          const previous = batch.legacyDeployment ? batch.previous : device.previousSnapshotId || batch.previous;
          return `<label class="check"><input type="checkbox" name="target"
            value="${esc(JSON.stringify([batch.id, device.sn]))}" ${previous ? "" : "disabled"}>
            ${esc(device.sn)} · 上一有效内容 ${esc(previous || "无")}</label>`;
        }).join("") || "<p>当前没有已应用此版本的设备。</p>"}</fieldset>
        <label>回滚原因<textarea name="reason" required rows="3"></textarea></label>`,
        "rollback-selected", "提交回滚计划"));
    },
    "retry-device": (b) =>
      tx((d) => R.retry(d, b.dataset.plan, b.dataset.batch, b.dataset.sn)),
    receipt: (b) => {
      const p = db().plans.find((p) => p.id === b.dataset.plan),
        batch = p.batches.find((x) => x.id === b.dataset.batch),
        device = batch.devices.find((x) => x.sn === b.dataset.sn),
        next = {
          pending: "downloading",
          downloading: "verifying",
          verifying: "ready",
          ready: "applied",
        }[device.state];
      open(
        modal(
          "模拟设备回执",
          `<input type="hidden" name="plan" value="${p.id}"><input type="hidden" name="batch" value="${batch.id}"><input type="hidden" name="sn" value="${device.sn}">${select(
            "result",
            "回执结果",
            [
              [next, status(next)],
              ["failed", "失败"],
            ],
            next,
          )}${field("reason", "失败原因 / 备注")}<label class="check"><input type="checkbox" name="idle" checked>设备空闲且无任务</label><label class="check"><input type="checkbox" name="confirmed">现场已确认生效</label><p class="notice">这是手动模拟，可提前测试计划；不代表设备已执行排期。</p>`,
          "receipt",
          "提交模拟回执",
        ),
      );
    },
    "download-manifest": (b) => {
      const manifest = b.dataset.plan
        ? releaseManifest(db(), b.dataset.plan)
        : packageManifest(db(), b.dataset.id);
      const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = manifest.package_id + ".manifest.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    "asset-review": (b) => tx((d) => {
      const asset = d.assets.find(a => a.id === b.dataset.id);
      if (!asset) throw Error("素材不存在");
      const next = b.dataset.next;
      if (next === "pending") {
        M.allow(d, "edit");
        if (!["draft", "rejected"].includes(asset.reviewStatus || "draft")) throw Error("当前状态无法提交");
        if (b.dataset.share === "true") asset.shareRequested = true;
      } else {
        M.allow(d, "approve");
        if (asset.reviewStatus !== "pending" || !["approved", "rejected"].includes(next)) throw Error("当前状态无法审核");
        if (next === "approved" && asset.shareRequested) {
          asset.brandId = null;
          asset.shareRequested = false;
        }
      }
      asset.reviewStatus = next;
      (asset.reviewHistory ||= []).unshift({ status: next, actor: M.actor(d).name, at: M.now(), revision: asset.revision });
      M.audit(d, "素材审核", asset.id, next);
    }),
    "lexicon-import-open": (b) => {
      M.allow(db(), "edit");
      ui.lexiconImport = null;
      open(lexiconImportDialog(b.dataset.catalog, b.dataset.note));
    },
    "lexicon-template": (b) => downloadLexiconWorkbook(db(), b.dataset.catalog, true),
    "lexicon-export": (b) => downloadLexiconWorkbook(db(), b.dataset.catalog, false),
    "lexicon-history": (b) => open(lexiconHistory(db(), b.dataset.catalog)),
    "lexicon-undo-open": (b) => {
      M.allow(db(), "edit");
      const batch = db().lexiconImports?.find(item => item.id === b.dataset.id);
      if (!batch) return;
      open(modal("撤销词库导入",
        `<input type="hidden" name="id" value="${esc(batch.id)}">
        <p>${esc(batch.note)} · ${batch.records.length} 条词条</p>
        <p>恢复导入前的词库内容。若有词条已被编辑或审核，本次撤销会被阻止。</p>
        <p>已发布版本继续使用发布时的内容。</p>`, "lexicon-undo-import", "确认撤销"));
    },
    "glossary-term-open": () => {
      M.allow(db(), "edit");
      open(glossaryTermDialog(db()));
    },
    "review-lexicon-open": (b) => {
      const data = db();
      M.allow(data, "approve");
      const entry = data.globalLexicon.find(item => item.id === b.dataset.id);
      const content = entry && lexiconReviewDialog(data, entry);
      if (content) open(content);
    },
    "asset-meta-open": (b) => {
      const data = db();
      M.allow(data, "edit");
      const asset = data.assets.find(item => item.id === b.dataset.id);
      if (asset) open(assetMetadataDialog(asset));
    },
    "asset-copy-link": async (b) => {
      const url = new URL(location.href);
      url.hash = "assets/" + b.dataset.id;
      await navigator.clipboard.writeText(url.href);
      toast("已复制工作区链接");
    },
    "asset-retire": (b) => tx((d) => {
      M.allow(d, "edit");
      const asset = d.assets.find((item) => item.id === b.dataset.id);
      if (!asset || asset.brandId) throw Error("请选择公共素材");
      asset.retired = !asset.retired;
      M.audit(d, asset.retired ? "停用素材" : "恢复选用", asset.id);
    }),
    "delete-asset": (b) => {
      const id = b.dataset.id;
      if (
        A.references(db(), id).length ||
        db().snapshots.some((s) => s.assets.some((a) => a.id === id))
      )
        throw Error("素材仍被方案或快照引用，不能删除");
      open(
        modal(
          "删除未引用素材",
          `<input type="hidden" name="id" value="${esc(id)}"><p>将从素材目录移除此素材。此操作不会删除其他素材。</p>`,
          "delete-asset",
          "确认删除",
        ),
      );
    },
    "restore-asset": (b) => {
      tx((d) => A.restoreAsset(d, b.dataset.id));
      toast("已生成恢复修订，关联草稿验证需重做");
    },
    "replace-asset": (b) => {
      const refs = A.references(db(), b.dataset.id);
      open(
        modal(
          "更新共享素材文件",
          `<input type="hidden" name="id" value="${esc(b.dataset.id)}"><p>将影响 ${refs.length} 个方案内容位。已发布和已验证快照继续使用原文件。</p><label>新文件<input type="file" name="file" required accept="image/png,image/jpeg,image/webp,audio/*,video/*"></label>`,
          "replace-asset",
          "确认更新共享修订",
        ),
      );
    },
    "derive-image": (b) =>
      open(
        modal(
          "生成图片派生规格",
          `<input type="hidden" name="id" value="${esc(b.dataset.id)}"><div class="form-grid">${field("width", "输出宽度", 630, "number", 'min="1" max="4096" required')}${field("height", "输出高度", 420, "number", 'min="1" max="4096" required')}${select(
            "fit",
            "适配方式",
            [
              ["cover", "居中裁切铺满"],
              ["contain", "完整保留，透明留白"],
            ],
            "contain",
          )}</div><p>生成独立派生素材，不改变原文件或页面内容位大小。</p>`,
          "derive",
          "生成 PNG",
        ),
      ),
    "gain-audio": (b) =>
      open(
        modal(
          "调整音频文件增益",
          `<input type="hidden" name="id" value="${esc(b.dataset.id)}">${field("gain", "文件增益（dB）", 0, "number", 'min="-24" max="12" step="0.5" required')}<p class="notice">生成独立 WAV 文件，过载会阻止生成。此操作不设置设备音量；告警音最低可听要求需真机验收。</p>`,
          "gain",
          "生成音频派生",
        ),
      ),
    "measure-audio": async (b) => {
      toast("正在解码与分析音频…");
      const a = db().assets.find((a) => a.id === b.dataset.id),
        v = await media.measureAudio(a);
      open(
        `<h2>音频测量结果</h2><dl><dt>峰值</dt><dd>${v.peakDb.toFixed(1)} dBFS</dd><dt>RMS</dt><dd>${v.rmsDb.toFixed(1)} dBFS</dd><dt>采样率 / 声道</dt><dd>${v.sampleRate} Hz / ${v.channels}</dd></dl><p>此结果不是 LUFS 响度认证；设备实际播放音量需真机确认。</p>${button("close", "关闭")}`,
      );
    },
    tts: () => {
      const c = current();
      open(F.ttsForm(db(), c.id, c.page, c.slot, c.locale, c.profileId));
    },
    speak: () => {
      const f = dialog.querySelector("form");
      media.speak(
        f.elements.text.value,
        f.elements.locale.value,
        Number(f.elements.rate.value),
      );
    },
    "video-recipe": () => {
      const c = current();
      open(
        modal(
          "视频处理配方",
          `<input type="hidden" name="configurationId" value="${c.id}"><input type="hidden" name="page" value="${c.page}"><input type="hidden" name="slot" value="${c.slot}"><div class="form-grid">${field("start", "片段起点（秒）", 0, "number", 'min="0" required')}${field("end", "片段终点（秒）", 10, "number", 'min="0" required')}${field("width", "目标宽度", 1024, "number", 'min="1" max="4096" required')}${field("height", "目标高度", 600, "number", 'min="1" max="4096" required')}</div><p class="notice">转码服务未连接，保存配方后将阻止该配置发布，直到生成或取消配方。</p>`,
          "video",
          "保存待处理配方",
        ),
      );
    },
    "standard-version": () =>
      open(
        modal(
          "创建标准修订示例",
          "<p>将当前标准冻结为下一版本，不改变已绑定的方案。可在方案中手动升级，验证标准更新不会覆盖客户定制。</p>",
          "standard",
          "创建示例修订",
        ),
      ),
    "upgrade-standard": (b) =>
      open(
        modal(
          "升级标准版本",
          `<input type="hidden" name="id" value="${b.dataset.id}"><p>保留现有定制差异，继承内容切换至最新标准。所有旧验证需重做。</p>`,
          "upgrade",
          "确认升级",
        ),
      ),
  };
}
