import * as M from "./model.mjs";
import { parameterValues, PARAMETER_DEFS } from "./parameters.mjs";
export const END_NAMES = {
  gmind: "Gmind",
  deploy: "高仙部署工具",
  mobile: "掌上高仙",
};
export function brandConfigs(db, id) {
  return db.configurations.filter((c) => c.brandId === id);
}

export function createBrand(db, input) {
  M.allow(db, "edit");
  const base = db.standards.find(
    (b) => b.id === input.baselineId && b.status === "published",
  );
  if (!base) throw Error("请选择已发布基线");
  if (input.product && input.product !== base.lineId)
    throw Error("所选基线不属于当前产品线");
  if (!input.name?.trim()) throw Error("请填写品牌名称");
  if (
    db.brandModelVersion === 1 && db.brands.some(
      (b) => b.name === input.name.trim() && b.customer === (input.customer?.trim() || input.name.trim()),
    )
  )
    throw Error("此客户已有同名品牌，请打开现有品牌配置");
  const locales = input.locales?.length ? input.locales : ["zh-Hans"];
  if (locales.some((l) => !db.locales.some((x) => x.id === l)))
    throw Error("语言不支持");
  const b = {
    id: M.uid("BRAND"),
    name: input.name.trim(),
    customer: input.customer?.trim() || input.name.trim(),
    agent: input.agent?.trim() || "直营",
    baselineId: base.id,
    lineId: base.lineId,
    locales,
    scenes: [],
    created: M.now(),
  };
  db.brands.push(b);
  if (db.brandModelVersion === 1) ensureBrandEnds(db, b);
  else for (const end of base.ends) createScope(db, b, end, null);
  M.audit(db, "创建品牌方案", b.id, base.id);
  return b;
}
export function ensureBrandEnds(db, brand) {
  let changed = false;
  const originalOrder = new Map(db.configurations.map((config, index) => [config.id, index]));
  const primary = db.standards.find(item => item.id === brand.baselineId);
  const existingEnds = brandConfigs(db, brand.id).map(config => config.end);
  for (const end of new Set([...(primary?.ends || []), ...existingEnds])) {
    const existing = brandConfigs(db, brand.id).find(config => config.end === end && !config.sceneId);
    const base = db.standards.find(item => item.id === brand.baselineId && item.ends?.includes(end))
      || db.standards.find(item => item.id === existing?.standardId)
      || db.standards.find(item => item.status === "published" && item.ends?.includes(end));
    if (!base) continue;
    if (!existing) {
      createScope(db, brand, end, null, base.id);
      changed = true;
    }
    for (const scene of brand.scenes) {
      if (brandConfigs(db, brand.id).some(config => config.end === end && config.sceneId === scene.id)) continue;
      createScope(db, brand, end, scene, existing?.standardId || base.id);
      changed = true;
    }
  }
  if (changed) db.configurations.sort((a, b) =>
    (originalOrder.get(a.id) ?? Infinity) - (originalOrder.get(b.id) ?? Infinity));
  return changed;
}

export function removeUnusedCrossLineConfigs(db, brand) {
  const primary = db.standards.find(item => item.id === brand.baselineId);
  if (!primary) return false;
  const byEnd = new Map();
  for (const config of brandConfigs(db, brand.id)) {
    if (primary.ends.includes(config.end)) continue;
    if (!byEnd.has(config.end)) byEnd.set(config.end, []);
    byEnd.get(config.end).push(config);
  }
  function hasWork(config) {
    const own = db.profiles.find(profile => profile.id === config.customerProfileId);
    return !own || own.revision > 1 || own.history?.length ||
      [own.overrides, own.audioOverrides, config.media].some(value =>
        Object.keys(value || {}).length > 0) ||
      config.history?.length ||
      [db.sites, db.tasks, db.snapshots, db.configReleases].some(items =>
        items?.some(item => item.configurationId === config.id)) ||
      db.audit.some(event => event.object === config.id && event.action !== "创建定制配置");
  }
  const remove = new Set([...byEnd.values()].filter(items => !items.some(hasWork))
    .flatMap(items => items.map(item => item.id)));
  if (!remove.size) return false;
  db.configurations = db.configurations.filter(item => !remove.has(item.id));
  return true;
}

