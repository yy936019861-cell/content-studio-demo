import * as M from "./model.mjs";
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export function previousSnapshot(db, id, targetId) {
  const site = db.sites.find(
    (s) => s.id === targetId && s.configurationId === id,
  );
  const deployed = db.snapshots.find((s) => s.id === site?.current);
  if (deployed) return { ...M.clone(deployed), initial: false };
  const clean = M.clone(db),
    c = M.configuration(clean, id);
  c.profileIds = [];
  c.media = {};
  const s = M.capture(clean, id, targetId);
  s.id = null;
  s.initial = true;
  return s;
}
export function changeList(db, id, targetId = "") {
  const after = M.capture(db, id, targetId),
    before = previousSnapshot(db, id, targetId),
    out = [];
  for (const [pid, p] of Object.entries(after.pages))
    for (const slot of p.slots) {
      const old = before.pages[pid]?.slots.find((s) => s.id === slot.id);
      const mediaKey = Object.keys(after.media || {}).filter(
        (k) => after.media[k].page === pid && after.media[k].slot === slot.id,
      );
      if (
        !same(old, slot) ||
        mediaKey.some((k) => !same(before.media?.[k], after.media[k])) ||
        (!same(
          after.assets.find((a) => a.id === slot.asset),
          before.assets.find((a) => a.id === slot.asset),
        ) &&
          slot.asset)
      )
        out.push({
          id: "slot:" + pid + ":" + slot.id,
          type: "内容位",
          name: p.name + " / " + slot.label,
          page: pid,
          slot: slot.id,
          before: old,
          after: slot,
        });
    }
  for (const [key, value] of Object.entries(after.parameters || {}))
    if (
      !same(
        { value: value.value, policy: value.policy },
        {
          value: before.parameters?.[key]?.value,
          policy: before.parameters?.[key]?.policy,
        },
      )
    )
      out.push({
        id: "parameter:" + key,
        type: "参数",
        name: key,
        key,
        before: before.parameters?.[key],
        after: value,
      });
  for (const entry of after.audioSnapshot || []) {
    const old = before.audioSnapshot?.find((a) => a.id === entry.id);
    if (
      !same(old, entry) ||
      Object.values(entry.audioFiles || {}).some(
        (id) =>
          !same(
            after.assets.find((a) => a.id === id),
            before.assets.find((a) => a.id === id),
          ),
      )
    )
      out.push({
        id: "audio:" + entry.id,
        type: "音频",
        name: entry.name || entry.id,
        key: entry.id,
        before: old,
        after: entry,
      });
  }
  if (
    !same(
      after.configuration.lexiconSnapshot,
      before.configuration.lexiconSnapshot,
    )
  )
    out.push({
      id: "lexicon",
      type: "文案",
      name: "词条更新",
      before: before.configuration.lexiconSnapshot,
      after: after.configuration.lexiconSnapshot,
    });
  return { before, after, items: out };
}
export function buildCandidate(db, id, targetId, selected) {
  const { before, after, items } = changeList(db, id, targetId);
  const chosen =
    selected === undefined ? items.map((i) => i.id) : [...selected];
  // A single file revision cannot be mixed within one immutable resource map.
  const changedFiles = after.assets
    .filter((a) =>
      before.assets.some((old) => old.id === a.id && !same(old, a)),
    )
    .map((a) => a.id);
  const itemFiles = (i) =>
    i.type === "内容位"
      ? [
          i.after.asset,
          ...Object.values(after.media || {})
            .filter((m) => m.page === i.page && m.slot === i.slot)
            .map((m) => m.assetId),
        ]
      : i.type === "音频"
        ? Object.values(i.after.audioFiles || {})
        : [];
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const assetId of changedFiles) {
      if (
        items.some(
          (i) => chosen.includes(i.id) && itemFiles(i).includes(assetId),
        )
      )
        for (const dependency of items.filter((i) =>
          itemFiles(i).includes(assetId),
        ))
          if (!chosen.includes(dependency.id)) {
            chosen.push(dependency.id);
            expanded = true;
          }
    }
  }
  if (chosen.some((k) => !items.some((i) => i.id === k)))
    throw Error("变更清单已变化，请重新选择");
  if (!before.initial && !chosen.length) throw Error("请选择本次发布的变更");
  const result = M.clone(before);
  result.id = M.uid("SNAP");
  result.configurationId = id;
  result.targetId = after.targetId;
  result.target = after.target;
  result.configuration = M.clone(after.configuration);
  result.configuration.lexiconSnapshot = M.clone(
    before.configuration.lexiconSnapshot,
  );
  result.created = M.now();
  result.signature = after.signature;
  result.baseSnapshotId = before.initial ? null : before.id;
  result.initial = !!before.initial;
  result.selectedChanges = chosen;
  result.parameters ||= {};
  result.media ||= {};
  for (const item of items.filter((i) => chosen.includes(i.id))) {
    if (item.type === "内容位") {
      const p = result.pages[item.page] || M.clone(after.pages[item.page]);
      result.pages[item.page] = p;
      const at = p.slots.findIndex((s) => s.id === item.slot);
      if (at < 0) p.slots.push(M.clone(item.after));
      else p.slots[at] = M.clone(item.after);
      for (const [key, m] of Object.entries(result.media))
        if (m.page === item.page && m.slot === item.slot)
          delete result.media[key];
      for (const [key, m] of Object.entries(after.media))
        if (m.page === item.page && m.slot === item.slot)
          result.media[key] = M.clone(m);
    } else if (item.type === "参数")
      result.parameters[item.key] = M.clone(item.after);
    else if (item.type === "音频") {
      result.audioSnapshot = result.audioSnapshot.filter(
        (a) => a.id !== item.key,
      );
      result.audioSnapshot.push(M.clone(item.after));
    } else result.configuration.lexiconSnapshot = M.clone(item.after);
  }
  const ids = new Set(
    [
      ...Object.values(result.pages).flatMap((p) =>
        p.slots.map((s) => s.asset),
      ),
      ...Object.values(result.media).map((m) => m.assetId),
      ...(result.audioSnapshot || []).flatMap((a) =>
        Object.values(a.audioFiles || {}),
      ),
    ].filter(Boolean),
  );
  const changedAssetIds = new Set(
    items
      .filter((i) => chosen.includes(i.id))
      .flatMap((i) =>
        i.type === "内容位"
          ? [
              i.after.asset,
              ...Object.values(after.media)
                .filter((m) => m.page === i.page && m.slot === i.slot)
                .map((m) => m.assetId),
            ]
          : i.type === "音频"
            ? Object.values(i.after.audioFiles || {})
            : [],
      ),
  );
  result.assets = [...ids]
    .map((key) =>
      M.clone(
        (changedAssetIds.has(key)
          ? after.assets.find((a) => a.id === key)
          : before.assets.find((a) => a.id === key)) ||
          after.assets.find((a) => a.id === key),
      ),
    )
    .filter(Boolean);
  result.configuration.media = M.clone(result.media);
  result.configuration.audioSnapshot = {
    entries: M.clone(result.audioSnapshot),
  };
  result.delivery = {
    files: result.assets
      .filter(
        (a) =>
          before.initial ||
          !before.assets.some(
            (old) =>
              old.id === a.id &&
              old.revision === a.revision &&
              old.fileId === a.fileId,
          ),
      )
      .map((a) => ({ id: a.id, revision: a.revision, bytes: a.bytes || 0 })),
    changes: items
      .filter((i) => chosen.includes(i.id))
      .map((i) => ({ id: i.id, name: i.name, type: i.type })),
    mode: before.initial ? "initial" : "incremental",
  };
  return result;
}
export function candidateDatabase(db, snap) {
  const copy = M.clone(db),
    c = M.configuration(copy, snap.configurationId);
  Object.assign(c, M.clone(snap.configuration));
  c.profileIds = [];
  c.standardId = "candidate-only";
  c.media = M.clone(snap.media);
  c.audioSnapshot = {
    entries: (snap.audioSnapshot || []).map((e) => ({
      ...M.clone(e),
      audioFiles: { [snap.target.model]: M.clone(e.audioFiles) },
    })),
  };
  copy.standards.push({
    id: "candidate-only",
    pages: M.clone(snap.pages),
    parameters: M.clone(snap.parameters),
  });
  copy.assets = M.clone(snap.assets);
  return copy;
}
