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
    packages: [],
    packageAudit: [],
    globalCatalogMeta: {},
    globalLexiconOverrides: {},
    globalAudioOverrides: {},
    globalCatalogAudit: [],
    packageLexiconSnapshots: {},
    packageLexiconBase: {},
    packageLexiconDirty: {},
    packageAudioSnapshots: {},
    packageAudioBase: {},
    packageAudioDirty: {},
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
  function savePackageVersion(pkg,changes,fingerprint) {
    const key=bkey(),b=bundle();
    let release=store.releases.filter(r=>r.packageId===pkg.id&&['review','approved'].includes(r.status)).slice(-1)[0];
    const snapshot=clone(store.edits[key]||{}),audioSnapshot=clone(Object.fromEntries(Object.entries(store.audio||{}).filter(([k,v])=>k.startsWith(key+'|')&&v.dirty)));
    const assetSnapshot=clone(store.assetOverrides?.[key]||{});
    if(!release){
      release={id:'PKG-REL-'+new Date().toISOString().slice(0,10).replace(/-/g,'')+'-'+String(store.releases.length+1).padStart(3,'0'),packageId:pkg.id,scopeKey:key,branch:pkg.branch,versionLine:D.branches.find(x=>x.id===pkg.branch)?.line||'robot',baseVersion:b.version,title:pkg.name,type:'内容包版本',end:pkg.end,model:pkg.end==='mobile'?'all':pkg.model,from:b.version,to:b.version+1,status:'approved',by:'当前用户',at:new Date().toLocaleString('zh-CN',{hour12:false}).slice(0,16),targets:pkg.end==='mobile'?[]:store.devices.filter(d=>d.model===pkg.model).map(d=>d.sn),deviceState:{},reviewHistory:[]};
      store.releases.push(release);
    }
    release.scopeKey=key;release.snapshot=snapshot;release.beforeContent=clone(store.content[key]||{});release.assetOverridesSnapshot=assetSnapshot;release.beforeAssetOverrides=clone(store.publishedAssetOverrides?.[key]||{});release.audioSnapshot=audioSnapshot;
    release.packageLexiconSnapshot=clone(store.packageLexiconSnapshots?.[key]||{});release.beforePackageLexiconSnapshot=clone(store.packageLexiconBase?.[key]||{});release.packageAudioSnapshot=clone(store.packageAudioSnapshots?.[key]||{});release.beforePackageAudioSnapshot=clone(store.packageAudioBase?.[key]||{});
    release.changes=changes.map(c=>({pageId:c.pageId,page:c.pageName,slot:c.slotLabel,kind:c.kind,before:c.before,after:c.after}));
    release.savedAt=new Date().toISOString();release.status='approved';release.targets=pkg.end==='mobile'?[]:(release.targets?.length?release.targets:store.devices.filter(d=>d.model===pkg.model).map(d=>d.sn));release.deviceState={};release.draftFingerprint=fingerprint;
    pkg.savedFingerprint=fingerprint;pkg.pendingReleaseId=release.id;pkg.status='pending';pkg.updatedAt=release.savedAt;pkg.updatedBy='当前用户';
    store.packageAudit.unshift({packageId:pkg.id,actor:'当前用户',at:release.savedAt,action:'保存内容包',detail:`内容包 v${release.to} 已保存，可下发`,result:'待下发'});
  }
  function saveCheckpoint() {
    const changes = pendingChanges();
    const pkg=activePackage();
    if(pkg&&!changes.length)return toast('当前内容包没有未保存的改动');
    if(pkg&&packageRelease(pkg,'rolling'))return toast('当前内容包正在下发，完成后再保存新改动');
    store.checkpoints = store.checkpoints || [];
    store.checkpoints.push({
      at: new Date().toLocaleTimeString('zh-CN', { hour12: false }).slice(0, 5),
      branch: state.branch, end: state.end, model: contextModel(), count: changes.length,
      pages: Array.from(new Set(changes.map(c => c.pageId))).length
    });
    if (store.checkpoints.length > 60) store.checkpoints.shift();
    store.savedDrafts=store.savedDrafts||{};const prior=store.savedDrafts[bkey()],fingerprint=draftFingerprint();store.savedDrafts[bkey()]=fingerprint;
    if(pkg)savePackageVersion(pkg,changes,fingerprint);
    if (!save()) {store.savedDrafts[bkey()]=prior;return;}
    state.saveFlash = store.checkpoints[store.checkpoints.length - 1].at;
    render();
    setTimeout(() => { state.saveFlash = 0; const el = document.querySelector('[data-save-flash]'); if (el) el.remove(); }, 2400);
    toast(pkg?'内容包已保存 · 下发已就绪':'已保存到本机，保存不会更新设备 · ' + store.checkpoints[store.checkpoints.length - 1].at);
  }

  const state = {
    view: 'overview', packageId: null, end: 'gmind', model: 'S', locale: (store.settings && store.settings.defaultLocale) || 'zh-Hans', branch: 'release/2.8',
    navigator:'pages', pageQuery:'', zoom:'fit', page: 'gmind.home', slot: null, tab: 'all', q: '', scene: null, audioId: null, globalQuery:'', globalEndFilter:'all', globalStatusFilter:'all', globalVersionFilter:'all',
    globalModelFilter:'all',releaseId: null, filter: 'all', showGrid: false, role: 'operator', cell: null, i18nFilter: 'all'
  };
  const contextModel = () => state.end==='mobile'?'all':state.model;
  const contextLabel = () => state.end==='mobile'?'App · 多机型':state.model;
  const activePackage = () => state.packageId ? (store.packages||[]).find(p=>p.id===state.packageId)||null : null;
  const packageScopeKey = (pkg, end=pkg.end, model=end==='mobile'?'all':pkg.model) => `package:${pkg.id}|${end}|${model}`;
  const bkey = () => { const pkg=activePackage();return pkg?(pkg.scopeKey||packageScopeKey(pkg)):`${state.branch}|${state.end}|${contextModel()}`; };
  const audioKey = id => `${bkey()}|${id}`;
  const seedPackageRecords = () => [
    {id:'PKG-DEMO-001',name:'S 机型 · 首页体验优化',purpose:'优化清洁入口图标与首页引导',end:'gmind',model:'S',branch:'release/2.8',clientVersions:['feature-s-2-0-qt'],softwareBranchKind:'development',languages:['zh-Hans','en','ja','ar'],status:'draft',version:1,createdAt:'2026-12-06T09:30:00.000Z',updatedAt:'2026-12-08T10:20:00.000Z',createdBy:'林运营',isDemo:true},
    {id:'PKG-DEMO-002',name:'部署工具 · 维护引导',purpose:'更新日常维护说明与示例素材',end:'deploy',model:'S',branch:'release/3.0',clientVersions:['master'],softwareBranchKind:'official',languages:['zh-Hans','en'],status:'approved',version:2,createdAt:'2026-12-05T14:00:00.000Z',updatedAt:'2026-12-07T16:45:00.000Z',createdBy:'陈内容',isDemo:true},
    {id:'PKG-DEMO-003',name:'掌上高仙 · 新手引导',purpose:'App 新用户帮助内容更新',end:'mobile',model:'all',branch:'mobile/pending',clientVersions:['4.6.2'],languages:['zh-Hans','en'],status:'published',version:2,createdAt:'2026-12-03T11:00:00.000Z',updatedAt:'2026-12-06T13:15:00.000Z',createdBy:'林运营',isDemo:true}
  ];
  if(!store.packageListInitialized){
    store.packages=seedPackageRecords();store.packageAudit=[];store.packageListInitialized=true;
    const reviewPackage=store.packages.find(p=>p.id==='PKG-DEMO-002'),publishedPackage=store.packages.find(p=>p.id==='PKG-DEMO-003');
    store.releases.push(
      {id:'PKG-REL-DEMO-002',packageId:reviewPackage.id,scopeKey:packageScopeKey(reviewPackage),branch:reviewPackage.branch,end:reviewPackage.end,model:reviewPackage.model,title:'维护引导素材与中英文说明更新',type:'内容包版本',by:'陈内容',at:'2026-12-07 16:45',from:2,to:3,status:'approved',changes:[],snapshot:{},beforeContent:{},targets:store.devices.filter(d=>d.model===reviewPackage.model).map(d=>d.sn),deviceState:{},reviewHistory:[{actor:'陈内容',opinion:'提交内容包审核',at:'2026-12-07 16:45',result:'已提交'},{actor:'发布管理员',opinion:'内容范围与客户端适配已确认',at:'2026-12-07 17:10',result:'审核通过'}]},
      {id:'PKG-REL-DEMO-003',packageId:publishedPackage.id,scopeKey:packageScopeKey(publishedPackage),branch:publishedPackage.branch,end:publishedPackage.end,model:'all',title:'App 新手引导内容更新',type:'内容包版本',by:'林运营',at:'2026-12-06 13:15',from:1,to:2,status:'completed',changes:[],snapshot:{},beforeContent:{},targets:[],deviceState:{},reviewHistory:[{actor:'林运营',opinion:'提交内容包审核',at:'2026-12-06 12:10',result:'已提交'},{actor:'发布管理员',opinion:'确认 App 语言与帮助文档范围',at:'2026-12-06 12:40',result:'审核通过'}]}
    );
    store.packageAudit.push({packageId:reviewPackage.id,at:'2026-12-07T16:45:00.000Z',actor:'陈内容',action:'提交审核',detail:'维护引导素材与中英文说明更新',result:'待审核'},{packageId:reviewPackage.id,at:'2026-12-07T17:10:00.000Z',actor:'发布管理员',action:'审核通过',detail:'内容范围与客户端适配已确认',result:'通过'},{packageId:publishedPackage.id,at:'2026-12-06T13:15:00.000Z',actor:'发布管理员',action:'内容包发布',detail:'App 新手引导内容更新 · v2',result:'成功'});
    save();
  }
  store.packages=store.packages||[];store.packageAudit=store.packageAudit||[];store.globalCatalogMeta=store.globalCatalogMeta||{};store.globalLexiconOverrides=store.globalLexiconOverrides||{};store.globalAudioOverrides=store.globalAudioOverrides||{};store.globalCatalogAudit=store.globalCatalogAudit||[];store.packageLexiconSnapshots=store.packageLexiconSnapshots||{};store.packageLexiconBase=store.packageLexiconBase||{};store.packageLexiconDirty=store.packageLexiconDirty||{};store.packageAudioSnapshots=store.packageAudioSnapshots||{};store.packageAudioBase=store.packageAudioBase||{};store.packageAudioDirty=store.packageAudioDirty||{};
  let migratedDemoBranches=false;
  (store.packages||[]).filter(p=>p.isDemo&&p.end!=='mobile').forEach(pkg=>{
    const mapped=pkg.id==='PKG-DEMO-001'?'feature-s-2-0-qt':pkg.id==='PKG-DEMO-002'?'master':null;
    if(mapped&&pkg.clientVersions?.[0]!==mapped){pkg.clientVersions=[mapped];pkg.softwareBranchKind=D.softwareBranches?.find(v=>v.id===mapped)?.kind||'official';migratedDemoBranches=true;}
  });
  if(migratedDemoBranches)save();
  if(store.packages.some(p=>p.id==='PKG-DEMO-002')&&!store.releases.some(r=>r.id==='PKG-REL-DEMO-002')){
    const reviewPackage=store.packages.find(p=>p.id==='PKG-DEMO-002');
    store.releases.push({id:'PKG-REL-DEMO-002',packageId:reviewPackage.id,scopeKey:packageScopeKey(reviewPackage),branch:reviewPackage.branch,end:reviewPackage.end,model:reviewPackage.model,title:'维护引导素材与中英文说明更新',type:'内容包版本',by:'陈内容',at:'2026-12-07 16:45',from:2,to:3,status:'approved',changes:[],snapshot:{},beforeContent:{},targets:store.devices.filter(d=>d.model===reviewPackage.model).map(d=>d.sn),deviceState:{},reviewHistory:[{actor:'陈内容',opinion:'提交内容包审核',at:'2026-12-07 16:45',result:'已提交'},{actor:'发布管理员',opinion:'内容范围与客户端适配已确认',at:'2026-12-07 17:10',result:'审核通过'}]});
    if(!store.packageAudit.some(a=>a.packageId===reviewPackage.id&&a.action==='提交审核'))store.packageAudit.push({packageId:reviewPackage.id,at:'2026-12-07T16:45:00.000Z',actor:'陈内容',action:'提交审核',detail:'维护引导素材与中英文说明更新',result:'待审核'});
    if(!store.packageAudit.some(a=>a.packageId===reviewPackage.id&&a.action==='审核通过'))store.packageAudit.push({packageId:reviewPackage.id,at:'2026-12-07T17:10:00.000Z',actor:'发布管理员',action:'审核通过',detail:'内容范围与客户端适配已确认',result:'通过'});
    reviewPackage.status='approved';reviewPackage.version=2;
    save();
  }
  if(store.packages.some(p=>p.id==='PKG-DEMO-003')&&!store.releases.some(r=>r.id==='PKG-REL-DEMO-003')){
    const publishedPackage=store.packages.find(p=>p.id==='PKG-DEMO-003');
    store.releases.push({id:'PKG-REL-DEMO-003',packageId:publishedPackage.id,scopeKey:packageScopeKey(publishedPackage),branch:publishedPackage.branch,end:publishedPackage.end,model:'all',title:'App 新手引导内容更新',type:'内容包版本',by:'林运营',at:'2026-12-06 13:15',from:1,to:2,status:'completed',changes:[],snapshot:{},beforeContent:{},targets:[],deviceState:{},reviewHistory:[{actor:'林运营',opinion:'提交内容包审核',at:'2026-12-06 12:10',result:'已提交'},{actor:'发布管理员',opinion:'确认 App 语言与帮助文档范围',at:'2026-12-06 12:40',result:'审核通过'}]});
    if(!store.packageAudit.some(a=>a.packageId===publishedPackage.id&&a.action==='内容包发布'))store.packageAudit.push({packageId:publishedPackage.id,at:'2026-12-06T13:15:00.000Z',actor:'发布管理员',action:'内容包发布',detail:'App 新手引导内容更新 · v2',result:'成功'});
    save();
  }
  const demoDeployPackage=store.packages.find(p=>p.id==='PKG-DEMO-002'),demoDeployRelease=store.releases.find(r=>r.id==='PKG-REL-DEMO-002');
  if(demoDeployPackage?.isDemo&&demoDeployRelease?.status==='review'){
    demoDeployPackage.status='approved';demoDeployPackage.version=demoDeployRelease.from;
    demoDeployRelease.status='approved';demoDeployRelease.targets=demoDeployRelease.targets?.length?demoDeployRelease.targets:store.devices.filter(d=>d.model===demoDeployPackage.model).map(d=>d.sn);
    demoDeployRelease.reviewHistory=demoDeployRelease.reviewHistory||[];
    if(!demoDeployRelease.reviewHistory.some(h=>h.result==='审核通过'))demoDeployRelease.reviewHistory.push({actor:'发布管理员',opinion:'内容范围与客户端适配已确认',at:'2026-12-07 17:10',result:'审核通过'});
    if(!store.packageAudit.some(a=>a.packageId===demoDeployPackage.id&&a.action==='审核通过'))store.packageAudit.push({packageId:demoDeployPackage.id,at:'2026-12-07T17:10:00.000Z',actor:'发布管理员',action:'审核通过',detail:'内容范围与客户端适配已确认',result:'通过'});
    if(demoDeployPackage.scopeKey&&store.bundles[demoDeployPackage.scopeKey])store.bundles[demoDeployPackage.scopeKey].version=demoDeployRelease.from;
    save();
  }
  if(demoDeployPackage?.isDemo&&demoDeployRelease?.status==='approved'){
    let changed=false;
    if(demoDeployPackage.status!=='approved'||demoDeployPackage.version!==demoDeployRelease.from){demoDeployPackage.status='approved';demoDeployPackage.version=demoDeployRelease.from;changed=true;}
    if(!demoDeployRelease.targets?.length){demoDeployRelease.targets=store.devices.filter(d=>d.model===demoDeployPackage.model).map(d=>d.sn);changed=true;}
    const demoBundle=demoDeployPackage.scopeKey&&store.bundles[demoDeployPackage.scopeKey];
    if(demoBundle&&demoBundle.version!==demoDeployRelease.from){demoBundle.version=demoDeployRelease.from;changed=true;}
    if(changed)save();
  }
  function ensurePackageScope(pkg) {
    if(!pkg)return;
    pkg.scopeKey=pkg.scopeKey||packageScopeKey(pkg);
    if(pkg.initialized)return;
    const sourceKey=`${pkg.branch}|${pkg.end}|${pkg.end==='mobile'?'all':pkg.model}`;
    store.content[pkg.scopeKey]=clone(store.content[sourceKey]||{});
    store.edits[pkg.scopeKey]={};
    const baseBundle=store.bundles[sourceKey]||D.bundles[pkg.end+'|'+(pkg.end==='mobile'?'app':pkg.model)]||{};
    store.bundles[pkg.scopeKey]={version:pkg.version||1,baseClientVersion:pkg.clientVersions?.[0]||baseBundle.baseClientVersion||'',templateVersion:baseBundle.templateVersion||1,locales:clone(pkg.languages||baseBundle.locales||['zh-Hans','en'])};
    store.assetOverrides[pkg.scopeKey]=clone(store.publishedAssetOverrides?.[sourceKey]||{});
    store.publishedAssetOverrides=store.publishedAssetOverrides||{};
    store.publishedAssetOverrides[pkg.scopeKey]=clone(store.assetOverrides[pkg.scopeKey]);
    store.custom=store.custom||[];
    const packageAssetIds=new Set(store.custom.filter(a=>a.scope===pkg.scopeKey).map(a=>a.id));
    store.custom.filter(a=>a.scope===sourceKey).forEach(asset=>{if(!packageAssetIds.has(asset.id))store.custom.push({...clone(asset),scope:pkg.scopeKey,models:pkg.end==='mobile'?[...(asset.models||D.mobileModels||[])]:[pkg.model]});});
    Object.entries(store.audio||{}).forEach(([key,value])=>{
      if(key.startsWith(sourceKey+'|')&&!value.dirty)store.audio[pkg.scopeKey+key.slice(sourceKey.length)]=clone(value);
    });
    ensurePackageLexiconSnapshot(pkg);
    ensurePackageAudioSnapshot(pkg);
    pkg.initialized=true;
    save();
  }
  function packageStatus(pkg) {
    const key=pkg.scopeKey||packageScopeKey(pkg);
    const hasEdits=Object.values(store.edits?.[key]||{}).some(slots=>Object.keys(slots||{}).length);
    const hasDirtyAudio=Object.entries(store.audio||{}).some(([k,v])=>k.startsWith(key+'|')&&v.dirty);
    const hasDirtyAssets=Object.values(store.assetOverrides?.[key]||{}).some(v=>v.dirty);
    const hasLexiconSync=!!store.packageLexiconDirty?.[key],hasGlobalAudioSync=!!store.packageAudioDirty?.[key];
    const fingerprint=packageDraftFingerprint(key);
    if(hasEdits||hasDirtyAudio||hasDirtyAssets||hasLexiconSync||hasGlobalAudioSync)return pkg.savedFingerprint===fingerprint?'pending':'draft';
    const latest=(store.releases||[]).filter(r=>r.packageId===pkg.id).slice(-1)[0];
    if(latest?.status==='completed')return 'completed';
    if(['review','approved','rolling','paused','failed'].includes(latest?.status))return 'pending';
    if(['pending','approved','review','rolling','paused','failed'].includes(pkg.status))return 'pending';
    return ['completed','published'].includes(pkg.status)?'completed':'draft';
  }
  function packageDraftFingerprint(key) {
    return JSON.stringify({edits:store.edits[key]||{},audio:Object.fromEntries(Object.entries(store.audio||{}).filter(([k,v])=>k.startsWith(key+'|')&&v.dirty)),assetOverrides:Object.fromEntries(Object.entries(store.assetOverrides?.[key]||{}).filter(([,v])=>v.dirty)),packageLexicon:store.packageLexiconDirty?.[key]?store.packageLexiconSnapshots?.[key]||{}:null,packageAudio:store.packageAudioDirty?.[key]?store.packageAudioSnapshots?.[key]||{}:null});
  }
  const PACKAGE_STATUS={draft:'编辑',pending:'待下发',completed:'已完成'};
  const packageEndName=id=>D.ends.find(e=>e.id===id)?.name||id;
  const packageModelName=p=>p.end==='mobile'?'独立 App':p.model;
  function packageGlobalActions(pkg) {
    const status=packageStatus(pkg),fingerprint=packageDraftFingerprint(bkey()),dirty=!!pendingChanges().length&&pkg.savedFingerprint!==fingerprint,canSave=can('edit')||can('translate');
    const statusTag=`<span class="package-action-state ${status}">${PACKAGE_STATUS[status]}</span>`;
    const deployRelease=packageRelease(pkg,'approved')||packageRelease(pkg,'review')||packageRelease(pkg,'failed')||packageRelease(pkg,'paused'),rolling=packageRelease(pkg,'rolling');
    const deployDisabled=status!=='pending'||pkg.end==='mobile'||!can('publish')||!!rolling||!deployRelease;
    return `<div class="package-global-actions">${statusTag}<button class="package-action-secondary" data-act="save-draft" ${dirty&&canSave&&!rolling?'':'disabled'}>保存</button><button class="primary package-deploy-button" data-act="deploy-package" data-package="${esc(pkg.id)}" ${deployDisabled?'disabled':''} title="${pkg.end==='mobile'?'掌上高仙 App 分发接口尚未接入':!can('publish')?'需要发布角色':status!=='pending'?'请先保存内容包':rolling?'正在下发中':'下发'}">下发</button></div>`;
  }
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
    if(state.packageId)u.searchParams.set('package',state.packageId);else u.searchParams.delete('package');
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
    const pkg=activePackage();
    if(pkg&&store.packageLexiconDirty?.[b])out.push({pageId:'lexicon',pageName:'全局词库同步',slotLabel:'多语言词条',kind:'词库',before:'内容包词库快照',after:`全局词库 v${store.packageLexiconSnapshots?.[b]?.globalVersion||'最新'}`,note:'词库多语言版本同步'});
    if(pkg&&store.packageAudioDirty?.[b])out.push({pageId:'audio',pageName:'全局音频同步',slotLabel:'多语言音频',kind:'音频',before:'内容包音频快照',after:'全局音频多语言更新',note:'音频语言版本同步'});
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

  const GLOBAL_CATALOG_VIEWS=['global-assets','global-lexicon','global-audio','global-knowledge','global-history'];
  const ROUTES = VIEWS.concat([{ id: 'editor' }, { id: 'select' }, { id: 'i18n' }, { id: 'drafts' }, { id:'lexicon' }, { id:'knowledge' },...GLOBAL_CATALOG_VIEWS.map(id=>({id}))]);
  const isRoute = id => ROUTES.some(r => r.id === id);

  function header() {
    const end = D.ends.find(e => e.id === state.end);
    if (state.view === 'editor') return editorHeader();
    if(['overview','select'].includes(state.view))return `<header class="top entry-top"><div class="wordmark"><span class="studio-monogram">C</span>Content Studio<span>内容资产管理</span></div><div class="entry-top-meta"><span class="prototype-tag">交互原型</span><span class="user-chip">L</span><span>内容包工作台</span></div></header>`;
    if(GLOBAL_CATALOG_VIEWS.includes(state.view)){const title=({ 'global-assets':'素材库','global-lexicon':'全局词库','global-audio':'音频','global-knowledge':'知识文档','global-history':'版本记录'})[state.view];return `<header class="top global-catalog-header"><div class="wordmark" data-act="view" data-view="overview" role="button" tabindex="0"><span class="studio-monogram">C</span>Content Studio<span>全局内容资产</span></div><span class="tag gray">${title} · 跨应用端</span>${state.view==='global-history'?'':'<span class="tag">示例数据</span>'}</header>`;}
    if(activePackage()){
      const pkg=activePackage(), ch=pendingChanges()||[];
      const pageCount=new Set(ch.map(c=>c.pageId)).size;
      const assetCount=ch.filter(c=>['图标','图片','视频','图标组'].includes(c.kind)).length;
      const textCount=ch.filter(c=>c.kind==='文案').length;
      const pkgKey=pkg.scopeKey||packageScopeKey(pkg);
      return `<header class="top package-context-header">
        <div class="package-context-main">
          <button class="quiet package-back-button" data-act="package-list">${svg('back')} 内容包列表</button>
          <div class="package-context-title"><b>${esc(pkg.name)}</b><span>${esc(packageEndName(pkg.end))} · ${esc(packageModelName(pkg))} · 机端版本 ${esc((pkg.clientVersions||[]).join('、')||'待配置')}</span></div>
          <span class="package-version-chip">内容包 v${packageDisplayVersion(pkg)}</span>
          ${packageGlobalActions(pkg)}
        </div>
        <div class="package-context-sub">
          <label>机型 <select aria-label="全局车型" data-pkg-model>${D.models.map(m=>`<option value="${m}" ${m===pkg.model?'selected':''}>${esc(m)}</option>`).join('')}</select></label>
          <label>语言 <select aria-label="编辑语言" data-sel="locale">${supportedLocales().map(l=>`<option value="${l.id}" ${state.locale===l.id?'selected':''}>${esc(l.name)}</option>`).join('')}</select></label>
          <span class="package-completeness">本次改动：${pageCount} 页 · 素材 ${assetCount} · 文案 ${textCount}</span>
          ${store.packageLexiconDirty?.[pkgKey]?'<span class="pkg-sync-flag">词库待同步</span>':''}${store.packageAudioDirty?.[pkgKey]?'<span class="pkg-sync-flag">音频待同步</span>':''}
        </div>
      </header>`;
    }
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
    if(['overview',...GLOBAL_CATALOG_VIEWS].includes(state.view)){
      const items=[['overview','工作台','box'],['global-assets','素材库','image'],['global-lexicon','全局词库','globe'],['global-audio','音频','audio'],['global-knowledge','知识文档','layers'],['global-history','版本记录','clock']];
      return `<nav class="rail global-rail" aria-label="全局内容导航">${items.map(([id,name,icon])=>`<button data-act="view" data-view="${id}" class="${state.view===id?'active':''}" ${id==='overview'?'aria-current="page"':''}>${svg(icon)}<span>${name}</span></button>`).join('')}<div class="avatar">lin</div></nav>`;
    }
    if(['select','drafts','settings'].includes(state.view))return '';
    const items=activePackage()?[['editor','UI 素材位','device'],['assets','素材库','image'],['audio','机器人音频','audio'],['lexicon','词库','globe'],['knowledge','知识文档','layers']]:[['editor','UI','device'],['audio','音频','audio'],['assets','素材库','image']];
    return `<nav class="rail package-rail" aria-label="内容包工作区导航"><button data-act="package-list" title="返回内容包列表">${svg('back')}<span>内容包</span></button>${items.map(([id,name,icon])=>`<button data-act="view" data-view="${id}" class="${state.view===id?'active':''}" ${id==='audio'&&state.end==='mobile'?'disabled title="掌上高仙内容包暂未配置机器人音频"':''}>${svg(icon)}<span>${name}</span></button>`).join('')}</nav>`;
  }

  function contextBar(opts) {
    if(activePackage()){
      const ch=pendingChanges()||[];
      const pageCount=new Set(ch.map(c=>c.pageId)).size;
      const assetCount=ch.filter(c=>['图标','图片','视频','图标组'].includes(c.kind)).length;
      const textCount=ch.filter(c=>c.kind==='文案').length;
      const audioCount=ch.filter(c=>c.kind==='音频').length;
      const pkgKey=activePackage().scopeKey||packageScopeKey(activePackage());
      const syncFlags=[store.packageLexiconDirty?.[pkgKey]?'词库待同步':'',store.packageAudioDirty?.[pkgKey]?'音频待同步':''].filter(Boolean).join(' / ');
      return `<div class="package-scope-bar"><span>内容包范围</span><b>${esc(packageEndName(activePackage().end))} · ${esc(packageModelName(activePackage()))}</b><span>机端版本 ${(activePackage().clientVersions||[]).map(esc).join('、')||'待配置'}</span><span>语言 ${esc((activePackage().languages||[]).map(localeName).join(' / '))}</span><span class="package-completeness">本次改动：${pageCount} 页 · 素材 ${assetCount} · 文案 ${textCount}${audioCount?' · 音频 '+audioCount:''}${syncFlags?' · '+esc(syncFlags):''}</span></div>`;
    }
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
    const pkg=activePackage();
    const brand=`<button class="studio-brand quiet" data-act="${pkg?'package-list':'view'}" ${pkg?'':'data-view="overview"'} title="${pkg?'返回内容包列表':'返回工作台'}"><span class="brand-symbol">◆</span>Content Studio</button>`;
    const path=`<div class="studio-path">${pkg?`<button class="quiet" data-act="package-list">${esc(pkg.name)}</button><span>/</span>`:`<button class="quiet" data-act="view" data-view="select">${mobile?'独立 App':esc(branchName())}</button><span>/</span>`}${mobile?'':`<span>${esc(D.ends.find(e=>e.id===state.end).name)}</span><span>/</span>`}<b>${esc(page?.name || '页面')}</b></div>`;
    if(!pkg) return `<header class="studio-header">${brand}${path}
      <div class="studio-header-actions">${mobile?'<span class="tag gray app-model-scope">多机型 App</span>':`<select aria-label="机型" data-sel="model">${D.models.map(m=>`<option ${m===state.model?'selected':''}>${m}</option>`).join('')}</select>`}
      <select aria-label="编辑语言" data-sel="locale">${supportedLocales().map(l=>`<option value="${l.id}" ${l.id===state.locale?'selected':''}>${l.name}</option>`).join('')}</select>
      <button data-act="preview">预览</button><button data-act="save-draft">保存</button><button class="primary" data-act="submit" ${pendingChanges().length&&can('submit')?'':'disabled'} title="${can('submit')?'':'当前角色不能提交审核'}">提交审核${pendingChanges().length?' · '+pendingChanges().length:''}</button></div></header>`;
    const ch=pendingChanges()||[];
    const pageCount=new Set(ch.map(c=>c.pageId)).size;
    const assetCount=ch.filter(c=>['图标','图片','视频','图标组'].includes(c.kind)).length;
    const textCount=ch.filter(c=>c.kind==='文案').length;
    const pkgKey=pkg.scopeKey||packageScopeKey(pkg);
    return `<header class="studio-header package-editor-header">
      <div class="pe-main">${brand}${path}<div class="studio-header-actions">${packageGlobalActions(pkg)}</div></div>
      <div class="pe-sub">
        <label>机型 <select aria-label="全局车型" data-pkg-model>${D.models.map(m=>`<option value="${m}" ${m===pkg.model?'selected':''}>${esc(m)}</option>`).join('')}</select></label>
        <label>语言 <select aria-label="编辑语言" data-sel="locale">${supportedLocales().map(l=>`<option value="${l.id}" ${l.id===state.locale?'selected':''}>${l.name}</option>`).join('')}</select></label>
        <span class="pe-completeness">本次改动：${pageCount} 页 · 素材 ${assetCount} · 文案 ${textCount}</span>
        ${store.packageLexiconDirty?.[pkgKey]?'<span class="pkg-sync-flag">词库待同步</span>':''}${store.packageAudioDirty?.[pkgKey]?'<span class="pkg-sync-flag">音频待同步</span>':''}
      </div>
    </header>`;
  }


  function viewEditor() {
    const pkg=activePackage();
    const pages = (NATIVE?.PAGE_IDS[state.end] || pageDefs(state.end, state.model).map(p=>p.id))
      .map(pageDef).filter(p=>p && p.templateId && template(p.templateId)?.nativeType);
    const page = pages.find(p => p.id === state.page) || pages[0];
    if (!page) return '<div class="empty">该端没有适用于当前机型的页面</div>';
    state.page = page.id;
    const tpl = template(page.templateId);
    if (tpl && (!state.slot || !tpl.slots.some(s => s.id === state.slot))) {
      const first = tpl.slots.find(s => ['icon', 'mode', 'image', 'video'].includes(s.kind)) || tpl.slots[0];
      state.slot = first ? first.id : null;
      if (first) state.tab = first.kind === 'mode' ? 'icon' : first.kind;
    }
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
    <footer class="studio-footer"><span class="draft-indicator">● <span data-save-label>${saveStatus()}</span><small>${pkg?'仅保存到当前内容包':'保存不会更新设备'}</small></span><span>${tpl?`${tpl.designWidth||1024} × ${Math.round((tpl.designWidth||1024)/tpl.ratio)} · `:''}<span data-zoom-label>适应画板</span></span><div class="row"><button class="quiet small" data-act="translation-center">${svg('globe')} 翻译待办 <span data-translation-count>${translationIssues().length||''}</span></button><button class="small" data-act="view" data-view="publish">${pkg?'本包版本记录':'发布中心'}</button></div></footer>`;
  }

  function refreshDirty() {
    const n = pendingChanges().length;
    const btn = document.querySelector('[data-act="submit"]');
    if (btn) {
      btn.disabled = !n || !can('submit');
      btn.innerHTML = (activePackage()?'提交包审核':'提交审核') + (n ? ' · ' + n : '');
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
    refreshPackageActions();
  }
  function refreshPackageActions() {
    const pkg=activePackage();if(!pkg)return;
    const status=packageStatus(pkg),fingerprint=packageDraftFingerprint(bkey()),unsaved=!!pendingChanges().length&&pkg.savedFingerprint!==fingerprint;
    const stateTag=document.querySelector('.package-action-state');if(stateTag){stateTag.textContent=PACKAGE_STATUS[status];stateTag.className='package-action-state '+status;}
    const saveButton=document.querySelector('.package-global-actions [data-act="save-draft"]');if(saveButton)saveButton.disabled=!(unsaved&&(can('edit')||can('translate'))&&!packageRelease(pkg,'rolling'));
    const release=packageRelease(pkg,'approved')||packageRelease(pkg,'review')||packageRelease(pkg,'failed')||packageRelease(pkg,'paused'),rolling=packageRelease(pkg,'rolling');
    const deployButton=document.querySelector('.package-global-actions [data-act="deploy-package"]');if(deployButton)deployButton.disabled=status!=='pending'||pkg.end==='mobile'||!can('publish')||!!rolling||!release;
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
    let list=allAssets().filter(a=>a.kind===kind&&(store.globalCatalogMeta?.[globalMetaKey('assets',a.id)]?.status!=='deprecated'||a.id===current)&&(state.end==='mobile'?appAssetMatchesModel(a,state.assetModelFilter):(!a.model||a.model===state.model))&&(!slot.modelBound||state.end==='mobile'||a.model===state.model)&&(!q||assetLabel(a).toLowerCase().includes(q)));
    if(state.dockFilter==='current')list=list.filter(a=>a.id===current);
    if(state.dockFilter==='recent')list=list.filter(a=>a.custom).reverse();
    if(state.dockFilter==='favorites')list=list.filter(a=>store.favorites?.includes(a.id));
    return list;
  }
  function dockEmpty() {
    return `<div class="dock-empty">${svg('layers')}<span>从左侧「可替换区域」或画板选择区域</span></div>`;
  }
  function materialDock(tpl) {
    state.dockCollapsed=false;
    const slot=tpl?.slots.find(s=>s.id===state.slot),replaceable=slot&&['icon','mode','image','video'].includes(slot.kind);
    const items=dockAssets(slot),current=slot?value(tpl.id,slot).asset:null;
    const selected=items.some(a=>a.id===state.dockSelectedAsset)?state.dockSelectedAsset:null;
    const needsReplace=!!selected&&selected!==current;
    const pickerOpen=!!state.assetPickerOpen;
    return `<section class="material-dock ${state.dockCollapsed?'collapsed':''} ${slot&&['icon','mode','image','video'].includes(slot.kind)&&!pickerOpen?'compact':''}" aria-label="区域素材库" style="${state.dockCollapsed?'':'height:'+(state.dockHeight||250)+'px'}">${!state.dockCollapsed?`<div class="dock-resizer" role="separator" tabindex="0" aria-label="调整素材栏高度" aria-orientation="horizontal" aria-valuemin="236" aria-valuemax="${Math.round(window.innerHeight*.5)}" aria-valuenow="${state.dockHeight||250}"></div>`:''}<div class="dock-heading"><div><b>${replaceable?'替换素材':'本页可替换区域'}</b><span>${slot?esc(selectionName(slot)):'先选择要编辑的区域'}</span></div><div class="row">${replaceable?(pickerOpen?`<input class="search" data-act="dock-search" aria-label="搜索可替换素材" placeholder="搜索素材…" value="${esc(state.dockQuery||'')}"><button class="${needsReplace?'primary':'quiet'} apply-selected-asset-button" data-act="apply-selected-asset" data-asset="${esc(selected||'')}" ${can('edit')&&!state.comparePublished?'':'disabled'}>${svg('check')} 应用替换</button><button class="quiet small dock-upload-button" data-act="upload-open" aria-label="上传素材并替换当前区域" title="上传素材并替换当前区域" ${can('edit')&&!state.comparePublished?'':'disabled'}>${svg('upload')} 上传素材</button><button class="quiet small" data-act="toggle-asset-picker">收起</button>`:`<button class="primary" data-act="toggle-asset-picker" ${can('edit')?'':'disabled'}>更换素材</button>`):''}<button class="quiet small dock-collapse-button" data-act="dock-toggle" aria-label="${state.dockCollapsed?'展开':'收起'}素材库" title="${state.dockCollapsed?'展开':'收起'}素材库" aria-expanded="${!state.dockCollapsed}">${state.dockCollapsed?'展开':'收起'}</button></div></div>
      ${!state.dockCollapsed?`${replaceable?`<div class="dock-filters">${[['all','兼容素材'],['current','当前使用'],['recent','最近上传'],['favorites','收藏']].map(([id,label])=>`<button data-act="dock-filter" data-filter="${id}" aria-pressed="${(state.dockFilter||'all')===id}">${label}</button>`).join('')}</div>`:''}<div class="dock-current" ${pickerOpen?'hidden':''}>当前素材：<b>${esc(current?(allAssets().find(a=>a.id===current)||{}).name||current:'未设置')}</b></div><div class="dock-cards" ${pickerOpen?'':'hidden'}>${replaceable?(items.map(a=>`<div class="dock-item"><button class="dock-asset ${a.id===selected?'selected':''} ${a.id===current?'is-current':''}" data-act="dock-select-asset" data-asset="${a.id}" aria-pressed="${a.id===selected}" title="选择 ${esc(assetLabel(a))}"><span class="dock-thumbnail">${assetBlob(a.id)?(a.kind==='video'?`<video muted preload="metadata" src="${assetBlob(a.id)}"></video>`:`<img src="${assetBlob(a.id)}" alt="">`):a.src?`<img src="${esc(a.src)}" alt="">`:svg(a.glyph||a.kind)}</span><b>${esc(assetLabel(a))}</b><small>${a.id===current?'当前正在使用':a.id===selected?'已选为候选':a.nativeCaseOnly?'原型示例素材':a.custom?'已上传素材':'可用素材'}</small></button><button class="favorite-button" data-act="favorite-asset" data-asset="${a.id}" aria-label="收藏 ${esc(assetLabel(a))}" aria-pressed="${!!store.favorites?.includes(a.id)}">${store.favorites?.includes(a.id)?'★':'☆'}</button></div>`).join('')||'<p class="hint">没有匹配素材，可以上传替换。</p>'):(tpl?dockEmpty():'<p class="hint">当前案例没有可配置区域</p>')}</div>`:''}</section>`;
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
    const sceneList = refs.length ? refs : [{ page: tpl.name, pageId: tpl.id, slot: s.label, slotId: s.id }];
    const scenesBlock = `<section class="inspector-section"><h3 class="section-title">引用场景</h3><div class="scene-list">${sceneList.map(r => `<button class="scene-row ${r.pageId===tpl.id && r.slotId===s.id ? 'current' : ''}" data-act="reference-jump" data-page="${r.pageId}" data-slot="${r.slotId}"><span>${esc(r.page)}</span><b>${esc(r.slot)}</b></button>`).join('')}</div></section>`;
    return `${textBlock}
      ${scenesBlock}
      ${stateBlock}
      ${draftBlock}`;
  }

  /* ---------------- 视图：音频 ---------------- */
  function audioPatch(soundId) { return store.audio[audioKey(soundId)] || {}; }
  function audioItem(soundId) {
    const base=D.audio.find(a=>a.id===soundId);if(!base)return null;
    const pkg=activePackage(),global=currentGlobalAudioItem(soundId),shared=pkg?(ensurePackageAudioSnapshot(pkg)[soundId]||global):global,patch=audioPatch(soundId);
    return {...clone(base),...clone(shared||{}),...clone(patch),text:{...base.text,...(shared?.text||{}),...(patch.text||{})},audio:{...base.audio,...(shared?.audio||{}),...(patch.audio||{})}};
  }
  function audioDefs(model=state.model) {
    const ids=D.branchAudio?.[state.branch] || [];
    return D.audio.filter(a=>a.models.includes(model)&&ids.includes(a.id)&&store.globalCatalogMeta?.[globalMetaKey('audio',a.id)]?.status!=='deprecated');
  }
  function packageAudioCoverage(items) {
    const locales=supportedLocales(),pkg=activePackage(),sync=packageAudioSyncChanges(pkg),key=pkg.scopeKey||packageScopeKey(pkg),syncing=!!store.packageAudioDirty[key];
    const syncAction=syncing?'<button class="package-sync-button" disabled>已同步 · 待保存</button>':sync.count?`<button class="package-sync-button" data-act="sync-package-audio">同步全局更新 · ${sync.count}</button>`:'<span class="package-readonly-note">已与全局版本同步</span>';
    return `<section class="package-audio-coverage"><div><b>本包音频语种覆盖</b><span>按包内启用语种统计文案与音频；点击语种切换下方编辑内容。${sync.count?'检测到全局有多语言更新。':''}</span>${syncAction}</div><div class="package-audio-language-list">${locales.map(locale=>{
      const texts=items.filter(a=>String(audioItem(a.id).text?.[locale.id]||'').trim()).length;
      const clips=items.filter(a=>{const it=audioItem(a.id);return !!(it.clips?.[locale.id]||it.audio?.[locale.id]);}).length;
      return `<button class="package-audio-language ${state.locale===locale.id?'active':''}" data-act="package-audio-locale" data-locale="${locale.id}"><b>${esc(locale.short)}</b><span>${esc(locale.name)}</span><small>文案 ${texts}/${items.length} · 音频 ${clips}/${items.length}</small></button>`;
    }).join('')}</div></section>`;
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
    const pkg=activePackage();
    const query=(state.audioQ||'').trim().toLowerCase();
    const items=all.filter(a=>(!state.scene||state.scene==='all'||a.scene===state.scene)&&(!query||[a.id,a.name,audioItem(a.id).text[state.locale]||''].some(x=>x.toLowerCase().includes(query))));
    const dirty=Object.entries(store.audio).filter(([k,v])=>k.startsWith(bkey()+'|')&&v.dirty).length;
    return `<div class="toolbar audio-table-head">${pkg?'':`<button class="quiet small" data-act="view" data-view="select">${svg('back')} 返回机型内容配置</button>`}<div class="row spread"><div><h1>机器人音频</h1><p class="muted">${pkg?esc(pkg.name)+' · 内容包 v'+packageDisplayVersion(pkg):esc(branchName())+' / '+esc(state.model)} · ${all.length} 条音频 · 仅替换现有条目</p></div>${pkg?'':`<div class="row"><button data-act="save-draft">保存</button><button class="primary" data-act="submit" ${dirty&&can('submit')?'':'disabled'}>提交审核${dirty?' · '+dirty:''}</button></div>`}</div>
      <div class="audio-filters">${pkg?`<label>适用范围 <input value="${esc(packageModelName(pkg))} · ${(pkg.clientVersions||[]).map(esc).join('/')}" readonly aria-label="内容包适用范围"></label>`:`<label>版本 <select data-sel="branch" aria-label="音频版本">${D.branches.filter(b=>b.line==='robot').map(b=>`<option value="${b.id}" ${b.id===state.branch?'selected':''}>${esc(b.name)}</option>`).join('')}</select></label><label>机型 <select data-sel="model" aria-label="音频机型">${D.models.map(m=>`<option ${m===state.model?'selected':''}>${m}</option>`).join('')}</select></label>`}<label>语言 <select data-sel="locale" aria-label="音频语言">${supportedLocales().map(l=>`<option value="${l.id}" ${l.id===state.locale?'selected':''}>${l.name}</option>`).join('')}</select></label><label>场景 <select data-audio-scene aria-label="音频场景"><option value="all">全部场景</option>${D.audioScenes.map(x=>`<option ${x===state.scene?'selected':''}>${esc(x)}</option>`).join('')}</select></label><input class="search" data-act="audio-search" aria-label="搜索音频" placeholder="搜索 ID、文件名或文案" value="${esc(state.audioQ||'')}"></div></div>${pkg?packageAudioCoverage(all):''}
      <div class="content audio-table-content"><div class="audio-workflow"><span>① 选择语言</span><span>② 修改文案 / 替换音频</span><span>③ 试听核对</span><span>④ ${pkg?'保存后下发':'提交审核与下发'}</span></div><div class="table-wrap"><table class="audio-file-table"><thead><tr><th>Sound ID</th><th>文件名 / 资源名</th><th>播报文案 · ${esc(localeName(state.locale))}</th><th>音频文件与试听</th><th>操作</th></tr></thead><tbody>${items.map(a=>{
        const it=audioItem(a.id),asset=allAssets().find(x=>x.id===it.clips?.[state.locale]),url=blobUrls[asset?.id],sample=it.src?.[state.locale];
        return `<tr data-audio-row="${a.id}"><td class="mono">${esc(a.id)}<small>${esc(a.scene)}</small></td><td class="audio-filename"><b>${esc(asset?.name||a.name)}</b><small>${asset?'当前语言文件':sample?'示例音频':'登记资源名 · 原文件未接入'}</small></td><td><textarea rows="2" data-act="audio-text" data-audio="${a.id}" data-locale="${state.locale}" aria-label="${a.id} 播报文案" dir="${state.locale==='ar'?'rtl':'auto'}" ${languageEditor()?'':'disabled'} placeholder="此语言尚无播报文案">${esc(it.text[state.locale]||'')}</textarea><span class="audio-row-status">${audioRowStatus(it)}</span></td><td>${url?`<audio controls preload="metadata" src="${url}" aria-label="${a.id} 音频试听"></audio><small>已保存到本机 · ${Math.round((asset.bytes||0)/1024)} KB</small>`:sample?`<audio controls preload="metadata" src="${sample}" aria-label="${a.id} 示例音频试听"></audio><small>示例音频 · 可试听</small>`:`<div class="audio-file-empty">${svg('audio')} ${it.audio[state.locale]?'原音频文件尚未接入':'尚无该语言音频'}<small>上传替换后可试听</small></div>`}</td><td><button class="small" data-act="upload-audio" data-audio="${a.id}" ${can('edit')?'':'disabled'}>替换音频</button></td></tr>`;
      }).join('')||'<tr><td colspan="5" class="empty">当前范围下没有匹配的音频</td></tr>'}</tbody></table></div><p class="hint">替换仅影响 ${pkg?`内容包「${esc(pkg.name)}」`:esc(branchName())+' / '+esc(state.model)} / ${esc(localeName(state.locale))}。不支持新增或删除音频条目。示例音频由本机合成，仅用于试听演示；上传文件与草稿保存在本机。</p></div>`;
  }

  /* ---------------- 视图：发布 ---------------- */
  function releaseLabel(s,packageScoped=false) {
    if(packageScoped)return ({review:'待下发',approved:'待下发',rolling:'待下发',completed:'已完成',failed:'待下发',paused:'待下发',rolledback:'已完成'}[s]||s);
    return ({ review: '待审核', approved: '待发布', rolling: '下发中', completed: '下发成功', failed: '下发失败', paused: '已暂停', rolledback: '已回滚' }[s] || s);
  }
  function viewPublish() {
    const tab = state.publishTab || 'releases';
    const pkg=activePackage();
    const base = store.releases.filter(r=>pkg?r.packageId===pkg.id:(r.branch||'release/2.8')===state.branch && r.end===state.end && (r.model===contextModel()||(state.end==='mobile'&&D.models.includes(r.model))));
    const active = base.filter(r => ['review','approved','rolling','paused'].includes(r.status));
    const records = base.filter(r => ['completed','failed','rolledback'].includes(r.status));
    const list = (tab === 'records' ? records : active).slice().reverse();
    const tabs = `<div class="seg view-tabs"><button data-act="publish-tab" data-tab="releases" class="${tab==='releases'?'on':''}">${pkg?'待下发':'发布单'}</button><button data-act="publish-tab" data-tab="records" class="${tab==='records'?'on':''}">${pkg?'历史版本':'发布记录'}</button><button data-act="publish-tab" data-tab="audit" class="${tab==='audit'?'on':''}">${pkg?'操作记录':'审计'}</button></div>`;
    if (tab === 'audit') return `<div class="toolbar"><div class="row spread"><div class="row"><h1>${pkg?'本包版本记录':'发布中心'}</h1>${tabs}</div></div></div>` + auditView();
    const rel = list.find(r => r.id === state.releaseId) || list[0];
    return `<div class="toolbar"><div class="row spread">
        <div class="row"><h1>${pkg?'本包版本记录':'发布中心'}</h1>${tabs}</div>
        <div class="row"><button class="quiet small" data-act="${pkg?'package-list':'view'}" ${pkg?'':'data-view="overview"'}>${pkg?'返回内容包列表':'返回首页'}</button>${pkg?'':`<button data-act="new-release" ${pendingChanges().length ? '' : 'disabled'}>${svg('plus')} 用当前改动建发布单</button>`}</div></div>
      ${contextBar()}
    </div>
    <div class="release-layout">
      <aside class="release-list">
        <h3>${tab === 'records' ? '发布记录' : '发布单'}</h3>
        ${list.length ? list.map(r => `<button class="release-item ${rel && r.id === rel.id ? 'active' : ''}" data-act="open-release" data-id="${r.id}">
          <b>${esc(r.title || r.id)}</b>
          <span class="tag ${r.status === 'completed' ? '' : r.status === 'rolledback' ? 'red' : 'amber'}">${releaseLabel(r.status,!!pkg)}</span>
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
        <td class="small muted">${esc(humanDeviceReason(st.reason))}</td>
        <td class="small">${st.state === 'pending' ? `<button class="quiet small" data-act="dev-online" data-sn="${esc(sn)}">上线并拉取</button>` : ''}${st.state === 'failed' ? `<button class="quiet small" data-act="dev-retry" data-sn="${esc(sn)}">重试</button>` : ''}${st.state === 'ready' ? `<button class="quiet small" data-act="dev-apply" data-sn="${esc(sn)}">立即切换</button>` : ''}${st.state === 'applied' ? `<button class="quiet small" data-act="dev-rollback" data-sn="${esc(sn)}">回滚</button>` : ''}</td>
      </tr>`;
    }).join('');

    return `
      <div class="release-head">
        <div><h2>${esc(r.id)}</h2><p class="muted small">${esc(r.type)} · ${esc(r.end)} / ${esc(r.model)} · ${esc(r.at || '')} · ${esc(r.by || 'lin')}</p></div>
        <div class="row">
          ${r.status === 'review' ? `<button data-act="approve" ${can('review') ? '' : 'disabled title="需要审核角色"'}>审核通过</button><button class="primary" disabled title="需审核通过">发布</button>` : ''}
          ${r.status === 'approved' ? (r.packageId?`<button class="primary" data-act="deploy-package" data-package="${esc(r.packageId)}" ${can('publish')?'':'disabled title="需要发布角色"'}>下发</button>`:`<button class="primary" data-act="publish" ${can('publish') && !baselineStale ? '' : 'disabled title="' + (baselineStale ? '基线已更新，请先确认' : '需要发布角色') + '"'}>开始下发</button>`) : ''}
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
       ${r.packageId?`<section class="package-release-audit"><h3>内容包操作记录</h3><div class="package-audit-row"><b>${r.savedAt?'保存版本':'历史提交'}</b><span>${esc(r.by||'当前用户')} · ${esc(r.savedAt||r.at||'')}</span><i>${esc(r.title||r.note||'内容包版本')}</i></div>${(r.reviewHistory||[]).map(h=>`<div class="package-audit-row"><b>${esc(h.result||'审核操作')}</b><span>${esc(h.actor||'操作人')} · ${esc(h.at||'')}</span><i>${esc(h.opinion||'—')}</i></div>`).join('')||'<p class="hint">保存和下发记录会显示在“操作记录”中。</p>'}</section>`:''}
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

  function packageSourceBranch(end) {
    if(end==='mobile')return D.branches.find(b=>b.line==='mobile'&&b.ends.includes(end))||null;
    return D.branches.find(b=>b.id===state.branch&&b.ends.includes(end))||D.branches.find(b=>b.line==='robot'&&b.ends.includes(end))||null;
  }
  function packageSoftwareOptions(end) {
    if(end==='mobile')return [{id:'4.6.2',name:'4.6.2',kind:'official',modelHint:'掌上高仙 App'}];
    return (D.softwareBranches||[]).filter(v=>v.ends.includes(end));
  }
  function packageSoftwareOptionsHTML(end,selected='') {
    const options=packageSoftwareOptions(end),official=options.filter(v=>v.kind==='official'),development=options.filter(v=>v.kind!=='official');
    const option=v=>`<option value="${esc(v.id)}" ${v.id===selected?'selected':''}>${esc(v.name)}${v.modelHint&&v.modelHint!=='通用 / 待确认'?' · '+esc(v.modelHint):''}${v.kind==='development'?' · 开发分支':''}</option>`;
    return `${official.length?`<optgroup label="正式 / 主干">${official.map(option).join('')}</optgroup>`:''}${development.length?`<optgroup label="开发 / 临时分支（下发前提示）">${development.map(option).join('')}</optgroup>`:''}`;
  }
  function openCreatePackage() {
    const defaultLocales=(D.bundles['gmind|S']?.locales||['zh-Hans','en']).filter(id=>D.locales.some(l=>l.id===id));
    const sourceBranch=packageSourceBranch('gmind'),defaultSoftwareVersion=packageSoftwareOptions('gmind').find(v=>v.id==='master')?.id||packageSoftwareOptions('gmind')[0]?.id||'';
    const dup=store.packages.find(p=>p.end==='gmind'&&p.model==='S'&&(p.clientVersions||[]).includes(defaultSoftwareVersion)&&packageStatus(p)!=='completed');
    openModal(`<h2>新建内容包</h2><p class="package-modal-intro">内容包会从所选范围当前生效内容复制，创建独立草稿；后续编辑不会改动软件主线。</p>
      ${dup?`<div class="package-deploy-warning">同范围已有进行中的内容包「${esc(dup.name)}」（${PACKAGE_STATUS[packageStatus(dup)]}）。同时修改同一范围可能相互覆盖，建议先继续该包。</div>`:''}
      <div class="package-form-grid"><label class="package-form-wide">内容包名称 <span class="required-mark">必填</span><input data-package-name maxlength="50" placeholder="例如：S 机型 · 年末活动内容"></label>
      <label class="package-form-wide">用途 <span class="required-mark">必填</span><input data-package-purpose maxlength="100" placeholder="说明本次内容包的使用目的"></label>
      <label>应用端<select data-package-end>${D.ends.map(e=>`<option value="${e.id}" ${e.id==='gmind'?'selected':''}>${esc(e.name)}</option>`).join('')}</select></label>

      <label class="package-form-wide">机端版本号<select data-package-client-version>${packageSoftwareOptionsHTML('gmind',defaultSoftwareVersion)}</select><small>使用实际机端分支名；临时/功能分支下发前会再次提示。内容包自身版本另行递增。</small></label><input type="hidden" data-package-branch value="${esc(sourceBranch?.id||'release/2.8')}">
      <fieldset class="package-form-wide package-language-field"><legend>包含语种</legend><div>${D.locales.map(l=>`<label><input type="checkbox" data-package-locale value="${l.id}" ${defaultLocales.includes(l.id)?'checked':''}><span>${esc(l.name)}</span></label>`).join('')}</div></fieldset></div>
      <div class="package-source-note">${svg('layers')}<span><b>内容来源：所选范围当前生效内容</b><small>将复制 UI、素材引用、音频和已配套语种，作为内容包 v1；不复制未提交的主线草稿。当前内容基线：${esc(sourceBranch?.name||'默认基线')}。</small></span></div>
      <p class="package-form-error" data-package-error role="alert"></p><div class="modal-actions"><button data-act="close">取消</button><button class="primary" data-act="create-package-confirm">创建并进入工作区</button></div>`, 'create-package-dialog');
    modal.querySelector('[data-package-name]')?.focus();
  }

  function createPackageFromForm() {
    const name=modal.querySelector('[data-package-name]')?.value.trim()||'';
    const purpose=modal.querySelector('[data-package-purpose]')?.value.trim()||'';
    const end=modal.querySelector('[data-package-end]')?.value||'gmind';
    const model=end==='mobile'?'all':(state.model||'S');
    const sourceBranchId=modal.querySelector('[data-package-branch]')?.value;
    const sourceBranch=D.branches.find(b=>b.id===sourceBranchId&&b.ends.includes(end));
    const softwareVersionId=modal.querySelector('[data-package-client-version]')?.value||'';
    const softwareVersion=end==='mobile'?{id:softwareVersionId,kind:'official'}:D.softwareBranches?.find(v=>v.id===softwareVersionId&&v.ends.includes(end));
    const languages=[...modal.querySelectorAll('[data-package-locale]:checked')].map(input=>input.value);
    const error=modal.querySelector('[data-package-error]');
    if(!name||!purpose){if(error)error.textContent='请填写内容包名称和用途。';return;}
    if(!sourceBranch||!softwareVersion){if(error)error.textContent='请选择适用于当前应用端的软件分支/版本。';return;}
    if(!languages.length){if(error)error.textContent='至少选择一种语种。';return;}
    const pkg={id:'PKG-'+new Date().toISOString().slice(0,10).replace(/-/g,'')+'-'+String(Date.now()).slice(-5),name,purpose,end,model,branch:sourceBranch.id,sourceBranch:sourceBranch.id,clientVersions:[softwareVersion.id],softwareBranchKind:softwareVersion.kind||'official',softwareBranchModelHint:softwareVersion.modelHint||'',languages,status:'draft',version:1,baseClientVersion:softwareVersion.id,scopeKey:null,initialized:false,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),createdBy:'当前用户'};
    pkg.scopeKey=packageScopeKey(pkg);
    store.packages.unshift(pkg);
    store.packageAudit.unshift({packageId:pkg.id,at:pkg.createdAt,actor:pkg.createdBy,action:'创建内容包',detail:`适配分支 ${softwareVersion.id}；从 ${sourceBranch.name} 当前生效内容复制`,result:'成功'});
    state.packageId=pkg.id;state.end=end;state.model=model==='all'?'S':model;state.branch=sourceBranch.id;
    ensurePackageScope(pkg);
    state.locale=languages.includes(state.locale)?state.locale:languages[0];
    state.view='editor';state.page=(NATIVE?.PAGE_IDS[end]?.[0]||pageDefs(end,state.model).find(p=>p.templateId)?.id||pageDefs(end,state.model)[0]?.id||state.page);state.slot=null;state.dockSelectedAsset=null;
    closeModal();restorePage();location.hash='editor';syncUrl();render();toast('内容包已创建，已从当前生效内容复制');
  }

  function enterPackage(id) {
    const pkg=store.packages.find(p=>p.id===id);if(!pkg)return toast('内容包不存在或已删除');
    state.packageId=pkg.id;state.end=pkg.end;state.model=pkg.end==='mobile'?'S':pkg.model;state.branch=pkg.branch;
    ensurePackageScope(pkg);
    state.locale=(pkg.languages||[]).includes(state.locale)?state.locale:(pkg.languages||[])[0]||'zh-Hans';
    state.view='editor';state.slot=null;state.dockSelectedAsset=null;state.page=NATIVE?.PAGE_IDS[state.end]?.[0]||pageDefs(state.end,state.model).find(p=>p.templateId)?.id||state.page;
    normalizeVersionContext();restorePage();location.hash='editor';syncUrl();render();
  }

  function packageRelease(pkg,status) {
    return store.releases.filter(r=>r.packageId===pkg?.id&&(!status||r.status===status)).slice(-1)[0]||null;
  }
  function packageDisplayVersion(pkg) {
    const status=packageStatus(pkg),release=packageRelease(pkg);
    return status==='pending'&&release&&release.status!=='completed'?release.to:(pkg.version||1);
  }
  function openPackageLifecycle(id,tab='releases') {
    const pkg=store.packages.find(p=>p.id===id);if(!pkg)return toast('内容包不存在或已删除');
    state.packageId=pkg.id;state.end=pkg.end;state.model=pkg.end==='mobile'?'S':pkg.model;state.branch=pkg.branch;ensurePackageScope(pkg);
    state.locale=(pkg.languages||[]).includes(state.locale)?state.locale:(pkg.languages||[])[0]||'zh-Hans';
    state.view='publish';state.publishTab=tab;state.releaseId=packageRelease(pkg)?.id||null;location.hash='publish';syncUrl();render();
  }
  function parseSnList(text) {
    return [...new Set(String(text||'').split(/[\s,，;；]+/).map(x=>x.trim().toUpperCase()).filter(Boolean))];
  }
  function packageDeployTargets(pkg,scope) {
    if(!pkg)return [];
    const devices=store.devices.filter(d=>d.model===pkg.model);
    return scope==='all'?devices.map(d=>d.sn):devices.filter(d=>d.group==='测试组').map(d=>d.sn);
  }
  function openPackageDeploy(id) {
    const pkg=store.packages.find(p=>p.id===id),release=packageRelease(pkg,'approved')||packageRelease(pkg,'review')||packageRelease(pkg,'failed')||packageRelease(pkg,'paused');
    if(!pkg||packageStatus(pkg)!=='pending'||!release)return toast('请先保存内容包，再进行下发');
    if(!can('publish'))return toast('当前角色没有下发权限');
    const testTargets=pkg.end==='mobile'?[]:packageDeployTargets(pkg,'test'),allTargets=pkg.end==='mobile'?[]:packageDeployTargets(pkg,'all');
    const defaultScope=testTargets.length?'test':'all',appBlocked=pkg.end==='mobile',isDevelopment=pkg.softwareBranchKind==='development'||(pkg.clientVersions||[]).some(id=>D.softwareBranches?.find(v=>v.id===id)?.kind==='development');
    state.pendingPackageDeploy={packageId:pkg.id,releaseId:release.id};
    openModal(`<h2>下发内容包</h2><p class="package-deploy-intro">确认将 <b>${esc(pkg.name)}</b> 的内容包 v${release.to} 下发到适配范围。</p>
      <div class="package-deploy-summary"><span>机端版本号</span><b>${(pkg.clientVersions||[]).map(esc).join('、')||'待配置'}${pkg.softwareBranchKind==='development'?' · 开发分支':''}</b><span>应用端 / 机型</span><b>${esc(packageEndName(pkg.end))} · ${esc(packageModelName(pkg))}</b><span>内容包版本</span><b>v${release.to}</b></div>
      ${isDevelopment?`<div class="package-deploy-warning">所选为开发 / 临时分支：${(pkg.clientVersions||[]).map(esc).join('、')}。该分支仍可下发，请确认目标为验证设备。</div>`:''}
      ${appBlocked?`<div class="package-deploy-blocked">掌上高仙 App 分发接口尚未接入，暂不能模拟下发；内容包状态与版本记录仍会保留。</div>`:`<label class="package-deploy-scope-label">下发目标<select data-deploy-scope><option value="${defaultScope}">${defaultScope==='test'?'测试组':'全部适配机型设备'}（${(defaultScope==='test'?testTargets:allTargets).length} 台）</option>${defaultScope==='test'&&allTargets.length?`<option value="all">全部适配机型设备（${allTargets.length} 台）</option>`:''}${defaultScope==='all'&&testTargets.length?`<option value="test">仅测试组（${testTargets.length} 台）</option>`:''}<option value="sn">指定设备（填写 SN）</option></select></label>
      <div class="package-deploy-sn" data-deploy-sn-wrap hidden><textarea data-deploy-sn rows="3" placeholder="每行一个 SN，可粘贴代理商名单；也支持逗号分隔">${esc((store.lastDeploySn||[]).join('\n'))}</textarea><small>只下发给名单内的设备；未登记的 SN 会标黄但仍会下发。</small></div>
      <p class="package-deploy-count">本次将选择 <b data-deploy-target-count>${(defaultScope==='test'?testTargets:allTargets).length}</b> 台设备。确认后进入本地下发模拟，不会连接真实设备。</p>`}
      <p class="package-form-error" data-deploy-error role="alert"></p><div class="modal-actions"><button data-act="close">取消</button><button class="primary" data-act="confirm-package-deploy" ${appBlocked||!(defaultScope==='test'?testTargets:allTargets).length?'disabled':''}>确认并模拟下发</button></div>`, 'package-deploy-dialog');
  }

  const DEMO_LEXICON_ENTRIES=[
    {id:'robot.start',zh:'开始任务',version:12,sourceEnds:['gmind','mobile'],scope:'Gmind / App',texts:{'en':'Start task','ja':'タスクを開始','ko':'작업 시작','de':'Aufgabe starten','fr':'Démarrer la tâche','es':'Iniciar tarea','ar':'ابدأ المهمة'},references:['Gmind · 主页 / 任务入口','掌上高仙 · 新手引导','机器人音频 · task start']},
    {id:'robot.pause',zh:'暂停任务',version:8,sourceEnds:['gmind','deploy','mobile'],scope:'机器人通用 / App',texts:{'en':'Pause task','ja':'タスクを一時停止','ko':'작업 일시 중지','de':'Aufgabe pausieren','fr':'Mettre la tâche en pause','es':'Pausar tarea','ar':'إيقاف المهمة مؤقتًا'},references:['Gmind · 任务控制','高仙部署工具 · 手动操作','机器人音频 · task pause']},
    {id:'clean.mode',zh:'清洁模式',version:6,sourceEnds:['gmind','mobile'],scope:'Gmind / App',texts:{'en':'Cleaning mode','ja':'清掃モード','ko':'청소 모드','de':'Reinigungsmodus','fr':'Mode de nettoyage','es':'Modo de limpieza'},references:['Gmind · 清洁模式','掌上高仙 · 清洁报告']},
    {id:'robot.return',zh:'返回充电',version:4,sourceEnds:['gmind','deploy'],scope:'机器人通用',texts:{'en':'Return to charge','ja':'充電に戻る','de':'Zum Laden zurückkehren'},references:['Gmind · 回充状态','部署工具 · 维护提示']},
    {id:'cleaning.old_start',zh:'启动清洁（旧译）',version:2,sourceEnds:['gmind'],scope:'旧版 Gmind',texts:{'en':'Start cleaning'},references:[]}
  ];
  const DEMO_GLOBAL_KNOWLEDGE=[
    {id:'DOC-GM-001',title:'Gmind 操作与维护指南',sub:'PDF · 产品支持',version:5,sourceEnds:['gmind'],scope:'简体中文 / English',locales:['zh-Hans','en'],usageCount:7,references:['Gmind · 帮助中心','Gmind · 维护保养']},
    {id:'DOC-DEP-014',title:'部署工具快速入门',sub:'知识文档 · 部署团队',version:3,sourceEnds:['deploy'],scope:'简体中文 / English',locales:['zh-Hans','en'],usageCount:4,references:['高仙部署工具 · 新手指引']},
    {id:'DOC-APP-021',title:'掌上高仙用户帮助',sub:'知识文档 · App 团队',version:2,sourceEnds:['mobile'],scope:'简体中文 / English',locales:['zh-Hans','en'],usageCount:3,references:['掌上高仙 · 我的 / 帮助']},
    {id:'DOC-OLD-003',title:'旧版设备操作手册',sub:'历史文档 · 已被新版替代',version:1,sourceEnds:['shared'],scope:'简体中文',locales:['zh-Hans'],usageCount:0,references:[]}
  ];
  function currentGlobalAudioItem(soundId) {
    const base=D.audio.find(a=>a.id===soundId);if(!base)return null;
    const override=store.globalAudioOverrides?.[soundId]||{};
    return {...clone(base),...clone(override),text:{...base.text,...(override.text||{})},audio:{...base.audio,...(override.audio||{})}};
  }
  function buildPackageAudioSnapshot(pkg) {
    const ids=D.branchAudio?.[pkg.branch]||[];
    return Object.fromEntries(D.audio.filter(a=>ids.includes(a.id)&&(pkg.end==='mobile'||a.models.includes(pkg.model))).map(a=>{const item=currentGlobalAudioItem(a.id);return [a.id,{text:clone(item.text||{}),audio:clone(item.audio||{}),textVersion:item.textVersion||1,audioVersion:item.audioVersion||1}];}));
  }
  function ensurePackageAudioSnapshot(pkg) {
    const key=pkg.scopeKey||packageScopeKey(pkg);store.packageAudioSnapshots=store.packageAudioSnapshots||{};store.packageAudioBase=store.packageAudioBase||{};store.packageAudioDirty=store.packageAudioDirty||{};
    if(!store.packageAudioSnapshots[key]){store.packageAudioSnapshots[key]=buildPackageAudioSnapshot(pkg);store.packageAudioBase[key]=clone(store.packageAudioSnapshots[key]);store.packageAudioDirty[key]=false;save();}
    if(!store.packageAudioBase[key])store.packageAudioBase[key]=clone(store.packageAudioSnapshots[key]);
    return store.packageAudioSnapshots[key];
  }
  function packageAudioSyncChanges(pkg) {
    const key=pkg.scopeKey||packageScopeKey(pkg),snapshot=ensurePackageAudioSnapshot(pkg),latest=buildPackageAudioSnapshot(pkg);let count=0;
    const locales=pkg.languages||D.locales.map(l=>l.id);
    Object.keys(latest).forEach(id=>{const before=snapshot[id]||{};locales.forEach(locale=>{if((before.text?.[locale]||'')!==(latest[id].text?.[locale]||'')||!!before.audio?.[locale]!==!!latest[id].audio?.[locale])count++;});});
    return {key,snapshot,latest,count};
  }
  function syncPackageAudio(pkg) {
    const {key,latest,count}=packageAudioSyncChanges(pkg);if(!count)return toast('本包音频已与全局版本同步');
    if(!store.packageAudioDirty[key])store.packageAudioBase[key]=clone(store.packageAudioSnapshots[key]||{});
    store.packageAudioSnapshots[key]=clone(latest);store.packageAudioDirty[key]=true;
    store.packageAudit.unshift({packageId:pkg.id,actor:'当前用户',at:new Date().toISOString(),action:'同步全局音频',detail:`更新 ${count} 项多语言音频文案/资源状态`,result:'未保存'});
    save();render();toast('已同步全局音频到内容包草稿；保存后可下发');
  }
  function ensurePackageLexiconSnapshot(pkg) {
    store.packageLexiconSnapshots=store.packageLexiconSnapshots||{};store.packageLexiconBase=store.packageLexiconBase||{};store.packageLexiconDirty=store.packageLexiconDirty||{};
    const key=pkg.scopeKey||packageScopeKey(pkg),existing=store.packageLexiconSnapshots[key];
    if(!existing||existing.schema!==2){const next=buildPackageLexiconSnapshot(pkg);if(existing?.translations)Object.entries(existing.translations).forEach(([id,values])=>{next.translations[id]={...(next.translations[id]||{}),...(values||{})};});store.packageLexiconSnapshots[key]=next;store.packageLexiconBase[key]=clone(next);store.packageLexiconDirty[key]=false;save();}
    if(!store.packageLexiconBase[key])store.packageLexiconBase[key]=clone(store.packageLexiconSnapshots[key]);
    return store.packageLexiconSnapshots[key];
  }
  function buildPackageLexiconSnapshot(pkg) {
    const locales=pkg.languages||['zh-Hans','en'],translations={},versions=[];
    DEMO_LEXICON_ENTRIES.forEach(entry=>{const override=store.globalLexiconOverrides?.[entry.id]||{};translations[entry.id]={};locales.forEach(locale=>{if(locale==='zh-Hans')translations[entry.id][locale]=entry.zh;else translations[entry.id][locale]=override[locale]!==undefined?override[locale]:(entry.texts[locale]||'');});versions.push(Number(store.globalCatalogMeta?.[globalMetaKey('lexicon',entry.id)]?.version||entry.version||1));});
    return {schema:2,globalVersion:versions.length?Math.max(...versions):1,translations,versions:Object.fromEntries(DEMO_LEXICON_ENTRIES.map(entry=>[entry.id,Number(store.globalCatalogMeta?.[globalMetaKey('lexicon',entry.id)]?.version||entry.version||1)])),at:new Date().toISOString()};
  }
  function packageLexiconSyncChanges(pkg) {
    const key=pkg.scopeKey||packageScopeKey(pkg),snapshot=ensurePackageLexiconSnapshot(pkg),latest=buildPackageLexiconSnapshot(pkg);let count=0;
    DEMO_LEXICON_ENTRIES.forEach(entry=>{if(snapshot.versions?.[entry.id]!==latest.versions?.[entry.id])count++;(pkg.languages||['zh-Hans','en']).forEach(locale=>{if((snapshot.translations?.[entry.id]?.[locale]||'')!==(latest.translations?.[entry.id]?.[locale]||''))count++;});});
    return {key,snapshot,latest,count};
  }
  function syncPackageLexicon(pkg) {
    const {key,snapshot,latest,count}=packageLexiconSyncChanges(pkg);if(!count)return toast('本包词库已与全局译文同步');
    if(!store.packageLexiconDirty[key])store.packageLexiconBase[key]=clone(snapshot);
    store.packageLexiconSnapshots[key]=clone(latest);store.packageLexiconDirty[key]=true;
    store.packageAudit.unshift({packageId:pkg.id,actor:'当前用户',at:new Date().toISOString(),action:'同步全局词库',detail:`同步 ${count} 项多语言词条`,result:'未保存'});
    save();render();toast('已同步全局词库到内容包草稿；保存后可下发');
  }
  function packageLexiconText(pkg,entry,locale) {
    if(locale==='zh-Hans')return entry.zh;
    const snapshot=ensurePackageLexiconSnapshot(pkg),override=snapshot.translations?.[entry.id]?.[locale];
    return override!==undefined?override:'';
  }
  function packageLexiconView() {
    const pkg=activePackage(),entries=DEMO_LEXICON_ENTRIES.filter(row=>store.globalCatalogMeta?.[globalMetaKey('lexicon',row.id)]?.status!=='deprecated'),locales=pkg?.languages||['zh-Hans','en'];
    const snapshot=ensurePackageLexiconSnapshot(pkg),sync=packageLexiconSyncChanges(pkg),total=entries.length*locales.length,filled=entries.reduce((sum,row)=>sum+locales.filter(l=>!!packageLexiconText(pkg,row,l).trim()).length,0);
    return `<div class="package-subpage"><header><div><span class="entry-eyebrow">PACKAGE DICTIONARY</span><h1>词库</h1><p>随当前内容包启用语种打包；可查看各语言文案和缺译，使用全局词库快照 v${snapshot.globalVersion}。</p></div><span class="tag gray">内容包 v${packageDisplayVersion(pkg)}</span></header><section class="package-subpage-panel"><div class="package-subpage-heading"><div><h2>本包词条与语言覆盖</h2><span>${entries.length} 个词条 · ${locales.length} 种语种 · 覆盖 ${total?Math.round(filled/total*100):0}%</span></div><button class="package-sync-button" data-act="sync-package-lexicon" ${sync.count?'':'disabled'}>${store.packageLexiconDirty[pkg.scopeKey]?'已同步 · 待保存':sync.count?`同步全局更新 · ${sync.count}`:'已是最新'}</button></div><div class="table-wrap"><table><thead><tr><th>词条 ID</th><th>简体中文</th>${locales.filter(l=>l!=='zh-Hans').map(l=>`<th>${esc(localeName(l))}</th>`).join('')}<th>词条版本</th><th></th></tr></thead><tbody>${entries.map(row=>`<tr><td class="mono">${esc(row.id)}</td><td><b>${esc(packageLexiconText(pkg,row,'zh-Hans'))}</b></td>${locales.filter(l=>l!=='zh-Hans').map(l=>`<td>${packageLexiconText(pkg,row,l)?esc(packageLexiconText(pkg,row,l)):'<span class="locale-missing">缺译</span>'}</td>`).join('')}<td><span class="global-version-tag">v${snapshot.versions?.[row.id]||row.version}</span></td><td><button class="quiet small" data-act="edit-package-lexicon" data-id="${esc(row.id)}">编辑</button></td></tr>`).join('')}</tbody></table></div></section><div class="package-info-callout">${svg('globe')}<span>内容包固定自己的词库译文快照。修改全局词库不会静默改写已创建的内容包；点击“同步全局更新”后保存，才会纳入新的包版本。</span></div></div>`;
  }

  function packageKnowledgeView() {
    const pkg=activePackage(),docs=DEMO_GLOBAL_KNOWLEDGE.filter(doc=>(doc.sourceEnds.includes(pkg?.end)||doc.sourceEnds.includes('shared'))&&doc.locales.some(locale=>pkg?.languages?.includes(locale))&&store.globalCatalogMeta?.[globalMetaKey('knowledge',doc.id)]?.status!=='deprecated');
    return `<div class="package-subpage"><header><div><span class="entry-eyebrow">PACKAGE KNOWLEDGE</span><h1>知识文档</h1><p>按内容包启用语种选取全局文档快照，并随包版本一起保存。</p></div><button class="quiet" disabled title="原型暂不支持新增知识文档">添加文档（未接入）</button></header><section class="knowledge-card-grid">${docs.map(doc=>`<article><span class="knowledge-icon">${svg('layers')}</span><div><small>${esc(doc.id)} · v${doc.version}</small><h2>${esc(doc.title)}</h2><p>${esc(doc.sub)} · ${esc(doc.scope)}</p></div><footer><span>${esc(packageEndName(doc.sourceEnds[0]))}</span><b>随内容包 v${packageDisplayVersion(pkg)}</b></footer></article>`).join('')||'<div class="empty">当前端和语种下没有可用知识文档。</div>'}</section><div class="package-info-callout">${svg('eye')}<span>以上为全局知识文档示例；正式接入后可查看文档版本、语种覆盖、引用位置和授权状态。</span></div></div>`;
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


  /* ---------------- 视图：内容包列表 ---------------- */
  function viewOverview() {
    const query=(state.packageQuery||'').trim().toLowerCase(),endFilter=state.packageEndFilter||'all',statusFilter=state.packageStatusFilter||'all';
    const packages=(store.packages||[]).filter(pkg=>{
      const status=packageStatus(pkg);
      return (endFilter==='all'||pkg.end===endFilter)&&(statusFilter==='all'||status===statusFilter)&&(!query||[pkg.name,pkg.purpose,pkg.id,packageEndName(pkg.end),packageModelName(pkg),(pkg.clientVersions||[]).join(' '),(pkg.languages||[]).join(' ')].some(v=>String(v||'').toLowerCase().includes(query)));
    }).sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')));
    const pageSize=8,totalPages=Math.max(1,Math.ceil(packages.length/pageSize));
    state.packagePage=Math.max(1,Math.min(state.packagePage||1,totalPages));
    const pageItems=packages.slice((state.packagePage-1)*pageSize,state.packagePage*pageSize);
    const counts={all:(store.packages||[]).length,draft:store.packages.filter(p=>packageStatus(p)==='draft').length,pending:store.packages.filter(p=>packageStatus(p)==='pending').length,completed:store.packages.filter(p=>packageStatus(p)==='completed').length};
    return `<div class="content package-list-page">
      <header class="package-list-heading"><div><div class="entry-eyebrow">CONTENT PACKAGES</div><h1>内容包</h1><p>按内容目的组织 UI、素材、音频、词库与知识文档；每个内容包独立编辑、保存和下发。</p></div><button class="primary create-package-button" data-act="create-package">${svg('plus')} 新建内容包</button></header>
      <section class="package-summary" aria-label="内容包状态汇总"><div><span>全部内容包</span><b>${counts.all}</b></div><div><span>编辑</span><b>${counts.draft}</b></div><div><span>待下发</span><b>${counts.pending}</b></div><div><span>已完成</span><b>${counts.completed}</b></div></section>
      <section class="package-list-panel"><div class="package-list-toolbar"><div><h2>内容包列表</h2><span>${packages.length} 个结果</span></div><div class="package-list-filters"><input class="search" data-act="package-search" aria-label="搜索内容包" placeholder="搜索名称、用途或机型" value="${esc(state.packageQuery||'')}"><select data-package-end aria-label="按应用端筛选"><option value="all" ${endFilter==='all'?'selected':''}>全部应用端</option>${D.ends.map(e=>`<option value="${e.id}" ${endFilter===e.id?'selected':''}>${esc(e.name)}</option>`).join('')}</select><select data-package-status aria-label="按状态筛选"><option value="all" ${statusFilter==='all'?'selected':''}>全部状态</option><option value="draft" ${statusFilter==='draft'?'selected':''}>编辑</option><option value="pending" ${statusFilter==='pending'?'selected':''}>待下发</option><option value="completed" ${statusFilter==='completed'?'selected':''}>已完成</option></select></div></div>
        <div class="package-table-wrap"><table class="package-table"><thead><tr><th>内容包</th><th>覆盖范围</th><th>内容</th><th>状态</th><th>最近更新</th><th></th></tr></thead><tbody>${pageItems.map(pkg=>{
          const status=packageStatus(pkg),softwareBranch=D.softwareBranches?.find(v=>(pkg.clientVersions||[]).includes(v.id)),branchLabel=softwareBranch?.kind==='development'?'开发分支':softwareBranch?.kind==='official'?'正式 / 主干':pkg.end==='mobile'?'App 版本':'客户端版本',modelHint=softwareBranch?.modelHint&&softwareBranch.modelHint!=='通用 / 待确认'?softwareBranch.modelHint:pkg.softwareBranchModelHint,updated=pkg.updatedAt?new Date(pkg.updatedAt).toLocaleDateString('zh-CN'):'—';
          const release=packageRelease(pkg),inFlight=release?.status==='rolling';
          const action=status==='draft'?['继续编辑','enter-package']:status==='pending'&&inFlight?['查看进度','package-approval']:status==='pending'&&pkg.end==='mobile'?['App 分发未接入','package-approval']:status==='pending'?['下发','deploy-package']:['查看内容','enter-package'];
          const contentVersion=status==='pending'&&release?release.to:(pkg.version||1);
          return `<tr><td><div class="package-name-cell"><button class="package-name-link" data-act="enter-package" data-package="${esc(pkg.id)}" aria-label="打开内容包：${esc(pkg.name)}"><b>${esc(pkg.name)}</b></button><small>${esc(pkg.purpose||'未填写用途')} · ${esc(pkg.id)}${store.packageLexiconDirty?.[pkg.scopeKey]?' · <i class="pkg-sync-flag">词库待同步</i>':''}${store.packageAudioDirty?.[pkg.scopeKey]?' · <i class="pkg-sync-flag">音频待同步</i>':''}</small></div></td><td><div class="pkg-scope"><b>${esc(packageEndName(pkg.end))} · ${esc(packageModelName(pkg))}</b><span class="package-client-version">${(pkg.clientVersions||[]).map(esc).join('、')||'待配置'}</span><small>${esc(branchLabel)}${modelHint?' · '+esc(modelHint):''}</small></div></td><td><div class="pkg-content"><span class="package-version">${status==='pending'&&release&&release.status!=='completed'?`v${release.from} → v${release.to}`:`v${contentVersion}`}</span><span class="package-languages">${(pkg.languages||[]).slice(0,3).map(l=>`<i>${esc(localeName(l))}</i>`).join('')}${(pkg.languages||[]).length>3?`<i>+${pkg.languages.length-3}</i>`:''}</span></div></td><td><span class="package-status ${status}">${PACKAGE_STATUS[status]||status}</span></td><td>${esc(updated)}<small>${esc(pkg.updatedBy||pkg.createdBy||'—')}</small></td><td><button class="package-open-button ${status==='draft'||(status==='pending'&&pkg.end!=='mobile'&&!inFlight)?'primary':''}" data-act="${action[1]}" data-package="${esc(pkg.id)}">${action[0]} ${svg('arrow')}</button></td></tr>`;
        }).join('')||`<tr><td colspan="6"><div class="package-empty">${query||endFilter!=='all'||statusFilter!=='all'?'没有符合条件的内容包，调整筛选条件再试试。':'还没有内容包。新建后会从所选范围当前生效内容复制，并进入独立工作区。'}${!packages.length&&!query&&endFilter==='all'&&statusFilter==='all'?'<button class="primary" data-act="create-package">新建第一个内容包</button>':''}</div></td></tr>`}</tbody></table></div>
        <footer class="package-pagination"><span>显示 ${packages.length?((state.packagePage-1)*pageSize+1):0}–${Math.min(state.packagePage*pageSize,packages.length)} 条，共 ${packages.length} 个内容包</span><div><button data-act="package-page" data-page="${state.packagePage-1}" ${state.packagePage<=1?'disabled':''}>上一页</button><span>第 ${state.packagePage} / ${totalPages} 页</span><button data-act="package-page" data-page="${state.packagePage+1}" ${state.packagePage>=totalPages?'disabled':''}>下一页</button></div></footer>
      </section><p class="package-list-footnote">内容包版本与客户端软件版本分开管理。掌上高仙使用独立 App 版本线，不按机器人型号拆分。</p>
    </div>`;
  }
  const globalEndLabel=id=>id==='shared'?'公共资源':packageEndName(id);
  const globalMetaKey=(kind,id)=>`${kind}:${id}`;
  function globalAssetReferences(assetId) {
    const refs=new Map();
    D.templates.forEach(t=>t.slots.forEach(slot=>{if(slot.asset===assetId)refs.set(`${t.end}|${t.id}|${slot.id}`,`${packageEndName(t.end)} · ${t.name} / ${slot.label}`);}));
    ['content','edits'].forEach(field=>Object.entries(store[field]||{}).forEach(([scope,pages])=>Object.entries(pages||{}).forEach(([page,slots])=>Object.entries(slots||{}).forEach(([slot,value])=>{if(value?.asset===assetId){const end=scope.split('|').at(-2)||'shared',tpl=template(page),label=tpl?.slots.find(s=>s.id===slot)?.label||slot;refs.set(`${scope}|${page}|${slot}`,`${packageEndName(end)} · ${tpl?.name||page} / ${label}`);}}))));
    return [...refs.values()];
  }
  function globalAssetSources(asset) {
    const ends=new Set();
    if(asset.end&&D.ends.some(e=>e.id===asset.end))ends.add(asset.end);
    if(asset.sourceEnds)(asset.sourceEnds||[]).forEach(x=>{if(D.ends.some(e=>e.id===x))ends.add(x);});
    if(asset.scope){const parts=asset.scope.split('|');if(D.ends.some(e=>e.id===parts[1]))ends.add(parts[1]);}
    D.templates.forEach(t=>t.slots.forEach(s=>{if(s.asset===asset.id)ends.add(t.end);}));
    if(asset.nativeCaseOnly){if(asset.id.endsWith('_gmind'))ends.add('gmind');if(asset.id.endsWith('_deploy'))ends.add('deploy');}
    return ends.size?[...ends]:['shared'];
  }
  function globalCatalogRows(kind) {
    if(kind==='assets'){
      const byId=new Map();[...(D.assets||[]),...(D.nativeDemoAssets||[]),...(store.custom||[])].forEach(a=>{if(!byId.has(a.id)||a.custom)byId.set(a.id,a);});
      return [...byId.values()].map(a=>{const refs=globalAssetReferences(a.id),meta=store.globalCatalogMeta[globalMetaKey(kind,a.id)]||{};return {id:a.id,title:assetLabel(a)||a.name,sub:`${kindName(a.kind)} · ${a.bytes?Math.ceil(a.bytes/1024)+' KB':a.nativeCaseOnly?'原型示例':'内置资源'} · ${meta.owner||a.owner||'资产管理员'}`,version:meta.version||a.version||1,machineVersions:a.clientVersions||['master'],sourceEnds:globalAssetSources(a),scope:(assetModels(a).join(' / ')||a.model||'通用'),usageCount:refs.length,references:refs,status:meta.status||(refs.length?'in_use':'deprecated')};});
    }
    if(kind==='lexicon'){
      return DEMO_LEXICON_ENTRIES.map(entry=>{const meta=store.globalCatalogMeta[globalMetaKey(kind,entry.id)]||{},translations={...entry.texts,...(store.globalLexiconOverrides?.[entry.id]||{})},languageRows=D.locales.map(locale=>{const text=locale.id==='zh-Hans'?entry.zh:(translations[locale.id]||'');return {id:locale.id,name:locale.name,short:locale.short,hasText:!!text,text};});return {id:entry.id,title:entry.zh,sub:`术语 · ${meta.owner||'本地化团队'}`,version:meta.version||entry.version,sourceEnds:entry.sourceEnds,scope:entry.scope,languageRows,translations,usageCount:entry.references.length,references:entry.references,status:meta.status||(entry.references.length?'in_use':'deprecated')};});
    }
    if(kind==='audio')return D.audio.map(a=>{const item=currentGlobalAudioItem(a.id),refs=(D.branchAudio?Object.entries(D.branchAudio).filter(([,ids])=>ids.includes(a.id)).map(([branch])=>`${D.branches.find(b=>b.id===branch)?.name||branch} · ${a.scene}`):[]),meta=store.globalCatalogMeta[globalMetaKey(kind,a.id)]||{},languageRows=D.locales.map(locale=>({id:locale.id,name:locale.name,short:locale.short,hasText:!!String(item.text?.[locale.id]||'').trim(),hasAudio:!!item.audio?.[locale.id],text:item.text?.[locale.id]||''}));return {id:a.id,title:a.name,sub:`Sound ID ${a.id} · ${a.scene}`,version:`文案 v${item.textVersion||1} / 音频 v${item.audioVersion||1}`,sourceEnds:['gmind'],models:a.models||[],scope:(a.models||[]).join(' / '),languageRows,usageCount:refs.length||a.models.length,references:refs.length?refs:a.models.map(m=>`Gmind · ${m} 机型语音`),status:meta.status||((a.models||[]).length?'in_use':'deprecated')};});
    return DEMO_GLOBAL_KNOWLEDGE.map(row=>({...row,status:store.globalCatalogMeta[globalMetaKey(kind,row.id)]?.status||(row.usageCount?'in_use':'deprecated')}));
  }
  function globalLanguageCell(row,kind,localeFilter='all') {
    const all=row.languageRows||[],visible=localeFilter==='all'?all.slice(0,5):all.filter(x=>x.id===localeFilter),total=all.length;
    if(kind==='lexicon'){
      const covered=all.filter(x=>x.hasText).length;
      const preview=localeFilter==='all'?all.filter(x=>x.hasText).slice(0,2):all.filter(x=>x.id===localeFilter);
      return `<div class="global-language-cell"><b>译文 ${covered}/${total}</b><div class="global-language-chips">${visible.map(l=>`<i class="${l.hasText?'complete':'missing'}" title="${esc(l.name)}：${l.hasText?'已翻译':'缺译'}">${esc(l.short)} ${l.hasText?'✓':'!'}</i>`).join('')}${localeFilter==='all'&&total>5?`<i class="more">+${total-5}</i>`:''}</div><small>${preview.map(l=>`${esc(l.short)}：${esc(l.text||'缺译')}`).join(' · ')}</small><button class="global-lexicon-edit" data-act="edit-global-lexicon" data-id="${esc(row.id)}">查看 / 编辑各语种文案</button></div>`;
    }
    const textCount=all.filter(x=>x.hasText).length,audioCount=all.filter(x=>x.hasAudio).length;
    const preview=localeFilter==='all'?visible:all.filter(x=>x.id===localeFilter);
    return `<div class="global-language-cell"><b>文案 ${textCount}/${total} · 音频 ${audioCount}/${total}</b><div class="global-language-chips">${preview.map(l=>`<i class="${l.hasText&&l.hasAudio?'complete':'missing'}" title="${esc(l.name)}：${l.hasText?'有文案':'缺文案'} / ${l.hasAudio?'有音频':'缺音频'}">${esc(l.short)} ${l.hasText?'文':'—'}${l.hasAudio?'音':'—'}</i>`).join('')}${localeFilter==='all'&&total>5?`<i class="more">+${total-5}</i>`:''}</div><button class="global-lexicon-edit" data-act="edit-global-audio" data-id="${esc(row.id)}">查看 / 编辑各语种文案</button></div>`;
  }
  function viewGlobalHistory() {
    const rows=[...store.releases].sort((a,b)=>String(b.at||'').localeCompare(String(a.at||'')));
    const label=s=>({review:'待下发',approved:'待下发',rolling:'下发中',completed:'已完成',failed:'下发失败',paused:'已暂停',rolledback:'已回滚'}[s]||s);
    const body=rows.map(r=>{
      const pkg=store.packages.find(p=>p.id===r.packageId);
      const targets=(r.targets||[]).length;
      return `<tr>
        <td><div class="global-item-name"><b>${esc(pkg?.name||r.title||r.id)}</b><small>${esc(r.id)}${pkg?' · '+esc(packageEndName(pkg.end))+' / '+esc(packageModelName(pkg)):''}</small></div></td>
        <td><span class="package-version">v${esc(r.from)} → v${esc(r.to)}</span></td>
        <td><span class="package-status ${r.status==='completed'?'completed':r.status==='failed'?'draft':'pending'}">${esc(label(r.status))}</span></td>
        <td>${targets} 台</td>
        <td class="small muted">${esc((r.at||'').slice(0,16))}</td>
        <td><button class="package-open-button" data-act="open-release" data-release="${esc(r.id)}">查看 ${svg('arrow')}</button></td>
      </tr>`;
    }).join('');
    return `<div class="content global-history"><header class="package-list-heading"><div><div class="entry-eyebrow">RELEASE HISTORY</div><h1>版本记录</h1><p>所有内容包的下发记录，按时间倒序；点击查看当时的设备回执。</p></div></header>
      <div class="table-wrap"><table><thead><tr><th>内容包</th><th>内容版本</th><th>状态</th><th>目标设备</th><th>时间</th><th></th></tr></thead><tbody>${body||'<tr><td colspan="6"><div class="package-empty">还没有下发记录。</div></td></tr>'}</tbody></table></div></div>`;
  }
  function viewGlobalCatalog(kind) {
    const config={assets:{title:'素材库',eyebrow:'GLOBAL ASSETS',description:'跨应用端统一管理素材源文件；查看版本、来源端、适用机型与引用情况。'},lexicon:{title:'全局词库',eyebrow:'GLOBAL LEXICON',description:'跨端共享的术语与多语言词条，查看词条版本、来源端和引用位置。'},audio:{title:'音频',eyebrow:'GLOBAL AUDIO',description:'统一查看机器人音频条目、文案/音频版本、适用机型与使用状态。'},knowledge:{title:'知识文档',eyebrow:'GLOBAL KNOWLEDGE',description:'跨端知识文档统一登记，跟踪版本、来源端、语种和引用情况。'}}[kind];
    const q=(state.globalQuery||'').trim().toLowerCase(),end=state.globalEndFilter||'all',status=state.globalStatusFilter||'all',version=state.globalVersionFilter||'all',locale=state.globalLocaleFilter||'all',model=state.globalModelFilter||'all';
    const all=globalCatalogRows(kind),versions=[...new Set(kind==='assets'?all.flatMap(x=>x.machineVersions||[]):all.map(x=>String(x.version)))].sort((a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true}));
    const rows=all.filter(row=>(end==='all'||row.sourceEnds.includes(end))&&(kind!=='audio'||model==='all'||(row.models||[]).includes(model))&&(status==='all'||row.status===status)&&(version==='all'||(kind==='assets'?(row.machineVersions||[]).includes(version):String(row.version)===version))&&(!q||[row.id,row.title,row.sub,row.scope,...row.sourceEnds.map(globalEndLabel),...(row.languageRows||[]).map(l=>l.text)].join(' ').toLowerCase().includes(q)));
    const size=10,pages=Math.max(1,Math.ceil(rows.length/size));state.globalPage=Math.min(state.globalPage||1,pages);const items=rows.slice((state.globalPage-1)*size,state.globalPage*size);
    const kindLabel=kind==='assets'?'素材':kind==='lexicon'?'词条':kind==='audio'?'音频条目':'知识文档';
    const languageFilter=(kind==='lexicon'||kind==='audio')?`<select data-global-locale aria-label="筛选语种"><option value="all" ${locale==='all'?'selected':''}>全部语种</option>${D.locales.map(l=>`<option value="${l.id}" ${locale===l.id?'selected':''}>${esc(l.name)}</option>`).join('')}</select>`:'';
    const modelFilter=kind==='audio'?`<select data-global-model aria-label="按适用机型筛选"><option value="all" ${model==='all'?'selected':''}>全部机型</option>${D.models.map(m=>`<option value="${m}" ${model===m?'selected':''}>${esc(m)}</option>`).join('')}</select>`:'';
    const languageHead=kind==='lexicon'?'多语言译文 / 覆盖':kind==='audio'?'适用机型 / 多语言音频':'适用范围 / 语种';
    return `<div class="content global-catalog-page"><header class="global-catalog-heading"><div><div class="entry-eyebrow">${config.eyebrow}</div><h1>${config.title}</h1><p>${config.description}</p></div><div class="global-catalog-count"><b>${all.length}</b><span>条${kindLabel}</span></div></header>
      <section class="global-catalog-panel"><div class="global-catalog-toolbar"><div><h2>${config.title}清单</h2><span>${rows.length} 条结果</span></div><div class="global-catalog-filters"><input class="search" data-act="global-search" aria-label="搜索${config.title}" placeholder="搜索名称、ID、机型或译文" value="${esc(state.globalQuery||'')}"><select data-global-end aria-label="筛选来源端"><option value="all" ${end==='all'?'selected':''}>全部来源端</option>${D.ends.map(e=>`<option value="${e.id}" ${end===e.id?'selected':''}>${esc(e.name)}</option>`).join('')}<option value="shared" ${end==='shared'?'selected':''}>公共资源</option></select>${modelFilter}${languageFilter}<select data-global-version aria-label="筛选机端版本"><option value="all" ${version==='all'?'selected':''}>全部机端版本</option>${versions.map(v=>`<option value="${esc(v)}" ${version===v?'selected':''}>${esc(v)}</option>`).join('')}</select><select data-global-status aria-label="筛选使用状态"><option value="all" ${status==='all'?'selected':''}>全部状态</option><option value="in_use" ${status==='in_use'?'selected':''}>使用中</option><option value="deprecated" ${status==='deprecated'?'selected':''}>已废弃</option></select></div></div>
      ${kind==='assets'?`<div class="global-asset-grid">${items.map(row=>{
        const a=[...(D.assets||[]),...(D.nativeDemoAssets||[]),...(store.custom||[])].find(x=>x.id===row.id);
        const url=a&&blobUrls[a.id];
        const visual=url?(a.kind==='video'?`<video muted preload="metadata" src="${url}"></video>`:`<img src="${url}" alt="">`):a&&a.src?`<img src="${esc(a.src)}" alt="">`:svg(a?.glyph||a?.kind||'image');
        return `<article class="global-asset-card ${row.status}">
          <div class="global-asset-thumb">${visual}</div>
          <b>${esc(row.title)}</b>
          <small>${esc(row.id)} · ${esc(row.sub)}</small>
          <div class="global-asset-tags">${(row.machineVersions||[]).slice(0,2).map(v=>`<i class="machine-version-tag" title="机端版本 ${esc(v)}">${esc(v)}</i>`).join('')}${(row.machineVersions||[]).length>2?`<i>+${row.machineVersions.length-2}</i>`:''}${row.sourceEnds.map(id=>`<i>${esc(globalEndLabel(id))}</i>`).join('')}</div>
          <div class="global-asset-card-foot"><button class="global-usage-status ${row.status}" data-act="global-status-toggle" data-kind="assets" data-id="${esc(row.id)}">${row.status==='in_use'?'使用中':'已废弃'}</button><button class="global-reference-button" data-act="global-references" data-kind="assets" data-id="${esc(row.id)}" aria-label="引用位置：${esc(row.title)}" ${row.usageCount?'':'disabled'}>${row.usageCount} 处引用</button></div>
        </article>`;
      }).join('')||'<div class="package-empty">没有符合条件的素材。</div>'}</div>`:`
<div class="global-catalog-table-wrap"><table class="global-catalog-table"><thead><tr><th>名称 / 标识</th><th>资源版本</th><th>来源端</th><th>${languageHead}</th><th>引用位置</th><th>状态</th></tr></thead><tbody>${items.map(row=>`<tr><td><div class="global-item-name"><b>${esc(row.title)}</b><small>${esc(row.id)} · ${esc(row.sub)}</small></div></td><td><span class="global-version-tag">${typeof row.version==='number'?'v'+row.version:esc(row.version)}</span></td><td><div class="global-source-tags">${row.sourceEnds.map(id=>`<i>${esc(globalEndLabel(id))}</i>`).join('')}</div></td><td>${kind==='lexicon'?globalLanguageCell(row,kind,locale):kind==='audio'?`<div class="global-audio-language-cell"><span class="global-scope-text">适用机型：${esc(row.scope||'通用')}</span>${globalLanguageCell(row,kind,locale)}</div>`:`<span class="global-scope-text">${esc(row.scope||'通用')}</span>`}</td><td><button class="global-reference-button" data-act="global-references" data-kind="${kind}" data-id="${esc(row.id)}" ${row.usageCount?'':'disabled'}>${row.usageCount} 处引用 ${svg('arrow')}</button></td><td><button class="global-usage-status ${row.status}" data-act="global-status-toggle" data-kind="${kind}" data-id="${esc(row.id)}" aria-label="${row.status==='in_use'?'标记为已废弃':'恢复为使用中'}">${row.status==='in_use'?'使用中':'已废弃'}</button></td></tr>`).join('')||`<tr><td colspan="6"><div class="package-empty">没有符合条件的${kindLabel}。</div></td></tr>`}</tbody></table></div>`}
      <footer class="package-pagination"><span>显示 ${rows.length?((state.globalPage-1)*size+1):0}–${Math.min(state.globalPage*size,rows.length)} 条，共 ${rows.length} 条${kindLabel}</span><div><button data-act="global-page" data-page="${state.globalPage-1}" ${state.globalPage<=1?'disabled':''}>上一页</button><span>第 ${state.globalPage} / ${pages} 页</span><button data-act="global-page" data-page="${state.globalPage+1}" ${state.globalPage>=pages?'disabled':''}>下一页</button></div></footer></section>
      <p class="global-catalog-footnote">列表跨应用端汇总；包内内容仍按各自版本快照使用。建议后续补充负责人、授权/有效期、规格校验和变更记录。</p></div>`;
  }
  function showGlobalReferences(kind,id) {
    const row=globalCatalogRows(kind).find(item=>item.id===id);if(!row)return;
    openModal(`<h2>引用位置 · ${esc(row.title)}</h2><p class="muted">${esc(row.id)} · v${esc(row.version)}</p><div class="usage-list">${(row.references||[]).map(label=>`<div class="usage-row"><span>${esc(label)}</span></div>`).join('')||'<p class="hint">当前没有检测到引用。</p>'}</div><div class="modal-actions"><button data-act="close">关闭</button></div>`,'global-reference-dialog');
  }
  function lexiconEditorHTML(opts) {
    const {title,subtitle,sourceText,locales,current,saveAct,saveId,hint} = opts;
    return `<h2>${esc(title)}</h2><p class="muted">${esc(subtitle)}</p><div class="global-lexicon-source"><span>源文案 · 简体中文</span><b>${esc(sourceText)}</b></div><div class="global-lexicon-editor-list">${locales.map(locale=>`<label class="global-lexicon-editor-row"><span><b>${esc(locale.name)}</b><small>${esc(locale.id)}</small></span><textarea rows="2" data-global-lexicon-locale="${locale.id}" aria-label="${esc(locale.name)}译文" dir="${locale.id==='ar'?'rtl':'auto'}" placeholder="填写 ${esc(locale.name)} 译文">${esc(current[locale.id]||'')}</textarea><i class="${current[locale.id]?'complete':'missing'}">${current[locale.id]?'已配置':'缺译'}</i></label>`).join('')}</div><p class="hint">${esc(hint)}</p><div class="modal-actions"><button data-act="close">取消</button><button class="primary" data-act="${saveAct}" data-id="${esc(saveId)}">保存译文</button></div>`;
  }
  function openGlobalLexiconEditor(id) {
    const entry=DEMO_LEXICON_ENTRIES.find(e=>e.id===id);if(!entry)return;
    const meta=store.globalCatalogMeta?.[globalMetaKey('lexicon',id)]||{},current=store.globalLexiconOverrides?.[id]||entry.texts||{};
    openModal(lexiconEditorHTML({title:'编辑多语言词条',subtitle:`${entry.id} · 全局词库 v${meta.version||entry.version} · 来源 ${entry.sourceEnds.map(globalEndLabel).join(' / ')}`,sourceText:entry.zh,locales:D.locales.filter(l=>l.id!=='zh-Hans'),current,saveAct:'save-global-lexicon',saveId:id,hint:'保存会新增全局词条版本；已有内容包保持自己的词库快照，不会被静默改写。'}),'global-lexicon-dialog');
  }
  function openPackageLexiconEditor(id) {
    const pkg=activePackage();if(!pkg)return;
    const entry=DEMO_LEXICON_ENTRIES.find(e=>e.id===id);if(!entry)return;
    const snapshot=ensurePackageLexiconSnapshot(pkg),current=snapshot.translations?.[id]||{};
    const locales=D.locales.filter(l=>(pkg.languages||[]).includes(l.id)&&l.id!=='zh-Hans');
    openModal(lexiconEditorHTML({title:'编辑内容包词条',subtitle:`${entry.id} · 内容包 v${packageDisplayVersion(pkg)} · 仅影响本包` ,sourceText:entry.zh,locales,current,saveAct:'save-package-lexicon-edit',saveId:id,hint:'只写入当前内容包的词库快照；保存后进入待下发，不影响全局词库和其他内容包。'}),'global-lexicon-dialog');
  }
  function saveGlobalLexicon(id) {
    const entry=DEMO_LEXICON_ENTRIES.find(x=>x.id===id);if(!entry)return;
    const translations={...(store.globalLexiconOverrides?.[id]||{})};
    modal.querySelectorAll('[data-global-lexicon-locale]').forEach(input=>{translations[input.dataset.globalLexiconLocale]=input.value.trim();});
    store.globalLexiconOverrides=store.globalLexiconOverrides||{};store.globalLexiconOverrides[id]=translations;
    store.globalCatalogMeta=store.globalCatalogMeta||{};const key=globalMetaKey('lexicon',id),meta=store.globalCatalogMeta[key]||{};
    const version=(Number(meta.version)||entry.version||1)+1;store.globalCatalogMeta[key]={...meta,version,updatedAt:new Date().toISOString(),owner:meta.owner||'本地化团队'};
    store.globalCatalogAudit=store.globalCatalogAudit||[];store.globalCatalogAudit.unshift({kind:'lexicon',id,version,action:'更新多语言译文',at:new Date().toISOString(),actor:'当前用户'});
    save();state.pendingGlobalLexicon=null;closeModal();render();toast(`已保存 ${entry.id} · 全局词库 v${version}`);
  }
  function openGlobalAudioEditor(id) {
    const item=currentGlobalAudioItem(id);if(!item)return;
    state.pendingGlobalAudio=id;
    openModal(`<h2>编辑多语言播报文案</h2><p class="muted">${esc(item.name)} · Sound ID ${esc(item.id)} · Gmind 适用机型：${esc((item.models||[]).join(' / '))}</p><div class="global-audio-editor-list">${D.locales.map(locale=>`<label class="global-lexicon-editor-row"><span><b>${esc(locale.name)}</b><small>${esc(locale.id)} · 音频 ${item.audio?.[locale.id]?'已登记':'未接入'}</small></span><textarea rows="2" data-global-audio-locale="${locale.id}" aria-label="${esc(locale.name)} 播报文案" dir="${locale.id==='ar'?'rtl':'auto'}" placeholder="填写 ${esc(locale.name)} 播报文案">${esc(item.text?.[locale.id]||'')}</textarea><i class="${item.text?.[locale.id]?'complete':'missing'}">${item.text?.[locale.id]?'已配置':'缺文案'}</i></label>`).join('')}</div><p class="hint">保存会生成新的全局文案版本。已有内容包保留语音文案快照；包内需要时再同步全局更新。音频文件需在内容包的音频模块中按机型上传。</p><div class="modal-actions"><button data-act="close">取消</button><button class="primary" data-act="save-global-audio" data-id="${esc(id)}">保存多语言文案</button></div>`,'global-audio-dialog');
  }
  function saveGlobalAudio(id) {
    const item=currentGlobalAudioItem(id);if(!item)return;
    const text={...(store.globalAudioOverrides?.[id]?.text||item.text||{})};
    modal.querySelectorAll('[data-global-audio-locale]').forEach(input=>{text[input.dataset.globalAudioLocale]=input.value.trim();});
    store.globalAudioOverrides=store.globalAudioOverrides||{};store.globalAudioOverrides[id]={...(store.globalAudioOverrides[id]||{}),text,textVersion:(item.textVersion||0)+1};
    store.globalCatalogMeta=store.globalCatalogMeta||{};const key=globalMetaKey('audio',id),meta=store.globalCatalogMeta[key]||{};store.globalCatalogMeta[key]={...meta,updatedAt:new Date().toISOString(),owner:meta.owner||'音频运营'};
    store.globalCatalogAudit=store.globalCatalogAudit||[];store.globalCatalogAudit.unshift({kind:'audio',id,version:store.globalAudioOverrides[id].textVersion,action:'更新多语言播报文案',at:new Date().toISOString(),actor:'当前用户'});
    save();state.pendingGlobalAudio=null;closeModal();render();toast(`已保存 ${id} 多语言文案 · 文案 v${store.globalAudioOverrides[id].textVersion}`);
  }
  function setGlobalCatalogStatus(kind,id,status) {
    store.globalCatalogMeta=store.globalCatalogMeta||{};const key=globalMetaKey(kind,id),prior=store.globalCatalogMeta[key]||{};
    store.globalCatalogMeta[key]={...prior,status,updatedAt:new Date().toISOString()};save();state.pendingGlobalStatus=null;closeModal();render();toast(status==='deprecated'?'已标记为已废弃':'已恢复为使用中');
  }
  function toggleGlobalCatalogStatus(kind,id) {
    const row=globalCatalogRows(kind).find(item=>item.id===id);if(!row)return;
    const next=row.status==='in_use'?'deprecated':'in_use';
    if(next==='deprecated'&&row.usageCount){state.pendingGlobalStatus={kind,id,status:next};openModal(`<h2>标记为已废弃？</h2><p>“${esc(row.title)}”仍有 <b>${row.usageCount}</b> 处引用。</p><p class="hint">标记后不会自动替换已有内容。建议先查看引用位置，后续新内容包不应再选择此项。</p><div class="modal-actions"><button data-act="close">取消</button><button class="primary" data-act="confirm-global-status">确认废弃</button></div>`,'global-status-dialog');return;}
    setGlobalCatalogStatus(kind,id,next);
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
    const override=activeAssetOverride(a.id),preview=assetBlob(a.id),deprecated=store.globalCatalogMeta?.[globalMetaKey('assets',a.id)]?.status==='deprecated',canReplace=a.kind!=='audio'&&!deprecated;
    const visual=preview?(a.kind==='video'?`<video controls src="${preview}"></video>`:a.kind==='audio'?`<audio controls src="${preview}"></audio>`:`<img src="${preview}" alt="${esc(assetLabel(a))}">`):a.src?`<img src="${esc(a.src)}" alt="${esc(a.name)}">`:svg(a.glyph||a.kind);
    return `<article class="card asset-library-card ${deprecated?'is-deprecated':''}"><div class="library-preview">${visual}</div><h3>${esc(assetLabel(a))}</h3><p class="hint">${a.nativeCaseOnly?'原表裁图 · 开发原型示例':kindName(a.kind)+' · '+(a.custom?'本机已保存':'内置示例')} · ${esc(assetModels(a).join(' / ') || a.model || '通用')} · ${deprecated?'已废弃':'使用中'}${override&&!override.source?' · 当前范围已替换':''}</p><div class="asset-card-actions"><div class="asset-card-icons"><button class="asset-action-icon" data-act="asset-usage" data-asset="${a.id}" aria-label="查看 ${esc(assetLabel(a))} 引用" title="查看引用">${svg('eye')}</button>${canReplace?`<button class="asset-action-icon" data-act="replace-library-file" data-asset="${a.id}" aria-label="替换素材文件 ${esc(assetLabel(a))}" title="替换素材文件">${svg('refresh')}</button><button class="asset-action-icon restore ${override&&!override.source?'':'is-unavailable'}" data-act="restore-library-file" data-asset="${a.id}" aria-label="恢复上一版或原始素材 ${esc(assetLabel(a))}" title="${override&&!override.source?'恢复上一版素材':'尚无替换版本'}" ${override&&!override.source?'':'disabled'}>${svg('undo')}</button>`:''}</div>${canReplace?`<button class="primary library-apply-button" data-act="library-apply" data-asset="${a.id}">${svg('refresh')} 应用到当前区域</button>`:deprecated?'<span class="deprecated-use-note">已停用，不可用于新内容</span>':''}</div></article>`;
  }
  function viewAssets() {
    const tab = state.assetTab || 'library';
    const list=allAssets().filter(a=>(state.end==='mobile'?appAssetMatchesModel(a,state.assetModelFilter):(!a.model||a.model===state.model))&&(state.libraryType==='all'||!state.libraryType||a.kind===state.libraryType)&&(!state.q||assetLabel(a).toLowerCase().includes(state.q.toLowerCase())));
    const tabs = `<div class="seg view-tabs"><button data-act="asset-tab" data-tab="library" class="${tab==='library'?'on':''}">素材</button><button data-act="asset-tab" data-tab="spec" class="${tab==='spec'?'on':''}">规范</button></div>`;
    const head = `<div class="toolbar"><div class="row spread"><div class="row"><h1>素材库</h1>${tabs}</div><div class="row">${tab==='library'?'<button data-act="view" data-view="editor">返回页面</button><button class="primary" data-act="library-upload">上传素材</button>':''}</div></div>${tab==='library'?contextBar({locale:false}):''}</div>`;
    if (tab==='spec') return head + specView();
    return head + `<div class="content"><div class="row asset-library-filters"><input class="search" data-act="q" aria-label="搜索素材" placeholder="搜索素材名称" value="${esc(state.q)}">${state.end==='mobile'?`<label class="asset-model-scope">适用型号<select data-asset-model aria-label="按机器人型号筛选素材"><option value="all">全部型号</option>${D.mobileModels.map(m=>`<option value="${esc(m)}" ${state.assetModelFilter===m?'selected':''}>${esc(m)}</option>`).join('')}</select></label>`:''}${['all','image','icon','video'].map(k=>`<button data-act="library-filter" data-kind="${k}" class="${(state.libraryType||'all')===k?'primary':''}">${({all:'全部',image:'图片',icon:'SVG',video:'视频'})[k]}</button>`).join('')}</div><div class="library-grid">${list.map(assetLibraryCard).join('')||'<div class="empty">暂无匹配素材，可以先上传。</div>'}</div></div>`;
  }

  /* ---------------- 视图：素材库 ---------------- */
  /* ---------- 上传素材 ---------- */
  async function importFile(file, kind) {
    if (!file || !/^(image\/(png|jpeg|webp|svg\+xml)|video\/(mp4|webm)|audio\/)/.test(file.type)) throw new Error('请选择 PNG、JPG、WebP、SVG、MP4、WebM 或音频文件');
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
    const records=activePackage()?(store.packageAudit||[]).filter(a=>a.packageId===activePackage().id).map(a=>({at:a.at,who:a.actor,action:a.action,target:a.packageId,detail:a.detail||a.opinion||'—',result:a.result||'已记录'})):(D.audit||[]);
    return `<div class="content"><div class="table-wrap"><table><thead><tr><th>时间</th><th>操作人</th><th>动作</th><th>对象</th><th>详情</th><th>结果</th></tr></thead>
      <tbody>${records.map(a=>`<tr><td class="mono small">${esc(a.at)}</td><td>${esc(a.who)}</td><td>${esc(a.action)}</td><td class="mono small">${esc(a.target)}</td><td class="small muted">${esc(a.detail)}</td><td><span class="tag ${/完成|通过|成功/.test(a.result)?'ok':/失败/.test(a.result)?'red':/回滚/.test(a.result)?'amber':'gray'}">${esc(a.result)}</span></td></tr>`).join('')||'<tr><td colspan="6" class="empty">此内容包还没有操作记录</td></tr>'}</tbody>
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
    else if (state.view === 'global-assets') html = viewGlobalCatalog('assets');
    else if (state.view === 'global-lexicon') html = viewGlobalCatalog('lexicon');
    else if (state.view === 'global-audio') html = viewGlobalCatalog('audio');
    else if (state.view === 'global-history') html = viewGlobalHistory();
    else if (state.view === 'global-knowledge') html = viewGlobalCatalog('knowledge');
    else if (state.view === 'select') html = viewSelect();
    else if (state.view === 'assets') html = viewAssets();
    else if (state.view === 'i18n') html = viewI18n();
    else if (state.view === 'settings') html = settingsView();
    else if (state.view === 'drafts') html = viewDrafts();
    else if (state.view === 'editor') html = viewEditor();
    else if (state.view === 'audio') html = viewAudio();
    else if (state.view === 'lexicon') html = packageLexiconView();
    else if (state.view === 'knowledge') html = packageKnowledgeView();
    else html = viewPublish();
    if(state.view==='editor'){store.pagePreferences=store.pagePreferences||{};store.pagePreferences[preferenceKey()]={...(store.pagePreferences[preferenceKey()]||{}),slot:state.slot,zoom:state.zoom,navigator:state.navigator};}
    const readOnly = !can('edit') && !can('translate');
    app.innerHTML = `<div class="shell ${state.view==='editor'?'studio-shell':['select','drafts','settings'].includes(state.view)?'entry-shell':''}">${rail()}<main>${header()}${readOnly ? '<div class="readonly-bar">当前角色「' + esc((ROLES.find(r => r.id === state.role) || {}).name || '') + '」：内容只读；发布操作按角色授权。</div>' : ''}${html}</main></div>`;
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
    if(act==='toggle-asset-picker'){state.assetPickerOpen=!state.assetPickerOpen;render();return;}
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
    if(act==='global-page'){state.globalPage=Math.max(1,Number(el.dataset.page)||1);render();return;}
    if(act==='global-references'){showGlobalReferences(el.dataset.kind,el.dataset.id);return;}
    if(act==='global-status-toggle'){toggleGlobalCatalogStatus(el.dataset.kind,el.dataset.id);return;}
    if(act==='edit-package-lexicon'){openPackageLexiconEditor(el.dataset.id);return;}
    if(act==='edit-global-lexicon'){openGlobalLexiconEditor(el.dataset.id);return;}
    if(act==='save-package-lexicon-edit'){
      const pkg=activePackage();if(!pkg){closeModal();return;}
      const key=pkg.scopeKey||packageScopeKey(pkg),id=el.dataset.id;
      const base=ensurePackageLexiconSnapshot(pkg);
      const snapshot=clone(base);snapshot.translations=snapshot.translations||{};snapshot.translations[id]=snapshot.translations[id]||{};
      modal.querySelectorAll('[data-global-lexicon-locale]').forEach(input=>{snapshot.translations[id][input.dataset.globalLexiconLocale]=input.value.trim();});
      if(!store.packageLexiconDirty[key])store.packageLexiconBase[key]=clone(base);
      store.packageLexiconSnapshots[key]=snapshot;store.packageLexiconDirty[key]=true;
      store.packageAudit.unshift({packageId:pkg.id,actor:ROLES.find(r=>r.id===state.role)?.name||state.role,at:new Date().toISOString(),action:'编辑内容包词条',detail:id,result:'未保存'});
      closeModal();save();render();toast('已保存到内容包草稿，记得保存并下发');return;
    }
    if(act==='save-global-lexicon'){saveGlobalLexicon(el.dataset.id);return;}
    if(act==='edit-global-audio'){openGlobalAudioEditor(el.dataset.id);return;}
    if(act==='save-global-audio'){saveGlobalAudio(el.dataset.id);return;}
    if(act==='sync-package-lexicon'){const pkg=activePackage();if(pkg)syncPackageLexicon(pkg);return;}
    if(act==='sync-package-audio'){const pkg=activePackage();if(pkg)syncPackageAudio(pkg);return;}
    if(act==='package-audio-locale'){if(supportedLocales().some(l=>l.id===el.dataset.locale)){state.locale=el.dataset.locale;render();}return;}
    if(act==='confirm-global-status'){const pending=state.pendingGlobalStatus;if(pending)setGlobalCatalogStatus(pending.kind,pending.id,pending.status);return;}
    if(act==='create-package'){openCreatePackage();return;}
    if(act==='create-package-confirm'){createPackageFromForm();return;}
    if(act==='enter-package'){enterPackage(el.dataset.package);return;}
    if(act==='package-approval'){const pkg=store.packages.find(p=>p.id===el.dataset.package);openPackageLifecycle(el.dataset.package,pkg&&packageStatus(pkg)==='completed'?'records':'releases');return;}
    if(act==='deploy-package'){openPackageDeploy(el.dataset.package);return;}
    if(act==='confirm-package-deploy'){
      const pending=state.pendingPackageDeploy;state.pendingPackageDeploy=null;
      const pkg=store.packages.find(p=>p.id===pending?.packageId),release=store.releases.find(r=>r.id===pending?.releaseId);
      if(!pkg||!release||!['approved','review','failed','paused'].includes(release.status)||pkg.end==='mobile'){closeModal();return toast('该内容包当前不可下发');}
      const scope=modal.querySelector('[data-deploy-scope]')?.value||'test';
      const targets=scope==='sn'?parseSnList(modal.querySelector('[data-deploy-sn]')?.value):packageDeployTargets(pkg,scope);
      if(!targets.length)return toast('所选目标范围没有可下发设备');
      if(scope==='sn')store.lastDeploySn=targets;
      state.packageId=pkg.id;state.end=pkg.end;state.model=pkg.model;state.branch=pkg.branch;ensurePackageScope(pkg);state.releaseId=release.id;state.publishTab='releases';state.view='publish';release.status='approved';release.targets=targets;release.deviceState={};release.deployScope=scope;
      store.packageAudit.unshift({packageId:pkg.id,actor:ROLES.find(r=>r.id===state.role)?.name||state.role,at:new Date().toISOString(),action:'开始下发',detail:`内容包 v${release.to} · ${scope==='test'?'测试组':scope==='sn'?'指定设备':'全部适配设备'} · ${targets.length} 台`,result:'下发中'});
      closeModal();location.hash='publish';syncUrl();save();render();startRelease();return;
    }
    if(act==='package-page'){state.packagePage=Math.max(1,Number(el.dataset.page)||1);render();return;}
    if(act==='package-list'){state.packageId=null;state.view='overview';state.packageQuery='';location.hash='overview';syncUrl();render();return;}
    if(act==='package-history'){if(activePackage())openPackageLifecycle(activePackage().id);return;}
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
    if (act === 'select-slot') { state.slot = el.dataset.slot;state.dockQuery='';state.dockSelectedAsset=null;state.assetPickerOpen=false; const k=template(state.page)?.slots.find(s=>s.id===state.slot)?.kind; if(['image','icon','mode','video','text'].includes(k)) state.tab=k==='mode'?'icon':k;state.dockFilter='all';rememberPage();render(); return; }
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
    if (act === 'approve') { if (!can('review')) { toast('只有审核角色可以通过'); return; } const r = curRelease(); if(!r)return;openModal(`<h2>审核内容包</h2><p>审核结果、审核人、意见和时间会记录在内容包版本历史中。</p><label class="review-opinion-label">审核意见<textarea data-review-opinion rows="3" maxlength="300" placeholder="填写审核意见；通过时可简述确认内容"></textarea></label><div class="modal-actions"><button data-act="close">取消</button><button class="primary" data-act="confirm-approve">审核通过</button></div>`,'review-opinion-dialog'); return; }
    if (act === 'confirm-approve') { const r=curRelease();if(!r||!can('review'))return;const opinion=modal.querySelector('[data-review-opinion]')?.value.trim()||'审核通过',actor=ROLES.find(role=>role.id===state.role)?.name||state.role;r.status='approved';r.reviewHistory=r.reviewHistory||[];r.reviewHistory.push({actor,opinion,at:new Date().toLocaleString('zh-CN',{hour12:false}),result:'审核通过'});if(r.packageId)store.packageAudit.unshift({packageId:r.packageId,actor,opinion,at:new Date().toISOString(),action:'审核通过',detail:opinion,result:'通过'});save();closeModal();render();toast('审核通过，意见已记入内容包');return; }
    if (act === 'publish') { if (!can('publish')) { toast('只有发布管理员可以下发'); return; } startRelease(); return; }
    if (act === 'pause') { const r = curRelease(); if (r) { r.status = 'paused'; save(); render(); toast('已暂停，设备保持当前版本'); } return; }
    if (act === 'simulate-idle') { simulateIdle(); return; }
    if (act === 'dev-online') { devOnline(el.dataset.sn); return; }
    if (act === 'dev-retry') { devRetry(el.dataset.sn); return; }
    if (act === 'dev-apply') { devApply(el.dataset.sn); return; }
    if (act === 'dev-rollback') { devRollback(el.dataset.sn); return; }
    if (act === 'rollback') { rollback(); return; }
    if (act === 'asset-usage') { showUsage(el.dataset.asset); return; }
    if (act === 'asset-del') { delAsset(el.dataset.asset); return; }
  });

  app.addEventListener('change', e => {
    const t = e.target;
    if(t.matches('[data-global-end]')){state.globalEndFilter=t.value;state.globalPage=1;render();return;}
    if(t.matches('[data-global-status]')){state.globalStatusFilter=t.value;state.globalPage=1;render();return;}
    if(t.matches('[data-global-version]')){state.globalVersionFilter=t.value;state.globalPage=1;render();return;}
    if(t.matches('[data-global-locale]')){state.globalLocaleFilter=t.value;state.globalPage=1;render();return;}
    if(t.matches('[data-global-model]')){state.globalModelFilter=t.value;state.globalPage=1;render();return;}
    if(t.matches('[data-package-end]')){state.packageEndFilter=t.value;state.packagePage=1;render();return;}
    if(t.matches('[data-package-status]')){state.packageStatusFilter=t.value;state.packagePage=1;render();return;}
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
    if(t.dataset.act==='global-search'){state.globalQuery=t.value;state.globalPage=1;const pos=t.selectionStart;render();const input=document.querySelector('[data-act="global-search"]');input?.focus();input?.setSelectionRange(pos,pos);return;}
    if(t.matches('[data-deploy-sn]')){
      const count=parseSnList(t.value).length;
      const label=modal.querySelector('[data-deploy-target-count]');if(label)label.textContent=count;
      const confirm=modal.querySelector('[data-act="confirm-package-deploy"]');if(confirm)confirm.disabled=!count;
      return;
    }
    if(t.dataset.act==='package-search'){state.packageQuery=t.value;state.packagePage=1;const pos=t.selectionStart;render();const input=document.querySelector('[data-act="package-search"]');input?.focus();input?.setSelectionRange(pos,pos);return;}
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
      refreshPackageActions();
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
      const submit=document.querySelector('[data-act="submit"]');if(submit){submit.disabled=!can('submit');submit.textContent=activePackage()?'提交包审核':'提交审核';}
      refreshPackageActions();
      return;
    }
  });
  modal.addEventListener('change',e=>{
    if(e.target.matches('[data-deploy-scope]')){
      const scope=e.target.value,pkg=store.packages.find(p=>p.id===state.pendingPackageDeploy?.packageId);
      const wrap=modal.querySelector('[data-deploy-sn-wrap]');if(wrap)wrap.hidden=scope!=='sn';
      const count=scope==='sn'?parseSnList(modal.querySelector('[data-deploy-sn]')?.value).length:packageDeployTargets(pkg,scope).length;
      const label=modal.querySelector('[data-deploy-target-count]');if(label)label.textContent=count;
      const confirm=modal.querySelector('[data-act="confirm-package-deploy"]');if(confirm)confirm.disabled=!count;
      return;
    }
    if(e.target.matches('[data-pkg-model]')){
      const pkg=activePackage(); if(!pkg) return;
      const model=e.target.value;
      pkg.model=model; pkg.scopeKey=null; state.model=model; state.slot=null;
      ensurePackageScope(pkg); restorePage(); save(); render();
      toast('已切换到机型 '+model+'，内容按机型独立保存');
      return;
    }
    if(!e.target.matches('[data-package-end],[data-package-model]'))return;
    const end=modal.querySelector('[data-package-end]')?.value||'gmind';
    const modelField=modal.querySelector('[data-package-model-field]');
    if(modelField)modelField.hidden=end==='mobile';
    if(e.target.matches('[data-package-end]')){
      const source=packageSourceBranch(end),sourceInput=modal.querySelector('[data-package-branch]'),versionSelect=modal.querySelector('[data-package-client-version]');
      if(sourceInput)sourceInput.value=source?.id||'';
      const versions=packageSoftwareOptions(end),fallback=end==='mobile'?'4.6.2':'master',selected=versions.some(v=>v.id===fallback)?fallback:versions[0]?.id||'';
      if(versionSelect)versionSelect.innerHTML=packageSoftwareOptionsHTML(end,selected);
    }
    const model=end==='mobile'?'app':modal.querySelector('[data-package-model]')?.value||'S';
    const locales=D.bundles[end+'|'+model]?.locales||['zh-Hans','en'];
    modal.querySelectorAll('[data-package-locale]').forEach(input=>{input.checked=locales.includes(input.value);});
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
    const pendingDup = store.releases.find(x => (activePackage()?x.packageId===activePackage().id:x.branch === state.branch && x.end === state.end && x.model === contextModel()) && (x.status === 'review' || x.status === 'approved'));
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
      branch:state.branch, packageId:activePackage()?.id||null, scopeKey:bkey(), versionLine:currentBranch().line, baseVersion:(bundle().version||1), title:(state.submitRemark||store.drafts?.[bkey()]?.remark||'').trim(), languageChanges:translationManifest(), snapshot:clone(store.edits[bkey()]||{}), beforeContent:clone(store.content[bkey()]||{}), beforeAssetOverrides:clone(store.publishedAssetOverrides?.[bkey()]||{}), assetOverridesSnapshot:clone(store.assetOverrides?.[bkey()]||{}), audioSnapshot:clone(Object.fromEntries(Object.entries(store.audio).filter(([k,v])=>k.startsWith(bkey()+'|')&&v.dirty))), type: '内容发布', end: state.end, model: contextModel(), from: b.version, to: b.version + 1,
      status: 'review', by: 'lin', at: new Date().toLocaleString('zh-CN', { hour12: false }).slice(0, 16),
      note: `本次修改 ${new Set(changes.map(c => c.pageId)).size} 个页面、${changes.length} 处内容`,
      changes: changes.map(c => ({ pageId: c.pageId, page: c.pageName, slot: c.slotLabel, kind: c.kind, before:c.before, after: c.after })),
      targets: state.end==='mobile'?[]:store.devices.filter(d => d.model === state.model).map(d => d.sn),
      deviceState: {}
    };
    rel.reviewHistory=activePackage()?[{actor:'lin',opinion:'提交内容包审核',at:rel.at,result:'已提交'}]:[];
    rel.draftFingerprint=draftFingerprint();store.releases.push(rel);
    if(activePackage()){activePackage().status='review';activePackage().updatedAt=new Date().toISOString();store.packageAudit.unshift({packageId:activePackage().id,actor:'lin',at:new Date().toISOString(),action:'提交审核',detail:rel.title,result:'待审核'});}
    // 提交后工作副本归档到发布单，编辑器回到基线内容
    const submittedKey = bkey();
    store.edits[submittedKey] = {};
    if (store.drafts) delete store.drafts[submittedKey];
    state.submitRemark = '';
    if(activePackage())activePackage().updatedAt=new Date().toISOString();save();
    state.releaseId = rel.id; state.view = 'publish'; location.hash = 'publish'; render();
    toast('已提交审核 · ' + rel.id + (activePackage()?'，审批记录已归入内容包':'，填写设备 SN 后可下发'));
  }

  function curRelease() { return store.releases.find(r => r.id === state.releaseId); }

  function startRelease() {
    const r = curRelease();
    if(r?.end==='mobile') return toast('掌上高仙独立发布单已保留，App 分发服务尚未接入');
    if (!r || r.status!=='approved') return toast('请先审核通过');
    if((store.bundles[r.scopeKey||((r.branch||'release/2.8')+'|'+r.end+'|'+r.model)]?.version||1)!==r.from) return toast('内容基准版本已变化，请重新提交审核');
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

  function humanDeviceReason(reason) {
    if (!reason) return '—';
    const map = { E_CAP:'客户端版本过低，需先升级客户端', E_DISK:'设备存储不足，需清理空间', E_NET:'网络中断，恢复后自动重试', E_SIG:'内容包校验失败，已回滚', E_BUSY:'设备正在执行任务，空闲后生效' };
    const key = Object.keys(map).find(k => String(reason).startsWith(k));
    return key ? map[key] : reason;
  }
  function devRollback(sn) {
    const r = curRelease(); if (!r) return;
    const d = deviceBySn(sn);
    r.deviceState[sn] = { state: 'rolledback', progress: 100, reason: '已回滚到 v' + r.from };
    if (d) d.content = r.from;
    save(); checkDone(r); render(); toast('已回滚 ' + sn);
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
      const b = r.scopeKey || ((r.branch || 'release/2.8') + '|' + r.end + '|' + r.model);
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
      const pkg=r.packageId&&store.packages.find(p=>p.id===r.packageId);if(pkg){pkg.version=r.to;pkg.status='completed';pkg.savedFingerprint=packageDraftFingerprint(b);store.packageLexiconBase[b]=clone(store.packageLexiconSnapshots?.[b]||{});store.packageAudioBase[b]=clone(store.packageAudioSnapshots?.[b]||{});store.packageLexiconDirty[b]=false;store.packageAudioDirty[b]=false;pkg.updatedAt=new Date().toISOString();pkg.updatedBy=r.by||'当前用户';store.packageAudit.unshift({packageId:pkg.id,at:pkg.updatedAt,actor:r.by||'当前用户',action:'内容包下发完成',detail:`v${r.to} 发布完成`,result:'成功'});}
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
      const old = store.releases.find(x => x.to === r.from && x.end === r.end && x.model === r.model && x.branch===r.branch && x.packageId===r.packageId);
      r.status = 'rolledback';
      r.targets.forEach(sn => { r.deviceState[sn] = { state: 'rolledback', progress: 100, reason: '已回到 v' + r.from }; const d = deviceBySn(sn); if (d) d.content = r.from; });
      const b = r.scopeKey || ((r.branch || 'release/2.8') + '|' + r.end + '|' + r.model);
      if (!store.bundles[b]) store.bundles[b] = { version: r.from, templateVersion: 1, locales: ['zh-Hans'] };
      store.bundles[b].version = Math.max(r.from, 1);
      if(r.beforeContent) store.content[b]=clone(r.beforeContent);
      store.assetOverrides=store.assetOverrides||{};store.assetOverrides[b]=clone(r.beforeAssetOverrides||{});Object.values(store.assetOverrides[b]).forEach(v=>{v.dirty=false;});
      store.publishedAssetOverrides=store.publishedAssetOverrides||{};store.publishedAssetOverrides[b]=clone(store.assetOverrides[b]);
      if(r.beforePackageLexiconSnapshot){store.packageLexiconSnapshots[b]=clone(r.beforePackageLexiconSnapshot);store.packageLexiconBase[b]=clone(r.beforePackageLexiconSnapshot);store.packageLexiconDirty[b]=false;}
      if(r.beforePackageAudioSnapshot){store.packageAudioSnapshots[b]=clone(r.beforePackageAudioSnapshot);store.packageAudioBase[b]=clone(r.beforePackageAudioSnapshot);store.packageAudioDirty[b]=false;}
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
      <div class="translation-steps"><span>1 修改源文案</span><span>2 翻译与校对</span><span>3 保存后下发</span></div>
      <div class="translation-source"><label>源语言 · ${esc(localeName(source))}</label><p dir="auto">${esc(v.text[source]||'尚未填写')}</p><span>修改源文案后，其他语言会重新标记为待更新。</span></div>
      <div class="translation-tools"><p>翻译服务未接入。可手动填写，或导出任务交给翻译人员，导入后逐项校对。</p><div class="row"><button class="small" data-act="translation-export" ${f?'':'disabled'}>导出翻译任务</button><button class="small" data-act="translation-import" ${f&&enabled?'':'disabled'}>导入译文</button></div></div>
      ${!f?`<div class="translation-start"><p>以当前 ${esc(localeName(state.locale))} 文案为源，按本内容包已配置语言创建同步任务。保留现有译文供校对。</p><button class="primary" data-act="translation-start" ${enabled&&v.text[state.locale]?.trim()?'':'disabled'}>创建同步任务</button></div>`:`<div class="translation-list">${supportedLocales().filter(l=>l.id!==source).map(l=>`<div class="translation-row"><div class="translation-row-heading"><b>${esc(l.name)}</b><span class="translation-status ${f.statuses[l.id]==='approved'?'approved':''}" data-status-for="${l.id}">${translationStatus(v,l.id)}</span></div><textarea aria-label="${esc(l.name)}译文" dir="${l.id==='ar'?'rtl':'auto'}" data-translation-input="${l.id}" rows="2" ${enabled?'':'disabled'}>${esc(v.text[l.id]||'')}</textarea><div class="translation-row-foot"><span data-error-for="${l.id}">${esc(textError(slot,v,l.id)||'请核对语义、占位符及设备显示长度')}</span><button class="small" data-act="translation-approve" data-locale="${l.id}" ${enabled?'':'disabled'}>${f.statuses[l.id]==='approved'?'重新确认':'确认校对'}</button></div></div>`).join('')}</div>`}
       <div class="modal-actions"><span class="hint">译文自动暂存 · 不会立即改变设备内容</span><button data-act="close">完成</button><button class="primary" data-act="translation-review">${activePackage()?'查看下发检查':'查看发布检查'}</button></div>`, 'translation-dialog');
  }
  function openTranslationCenter() {
    const issues=translationIssues();
    const entries=textRows().filter(r=>issues.some(x=>x.pageId===r.tpl.id&&x.slotId===r.slot.id));
    const filter=state.translationFilter||'all';
    const filtered=entries.filter(r=>filter==='all'||issues.some(x=>x.slotId===r.slot.id&&(filter==='missing'?x.reason==='文案不能为空':filter==='stale'?x.reason==='待更新':x.reason==='待校对')));
    openModal(`<h2>多语言同步</h2><p class="muted">${esc(branchName())} / ${esc(state.end)} / ${esc(contextLabel())}</p><p class="hint">${issues.length?'还有 '+issues.length+' 项语言需要处理':'当前没有未完成的同步任务'}。${activePackage()?'修改源文案 → 翻译并校对 → 保存内容包 → 下发。':'修改源文案 → 翻译并校对 → 提交审核 → 下发内容包。'}</p><div class="translation-task-filters">${[['all','全部待办'],['missing','缺译'],['stale','源文案已变化'],['review','待校对']].map(([id,label])=>`<button data-act="translation-filter" data-filter="${id}" class="${filter===id?'on':''}">${label}</button>`).join('')}</div><p class="hint">本内容包已配置：${supportedLocales().map(l=>esc(l.name)).join(' / ')}。可先保存，稍后完成翻译。</p><div class="translation-center-list">${filtered.map(({tpl,slot,v})=>`<button data-act="translate-slot" data-page="${tpl.id}" data-slot="${slot.id}"><span><b>${esc(slot.label)}</b><small>${esc(tpl.name)}</small></span><span>${v.translation?issues.filter(x=>x.slotId===slot.id).length+' 项待处理':'尚未创建任务'} →</span></button>`).join('')||'<p class="empty">此分类暂无翻译待办</p>'}</div><div class="modal-actions"><button data-act="close">关闭</button></div>`, 'translation-dialog');
  }
  function openPublishReview() {
    const issues=translationIssues(),changes=pendingChanges(),audioProblems=audioIssues();
    const pkg=activePackage();
    openModal(`<h2>${pkg?'保存前检查':'发布前检查'}</h2><p>${pkg?`${esc(pkg.name)} · 内容包 v${packageDisplayVersion(pkg)} · 适配 ${(pkg.clientVersions||[]).map(esc).join('、')}`:`${esc(branchName())} / ${esc(state.end)} / ${esc(contextLabel())}`}</p><div class="translation-steps"><span>${pkg?'翻译校对':'翻译校对'}</span><span>${pkg?'保存内容包':'提交审核'}</span><span>${pkg?'下发':'设备下发'}</span></div><p>${changes.length} 处内容改动 · ${issues.length} 项翻译待处理 · ${audioProblems.length} 项音频待处理</p>
      ${issues.length?`<div class="publish-issues">${issues.map(x=>`<button data-act="translate-slot" data-page="${x.pageId}" data-slot="${x.slotId}" data-locale="${x.locale}"><span>${esc(x.label)} · ${esc(localeName(x.locale))}</span><b>${esc(x.reason)} →</b></button>`).join('')}</div>`:'<p class="translation-ok">✓ 本次同步任务已完成语言校对</p>'}
      ${audioProblems.length?`<div class="publish-issues">${audioProblems.map(x=>`<p>${esc(x.id)} · ${esc(localeName(x.locale))}：${esc(x.reason)}</p>`).join('')}</div>`:''}
      <p class="hint">${pkg?'保存后，下发按钮会启用；客户端软件版本与内容包版本分别管理。下发只在本机模拟，不连接真实设备。':'审核通过后，各语言文案随同一内容版本下发。设备按当前应用语言读取，切换语言无需重新下载。音频文案修改仍需上传对应语言音频。'}</p>${pkg?'':`<div class="prop"><label for="submit-name">备注 <span class="required-mark">必填</span></label><input id="submit-name" data-submit-name maxlength="30" placeholder="30 字以内，例如：S 机型 12 月告警文案" value="${esc(state.submitRemark || store.drafts?.[bkey()]?.remark || '')}"></div>`}<div class="locked-note">${pkg?'当前为本机演示，保存与下发不连接真实设备。':'当前为本机演示，审批与下发不连接真实机器人。'}</div><div class="modal-actions"><button data-act="close">继续编辑</button><button class="primary" data-act="translation-submit" ${!issues.length&&!audioProblems.length&&changes.length&&(pkg||can('submit'))?'':'disabled'}>${pkg?'保存':'提交审核'}</button></div>`, 'translation-dialog');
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
      if(!translationIssues().length&&!audioIssues().length){closeModal();if(activePackage())saveCheckpoint();else submitRelease();}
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
  function draftFingerprint(){return packageDraftFingerprint(bkey());}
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
  const requestedPackage=store.packages.find(p=>p.id===qs.get('package'));
  if(requestedPackage){state.packageId=requestedPackage.id;state.end=requestedPackage.end;state.model=requestedPackage.end==='mobile'?'S':requestedPackage.model;state.branch=requestedPackage.branch;ensurePackageScope(requestedPackage);}
  if (!requestedPackage && D.ends.some(e => e.id === qs.get('end'))) state.end = qs.get('end');
  if (!requestedPackage && D.models.includes(qs.get('model'))) state.model = qs.get('model');
  if (D.locales.some(l => l.id === qs.get('locale'))) state.locale = qs.get('locale');
  if (!requestedPackage && D.branches.some(b => b.id === qs.get('branch'))) state.branch = qs.get('branch');
  if (qs.get('page') && template(qs.get('page'))) state.page = qs.get('page');
  else state.page = (templatesFor(state.end)[0] || {}).id || state.page;

  const hash = location.hash.replace('#', '');
  if (isRoute(hash)) state.view = hash;
  if(state.packageId&&state.view==='overview')state.view='editor';
  normalizeVersionContext(qs.has('end'));Object.assign(state,store.editorLayout||{});if(state.dockHeight)state.dockHeight=Math.max(236,state.dockHeight);restorePage();syncUrl();
  render();
  loadMedia().then(render).catch(()=>toast('本地素材存储不可用，请允许浏览器保存站点数据'));
})();
