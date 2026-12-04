/* Content Studio · 内容热更新平台（前端演示）
   结构：领域数据(data.js) → 草稿/内容/发布(localStorage) → 视图渲染 */
(function () {
  'use strict';

  const D = window.APP_DATA;
  const NATIVE = window.NATIVE_PREVIEW;
  const app = document.getElementById('app');
  const modal = document.getElementById('modal');
  const toastEl = document.getElementById('toast');

  /* ---------------- 基础工具 ---------------- */
  const ICONS = {
    check: 'M5 12l4 4L19 6', calendar: 'M4 6h16v14H4z M4 10h16 M8 3v4 M16 3v4',
    home: 'M3 11l9-7 9 7 M5 10v10h14V10', gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
    broom: 'M8 3l6 6 M9 8l-4 4 6 6 4-4 M5 16l-2 5 5-2', vacuum: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16 M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
    scrub: 'M4 4h7v7H4z M13 13h7v7h-7z M13 4h7v7h-7z M4 13h7v7H4z', dust: 'M3 8h10 M3 12h14 M3 16h8 M17 8l4 3-4 3',
    map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14', robot: 'M6 8h12v9H6z M9 12h.01 M15 12h.01 M9 17v2 M15 17v2 M12 5v3',
    video: 'M3 6h13v12H3z M16 10l5-3v10l-5-3', image: 'M3 4h18v16H3z M3 16l5-5 4 4 3-3 6 6', audio: 'M9 18V6l10-2v12 M9 8l10-2 M9 18a3 3 0 1 1-3-3 M19 16a3 3 0 1 1-3-3',
    upload: 'M12 16V4 M7 9l5-5 5 5 M4 20h16', trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13', refresh: 'M20 12a8 8 0 1 1-3-6 M20 4v5h-5',
    warn: 'M12 3l9 17H3z M12 9v5 M12 17h.01', phone: 'M7 3h10v18H7z M11 18h2', play: 'M8 5l11 7-11 7z',
    layers: 'M12 3l9 5-9 5-9-5z M3 13l9 5 9-5', clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16 M12 8v5l3 2',
    wifi: 'M4 9a12 12 0 0 1 16 0 M7 12a8 8 0 0 1 10 0 M10 15a4 4 0 0 1 4 0 M12 19h.01',
    pin: 'M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z M12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4',
    grid: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z', arrow: 'M5 12h14 M13 6l6 6-6 6',
    send: 'M4 12l16-8-6 16-2-6z', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
    back: 'M19 12H5 M11 6l-6 6 6 6', plus: 'M12 5v14 M5 12h14', stop: 'M6 6h12v12H6z', undo: 'M4 10h10a5 5 0 0 1 0 10H8 M4 10l5-5 M4 10l5 5', redo: 'M20 10H10a5 5 0 0 0 0 10h6 M20 10l-5-5 M20 10l-5 5',
    device: 'M4 4h16v12H4z M8 20h8 M12 16v4', box: 'M4 7l8-4 8 4v10l-8 4-8-4z M4 7l8 4 8-4 M12 11v10', bell: 'M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6 M10 20a2 2 0 0 0 4 0', wrench: 'M15 4a4 4 0 0 0-5 5L4 15l2 2 6-6a4 4 0 0 0 5-5l-2 2-2-2z', sliders: 'M4 8h8 M16 8h4 M4 16h4 M12 16h8 M14 5v6 M8 13v6', globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M3 12h18 M12 3c3 3.5 3 14.5 0 18 M12 3c-3 3.5-3 14.5 0 18'
  };
  const svg = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n] || ICONS.grid}"/></svg>`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = o => JSON.parse(JSON.stringify(o));

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.style.display = 'flex';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { toastEl.style.display = 'none'; }, 2600);
  }
  function openModal(html, cls) {
    modal.className = cls || '';
    modal.innerHTML = html;
    if (!modal.open) modal.showModal();
    requestAnimationFrame(() => {
      fitScreens();
      checkOverflow();
      const active = document.querySelector('.page-item.active');
      if (active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest' });
    });
  }
  function closeModal() { const refresh=modal.classList.contains('translation-dialog'); if (modal.open) modal.close(); if(refresh) render(); }

  const mediaDB = new Promise((resolve,reject)=>{ const req=indexedDB.open('content-studio-media',1); req.onupgradeneeded=()=>req.result.createObjectStore('files'); req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error); });
  async function mediaPut(id,file) { const db=await mediaDB; await new Promise((resolve,reject)=>{const tx=db.transaction('files','readwrite');tx.objectStore('files').put(file,id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);}); }
  async function loadMedia() {
    const db=await mediaDB,ids=new Set((store.custom||[]).map(a=>a.id));
    Object.values(store.assetOverrides||{}).forEach(scope=>Object.values(scope||{}).forEach(v=>{if(v?.fileId)ids.add(v.fileId);}));
    await Promise.all([...ids].map(id=>new Promise(resolve=>{const req=db.transaction('files').objectStore('files').get(id);req.onsuccess=()=>{if(req.result)blobUrls[id]=URL.createObjectURL(req.result);resolve();};req.onerror=resolve;})));
  }

  /* ---------------- 存储 ---------------- */
  const KEY = 'content-studio-v2';
  const emptyStore = () => ({
    content: {},   // bundleKey -> pageId -> slotId -> patch（已生效内容）
    edits: {},     // bundleKey -> pageId -> slotId -> patch（草稿）
    bundles: clone(D.bundles),
    devices: clone(D.devices),
    releases: clone(D.releases),
    audio: {},     // modelId|soundId -> patch
    custom: [],    // 自定义上传素材
    assetOverrides: {}, // bundleKey -> assetId -> local replacement file metadata
    drafts: {},
    settings: { defaultLocale:'zh-Hans', imageMaxMB:5, videoMaxMB:50, formats:{png:true,jpg:true,webp:true,mp4:true}, grayPercent:10, autoRollback:true, requireZeroMissing:false, notifyReview:true, notifyFailure:true },
    seed: true
  });
  let store;
  try { store = Object.assign(emptyStore(), JSON.parse(localStorage.getItem(KEY) || '{}')); }
  catch (e) { store = emptyStore(); }
  if (!store.bundles) store = emptyStore();
  store.drafts = store.drafts || {};
  store.settings = Object.assign({ defaultLocale:'zh-Hans', imageMaxMB:5, videoMaxMB:50, formats:{png:true,jpg:true,webp:true,mp4:true}, grayPercent:10, autoRollback:true, requireZeroMissing:false, notifyReview:true, notifyFailure:true }, store.settings || {});
  if (!store.custom) store.custom = [];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); if(typeof state!=='undefined')state.storageFailed=false;return true; } catch (e) { state.storageFailed=true;toast('本地存储已满，演示数据未保存'); return false; } };
  const lastCheckpoint = () => {
    const list = (store.checkpoints || []).filter(c => c.branch === state.branch && c.end === state.end && c.model === contextModel());
    return list[list.length - 1];
  };
  function saveCheckpoint() {
    const changes = pendingChanges();
    store.checkpoints = store.checkpoints || [];
    store.checkpoints.push({
      at: new Date().toLocaleTimeString('zh-CN', { hour12: false }).slice(0, 5),
      branch: state.branch, end: state.end, model: contextModel(), count: changes.length,
      pages: Array.from(new Set(changes.map(c => c.pageId))).length
    });
    if (store.checkpoints.length > 60) store.checkpoints.shift();
    store.savedDrafts=store.savedDrafts||{};const prior=store.savedDrafts[bkey()];store.savedDrafts[bkey()]=draftFingerprint();
    if (!save()) {store.savedDrafts[bkey()]=prior;return;}
    state.saveFlash = store.checkpoints[store.checkpoints.length - 1].at;
    render();
    setTimeout(() => { state.saveFlash = 0; const el = document.querySelector('[data-save-flash]'); if (el) el.remove(); }, 2400);
    toast('已保存到本机，保存不会更新设备 · ' + store.checkpoints[store.checkpoints.length - 1].at);
  }

  const state = {
    view: 'overview', end: 'gmind', model: 'S', locale: (store.settings && store.settings.defaultLocale) || 'zh-Hans', branch: 'release/2.8',
    navigator:'pages', pageQuery:'', zoom:'fit', page: 'gmind.home', slot: null, tab: 'all', q: '', scene: null, audioId: null,
    releaseId: null, filter: 'all', showGrid: false, role: 'operator', cell: null, i18nFilter: 'all'
  };
  const contextModel = () => state.end==='mobile'?'all':state.model;
  const contextLabel = () => state.end==='mobile'?'App · 多机型':state.model;
  const bkey = () => `${state.branch}|${state.end}|${contextModel()}`;
  const audioKey = id => `${bkey()}|${id}`;
  if (!store.schema3) {
    ['content','edits','bundles'].forEach(field => { const old = store[field]; store[field] = {}; Object.entries(old).forEach(([k,v]) => { store[field]['release/2.8|' + k] = v; }); });
    const oldAudio = store.audio; store.audio = {}; Object.entries(oldAudio).forEach(([k,v]) => { store.audio['release/2.8|gmind|' + k] = v; });
    store.releases.forEach(r => { r.branch = r.branch || 'release/2.8'; }); store.schema3 = true; save();
  }
  // Preserve earlier mobile drafts as explicitly unmapped historical versions.
  function registerMobileArchive(oldBranch) {
    const id='mobile/legacy-'+oldBranch.replaceAll('/','-');
    if(!D.branches.some(b=>b.id===id)) {
      D.branches.push({id,name:'历史草稿 · '+oldBranch,client:null,line:'mobile',ends:['mobile'],note:'旧数据保留，实际 App 版本待映射'});
      D.branchPages[id]=D.pages.filter(p=>p.end==='mobile').map(p=>p.id);D.branchAudio[id]=[];
    }
    return id;
  }
  if(!store.versionLinesMigrated) {
    store.mobileArchives=store.mobileArchives||[];
    const oldBranches=new Set();
    ['content','edits'].forEach(field=>Object.entries(store[field]||{}).forEach(([key,v])=>{const [b,end]=key.split('|');if(end==='mobile'&&!b.startsWith('mobile/')&&Object.values(v).some(x=>Object.keys(x).length))oldBranches.add(b);}));
    (store.custom||[]).forEach(a=>{const [b,end]=(a.scope||'').split('|');if(end==='mobile'&&!b.startsWith('mobile/'))oldBranches.add(b);});
    store.releases.filter(r=>r.end==='mobile'&&!(r.branch||'').startsWith('mobile/')).forEach(r=>oldBranches.add(r.branch||'release/2.8'));
    oldBranches.forEach(old=>{
      const next=registerMobileArchive(old);store.mobileArchives.push(old);
      ['content','edits','bundles','audio'].forEach(field=>Object.keys(store[field]||{}).forEach(key=>{if(key.startsWith(old+'|mobile|')){const target=next+key.slice(old.length);if(!store[field][target])store[field][target]=clone(store[field][key]);}}));
      store.custom.forEach(a=>{if(a.scope?.startsWith(old+'|mobile|'))a.scope=next+a.scope.slice(old.length);});
      store.releases.forEach(r=>{if(r.end==='mobile'&&(r.branch||'release/2.8')===old){r.legacyBranch=old;r.branch=next;}});
      (store.checkpoints||[]).forEach(c=>{if(c.end==='mobile'&&c.branch===old)c.branch=next;});
    });
    store.versionLinesMigrated=true;save();
  }
  (store.mobileArchives||[]).forEach(registerMobileArchive);
  if(!store.mobileModelScopeMigrated) {
    const mobileBranches=D.branches.filter(b=>b.line==='mobile').map(b=>b.id);
    ['content','edits'].forEach(field=>{
      store[field]=store[field]||{};
      mobileBranches.forEach(branch=>{
        const prefix=branch+'|mobile|';const keys=Object.keys(store[field]).filter(k=>k.startsWith(prefix)).sort((a,b)=>Number(b.endsWith('|S'))-Number(a.endsWith('|S')));
        const target=prefix+'all';store[field][target]=store[field][target]||{};
        keys.forEach(key=>Object.entries(store[field][key]||{}).forEach(([page,slots])=>{
          store[field][target][page]=store[field][target][page]||{};
          Object.entries(slots||{}).forEach(([slot,value])=>{if(!store[field][target][page][slot])store[field][target][page][slot]=clone(value);});
        }));
      });
    });
    (store.custom||[]).forEach(a=>{const parts=(a.scope||'').split('|');if(parts[1]==='mobile'){a.models=a.models||(parts[2]&&parts[2]!=='all'?[parts[2]]:[...(D.mobileModels||[])]);a.model=null;a.scope=parts[0]+'|mobile|all';}});
    (store.checkpoints||[]).forEach(c=>{if(c.end==='mobile')c.model='all';});
    store.mobileModelScopeMigrated=true;save();
  }
  const currentBranch = () => D.branches.find(b=>b.id===state.branch) || D.branches[0];
  const branchName = () => currentBranch().name;
  const availableEnds = () => D.ends.filter(e=>currentBranch().ends.includes(e.id));
  function normalizeVersionContext(preferEnd=false) {
    if(state.view==='audio') {
      state.end='gmind';if(currentBranch().line!=='robot')state.branch='release/2.8';
    } else if(preferEnd && !currentBranch().ends.includes(state.end)) {
      state.branch=state.end==='mobile'?'mobile/pending':'release/2.8';
    } else if(!currentBranch().ends.includes(state.end)) state.end=currentBranch().ends[0];
    if(!pageDefs(state.end,state.model).some(p=>p.id===state.page))state.page=pageDefs(state.end,state.model).find(p=>p.templateId)?.id||pageDefs(state.end,state.model)[0]?.id;
  }
  const allAssets = () => D.assets.concat(D.nativeDemoAssets||[],(store.custom || []).filter(a => !a.scope || a.scope === bkey()));
  const assetModels = a => a?.models || (a?.model?[a.model]:[]);
  const appAssetMatchesModel = (a,model) => !model || model==='all' || !assetModels(a).length || assetModels(a).includes(model);
  const activeAssetOverride = id => store.assetOverrides?.[bkey()]?.[id] || store.publishedAssetOverrides?.[bkey()]?.[id] || null;
  const assetBlob = id => {const override=activeAssetOverride(id);return override&&!override.source?blobUrls[override.fileId]||null:blobUrls[id]||null;};
  const assetLabel = a => {const override=a&&activeAssetOverride(a.id);return override&&!override.source?override.name:a?.name||'';};
  const blobUrls = {};
  function pendingCountFor(k) {
    const e = store.edits[k] || {};
    return Object.keys(e).reduce((n, p) => n + Object.keys(e[p]).length, 0);
  }
  function syncUrl() {
    const u = new URL(location.href);
    ['end', 'model', 'locale', 'branch'].forEach(k => u.searchParams.set(k, state[k]));
    history.replaceState(null, '', u);
  }
  const templatesFor = end => D.templates.filter(t => t.end === end);
  const appliesTo = (p, model) => p.apply !== 'specific' || (p.models || []).includes(model);
  const pageDefs = (end, model) => (D.pages || []).filter(p => p.end === end && appliesTo(p, model) && (D.branchPages[state.branch] || []).includes(p.id));
  const pageDef = id => (D.pages || []).find(p => p.id === id);
  const APPLY_LABEL = { universal: '通用', 'per-model': '按机型', specific: '指定' };
  const template = id => D.templates.find(t => t.id === id);
  const bundle = () => (store.bundles[bkey()] = store.bundles[bkey()] || { version: D.bundles[state.end+'|'+(state.end==='mobile'?'app':state.model)]?.version||1, templateVersion: 1, locales: clone(D.bundles[state.end+'|'+(state.end==='mobile'?'app':state.model)]?.locales||['zh-Hans','en']) });
  const deviceBySn = sn => store.devices.find(d => d.sn === sn);

  function value(pageId, slot, published=false) {
    const b = bkey();
    const s = typeof slot === 'string'
      ? ((template(pageId) || { slots: [] }).slots.find(x => x.id === slot) || {})
      : slot;
    const e = (store.edits[b] || {})[pageId] || {};
    const c = (store.content[b] || {})[pageId] || {};
    return Object.assign({}, s, c[s.id] || {}, published?{}:(e[s.id] || {}), {size:s.font?.def, scale:1, rotate:0});
  }
  function setEdit(pageId, slotId, patch, group='') {
    const next=Object.assign({},store.edits[bkey()]?.[pageId]?.[slotId]||{},patch);
    recordEdit(pageId,slotId,next,group);
  }

  function pendingChanges() {
    const b = bkey();
    const edits = store.edits[b] || {};
    const out = [];
    Object.keys(edits).forEach(pid => {
      const tpl = template(pid);
      if (!tpl) return;
      Object.keys(edits[pid]).forEach(sid => {
        const slot = tpl.slots.find(s => s.id === sid);
        if (!slot) return;
        const base = Object.assign({}, slot, (store.content[b] || {})[pid] && (store.content[b] || {})[pid][sid]);
        const merged = Object.assign({}, base, edits[pid][sid]);
        out.push({
          pageId: pid, pageName: tpl.name, slotId: sid, slotLabel: slot.label,
          kind: kindName(slot.kind), before: describe(slot, base), after: describe(slot, merged),
          note: diffNote(slot, merged)
        });
      });
    });
    Object.entries(store.audio).filter(([k,v])=>k.startsWith(bkey()+'|')&&v.dirty).forEach(([k,v])=>out.push({pageId:'audio',pageName:'音频',slotLabel:k.split('|').pop(),kind:'音频',before:'已保存版本',after:'文案或音频已修改'}));
    Object.entries(store.assetOverrides?.[bkey()]||{}).filter(([,v])=>v.dirty).forEach(([id,v])=>{
      const asset=allAssets().find(a=>a.id===id);
      const published=store.publishedAssetOverrides?.[bkey()]?.[id];
      out.push({pageId:'assets',pageName:'素材库',slotId:id,slotLabel:assetLabel(asset)||id,kind:kindName(asset?.kind||'image'),before:published&&!published.source?published.name:'原始素材',after:v.source?'原始素材':v.name,note:'素材文件替换'});
    });
    return out;
  }
  const kindName = k => ({ audio:'音频', text: '文案', icon: '图标', image: '图片', video: '视频', mode: '图标组' }[k] || '资源');
  function describe(slot, v) {
    if (slot.kind === 'text') return v.text[state.locale] || v.text['zh-Hans'];
    if (slot.kind === 'mode') return v.text[state.locale] || v.text['zh-Hans'];
    const a = allAssets().find(x => x.id === v.asset);
    return a ? assetLabel(a) : '—';
  }
  function diffNote(slot, v) {
    if (slot.kind === 'text' || slot.kind === 'mode') return '文案 · ' + D.locales.find(l => l.id === state.locale).name;
    if (v.rotate) return '旋转 ' + v.rotate + '°';
    return '资源替换';
  }

  /* 引用面：同一份素材被多少页面/素材位引用 */
  function usageOfAsset(assetId) {
    const list = [];
    D.templates.filter(t => t.end === state.end && pageDefs(state.end,state.model).some(p=>p.templateId===t.id)).forEach(t => t.slots.forEach(s => {
      const v = value(t.id, s);
      if (v.asset === assetId) list.push({ page: t.name, pageId:t.id, slot: s.label, slotId: s.id });
    }));
    return list;
  }
  function assetOf(v) { return allAssets().find(a => a.id === v.asset) || (D.nativeDemoAssets || []).find(a => a.id === v.asset); }

  /* ---------------- 页面骨架 ---------------- */
  const ROLES = [
    { id: 'editor', name: '内容运营', perms: ['edit', 'submit'] },
    { id: 'localizer', name: '本地化', perms: ['translate', 'submit'] },
    { id: 'publisher', name: '发布管理员', perms: ['review', 'publish', 'rollback'] },
    { id: 'operator', name: '运营', perms: ['edit','translate','submit','review','publish','rollback'] },
    { id: 'viewer', name: '只读', perms: [] }
  ];
  const can = p => (ROLES.find(r => r.id === state.role) || { perms: [] }).perms.includes(p);

  const VIEWS = [
    { id: 'overview', name: '版本工作台', icon: 'box' },
    { id: 'assets', name: '素材库', icon: 'image' },
    { id: 'audio', name: '机器人音频', icon: 'audio' },
    { id: 'publish', name: '发布中心', icon: 'send' },
    { id: 'settings', name: '设置', icon: 'gear' }
  ];

  const ROUTES = VIEWS.concat([{ id: 'editor' }, { id: 'select' }, { id: 'i18n' }, { id: 'drafts' }]);
  const isRoute = id => ROUTES.some(r => r.id === id);

  function header() {
    const end = D.ends.find(e => e.id === state.end);
    if (state.view === 'editor') return editorHeader();
    if(['overview','select'].includes(state.view))return `<header class="top entry-top"><div class="wordmark"><span class="studio-monogram">C</span>Content Studio<span>内容资产管理</span></div><div class="entry-top-meta"><span class="prototype-tag">交互原型</span><span class="user-chip">L</span><span>内容工作台</span></div></header>`;
    const versionLabel='内容包 v'+bundle().version;
    const contextTag=state.end==='mobile'?'掌上高仙 · App 版本待确认':`${end.name} · ${contextLabel()} · ${branchName()}`;
    return `<header class="top">
      <div class="wordmark" data-act="view" data-view="overview" role="button" tabindex="0" title="回到版本工作台">Content Studio<span>机器人内容资产管理</span></div>
      <div class="row">
        <span class="tag gray">${esc(contextTag)}</span>
        <span class="tag">${versionLabel}</span>
        <button class="quiet small" data-act="reset">重置演示</button>
      </div>
    </header>`;
  }

  function rail() {
    if(['overview','select','publish','drafts'].includes(state.view))return '';
    const items=[['editor','UI','device'],['audio','音频','audio'],['assets','素材库','image']];
    return `<nav class="rail" aria-label="工作区导航"><button data-act="view" data-view="overview" title="返回应用与版本选择">${svg('back')}<span>返回</span></button>${items.map(([id,name,icon])=>`<button data-act="view" data-view="${id}" class="${state.view===id?'active':''}" ${id==='audio'&&state.end==='mobile'?'disabled title="此 App 原型未配置音频"':''}>${svg(icon)}<span>${name}</span></button>`).join('')}<div class="avatar">lin</div></nav>`;
  }

  function contextBar(opts) {
    const ends = availableEnds().map(e => `<option value="${e.id}" ${state.end === e.id ? 'selected' : ''}>${e.name}</option>`).join('');
    const models = D.models.map(m => `<option ${state.model === m ? 'selected' : ''}>${m}</option>`).join('');
    const locales = D.locales.map(l => `<option value="${l.id}" ${state.locale === l.id ? 'selected' : ''}>${l.name}</option>`).join('');
    const branches = D.branches.filter(b=>b.line===currentBranch().line).map(b => `<option value="${b.id}" ${state.branch === b.id ? 'selected' : ''}>${esc(b.name)}（${esc(b.client||b.name)}）</option>`).join('');
    return `<div class="selectors">
      <span class="selector-label">软件分支</span><select aria-label="软件分支" data-sel="branch">${branches}</select>
      <span class="selector-label">端</span><select aria-label="端" data-sel="end">${ends}</select>
      ${state.end==='mobile'?'':`<span class="selector-label">机型</span><select data-sel="model">${models}</select>`}
      ${(opts&&opts.locale===false)?'':`<span class="selector-label">语言</span><select data-sel="locale">${locales}</select>`}
      
      <span class="tag gray small">独立草稿 · 自动保存到本机</span>
    </div>`;
  }

  /* ---------------- 画板 ---------------- */
  function slotHTML(tpl, s, opts = {}) {
    const v = value(tpl.id, s.id, !!opts.published);
    const [x, y, w, h] = s.rect;
    const sel = state.slot === s.id && !opts.plain;
    const st = (state.stateView && state.stateView[s.id]) || v.state || 'default';
    const cls = ['slot', 'slot-' + s.kind, sel ? 'is-selected' : '', st === 'sel' ? 'is-on' : ''].join(' ');
    const style = `left:${x}%;top:${y}%;width:${w}%;height:${h}%;${s.coverBackground?'background:'+s.coverBackground+';':''}`;
    let inner = '';
    if (s.kind === 'text') {
      const fs = v.size || s.font.def;
      const cur = v.text[state.locale];
      const fell = !String(cur || '').trim();
      inner = `<div class="slot-txt ${fell ? 'is-missing' : ''}" style="font-size:${fs}px">${esc(fell ? (v.text['zh-Hans'] || '') : cur)}</div>`;
    } else if (s.kind === 'mode') {
      const a = assetOf(v);
      const mt = v.text[state.locale];
      inner = `<div class="mode-ic">${a && assetBlob(a.id) ? `<img src="${assetBlob(a.id)}" alt="">` : svg(a ? a.glyph : 'grid')}</div><div class="mode-tx ${String(mt || '').trim() ? '' : 'is-missing'}">${esc(String(mt || '').trim() ? mt : (v.text['zh-Hans'] || ''))}</div>`;
    } else if (s.kind === 'icon') {
      const a = assetOf(v);
      const ic = a && assetBlob(a.id) ? `<img src="${assetBlob(a.id)}" alt="">` : svg(a ? a.glyph : 'grid');
      inner = tpl.bg
        ? `<div class="photo-badge">${ic}</div>`
        : `<div class="entry-ic">${ic}</div><div class="entry-tx">${esc(s.label.split('·').pop())}</div>`;
    } else if (s.kind === 'image') {
      const a = assetOf(v) || (s.modelBound ? allAssets().find(x => x.model === state.model) : null);
      inner = assetBlob(a && a.id)
        ? `<img class="art-img" src="${assetBlob(a.id)}" alt="" style="--s:${Number(v.scale) || 1};--r:${Number(v.rotate) || 0}deg">`
        : a && a.art === 'robot' || (a && a.model)
        ? `<div class="art-robot" data-model="${esc(a.model || state.model)}" style="--s:${v.scale || 1};--r:${v.rotate || 0}deg"><i></i><b>${esc(a.model || state.model)}</b></div>`
        : `<div class="art-ph ${a && a.art === 'banner' ? 'banner' : ''}">${svg('image')}<span>${esc(a ? assetLabel(a) : '未设置')}</span></div>`;
    } else if (s.kind === 'video') {
      const a = assetOf(v);
      inner = assetBlob(a?.id) ? `<video class="art-video" ${opts.plain ? 'controls' : 'muted'} src="${assetBlob(a.id)}" style="width:100%;height:100%;object-fit:contain"></video>` : `<div class="art-video">${svg('play')}<span>${esc(a ? assetLabel(a) : '未设置')} · ${esc(a && a.duration || '')}</span></div>`;
    }
    if (tpl.bg && !s.coverBackground && !(opts.published?store.content[bkey()]?.[tpl.id]?.[s.id]:isOverridden(tpl.id, s.id))) inner = '';
    const label = '';
    return `<div class="${cls}" style="${style}" ${opts.plain ? '' : 'data-act="select-slot" role="button" tabindex="0"'} data-slot="${s.id}" data-group="${esc(s.group || '')}" title="${esc(selectionName(s))}">${label}${inner}</div>`;
  }

  function pageHTML(tpl, opts = {}) {
    if (tpl.nativeType && NATIVE) return NATIVE.render(tpl, {
      state, value, assetOf, imageUrl:assetBlob, svg, esc,
      published:!!opts.published, interactive:!opts.plain
    });
    const w = tpl.designWidth || 1024;
    const h = Math.round(w / tpl.ratio);
    return `<div class="pg" dir="${state.locale === 'ar' ? 'rtl' : 'ltr'}" data-w="${w}" style="width:${w}px;height:${h}px">
      ${tpl.bg ? `<img class="pg-bg" src="${tpl.bg}" alt="${esc(tpl.name)} 页面模板">` : ''}
      ${tpl.chrome}
      ${tpl.slots.map(s => slotHTML(tpl, s, opts)).join('')}
    </div>`;
  }

  /* ---------------- 视图：编辑 ---------------- */
  function editorHeader() {
    const page = pageDef(state.page);
    const mobile=state.end==='mobile';
    return `<header class="studio-header">
      <button class="studio-brand quiet" data-act="view" data-view="overview" title="返回版本工作台"><span class="brand-symbol">◆</span>Content Studio</button>
      <div class="studio-path"><button class="quiet" data-act="view" data-view="select">${mobile?'独立 App':esc(branchName())}</button><span>/</span>${mobile?'':`<span>${esc(D.ends.find(e=>e.id===state.end).name)}</span><span>/</span>`}<b>${esc(page?.name || '页面')}</b></div>
      <div class="studio-header-actions">${mobile?'<span class="tag gray app-model-scope">多机型 App</span>':`<select aria-label="机型" data-sel="model">${D.models.map(m=>`<option ${m===state.model?'selected':''}>${m}</option>`).join('')}</select>`}
      <select aria-label="编辑语言" data-sel="locale">${supportedLocales().map(l=>`<option value="${l.id}" ${l.id===state.locale?'selected':''}>${l.name}</option>`).join('')}</select>
      <button data-act="preview">预览</button><button data-act="save-draft">保存</button><button class="primary" data-act="submit" ${pendingChanges().length&&can('submit')?'':'disabled'} title="${can('submit')?'':'当前角色不能提交审核'}">提交审核${pendingChanges().length?' · '+pendingChanges().length:''}</button></div>
    </header>`;
  }

  function viewEditor() {
    const pages = (NATIVE?.PAGE_IDS[state.end] || pageDefs(state.end, state.model).map(p=>p.id))
      .map(pageDef).filter(p=>p && p.templateId && template(p.templateId)?.nativeType);
    const page = pages.find(p => p.id === state.page) || pages[0];
    if (!page) return '<div class="empty">该端没有适用于当前机型的页面</div>';
    state.page = page.id;
    const tpl = template(page.templateId);
    const changes = pendingChanges();
    const filtered = pages.filter(p=>p.name.toLowerCase().includes(state.pageQuery.toLowerCase()));
    return `${editorTools()}<div class="editor studio-editor ${state.rightCollapsed?'right-collapsed':''} ${state.focusPreview?'focus-preview':''} ${state.showRegions?'show-regions':''}">
      <aside class="left navigation-only">
        <div class="pages" ${state.panelHeight?`style="height:${state.panelHeight}px"`:''}>
          <div class="tabs navigator-tabs"><button data-act="navigator" data-tab="pages" class="${state.navigator==='pages'?'active':''}">页面</button><button data-act="navigator" data-tab="slots" class="${state.navigator==='slots'?'active':''}">可替换区域</button></div>
          ${state.navigator==='pages' ? `<input class="search" aria-label="搜索页面" data-act="page-search" placeholder="搜索可预览案例…" value="${esc(state.pageQuery)}"><div class="page-list">${filtered.map(p=>`<button class="page-item ${p.id===page.id?'active':''}" data-act="page" data-page="${p.id}"><span>${esc(p.name)}</span>${hasEdit(p.id)?'<i class="dot"></i>':''}</button>`).join('')||'<p class="hint">没有匹配的页面</p>'}</div>` : (tpl ? tpl.slots.map(slot=>`<button class="page-item ${state.slot===slot.id?'active':''}" data-act="select-slot" data-slot="${slot.id}" data-hover-slot="${slot.id}">${svg(slot.kind==='mode'?'image':slot.kind)}<span>${esc(slot.label)}</span></button>`).join(''):'<p class="hint">当前案例没有可配置区域</p>')}
        </div>
      </aside>
      <section class="workspace dock-workspace">
        <div class="canvas-stage"><div class="canvas-head row spread"><span class="canvas-title"><b>${esc(page.name)}</b> · ${state.stateView?.[state.slot]==='sel'?'选中状态':'默认状态'}<em class="selected-chip">${state.slot?('已选：'+esc(selectionName(tpl?.slots.find(x=>x.id===state.slot)))):'点击区域选择'}</em><em class="overflow-badge" data-overflow-badge></em><em class="missing-badge" data-missing-badge></em>${state.saveFlash?'<em class="save-flash" data-save-flash>已保存 '+state.saveFlash+'</em>':''}</span><select data-act="canvas-zoom" aria-label="画布缩放">${['fit','50','75','100','125'].map(z=>`<option value="${z}" ${state.zoom===z?'selected':''}>${z==='fit'?'适应画板':z+'%'}</option>`).join('')}</select></div>
        <div class="canvas-wrap">${tpl?`<div class="screen ${state.end==='mobile'?'is-phone':''}">${pageHTML(tpl,{published:state.comparePublished})}</div>`:`<div class="no-template"><b>${esc(page.name)}</b><p>当前案例暂不可预览。</p><p class="hint">${esc(page.note||'')}</p></div>`}</div>
        <div class="canvas-caption">${svg('eye')} ${state.comparePublished?'修改前 · 已发布':'当前草稿'} · ${esc(D.locales.find(l=>l.id===state.locale).name)}<span>原型预览</span></div></div>
        </section>
      <aside class="right">${tpl?materialDock(tpl)+inspector(tpl):pageInfo(page)}</aside>
    </div>
    <footer class="studio-footer"><span class="draft-indicator">● <span data-save-label>${saveStatus()}</span><small>保存不会更新设备</small></span><span>${tpl?`${tpl.designWidth||1024} × ${Math.round((tpl.designWidth||1024)/tpl.ratio)} · `:''}<span data-zoom-label>适应画板</span></span><div class="row"><button class="quiet small" data-act="translation-center">${svg('globe')} 翻译待办 <span data-translation-count>${translationIssues().length||''}</span></button><button class="small" data-act="view" data-view="publish">发布中心</button></div></footer>`;
  }

  function refreshDirty() {
    const n = pendingChanges().length;
    const btn = document.querySelector('[data-act="submit"]');
    if (btn) {
      btn.disabled = !n || !can('submit');
      btn.innerHTML = '提交审核' + (n ? ' · ' + n : '');
    }
    const saved = document.querySelector('[data-save-label]'); if(saved) saved.textContent = saveStatus();
    const undo=document.querySelector('[data-act="undo-edit"]');if(undo)undo.disabled=!historyAllowed(historyStack().undo.at(-1));
    const redo=document.querySelector('[data-act="redo-edit"]');if(redo)redo.disabled=!historyAllowed(historyStack().redo.at(-1));
    const hint=document.querySelector('[data-translation-hint]');if(hint)hint.textContent=translationHint(state.page,hint.dataset.translationHint);
    const count = document.querySelector('[data-translation-count]'); if(count) count.textContent = translationIssues().length || '';
    const restoreButton=document.querySelector('[data-restore-button]'),restoreTpl=template(state.page),restoreSlot=restoreTpl?.slots.find(s=>s.id===state.slot);if(restoreButton)restoreButton.disabled=!restoreSlot||!hasDraftForSlot(restoreTpl,restoreSlot)||(!can('edit')&&!can('translate'));
    const foot = document.querySelector('.canvas-foot span');
    if (foot) foot.textContent = '内容版本 v' + bundle().version + (n ? ' → v' + (bundle().version + 1) + '（待发布 ' + n + ' 处）' : '（已是最新）');
    const item = document.querySelector('.page-item.active');
    if (item && n && !item.querySelector('.dot')) { const d = document.createElement('i'); d.className = 'dot'; item.appendChild(d); }
  }

  function isOverridden(pageId, slotId) {
    const b = bkey();
    const e = (store.edits[b] || {})[pageId] || {};
    const c = (store.content[b] || {})[pageId] || {};
    return !!(e[slotId] || c[slotId]);
  }

  function pageInfo(p) {
    return `<h3>${esc(p.name)}</h3>
      <div class="prop">
        <div class="kv"><span>适用性</span><b>${APPLY_LABEL[p.apply]}</b></div>
        ${p.models ? `<div class="kv"><span>指定机型</span><b>${esc(p.models.join(' / '))}</b></div>` : ''}
        <div class="kv"><span>页面类型</span><b>开发案例原型</b></div>
      </div>
      <div class="prop"><label>案例说明</label><p class="hint">${esc(p.note || '—')}</p></div>
      <div class="prop"><div class="locked-note">此页面原型未配置可替换素材位。</div></div>`;
  }

  function hasEdit(pageId) {
    return !!(store.edits[bkey()] && store.edits[bkey()][pageId]);
  }
  function hasDraftForSlot(tpl,slot) {
    const patches=store.edits[bkey()]?.[tpl.id]||{};
    return !!(patches[slot.id]||(slot.textSlot&&patches[slot.textSlot]));
  }

  function assetTiles(tpl) {
    const list=tpl.slots.filter(s=>state.tab==='all'||(s.kind==='mode'?'icon':s.kind)===state.tab);
    return list.map(slot=>{const v=value(tpl.id,slot),a=assetOf(v),url=a&&(assetBlob(a.id)||a.src);return `<button class="asset ${state.slot===slot.id?'on':''}" data-act="select-slot" data-slot="${slot.id}" data-hover-slot="${slot.id}" title="${esc(slot.label)}"><span class="asset-glyph">${slot.kind==='text'?'<b class="asset-aa">Aa</b>':url&&a.kind!=='video'?`<img src="${esc(url)}" alt="">`:svg(a?.glyph||slot.kind)}</span><span class="asset-name">${esc(slot.label.split('·').pop())}</span></button>`;}).join('')||'<p class="no-slot-msg">本页没有此类内容</p>';
  }

  function selectedAssetInfo(tpl) {
    const slot=tpl.slots.find(s=>s.id===state.slot);
    if(!slot) return `<h3>素材信息</h3><div class="selection-info-empty">${svg('layers')}<p>选择画板中的图标、图片或视频，查看信息与引用位置。</p></div>`;
    const v=value(tpl.id,slot),asset=assetOf(v),refs=asset?usageOfAsset(asset.id):[];
    const others=refs.filter(r=>r.pageId!==tpl.id||r.slotId!==slot.id);
    return `<h3>当前内容信息</h3><p class="asset-filename">${esc(assetLabel(asset)||slot.label)}</p>
      <details class="info-details"><summary>文件规格与资源键</summary><dl class="selection-meta"><dt>类型</dt><dd>${kindName(slot.kind)}</dd><dt>适用范围</dt><dd>${esc(contextLabel())}</dd><dt>显示尺寸</dt><dd>模板固定</dd><dt>资源键</dt><dd>${esc(slot.id)}</dd>${asset?.bytes?`<dt>文件大小</dt><dd>${Math.round(asset.bytes/1024)} KB</dd>`:''}</dl></details>
      <p class="reference-scope">当前替换仅影响：<br><b>${esc(tpl.name)} → ${esc(slot.label)}</b></p><p class="hint">适用型号：${esc(assetModels(asset).join(' / ') || (state.end==='mobile'?'所有已管理型号':'通用'))}。该素材另有 ${others.length} 处引用，不会同步修改。</p>
      <details class="info-details"><summary>引用位置 · ${asset?refs.length:1} 处</summary><div class="reference-list">${(asset?refs:[{page:tpl.name,pageId:tpl.id,slot:slot.label,slotId:slot.id}]).map(r=>`<button data-act="reference-jump" data-page="${r.pageId}" data-slot="${r.slotId}" class="${r.pageId===tpl.id&&r.slotId===slot.id?'current':''}"><b>${esc(r.page)}</b><span>${esc(r.slot)}</span></button>`).join('')}</div></details>${state.referenceTrail?.length?'<button data-act="reference-back">返回刚才的编辑位置</button>':''}`;
  }

  function dockAssets(slot) {
    if(!slot||slot.kind==='text')return [];
    const kind=slot.kind==='mode'?'icon':slot.kind,q=(state.dockQuery||'').trim().toLowerCase();
    const current=value(state.page,slot).asset;
    let list=allAssets().filter(a=>a.kind===kind&&(state.end==='mobile'?appAssetMatchesModel(a,state.assetModelFilter):(!a.model||a.model===state.model))&&(!slot.modelBound||state.end==='mobile'||a.model===state.model)&&(!q||assetLabel(a).toLowerCase().includes(q)));
    if(state.dockFilter==='current')list=list.filter(a=>a.id===current);
    if(state.dockFilter==='recent')list=list.filter(a=>a.custom).reverse();
    if(state.dockFilter==='favorites')list=list.filter(a=>store.favorites?.includes(a.id));
    return list;
  }
  function materialDock(tpl) {
    state.dockCollapsed=false;
    const slot=tpl?.slots.find(s=>s.id===state.slot),replaceable=slot&&['icon','mode','image','video'].includes(slot.kind);
    const items=dockAssets(slot),current=slot?value(tpl.id,slot).asset:null;
    const selected=items.some(a=>a.id===state.dockSelectedAsset)?state.dockSelectedAsset:null;
    const needsReplace=!!selected&&selected!==current;
    return `<section class="material-dock ${state.dockCollapsed?'collapsed':''}" aria-label="区域素材库" style="${state.dockCollapsed?'':'height:'+(state.dockHeight||250)+'px'}">${!state.dockCollapsed?`<div class="dock-resizer" role="separator" tabindex="0" aria-label="调整素材栏高度" aria-orientation="horizontal" aria-valuemin="236" aria-valuemax="${Math.round(window.innerHeight*.5)}" aria-valuenow="${state.dockHeight||250}"></div>`:''}<div class="dock-heading"><div><b>${replaceable?'替换素材':'本页可替换区域'}</b><span>${slot?esc(selectionName(slot)):'先选择要编辑的区域'}</span></div><div class="row">${replaceable?`<input class="search" data-act="dock-search" aria-label="搜索可替换素材" placeholder="搜索素材…" value="${esc(state.dockQuery||'')}"><button class="${needsReplace?'primary':'quiet'} apply-selected-asset-button" data-act="apply-selected-asset" data-asset="${esc(selected||'')}" ${can('edit')&&!state.comparePublished?'':'disabled'}>${svg('check')} 应用替换</button><button class="quiet small dock-upload-button" data-act="upload-open" aria-label="上传素材并替换当前区域" title="上传素材并替换当前区域" ${can('edit')&&!state.comparePublished?'':'disabled'}>${svg('upload')} 上传素材</button>`:''}<button class="quiet small dock-collapse-button" data-act="dock-toggle" aria-label="${state.dockCollapsed?'展开':'收起'}素材库" title="${state.dockCollapsed?'展开':'收起'}素材库" aria-expanded="${!state.dockCollapsed}">${state.dockCollapsed?'展开':'收起'}</button></div></div>
      ${!state.dockCollapsed?`${replaceable?`<div class="dock-filters">${[['all','兼容素材'],['current','当前使用'],['recent','最近上传'],['favorites','收藏']].map(([id,label])=>`<button data-act="dock-filter" data-filter="${id}" aria-pressed="${(state.dockFilter||'all')===id}">${label}</button>`).join('')}</div>`:''}<div class="dock-cards">${replaceable?(items.map(a=>`<div class="dock-item"><button class="dock-asset ${a.id===selected?'selected':''} ${a.id===current?'is-current':''}" data-act="dock-select-asset" data-asset="${a.id}" aria-pressed="${a.id===selected}" title="选择 ${esc(assetLabel(a))}"><span class="dock-thumbnail">${assetBlob(a.id)?(a.kind==='video'?`<video muted preload="metadata" src="${assetBlob(a.id)}"></video>`:`<img src="${assetBlob(a.id)}" alt="">`):a.src?`<img src="${esc(a.src)}" alt="">`:svg(a.glyph||a.kind)}</span><b>${esc(assetLabel(a))}</b><small>${a.id===current?'当前正在使用':a.id===selected?'已选为候选':a.nativeCaseOnly?'原型示例素材':a.custom?'已上传素材':'可用素材'}</small></button><button class="favorite-button" data-act="favorite-asset" data-asset="${a.id}" aria-label="收藏 ${esc(assetLabel(a))}" aria-pressed="${!!store.favorites?.includes(a.id)}">${store.favorites?.includes(a.id)?'★':'☆'}</button></div>`).join('')||'<p class="hint">没有匹配素材，可以上传替换。</p>'):(tpl?tpl.slots.map(s=>`<button class="dock-asset ${s.id===state.slot?'selected':''}" data-act="select-slot" data-slot="${s.id}" data-hover-slot="${s.id}"><span class="dock-thumbnail">${svg(s.kind==='text'?'globe':assetOf(value(tpl.id,s))?.glyph||s.kind)}</span><b>${esc(s.label)}</b><small>${kindName(s.kind)}</small></button>`).join(''):'<p class="hint">当前案例没有可配置区域</p>')}</div>`:''}</section>`;
  }

  function inspector(tpl) {
    const s=tpl.slots.find(x=>x.id===state.slot);
    if(!s) return `<div class="inspector-head"><h2>内容</h2></div>
      <div class="inspector-empty">${svg('layers')}<p>从画板选择一个区域</p></div>`;
    const v=value(tpl.id,s),a=assetOf(v),editable=!state.comparePublished&&(can('edit')||can('translate'));
    const textSlot=s.text?s:tpl.slots.find(x=>x.id===s.textSlot);
    const hasDraft=hasDraftForSlot(tpl,s)||!!(textSlot&&hasDraftForSlot(tpl,textSlot));
    const textValue=textSlot?value(tpl.id,textSlot):null;
    const kind=kindName(s.kind);
    const refs=a?usageOfAsset(a.id):[];
    const models=assetModels(a).join(' / ')||(state.end==='mobile'?'全部型号':'通用');
    const textBlock=textSlot?`<section class="inspector-section">
        <h3 class="section-title">文案 · ${esc(D.locales.find(l=>l.id===state.locale).name)}</h3>
        <textarea id="slot-copy" data-act="edit-text" data-text-slot="${textSlot.id}" rows="2" dir="${state.locale==='ar'?'rtl':'auto'}" ${editable?'':'disabled'}>${esc(textValue.text[state.locale]||'')}</textarea>
        <div class="field-foot"><span data-copy-hint>${(textValue.text[state.locale]||'').length}${textSlot.maxChars?' / '+textSlot.maxChars:''} 字</span><button class="link-button" data-act="translate-slot" data-page="${tpl.id}" data-slot="${textSlot.id}">翻译 ${supportedLocales().length-1} 种语言</button></div>
      </section>`:'';
    const stateBlock=s.state?`<section class="inspector-section"><h3 class="section-title">状态</h3><div class="seg">${s.state.map(x=>`<button data-act="state" data-state="${x}" class="${(state.stateView?.[s.id]||'default')===x?'on':''}">${x==='sel'?'选中':'默认'}</button>`).join('')}</div></section>`:'';
    const draftBlock=hasDraft&&(can('edit')||can('translate'))?`<div class="inspector-draft"><span>有未发布修改</span><button class="link-button" data-act="restore-published" data-restore-button>恢复为已发布版本</button></div>`:'';
    const headBlock = `<div class="inspector-head"><div class="inspector-title"><h2>${esc(s.label)}</h2><span class="kind-chip">${kind}</span></div></div>`;
    const sceneList = refs.length ? refs : [{ page: tpl.name, pageId: tpl.id, slot: s.label, slotId: s.id }];
    const scenesBlock = `<section class="inspector-section"><h3 class="section-title">引用场景</h3><div class="scene-list">${sceneList.map(r => `<button class="scene-row ${r.pageId===tpl.id && r.slotId===s.id ? 'current' : ''}" data-act="reference-jump" data-page="${r.pageId}" data-slot="${r.slotId}"><span>${esc(r.page)}</span><b>${esc(r.slot)}</b></button>`).join('')}</div></section>`;
    return `${textBlock}
      ${headBlock}
      ${scenesBlock}
      ${stateBlock}
      ${draftBlock}`;
  }

  /* ---------------- 视图：音频 ---------------- */
  function audioPatch(soundId) { return store.audio[audioKey(soundId)] || {}; }
  function audioItem(soundId) {
    const base = D.audio.find(a => a.id === soundId);
    return Object.assign({}, base, audioPatch(soundId));
  }
  function audioDefs(model=state.model) {
    const ids=D.branchAudio?.[state.branch] || [];
    return D.audio.filter(a=>a.models.includes(model)&&ids.includes(a.id));
  }
  function audioIssues() {
    return Object.entries(store.audio).filter(([k,v])=>k.startsWith(bkey()+'|')&&v.dirty).flatMap(([k,v])=>{
      const id=k.split('|').pop();
      const locales=new Set([...Object.keys(v.changedLocales||{}),...Object.keys(v.clips||{})]);
      return [...locales].flatMap(locale=>{
        const reason=!String(v.text?.[locale]||'').trim()?'缺少播报文案':!v.clips?.[locale]?'需要上传对应语言音频':v.clipTexts?.[locale]!==v.text?.[locale]?'文案已变更，请重新替换音频':'';
        return reason?[{id,locale,reason}]:[];
      });
    });
  }
  function audioRowStatus(it) {
    if(it.changedLocales?.[state.locale] && (!it.clips?.[state.locale] || it.clipTexts?.[state.locale]!==it.text?.[state.locale])) return '文案已修改，待替换音频';
    if(it.clips?.[state.locale]) return !it.text?.[state.locale]?.trim()?'待补充文案':it.dirty?'已替换 · 待提交':'已保存';
    return it.audio?.[state.locale]?'原文件待接入':'该语言缺音频';
  }
  function viewAudio() {
    const all=audioDefs();
    const query=(state.audioQ||'').trim().toLowerCase();
    const items=all.filter(a=>(!state.scene||state.scene==='all'||a.scene===state.scene)&&(!query||[a.id,a.name,audioItem(a.id).text[state.locale]||''].some(x=>x.toLowerCase().includes(query))));
    const dirty=Object.entries(store.audio).filter(([k,v])=>k.startsWith(bkey()+'|')&&v.dirty).length;
    return `<div class="toolbar audio-table-head"><button class="quiet small" data-act="view" data-view="select">${svg('back')} 返回机型内容配置</button><div class="row spread"><div><h1>机器人音频</h1><p class="muted">${esc(branchName())} / ${esc(state.model)} · ${all.length} 条音频 · 仅替换现有条目</p></div><div class="row"><button data-act="save-draft">保存</button><button class="primary" data-act="submit" ${dirty&&can('submit')?'':'disabled'}>提交审核${dirty?' · '+dirty:''}</button></div></div>
      <div class="audio-filters"><label>版本 <select data-sel="branch" aria-label="音频版本">${D.branches.filter(b=>b.line==='robot').map(b=>`<option value="${b.id}" ${b.id===state.branch?'selected':''}>${esc(b.name)}</option>`).join('')}</select></label><label>机型 <select data-sel="model" aria-label="音频机型">${D.models.map(m=>`<option ${m===state.model?'selected':''}>${m}</option>`).join('')}</select></label><label>语言 <select data-sel="locale" aria-label="音频语言">${D.locales.map(l=>`<option value="${l.id}" ${l.id===state.locale?'selected':''}>${l.name}</option>`).join('')}</select></label><label>场景 <select data-audio-scene aria-label="音频场景"><option value="all">全部场景</option>${D.audioScenes.map(x=>`<option ${x===state.scene?'selected':''}>${esc(x)}</option>`).join('')}</select></label><input class="search" data-act="audio-search" aria-label="搜索音频" placeholder="搜索 ID、文件名或文案" value="${esc(state.audioQ||'')}"></div></div>
      <div class="content audio-table-content"><div class="audio-workflow"><span>① 选择语言</span><span>② 修改文案 / 替换音频</span><span>③ 试听核对</span><span>④ 提交审核与下发</span></div><div class="table-wrap"><table class="audio-file-table"><thead><tr><th>Sound ID</th><th>文件名 / 资源名</th><th>播报文案 · ${esc(localeName(state.locale))}</th><th>音频文件与试听</th><th>操作</th></tr></thead><tbody>${items.map(a=>{
        const it=audioItem(a.id),asset=allAssets().find(x=>x.id===it.clips?.[state.locale]),url=blobUrls[asset?.id],sample=it.src?.[state.locale];
        return `<tr data-audio-row="${a.id}"><td class="mono">${esc(a.id)}<small>${esc(a.scene)}</small></td><td class="audio-filename"><b>${esc(asset?.name||a.name)}</b><small>${asset?'当前语言文件':sample?'示例音频':'登记资源名 · 原文件未接入'}</small></td><td><textarea rows="2" data-act="audio-text" data-audio="${a.id}" data-locale="${state.locale}" aria-label="${a.id} 播报文案" dir="${state.locale==='ar'?'rtl':'auto'}" ${languageEditor()?'':'disabled'} placeholder="此语言尚无播报文案">${esc(it.text[state.locale]||'')}</textarea><span class="audio-row-status">${audioRowStatus(it)}</span></td><td>${url?`<audio controls preload="metadata" src="${url}" aria-label="${a.id} 音频试听"></audio><small>已保存到本机 · ${Math.round((asset.bytes||0)/1024)} KB</small>`:sample?`<audio controls preload="metadata" src="${sample}" aria-label="${a.id} 示例音频试听"></audio><small>示例音频 · 可试听</small>`:`<div class="audio-file-empty">${svg('audio')} ${it.audio[state.locale]?'原音频文件尚未接入':'尚无该语言音频'}<small>上传替换后可试听</small></div>`}</td><td><button class="small" data-act="upload-audio" data-audio="${a.id}" ${can('edit')?'':'disabled'}>替换音频</button></td></tr>`;
      }).join('')||'<tr><td colspan="5" class="empty">当前版本、机型下没有匹配的音频</td></tr>'}</tbody></table></div><p class="hint">替换仅影响 ${esc(branchName())} / ${esc(state.model)} / ${esc(localeName(state.locale))}。不支持新增或删除音频条目。示例音频由本机合成，仅用于试听演示；上传文件与草稿保存在本机。</p></div>`;
  }

  /* ---------------- 视图：发布 ---------------- */
  function releaseLabel(s) {
    return ({ review: '待审核', approved: '待发布', rolling: '下发中', completed: '下发成功', failed: '下发失败', paused: '已暂停', rolledback: '已回滚' }[s] || s);
  }
  function viewPublish() {
    const tab = state.publishTab || 'releases';
    const base = store.releases.filter(r=>(r.branch||'release/2.8')===state.branch && r.end===state.end && (r.model===contextModel()||(state.end==='mobile'&&D.models.includes(r.model))));
    const active = base.filter(r => ['review','approved','rolling','paused'].includes(r.status));
    const records = base.filter(r => ['completed','failed','rolledback'].includes(r.status));
    const list = (tab === 'records' ? records : active).slice().reverse();
    const tabs = `<div class="seg view-tabs"><button data-act="publish-tab" data-tab="releases" class="${tab==='releases'?'on':''}">发布单</button><button data-act="publish-tab" data-tab="records" class="${tab==='records'?'on':''}">发布记录</button><button data-act="publish-tab" data-tab="audit" class="${tab==='audit'?'on':''}">审计</button></div>`;
    if (tab === 'audit') return `<div class="toolbar"><div class="row spread"><div class="row"><h1>发布中心</h1>${tabs}</div></div></div>` + auditView();
    const rel = list.find(r => r.id === state.releaseId) || list[0];
    return `<div class="toolbar"><div class="row spread">
        <div class="row"><h1>发布中心</h1>${tabs}</div>
        <div class="row"><button class="quiet small" data-act="view" data-view="overview">返回首页</button><button data-act="new-release" ${pendingChanges().length ? '' : 'disabled'}>${svg('plus')} 用当前改动建发布单</button></div></div>
      ${contextBar()}
    </div>
    <div class="release-layout">
      <aside class="release-list">
        <h3>${tab === 'records' ? '发布记录' : '发布单'}</h3>
        ${list.length ? list.map(r => `<button class="release-item ${rel && r.id === rel.id ? 'active' : ''}" data-act="open-release" data-id="${r.id}">
          <b>${esc(r.title || r.id)}</b>
          <span class="tag ${r.status === 'completed' ? '' : r.status === 'rolledback' ? 'red' : 'amber'}">${releaseLabel(r.status)}</span>
          <i>${esc(r.id)} · v${r.from} → v${r.to}</i>
        </button>`).join('') : '<div class="empty small">还没有发布单</div>'}
      </aside>
      <section class="release-detail">${rel ? releaseDetail(rel) : '<div class="empty">选择或新建一条发布单</div>'}</section>
    </div>`;
  }

  function releaseDetail(r) {
    const targets = r.targets || [];
    const ds = r.deviceState || {};
    const stats = {
      pages: new Set((r.changes || []).map(c => c.pageId)).size,
      assets: (r.changes || []).filter(c => ['icon', 'image', 'video', '图标', '图片', '视频', '图标组'].includes(c.kind)).length,
      audio: (r.changes || []).filter(c => c.kind === '音频').length,
      texts: (r.changes || []).filter(c => c.kind === '文案').length,
      skipped: Object.values(ds).filter(x => x.state === 'skipped').length,
      ready: Object.values(ds).filter(x => x.state === 'ready').length,
      applied: Object.values(ds).filter(x => x.state === 'applied').length,
      failed: Object.values(ds).filter(x => x.state === 'failed').length
    };
    const unknownSn = targets.filter(sn => !deviceBySn(sn));
    const baselineStale = r.baseVersion != null && r.baseVersion < bundle().version && !r.baselineAck;
    const priorSn = new Set(store.releases.filter(x => x.id !== r.id).flatMap(x => x.targets || []));
    const reuseSn = targets.filter(sn => priorSn.has(sn)).length;
    const newSn = targets.length - reuseSn;
    const rows = targets.map(sn => {
      const d = deviceBySn(sn) || { sn, model: r.model, group: '—', client: '—', content: 0 };
      const st = ds[sn] || { state: 'pending', progress: 0 };
      return `<tr>
        <td class="mono">${esc(sn)}</td><td>${esc(d.group)}</td><td>${esc(d.client)}</td>
        <td>v${d.content}</td><td>v${r.to}</td>
        <td><span class="state s-${st.state}">${stateName(st.state)}</span></td>
        <td>${st.progress ? `<div class="progress"><span style="width:${st.progress}%"></span></div>` : '—'}</td>
        <td class="small muted">${esc(st.reason || '—')}</td>
        <td class="small">${st.state === 'pending' ? `<button class="quiet small" data-act="dev-online" data-sn="${esc(sn)}">上线并拉取</button>` : ''}${st.state === 'failed' ? `<button class="quiet small" data-act="dev-retry" data-sn="${esc(sn)}">重试</button>` : ''}${st.state === 'ready' ? `<button class="quiet small" data-act="dev-apply" data-sn="${esc(sn)}">立即切换</button>` : ''}</td>
      </tr>`;
    }).join('');

    return `
      <div class="release-head">
        <div><h2>${esc(r.id)}</h2><p class="muted small">${esc(r.type)} · ${esc(r.end)} / ${esc(r.model)} · ${esc(r.at || '')} · ${esc(r.by || 'lin')}</p></div>
        <div class="row">
          ${r.status === 'review' ? `<button data-act="approve" ${can('review') ? '' : 'disabled title="需要审核角色"'}>审核通过</button><button class="primary" disabled title="需审核通过">发布</button>` : ''}
          ${r.status === 'approved' ? `<button class="primary" data-act="publish" ${can('publish') && !baselineStale ? '' : 'disabled title="' + (baselineStale ? '基线已更新，请先确认' : '需要发布角色') + '"'}>开始下发</button>` : ''}
          ${r.status === 'rolling' ? `<button data-act="simulate-idle">模拟设备空闲窗口</button><button data-act="pause" ${can('publish') ? '' : 'disabled title="需要发布角色"'}>暂停</button>` : ''}
          ${r.status === 'completed' ? `<button data-act="fork-release" data-release="${esc(r.id)}">继续修改</button><button data-act="rollback" ${can('publish') ? '' : 'disabled title="需要发布角色"'}>回滚到 v${r.from}</button>` : ''}
          ${r.status === 'paused' ? `<button data-act="publish" ${can('publish') ? '' : 'disabled'}>继续</button><button data-act="rollback" ${can('publish') ? '' : 'disabled'}>回滚</button>` : ''}
        </div>
      </div>
      ${r.languageChanges?.length?`<div class="release-languages"><h3>多语言内容包</h3><p>随版本整体下发，设备按当前应用语言读取。未修改的语言保留原内容。</p>${r.languageChanges.map(x=>`<p><b>${esc(x.label)}</b> · ${x.locales.map(l=>esc(localeName(l))).join(' / ')}</p>`).join('')}<span class="hint">当前仅模拟下发，未连接真实机器人。</span></div>`:''}
      <div class="cards tight">
        <div class="card"><span class="muted small">本次改动</span><div class="number">${(r.changes || []).length}</div><span class="small muted">${stats.pages} 个页面 · 素材 ${stats.assets} · 文案 ${stats.texts} · 音频 ${stats.audio}</span></div>
        <div class="card"><span class="muted small">目标设备</span><div class="number">${targets.length}</div><span class="small muted">不兼容 ${stats.skipped} 台</span></div>
        <div class="card"><span class="muted small">已生效</span><div class="number">${stats.applied}</div><span class="small muted">等待生效 ${stats.ready} · 失败 ${stats.failed}</span></div>
      </div>
      ${baselineStale ? `<div class="release-warn"><div><b>基线已更新</b><span>提交时基于 v${r.baseVersion}，当前 v${bundle().version}</span></div><button class="small" data-act="ack-baseline">确认继续</button></div>` : ''}
      ${r.status === 'review' || r.status === 'approved' ? `<section class="release-sn">
        <div class="release-sn-head"><h3>下发设备</h3><span class="muted small" data-sn-count>${targets.length} 台 · 新增 ${newSn} · 复用 ${reuseSn}${unknownSn.length?' · '+unknownSn.length+' 个未登记':''}</span></div>
        <textarea rows="3" data-act="release-sn" placeholder="每行一个 SN，也可用逗号分隔；可直接粘贴代理商名单">${esc(targets.join('\n'))}</textarea>
        <div class="row"><button class="quiet small" data-act="release-sn-all">填入本机型全部设备</button><button class="quiet small" data-act="sn-from-last">复用上次名单</button><span class="hint">内容按机型编辑，SN 只决定这次下发给谁</span></div>
      </section>` : ''}
      ${r.status === 'review' || r.status === 'approved' ? preflightHTML(r, stats) : ''}
      ${(r.changes || []).length ? diffTable(r) : ''}
      <div class="table-wrap"><table>
        <thead><tr><th>设备</th><th>分组</th><th>软件版本</th><th>当前内容</th><th>目标</th><th>状态</th><th>进度</th><th>说明</th><th></th></tr></thead>
        <tbody>${rows || '<tr><td colspan="9" class="empty">尚未指定目标设备</td></tr>'}</tbody>
      </table></div>`;
  }

  function preflightHTML(r, stats) {
    const blocked = [];
    const warn = [];
    if (!r.changes || !r.changes.length) blocked.push('没有内容改动');
    const missingAudio = D.audio.filter(a => a.models.includes(r.model) && !a.audio['ar']).length;
    if (missingAudio) warn.push(`阿拉伯语缺 ${missingAudio} 条音频，该语言不会下发`);
    const inc = (r.targets || []).filter(sn => !compatible(deviceBySn(sn))).length;
    if (inc) warn.push(`${inc} 台客户端版本过低，将标记为不兼容并跳过`);
    return `<div class="preflight">
      <div class="row spread"><h3>预检报告</h3><span class="tag ${blocked.length ? 'red' : ''}">${blocked.length ? '存在阻断项' : '可发布'}</span></div>
      <div class="check-list">
        <div class="ok">${svg('check')} 当前为本地演示预检，真实兼容性需设备服务确认</div>
        <div class="ok">${svg('check')} 内容布局与样式固定；正式发布需客户端校验资源包</div>
        ${inc ? `<div class="warn">${svg('warn')} ${inc} 台设备客户端版本不满足，不接收本次更新</div>` : ''}
        ${missingAudio ? `<div class="warn">${svg('warn')} ${missingAudio} 条音频缺阿拉伯语，发布后该语言仍读旧音频</div>` : ''}
        ${blocked.map(b => `<div class="bad">${svg('warn')} ${esc(b)}</div>`).join('')}
      </div>
      <div class="preflight-foot">预计下载 ${(r.changes || []).length * 0.4 + 1.2} MB/台 · 灰度建议先 2 台测试机</div>
    </div>`;
  }
  const stateName = s => ({ pending: '待接收', downloading: '下载中', verifying: '校验中', ready: '等待生效', applied: '已生效', failed: '更新失败', skipped: '不兼容', rolledback: '已回滚' }[s] || s);
  const compatible = d => d && d.client >= '2.8.0' && (d.caps || []).includes('text.autoshrink');


  /* ---------------- 视图：内容包总览 ---------------- */
  function viewOverview() {
    const mobile=state.end==='mobile',line=mobile?'mobile':'robot',query=(state.versionQuery||'').trim().toLowerCase(),status=state.versionStatus||'all';
    const source=D.branches.filter(b=>b.line===line);
    const versions=source.filter(b=>{
      const stateName=b.client&&b.released?'released':'pending';
      return (status==='all'||stateName===status)&&(!query||[b.name,b.client,b.build,b.note].some(x=>String(x||'').toLowerCase().includes(query)));
    }).sort((a,b)=>String(b.released||b.build||'').localeCompare(String(a.released||a.build||'')));
    const pageSize=8,totalPages=Math.max(1,Math.ceil(versions.length/pageSize));
    state.versionPage=Math.max(1,Math.min(state.versionPage||1,totalPages));
    const pageItems=versions.slice((state.versionPage-1)*pageSize,state.versionPage*pageSize);
    const drafts=Object.values(store.drafts||{}).filter(d=>d.status==='draft').length;
    const awaiting=store.releases.filter(r=>['review','approved','rolling'].includes(r.status)).length;
    const currentLine=mobile?'掌上高仙 App':'机器人软件版本';
    const statusOptions = [['all','全部'],['released','已发布'],['pending','待确认']];
    return `<div class="content entry-page">
      <header class="entry-head">
        <div><h1>内容工作台</h1><p>选择应用端与机型，进入对应版本工作区。草稿按机型隔离，发布时再指定设备。</p></div>
        <div class="entry-links">
          <button data-act="view" data-view="drafts"><span>草稿箱</span><b>${drafts}</b></button>
          <button data-act="view" data-view="publish"><span>发布中心</span><b>${awaiting}</b></button>
        </div>
      </header>
      <div class="entry-body">
        <aside class="entry-pick">
          <section>
            <h3><span class="step-index">01</span> 应用端</h3>
            <div class="end-list">${D.ends.map(e => `<button class="end-row" data-act="entry-end" data-end="${e.id}" aria-pressed="${state.end===e.id}">${svg(e.id==='mobile'?'phone':'device')}<span><b>${esc(e.name)}</b><small>${e.id==='gmind'?'机器人本体屏':e.id==='deploy'?'机器人部署与维护':'移动端产品服务'}</small></span><i>${state.end===e.id?'✓':''}</i></button>`).join('')}</div>
          </section>
          ${mobile ? `<p class="app-scope-note">掌上高仙按 App 客户端版本管理，不区分机器人型号。</p>` : `<section><h3><span class="step-index">02</span> 机器人机型</h3><div class="model-grid">${D.models.map(m=>`<button data-act="select-model" data-model="${m}" aria-pressed="${state.model===m}" class="${state.model===m?'primary':''}">${m}</button>`).join('')}</div></section>`}
        </aside>
        <section class="entry-versions">
          <div class="entry-versions-toolbar">
            <div class="row"><h2>${esc(currentLine)}${mobile?'':' · '+esc(state.model)}</h2><span class="muted small">${versions.length} 个版本</span></div>
            <div class="row">
              <input class="search" data-act="version-search" aria-label="搜索版本" placeholder="搜索版本号" value="${esc(state.versionQuery||'')}">
              <select data-version-status aria-label="版本状态">${statusOptions.map(([id,label])=>`<option value="${id}" ${status===id?'selected':''}>${label}</option>`).join('')}</select>
            </div>
          </div>
          <div class="version-table">
            <div class="version-table-head"><span>版本</span><span>客户端</span><span>发布日期</span><span>内容范围</span><span></span></div>
            ${pageItems.map(b=>`<button class="version-row" data-act="entry-version" data-branch="${b.id}">
              <b>${esc(b.name)}</b>
              <span class="mono">v${esc(b.client)}</span>
              <span>${esc(b.released||'待确认')}</span>
              <span class="muted">UI · 素材${mobile?'':' · 音频'}</span>
              <strong>进入工作区 →</strong>
            </button>`).join('') || '<p class="empty">没有匹配的版本</p>'}
          </div>
          <div class="entry-pager"><button data-act="version-page" data-page="${state.versionPage-1}" ${state.versionPage<=1?'disabled':''}>上一页</button><span>第 ${state.versionPage} / ${totalPages} 页</span><button data-act="version-page" data-page="${state.versionPage+1}" ${state.versionPage>=totalPages?'disabled':''}>下一页</button></div>
        </section>
      </div>
    </div>`;
  }
  function viewSelect(){return viewOverview();}
  function confirmAssetApply(assetId) {
    const tpl=template(state.page),slot=tpl?.slots.find(s=>s.id===state.slot),asset=allAssets().find(a=>a.id===assetId);
    if(!slot)return toast('请先在画板选择要替换的区域');
    if(!asset)return toast('素材不存在或已移除');
    if((slot.kind==='mode'?'icon':slot.kind)!==asset.kind)return toast('素材类型与当前区域不匹配');
    if(value(state.page,slot).asset===assetId)return toast('该素材已用于当前区域');
    state.pendingAssetApply={assetId,context:bkey(),pageId:state.page,slotId:slot.id};
    openModal(`<h2>确认应用素材</h2><p>将 <b>${esc(assetLabel(asset))}</b> 应用到当前选中区域？</p><div class="apply-confirm-context"><span>版本范围</span><b>${esc(branchName())} · ${esc(contextLabel())}</b><span>替换位置</span><b>${esc(tpl.name)} → ${esc(slot.label)}</b></div><p class="hint">本次只替换这个区域，不影响该素材的其他引用。</p><div class="modal-actions"><button data-act="close">取消</button><button class="primary" data-act="confirm-asset-apply">确认应用</button></div>`, 'apply-confirm-dialog');
  }
  function confirmLibraryFileReplace(assetId) {
    const asset=allAssets().find(a=>a.id===assetId);
    if(!can('edit'))return toast('当前角色不能替换素材文件');
    if(!asset||asset.kind==='audio')return toast('该素材类型需通过对应内容流程维护');
    const refs=usageOfAsset(assetId),context=bkey();
    state.pendingLibraryReplace={assetId,context};
    openModal(`<h2>替换素材文件</h2><p><b>${esc(assetLabel(asset))}</b></p><p class="muted">将替换当前内容范围内的素材文件，并同步更新 ${refs.length} 处引用；不会自动修改其他版本、端或机型。</p><div class="apply-confirm-context"><span>当前范围</span><b>${esc(branchName())} · ${esc(contextLabel())}</b><span>素材格式</span><b>${asset.kind==='video'?'MP4 / WebM':'PNG / JPG / WebP'}</b></div><p class="hint">新文件仅保存在本机浏览器，仍需提交内容审核；这是原型素材管理操作，不会下发真实设备。</p><div class="modal-actions"><button data-act="close">取消</button><button class="primary" data-act="confirm-library-replace" data-asset="${esc(assetId)}">选择新文件</button></div>`, 'apply-confirm-dialog');
  }
  function confirmLibraryFileRestore(assetId) {
    const asset=allAssets().find(a=>a.id===assetId),override=activeAssetOverride(assetId);
    if(!asset||!override||override.source)return toast('该素材当前没有文件替换记录');
    state.pendingLibraryRestore={assetId,context:bkey()};
    const refs=usageOfAsset(assetId);
    const previous=override.history?.at(-1),targetName=previous?.source?asset.name:(previous?.name||asset.name);
    openModal(`<h2>恢复上一版素材</h2><p>将 <b>${esc(assetLabel(asset))}</b> 恢复为“${esc(targetName)}”，并同步更新当前范围内 ${refs.length} 处引用。</p><p class="hint">如果之前没有其他替换版本，将恢复为内置原始素材。恢复会记入草稿，确认后仍可继续替换。</p><div class="modal-actions"><button data-act="close">取消</button><button class="primary" data-act="confirm-library-restore" data-asset="${esc(assetId)}">确认恢复</button></div>`, 'apply-confirm-dialog');
  }
  function chooseLibraryReplacement(assetId,context) {
    const asset=allAssets().find(a=>a.id===assetId);if(!asset)return;
    const accept=asset.kind==='video'?'video/mp4,video/webm':'image/png,image/jpeg,image/webp';
    chooseFile(accept,async file=>{
      if(context!==bkey())throw Error('版本范围已变化，请重新选择素材');
      const isVideo=file.type.startsWith('video/'),isImage=file.type.startsWith('image/');
      if((asset.kind==='video'&&!isVideo)||(asset.kind!=='video'&&!isImage))throw Error('素材类型不匹配');
      const limitMB=(asset.kind==='video'?(store.settings?.videoMaxMB||50):(store.settings?.imageMaxMB||5));
      if(!file.size||file.size>limitMB*1024*1024)throw Error('素材文件为空或超过 '+limitMB+' MB');
      const fileId='asset_file_'+crypto.randomUUID();await mediaPut(fileId,file);
      if(context!==bkey())throw Error('版本范围已变化，请重新选择素材');
      store.assetOverrides=store.assetOverrides||{};store.assetOverrides[context]=store.assetOverrides[context]||{};
      const previous=activeAssetOverride(assetId),history=[...(previous?.history||[]),{fileId:previous?.fileId,name:previous?.name||asset.name,kind:previous?.kind||asset.kind,bytes:previous?.bytes||0,source:previous?.source!==false}].slice(-10);
      store.assetOverrides[context][assetId]={fileId,name:file.name,kind:asset.kind,bytes:file.size,source:false,history,dirty:true,at:new Date().toISOString()};
      blobUrls[fileId]=URL.createObjectURL(file);
      if(!save())throw Error('素材信息保存失败，请释放浏览器存储空间');
      render();toast('素材文件已替换 · 当前范围的引用已同步预览');
    });
  }
  function restoreLibraryReplacement(assetId,context) {
    if(context!==bkey())return toast('版本范围已变化，请重新确认');
    const asset=allAssets().find(a=>a.id===assetId),published=store.publishedAssetOverrides?.[context]?.[assetId],current=activeAssetOverride(assetId);
    if(!asset)return;
    store.assetOverrides=store.assetOverrides||{};store.assetOverrides[context]=store.assetOverrides[context]||{};
    const history=[...(current?.history||[])],previous=history.pop()||{source:true,name:asset.name,kind:asset.kind};
    const sameAsPublished=(!published&&previous.source)||(published&&published.source===previous.source&&published.fileId===previous.fileId&&published.name===previous.name);
    if(sameAsPublished&&!published)delete store.assetOverrides[context][assetId];
    else store.assetOverrides[context][assetId]={...previous,history,dirty:!sameAsPublished,at:new Date().toISOString()};
    if(!Object.keys(store.assetOverrides[context]).length)delete store.assetOverrides[context];
    save();render();toast('已恢复上一版素材');
  }
  function assetLibraryCard(a) {
    const override=activeAssetOverride(a.id),preview=assetBlob(a.id),canReplace=a.kind!=='audio';
    const visual=preview?(a.kind==='video'?`<video controls src="${preview}"></video>`:a.kind==='audio'?`<audio controls src="${preview}"></audio>`:`<img src="${preview}" alt="${esc(assetLabel(a))}">`):a.src?`<img src="${esc(a.src)}" alt="${esc(a.name)}">`:svg(a.glyph||a.kind);
    return `<article class="card asset-library-card"><div class="library-preview">${visual}</div><h3>${esc(assetLabel(a))}</h3><p class="hint">${a.nativeCaseOnly?'原表裁图 · 开发原型示例':kindName(a.kind)+' · '+(a.custom?'本机已保存':'内置示例')} · ${esc(assetModels(a).join(' / ') || a.model || '通用')}${override&&!override.source?' · 当前范围已替换':''}</p><div class="asset-card-actions"><div class="asset-card-icons"><button class="asset-action-icon" data-act="asset-usage" data-asset="${a.id}" aria-label="查看 ${esc(assetLabel(a))} 引用" title="查看引用">${svg('eye')}</button>${canReplace?`<button class="asset-action-icon" data-act="replace-library-file" data-asset="${a.id}" aria-label="替换素材文件 ${esc(assetLabel(a))}" title="替换素材文件">${svg('refresh')}</button><button class="asset-action-icon restore ${override&&!override.source?'':'is-unavailable'}" data-act="restore-library-file" data-asset="${a.id}" aria-label="恢复上一版或原始素材 ${esc(assetLabel(a))}" title="${override&&!override.source?'恢复上一版素材':'尚无替换版本'}" ${override&&!override.source?'':'disabled'}>${svg('undo')}</button>`:''}</div>${canReplace?`<button class="primary library-apply-button" data-act="library-apply" data-asset="${a.id}">${svg('refresh')} 应用到当前区域</button>`:''}</div></article>`;
  }
  function viewAssets() {
    const tab = state.assetTab || 'library';
    const list=allAssets().filter(a=>(state.end==='mobile'?appAssetMatchesModel(a,state.assetModelFilter):(!a.model||a.model===state.model))&&(state.libraryType==='all'||!state.libraryType||a.kind===state.libraryType)&&(!state.q||assetLabel(a).toLowerCase().includes(state.q.toLowerCase())));
    const tabs = `<div class="seg view-tabs"><button data-act="asset-tab" data-tab="library" class="${tab==='library'?'on':''}">素材</button><button data-act="asset-tab" data-tab="spec" class="${tab==='spec'?'on':''}">规范</button></div>`;
    const head = `<div class="toolbar"><div class="row spread"><div class="row"><h1>素材库</h1>${tabs}</div><div class="row">${tab==='library'?'<button data-act="view" data-view="editor">返回页面</button><button class="primary" data-act="library-upload">上传素材</button>':''}</div></div>${tab==='library'?contextBar({locale:false}):''}</div>`;
    if (tab==='spec') return head + specView();
    return head + `<div class="content"><div class="row asset-library-filters"><input class="search" data-act="q" aria-label="搜索素材" placeholder="搜索素材名称" value="${esc(state.q)}">${state.end==='mobile'?`<label class="asset-model-scope">适用型号<select data-asset-model aria-label="按机器人型号筛选素材"><option value="all">全部型号</option>${D.mobileModels.map(m=>`<option value="${esc(m)}" ${state.assetModelFilter===m?'selected':''}>${esc(m)}</option>`).join('')}</select></label>`:''}${['all','image','icon','video','audio'].map(k=>`<button data-act="library-filter" data-kind="${k}" class="${(state.libraryType||'all')===k?'primary':''}">${({all:'全部',image:'图片',icon:'图标',video:'视频',audio:'音频'})[k]}</button>`).join('')}</div><div class="library-grid">${list.map(assetLibraryCard).join('')||'<div class="empty">暂无匹配素材，可以先上传。</div>'}</div></div>`;
  }

  /* ---------------- 视图：素材库 ---------------- */
  /* ---------- 上传素材 ---------- */
  async function importFile(file, kind) {
    if (!file || !/^(image\/(png|jpeg|webp)|video\/(mp4|webm)|audio\/)/.test(file.type)) throw new Error('请选择 PNG、JPG、WebP、MP4、WebM 或音频文件');
    const capMB = kind === 'video' ? (store.settings?.videoMaxMB || 50) : (store.settings?.imageMaxMB || 5);
    if (file.size > capMB * 1024 * 1024) throw new Error('单个素材请小于 ' + capMB + ' MB');
    const scope=bkey(), model=state.end==='mobile'?null:state.model;
    const id = 'up_' + crypto.randomUUID();
    await mediaPut(id, file);
    if(scope!==bkey()) throw new Error('当前版本或机型已变化，请重新上传');
    const asset = {id, name:file.name, kind:kind || file.type.split('/')[0], scope, model, models:state.end==='mobile'?[...(D.mobileModels||[])]:[state.model], custom:true, bytes:file.size};
    store.custom.push(asset); blobUrls[id] = URL.createObjectURL(file); if(!save()) throw new Error('素材信息保存失败，请释放浏览器存储空间'); return asset;
  }
  function chooseFile(accept, callback) {
    const input = document.createElement('input'); input.type='file'; input.accept=accept;
    input.onchange=async()=> { try { if(input.files[0]) await callback(input.files[0]); } catch(e) { toast(e.message || '文件保存失败'); } }; input.click();
  }
  function openUpload() {
    if (!can('edit')) return toast('当前角色不能上传');
    const tpl = template(state.page); const slot = tpl?.slots.find(s=>s.id===state.slot);
    if (!slot || !['image','icon','mode','video'].includes(slot.kind)) return toast('请先在画板选中要替换的图片、图标或视频');
    const ctx=bkey(), page=state.page, sid=state.slot;
    chooseFile(slot.kind==='video'?'video/mp4,video/webm':'image/png,image/jpeg,image/webp', async file=> {
      if(ctx!==bkey() || page!==state.page) throw new Error('编辑位置已变化，请重新选择文件');
      const kind=slot.kind==='mode'?'icon':slot.kind;
      if((kind==='video')!==file.type.startsWith('video/')) throw new Error('素材类型不匹配');
      const a=await importFile(file,kind); if(ctx!==bkey()) throw new Error('当前版本或机型已变化，请重新上传');setEdit(page,sid,{asset:a.id}); state.dockSelectedAsset=null;state.dockFilter='recent';state.dockQuery='';state.revealAsset=a.id;state.dockCollapsed=false;render();toast('已上传并应用到当前区域');
    });
  }
  function validateAudio(file) {
    return new Promise((resolve,reject)=>{
      const url=URL.createObjectURL(file),audio=new Audio();
      const timer=setTimeout(()=>finish(new Error('音频读取超时，请检查格式')),10000);
      function finish(error){clearTimeout(timer);audio.onloadedmetadata=null;audio.onerror=null;audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url);error?reject(error):resolve();}
      audio.onloadedmetadata=()=>finish(Number.isFinite(audio.duration)&&audio.duration>0?null:new Error('音频时长无效'));
      audio.onerror=()=>finish(new Error('浏览器无法播放此音频，请选择可播放的 WAV、MP3 等文件'));
      audio.preload='metadata';audio.src=url;
    });
  }
  function uploadAudio() {
    if(!can('edit')) return toast('当前角色不能替换音频');
    const id=state.audioId, locale=state.locale, ctx=bkey();
    chooseFile('audio/*',async file=> {
      if(!file.type.startsWith('audio/')) throw new Error('请选择音频文件');
      if(ctx!==bkey() || id!==state.audioId) throw new Error('编辑位置已变化，请重新选择');
      if(!file.size) throw new Error('音频文件为空');
      const clipText=audioItem(id).text[locale]||'';
      await validateAudio(file);
      if(ctx!==bkey()) throw new Error('当前版本或机型已变化，请重新替换');
      const a=await importFile(file,'audio'); const it=audioItem(id);
      store.audio[audioKey(id)]={...audioPatch(id),clips:{...(it.clips||{}),[locale]:a.id},clipTexts:{...(it.clipTexts||{}),[locale]:clipText},changedLocales:{...(it.changedLocales||{}),[locale]:true},audio:{...it.audio,[locale]:true},audioVersion:it.textVersion,dirty:true};
      save(); render(); toast('音频已保存，请试听核对文案');
    });
  }

  function textRows() {
    const rows = [];
    templatesFor(state.end).filter(t=>pageDefs(state.end,state.model).some(p=>p.templateId===t.id)).forEach(tpl => {
      tpl.slots.forEach(slot => {
        if (!slot.text) return;
        const v = value(tpl.id, slot);
        const max = slot.maxChars || 14;
        const missing = D.locales.filter(l => !String(v.text[l.id] || '').trim()).length;
        const over = D.locales.filter(l => String(v.text[l.id] || '').length > max).length;
        rows.push({ tpl, slot, v, max, missing, over });
      });
    });
    return rows;
  }

  function viewI18n() {
    const rows = textRows();
    const f = state.i18nFilter;
    const shown = rows.filter(r => f === 'all' || (f === 'missing' && r.missing) || (f === 'over' && r.over));
    const cells = rows.length * D.locales.length;
    const filled = rows.reduce((n, r) => n + D.locales.filter(l => String(r.v.text[l.id] || '').trim()).length, 0);
    const coverage = cells ? Math.round((filled / cells) * 100) : 0;
    return `<div class="toolbar">
      <div class="row spread">
        <div class="page-head"><h1>多语言校对</h1><span class="muted small">${rows.length} 条文案 · ${D.locales.length} 种语言</span></div>
        <div class="row">
          <button class="small" data-act="translation-center">同步与校对 ${translationIssues().length || ''}</button><span class="tag ${coverage < 100 ? 'amber' : ''}">覆盖率 ${coverage}%</span>
          <button class="small" data-act="i18n-filter" data-f="all">全部</button>
          <button class="small ${f === 'missing' ? 'on' : ''}" data-act="i18n-filter" data-f="missing">缺译 ${rows.reduce((n, r) => n + (r.missing ? 1 : 0), 0)}</button>
          <button class="small ${f === 'over' ? 'on' : ''}" data-act="i18n-filter" data-f="over">超长 ${rows.reduce((n, r) => n + (r.over ? 1 : 0), 0)}</button>
        </div>
      </div>
      ${contextBar()}
    </div>
    <div class="i18n-layout">
      <section class="i18n-main">
        <div class="matrix-wrap"><table class="matrix">
          <thead><tr><th class="sticky-col">页面 / 素材位</th>
            ${D.locales.map(l => {
              const n = rows.filter(r => String(r.v.text[l.id] || '').trim()).length;
              return `<th><span>${esc(l.short)}</span><i class="${n === rows.length ? 'ok' : 'no'}">${n}/${rows.length}</i></th>`;
            }).join('')}
          </tr></thead>
          <tbody>${shown.map(r => `<tr>
            <td class="sticky-col"><b>${esc(r.tpl.name)}</b><i>${esc(r.slot.label)}</i></td>
            ${D.locales.map(l => {
              const t = String(r.v.text[l.id] || '');
              const over = t.length > r.max;
              const empty = !t.trim();
              const sel = state.cell && state.cell.pageId === r.tpl.id && state.cell.slotId === r.slot.id && state.cell.locale === l.id;
              return `<td class="mcell ${empty ? 'empty' : ''} ${over ? 'over' : ''} ${sel ? 'sel' : ''}"
                data-act="cell" data-page="${r.tpl.id}" data-slot="${r.slot.id}" data-locale="${l.id}"
                title="${esc(t || '缺译')}">${empty ? '<span class="miss">缺</span>' : esc(t.length > 16 ? t.slice(0, 16) + '…' : t)}</td>`;
            }).join('')}
          </tr>`).join('') || '<tr><td class="sticky-col">—</td><td colspan="8" class="empty">没有符合筛选的文案</td></tr>'}</tbody>
        </table></div>
      </section>
      <aside class="right">${state.cell ? i18nEditor() : i18nSummary(rows)}</aside>
    </div>`;
  }

  function i18nSummary(rows) {
    const per = D.locales.map(l => ({ l, n: rows.filter(r => String(r.v.text[l.id] || '').trim()).length }));
    return `<h3>语言覆盖</h3>
      <div class="prop">${per.map(p => `<div class="kv"><span>${esc(p.l.name)}</span><b class="${p.n === rows.length ? '' : 'over'}">${p.n}/${rows.length}</b></div>`).join('')}</div>
      <div class="legend"><span class="miss">缺</span>缺译，设备回退中文<span class="over-mark"></span>超出字数</div>`;
  }

  function i18nEditor() {
    const { pageId, slotId, locale } = state.cell;
    const tpl = template(pageId);
    const slot = tpl.slots.find(x => x.id === slotId);
    if (!slot) return '';
    const v = value(pageId, slot);
    const txt = v.text[locale] || '';
    const max = slot.maxChars || 0;
    const over = max && txt.length > max;
    return `<h3>${esc(slot.label)}</h3>
      <div class="prop">
        <div class="kv"><span>页面</span><b>${esc(tpl.name)}</b></div>
        <div class="kv"><span>语言</span><b>${esc(D.locales.find(l => l.id === locale).name)}</b></div>
        <div class="kv"><span>资源键</span><b class="mono small">${esc(slot.id)}</b></div>
      </div>
      <div class="prop"><label>文案</label>
        <textarea rows="5" data-act="i18n-text" ${can('edit') || can('translate') ? '' : 'disabled'}>${esc(txt)}</textarea>
        <div class="hint ${over ? 'warn' : ''}">${txt.length}${max ? ' / ' + max : ''} 字符${over ? ' · 超出会被截断' : ''}</div>
        <button class="small" data-act="translate-slot" data-page="${pageId}" data-slot="${slotId}">同步与校对其他语言</button>
      </div>
      <div class="prop"><h4>同一条的其他语言</h4>
        ${D.locales.filter(l => l.id !== locale).map(l => {
          const t = String(v.text[l.id] || '');
          return `<div class="kv"><span>${esc(l.name)}</span><b class="${t ? '' : 'over'}">${t ? esc(t.slice(0, 18)) + (t.length > 18 ? '…' : '') : '缺译'}</b></div>`;
        }).join('')}
      </div>`;
  }

  /* ---------------- 视图：设置 ---------------- */
  function settingsDefaults() {
    return Object.assign({ defaultLocale:'zh-Hans', imageMaxMB:5, videoMaxMB:50, formats:{png:true,jpg:true,webp:true,mp4:true}, grayPercent:10, autoRollback:true, requireZeroMissing:false, notifyReview:true, notifyFailure:true }, store.settings||{});
  }
  function settingsView() {
    const st=settingsDefaults();
    const perms=[['编辑','edit'],['翻译','translate'],['提交审核','submit'],['审核','review'],['发布','publish'],['回滚','rollback']];
    const toggle=(key,label,on)=>`<div class="setting-row"><span class="setting-label">${label}</span><label class="switch"><input type="checkbox" data-act="setting-bool" data-key="${key}" ${on?'checked':''} aria-label="${label}"><span></span></label></div>`;
    return `<div class="toolbar"><div class="row spread"><div class="page-head"><h1>设置</h1></div><div class="row"><span class="muted small">只影响本机</span></div></div></div>
    <div class="content settings-page">

      <section class="settings-block"><h3>内容</h3>
        <div class="setting-row"><span class="setting-label">默认语言</span><select data-act="setting-select" data-key="defaultLocale" aria-label="默认语言">${D.locales.map(l=>`<option value="${l.id}" ${st.defaultLocale===l.id?'selected':''}>${esc(l.name)}</option>`).join('')}</select></div>
        <div class="setting-row"><span class="setting-label">允许格式</span><div class="chip-row">${[['png','PNG'],['jpg','JPG'],['webp','WebP'],['mp4','MP4']].map(([k,n])=>`<button class="chip ${st.formats[k]?'on':''}" data-act="setting-format" data-format="${k}" aria-pressed="${!!st.formats[k]}">${n}</button>`).join('')}</div></div>
        <div class="setting-row"><span class="setting-label">图片上限</span><div class="input-unit"><input type="number" min="1" max="50" value="${st.imageMaxMB}" data-act="setting-number" data-key="imageMaxMB" aria-label="图片上限 MB"><span>MB</span></div></div>
        <div class="setting-row"><span class="setting-label">视频上限</span><div class="input-unit"><input type="number" min="1" max="500" value="${st.videoMaxMB}" data-act="setting-number" data-key="videoMaxMB" aria-label="视频上限 MB"><span>MB</span></div></div>
      </section>
      <section class="settings-block"><h3>发布</h3>
        <div class="setting-row"><span class="setting-label">灰度比例</span><div class="input-unit"><input type="number" min="0" max="100" step="5" value="${st.grayPercent}" data-act="setting-number" data-key="grayPercent" aria-label="灰度比例"><span>%</span></div></div>
        ${toggle('autoRollback','失败自动回滚',st.autoRollback)}
        ${toggle('requireZeroMissing','缺译清零后才能发布',st.requireZeroMissing)}
      </section>
      <section class="settings-block"><h3>通知</h3>
        ${toggle('notifyReview','审核结果',st.notifyReview)}
        ${toggle('notifyFailure','发布失败',st.notifyFailure)}
      </section>
      <section class="settings-block"><h3>本机数据</h3>
        <div class="setting-row"><span class="setting-label">草稿与配置</span><div class="row"><button data-act="export-data">导出 JSON</button><button class="danger" data-act="clear-data">清除</button></div></div>
        <div class="setting-row"><span class="setting-label">内置演示数据</span><button class="quiet" data-act="reset">重置演示</button></div>
      </section>
    </div>`;
  }

  function viewDrafts() {
    const drafts = Object.keys(store.drafts || {}).filter(k => store.drafts[k].status === 'draft').map(k => {
      const meta = store.drafts[k];
      const pages = store.edits[k] || {};
      const n = Object.keys(pages).reduce((a, p) => a + Object.keys(pages[p] || {}).length, 0);
      return { key: k, meta, n };
    }).filter(d => d.n > 0).sort((a, b) => String(b.meta.updatedAt).localeCompare(String(a.meta.updatedAt)));
    const rows = drafts.map(d => `<tr>
      <td><input class="draft-remark" data-act="draft-remark" data-key="${esc(d.key)}" maxlength="30" placeholder="备注（必填，30 字）" value="${esc(d.meta.remark || '')}" aria-label="草稿备注"></td>
      <td class="small muted">${esc(d.meta.branch)} · ${esc(d.meta.end)} / ${esc(d.meta.model)}</td>
      <td>基于 v${d.meta.baseVersion} · ${d.n} 处改动</td>
      <td class="small muted">${esc(new Date(d.meta.updatedAt || Date.now()).toLocaleString('zh-CN', { hour12: false }).slice(0, 16))}</td>
      <td><button class="quiet small" data-act="draft-diff" data-key="${esc(d.key)}">查看改动</button><button class="quiet small" data-act="resume-draft" data-key="${esc(d.key)}">继续编辑</button></td>
    </tr>`).join('');
    return `<div class="toolbar"><div class="row spread"><div class="page-head"><h1>草稿箱</h1><span class="muted small">从机型进入编辑后自动保存到这里</span></div><div class="row"><button class="quiet small" data-act="view" data-view="overview">返回首页</button></div></div></div>
    <div class="content"><section class="settings-block"><h3>草稿</h3>
      <div class="table-wrap"><table><thead><tr><th>备注</th><th>范围</th><th>内容</th><th>更新于</th><th></th></tr></thead>
      <tbody>${rows || '<tr><td colspan="5" class="empty">还没有草稿。从机型进入工作区，改动会自动保存为草稿。</td></tr>'}</tbody></table></div>
    </section></div>`;
  }

  function specView() {
    return `<div class="content">
      <section class="settings-block"><h3>模板与素材位</h3>
        <div class="table-wrap"><table><thead><tr><th>页面</th><th>端</th><th>模板版本</th><th>素材位</th><th>可配属性</th></tr></thead>
        <tbody>${D.templates.map(t=>`<tr><td><b>${esc(t.name)}</b> <span class="mono small muted">${esc(t.id)}</span></td><td>${esc(D.ends.find(e=>e.id===t.end).name)}</td><td>v${t.templateVersion}</td><td>${t.slots.length}</td><td class="small muted">${Array.from(new Set(t.slots.map(s=>s.kind))).map(k=>({text:'文案',icon:'图标',image:'图片',video:'视频',mode:'图标组'}[k])).join(' · ')}</td></tr>`).join('')}</tbody></table></div>
      </section>
      <section class="settings-block"><h3>客户端能力</h3>
        <div class="chip-row">${D.capabilities.map(c=>`<span class="chip"><b>${esc(c.id)}</b>${esc(c.name)}</span>`).join('')}</div>
      </section>
    </div>`;
  }

  function auditView() {
    return `<div class="content"><div class="table-wrap"><table><thead><tr><th>时间</th><th>操作人</th><th>动作</th><th>对象</th><th>详情</th><th>结果</th></tr></thead>
      <tbody>${(D.audit||[]).map(a=>`<tr><td class="mono small">${esc(a.at)}</td><td>${esc(a.who)}</td><td>${esc(a.action)}</td><td class="mono small">${esc(a.target)}</td><td class="small muted">${esc(a.detail)}</td><td><span class="tag ${/完成|通过/.test(a.result)?'ok':/失败/.test(a.result)?'red':/回滚/.test(a.result)?'amber':'gray'}">${esc(a.result)}</span></td></tr>`).join('')}</tbody>
    </table></div></div>`;
  }

  function diffTable(r) {
    return `<div class="diff-block">
      <div class="row spread"><h3>变更 diff</h3><span class="muted small">${r.changes.length} 处</span></div>
      <div class="table-wrap"><table class="diff-table">
        <thead><tr><th>页面</th><th>素材位</th><th>类型</th><th>改前</th><th>改后</th></tr></thead>
        <tbody>${r.changes.map(c => `<tr>
          <td>${esc(c.page || '')}</td><td>${esc(c.slot || '')}</td><td class="small muted">${esc(c.kind || '')}</td>
          <td class="before">${esc(c.before || '—')}</td><td class="after">${esc(c.after || '—')}</td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>`;
  }

  /* ---------------- 渲染 ---------------- */
  function fitScreens() {
    document.querySelectorAll('.screen').forEach(sc => {
      const pg = sc.querySelector('.pg');
      if (!pg) return;
      const w = parseFloat(pg.dataset.w) || 1024;
      const dockWrap=sc.closest('.dock-workspace')?.querySelector('.canvas-wrap');
      const avail = dockWrap ? dockWrap.clientWidth : sc.clientWidth;
      if (!avail) return;
      const maxWidth=sc.classList.contains('is-phone')?Math.min(avail,330):avail;
      const heightFit=dockWrap?Math.max(100,dockWrap.clientHeight-12)/pg.offsetHeight:Infinity;
      const k = sc.closest('.preview-frame') || state.zoom==='fit' ? Math.min(1.25, maxWidth / w,heightFit) : Number(state.zoom)/100;
      if(dockWrap) sc.style.width=Math.round(w*k)+'px';
      pg.style.transform = 'scale(' + k + ')';
      sc.style.height = Math.round(pg.offsetHeight * k) + 'px';
      const zl=document.querySelector('[data-zoom-label]'); if(zl&&!sc.closest('.preview-frame')) zl.textContent='画板缩放 '+Math.round(k*100)+'%';
    });
  }

  function decorateSelection() {
    document.querySelectorAll('.sel-handles,.sel-size').forEach(n => n.remove());
    const el = document.querySelector('.native-target.is-selected') || document.querySelector('.slot.is-selected');
    if (!el) return;
    const h = document.createElement('span');
    h.className = 'sel-handles';
    h.innerHTML = '<i data-p="nw"></i><i data-p="ne"></i><i data-p="sw"></i><i data-p="se"></i>';
    el.appendChild(h);
    const b = document.createElement('b');
    b.className = 'sel-size';
    b.textContent = el.offsetWidth + ' × ' + el.offsetHeight;
    el.appendChild(b);
  }

  function checkOverflow() {
    let n = 0, missing = 0;
    document.querySelectorAll('.slot-txt, .mode-tx, .entry-tx').forEach(el => {
      const over = el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
      el.classList.toggle('is-overflow', over);
      if (over) n++;
      if (el.classList.contains('is-missing')) missing++;
    });
    const badge = document.querySelector('[data-overflow-badge]');
    if (badge) badge.textContent = n ? n + ' 处文案超出可视宽度' : '';
    const mb = document.querySelector('[data-missing-badge]');
    if (mb) mb.textContent = missing ? missing + ' 处缺译，画板显示中文' : '';
  }

  function render() {
    const beforeContext=state.branch+'|'+state.end;normalizeVersionContext();if(state.view==='editor'&&!supportedLocales().some(l=>l.id===state.locale))state.locale=supportedLocales()[0]?.id||'zh-Hans';if(beforeContext!==state.branch+'|'+state.end)syncUrl();
    const oldWrap=document.querySelector('.canvas-wrap');
    if(state.view==='editor'&&state.renderedPage===preferenceKey()&&!state.pendingScroll&&oldWrap)state.pendingScroll={scrollLeft:oldWrap.scrollLeft,scrollTop:oldWrap.scrollTop};
    state.renderedPage=state.view==='editor'?preferenceKey():null;
    let html = '';
    if (state.view === 'overview') html = viewOverview();
    else if (state.view === 'select') html = viewSelect();
    else if (state.view === 'assets') html = viewAssets();
    else if (state.view === 'i18n') html = viewI18n();
    else if (state.view === 'settings') html = settingsView();
    else if (state.view === 'drafts') html = viewDrafts();
    else if (state.view === 'editor') html = viewEditor();
    else if (state.view === 'audio') html = viewAudio();
    else html = viewPublish();
    if(state.view==='editor'){store.pagePreferences=store.pagePreferences||{};store.pagePreferences[preferenceKey()]={...(store.pagePreferences[preferenceKey()]||{}),slot:state.slot,zoom:state.zoom,navigator:state.navigator};}
    const readOnly = !can('edit') && !can('translate');
    app.innerHTML = `<div class="shell ${state.view==='editor'?'studio-shell':['overview','select','publish','drafts'].includes(state.view)?'entry-shell':''}">${rail()}<main>${header()}${readOnly ? '<div class="readonly-bar">当前角色「' + esc((ROLES.find(r => r.id === state.role) || {}).name || '') + '」：内容只读；发布操作按角色授权。</div>' : ''}${html}</main></div>`;
    requestAnimationFrame(() => { fitScreens(); checkOverflow(); decorateSelection(); const wrap=document.querySelector('.canvas-wrap');if(wrap&&state.pendingScroll){wrap.scrollLeft=state.pendingScroll.scrollLeft||0;wrap.scrollTop=state.pendingScroll.scrollTop||0;state.pendingScroll=null;} if(state.revealAsset){document.querySelector('.material-dock [data-asset="'+state.revealAsset+'"]')?.scrollIntoView({block:'nearest',inline:'center'});state.revealAsset=null;} });
  }

  /* ---------------- 交互 ---------------- */
  document.addEventListener('mouseover', e => {
    const li = e.target.closest && e.target.closest('[data-hover-slot]');
    if (!li) return;
    const slot = document.querySelector('.slot[data-slot="' + li.dataset.hoverSlot + '"]');
    if (slot) slot.classList.add('is-hover');
  });
  document.addEventListener('mouseout', e => {
    const li = e.target.closest && e.target.closest('[data-hover-slot]');
    if (!li) return;
    const slot = document.querySelector('.slot[data-slot="' + li.dataset.hoverSlot + '"]');
    if (slot) slot.classList.remove('is-hover');
  });

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;


    if(act==='dock-toggle'){state.dockCollapsed=!state.dockCollapsed;saveLayout();render();return;}
    if(act==='dock-select-asset'){state.dockSelectedAsset=el.dataset.asset;render();return;}
    if(act==='apply-selected-asset'){
      if(el.disabled) return;
      if(!el.dataset.asset){ toast('先在下方选择一个候选素材'); document.querySelector('.dock-cards')?.scrollIntoView({block:'nearest',behavior:'smooth'}); return; }
      applyAsset(el.dataset.asset);
      return;
    }
    if(act==='library-apply'){confirmAssetApply(el.dataset.asset);return;}
    if(act==='replace-library-file'){confirmLibraryFileReplace(el.dataset.asset);return;}
    if(act==='restore-library-file'){confirmLibraryFileRestore(el.dataset.asset);return;}
    if(act==='confirm-asset-apply'){
      const pending=state.pendingAssetApply;state.pendingAssetApply=null;
      if(!pending||pending.context!==bkey()||pending.pageId!==state.page||pending.slotId!==state.slot){closeModal();return toast('编辑位置已变化，请重新确认素材替换');}
      closeModal();applyAsset(pending.assetId);return;
    }
    if(act==='confirm-library-replace'){
      const pending=state.pendingLibraryReplace;state.pendingLibraryReplace=null;closeModal();
      if(!pending||pending.context!==bkey())return toast('版本范围已变化，请重新选择素材');
      chooseLibraryReplacement(pending.assetId,pending.context);return;
    }
    if(act==='confirm-library-restore'){
      const pending=state.pendingLibraryRestore;state.pendingLibraryRestore=null;closeModal();
      if(!pending)return;
      restoreLibraryReplacement(pending.assetId,pending.context);return;
    }
    if(act==='reference-jump'){navigatePage(el.dataset.page,el.dataset.slot,true);return;}
    if(act==='entry-end'){state.end=el.dataset.end;state.branch=D.branches.find(b=>b.line===(state.end==='mobile'?'mobile':'robot')).id;state.versionPage=1;state.versionQuery='';state.versionStatus='all';normalizeVersionContext();syncUrl();render();return;}
    if(act==='version-page'){state.versionPage=Math.max(1,Number(el.dataset.page)||1);render();return;}
    if(act==='entry-version'){state.branch=el.dataset.branch;normalizeVersionContext();state.page=pageDefs(state.end,state.model).find(p=>p.templateId)?.id||state.page;state.view='editor';state.dockCollapsed=false;restorePage();location.hash='editor';syncUrl();render();return;}
    if(act === 'select-model'){state.model=el.dataset.model;state.scene=null;state.audioId=null;state.slot=null;state.dockSelectedAsset=null;state.versionPage=1;syncUrl();render();return;}
    if(act === 'open-audio'){state.end='gmind';state.scene=null;state.audioId=null;state.audioQ='';state.view='audio';location.hash='audio';syncUrl();render();return;}
    if(act === 'navigator'){state.navigator=el.dataset.tab;render();return;}
    if(act === 'save-draft') { saveCheckpoint(); return; }
    if(act === 'select-branch') { state.branch=el.dataset.branch;state.view='select';normalizeVersionContext();state.slot=null;state.releaseId=null; location.hash='select'; syncUrl(); render(); return; }
    if(act === 'library-filter') { state.libraryType=el.dataset.kind; render(); return; }
    if(act === 'library-upload') { if(!can('edit')) return toast('当前角色不能上传'); chooseFile('image/png,image/jpeg,image/webp,video/mp4,video/webm,audio/*',async f=>{ await importFile(f,state.libraryType==='icon'&&f.type.startsWith('image/')?'icon':undefined); render(); toast('已保存到素材库'); }); return; }
    if(act === 'place-asset') { const assetId=el.dataset.asset;state.page=el.dataset.page;state.slot=el.dataset.slot;state.view='editor';state.dockSelectedAsset=null;closeModal();location.hash='editor';render();confirmAssetApply(assetId);return; }
    if (act === 'view') { rememberPage();state.view = el.dataset.view; location.hash = state.view; render(); return; }
    if (act === 'open-pack') {
      rememberPage();
      state.end = el.dataset.end; state.model = el.dataset.model;state.dockSelectedAsset=null;
      state.page = NATIVE?.PAGE_IDS[state.end]?.[0] || ((pageDefs(state.end, state.model).find(p => p.templateId) || {}).id) || state.page; state.slot = null;state.dockSelectedAsset=null;
      state.view = 'editor';restorePage(); location.hash = 'editor'; syncUrl(); render(); return;
    }
    if (act === 'upload-open') { openUpload(); return; }
    if (act === 'cell') { state.cell = { pageId: el.dataset.page, slotId: el.dataset.slot, locale: el.dataset.locale }; render(); return; }
    if (act === 'i18n-filter') { state.i18nFilter = el.dataset.f; render(); return; }
    if (act === 'i18n-fill') { i18nFill(); return; }
    
    if (act === 'setting-format') {
      const f = el.dataset.format; store.settings = settingsDefaults();
      store.settings.formats = Object.assign({}, store.settings.formats, { [f]: !store.settings.formats[f] });
      save();
      const on = !!store.settings.formats[f];
      el.classList.toggle('on', on); el.setAttribute('aria-pressed', String(on));
      return;
    }
    if (act === 'export-data') {
      const data = { settings: store.settings, edits: store.edits, content: store.content, releases: store.releases };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'content-studio-' + new Date().toISOString().slice(0, 10) + '.json';
      a.click(); URL.revokeObjectURL(a.href);
      toast('已导出 JSON');
      return;
    }
    if (act === 'clear-data') {
      openModal(`<h2>清除本机数据</h2><p>草稿、发布记录、素材与设置都会删除，无法恢复。</p><div class="modal-actions"><button data-act="close">取消</button><button class="danger" data-act="confirm-clear-data">清除</button></div>`);
      return;
    }
    if (act === 'confirm-clear-data') { localStorage.removeItem(KEY); location.reload(); return; }
    if (act === 'open-release') {
      const r = store.releases.find(x => x.id === el.dataset.release); if (!r) return;
      if (r.branch) state.branch = r.branch; if (r.end) state.end = r.end; if (r.model) state.model = r.model;
      state.releaseId = r.id; state.view = 'publish'; location.hash = 'publish'; render(); return;
    }
    if (act === 'draft-diff') {
      const k = String(el.dataset.key || '');
      const pages = store.edits[k] || {};
      const rows = [];
      Object.keys(pages).forEach(pid => {
        const tpl = template(pid);
        Object.keys(pages[pid] || {}).forEach(sid => {
          const slot = tpl?.slots.find(x => x.id === sid);
          rows.push(`<div class="usage-row"><span>${esc(tpl?.name || pid)} · ${esc(slot?.label || sid)}</span><i>${esc(slot?.kind || '')}</i></div>`);
        });
      });
      openModal(`<h2>草稿改动</h2><p class="muted small">${esc(k.split('|').join(' · '))}</p><div class="usage-list">${rows.join('') || '<p class="hint">没有改动</p>'}</div><div class="modal-actions"><button data-act="close">关闭</button></div>`);
      return;
    }
    if (act === 'resume-draft') {
      const [branch, end, model] = String(el.dataset.key || '').split('|');
      if (branch) state.branch = branch; if (end) state.end = end; if (model) state.model = model;
      normalizeVersionContext(); restorePage(); state.view = 'editor'; location.hash = 'editor'; render(); return;
    }
    if (act === 'goto-publish') {
      const id = el.dataset.release;
      closeModal();
      if (id) state.releaseId = id;
      state.view = 'publish'; location.hash = 'publish'; render();
      return;
    }
    if (act === 'ack-baseline') { const r = curRelease(); if (r) { r.baselineAck = true; save(); render(); toast('已确认基线变更'); } return; }
    if (act === 'sn-from-last') {
      const r = curRelease(); if (!r) return;
      const last = store.releases.filter(x => x.id !== r.id && (x.targets || []).length).slice(-1)[0];
      if (!last) return toast('还没有可复用的名单');
      r.targets = [...new Set(last.targets)]; r.deviceState = {}; save(); render();
      toast('已复用 ' + last.id + ' 的设备名单'); return;
    }
    if (act === 'fork-release') {
      const r = store.releases.find(x => x.id === el.dataset.release); if (!r) return;
      if (r.branch) state.branch = r.branch; if (r.end) state.end = r.end; if (r.model) state.model = r.model;
      normalizeVersionContext();
      const b = bkey(); store.edits[b] = store.edits[b] || {};
      Object.entries(r.snapshot || {}).forEach(([page, slots]) => { store.edits[b][page] = Object.assign({}, store.edits[b][page] || {}, clone(slots)); });
      save(); restorePage(); state.view = 'editor'; location.hash = 'editor'; render();
      toast('已基于 ' + r.id + ' 创建新草稿'); return;
    }
    if (act === 'release-sn-all') {
      const r = curRelease(); if (!r) return;
      r.targets = store.devices.filter(d => d.model === r.model).map(d => d.sn);
      r.deviceState = {}; save(); render(); return;
    }
    if (act === 'asset-tab') { state.assetTab = el.dataset.tab; render(); return; }
    if (act === 'publish-tab') { state.publishTab = el.dataset.tab; render(); return; }
    if (act === 'reset') {
      openModal(`<h2>重置演示数据</h2><p class="muted">会清空本地保存的草稿、发布单与设备状态，恢复初始演示数据。</p>
        <div class="modal-actions"><button data-act="close">取消</button><button class="primary" data-act="reset-confirm">确认重置</button></div>`);
      return;
    }
    if (act === 'reset-confirm') { localStorage.removeItem(KEY); location.reload(); return; }
    if (act === 'close') { closeModal(); return; }
    if (act === 'page') {navigatePage(el.dataset.page);return;}
    if (act === 'tab') { state.tab = el.dataset.tab; render(); return; }
    if (act === 'select-slot') { state.slot = el.dataset.slot;state.dockQuery='';state.dockSelectedAsset=null; const k=template(state.page)?.slots.find(s=>s.id===state.slot)?.kind; if(['image','icon','mode','video','text'].includes(k)) state.tab=k==='mode'?'icon':k;state.dockFilter='all';rememberPage();render(); return; }
    if (act === 'preview') { preview(); return; }
    if (act === 'send-test') { sendTest(); return; }
    if (act === 'submit') { openPublishReview(); return; }
    if (act === 'pick-asset') {state.rightCollapsed=false;render();const panel=document.querySelector('.right .material-dock');panel?.scrollIntoView({block:'start',behavior:'smooth'});panel?.querySelector('input')?.focus({preventScroll:true});return;}
    if (act === 'apply-asset') { confirmAssetApply(el.dataset.asset); return; }
    if (act === 'state') { if(can('edit')) applyState(el.dataset.state); return; }
    if (act === 'scene') { state.scene = el.dataset.scene; state.audioId = null; render(); return; }
    if (act === 'audio-item') { state.audioId = el.dataset.audio; render(); return; }
    if (act === 'play-audio') { playAudio(); return; }
    if (act === 'upload-audio') { state.audioId=el.dataset.audio||state.audioId; uploadAudio(); return; }
    if (act === 'new-release') { submitRelease(true); return; }
    if (act === 'open-release') { state.releaseId = el.dataset.id; render(); return; }
    if (act === 'approve') { if (!can('review')) { toast('只有审核角色可以通过'); return; } const r = curRelease(); if (r) { r.status = 'approved'; save(); render(); toast('审核通过，等待发布'); } return; }
    if (act === 'publish') { if (!can('publish')) { toast('只有发布管理员可以下发'); return; } startRelease(); return; }
    if (act === 'pause') { const r = curRelease(); if (r) { r.status = 'paused'; save(); render(); toast('已暂停，设备保持当前版本'); } return; }
    if (act === 'simulate-idle') { simulateIdle(); return; }
    if (act === 'dev-online') { devOnline(el.dataset.sn); return; }
    if (act === 'dev-retry') { devRetry(el.dataset.sn); return; }
    if (act === 'dev-apply') { devApply(el.dataset.sn); return; }
    if (act === 'rollback') { rollback(); return; }
    if (act === 'asset-usage') { showUsage(el.dataset.asset); return; }
    if (act === 'asset-del') { delAsset(el.dataset.asset); return; }
  });

  app.addEventListener('change', e => {
    const t = e.target;
    if(t.matches('[data-asset-model]')){state.assetModelFilter=t.value;render();return;}
    if(t.matches('[data-version-status]')){state.versionStatus=t.value;state.versionPage=1;render();return;}
    if(t.matches('[data-audio-scene]')) {state.scene=t.value;render();return;}
    if(t.dataset.act==='canvas-zoom'){state.zoom=t.value;rememberPage();render();return;}
    if (t.matches('[data-role]')) { state.role = t.value; save(); render(); return; }
    if (t.dataset.act === 'release-sn') {
      const r = curRelease(); if (!r) return;
      r.targets = [...new Set(t.value.split(/[\s,，;；]+/).map(x => x.trim()).filter(Boolean))];
      r.deviceState = {}; save();
      const c = document.querySelector('[data-sn-count]');
      if (c) { const unk = r.targets.filter(sn => !deviceBySn(sn)).length; c.textContent = r.targets.length + ' 台' + (unk ? ' · ' + unk + ' 个未登记' : ''); }
      return;
    }
    if (t.dataset.act === 'setting-select') { store.settings = settingsDefaults(); store.settings[t.dataset.key] = t.value; save(); toast('已保存'); return; }
    if (t.dataset.act === 'setting-number') { store.settings = settingsDefaults(); store.settings[t.dataset.key] = Number(t.value) || 0; save(); return; }
    if (t.dataset.act === 'setting-bool') { store.settings = settingsDefaults(); store.settings[t.dataset.key] = t.checked; save(); return; }
    if (t.dataset.sel) {
      rememberPage();
      state[t.dataset.sel] = t.value; if(t.dataset.sel!=='locale') state.slot = null; state.releaseId=null; state.audioId=null;
      normalizeVersionContext();
      if (t.dataset.sel === 'end' || t.dataset.sel === 'model' || t.dataset.sel === 'branch') {
        const first = pageDefs(state.end, state.model).find(p => p.templateId);
        state.page = first ? first.id : ((pageDefs(state.end, state.model)[0] || {}).id || state.page);
      }
      if(t.dataset.sel!=='locale')restorePage();syncUrl();
      save(); render(); return;
    }

  });

  app.addEventListener('input', e => {
    const t = e.target;
    if(t.dataset.act==='version-search'){state.versionQuery=t.value;state.versionPage=1;const pos=t.selectionStart;render();const input=document.querySelector('[data-act="version-search"]');input?.focus();input?.setSelectionRange(pos,pos);return;}
    if(t.dataset.act==='draft-remark'){const k=t.dataset.key;store.drafts=store.drafts||{};store.drafts[k]=store.drafts[k]||{};store.drafts[k].remark=t.value.slice(0,30);save();return;}
    if(t.dataset.submitName!==undefined){state.submitRemark=t.value;return;}
    if(t.dataset.act==='dock-search'){state.dockQuery=t.value;const pos=t.selectionStart;render();const input=document.querySelector('[data-act="dock-search"]');input.focus();input.setSelectionRange(pos,pos);return;}
    if(t.dataset.act==='audio-search'){state.audioQ=t.value;const pos=t.selectionStart;render();const input=document.querySelector('[data-act="audio-search"]');input.focus();input.setSelectionRange(pos,pos);return;}
    if (t.dataset.act === 'page-search') { state.pageQuery=t.value; const pos=t.selectionStart; render(); const input=document.querySelector('[data-act="page-search"]'); input.focus(); input.setSelectionRange(pos,pos); return; }
    if (t.dataset.act === 'q') { state.q = t.value; const pos = t.selectionStart; render(); const n = document.querySelector('[data-act="q"]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } return; }
    if (t.dataset.act === 'edit-text') {
      if(!can('edit') && !can('translate')) return;
      const tpl = template(state.page); const s = tpl.slots.find(x => x.id === (t.dataset.textSlot || state.slot));
      editLocalizedText(tpl.id,s.id,state.locale,t.value);
      refreshDirty();
      const pg=document.querySelector('.workspace .pg');
      if(pg){ const sc=pg.parentElement; sc.innerHTML=pageHTML(tpl); fitScreens(); checkOverflow(); }
      const hint=document.querySelector('[data-copy-hint]'); if(hint) hint.textContent=t.value.length+(s.maxChars?' / '+s.maxChars:'')+' 字';
      const selTxt=document.querySelector('.slot[data-slot="'+s.id+'"] .slot-txt');
      if(hint && selTxt && selTxt.classList.contains('is-overflow')) hint.textContent += ' · 超出可视宽度，真机会截断';
      const right=document.querySelector('.right');
      if(right && !right.querySelector('.inspector-draft') && (hasDraftForSlot(tpl,s)||hasDraftForSlot(tpl,tpl.slots.find(x=>x.id===state.slot)))){
        right.insertAdjacentHTML('beforeend','<div class="inspector-draft"><span>有未发布修改</span><button class="link-button" data-act="restore-published" data-restore-button>恢复为已发布版本</button></div>');
      }
      return;
    }
    if (t.dataset.act === 'i18n-text') {
      if (!can('edit') && !can('translate')) return;
      const c = state.cell; if (!c) return;
      const tpl = template(c.pageId); const slot = tpl.slots.find(x => x.id === c.slotId);
      const cur = value(c.pageId, slot).text;
      editLocalizedText(c.pageId,c.slotId,c.locale,t.value);
      const cell = document.querySelector('.mcell.sel');
      if (cell) { cell.textContent = t.value || '缺'; cell.classList.toggle('empty', !t.value.trim()); }
      const hint = document.querySelector('.right .hint');
      if (hint) {
        hint.textContent = t.value.length + (slot.maxChars ? ' / ' + slot.maxChars : '') + ' 字符' + (slot.maxChars && t.value.length > slot.maxChars ? ' · 超出会被截断' : '');
        hint.classList.toggle('warn', !!(slot.maxChars && t.value.length > slot.maxChars));
      }
      const fill = document.querySelector('[data-act="i18n-fill"]');
      if (fill && t.value.trim()) fill.remove();
      return;
    }
    if (t.dataset.act === 'audio-text') {
      if(!can('edit') && !can('translate')) return;
      const id=t.dataset.audio||state.audioId;
      const it = audioItem(id);
      const text = Object.assign({}, it.text, { [t.dataset.locale]: t.value });
      store.audio[audioKey(id)] = Object.assign({}, audioPatch(id), { text, textVersion: (it.textVersion || 0) + 1, dirty:true, changedLocales:{...(it.changedLocales||{}),[t.dataset.locale]:true} });
      save();
      const row=t.closest('[data-audio-row]');if(row)row.querySelector('.audio-row-status').textContent=audioRowStatus(audioItem(id));
      const submit=document.querySelector('[data-act="submit"]');if(submit){submit.disabled=!can('submit');submit.textContent='提交审核';}
      return;
    }
  });

  document.addEventListener('pointerdown',e=>{if(!e.target.matches('.panel-divider'))return;const panel=document.querySelector('.pages'),start=e.clientY,h=panel.offsetHeight;try{e.target.setPointerCapture(e.pointerId);}catch(_){}const move=ev=>{const n=Math.max(150,Math.min(innerHeight*.65,h+ev.clientY-start));panel.style.height=n+'px';state.panelHeight=n;e.target.setAttribute('aria-valuenow',Math.round(n));};e.target.setPointerCapture(e.pointerId);e.target.addEventListener('pointermove',move);e.target.addEventListener('pointerup',()=>e.target.removeEventListener('pointermove',move),{once:true});});
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); if(['Enter',' '].includes(e.key)&&e.target.matches('[role="button"][data-act]')){e.preventDefault();e.target.click();} if(e.target.matches('.panel-divider')&&['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const p=document.querySelector('.pages');p.style.height=Math.max(150,Math.min(innerHeight*.65,p.offsetHeight+(e.key==='ArrowDown'?20:-20)))+'px';state.panelHeight=p.offsetHeight;e.target.setAttribute('aria-valuenow',p.offsetHeight);} });
  window.addEventListener('resize', () => requestAnimationFrame(fitScreens));
  window.addEventListener('hashchange', () => {
    const v = location.hash.replace('#', '');
    if (isRoute(v)) { state.view = v; render(); }
  });

  /* ---------------- 动作实现 ---------------- */
  function preview() {
    const tpl = template(state.page);
    if (!tpl) { toast('当前案例暂无可运行预览'); return; }
    openModal(`<div class="row spread"><h2>草稿设备预览</h2><span class="tag gray">${esc(D.ends.find(e => e.id === state.end).name)} · ${esc(state.model)}</span></div>
      <div class="preview-frame ${state.end === 'mobile' ? 'phone' : ''}"><div class="screen">${pageHTML(tpl, { plain: true })}</div></div>
      <p class="small muted">${esc(localeName(state.locale))} · 根据 Excel 页面参考图手工编写的网页交互原型，不是 Qt / Android / Flutter 客户端运行画面；当前没有真实设备下发。</p>
      <div class="modal-actions"><button data-act="close">关闭</button></div>`,
      state.end === 'mobile' ? 'phone' : '');
  }

  function sendTest() {
    const d = store.devices.find(x => x.model === state.model && x.group === '测试组');
    if (!d) { toast('该机型下没有可用的测试设备'); return; }
    openModal(`<h2>发送到测试机</h2>
      <p class="muted">测试内容走独立通道，不影响正式版本，也不进发布统计。</p>
      <div class="test-device"><b>${esc(d.sn)}</b><span>${esc(d.model)} · ${esc(d.group)} · 客户端 ${esc(d.client)}</span></div>
      <div class="modal-actions"><button data-act="close">取消</button><button class="primary" data-act="send-test-ok" data-sn="${d.sn}">发送</button></div>`);
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-act="send-test-ok"]');
    if (!t) return;
    closeModal(); toast('模拟发送完成，未连接真实设备');
  });

  function pickAsset() {
    const tpl = template(state.page);
    if (!tpl) { toast('当前案例没有可替换素材位'); return; }
    const s = tpl.slots.find(x => x.id === state.slot);
    let list = allAssets().filter(a => {
      if (s.kind === 'video') return a.kind === 'video';
      if (s.kind === 'icon' || s.kind === 'mode') return a.kind === 'icon';
      if (s.kind === 'image') return a.kind === 'image';
      return false;
    });
    if (s.modelBound) list = list.filter(a => a.model === state.model);
    const filtered = list;
    openModal(`<h2>选择素材 · ${esc(s.label)}</h2>
      <p class="small muted">${s.modelBound ? '该素材位绑定机型，已过滤为 ' + esc(state.model) + ' 可用素材。' : '仅显示与本素材位类型匹配的资源。'}</p>
      <div class="pick-grid">${filtered.map(a => `<button class="pick ${value(tpl.id, s).asset === a.id ? 'on' : ''}" data-act="choose" data-asset="${a.id}">
        <span>${a.kind === 'icon' ? svg(a.glyph) : svg('image')}</span><b>${esc(a.name)}</b><i>${a.kind === 'icon' ? '图标' : '图片'}</i></button>`).join('') || '<div class="empty">没有可用素材</div>'}</div>
      <div class="modal-actions"><button data-act="close">取消</button></div>`);
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-act="choose"]');
    if (!t) return;
    applyAsset(t.dataset.asset); closeModal();
  });

  function applyAsset(assetId) {
    if (!can('edit')) { toast('当前角色不能替换素材'); return; }
    const tpl = template(state.page);
    if(!tpl) return toast('请先选择一个可预览案例');
    let s = tpl.slots.find(x => x.id === state.slot);
    const a = allAssets().find(x => x.id === assetId);
    if (!a) return;
    if (!s) {
      const kinds = a.kind === 'icon' ? ['icon', 'mode'] : [a.kind];
      s = tpl.slots.find(x => kinds.includes(x.kind));
      if (!s) { toast('本页没有可放置该素材的素材位'); return; }
      state.slot = s.id;
    }
    if((s.kind==='mode'?'icon':s.kind)!==a.kind) return toast('素材类型不匹配');
    if (s.modelBound && a.model && a.model !== state.model) { toast(`机型不匹配：${a.model} 的素材不能用于 ${state.model}`); return; }
    if(value(state.page,state.slot)?.asset===assetId){state.dockSelectedAsset=null;return toast('该素材已用于当前区域');}
    if (s.state && a.group !== undefined) { /* 图标组可替换 */ }
    setEdit(state.page, state.slot, { asset: assetId });
    const appliedSlot = s.id;
    state.dockSelectedAsset=null;
    state.revealAsset=assetId;
    render();
    requestAnimationFrame(() => {
      const el = document.querySelector('.slot[data-slot="' + appliedSlot + '"], .native-target[data-slot="' + appliedSlot + '"]');
      if (el) { el.classList.add('is-applied'); setTimeout(() => el.classList.remove('is-applied'), 900); }
    });
    toast('已应用到「' + s.label + '」，可撤销');
  }

  function applyState(next) {
    if (!state.slot) return;
    state.stateView = state.stateView || {};
    if (next === 'default') delete state.stateView[state.slot];
    else state.stateView[state.slot] = next;
    render();
    toast(next === 'sel' ? '查看选中态，不计入待发布' : '查看未选中态，不计入待发布');
  }

  function submitRelease(fromPublish) {
    if (!can('submit')) { toast('当前角色不能提交审核'); return; }
    const changes = pendingChanges();
    if (!changes.length) { toast('没有待发布的改动'); return; }
    if(translationIssues().length) { toast('请先完成多语言翻译校对'); return; }
    if(audioIssues().length) return toast('请补充播报文案，并为已修改语言上传匹配音频后再提交');
    const pendingDup = store.releases.find(x => x.branch === state.branch && x.end === state.end && x.model === contextModel() && (x.status === 'review' || x.status === 'approved'));
    if (pendingDup && !fromPublish) {
      state.releaseId = pendingDup.id; state.view = 'publish'; location.hash = 'publish'; render();
      toast('该范围已有待发布草稿 ' + pendingDup.id + '，请先处理');
      return;
    }
    const remark = (state.submitRemark || store.drafts?.[bkey()]?.remark || '').trim();
    if (!remark) { toast('备注必填，30 字以内'); return; }
    const b = bundle();
    const rel = {
      id: 'REL-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + String(store.releases.length + 1).padStart(2, '0'),
      branch:state.branch, versionLine:currentBranch().line, baseVersion:(bundle().version||1), title:(state.submitRemark||store.drafts?.[bkey()]?.remark||'').trim(), languageChanges:translationManifest(), snapshot:clone(store.edits[bkey()]||{}), beforeContent:clone(store.content[bkey()]||{}), beforeAssetOverrides:clone(store.publishedAssetOverrides?.[bkey()]||{}), assetOverridesSnapshot:clone(store.assetOverrides?.[bkey()]||{}), audioSnapshot:clone(Object.fromEntries(Object.entries(store.audio).filter(([k,v])=>k.startsWith(bkey()+'|')&&v.dirty))), type: '内容发布', end: state.end, model: contextModel(), from: b.version, to: b.version + 1,
      status: 'review', by: 'lin', at: new Date().toLocaleString('zh-CN', { hour12: false }).slice(0, 16),
      note: `本次修改 ${new Set(changes.map(c => c.pageId)).size} 个页面、${changes.length} 处内容`,
      changes: changes.map(c => ({ pageId: c.pageId, page: c.pageName, slot: c.slotLabel, kind: c.kind, before:c.before, after: c.after })),
      targets: state.end==='mobile'?[]:store.devices.filter(d => d.model === state.model).map(d => d.sn),
      deviceState: {}
    };
    rel.draftFingerprint=draftFingerprint();store.releases.push(rel); save();
    // 提交后工作副本归档到发布单，编辑器回到基线内容
    const submittedKey = bkey();
    store.edits[submittedKey] = {};
    if (store.drafts) delete store.drafts[submittedKey];
    state.submitRemark = '';
    state.releaseId = rel.id; state.view = 'publish'; location.hash = 'publish'; render();
    toast('已提交审核 · ' + rel.id + '，填写设备 SN 后可下发');
  }

  function curRelease() { return store.releases.find(r => r.id === state.releaseId); }

  function startRelease() {
    const r = curRelease();
    if(r?.end==='mobile') return toast('掌上高仙独立发布单已保留，App 分发服务尚未接入');
    if (!r || r.status!=='approved') return toast('请先审核通过');
    if((store.bundles[(r.branch||'release/2.8')+'|'+r.end+'|'+r.model]?.version||1)!==r.from) return toast('内容基准版本已变化，请重新提交审核');
    const rid = r.id;
    r.status = 'rolling';
    r.targets.forEach(sn => {
      const d = deviceBySn(sn);
      if (!compatible(d)) { r.deviceState[sn] = { state: 'skipped', progress: 0, reason: 'E_CAP 客户端版本过低' }; return; }
      if (!d.online) { r.deviceState[sn] = { state: 'pending', progress: 0, reason: '离线，上线后拉取' }; return; }
      r.deviceState[sn] = { state: 'downloading', progress: 8 };
      step(sn, 900, 'verifying', 100, rid);
    });
    save(); render();
    // 推进下载进度
    const tick = setInterval(() => {
      const rel = store.releases.find(x => x.id === rid); if (!rel || rel.status !== 'rolling') { clearInterval(tick); return; }
      let changed = false;
      rel.targets.forEach(sn => {
        const st = rel.deviceState[sn];
        if (st && st.state === 'downloading' && st.progress < 95) { st.progress = Math.min(95, st.progress + 17); changed = true; }
      });
      if (changed) { save(); if (state.view === 'publish') render(); } else clearInterval(tick);
    }, 420);
  }

  function step(sn, delay, st, progress, relId) {
    setTimeout(() => {
      const r = store.releases.find(x => x.id === (relId || (curRelease() || {}).id));
      if (!r || r.status !== 'rolling') return;
      const cur = r.deviceState[sn];
      if (!cur || cur.state === 'skipped') return;
      if (st === 'verifying' && cur.state !== 'downloading') return;
      r.deviceState[sn] = { state: st, progress };
      save();
      if (st === 'verifying') step(sn, 900, 'ready', 100, r.id);
      checkDone(r);
      if (state.view === 'publish') render();
    }, delay);
  }

  function simulateIdle() {
    const r = curRelease(); if (!r) return;
    let n = 0;
    Object.keys(r.deviceState).forEach(sn => {
      if (r.deviceState[sn].state === 'ready') {
        r.deviceState[sn] = { state: 'applied', progress: 100 };
        const d = deviceBySn(sn); if (d) d.content = r.to;
        n++;
      }
    });
    save(); checkDone(r); render();
    toast(n ? `已切换 ${n} 台设备到 v${r.to}` : '没有处于等待生效的设备');
  }

  function devOnline(sn) {
    const r = curRelease(); if (!r) return;
    const d = deviceBySn(sn); if (d) d.online = true;
    r.deviceState[sn] = { state: 'downloading', progress: 10 };
    save(); render(); step(sn, 900, 'verifying', 100, r.id);
    toast(sn + ' 已上线，开始拉取');
  }

  function devRetry(sn) {
    const r = curRelease(); if (!r) return;
    r.deviceState[sn] = { state: 'downloading', progress: 6 };
    save(); render(); step(sn, 900, 'verifying', 100, r.id);
    toast('已重新下发 ' + sn);
  }

  function devApply(sn) {
    const r = curRelease(); if (!r) return;
    r.deviceState[sn] = { state: 'applied', progress: 100 };
    const d = deviceBySn(sn); if (d) d.content = r.to;
    save(); checkDone(r); render();
  }

  function checkDone(r) {
    const states = Object.values(r.deviceState);
    const done = states.length && states.some(s=>s.state==='applied') && states.every(s => ['applied', 'skipped', 'failed', 'rolledback'].includes(s.state));
    if (done && r.status === 'rolling') {
      r.status = 'completed';
      r.stats = {
        devices: r.targets.length,
        applied: states.filter(s => s.state === 'applied').length,
        failed: states.filter(s => s.state === 'failed').length
      };
      // 内容落地：草稿合并进已生效内容，版本 +1
      const b = (r.branch || 'release/2.8') + '|' + r.end + '|' + r.model;
      const edits = r.snapshot || {};
      store.content[b] = store.content[b] || {};
      Object.keys(edits).forEach(pid => {
        store.content[b][pid] = store.content[b][pid] || {}; Object.entries(edits[pid]).forEach(([sid,patch])=>{store.content[b][pid][sid]={...(store.content[b][pid][sid]||{}),...patch};});
      });
      Object.entries(edits).forEach(([pid,slots])=>Object.entries(slots).forEach(([sid,v])=>{if(JSON.stringify(store.edits[b]?.[pid]?.[sid])===JSON.stringify(v)) delete store.edits[b][pid][sid];}));
      Object.entries(r.audioSnapshot||{}).forEach(([k,v])=>{if(JSON.stringify(store.audio[k])===JSON.stringify(v)) store.audio[k].dirty=false;});
      store.publishedAssetOverrides=store.publishedAssetOverrides||{};store.publishedAssetOverrides[b]=clone(r.assetOverridesSnapshot||{});
      Object.values(store.publishedAssetOverrides[b]).forEach(v=>{v.dirty=false;});
      Object.entries(r.assetOverridesSnapshot||{}).forEach(([id,v])=>{const current=store.assetOverrides?.[b]?.[id];if(current&&JSON.stringify(current)===JSON.stringify(v))current.dirty=false;});
      if (!store.bundles[b]) store.bundles[b] = { version: r.to, templateVersion: 1, locales: ['zh-Hans'] };
      store.bundles[b].version = r.to;
      save();
      toast('模拟发布完成：'+r.stats.applied+' 台已生效，失败 '+r.stats.failed+' 台');
    }
  }

  function rollback() {
    if (!can('rollback') && !can('publish')) { toast('当前角色不能回滚'); return; }
    const r = curRelease(); if (!r) return;
    if(!r.beforeContent) return toast('该历史演示记录没有内容快照，无法回滚');
    openModal(`<h2>回滚到 v${r.from}</h2>
      <p class="muted">回滚会新建一条发布单，把目标版本指回 v${r.from}。离线设备上线后自动收敛。</p>
      <div class="modal-actions"><button data-act="close">取消</button><button class="primary" data-act="rollback-ok">确认回滚</button></div>`);
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-act="rollback-ok"]');
    if (!t) return;
    const r = curRelease();
    if (r) {
      if(!can('rollback') || !r.beforeContent) return;
      const old = store.releases.find(x => x.to === r.from && x.end === r.end && x.model === r.model && x.branch===r.branch);
      r.status = 'rolledback';
      r.targets.forEach(sn => { r.deviceState[sn] = { state: 'rolledback', progress: 100, reason: '已回到 v' + r.from }; const d = deviceBySn(sn); if (d) d.content = r.from; });
      const b = (r.branch || 'release/2.8') + '|' + r.end + '|' + r.model;
      if (!store.bundles[b]) store.bundles[b] = { version: r.from, templateVersion: 1, locales: ['zh-Hans'] };
      store.bundles[b].version = Math.max(r.from, 1);
      if(r.beforeContent) store.content[b]=clone(r.beforeContent);
      store.assetOverrides=store.assetOverrides||{};store.assetOverrides[b]=clone(r.beforeAssetOverrides||{});Object.values(store.assetOverrides[b]).forEach(v=>{v.dirty=false;});
      store.publishedAssetOverrides=store.publishedAssetOverrides||{};store.publishedAssetOverrides[b]=clone(store.assetOverrides[b]);
      const rollbackRecord={...clone(r),id:r.id+'-RB-'+Date.now(),type:'内容回滚',from:r.to,to:r.from,status:'completed',changes:[],note:'回滚 '+r.id,at:new Date().toLocaleString('zh-CN')};store.releases.push(rollbackRecord);state.releaseId=rollbackRecord.id;save(); render(); toast('已模拟回滚到 v' + r.from);
    }
    closeModal();
  });

  function i18nFill() {
    const c = state.cell; if (!c) return;
    const tpl = template(c.pageId); const slot = tpl.slots.find(x => x.id === c.slotId);
    const cur = value(c.pageId, slot).text;
    const zh = cur['zh-Hans'] || '';
    editLocalizedText(c.pageId,c.slotId,c.locale,zh);
    render(); toast('已用中文填充，记得替换成目标语言');
  }

  function playAudio() {
    const it=audioItem(state.audioId), id=it.clips?.[state.locale], url=blobUrls[id];
    if(!url) return toast('该语言还没有本地音频文件，请先替换音频');
    openModal(`<h2>试听 · ${esc(it.name)}</h2><p>${esc(it.text[state.locale] || '')}</p><audio controls src="${url}" style="width:100%;margin:24px 0"></audio><p class="hint">${esc(state.locale)} · 请核对音频与文案一致。</p><div class="modal-actions"><button data-act="close">关闭</button></div>`);
  }

  function showUsage(assetId) {
    const used = usageOfAsset(assetId);
    const a = allAssets().find(x => x.id === assetId);
    openModal(`<h2>${esc(assetLabel(a))}</h2><p class="muted small">${used.length} 处引用，这些位置正在引用该素材；素材文件替换会更新当前范围的全部引用，应用到画板则只影响当前选中位置。</p>
      <div class="usage-list">${used.map(u => `<div class="usage-row"><span>${esc(u.page)}</span><i>${esc(u.slot)}</i></div>`).join('') || '<div class="empty">暂无引用</div>'}</div>
      <div class="modal-actions"><button data-act="close">关闭</button></div>`);
  }

  function delAsset(assetId) {
    const used = usageOfAsset(assetId);
    if (used.length) { toast(`不能删除：仍被 ${used.length} 处引用`); return; }
    toast('演示环境不实际删除素材');
  }

  /* ---------------- 多语言同步与发布校验 ---------------- */
  const localeName = id => D.locales.find(l=>l.id===id)?.name || id;
  const languageEditor = () => can('edit') || can('translate');
  function editLocalizedText(pageId,slotId,locale,text) {
    if(!languageEditor()) return false;
    const slot=template(pageId)?.slots.find(s=>s.id===slotId);
    if(!slot?.text || !D.locales.some(l=>l.id===locale)) return false;
    const v=value(pageId,slot);
    if((v.text[locale]||'')===text) return false;
    const flow=clone(v.translation || {sourceLocale:locale, sourceText:v.text[locale]||'', statuses:{}});
    if(locale===flow.sourceLocale) {
      flow.sourceText=text;
      supportedLocales().filter(l=>l.id!==locale).forEach(l=>flow.statuses[l.id]=v.text[l.id]?'stale':'missing');
    } else flow.statuses[locale]=text.trim()?'review':'missing';
    setEdit(pageId,slotId,{text:{...v.text,[locale]:text},translation:flow},'text:'+locale);
    return true;
  }
  function translationStatus(v,locale) {
    if(!String(v.text?.[locale]||'').trim()) return '缺译';
    if(!v.translation) return '现有文案';
    if(v.translation.sourceLocale===locale) return '源文案';
    return ({stale:'待更新',missing:'缺译',review:'待校对',approved:'已校对'})[v.translation.statuses[locale]] || '待校对';
  }
  function placeholders(text) {
    return (String(text||'').match(/\{\{[^{}]+\}\}|\{[^{}]+\}|%(?:\d+\$)?[sdif]|%\d+/g)||[]).sort().join('|');
  }
  function textError(slot,v,locale) {
    const text=String(v.text?.[locale]||'');
    if(!text.trim()) return '文案不能为空';
    if(slot.maxChars&&Array.from(text).length>slot.maxChars) return '超过 '+slot.maxChars+' 字符限制';
    if(v.translation&&placeholders(text)!==placeholders(v.translation.sourceText)) return '占位符与源文案不一致';
    return '';
  }
  function approveTranslation(pageId,slotId,locale) {
    if(!languageEditor()) return false;
    const slot=template(pageId)?.slots.find(s=>s.id===slotId),v=value(pageId,slot);
    if(!v.translation || locale===v.translation.sourceLocale) return false;
    const error=textError(slot,v,locale); if(error){toast(error);return false;}
    const flow=clone(v.translation); flow.statuses[locale]='approved';
    setEdit(pageId,slotId,{translation:flow}); return true;
  }
  function translationIssues() {
    const out=[];
    Object.entries(store.edits[bkey()]||{}).forEach(([pid,slots])=>Object.entries(slots).forEach(([sid,patch])=>{
      const slot=template(pid)?.slots.find(s=>s.id===sid);
      if(!slot?.text || !patch.translation) return;
      const v=value(pid,slot);
      supportedLocales().forEach(l=>{const error=textError(slot,v,l.id); if(error||(l.id!==v.translation.sourceLocale&&v.translation.statuses[l.id]!=='approved')) out.push({pageId:pid,slotId:sid,locale:l.id,label:slot.label,reason:error||translationStatus(v,l.id)});});
    }));
    return out;
  }
  function translationManifest() {
    return Object.entries(store.edits[bkey()]||{}).flatMap(([pid,slots])=>Object.entries(slots).filter(([,v])=>v.translation).map(([sid,v])=>({pageId:pid,slotId:sid,label:template(pid)?.slots.find(s=>s.id===sid)?.label||sid,sourceLocale:v.translation.sourceLocale,locales:supportedLocales().map(l=>l.id)})));
  }
  function translationTask(pageId,slotId) {
    const v=value(pageId,slotId),f=v.translation;
    return {schema:'robot-content-translation-v1',context:bkey(),pageId,slotId,sourceLocale:f.sourceLocale,sourceText:f.sourceText,translations:Object.fromEntries(supportedLocales().filter(l=>l.id!==f.sourceLocale).map(l=>[l.id,v.text[l.id]||'']))};
  }
  function importTranslations(task) {
    if(!languageEditor()) throw Error('当前角色不能导入译文');
    if(task?.schema!=='robot-content-translation-v1'||task.context!==bkey()) throw Error('翻译任务不属于当前分支、端或机型');
    const slot=template(task.pageId)?.slots.find(s=>s.id===task.slotId);
    if(!slot?.text || !pageDefs(state.end,state.model).some(p=>p.templateId===task.pageId)) throw Error('翻译任务对应页面不可用');
    const v=value(task.pageId,slot),flow=v.translation;
    if(!flow || task.sourceLocale!==flow.sourceLocale || task.sourceText!==flow.sourceText) throw Error('源文案已变化，请重新导出翻译任务');
    if(!task.translations||typeof task.translations!=='object'||Array.isArray(task.translations)) throw Error('译文格式错误');
    const entries=Object.entries(task.translations);
    if(!entries.length || entries.some(([l,t])=>l===flow.sourceLocale||!supportedLocales().some(x=>x.id===l)||typeof t!=='string'||t.length>10000)) throw Error('译文包含无效语言或内容');
    const text={...v.text},next=clone(flow);
    entries.forEach(([l,t])=>{text[l]=t;next.statuses[l]=t.trim()?'review':'missing';});
    setEdit(task.pageId,task.slotId,{text,translation:next});
    return entries.length;
  }
  function openTranslation(pageId,slotId) {
    const slot=template(pageId)?.slots.find(s=>s.id===slotId);
    if(!slot?.text) return;
    state.translationSelection={pageId,slotId};
    const v=value(pageId,slot),f=v.translation;
    const source=f?.sourceLocale||state.locale;
    const enabled=languageEditor();
    openModal(`<div class="translation-head"><div><span class="eyebrow">MULTILINGUAL CONTENT</span><h2>同步其他语言</h2><p>${esc(template(pageId).name)} / ${esc(slot.label)} · ${esc(contextLabel())}</p></div><button class="quiet" data-act="close" aria-label="关闭">✕</button></div>
      <div class="translation-steps"><span>1 修改源文案</span><span>2 翻译与校对</span><span>3 审核并下发</span></div>
      <div class="translation-source"><label>源语言 · ${esc(localeName(source))}</label><p dir="auto">${esc(v.text[source]||'尚未填写')}</p><span>修改源文案后，其他语言会重新标记为待更新。</span></div>
      <div class="translation-tools"><p>翻译服务未接入。可手动填写，或导出任务交给翻译人员，导入后逐项校对。</p><div class="row"><button class="small" data-act="translation-export" ${f?'':'disabled'}>导出翻译任务</button><button class="small" data-act="translation-import" ${f&&enabled?'':'disabled'}>导入译文</button></div></div>
      ${!f?`<div class="translation-start"><p>以当前 ${esc(localeName(state.locale))} 文案为源，按本内容包已配置语言创建同步任务。保留现有译文供校对。</p><button class="primary" data-act="translation-start" ${enabled&&v.text[state.locale]?.trim()?'':'disabled'}>创建同步任务</button></div>`:`<div class="translation-list">${supportedLocales().filter(l=>l.id!==source).map(l=>`<div class="translation-row"><div class="translation-row-heading"><b>${esc(l.name)}</b><span class="translation-status ${f.statuses[l.id]==='approved'?'approved':''}" data-status-for="${l.id}">${translationStatus(v,l.id)}</span></div><textarea aria-label="${esc(l.name)}译文" dir="${l.id==='ar'?'rtl':'auto'}" data-translation-input="${l.id}" rows="2" ${enabled?'':'disabled'}>${esc(v.text[l.id]||'')}</textarea><div class="translation-row-foot"><span data-error-for="${l.id}">${esc(textError(slot,v,l.id)||'请核对语义、占位符及设备显示长度')}</span><button class="small" data-act="translation-approve" data-locale="${l.id}" ${enabled?'':'disabled'}>${f.statuses[l.id]==='approved'?'重新确认':'确认校对'}</button></div></div>`).join('')}</div>`}
      <div class="modal-actions"><span class="hint">译文自动暂存 · 不会立即改变设备内容</span><button data-act="close">完成</button><button class="primary" data-act="translation-review">查看发布检查</button></div>`, 'translation-dialog');
  }
  function openTranslationCenter() {
    const issues=translationIssues();
    const entries=textRows().filter(r=>issues.some(x=>x.pageId===r.tpl.id&&x.slotId===r.slot.id));
    const filter=state.translationFilter||'all';
    const filtered=entries.filter(r=>filter==='all'||issues.some(x=>x.slotId===r.slot.id&&(filter==='missing'?x.reason==='文案不能为空':filter==='stale'?x.reason==='待更新':x.reason==='待校对')));
    openModal(`<h2>多语言同步</h2><p class="muted">${esc(branchName())} / ${esc(state.end)} / ${esc(contextLabel())}</p><p class="hint">${issues.length?'还有 '+issues.length+' 项语言需要处理':'当前没有未完成的同步任务'}。修改源文案 → 翻译并校对 → 提交审核 → 下发内容包。</p><div class="translation-task-filters">${[['all','全部待办'],['missing','缺译'],['stale','源文案已变化'],['review','待校对']].map(([id,label])=>`<button data-act="translation-filter" data-filter="${id}" class="${filter===id?'on':''}">${label}</button>`).join('')}</div><p class="hint">本内容包已配置：${supportedLocales().map(l=>esc(l.name)).join(' / ')}。可先保存，稍后完成翻译。</p><div class="translation-center-list">${filtered.map(({tpl,slot,v})=>`<button data-act="translate-slot" data-page="${tpl.id}" data-slot="${slot.id}"><span><b>${esc(slot.label)}</b><small>${esc(tpl.name)}</small></span><span>${v.translation?issues.filter(x=>x.slotId===slot.id).length+' 项待处理':'尚未创建任务'} →</span></button>`).join('')||'<p class="empty">此分类暂无翻译待办</p>'}</div><div class="modal-actions"><button data-act="close">关闭</button></div>`, 'translation-dialog');
  }
  function openPublishReview() {
    const issues=translationIssues(),changes=pendingChanges(),audioProblems=audioIssues();
    openModal(`<h2>发布前检查</h2><p>${esc(branchName())} / ${esc(state.end)} / ${esc(contextLabel())}</p><div class="translation-steps"><span>翻译校对</span><span>提交审核</span><span>设备下发</span></div><p>${changes.length} 处内容改动 · ${issues.length} 项翻译待处理 · ${audioProblems.length} 项音频待处理</p>
      ${issues.length?`<div class="publish-issues">${issues.map(x=>`<button data-act="translate-slot" data-page="${x.pageId}" data-slot="${x.slotId}" data-locale="${x.locale}"><span>${esc(x.label)} · ${esc(localeName(x.locale))}</span><b>${esc(x.reason)} →</b></button>`).join('')}</div>`:'<p class="translation-ok">✓ 本次同步任务已完成语言校对</p>'}
      ${audioProblems.length?`<div class="publish-issues">${audioProblems.map(x=>`<p>${esc(x.id)} · ${esc(localeName(x.locale))}：${esc(x.reason)}</p>`).join('')}</div>`:''}
      <p class="hint">审核通过后，各语言文案随同一内容版本下发。设备按当前应用语言读取，切换语言无需重新下载。音频文案修改仍需上传对应语言音频。</p><div class="prop"><label for="submit-name">备注 <span class="required-mark">必填</span></label><input id="submit-name" data-submit-name maxlength="30" placeholder="30 字以内，例如：S 机型 12 月告警文案" value="${esc(state.submitRemark || store.drafts?.[bkey()]?.remark || '')}"></div><div class="locked-note">当前为本机演示，审核与下发不连接真实机器人。</div><div class="modal-actions"><button data-act="close">继续编辑</button><button class="primary" data-act="translation-submit" ${!issues.length&&!audioProblems.length&&changes.length&&can('submit')?'':'disabled'}>提交审核</button></div>`, 'translation-dialog');
  }
  document.addEventListener('input',e=>{
    const locale=e.target.dataset.translationInput;
    if(!locale||!state.translationSelection) return;
    const {pageId,slotId}=state.translationSelection;
    editLocalizedText(pageId,slotId,locale,e.target.value);
    const slot=template(pageId).slots.find(s=>s.id===slotId),v=value(pageId,slot);
    const status=modal.querySelector('[data-status-for="'+locale+'"]');status.textContent=translationStatus(v,locale);status.classList.remove('approved');
    modal.querySelector('[data-error-for="'+locale+'"]').textContent=textError(slot,v,locale)||'修改已暂存，请确认校对';
    refreshDirty();
  });
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-act]'); if(!el) return;
    const act=el.dataset.act;
    if(act==='translate-slot') {if(el.dataset.locale===value(el.dataset.page,el.dataset.slot).translation?.sourceLocale){modal.close();state.locale=el.dataset.locale;navigatePage(el.dataset.page,el.dataset.slot);document.querySelector('#slot-copy')?.focus();return;}openTranslation(el.dataset.page,el.dataset.slot);if(el.dataset.locale)requestAnimationFrame(()=>{const input=modal.querySelector('[data-translation-input="'+el.dataset.locale+'"]');input?.scrollIntoView({block:'center'});input?.focus();});return;}
    if(act==='translation-center') {openTranslationCenter();return;}
    if(act==='translation-review') {openPublishReview();return;}
    if(act==='translation-submit') {
      const nameInput=document.querySelector('[data-submit-name]');
      if(nameInput&&!nameInput.value.trim()){toast('备注必填，30 字以内');nameInput.focus();return;}
      if(!translationIssues().length&&!audioIssues().length){closeModal();submitRelease();}
      return;
    }
    if(!act.startsWith('translation-')||!state.translationSelection) return;
    const {pageId,slotId}=state.translationSelection,v=value(pageId,slotId);
    if(act==='translation-start'&&languageEditor()) {
      if(!v.text?.[state.locale]?.trim()) return;
      setEdit(pageId,slotId,{translation:{sourceLocale:state.locale,sourceText:v.text[state.locale],statuses:Object.fromEntries(supportedLocales().filter(l=>l.id!==state.locale).map(l=>[l.id,v.text[l.id]?'stale':'missing']))}});
      render();openTranslation(pageId,slotId);
    }
    if(act==='translation-approve') {if(approveTranslation(pageId,slotId,el.dataset.locale)){render();openTranslation(pageId,slotId);}}
    if(act==='translation-export'&&v.translation) {
      const blob=new Blob([JSON.stringify(translationTask(pageId,slotId),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=slotId+'-translations.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
    if(act==='translation-import'&&languageEditor()) {
      const context=bkey();chooseFile('.json,application/json',async file=>{try{if(file.size>1024*1024) throw Error('翻译文件不能超过 1 MB');const task=JSON.parse(await file.text());if(context!==bkey()||task.pageId!==pageId||task.slotId!==slotId)throw Error('请导入当前素材位的翻译任务');const n=importTranslations(task);render();openTranslation(pageId,slotId);toast('已导入 '+n+' 种语言，请逐项校对');}catch(error){toast(error.message);}});
    }
  });

  /* Editor experience: history, status and workspace preferences. */
  function supportedLocales() {
    const ids=bundle().locales||['zh-Hans'];
    return D.locales.filter(l=>ids.includes(l.id));
  }
  function historyStack() {
    store.editHistory=store.editHistory||{};
    const base=JSON.stringify(store.content[bkey()]||{});
    let h=store.editHistory[bkey()];
    if(!h||h.base!==base) h=store.editHistory[bkey()]={base,undo:[],redo:[]};
    return h;
  }
  function writePatch(pageId,slotId,patch) {
    const b=bkey();store.edits[b]=store.edits[b]||{};store.edits[b][pageId]=store.edits[b][pageId]||{};
    if(patch===null)delete store.edits[b][pageId][slotId];else store.edits[b][pageId][slotId]=clone(patch);
    if(!Object.keys(store.edits[b][pageId]).length)delete store.edits[b][pageId];
  }
  function recordEdit(pageId,slotId,patch,group='') {
    const before=store.edits[bkey()]?.[pageId]?.[slotId]||null;
    if(JSON.stringify(before)===JSON.stringify(patch))return;
    const h=historyStack(),last=h.undo.at(-1),permission=JSON.stringify(before?.asset)!==JSON.stringify(patch?.asset)?'edit':'translate';
    const key=pageId+'|'+slotId+'|'+group;
    if(group&&last?.key===key&&Date.now()-last.at<1000&&!h.redo.length){last.after=clone(patch);last.at=Date.now();}
    else h.undo.push({pageId,slotId,before:clone(before),after:clone(patch),key,at:Date.now(),permission});
    if(h.undo.length>40)h.undo.shift();h.redo=[];writePatch(pageId,slotId,patch);
    touchDraft();
    state.comparePublished=false;save();
  }
  function touchDraft() {
    const b = bkey(); store.drafts = store.drafts || {};
    const meta = store.drafts[b];
    if (!meta || meta.status !== 'draft') {
      store.drafts[b] = { branch: state.branch, end: state.end, model: contextModel(), name: '', baseVersion: (bundle().version || 1), updatedAt: new Date().toISOString(), status: 'draft' };
    } else {
      meta.updatedAt = new Date().toISOString();
    }
  }
  function historyAllowed(entry){return !!entry&&(can('edit')||(entry.permission==='translate'&&can('translate')));}
  function undoEdit(redo=false) {
    const h=historyStack(),from=redo?h.redo:h.undo,to=redo?h.undo:h.redo,entry=from.at(-1);
    if(!historyAllowed(entry))return false;
    from.pop();to.push(entry);(entry.changes||[entry]).forEach(c=>writePatch(c.pageId,c.slotId,redo?c.after:c.before));
    state.comparePublished=false;save();render();return true;
  }
  function restorePublished() {
    const tpl=template(state.page),slot=tpl?.slots.find(s=>s.id===state.slot);if(!slot)return;
    const ids=[slot.id,slot.textSlot].filter(Boolean);
    const entries=ids.filter(id=>store.edits[bkey()]?.[tpl.id]?.[id]);
    if(!entries.length)return toast('当前位置已与已发布内容一致');
    if(!can('edit')&&(!can('translate')||entries.some(id=>store.edits[bkey()][tpl.id][id].asset!==undefined)))return toast('当前角色不能恢复素材');
    const h=historyStack(),changes=entries.map(id=>({pageId:tpl.id,slotId:id,before:clone(store.edits[bkey()][tpl.id][id]),after:null}));
    h.undo.push({changes,permission:changes.some(c=>c.before.asset!==undefined)?'edit':'translate'});h.redo=[];changes.forEach(c=>writePatch(c.pageId,c.slotId,null));state.comparePublished=false;save();render();toast('已恢复当前区域的已发布内容');
  }
  function requestRestorePublished() {
    const tpl=template(state.page),slot=tpl?.slots.find(s=>s.id===state.slot);if(!slot)return toast('请先选中要恢复的内容区域');
    if(!hasDraftForSlot(tpl,slot))return toast('当前区域没有未发布修改');
    const entries=[slot.id,slot.textSlot].filter(id=>id&&store.edits[bkey()]?.[tpl.id]?.[id]);
    if(!can('edit')&&(!can('translate')||entries.some(id=>store.edits[bkey()][tpl.id][id].asset!==undefined)))return toast('当前角色不能恢复此区域');
    state.pendingRestorePublished={context:bkey(),pageId:tpl.id,slotId:slot.id};
    openModal(`<h2>恢复已发布内容</h2><p>将 <b>${esc(tpl.name)} · ${esc(slot.label)}</b> 恢复到最近一次已发布版本。</p><p class="hint">只影响当前选中区域${slot.textSlot?'及其关联文案':''}，不会撤销其他编辑，也不会影响素材库文件。</p><div class="modal-actions"><button data-act="close">取消</button><button class="primary" data-act="confirm-restore-published">确认恢复</button></div>`, 'apply-confirm-dialog');
  }
  function draftFingerprint(){return JSON.stringify({edits:store.edits[bkey()]||{},audio:Object.fromEntries(Object.entries(store.audio).filter(([k,v])=>k.startsWith(bkey()+'|')&&v.dirty)),assetOverrides:Object.fromEntries(Object.entries(store.assetOverrides?.[bkey()]||{}).filter(([,v])=>v.dirty))});}
  function saveStatus() {
    if(state.storageFailed)return '未保存 · 本机暂存失败';
    const fp=draftFingerprint();
    if(store.releases.some(r=>r.branch===state.branch&&r.end===state.end&&(r.model===contextModel()||(state.end==='mobile'&&D.models.includes(r.model)))&&r.status==='review'&&r.draftFingerprint===fp))return '待审核';
    if(store.savedDrafts?.[bkey()]===fp||!pendingChanges().length)return '已保存到本机';
    return '未保存 · 已自动暂存';
  }
  function selectionName(slot) {return slot?slot.label+' · '+kindName(slot.kind):'未选择区域';}
  function translationHint(pageId,slotId) {
    const n=translationIssues().filter(x=>x.pageId===pageId&&x.slotId===slotId).length;
    return n?'源文案或译文有更新 · '+n+' 种语言待处理':'当前语言可独立编辑，稍后同步翻译';
  }
  function preferenceKey(){return bkey()+'|'+state.page;}
  function rememberPage() {
    if(state.view!=='editor')return;
    store.pagePreferences=store.pagePreferences||{};
    const wrap=document.querySelector('.canvas-wrap');
    store.pagePreferences[preferenceKey()]={slot:state.slot,zoom:state.zoom,navigator:state.navigator,scrollLeft:wrap?.scrollLeft||0,scrollTop:wrap?.scrollTop||0};
    save();
  }
  function restorePage() {
    const p=store.pagePreferences?.[preferenceKey()];
    state.slot=template(state.page)?.slots.some(s=>s.id===p?.slot)?p.slot:null;
    state.zoom=p?.zoom||'fit';state.navigator=p?.navigator||'pages';state.pendingScroll=p||{scrollLeft:0,scrollTop:0};
    state.comparePublished=false;state.dockQuery='';state.dockFilter='all';state.dockSelectedAsset=null;
  }
  function navigatePage(pageId,slotId=null,reference=false) {
    rememberPage();
    if(reference){state.referenceTrail=state.referenceTrail||[];state.referenceTrail.push({context:bkey(),pageId:state.page,slotId:state.slot});}
    else state.referenceTrail=[];
    state.page=pageId;restorePage();if(slotId)state.slot=slotId;render();
  }
  function saveLayout(){store.editorLayout={rightCollapsed:!!state.rightCollapsed,dockCollapsed:!!state.dockCollapsed,dockHeight:state.dockHeight||250,showRegions:!!state.showRegions};save();}
  function editorTools() {
    const h=historyStack();
    return `<div class="editor-tools">
      <div class="tool-side" aria-label="编辑历史"><div class="tool-group history-icons">
        <button class="tool-button tool-labeled-icon-button" data-act="undo-edit" ${historyAllowed(h.undo.at(-1))?'':'disabled'} aria-label="撤销" title="撤销（Ctrl/⌘ Z）">${svg('undo')}<span>撤销</span></button>
        <button class="tool-button tool-labeled-icon-button" data-act="redo-edit" ${historyAllowed(h.redo.at(-1))?'':'disabled'} aria-label="重做" title="重做（Ctrl/⌘ Shift Z）">${svg('redo')}<span>重做</span></button>
      </div></div>
      <div class="tool-side" aria-label="画布视图"><span class="tool-label">画布视图</span><div class="tool-group">
        <button class="tool-button ${state.comparePublished?'is-active':''}" data-act="compare-published" aria-pressed="${!!state.comparePublished}">${svg('eye')}<span>${state.comparePublished?'查看草稿':'对比已发布'}</span></button>
        <button class="tool-button ${state.showRegions?'is-active':''}" data-act="show-regions" aria-pressed="${!!state.showRegions}">${svg('layers')}<span>${state.showRegions?'隐藏区域':'显示区域'}</span></button>
        <button class="tool-button ${state.rightCollapsed?'is-active':''}" data-act="toggle-right" aria-expanded="${!state.rightCollapsed}">${svg('sliders')}<span>${state.rightCollapsed?'展开属性':'属性面板'}</span></button>
        <button class="tool-button ${state.focusPreview?'is-active':''}" data-act="focus-preview" aria-pressed="${!!state.focusPreview}">${svg('device')}<span>${state.focusPreview?'退出专注':'专注预览'}</span></button>
      </div></div>
    </div>`;
  }
  function rememberFavorite(id) {store.favorites=store.favorites||[];store.favorites=store.favorites.includes(id)?store.favorites.filter(x=>x!==id):[...store.favorites,id];save();render();}
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-act]');if(!el)return;
    switch(el.dataset.act){
      case 'undo-edit':undoEdit();toastEl.style.display='none';break;
      case 'redo-edit':undoEdit(true);break;
      case 'restore-published':requestRestorePublished();break;
      case 'confirm-restore-published':{const pending=state.pendingRestorePublished;state.pendingRestorePublished=null;if(!pending||pending.context!==bkey()||pending.pageId!==state.page||pending.slotId!==state.slot){closeModal();toast('编辑位置已变化，请重新确认恢复范围');break;}closeModal();restorePublished();break;}
      case 'compare-published':rememberPage();state.comparePublished=!state.comparePublished;state.pendingScroll=store.pagePreferences?.[preferenceKey()];render();break;
      case 'show-regions':state.showRegions=!state.showRegions;saveLayout();render();break;
      case 'toggle-right':state.rightCollapsed=!state.rightCollapsed;saveLayout();render();break;
      case 'focus-preview':state.focusPreview=!state.focusPreview;render();break;
      case 'dock-filter':state.dockFilter=el.dataset.filter;render();break;
      case 'favorite-asset':rememberFavorite(el.dataset.asset);break;
      case 'reference-back':{const prev=state.referenceTrail?.pop();if(prev&&prev.context===bkey()){rememberPage();state.page=prev.pageId;restorePage();state.slot=prev.slotId;render();}break;}
      case 'translation-filter':state.translationFilter=el.dataset.filter;openTranslationCenter();break;
    }
  });
  document.addEventListener('keydown',e=>{
    if(state.view!=='editor'||modal.open||!(e.ctrlKey||e.metaKey)||e.altKey||e.key.toLowerCase()!=='z'||e.target.matches('input,textarea,[contenteditable]'))return;
    e.preventDefault();undoEdit(e.shiftKey);
  });
  document.addEventListener('pointerdown',e=>{
    if(!e.target.matches('.dock-resizer'))return;
    const handle=e.target,dock=handle.closest('.material-dock'),start=e.clientY,height=dock.offsetHeight;
    try{handle.setPointerCapture(e.pointerId);}catch(_){}
    document.body.style.cursor='row-resize';document.body.style.userSelect='none';
    const move=ev=>{state.dockHeight=Math.max(236,Math.min(window.innerHeight*.55,height+start-ev.clientY));dock.style.height=state.dockHeight+'px';handle.setAttribute('aria-valuenow',Math.round(state.dockHeight));fitScreens();};
    const stop=()=>{handle.removeEventListener('pointermove',move);document.body.style.cursor='';document.body.style.userSelect='';saveLayout();};handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',stop,{once:true});handle.addEventListener('pointercancel',stop,{once:true});
  });
  document.addEventListener('dblclick',e=>{if(!e.target.matches('.dock-resizer'))return;state.dockHeight=250;saveLayout();render();});
  document.addEventListener('keydown',e=>{if(e.target.matches('.dock-resizer')&&['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();state.dockHeight=Math.max(236,Math.min(window.innerHeight*.55,(state.dockHeight||250)+(e.key==='ArrowUp'?20:-20)));saveLayout();render();}});
  document.addEventListener('scroll',e=>{
    if(!e.target.matches?.('.canvas-wrap')||state.view!=='editor')return;
    clearTimeout(rememberPage._timer);rememberPage._timer=setTimeout(rememberPage,200);
  },true);

  /* ---------------- 启动 ---------------- */
  const qs = new URLSearchParams(location.search);
  if (D.ends.some(e => e.id === qs.get('end'))) state.end = qs.get('end');
  if (D.models.includes(qs.get('model'))) state.model = qs.get('model');
  if (D.locales.some(l => l.id === qs.get('locale'))) state.locale = qs.get('locale');
  if (D.branches.some(b => b.id === qs.get('branch'))) state.branch = qs.get('branch');
  if (qs.get('page') && template(qs.get('page'))) state.page = qs.get('page');
  else state.page = (templatesFor(state.end)[0] || {}).id || state.page;

  const hash = location.hash.replace('#', '');
  if (isRoute(hash)) state.view = hash;
  normalizeVersionContext(qs.has('end'));Object.assign(state,store.editorLayout||{});if(state.dockHeight)state.dockHeight=Math.max(236,state.dockHeight);restorePage();syncUrl();
  render();
  loadMedia().then(render).catch(()=>toast('本地素材存储不可用，请允许浏览器保存站点数据'));
})();
