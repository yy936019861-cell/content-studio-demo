import { readLexiconWorkbook } from "../services/lexicon-workbook.mjs";
import { applyLexiconImport, previewLexiconImport, undoLexiconImport } from "../domain/lexicon-batch.mjs";
import { lexiconHistory, lexiconImportPreview } from "../views/lexicon-batch.mjs";
import * as media from "../services/media.mjs";
import * as M from "../domain/model.mjs";
import * as A from "../domain/assets.mjs";
import * as V from "../domain/validation.mjs";
import { submitRelease, reviewRelease } from "../domain/config-releases.mjs";
import { testSerials } from "../domain/trials.mjs";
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

export function createForms({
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
    "scheme-settings": async (fd) =>
      tx((d) =>
        M.updateConfiguration(d, fd.get("id"), {
          name: fd.get("name"),
          agent: fd.get("agent"),
          customer: fd.get("customer"),
          scene: fd.get("scene"),
          end: fd.get("end"),
          brandProfileId: fd.get("brandProfileId"),
          locales: fd.getAll("locales"),
        }),
      ),
    site: async (fd) =>
      tx((d) => {
        M.allow(d, "edit");
        const s = M.configuration(d, fd.get("configurationId")),
          group = d.groups.find((item) => item.id === fd.get("group")),
          model = group?.end === "mobile" ? null : fd.get("model");
        const devices = [
          ...new Set(
            fd
              .get("devices")
              .split(/[,，\s]+/)
              .filter(Boolean),
          ),
        ];
        if (!devices.length || !fd.get("name").trim())
          throw Error("请填写站点和设备");
        if (!group || group.end !== s.end)
          throw Error("所选客户端能力档与配置内容端不兼容");
        if (group.end !== "mobile" && !group.models.includes(model))
          throw Error("所选机型不属于客户端能力档");
        if (!group.versions.includes(fd.get("clientBuild")))
          throw Error("客户端构建不属于该能力档");
        if (d.sites.some((x) => x.devices.some((sn) => devices.includes(sn))))
          throw Error("设备已属于其他站点");
        if (d.sites.some(site => testSerials(site).some(sn => devices.includes(sn))))
          throw Error("设备已登记为测试机，请使用其他交付设备 SN");
        new Intl.DateTimeFormat("en", { timeZone: fd.get("zone") });
        d.sites.push({
          id: M.uid("SITE"),
          name: fd.get("name").trim(),
          configurationId: s.id,
          customer: s.customer,
          agent: s.agent,
          customerOrgId: s.customerOrgId,
          partnerOrgId: s.partnerOrgId,
          group: group.id,
          model,
          clientBuild: fd.get("clientBuild"),
          zone: fd.get("zone"),
          devices,
          current: null,
        });
        M.audit(d, "创建站点", s.id);
      }),

    scheme: async (fd) => {
      const s = tx((d) =>
        M.createConfiguration(d, {
          name: fd.get("name"),
          agent: fd.get("agent"),
          customer: fd.get("customer"),
          scene: fd.get("scene"),
          end: fd.get("end"),
          brandProfileId: fd.get("brandProfileId"),
          locales: fd.getAll("locales"),
        }),
      );
      go("schemes/" + s.id + "?step=scope");
    },
    profile: async (fd) => {
      const profile = tx((d) =>
        M.createProfile(d, {
          type: fd.get("type"),
          name: fd.get("name"),
          scopeId: fd.get("scopeId"),
        }),
      );
      go("schemes/profiles");
      toast(`已创建${profile.name}；将其加入配置组合后即可编辑差异`);
    },
    upload: async (fd) => {
      M.allow(db(), "edit");
      const a = await media.importAsset(
        fd.get("file"),
        Object.fromEntries(
          ["source", "owner", "rights", "expiry"].map((k) => [k, fd.get(k)]),
        ),
      );
      const end = fd.get("endScope");
      if (end && !["deploy", "gmind", "mobile"].includes(end)) throw Error("素材包不正确");
      a.endScope = end || "";
      a.reviewStatus = "draft";
      tx((d) => {
        M.allow(d, "edit");
        d.assets.unshift(a);
        M.audit(d, "上传素材", a.id);
      });
      go("assets/" + a.id);
    },
    "asset-meta": async (fd) => {
      const { assetId, ...patch } = Object.fromEntries(fd);
      tx((d) => A.updateAsset(d, assetId, patch));
    },
    "lexicon-preview-import": async (fd) => {
      M.allow(db(), "edit");
      const rows = await readLexiconWorkbook(fd.get("workbook"));
      const preview = previewLexiconImport(db(), fd.get("catalog"), rows, fd.get("note"));
      ui.lexiconImport = { rows, preview };
      ui.openAfterSubmit = () => open(lexiconImportPreview(db(), preview));
    },
    "lexicon-commit-import": async () => {
      if (!ui.lexiconImport) throw Error("请重新上传并预览文件");
      const { rows, preview } = ui.lexiconImport;
      tx(d => applyLexiconImport(d, rows, preview));
      ui.lexiconImport = null;
      ui.openAfterSubmit = () => open(lexiconHistory(db(), preview.catalog));
    },
    "lexicon-undo-import": async (fd) => {
      const id = fd.get("id");
      const catalog = db().lexiconImports?.find(item => item.id === id)?.catalog;
      tx(d => undoLexiconImport(d, id));
      ui.openAfterSubmit = () => open(lexiconHistory(db(), catalog));
    },
    "save-glossary-term": async fd => tx(d => L.saveGlossaryTerm(d, Object.fromEntries(fd))),
    "review-lexicon": async fd => tx(d => L.reviewLexiconTranslation(d, fd.get("id"),
      fd.get("locale"), Number(fd.get("revision")), fd.get("decision"), fd.get("opinion") || "")),
    "global-lexicon": async (fd, f) => {
      const entryId = f.dataset.id || fd.get("id");
      const translations = Object.fromEntries(
        [...fd.entries()]
          .filter(([key]) => key.startsWith("text::") && key !== "text::zh-Hans")
          .map(([key, value]) => [key.slice("text::".length), value]),
      );
      tx((d) =>
        L.updateGlobalLexiconTranslations(d, entryId, translations),
      );
    },
    "global-audio": async (fd, f) => {
      const entryId = f.dataset.id || fd.get("id");
      const entryModel = f.dataset.model || fd.get("model");
      const updates = Object.fromEntries(
        [...fd.keys()]
          .filter((key) => key.startsWith("text::"))
          .map((key) => key.slice("text::".length))
          .map((locale) => [
            locale,
            {
              text: fd.get(`text::${locale}`) ?? "",
              audioAssetId: fd.get(`generated::${locale}`) || fd.get(`audio::${locale}`) || undefined,
              voice: fd.get(`generated::${locale}`) ? fd.get(`voice::${locale}`) : undefined,
              confirmed: fd.has(`listen::${locale}`) ? fd.get(`listen::${locale}`) === "yes" : undefined,
            },
          ]),
      );
      tx((d) =>
        L.updateGlobalAudioEntry(d, entryId, entryModel, updates),
      );
    },
    "replace-asset": async (fd) => {
      M.allow(db(), "edit");
      const a = db().assets.find((a) => a.id === fd.get("id")),
        file = fd.get("file");
      if (file.type.split("/")[0] !== (a.kind === "icon" ? "image" : a.kind))
        throw Error("文件类型与原素材不匹配");
      const info = await media.inspect(file),
        fileId = await media.put(file);
      tx((d) =>
        A.updateAsset(d, a.id, {
          ...info,
          fileId,
          name: file.name,
          mime: file.type,
          bytes: file.size,
          demo: false,
          src: null,
          reviewStatus: "draft",
        }),
      );
    },
    "delete-asset": async (fd) => {
      throw Error("素材保留历史记录，请使用停用操作");
    },
    gain: async (fd) => {
      M.allow(db(), "edit");
      const a = await media.gainAudio(
        db().assets.find((a) => a.id === fd.get("id")),
        Number(fd.get("gain")),
      );
      tx((d) => {
        M.allow(d, "edit");
        d.assets.unshift(a);
        M.audit(d, "生成音频增益派生", a.id);
      });
      go("assets/" + a.id);
    },
    derive: async (fd) => {
      M.allow(db(), "edit");
      const a = await media.resizeImage(
        db().assets.find((a) => a.id === fd.get("id")),
        Number(fd.get("width")),
        Number(fd.get("height")),
        fd.get("fit"),
      );
      tx((d) => {
        M.allow(d, "edit");
        d.assets.unshift(a);
        M.audit(d, "生成图片派生", a.id);
      });
      go("assets/" + a.id);
    },
    slot: async (fd, f) => {
      tx((d) =>
        M.updateSlot(
          d,
          f.dataset.configuration,
          f.dataset.page,
          f.dataset.slot,
          fd.has("text")
            ? { text: { [ui.locale]: fd.get("text") } }
            : { asset: fd.get("asset") },
          f.dataset.profile,
        ),
      );
    },
    tasks: async (fd) => {
      tx((d) =>
        V.createTasks(d, fd.get("configurationId"), {
          assignee: fd.get("assignee"),
          deadline: new Date(fd.get("deadline")).toISOString(),
          devices: fd.get("devices"),
          targetId: fd.get("targetId") || "",
        }),
      );
      go("tests?scheme=" + fd.get("configurationId"));
    },
    "task-result": async (fd) =>
      tx((d) =>
        V.taskResult(d, fd.get("id"), {
          status: fd.get("status"),
          evidence: fd.get("evidence"),
        }),
      ),
    reassign: async (fd) =>
      tx((d) => V.reassign(d, fd.get("id"), fd.get("assignee"))),
    "submit-release": async (fd) => {
      tx(d => submitRelease(d, fd.get("configuration"), fd.get("site")));
      go("releases");
    },
    "rollback-selected": async fd => {
      const plan = tx(d => R.rollback(d, fd.get("id"), fd.getAll("target"), fd.get("reason") || ""));
      go("plans/" + plan.id);
    },
    "review-release": async (fd) => tx(d => reviewRelease(d, fd.get("id"), fd.get("opinion"), fd.get("decision") || "approved")),
    plan: async (fd) => {
      const devices = Object.fromEntries(db().sites.map(site => [site.id, fd.getAll("sn:" + site.id)]));
      const p = tx((d) =>
        R.createPlan(d, {
          name: fd.get("name"),
          releaseId: fd.get("releaseId"),
          devices,
          sites: Object.keys(devices).filter(id => devices[id].length),
          configurationIds: d.configurations.map((s) => s.id),
          mode: fd.get("mode"),
          start: fd.get("start"),
          end: fd.get("end"),
          silent: fd.get("silent") === "yes",
          network: fd.get("network"),
          activation: fd.get("activation"),
          notify: fd.get("notify"),
          recipients: fd.getAll("recipients"),
          confirmDevelopmentBuild: fd.has("confirmDevelopmentBuild"),
        }),
      );
      go("plans/" + p.id);
    },
    approve: async (fd) =>
      tx((d) => R.approvePlan(d, fd.get("id"), fd.get("opinion"))),
    receipt: async (fd) =>
      tx((d) =>
        R.receipt(
          d,
          fd.get("plan"),
          fd.get("batch"),
          fd.get("sn"),
          fd.get("result"),
          {
            idle: fd.has("idle"),
            confirmed: fd.has("confirmed"),
            reason: fd.get("reason"),
          },
        ),
      ),
    tts: async (fd) => {
      tx((d) => {
        const id = fd.get("configurationId"),
          page = fd.get("page"),
          slot = fd.get("slot"),
          locale = fd.get("locale"),
          profileId = fd.get("profileId"),
          assetId = fd.get("audioAsset"),
          a = d.assets.find((a) => a.id === assetId);
        if (assetId && (!a?.fileId || !fd.has("confirmed")))
          throw Error("请选择真实音频文件并确认试听结果");
        M.updateSlot(
          d,
          id,
          page,
          slot,
          { text: { [locale]: fd.get("text") } },
          profileId,
        );
        M.configuration(d, id).media[`${page}/${slot}/${locale}`] = {
          type: "tts",
          page,
          slot,
          locale,
          text: fd.get("text"),
          rate: Number(fd.get("rate")),
          assetId,
          fileId: a?.fileId || null,
          stale: false,
        };
        M.invalidate(d, id);
      });
    },
    video: async (fd) => {
      const start = Number(fd.get("start")),
        end = Number(fd.get("end"));
      if (end <= start) throw Error("片段终点必须晚于起点");
      tx((d) => {
        M.allow(d, "edit");
        const s = M.configuration(d, fd.get("configurationId"));
        s.media[`${fd.get("page")}/${fd.get("slot")}`] = {
          type: "video",
          page: fd.get("page"),
          slot: fd.get("slot"),
          start,
          end,
          width: Number(fd.get("width")),
          height: Number(fd.get("height")),
          outputId: null,
        };
        M.invalidate(d, s.id);
        M.audit(d, "保存视频处理配方", s.id);
      });
    },
    standard: async () =>
      tx((d) => {
        M.allow(d, "edit");
        const b = M.clone(d.standards.at(-1));
        b.id = M.uid("STD");
        b.version++;
        b.name = "标准内容 " + b.version + ".0";
        b.created = M.now();
        d.standards.push(b);
        M.audit(d, "创建标准修订", b.id);
      }),
    upgrade: async (fd) =>
      tx((d) => M.upgradeStandard(d, fd.get("id"), d.standards.at(-1).id)),
  };
}
