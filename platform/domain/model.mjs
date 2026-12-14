import { compatibleAsset } from "./asset-policy.mjs";
import { parameterValues } from "./parameters.mjs";
export const clone = (x) => structuredClone(x);
export const uid = (prefix) =>
  `${prefix}-${globalThis.crypto.randomUUID().slice(0, 8)}`;
export const now = () => new Date().toISOString();
export const keyFor = (page, slot) => `${page}/${slot}`;
export const ROLES = {
  editor: {
    name: "内容运营",
    edit: true,
    verify: true,
    approve: false,
    publish: false,
  },
  reviewer: {
    name: "审核者",
    edit: false,
    verify: true,
    approve: true,
    publish: true,
  },
  publisher: {
    name: "发布管理员",
    edit: false,
    verify: false,
    approve: true,
    publish: true,
  },
  implementer: {
    name: "实施顾问",
    edit: true,
    verify: true,
    approve: false,
    publish: false,
  },
  owner: {
    name: "项目负责人",
    edit: true,
    verify: true,
    approve: true,
    publish: true,
  },
};
export const MEMBERS = [
  { id: "lin", name: "林运营", role: "editor" },
  { id: "anna", name: "安妮", role: "reviewer" },
  { id: "sato", name: "佐藤 · 日本站点", role: "reviewer" },
  { id: "max", name: "Max · 德国站点", role: "reviewer" },
  { id: "impl", name: "实施顾问", role: "implementer" },
  { id: "lead", name: "项目负责人", role: "owner" },
  { id: "release", name: "发布管理员", role: "publisher" },
];
export function seed(data) {
  const pages = Object.fromEntries(
    data.templates.filter((t) => t.nativeType).map((t) => [t.id, clone(t)]),
  );
  const assets = [...data.assets, ...(data.nativeDemoAssets || [])].map(
    (a) => ({
      ...clone(a),
      id: a.id,
      revision: 1,
      origin: "示例目录",
      rights: "演示素材，仅供原型验证",
      owner: "示例内容团队",
      expiry: "2099-12-31",
      demo: true,
      history: [],
    }),
  );
  const globalLexicon = clone(data.globalLexicon || []).map((entry) => ({
    ...entry,
    revision: entry.version || 1,
    status: entry.status || "in_use",
    updated: now(),
  }));
  const audioCatalog = clone(data.audio || []).map((entry) => ({
    ...entry,
    sourceEnds: ["gmind"],
    textByModel: {},
    textVersionByModel: {},
    audioVersionByModel: {},
    audioFiles: {},
    revision: Math.max(entry.textVersion || 1, entry.audioVersion || 1),
    owner: "机器人音频团队",
    status: "in_use",
    updated: now(),
  }));
  const knowledgeDocs = clone(data.knowledgeDocs || []).map((doc) => ({
    ...doc,
    status: doc.status || "in_use",
    updated: now(),
  }));
  const robotVersions = (data.softwareBranches || []).map((x) => x.id);
  const groups = [
    {
      id: "qt-screen",
      name: "Qt 机端固定画板",
      end: "gmind",
      versions: robotVersions,
      models: clone(data.models),
      width: 1024,
      height: 600,
      confirmed: false,
    },
    {
      id: "android-screen",
      name: "Android 部署工具",
      end: "deploy",
      versions: robotVersions,
      models: clone(data.models),
      width: 1280,
      height: 800,
      confirmed: false,
    },
    {
      id: "flutter-app",
      name: "Flutter 移动端",
      end: "mobile",
      versions: ["4.6.2"],
      models: [],
      width: 390,
      height: 868,
      confirmed: false,
    },
  ];
  const organizations = [
    { id: "ORG-PARTNER-A", name: "Global Partner A", kinds: ["partner"] },
    {
      id: "ORG-CUSTOMER-BER",
      name: "Berlin Hotel",
      kinds: ["customer", "operator"],
    },
    {
      id: "ORG-CUSTOMER-TYO",
      name: "Tokyo Mall",
      kinds: ["customer", "operator"],
    },
  ];
  const organizationRelationships = [
    {
      id: "REL-PARTNER-BER",
      fromId: "ORG-PARTNER-A",
      toId: "ORG-CUSTOMER-BER",
      type: "delivery_partner",
    },
    {
      id: "REL-PARTNER-TYO",
      fromId: "ORG-PARTNER-A",
      toId: "ORG-CUSTOMER-TYO",
      type: "delivery_partner",
    },
  ];
  const baseConfigurations = [
    {
      id: "SCH-DE",
      name: "德国酒店 · 夜间服务",
      agent: "Global Partner A",
      customer: "Berlin Hotel",
      partnerOrgId: "ORG-PARTNER-A",
      customerOrgId: "ORG-CUSTOMER-BER",
      scene: "酒店",
      end: "gmind",
      locales: ["zh-Hans", "de"],
      standardId: "STD-1",
      overrides: {},
      media: {},
      updated: now(),
      history: [],
      demo: true,
    },
    {
      id: "SCH-JP",
      name: "日本商场 · 日间服务",
      agent: "Global Partner A",
      customer: "Tokyo Mall",
      partnerOrgId: "ORG-PARTNER-A",
      customerOrgId: "ORG-CUSTOMER-TYO",
      scene: "商场",
      end: "gmind",
      locales: ["zh-Hans", "ja"],
      standardId: "STD-1",
      overrides: {},
      media: {},
      updated: now(),
      history: [],
      demo: true,
    },
  ];
  const lexiconFor = (s) =>
    globalLexicon.filter(
      (x) =>
        (x.status || "in_use") !== "deprecated" &&
        (!x.sourceEnds?.length || x.sourceEnds.includes(s.end)),
    );
  const audioFor = (s) =>
    s.end === "mobile"
      ? []
      : audioCatalog.filter(
          (audio) =>
            !audio.sourceEnds?.length || audio.sourceEnds.includes(s.end),
        );
  const profiles = [
    {
      id: "PROFILE-BRAND-A",
      type: "brand",
      name: "示例品牌 A",
      scopeId: "brand-demo-a",
      revision: 1,
      overrides: {},
    },
    {
      id: "PROFILE-CUSTOMER-BER",
      type: "customer",
      name: "Berlin Hotel",
      scopeId: "Berlin Hotel",
      revision: 1,
      overrides: {},
    },
    {
      id: "PROFILE-CUSTOMER-TYO",
      type: "customer",
      name: "Tokyo Mall",
      scopeId: "Tokyo Mall",
      revision: 1,
      overrides: {},
    },
    {
      id: "PROFILE-SCENE-HOTEL",
      type: "scene",
      name: "酒店场景默认",
      scopeId: "酒店",
      revision: 1,
      overrides: {},
    },
    {
      id: "PROFILE-SCENE-MALL",
      type: "scene",
      name: "商场场景默认",
      scopeId: "商场",
      revision: 1,
      overrides: {},
    },
    {
      id: "PROFILE-LOCALE-DE",
      type: "locale",
      name: "德语地区内容",
      scopeId: "de",
      revision: 1,
      overrides: {},
    },
    {
      id: "PROFILE-LOCALE-JA",
      type: "locale",
      name: "日语地区内容",
      scopeId: "ja",
      revision: 1,
      overrides: {},
    },
  ];
  const configurations = baseConfigurations.map((s) => {
    const base = { ...s };
    delete base.overrides;
    const terms = lexiconFor(s),
      sounds = audioFor(s),
      brandProfileId = "PROFILE-BRAND-A",
      customerProfileId =
        s.customer === "Berlin Hotel"
          ? "PROFILE-CUSTOMER-BER"
          : "PROFILE-CUSTOMER-TYO",
      sceneProfileId =
        s.scene === "酒店" ? "PROFILE-SCENE-HOTEL" : "PROFILE-SCENE-MALL",
      localeProfileId = s.locales.includes("de")
        ? "PROFILE-LOCALE-DE"
        : "PROFILE-LOCALE-JA";
    return {
      ...base,
      profileIds: [
        brandProfileId,
        customerProfileId,
        sceneProfileId,
        localeProfileId,
      ],
      brandProfileId,
      customerProfileId,
      lexiconSnapshot: {
        globalVersion: Math.max(1, ...terms.map((x) => x.revision || 1)),
        entries: clone(terms),
      },
      audioSnapshot: {
        globalVersion: Math.max(1, ...sounds.map((x) => x.revision || 1)),
        entries: clone(sounds),
      },
    };
  });
  return {
    schema: 3,
    revision: 0,
    locales: clone(data.locales || []),
    softwareBranches: clone(data.softwareBranches || []),
    assets,
    organizations,
    organizationRelationships,
    globalLexicon,
    audioCatalog,
    knowledgeDocs,
    standards: [
      { id: "STD-1", name: "标准内容 1.0", version: 1, pages, created: now() },
    ],
    profiles,
    configurations,
    groups,
    sites: [
      {
        id: "BER",
        name: "柏林酒店",
        customer: "Berlin Hotel",
        agent: "Global Partner A",
        partnerOrgId: "ORG-PARTNER-A",
        customerOrgId: "ORG-CUSTOMER-BER",
        zone: "Europe/Berlin",
        group: "qt-screen",
        model: "S",
        clientBuild: "master",
        configurationId: "SCH-DE",
        devices: ["DE-DEMO-01", "DE-DEMO-02"],
        current: null,
      },
      {
        id: "TYO",
        name: "东京商场",
        customer: "Tokyo Mall",
        agent: "Global Partner A",
        partnerOrgId: "ORG-PARTNER-A",
        customerOrgId: "ORG-CUSTOMER-TYO",
        zone: "Asia/Tokyo",
        group: "qt-screen",
        model: "S",
        clientBuild: "master",
        configurationId: "SCH-JP",
        devices: ["JP-DEMO-01", "JP-DEMO-02"],
        current: null,
      },
    ],
    snapshots: [],
    tasks: [],
    plans: [],
    audit: [],
    imports: [],
    settings: { actor: "lead", operatorZone: "Asia/Shanghai" },
  };
}
export function actor(db) {
  return MEMBERS.find((m) => m.id === db.settings.actor) || MEMBERS[0];
}
export function allow(db, permission) {
  if (!ROLES[actor(db).role][permission])
    throw Error("当前演示角色没有此操作权限");
}
export function audit(db, action, object, detail = "") {
  db.audit.unshift({
    id: uid("EVT"),
    at: now(),
    actor: actor(db).name,
    action,
    object,
    detail,
  });
}
export const PROFILE_RANK = {
  brand: 10,
  customer: 20,
  scene: 30,
  locale: 40,
  site: 50,
  legacy: 45,
};
export function configuration(db, id) {
  const config = (db.configurations || db.schemes || []).find(
    (x) => x.id === id,
  );
  if (!config) throw Error("定制配置不存在");
  return config;
}
// Compatibility alias for existing integrations; new code should use configuration().
export const scheme = configuration;
export function resolveConfiguration(db, id) {
  const s = configuration(db, id),
    base = db.standards.find((b) => b.id === s.standardId);
  if (!base) throw Error("标准版本不存在");
  const pages = clone(base.pages);
  const provenance = {};
  const conflicts = [];
  const stack = (s.profileIds || [])
    .map((profileId, index) => ({
      profile: db.profiles?.find((profile) => profile.id === profileId),
      index,
    }))
    .filter((entry) => entry.profile)
    .sort(
      (a, b) =>
        (PROFILE_RANK[a.profile.type] ?? 100) -
          (PROFILE_RANK[b.profile.type] ?? 100) || a.index - b.index,
    );
  for (const [pid, p] of Object.entries(pages)) {
    if (p.end !== s.end) {
      delete pages[pid];
      continue;
    }
    p.slots = p.slots.map((slot) => {
      const key = keyFor(pid, slot.id);
      let value = slot;
      provenance[key] = {};
      if (base.id !== "candidate-only" && !value.asset && ["image", "icon", "mode", "audio", "video"].includes(slot.kind)) {
        const defaults = db.assets.filter(asset => !asset.brandId &&
          asset.endScope === s.end && asset.defaultSlot === key &&
          asset.reviewStatus === "approved" && compatibleAsset(slot, asset, s, base));
        const layers = [defaults.filter(asset => !asset.seriesScope),
          defaults.filter(asset => asset.seriesScope === base.lineId)];
        for (const candidates of layers) {
          if (candidates.length > 1)
            conflicts.push({ key, field: "asset", profiles: candidates.map(asset => asset.name) });
          if (candidates.length === 1) {
            const asset = candidates[0];
            value = { ...value, asset: asset.id };
            provenance[key].asset = { name: asset.seriesScope ? "产品系列" : "全局公共", value: asset.id };
          }
        }
      }
      for (const { profile } of stack) {
        const patch = profile.overrides?.[key];
        if (!patch) continue;
        value = { ...value };
        for (const [field, next] of Object.entries(patch)) {
          if (field === "text") {
            value.text = { ...value.text };
            for (const [locale, text] of Object.entries(next || {})) {
              const path = `text.${locale}`;
              const previous = provenance[key][path];
              if (
                previous?.rank === PROFILE_RANK[profile.type] &&
                previous.value !== text
              )
                conflicts.push({
                  key,
                  field: path,
                  profiles: [previous.profileId, profile.id],
                });
              value.text[locale] = text;
              provenance[key][path] = {
                profileId: profile.id,
                name: profile.name,
                type: profile.type,
                rank: PROFILE_RANK[profile.type],
                value: text,
              };
            }
            continue;
          }
          const previous = provenance[key][field];
          if (
            previous?.rank === PROFILE_RANK[profile.type] &&
            JSON.stringify(previous.value) !== JSON.stringify(next)
          )
            conflicts.push({
              key,
              field,
              profiles: [previous.profileId, profile.id],
            });
          value[field] = clone(next);
          provenance[key][field] = {
            profileId: profile.id,
            name: profile.name,
            type: profile.type,
            rank: PROFILE_RANK[profile.type],
            value: clone(next),
          };
        }
      }
      return value;
    });
  }
  return {
    pages,
    provenance,
    conflicts,
    stack: stack.map(({ profile }) => profile),
  };
}
export function resolved(db, id) {
  return resolveConfiguration(db, id).pages;
}
function applicableLexicon(db, s) {
  return (db.globalLexicon || []).filter(
    (x) =>
      (x.status || "in_use") !== "deprecated" &&
      (!x.sourceEnds?.length || x.sourceEnds.includes(s.end)),
  );
}
function applicableAudio(db, s) {
  return s.end === "mobile"
    ? []
    : (db.audioCatalog || [])
        .filter((a) => !a.sourceEnds?.length || a.sourceEnds.includes(s.end))
        .map((a) => clone(a));
}
export function targetForConfiguration(db, id, targetId = "") {
  const config = configuration(db, id);
  if (targetId) {
    const target = db.sites.find(
      (site) => site.id === targetId && site.configurationId === id,
    );
    if (!target) throw Error("部署目标不存在或未使用此配置");
    return target;
  }
  return (
    db.sites.find((site) => site.configurationId === id) || {
      id: "",
      group: db.groups.find((group) => group.end === config.end)?.id || "",
      model:
        db.groups.find((group) => group.end === config.end)?.models?.[0] ||
        null,
      clientBuild: "",
    }
  );
}
export function audioSnapshotFor(db, id, targetId = "") {
  const config = configuration(db, id),
    target = targetForConfiguration(db, id, targetId),
    model = target.model;
  if (!model) return [];
  return (config.audioSnapshot?.entries || []).map((entry) => {
    const out = projectAudioEntry(entry, model);
    for (const pid of config.profileIds || []) {
      const p = db.profiles.find((p) => p.id === pid);
      for (const [locale, v] of Object.entries(
        p?.audioOverrides?.[entry.id] || {},
      )) {
        out.text[locale] = v.text;
        out.audioFiles[locale] = v.assetId;
        out.confirmations ||= {};
        out.confirmations[locale] = v.confirmed;
      }
    }
    return out;
  });
}
export function projectAudioEntry(entry, model) {
  return {
    id: entry.id,
    name: entry.name,
    scene: entry.scene,
    models: [model],
    priority: entry.priority,
    status: entry.status || "in_use",
    flag: entry.flag,
    text: { ...entry.text, ...(entry.textByModel?.[model] || {}) },
    audio: clone(entry.audio || {}),
    confirmations: clone(entry.confirmations || {}),
    audioFiles: clone(entry.audioFiles?.[model] || {}),
    confirmations: clone(entry.confirmationsByModel?.[model] || entry.confirmations || {}),
    textVersion: entry.textVersionByModel?.[model] || entry.textVersion,
    audioVersion: entry.audioVersionByModel?.[model] || entry.audioVersion,
    revision: Math.max(
      entry.textVersionByModel?.[model] || entry.textVersion || 1,
      entry.audioVersionByModel?.[model] || entry.audioVersion || 1,
    ),
  };
}
// Canonical content identity excludes activity timestamps, so a task binds to content, not UI state.
// One revision per asset ID within a configuration and its delivery snapshot.
export function configurationAssets(db, config) {
  const pins = db.standards.find(base => base.id === config.standardId)?.assetRevisions;
  if (!pins) return db.assets;
  return db.assets.map(asset => {
    const version = pins[asset.id];
    if (version == null || version === asset.revision) return asset;
    return asset.history?.find(item => item.revision === version)?.value ||
      { ...asset, revision: version, missingFile: true, demo: false, fileId: null, src: null };
  });
}

