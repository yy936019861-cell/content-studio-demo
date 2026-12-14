import { modal, field, select, esc, button, badge, icon } from "./ui.mjs";
import { MEMBERS, resolved } from "../domain/model.mjs";
import { check, eligibleSnapshot } from "../domain/validation.mjs";
import { nextWindow, localLabel } from "../domain/schedule.mjs";
export function schemeForm(db, data) {
  return modal(
    "新建定制任务",
    `<div class="form-grid">${field("name", "任务名称 *", "", "text", 'required maxlength="60"')}${field("agent", "合作伙伴", "", "text", "required")}${field("customer", "最终客户 *", "", "text", "required")}${select(
      "scene",
      "使用场景",
      [
        ["酒店", "酒店"],
        ["商场", "商场"],
        ["医院", "医院"],
        ["其他", "其他"],
      ],
      "酒店",
    )}${select(
      "end",
      "客户端内容端",
      [
        ["gmind", "机器人端 Gmind"],
        ["deploy", "部署工具"],
        ["mobile", "移动 App"],
      ],
      "gmind",
    )}${select("brandProfileId", "可选品牌配置层", [["", "不使用品牌层"], ...db.profiles.filter((profile) => profile.type === "brand").map((profile) => [profile.id, profile.name])], "")}</div><fieldset><legend>内容语言</legend>${data.locales.map((l) => `<label class="check"><input name="locales" type="checkbox" value="${l.id}" ${l.id === "zh-Hans" ? "checked" : ""}>${l.name}</label>`).join("")}</fieldset>`,
    "scheme",
    "创建并确认交付范围",
  );
}
export function profileForm() {
  return modal(
    "新建可复用配置层",
    `<div class="form-grid">${select(
      "type",
      "配置层类型",
      [
        ["brand", "品牌"],
        ["scene", "场景"],
        ["locale", "地区/语言"],
        ["customer", "客户"],
      ],
      "brand",
    )}${field("name", "显示名称 *", "", "text", "required")}${field("scopeId", "唯一作用范围 *", "", "text", 'required placeholder="例如 brand-acme / 医院 / de-DE"')}</div><p class="notice">新建层初始不包含覆盖内容。创建后在配置画布中选中该层，再编辑具体内容位。</p>`,
    "profile",
    "创建配置层",
  );
}
export function uploadForm(end = "") {
  return modal(
    "上传内容资产",
    `<label class="upload-zone">${icon("image")}<b>选择原始文件</b><span>图片、音频、视频；文件保存在本机浏览器</span><input name="file" type="file" required accept="image/png,image/jpeg,image/webp,audio/*,video/*"></label><div class="form-grid">${select("endScope", "素材包", [["", "公共素材"], ["deploy", "高仙部署工具"], ["gmind", "GMIND"], ["mobile", "移动端"]], end)}${field("source", "来源")}${field("owner", "责任人")}${field("rights", "版权说明")}${field("expiry", "有效期至", "", "date")}</div>`,
    "upload",
    "读取并入库",
  );
}
export function taskForm(db, id, targetId = "") {
  const r = check(db, id, targetId);
  if (r.errors.length)
    return modal(
      "先处理内容问题",
      `<p>本次检查发现 ${r.errors.length} 项问题。点击问题进入对应位置，修改后再检查。</p><div class="issue-list">${r.errors.map((e) => button("jump-issue", esc(e.message), `data-configuration="${id}" data-page="${esc(e.page || "")}" data-slot="${esc(e.slot || "")}" data-locale="${esc(e.message.match(/缺少 ([\w-]+) 文案/)?.[1] || "")}"`)).join("")}</div>`,
      "",
      "关闭",
    );
  return modal(
    "检查与建立验证任务",
    `<div class="check-summary"><strong>${r.errors.length}</strong><span>项阻断 · ${r.pages} 个页面 · ${(r.bytes / 1024 / 1024).toFixed(2)} MB</span></div>${r.errors.length ? `<div class="issue-list">${r.errors.map((e) => button("jump-issue", esc(e.message), `data-configuration="${id}" data-page="${esc(e.page || "")}" data-slot="${esc(e.slot || "")}"`)).join("")}</div>` : '<p class="notice">当前自动检查无阻断。请安排页面预览和灰度验证，结果只对本次快照有效。</p>'}<div class="form-grid">${select(
      "assignee",
      "验证执行人",
      MEMBERS.filter((m) =>
        ["owner", "reviewer", "editor"].includes(m.role),
      ).map((m) => [m.id, m.name]),
      db.settings.actor,
    )}${field("deadline", "截止时间 *", "", "datetime-local", "required")}${field("devices", "灰度设备 / 验证环境 *", "DE-DEMO-01 / JP-DEMO-01", "text", "required")}</div><input type="hidden" name="configurationId" value="${id}"><input type="hidden" name="targetId" value="${esc(targetId)}"><details><summary>检查边界</summary>${r.warnings.map((w) => `<p>${esc(w)}</p>`).join("")}</details>`,
    "tasks",
    r.errors.length ? "修复后再创建" : "建立验证快照",
  );
}
export function planForm(db, context = "", releaseId = "") {
  const release = db.configReleases?.find(item => item.id === releaseId && item.state === "approved");
  if (!release) return modal("选择已审核版本", '<p>先从配置工作区提交验证快照，再到版本中心审核。</p><a href="#releases" data-close-link>打开版本中心</a>', "");
  const snapshot = db.snapshots.find(item => item.id === release.snapshotId);
  context = release.configurationId;
  const sites = db.sites.filter(
    (t) =>
      (!context || t.configurationId === context) &&
      snapshot.target.group === t.group && snapshot.target.model === t.model && snapshot.target.clientBuild === t.clientBuild,
  );
  if (!sites.length)
    return modal(
      "还不能安排发布",
      "<p>当前任务还没有通过验证的交付站点。请先完成页面预览和模拟灰度验证。</p>",
      "",
      "知道了",
    );
  const config = db.configurations.find((c) => c.id === context);
  return modal(
    "安排这次内容发布",
    `
 <section class="plan-form-section"><h3><em>1</em> 给哪些站点发布</h3>${field("name", "计划名称 *", config ? config.name + " · 内容更新" : "", "text", "required")}
 <input type="hidden" name="releaseId" value="${esc(release.id)}">
 <fieldset><legend>选择兼容站点下的设备 SN</legend>${sites.map(t => `<div><b>${esc(t.name)} · ${esc(t.zone)}</b>${t.devices.map(sn => `<label class="check"><input type="checkbox" name="sn:${esc(t.id)}" value="${esc(sn)}">${esc(sn)}</label>`).join("")}</div>`).join("")}</fieldset></section>
 <section class="plan-form-section"><h3><em>2</em> 何时下载，何时生效</h3><div class="form-grid">${select(
   "mode",
   "下载安排",
   [
     ["local", "按站点当地维护窗口"],
     ["preload", "先下载，等待条件生效"],
     ["immediate", "立即（模拟）"],
   ],
   "local",
 )}${select(
   "activation",
   "生效条件",
   [
     ["idle", "设备空闲且无任务"],
     ["confirm", "现场确认且空闲"],
   ],
   "idle",
 )}${field("start", "当地窗口开始", "01:00", "time", "required")}${field("end", "当地窗口结束", "04:00", "time", "required")}</div>
 <details><summary>下载方式与网络限制</summary><div class="form-grid">${select(
   "silent",
   "下载提示",
   [
     ["yes", "后台静默下载"],
     ["no", "显示下载提示"],
   ],
   "yes",
 )}${select(
   "network",
   "允许网络",
   [
     ["wifi", "仅 Wi-Fi"],
     ["any", "允许网络"],
   ],
   "wifi",
 )}</div></details>
 <div id="schedule-preview" class="notice">${sites.map((t) => esc(t.name) + "：当地 " + localLabel(nextWindow(t.zone, "01:00", "04:00"), t.zone) + " / 总部 " + localLabel(nextWindow(t.zone, "01:00", "04:00"), db.settings.operatorZone)).join("；")}。错过窗口顺延。</div></section>
 <section class="plan-form-section"><h3><em>3</em> 谁需要收到通知</h3>${select(
   "notify",
   "通知安排",
   [
     ["summary", "当地工作时间完成汇总"],
     ["failure", "仅失败通知"],
     ["before", "当地工作时间提前通知"],
     ["none", "不通知现场"],
   ],
   "summary",
 )}
 <fieldset><legend>通知对象</legend>${["总部运营", "代理商管理员", "站点负责人", "设备操作员"].map((n, i) => `<label class="check"><input type="checkbox" name="recipients" value="${n}" ${i === 2 ? "checked" : ""}>${n}</label>`).join("")}</fieldset></section>
 ${sites.some((t) => db.softwareBranches.find((b) => b.id === t.clientBuild)?.kind === "development") ? '<label class="check"><input type="checkbox" name="confirmDevelopmentBuild">确认所选开发构建仅用于此次模拟验证</label>' : ""}
 <p class="notice">提交后进入审核，不会立即更新设备。本原型不执行真实定时下发或发送通知。</p>`,
    "plan",
    "提交发布审核",
  );
}
export function ttsForm(db, id, page, slot, locale, profileId) {
  const s = db.configurations.find((s) => s.id === id),
    v = resolved(db, id)[page].slots.find((s) => s.id === slot),
    m = s.media[`${page}/${slot}/${locale}`] || {};
  return modal(
    "文案与语音制作",
    `<div class="notice">自动翻译与 TTS 文件服务未连接。可人工填写译文、浏览器试听，或上传与文案匹配的真实音频。</div><input type="hidden" name="configurationId" value="${id}"><input type="hidden" name="profileId" value="${esc(profileId)}"><input type="hidden" name="page" value="${page}"><input type="hidden" name="slot" value="${slot}"><input type="hidden" name="locale" value="${locale}"><label>当前语言文案 · ${locale}<textarea name="text" rows="3" required>${esc(v.text?.[locale] || "")}</textarea></label><div class="form-grid">${field("rate", "试听语速", m.rate || 1, "number", 'min="0.5" max="2" step="0.1"')}${select("voice", "音色", [["system", "浏览器系统音色（试听）"]], "system")}${select("audioAsset", "交付音频文件", [["", "暂不关联音频文件"], ...db.assets.filter((a) => a.kind === "audio").map((a) => [a.id, a.name])], m.assetId || "")}</div>${button("speak", "试听当前文案（非生成文件）")}<label class="check"><input type="checkbox" name="confirmed">已试听所选交付音频，确认与当前文案一致</label><p>浏览器试听受系统音色影响；设备播放音量属于部署策略，不在这里修改。</p>`,
    "tts",
    "保存文案与音频关系",
  );
}