function createScope(db, b, end, scene, baselineId = b.baselineId) {
  const c = M.createConfiguration(db, {
    name: b.name + " / " + (scene?.name || "品牌通用"),
    customer: b.customer,
    agent: b.agent,
    end,
    scene: scene?.name || "品牌通用",
    locales: b.locales,
    standardId: baselineId,
  });
  const own = db.profiles.find((p) => p.id === c.customerProfileId);
  own.type = scene ? "scene" : "brand";
  own.name = scene?.name || "品牌通用";
  own.scopeId = b.id + "/" + (scene?.id || "common") + "/" + end;
  own.brandId = b.id;
  own.parameters = {};
  own.overrides = {};
  c.brandId = b.id;
  c.sceneId = scene?.id || null;
  c.standardId = baselineId;
  c.profileIds = scene
    ? [
        brandConfigs(db, b.id).find((x) => x.end === end && !x.sceneId)
          .customerProfileId,
        own.id,
      ]
    : [own.id];
  c.brandProfileId = c.profileIds[0];
  if (!c.locales.includes("zh-Hans"))
    own.parameters.defaultLocale = { value: c.locales[0], policy: "preserve" };
  c.created = M.now();
  return c;
}
export function copyScene(db, brandId, sourceSceneId, name) {
  M.allow(db, "edit");
  const brand = db.brands.find((b) => b.id === brandId);
  const source = brand?.scenes.find((s) => s.id === sourceSceneId);
  if (!brand || !source) throw Error("请选择要复制的场景");
  const scene = createScene(db, brandId, name);
  const ends = brandConfigs(db, brand.id).filter(c => !c.sceneId).map(c => c.end);
  for (const end of ends) {
    const from = db.configurations.find(
      (c) => c.brandId === brandId && c.sceneId === source.id && c.end === end,
    );
    const to = db.configurations.find(
      (c) => c.brandId === brandId && c.sceneId === scene.id && c.end === end,
    );
    if (!from || !to) continue;
    const a = db.profiles.find((p) => p.id === from.customerProfileId);
    const b = db.profiles.find((p) => p.id === to.customerProfileId);
    if (!a || !b) continue;
    b.overrides = M.clone(a.overrides || {});
    b.parameters = M.clone(a.parameters || {});
    b.audioOverrides = M.clone(a.audioOverrides || {});
  }
  M.audit(db, "复制品牌场景", brandId, `${source.name} → ${scene.name}`);
  return scene;
}
export function createScene(db, brandId, name) {
  M.allow(db, "edit");
  const b = db.brands.find((b) => b.id === brandId);
  if (!b || !name?.trim()) throw Error("请填写场景名称");
  if (b.scenes.some((s) => s.name === name.trim())) throw Error("场景已存在");
  const scene = { id: M.uid("SCENE"), name: name.trim() };
  b.scenes.push(scene);
  for (const config of brandConfigs(db, b.id).filter(c => !c.sceneId))
    createScope(db, b, config.end, scene, config.standardId);
  M.audit(db, "创建品牌场景", brandId, scene.name);
  return scene;
}
function initializeBaselineCatalog(db) {
  let changed = false;
  const robot = db.standards.find((base) => base.id === "STD-1");
  const app = db.standards.find((base) => base.id === "BASE-APP-1");
  if (robot && robot.name !== "A6-6") {
    robot.name = "A6-6";
    changed = true;
  }
  if (robot && !db.standards.some((base) => base.id === "BASE-A6-7")) {
    db.standards.splice(db.standards.indexOf(robot) + 1, 0, {
      ...M.clone(robot),
      id: "BASE-A6-7",
      name: "A6-7",
      version: (robot.version || 1) + 1,
    });
    changed = true;
  }
  if (app && app.name !== "掌上高仙基线 V2.0") {
    app.name = "掌上高仙基线 V2.0";
    changed = true;
  }
  for (const base of db.standards) {
    if (base.status !== "published" || base.assetRevisions) continue;
    const ids = new Set(Object.values(base.pages).filter(page => base.ends.includes(page.end))
      .flatMap(page => page.slots.map(slot => slot.asset).filter(Boolean)));
    base.assetRevisions = Object.fromEntries(db.assets.filter(asset => ids.has(asset.id))
      .map(asset => [asset.id, asset.revision]));
    changed = true;
  }
  return changed;
}

