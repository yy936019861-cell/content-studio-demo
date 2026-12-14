export const PARAMETER_DEFS = [
  {
    key: "idleTimeout",
    name: "无操作返回首页",
    type: "number",
    unit: "秒",
    min: 30,
    max: 3600,
    default: 300,
    ends: ["gmind", "deploy"],
    effect: "设备空闲后",
  },
  {
    key: "defaultLocale",
    name: "默认语言",
    type: "locale",
    default: "zh-Hans",
    ends: ["gmind", "deploy", "mobile"],
    effect: "下次进入应用",
  },
  {
    key: "mediaVolume",
    name: "媒体默认音量",
    type: "number",
    unit: "%",
    min: 0,
    max: 100,
    default: 50,
    ends: ["gmind", "deploy"],
    effect: "下次播放",
  },
  {
    key: "speechVolume",
    name: "播报默认音量",
    type: "number",
    unit: "%",
    min: 10,
    max: 100,
    default: 60,
    ends: ["gmind"],
    effect: "下次播报",
  },
];
export function parameterValues(db, id) {
  const c = db.configurations.find((c) => c.id === id);
  if (!c) throw Error("方案不存在");
  const baseline = db.standards.find((b) => b.id === c.standardId);
  const out = {};
  for (const def of PARAMETER_DEFS.filter((d) => d.ends.includes(c.end))) {
    out[def.key] = {
      value: baseline?.parameters?.[def.key]?.value ?? def.default,
      policy: "preserve",
      source: "官方基线",
      sourceId: null,
    };
    for (const pid of c.profileIds) {
      const p = db.profiles.find((p) => p.id === pid);
      if (p?.parameters?.[def.key])
        out[def.key] = {
          ...p.parameters[def.key],
          source: p.name,
          sourceId: p.id,
        };
    }
  }
  return out;
}
export function parameterErrors(db, id) {
  const c = db.configurations.find((c) => c.id === id),
    values = parameterValues(db, id);
  return Object.entries(values).flatMap(([key, p]) => {
    const d = PARAMETER_DEFS.find((d) => d.key === key);
    if (d.type === "locale" && !c.locales.includes(p.value))
      return [{ message: "默认语言不在方案支持语言中", parameter: key }];
    if (
      d.type === "number" &&
      (!Number.isFinite(p.value) || p.value < d.min || p.value > d.max)
    )
      return [{ message: d.name + "超出允许范围", parameter: key }];
    return [];
  });
}
export function effectiveParameter(config, localValue) {
  return config.policy === "enforce" || localValue === undefined
    ? config.value
    : localValue;
}