export function configurationLexicon(db, config) {
  const baseline = config.lexiconSnapshot || { entries: [] };
  const profiles = (config.profileIds || []).map(id => db.profiles.find(p => p.id === id));
  return {
    ...baseline,
    entries: baseline.entries.map(entry => {
      const patches = profiles.map(p => (p?.lexiconOverrides?.[entry.id] || p?.lexiconOverrides?.[entry.originalId])).filter(Boolean);
      return patches.length ? { ...entry, text: Object.assign({}, entry.text, ...patches), customized: true } : entry;
    }),
  };
}

export function signature(db, id, targetId = "") {
  const s = configuration(db, id),
    { pages, conflicts } = resolveConfiguration(db, id),
    target = targetForConfiguration(db, id, targetId),
    audioSnapshot = audioSnapshotFor(db, id, target.id);
  const ids = new Set([
    ...Object.values(pages).flatMap((p) =>
      p.slots.map((x) => x.asset).filter(Boolean),
    ),
    ...Object.values(s.media || {})
      .map((m) => m.assetId)
      .filter(Boolean),
    ...audioSnapshot.flatMap((entry) =>
      Object.values(entry.audioFiles || {}).filter(Boolean),
    ),
  ]);
  return JSON.stringify({
    standard: s.standardId,
    parameters: parameterValues(db, id),
    end: s.end,
    target: { group: target.group, model: target.model },
    locales: s.locales,
    pages,
    profiles: (s.profileIds || []).map((profileId) => {
      const profile = db.profiles?.find((item) => item.id === profileId);
      return profile
        ? {
            id: profile.id,
            revision: profile.revision,
            overrides: profile.overrides,
          }
        : { id: profileId, missing: true };
    }),
    conflicts,
    media: s.media,
    lexiconSnapshot: configurationLexicon(db, s),
    audioSnapshot,
    assets: configurationAssets(db, s)
      .filter((a) => ids.has(a.id))
      .map((a) => ({
        id: a.id,
        revision: a.revision,
        fileId: a.fileId,
        expiry: a.expiry,
        rights: a.rights,
        source: a.source,
        owner: a.owner,
        missingFile: a.missingFile,
      })),
  });
}
export function invalidate(db, id) {
  for (const t of db.tasks.filter(
    (t) =>
      t.configurationId === id &&
      t.signature !== signature(db, id, t.targetId || ""),
  ))
    t.stale = true;
}
export function updateSlot(db, id, page, slotId, patch, profileId = "") {
  allow(db, "edit");
  const s = scheme(db, id),
    slot = resolved(db, id)[page]?.slots.find((x) => x.id === slotId);
  if (!slot) throw Error("内容位不存在");
  if (patch.asset) {
    const a = db.assets.find((x) => x.id === patch.asset);
    if (!a || a.kind !== (slot.kind === "mode" ? "icon" : slot.kind))
      throw Error("素材类型与内容位不兼容");
  }
  const k = keyFor(page, slotId),
    targetProfile = db.profiles?.find(
      (profile) => profile.id === (profileId || s.customerProfileId),
    );
  if (
    !targetProfile ||
    !s.profileIds.includes(targetProfile.id) ||
    (s.brandId && targetProfile.id !== s.customerProfileId)
  )
    throw Error("只能修改当前范围");
  const before = clone(targetProfile.overrides[k] || {});
  targetProfile.overrides[k] = {
    ...before,
    ...patch,
    text: { ...before.text, ...patch.text },
  };
  targetProfile.revision++;
  targetProfile.updated = now();
  targetProfile.history = targetProfile.history || [];
  targetProfile.history.unshift({
    at: targetProfile.updated,
    key: k,
    before,
    after: clone(targetProfile.overrides[k]),
  });
  if (patch.text) {
    for (const m of Object.values(s.media || {}))
      if (m.page === page && m.slot === slotId) m.stale = true;
  }
  s.updated = now();
  s.history.unshift({
    at: s.updated,
    action: "修改内容位",
    key: k,
    profileId: targetProfile.id,
    before,
    after: clone(targetProfile.overrides[k]),
  });
  for (const c of db.configurations.filter((c) =>
    c.profileIds.includes(targetProfile.id),
  ))
    invalidate(db, c.id);
  audit(db, "修改定制差异", id, k);
}
export function restoreSlot(db, id, page, slotId, profileId = "") {
  allow(db, "edit");
  const s = scheme(db, id),
    k = keyFor(page, slotId),
    targetProfile = db.profiles?.find(
      (profile) => profile.id === (profileId || s.customerProfileId),
    );
  if (!targetProfile?.overrides?.[k]) throw Error("当前配置层没有此差异");
  s.history.unshift({
    at: now(),
    action: "恢复继承",
    key: k,
    profileId: targetProfile.id,
    before: clone(targetProfile.overrides[k] || {}),
  });
  delete targetProfile.overrides[k];
  targetProfile.revision++;
  targetProfile.updated = now();
  for (const m of Object.values(s.media || {}))
    if (m.page === page && m.slot === slotId) m.stale = true;
  for (const c of db.configurations.filter((c) =>
    c.profileIds.includes(targetProfile.id),
  ))
    invalidate(db, c.id);
  audit(db, "恢复标准继承", id, k);
}
function findOrCreateProfile(db, type, scopeId, name = scopeId) {
  let profile = db.profiles.find(
    (item) => item.type === type && item.scopeId === scopeId,
  );
  if (!profile) {
    profile = {
      id: uid("PROFILE"),
      type,
      scopeId,
      name,
      revision: 1,
      overrides: {},
      history: [],
      created: now(),
      updated: now(),
    };
    db.profiles.push(profile);
  }
  return profile;
}
function findOrCreateOrganization(db, name, kind) {
  let organization = db.organizations.find(
    (item) => item.name === name && item.kinds.includes(kind),
  );
  if (!organization) {
    organization = {
      id: uid("ORG"),
      name,
      kinds: [kind],
      created: now(),
    };
    db.organizations.push(organization);
  }
  return organization;
}
function ensureOrganizationRelationship(db, partner, customer) {
  if (
    !db.organizationRelationships.some(
      (item) =>
        item.fromId === partner.id &&
        item.toId === customer.id &&
        item.type === "delivery_partner",
    )
  )
    db.organizationRelationships.push({
      id: uid("REL"),
      fromId: partner.id,
      toId: customer.id,
      type: "delivery_partner",
    });
}
export function createProfile(db, { type, name, scopeId }) {
  allow(db, "edit");
  if (!PROFILE_RANK[type] || type === "legacy")
    throw Error("请选择可复用的配置层类型");
  const cleanName = String(name || "").trim(),
    cleanScope = String(scopeId || "").trim();
  if (!cleanName || !cleanScope) throw Error("请填写配置层名称与作用范围");
  if (
    db.profiles.some(
      (item) => item.type === type && item.scopeId === cleanScope,
    )
  )
    throw Error("相同类型和作用范围的配置层已存在，可直接复用");
  const profile = {
    id: uid("PROFILE"),
    type,
    name: cleanName,
    scopeId: cleanScope,
    revision: 1,
    overrides: {},
    history: [],
    created: now(),
    updated: now(),
  };
  db.profiles.push(profile);
  audit(db, "创建可复用配置层", profile.id, `${type} · ${cleanScope}`);
  return profile;
}
function configurationProfiles(db, input) {
  const profiles = [];
  const brand = input.brandProfileId
    ? db.profiles.find(
        (item) => item.id === input.brandProfileId && item.type === "brand",
      )
    : null;
  if (input.brandProfileId && !brand) throw Error("选择的品牌配置不存在");
  if (brand) profiles.push(brand);
  const customer = findOrCreateProfile(
    db,
    "customer",
    input.scopeId || uid("SCOPE"),
    input.customer,
  );
  const scene = findOrCreateProfile(
    db,
    "scene",
    uid("SCENE-SCOPE"),
    `${input.scene}场景默认`,
  );
  profiles.push(customer, scene);
  for (const locale of input.locales || [])
    profiles.push(
      findOrCreateProfile(
        db,
        "locale",
        uid("LOCALE-SCOPE"),
        `${locale}地区语言`,
      ),
    );
  return {
    profiles,
    customerProfileId: customer.id,
    brandProfileId: brand?.id || "",
  };
}
export function createConfiguration(db, input) {
  allow(db, "edit");
  const name = input.name.trim();
  if (!name || !input.customer.trim() || !input.agent.trim())
    throw Error("请填写配置名称、客户和合作伙伴");
  const legacyGroup = input.group
      ? db.groups.find((group) => group.id === input.group)
      : null,
    end = input.end || legacyGroup?.end;
  if (!end || !db.groups.some((group) => group.end === end))
    throw Error("请选择客户端内容端类型");
  if (!input.locales?.length) throw Error("请至少选择一种语言");
  const linked = configurationProfiles(db, input);
  const partner = findOrCreateOrganization(db, input.agent.trim(), "partner"),
    customer = findOrCreateOrganization(db, input.customer.trim(), "customer");
  ensureOrganizationRelationship(db, partner, customer);
  const s = {
    id: uid("SCH"),
    ...input,
    end,
    name,
    partnerOrgId: partner.id,
    customerOrgId: customer.id,
    profileIds: linked.profiles.map((profile) => profile.id),
    customerProfileId: linked.customerProfileId,
    brandProfileId: linked.brandProfileId,
    standardId:
      input.standardId ||
      db.standards.find((s) => !s.ends || s.ends.includes(end))?.id,
    media: {},
    history: [],
    updated: now(),
  };
  delete s.group;
  delete s.model;
  const terms = applicableLexicon(db, s),
    sounds = applicableAudio(db, s);
  s.lexiconSnapshot = {
    globalVersion: Math.max(1, ...terms.map((x) => x.revision || 1)),
    entries: clone(terms),
  };
  s.audioSnapshot = {
    globalVersion: Math.max(1, ...sounds.map((x) => x.revision || 1)),
    entries: clone(sounds),
  };
  db.configurations.unshift(s);
  audit(db, "创建定制配置", s.id, s.profileIds.join(" / "));
  return s;
}
export const createScheme = createConfiguration;
export function updateConfiguration(db, id, input) {
  allow(db, "edit");
  const s = scheme(db, id),
    legacyGroup = input.group
      ? db.groups.find((group) => group.id === input.group)
      : null,
    end = input.end || legacyGroup?.end || s.end;
  if (!db.groups.some((group) => group.end === end))
    throw Error("客户端内容端类型无效");
  if (!input.locales?.length) throw Error("请至少保留一种语言");
  for (const site of db.sites.filter((x) => x.configurationId === id))
    if (db.groups.find((group) => group.id === site.group)?.end !== end)
      throw Error(`站点 ${site.name} 与新内容端不兼容，请先调整站点`);
  const contextChanged = s.end !== end;
  const linked = configurationProfiles(db, input);
  const partner = findOrCreateOrganization(db, input.agent.trim(), "partner"),
    customer = findOrCreateOrganization(db, input.customer.trim(), "customer");
  ensureOrganizationRelationship(db, partner, customer);
  Object.assign(s, {
    name: input.name.trim(),
    agent: input.agent.trim(),
    customer: input.customer.trim(),
    scene: input.scene.trim(),
    end,
    partnerOrgId: partner.id,
    customerOrgId: customer.id,
    profileIds: linked.profiles.map((profile) => profile.id),
    customerProfileId: linked.customerProfileId,
    brandProfileId: linked.brandProfileId,
    locales: [...input.locales],
    updated: now(),
  });
  delete s.group;
  delete s.model;
  if (!s.name || !s.agent || !s.customer)
    throw Error("名称、客户和代理商不能为空");
  if (contextChanged) {
    const terms = applicableLexicon(db, s),
      sounds = applicableAudio(db, s);
    s.lexiconSnapshot = {
      globalVersion: Math.max(1, ...terms.map((x) => x.revision || 1)),
      entries: clone(terms),
    };
    s.audioSnapshot = {
      globalVersion: Math.max(1, ...sounds.map((x) => x.revision || 1)),
      entries: clone(sounds),
    };
  }
  invalidate(db, id);
  audit(
    db,
    "更新定制配置",
    id,
    `配置层 ${s.profileIds.length} 个 · ${s.locales.join(", ")}`,
  );
  return s;
}
export const updateSchemeSettings = updateConfiguration;
export function upgradeStandard(db, id, target) {
  allow(db, "edit");
  const s = scheme(db, id);
  if (!db.standards.some((x) => x.id === target)) throw Error("标准不存在");
  s.standardId = target;
  invalidate(db, id);
  audit(db, "升级标准，保留定制差异", id, target);
}
export function capture(db, id, targetId = "") {
  const s = scheme(db, id),
    target = targetForConfiguration(db, id, targetId),
    audioSnapshot = audioSnapshotFor(db, id, target.id),
    configSnapshot = clone(s);
  const base = db.standards.find(item => item.id === s.standardId);
  configSnapshot.baselineRelease = base && { id: base.id, version: base.version, name: base.name };
  configSnapshot.lexiconSnapshot = clone(configurationLexicon(db, s));
  configSnapshot.audioSnapshot = {
    globalVersion: s.audioSnapshot?.globalVersion || 1,
    entries: clone(audioSnapshot),
  };
  const pages = resolved(db, id);
  const ids = new Set([
    ...Object.values(pages).flatMap((p) =>
      p.slots.map((x) => x.asset).filter(Boolean),
    ),
    ...Object.values(s.media || {})
      .map((m) => m.assetId)
      .filter(Boolean),
    ...audioSnapshot.flatMap((entry) =>
      Object.values(entry.audioFiles || {}).filter(Boolean),
    ),
  ]);
  return {
    id: uid("SNAP"),
    configurationId: id,
    targetId: target.id || "",
    signature: signature(db, id, target.id || ""),
    created: now(),
    configuration: configSnapshot,
    parameters: parameterValues(db, id),
    target: clone(target),
    audioSnapshot: clone(audioSnapshot),
    pages,
    assets: clone(configurationAssets(db, s).filter((a) => ids.has(a.id)).map(({ history, ...asset }) => asset)),
    media: clone(s.media),
  };
}