export function initializeBrands(db) {
  if (db.brandModelVersion === 1) {
    let changed = false;
    if (!db.brands.some((b) => b.systemBrand === true || b.name.toLowerCase() === "gaussian")) {
      const previousActor = db.settings.actor;
      db.settings.actor = "lead";
      const baseline = db.standards.find((s) => s.lineId === "robot" && s.status === "published");
      if (baseline) {
        const brand = createBrand(db, { name: "Gaussian", customer: "Gaussian", agent: "直营", baselineId: baseline.id, locales: db.locales.map((l) => l.id) });
        brand.systemBrand = true;
        changed = true;
      }
      db.settings.actor = previousActor;
    }
    const official = db.brands.find(b => b.systemBrand) ||
      db.brands.find(b => ["gaussian", "高仙"].includes(b.name.toLowerCase()));
    if (official && (!official.systemBrand || official.name !== "高仙")) {
      official.systemBrand = true;
      official.name = "高仙";
      for (const config of brandConfigs(db, official.id))
        config.name = "高仙 / " + (config.sceneId ? config.scene : "品牌通用");
      changed = true;
    }
    for (const base of db.standards)
      if (!base.compatibility) {
        base.compatibility = db.groups
          .filter((g) => base.ends.includes(g.end))
          .map((g) => ({
            groupId: g.id,
            versions: [...g.versions],
            models: [...g.models],
          }));
        changed = true;
      }
    return initializeBaselineCatalog(db) || changed;
  }
  const originalActor = db.settings.actor;
  db.settings.actor = "lead";
  db.brands = [];
  for (const s of db.standards) {
    s.lineId = "robot";
    s.status = "published";
    s.ends = ["gmind", "deploy"];
    s.parameters = {};
  }
  const source = db.standards[0];
  if (!db.standards.some((s) => s.id === "BASE-APP-1"))
    db.standards.push({
      ...M.clone(source),
      id: "BASE-APP-1",
      name: "掌上高仙基线 1.0",
      lineId: "app",
      ends: ["mobile"],
    });
  db.standards.find((s) => s.id === source.id).name =
    "机器人与部署工具基线 1.0";
  for (const base of db.standards)
    base.compatibility = db.groups
      .filter((g) => base.ends.includes(g.end))
      .map((g) => ({
        groupId: g.id,
        versions: [...g.versions],
        models: [...g.models],
      }));
  const existing = [...db.configurations];
  const groups = new Map();
  for (const c of existing) {
    const key =
      (c.brandProfileId || c.customerOrgId || c.id) +
      "/" +
      (c.end === "mobile" ? "app" : "robot");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(c);
  }
  for (const list of groups.values()) {
    const first = list[0],
      base =
        first.end === "mobile"
          ? db.standards.find((s) => s.id === "BASE-APP-1")
          : db.standards.find((s) => s.id === first.standardId) || source;
    const b = createBrand(db, {
      name:
        db.profiles.find((p) => p.id === first.brandProfileId)?.name ||
        first.customer,
      customer: first.customer,
      agent: first.agent,
      baselineId: base.id,
      locales: [...new Set(list.flatMap((c) => c.locales))],
    });
    for (const c of list) {
      const pages = M.resolved(db, c.id);
      const scene = { id: M.uid("SCENE"), name: c.scene };
      b.scenes.push(scene);
      const common = brandConfigs(db, b.id).find(
        (x) => x.end === c.end && !x.sceneId,
      );
      const own = {
        id: M.uid("PROFILE"),
        type: "scene",
        name: scene.name,
        scopeId: b.id + "/" + scene.id + "/" + c.end,
        brandId: b.id,
        revision: 1,
        overrides: {},
        parameters: {},
        history: [],
      };
      const baseline = base.pages;
      for (const [pid, page] of Object.entries(pages))
        for (const slot of page.slots) {
          const old = baseline[pid]?.slots.find((x) => x.id === slot.id);
          if (old && JSON.stringify(old) !== JSON.stringify(slot))
            own.overrides[M.keyFor(pid, slot.id)] = M.clone(slot);
        }
      db.profiles.push(own);
      c.brandId = b.id;
      c.sceneId = scene.id;
      c.standardId = base.id;
      c.customerProfileId = own.id;
      c.profileIds = [common.customerProfileId, own.id];
      c.brandProfileId = common.customerProfileId;
      for (const end of base.ends.filter((e) => e !== c.end))
        createScope(db, b, end, scene);
    }
  }
  for (const t of db.tasks) t.stale = true;
  const order = new Map(existing.map((c, i) => [c.id, i]));
  db.brandModelVersion = 1;
  const ownBase = db.standards.find((s) => s.lineId === "robot" && s.status === "published");
  if (ownBase && !db.brands.some((b) => b.name.toLowerCase() === "gaussian")) {
    const ownBrand = createBrand(db, { name: "高仙", customer: "Gaussian", agent: "直营", baselineId: ownBase.id, locales: db.locales.map((l) => l.id) });
    ownBrand.systemBrand = true;
  }
  db.configurations.sort(
    (a, b) => (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999),
  );
  db.settings.actor = originalActor;
  initializeBaselineCatalog(db);
  return true;
}
export function setParameter(
  db,
  id,
  key,
  value,
  policy = "preserve",
  restore = false,
) {
  M.allow(db, "edit");
  const c = M.configuration(db, id),
    def = PARAMETER_DEFS.find((d) => d.key === key && d.ends.includes(c.end));
  if (!def) throw Error("此端不支持该参数");
  if (!["preserve", "enforce"].includes(policy)) throw Error("参数策略无效");
  const p = db.profiles.find((p) => p.id === c.customerProfileId);
  p.parameters ||= {};
  const before = M.clone(p.parameters[key] ?? null);
  if (restore) delete p.parameters[key];
  else {
    const v = def.type === "number" ? Number(value) : value;
    if (
      def.type === "number" &&
      (!Number.isFinite(v) || v < def.min || v > def.max)
    )
      throw Error(`请输入 ${def.min}–${def.max} ${def.unit}`);
    if (def.type === "locale" && !c.locales.includes(v))
      throw Error("请选择方案支持语言");
    p.parameters[key] = { value: v, policy };
  }
  p.revision++;
  p.history ||= [];
  p.history.unshift({
    at: M.now(),
    parameter: key,
    before,
    after: M.clone(p.parameters[key] ?? null),
  });
  for (const conf of db.configurations.filter((x) =>
    x.profileIds.includes(p.id),
  ))
    M.invalidate(db, conf.id);
  M.audit(db, "修改基础参数", id, key);
}
export function upgradeBrand(db, id, baselineId, end) {
  M.allow(db, "edit");
  const b = db.brands.find((x) => x.id === id),
    base = db.standards.find((x) => x.id === baselineId);
  if (!b || !base || base.status !== "published" || (end ? !base.ends.includes(end) : base.lineId !== b.lineId))
    throw Error("目标基线与当前产品不匹配");
  const configs = brandConfigs(db, id).filter(c => end ? c.end === end : base.ends.includes(c.end));
  for (const c of configs) {
    const old = M.resolved(db, c.id);
    for (const [pid, page] of Object.entries(old))
      for (const slot of page.slots) {
        const customized = c.profileIds.some(
          (k) =>
            db.profiles.find((p) => p.id === k)?.overrides[
              M.keyFor(pid, slot.id)
            ],
        );
        if (customized && !base.pages[pid]?.slots.some((s) => s.id === slot.id))
          throw Error("新基线移除了已定制内容位，请先处理：" + slot.label);
      }
  }
  if (!end) b.baselineId = baselineId;
  for (const c of configs) {
    c.standardId = baselineId;
    M.invalidate(db, c.id);
  }
  M.audit(db, "升级品牌基线", id, baselineId);
}
