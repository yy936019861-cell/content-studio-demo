import { migrateLexiconScopes } from "../domain/lexicon-scope.mjs";
import { migrateReleases } from "../domain/config-releases.mjs";
import { initializeBrands, ensureBrandEnds, removeUnusedCrossLineConfigs } from "../domain/brands.mjs";
import { clone, seed, uid, now } from "../domain/model.mjs";
import { installDemoWorkspace } from "./demo-workspace.mjs";
import { installDemoDelivery } from "./demo-delivery.mjs";
export const STORAGE_KEY = "content-studio-platform-v1";

function uniqueProfile(db, type, scopeId, name = scopeId) {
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

function uniqueOrganization(db, name, kind) {
  let organization = db.organizations.find(
    (item) => item.name === name && item.kinds?.includes(kind),
  );
  if (!organization) {
    organization = { id: uid("ORG"), name, kinds: [kind], created: now() };
    db.organizations.push(organization);
  }
  return organization;
}

function connectPartner(db, partner, customer) {
  db.organizationRelationships ||= [];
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

function migrateV1(db, defaults) {
  const oldConfigurations = db.configurations || db.schemes || [];
  db.profiles = db.profiles || clone(defaults.profiles);
  db.organizations = db.organizations || clone(defaults.organizations);
  db.organizationRelationships =
    db.organizationRelationships || clone(defaults.organizationRelationships);
  db.configurations = oldConfigurations.map((old) => {
    const seeded = defaults.configurations.find((item) => item.id === old.id);
    let profileIds = seeded ? [...seeded.profileIds] : [];
    let customerProfileId = seeded?.customerProfileId || "";
    let brandProfileId = seeded?.brandProfileId || "";

    if (!seeded) {
      const customer = uniqueProfile(
        db,
        "customer",
        old.customer,
        old.customer,
      );
      const scene = uniqueProfile(
        db,
        "scene",
        old.scene,
        `${old.scene}场景默认`,
      );
      const localeProfiles = (old.locales || []).map((locale) =>
        uniqueProfile(db, "locale", locale, `${locale}地区语言`),
      );
      profileIds = [customer.id, scene.id, ...localeProfiles.map((p) => p.id)];
      customerProfileId = customer.id;
    }

    if (Object.keys(old.overrides || {}).length) {
      const legacy = {
        id: `PROFILE-LEGACY-${old.id}`,
        type: "legacy",
        name: `${old.name} · 原方案差异`,
        scopeId: old.id,
        revision: 1,
        overrides: clone(old.overrides),
        history: [],
        created: old.updated || now(),
        updated: old.updated || now(),
        migratedFrom: old.id,
      };
      db.profiles.push(legacy);
      profileIds.push(legacy.id);
    }

    const config = {
      ...old,
      profileIds,
      customerProfileId,
      brandProfileId,
    };
    config.end =
      config.end || db.groups.find((group) => group.id === old.group)?.end;
    const partner = uniqueOrganization(
        db,
        old.agent || "Unknown partner",
        "partner",
      ),
      customer = uniqueOrganization(
        db,
        old.customer || "Unknown customer",
        "customer",
      );
    config.partnerOrgId = config.partnerOrgId || partner.id;
    config.customerOrgId = config.customerOrgId || customer.id;
    connectPartner(db, partner, customer);
    delete config.overrides;
    delete config.group;
    delete config.model;
    delete config.softwareBranch;
    delete config.softwareBranchKind;
    return config;
  });
  delete db.schemes;

  for (const site of db.sites || []) {
    if (!site.configurationId && site.schemeId) {
      site.configurationId = site.schemeId;
      delete site.schemeId;
    }
    const config = db.configurations.find(
      (item) => item.id === site.configurationId,
    );
    if (config) {
      site.partnerOrgId = site.partnerOrgId || config.partnerOrgId;
      site.customerOrgId = site.customerOrgId || config.customerOrgId;
    }
    if (!site.clientBuild) {
      site.clientBuild =
        db.groups.find((group) => group.id === site.group)?.versions?.[0] || "";
    }
  }
  for (const task of db.tasks || []) {
    if (!task.configurationId && task.schemeId) {
      task.configurationId = task.schemeId;
      delete task.schemeId;
      task.stale = true;
    }
  }
  for (const snapshot of db.snapshots || []) {
    if (!snapshot.configurationId && snapshot.schemeId) {
      snapshot.configurationId = snapshot.schemeId;
      delete snapshot.schemeId;
    }
    if (!snapshot.configuration && snapshot.scheme) {
      snapshot.configuration = snapshot.scheme;
      delete snapshot.scheme;
    }
  }
  for (const plan of db.plans || []) {
    if (!plan.configurationIds && plan.schemeIds) {
      plan.configurationIds = plan.schemeIds;
      delete plan.schemeIds;
    }
  }
  db.schema = 3;
}

function migrateV2(db, defaults) {
  db.organizations ||= clone(defaults.organizations);
  db.organizationRelationships ||= clone(defaults.organizationRelationships);
  db.profiles ||= clone(defaults.profiles);
  for (const config of db.configurations || []) {
    const oldGroup = db.groups.find((group) => group.id === config.group);
    config.end ||= oldGroup?.end;
    delete config.group;
    delete config.model;
    delete config.softwareBranch;
    delete config.softwareBranchKind;
    if (!config.end) throw Error(`配置 ${config.name} 缺少内容端类型`);
    if (!config.partnerOrgId || !config.customerOrgId) {
      const partner = uniqueOrganization(
          db,
          config.agent || "Unknown partner",
          "partner",
        ),
        customer = uniqueOrganization(
          db,
          config.customer || "Unknown customer",
          "customer",
        );
      config.partnerOrgId ||= partner.id;
      config.customerOrgId ||= customer.id;
      connectPartner(db, partner, customer);
    }
  }
  for (const site of db.sites || []) {
    const config = db.configurations.find(
      (item) => item.id === site.configurationId,
    );
    if (config) {
      site.partnerOrgId ||= config.partnerOrgId;
      site.customerOrgId ||= config.customerOrgId;
    }
    if (!site.clientBuild)
      site.clientBuild =
        db.groups.find((group) => group.id === site.group)?.versions?.[0] || "";
  }
  for (const task of db.tasks || []) task.stale = true;
  for (const snapshot of db.snapshots || []) {
    if (snapshot.configuration) {
      delete snapshot.configuration.group;
      delete snapshot.configuration.model;
      delete snapshot.configuration.softwareBranch;
    }
    snapshot.target ||= clone(
      db.sites.find(
        (site) => site.configurationId === snapshot.configurationId,
      ) || {},
    );
  }
  db.schema = 3;
}

export function createRepository(storage, data) {
  let raw = storage.getItem(STORAGE_KEY),
    db = raw ? JSON.parse(raw) : seed(data);
  if (![1, 2, 3].includes(db.schema)) throw Error("不支持的数据版本");
  const defaults = seed(data);
  let migrated = false;
  if (db.schema === 1 || !db.configurations) {
    migrateV1(db, defaults);
    migrated = true;
  } else if (db.schema === 2) {
    migrateV2(db, defaults);
    migrated = true;
  }
  const initialize = (key, value) => {
    if (db[key] === undefined || db[key] === null) {
      db[key] = clone(value);
      migrated = true;
    }
  };
  for (const key of [
    "locales",
    "softwareBranches",
    "globalLexicon",
    "audioCatalog",
    "knowledgeDocs",
    "profiles",
    "organizations",
    "organizationRelationships",
  ])
    initialize(key, defaults[key]);

  for (const group of db.groups || []) {
    const source = defaults.groups.find((item) => item.id === group.id);
    if (group.end !== "mobile" && source) {
      const versions = new Set([...(group.versions || []), ...source.versions]);
      if (versions.size !== (group.versions || []).length) {
        group.versions = [...versions];
        migrated = true;
      }
    }
  }
  for (const site of db.sites || []) {
    if (!site.clientBuild) {
      site.clientBuild =
        db.groups.find((group) => group.id === site.group)?.versions?.[0] || "";
      migrated = true;
    }
  }
  for (const config of db.configurations || []) {
    if (!config.end)
      config.end = db.groups.find((group) => group.id === config.group)?.end;
    delete config.group;
    delete config.model;
    delete config.softwareBranch;
    delete config.softwareBranchKind;
    if (!Array.isArray(config.profileIds)) {
      config.profileIds = [];
      migrated = true;
    }
    if (!config.partnerOrgId || !config.customerOrgId) {
      const partner = uniqueOrganization(
          db,
          config.agent || "Unknown partner",
          "partner",
        ),
        customer = uniqueOrganization(
          db,
          config.customer || "Unknown customer",
          "customer",
        );
      config.partnerOrgId ||= partner.id;
      config.customerOrgId ||= customer.id;
      connectPartner(db, partner, customer);
      migrated = true;
    }
    if (!config.customerProfileId) {
      const customer = uniqueProfile(
        db,
        "customer",
        config.customer,
        config.customer,
      );
      const scene = uniqueProfile(
        db,
        "scene",
        config.scene,
        `${config.scene}场景默认`,
      );
      config.customerProfileId = customer.id;
      config.profileIds.push(customer.id, scene.id);
      for (const locale of config.locales || [])
        config.profileIds.push(
          uniqueProfile(db, "locale", locale, `${locale}地区语言`).id,
        );
      config.profileIds = [...new Set(config.profileIds)];
      migrated = true;
    }
    if (!config.lexiconSnapshot) {
      const entries = (db.globalLexicon || defaults.globalLexicon).filter(
        (item) =>
          (item.status || "in_use") !== "deprecated" &&
          (!item.sourceEnds?.length || item.sourceEnds.includes(config.end)) &&
          (!item.models?.length ||
            !config.model ||
            item.models.includes(config.model)),
      );
      config.lexiconSnapshot = {
        globalVersion: Math.max(
          1,
          ...entries.map((item) => item.revision || 1),
        ),
        entries: clone(entries),
      };
      migrated = true;
    }
    if (!config.audioSnapshot) {
      const entries =
        config.end === "mobile"
          ? []
          : (db.audioCatalog || defaults.audioCatalog)
              .filter(
                (item) => !config.model || item.models?.includes(config.model),
              )
              .map((item) => ({
                id: item.id,
                name: item.name,
                scene: item.scene,
                models: [config.model],
                priority: item.priority,
                status: item.status || "in_use",
                flag: item.flag,
                text: {
                  ...item.text,
                  ...(item.textByModel?.[config.model] || {}),
                },
                audio: clone(item.audio || {}),
                audioFiles: clone(item.audioFiles?.[config.model] || {}),
                textVersion:
                  item.textVersionByModel?.[config.model] || item.textVersion,
                audioVersion:
                  item.audioVersionByModel?.[config.model] || item.audioVersion,
                revision: Math.max(
                  item.textVersionByModel?.[config.model] ||
                    item.textVersion ||
                    1,
                  item.audioVersionByModel?.[config.model] ||
                    item.audioVersion ||
                    1,
                ),
              }));
      config.audioSnapshot = {
        globalVersion: Math.max(
          1,
          ...entries.map((item) => item.revision || 1),
        ),
        entries,
      };
      migrated = true;
    }
  }
  if (migrated) {
    for (const task of db.tasks || []) task.stale = true;
  }
  db.schema = 3;
  if (initializeBrands(db)) migrated = true;
  if (migrateReleases(db)) migrated = true;
  if (migrateLexiconScopes(db)) migrated = true;
  if (!db.productLineScopeVersion) {
    for (const brand of db.brands) removeUnusedCrossLineConfigs(db, brand);
    db.productLineScopeVersion = 1;
    migrated = true;
  }
  const originalActor = db.settings.actor;
  db.settings.actor = "lead";
  try {
    for (const brand of db.brands) if (ensureBrandEnds(db, brand)) migrated = true;
  } finally {
    db.settings.actor = originalActor;
  }
  if (installDemoWorkspace(db)) migrated = true;
  if (installDemoDelivery(db)) migrated = true;
  if (!raw || migrated) storage.setItem(STORAGE_KEY, JSON.stringify(db));

  return {
    get: () => db,
    transact(fn) {
      const current = storage.getItem(STORAGE_KEY);
      if (current && JSON.parse(current).revision !== db.revision)
        throw Error("另一标签页已修改内容，请刷新后继续");
      const next = clone(db),
        result = fn(next);
      next.revision++;
      storage.setItem(STORAGE_KEY, JSON.stringify(next));
      db = next;
      return result;
    },
  };
}
