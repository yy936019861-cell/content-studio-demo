import { brandConfigs, createBrand, createScene } from "../domain/brands.mjs";
import { clone, now, updateSlot, resolved } from "../domain/model.mjs";

const examples = [
  {
    name: "云栖酒店（示例）",
    baselineId: "BASE-A6-7",
    scenes: [
      { name: "大堂日间清洁", site: "云栖酒店 · 上海旗舰店", code: "YQ-SH", zone: "Asia/Shanghai", model: "S" },
      { name: "公共区夜间清洁", site: "云栖酒店 · 杭州店", code: "YQ-HZ", zone: "Asia/Shanghai", model: "M6" },
    ],
  },
  {
    name: "海岸商场（示例）",
    baselineId: "BASE-APP-1",
    scenes: [
      { name: "商场运营", site: "海岸商场 · 深圳湾店", code: "HA-SZ", zone: "Asia/Shanghai" },
    ],
  },
];

export function installDemoWorkspace(db) {
  if (db.demoWorkspaceVersion) return false;
  const actor = db.settings.actor;
  const existingConfigs = new Set(db.configurations);
  db.settings.actor = "lead";
  try {
    for (const example of examples) {
      if (db.brands.some(brand => brand.name === example.name)) continue;
      const brand = createBrand(db, {
        name: example.name,
        baselineId: example.baselineId,
        locales: ["zh-Hans"],
      });
      brand.demo = true;
      for (const sample of example.scenes) {
        const scene = createScene(db, brand.id, sample.name);
        for (const config of brandConfigs(db, brand.id).filter(item => item.sceneId === scene.id)) {
          config.demo = true;
          const group = db.groups.find(item => item.end === config.end);
          db.sites.push({
            id: `DEMO-${sample.code}-${config.end}`,
            name: sample.site,
            customer: config.customer,
            agent: config.agent,
            partnerOrgId: config.partnerOrgId,
            customerOrgId: config.customerOrgId,
            zone: sample.zone,
            group: group.id,
            model: group.models.includes(sample.model) ? sample.model : "",
            clientBuild: group.versions[0],
            configurationId: config.id,
            devices: [1, 2].map(index => `DEMO-${sample.code}-${config.end.toUpperCase()}-0${index}`),
            current: null,
            demo: true,
          });
          if (config.end === "deploy") continue;
          const page = Object.values(resolved(db, config.id))
            .find(item => item.slots.some(slot => slot.kind === "text" && slot.text?.["zh-Hans"]));
          const slot = page?.slots.find(item => item.kind === "text" && item.text?.["zh-Hans"]);
          if (slot) updateSlot(db, config.id, page.id, slot.id, {
            text: { ...slot.text, "zh-Hans": `${slot.text["zh-Hans"]} · ${sample.name}` },
          });
        }
      }
    }
    db.configurations = [
      ...db.configurations.filter(item => existingConfigs.has(item)),
      ...db.configurations.filter(item => !existingConfigs.has(item)),
    ];
    const icon = db.assets.find(item => item.id === "ic_home");
    if (icon && !db.assets.some(item => item.id === "DEMO-HOTEL-ICON")) db.assets.push({
      ...clone(icon), id: "DEMO-HOTEL-ICON", name: "酒店大厅图标（示例）",
      endScope: "gmind", seriesScope: "robot", origin: "示例目录",
      rights: "仅供原型演示", owner: "示例内容团队", expiry: "2099-12-31", demo: true,
    });
    for (const [catalog, sourceEnds, label, english, japanese] of [
      ["terminal", ["gmind", "deploy"], "大堂清洁即将开始", "Lobby cleaning is about to start", "ロビーの清掃を開始します"],
      ["mobile", ["mobile"], "商场清洁报告已生成", "Mall cleaning report is ready", ""],
    ]) {
      const id = `DEMO-COPY-${catalog}`;
      if (!db.globalLexicon.some(item => item.id === id)) db.globalLexicon.push({
        id, catalog, sourceEnds, label, text: { "zh-Hans": label, en: english, ja: japanese },
        revision: 1, status: "in_use", updated: now(), demo: true,
      });
    }
    db.demoWorkspaceVersion = 1;
    return true;
  } finally {
    db.settings.actor = actor;
  }
}
