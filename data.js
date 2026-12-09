/* 演示数据：把《内容管理梳理》里的结构抽成平台的领域模型。
   真实系统里这些来自模板注册表、素材服务、词条库、分发服务。 */
window.APP_DATA = (() => {
  const ends = [
    { id: 'gmind', name: 'Gmind', kind: 'robot', note: '机器人本体屏' },
    { id: 'deploy', name: '高仙部署工具', kind: 'tablet', note: 'PC / 平板部署端' },
    { id: 'mobile', name: '掌上高仙', kind: 'phone', note: '手机 App' }
  ];

  const models = ['S', 'SW', '40', '50', 'M4', 'M6'];

  const locales = [
    { id: 'zh-Hans', name: '简体中文', short: '中' },
    { id: 'en', name: 'English', short: 'EN' },
    { id: 'ja', name: '日本語', short: '日' },
    { id: 'ko', name: '한국어', short: 'KO' },
    { id: 'de', name: 'Deutsch', short: 'DE' },
    { id: 'fr', name: 'Français', short: 'FR' },
    { id: 'es', name: 'Español', short: 'ES' },
    { id: 'ar', name: 'العربية', short: 'AR' }
  ];

  const branches = [
    { id: 'release/2.8', name: 'release/2.8', client: '2.8.4', build: '20261128', line:'robot', ends:['gmind','deploy'], released: '2026-11-28' },
    { id: 'release/3.0', name: 'release/3.0', client: '3.0.2', build: '20261130', line:'robot', ends:['gmind','deploy'], released: '2026-11-30' },
    { id:'mobile/pending', name:'掌上高仙 4.6', client:'4.6.2', build:'20261021', line:'mobile', ends:['mobile'], released:'2026-10-21' }
  ];

  // Actual robot software branch/version identifiers supplied by the product team.
  // Model hints are informational only until firmware compatibility mapping is confirmed.
  const softwareBranches = [
    'master','tmp-s-autorefill','tmp-m6-floor-transition','tmp-11407','feature-robotplan-11407','feature-clean-interact','feature-video-audio-sync','tmp-supermarket-deployment',
    'tmp-m4m6-automatic-partitioning','tmp-garage-auto-deploy','tmp-m4m6-charging-can','feature-robotplan-11321','feature-s-2-0-qt','develop-a6-7-h2','tmp-chedao-fugai','develop-a6-7-official',
    'tmp-rema-blob-new','tmp-xibolai','tmp-m4-wheel-runaway-protection','feature-a6-6-fluency-tmp','feature-camera-report','tmp-m4m6-v04speaker','tmp-person-good'
  ].map(id=>({id,name:id,kind:id==='master'||id.endsWith('-official')?'official':'development',ends:['gmind','deploy'],modelHint:id.includes('m4m6')?'M4 / M6':id.includes('m6')?'M6':id.includes('-s-')?'S':'通用 / 待确认'}));

  const capabilities = [
    { id: 'text.autoshrink', name: '文案自动缩放' },
    { id: 'slot.icon.tint', name: '图标着色' },
    { id: 'video.h264', name: 'H.264 视频' },
    { id: 'audio.opus', name: 'Opus 音频' }
  ];

  /* 图标资源：真实系统里是上传的 PNG/SVG + 内容哈希 */
  const assets = [
    { id: 'ic_task', name: '任务', kind: 'icon', glyph: 'check', group: 'icon.entry' },
    { id: 'ic_schedule', name: '排班', kind: 'icon', glyph: 'calendar', group: 'icon.entry' },
    { id: 'ic_manual', name: '手动', kind: 'icon', glyph: 'robot', group: 'icon.entry' },
    { id: 'ic_home', name: '回家', kind: 'icon', glyph: 'home', group: 'icon.entry' },
    { id: 'ic_sweep', name: '清扫', kind: 'icon', glyph: 'broom', group: 'icon.mode' },
    { id: 'ic_vacuum', name: '吸尘', kind: 'icon', glyph: 'vacuum', group: 'icon.mode' },
    { id: 'ic_scrub', name: '清洗', kind: 'icon', glyph: 'scrub', group: 'icon.mode' },
    { id: 'ic_dust', name: '尘推', kind: 'icon', glyph: 'dust', group: 'icon.mode' },
    { id: 'ic_map', name: '地图', kind: 'icon', glyph: 'map', group: 'icon.setting' },
    { id: 'ic_site', name: '站点', kind: 'icon', glyph: 'pin', group: 'icon.setting' },
    { id: 'ic_report', name: '报告', kind: 'icon', glyph: 'layers', group: 'icon.setting' },
    { id: 'ic_wifi', name: '网络', kind: 'icon', glyph: 'wifi', group: 'icon.setting' },
    { id: 'ic_bell', name: '告警', kind: 'icon', glyph: 'bell', group: 'icon.tab' },
    { id: 'ic_wrench', name: '维护保养', kind: 'icon', glyph: 'wrench', group: 'icon.tab' },
    { id: 'ic_sliders', name: '快捷', kind: 'icon', glyph: 'sliders', group: 'icon.tab' },
    { id: 'ic_gear', name: '设置', kind: 'icon', glyph: 'gear', group: 'icon.tab' },
    { id: 'img_robot_s', name: 'S 机型图', kind: 'image', art: 'S', model: 'S' },
    { id: 'img_robot_m6', name: 'M6 机型图', kind: 'image', art: 'M6', model: 'M6' },
    { id: 'img_robot_sw', name: 'SW 机型图', kind: 'image', art: 'SW', model: 'SW' },
    { id: 'img_empty', name: '无任务缺省图', kind: 'image', art: 'empty' },
    { id: 'img_banner', name: '产品横幅', kind: 'image', art: 'banner' },
    { id: 'vid_maint', name: '维护引导视频', kind: 'video', poster: 'robot', duration: '0:42' },
    { id: 'vid_learn', name: '学习引导视频', kind: 'video', poster: 'map', duration: '1:18' }
  ];
  /* 素材的机端版本归属（演示数据）：未列出的默认 master */
  const ASSET_MACHINE_VERSIONS = {
    ic_task:['master'], ic_schedule:['master'], ic_manual:['master'], ic_home:['master'],
    ic_alarm:['master'], ic_wrench:['master'], ic_quick:['master'], ic_setting:['master'],
    ic_map:['feature-s-2-0-qt'], ic_sweep:['feature-s-2-0-qt'], ic_vacuum:['develop-a6-7-official'],
    ic_scrub:['develop-a6-7-official'], ic_dust:['tmp-m4m6-charging-can'], ic_site:['tmp-m4m6-charging-can']
  };
  assets.forEach(a=>{ a.clientVersions = ASSET_MACHINE_VERSIONS[a.id] || ['master']; });


  // Cropped workbook imagery used only as illustrative content inside coded prototypes.
  const nativeDemoAssets = [
    ['native_robot_s','robot-s.png','机器人示例图'],['native_mira','mira.png','Mira 示例图'],['native_marvel','marvel.png','Marvel 示例图'],
    ['native_beetle','beetle.png','Beetle 示例图'],['native_omnie','omnie.png','OMNIE 示例图'],
    ['native_outer_gmind','outer-shell-gmind.png','外观擦拭示例图'],['native_brush_gmind','brush-gmind.png','边刷示例图'],
    ['native_roller_gmind','roller-gmind.png','滚刷示例图'],['native_dustbox_gmind','dustbox-gmind.png','尘盒示例图'],
    ['native_outer_deploy','outer-shell-deploy.png','外观擦拭示例图'],['native_brush_deploy','brush-deploy.png','尘刷示例图'],
    ['native_filter_deploy','filter-deploy.png','HEPA过滤器示例图'],['native_roller_deploy','roller-deploy.png','滤毛示例图'],
    ['native_basket_deploy','basket-deploy.png','污水箱滤篮示例图'],['native_mesh_deploy','mesh-deploy.png','污水箱滤网示例图']
  ].map(([id,file,name])=>({id,name,kind:'image',src:'assets/native-cases/'+file,nativeCaseOnly:true}));
  const mobileModels = ['S','SW','40','50','M4','M6','Mira','Marvel','Beetle','OMNIE'];
  const nativeModelScope = {
    native_robot_s:['S','SW','40','50','M4','M6'],native_mira:['Mira'],native_marvel:['Marvel'],native_beetle:['Beetle'],native_omnie:['OMNIE'],
    native_outer_gmind:['S','SW','40','50','M4','M6'],native_brush_gmind:['S','SW','40','50','M4','M6'],native_roller_gmind:['S','SW','40','50','M4','M6'],native_dustbox_gmind:['S','SW','40','50','M4','M6'],
    native_outer_deploy:['S','SW','40','50','M4','M6'],native_brush_deploy:['S','SW','40','50','M4','M6'],native_filter_deploy:['S','SW','40','50','M4','M6'],native_roller_deploy:['S','SW','40','50','M4','M6'],native_basket_deploy:['S','SW','40','50','M4','M6'],native_mesh_deploy:['S','SW','40','50','M4','M6']
  };
  nativeDemoAssets.forEach(a=>{a.models=nativeModelScope[a.id]||mobileModels;});

  /* 模板 = 页面结构 + 素材位定义（schema）。素材位的变化由研发负责，内容只能填数据。 */
  const templates = [
    {
      id: 'gmind.home', end: 'gmind', name: '主页', glyph: 'home', templateVersion: 3, ratio: 1024 / 600, designWidth: 1024,
      bg: 'assets/gmind-home.png',
      chrome: '',
      slots: [
        { id: 'gmind.home.entry_task', label: '入口·任务', kind: 'icon', rect: [7.0, 14.4, 8.6, 14.2], group: 'icon.entry', asset: 'ic_task', timing: 'next_enter' },
        { id: 'gmind.home.entry_schedule', label: '入口·排班', kind: 'icon', rect: [31.2, 14.4, 8.6, 14.2], group: 'icon.entry', asset: 'ic_schedule', timing: 'next_enter' },
        { id: 'gmind.home.entry_manual', label: '入口·手动', kind: 'icon', rect: [7.0, 51.6, 8.6, 14.2], group: 'icon.entry', asset: 'ic_manual', timing: 'next_enter' },
        { id: 'gmind.home.entry_home', label: '入口·回家', kind: 'icon', rect: [31.2, 51.6, 8.6, 14.2], group: 'icon.entry', asset: 'ic_home', timing: 'next_enter' },
        { id: 'gmind.home.tab_alert', label: '底栏·告警', kind: 'icon', rect: [10.2, 88.8, 3.1, 5.3], group: 'icon.tab', asset: 'ic_bell', timing: 'next_enter' },
        { id: 'gmind.home.tab_maint', label: '底栏·维护保养', kind: 'icon', rect: [31.8, 88.8, 3.1, 5.3], group: 'icon.tab', asset: 'ic_wrench', timing: 'next_enter' },
        { id: 'gmind.home.tab_quick', label: '底栏·快捷', kind: 'icon', rect: [58.7, 88.8, 3.1, 5.3], group: 'icon.tab', asset: 'ic_sliders', timing: 'next_enter' },
        { id: 'gmind.home.tab_setting', label: '底栏·设置', kind: 'icon', rect: [82.6, 88.8, 3.1, 5.3], group: 'icon.tab', asset: 'ic_gear', timing: 'next_enter' }
      ]
    },
    {
      id: 'gmind.clean_mode', end: 'gmind', name: '清洁模式选择', glyph: 'grid', templateVersion: 2, ratio: 1.62, designWidth: 1024,
      chrome: `
        <div class="pg-bar"><span class="pg-brand">清洁模式</span><span class="pg-status">09:41</span></div>
        <div class="pg-sub">选择本次清洁使用的模式</div>`,
      slots: [
        { id: 'gmind.mode.sweep', label: '模式·清扫', kind: 'mode', rect: [6, 24, 19, 42], group: 'icon.mode', state: ['default', 'sel'], asset: 'ic_sweep', text: { 'zh-Hans': '清扫', en: 'Sweep', ja: 'スイープ', ar: 'كنس' }, timing: 'next_enter' },
        { id: 'gmind.mode.vacuum', label: '模式·吸尘', kind: 'mode', rect: [28, 24, 19, 42], group: 'icon.mode', state: ['default', 'sel'], asset: 'ic_vacuum', text: { 'zh-Hans': '吸尘', en: 'Vacuum', ja: 'バキューム', ar: 'شفط' }, timing: 'next_enter' },
        { id: 'gmind.mode.scrub', label: '模式·清洗', kind: 'mode', rect: [50, 24, 19, 42], group: 'icon.mode', state: ['default', 'sel'], asset: 'ic_scrub', text: { 'zh-Hans': '清洗', en: 'Scrub', ja: 'スクラブ', ar: 'غسل' }, timing: 'next_enter' },
        { id: 'gmind.mode.dust', label: '模式·尘推', kind: 'mode', rect: [72, 24, 19, 42], group: 'icon.mode', state: ['default', 'sel'], asset: 'ic_dust', text: { 'zh-Hans': '尘推', en: 'Dust mop', ja: 'モップ', ar: 'مسح' }, timing: 'next_enter' },
        { id: 'gmind.mode.tip', label: '提示文案', kind: 'text', rect: [6, 74, 60, 6], font: { min: 11, max: 16, def: 13 }, maxChars: 40, timing: 'next_enter',
          text: { 'zh-Hans': '长按可进入自定义模式', en: 'Long press for custom mode', ja: '長押しでカスタム', ar: 'اضغط مطولاً' } }
      ]
    },
    {
      id: 'gmind.settings', end: 'gmind', name: '设置页面', glyph: 'gear', templateVersion: 4, ratio: 1.62, designWidth: 1024,
      chrome: `
        <div class="pg-bar"><span class="pg-brand">设置</span><span class="pg-status">09:41</span></div>
        <div class="pg-sub">共 12 个分类，本页展示首页可见项</div>`,
      slots: [
        { id: 'gmind.set.map', label: '分类·地图管理', kind: 'icon', rect: [6, 26, 8, 11], group: 'icon.setting', asset: 'ic_map', timing: 'next_enter' },
        { id: 'gmind.set.site', label: '分类·站点管理', kind: 'icon', rect: [6, 42, 8, 11], group: 'icon.setting', asset: 'ic_site', timing: 'next_enter' },
        { id: 'gmind.set.report', label: '分类·任务报告', kind: 'icon', rect: [6, 58, 8, 11], group: 'icon.setting', asset: 'ic_report', timing: 'next_enter' },
        { id: 'gmind.set.net', label: '分类·网络设置', kind: 'icon', rect: [6, 74, 8, 11], group: 'icon.setting', asset: 'ic_wifi', timing: 'next_enter' },
        { id: 'gmind.set.tip', label: '说明文案', kind: 'text', rect: [40, 30, 50, 22], font: { min: 11, max: 18, def: 14 }, maxChars: 120, timing: 'next_enter',
          text: { 'zh-Hans': '地图与站点管理需要管理员权限，修改后需要重新部署。', en: 'Map and site management require admin rights.', ja: 'マップ管理には管理者権限が必要です。', ar: 'إدارة الخريطة تتطلب صلاحيات المدير.' } }
      ]
    },
    {
      id: 'deploy.home', end: 'deploy', name: '首页', glyph: 'map', templateVersion: 2, ratio: 1.5, designWidth: 1024,
      chrome: `
        <div class="pg-bar"><span class="pg-brand">部署工具</span><span class="pg-status">未连接机器人</span></div>
        <div class="pg-split"><div class="pg-map"><i class="rt"></i><i class="rt b"></i><b class="dot1"></b><b class="dot2"></b></div><div class="pg-side"></div></div>`,
      slots: [
        { id: 'deploy.home.tip', label: '引导文案', kind: 'text', rect: [6, 12, 44, 7], font: { min: 12, max: 20, def: 15 }, maxChars: 60, timing: 'next_enter',
          text: { 'zh-Hans': '选择机型后开始本地部署', en: 'Select a model to start', ja: '機種を選んで開始', ar: 'اختر الطراز للبدء' } },
        { id: 'deploy.home.robot_img', label: '机型图', kind: 'image', rect: [17, 30, 17, 38], modelBound: true, timing: 'idle' },
        { id: 'deploy.home.entry_map', label: '入口·地图管理', kind: 'icon', rect: [66, 13, 9, 12], group: 'icon.setting', asset: 'ic_map', timing: 'next_enter' },
        { id: 'deploy.home.entry_site', label: '入口·站点', kind: 'icon', rect: [66, 27, 9, 12], group: 'icon.setting', asset: 'ic_site', timing: 'next_enter' },
        { id: 'deploy.home.entry_net', label: '入口·网络', kind: 'icon', rect: [66, 41, 9, 12], group: 'icon.setting', asset: 'ic_wifi', timing: 'next_enter' },
        { id: 'deploy.home.video', label: '部署引导视频', kind: 'video', rect: [62, 57, 34, 30], asset: 'vid_learn', timing: 'after_playback' }
      ]
    },
    {
      id: 'mobile.home', end: 'mobile', name: '主页', glyph: 'phone', templateVersion: 1, ratio: 0.52, designWidth: 390,
      chrome: `
        <div class="pg-bar"><span class="pg-brand">掌上高仙</span><span class="pg-status">09:41</span></div>
        <div class="pg-nav"><span class="on">首页</span><span>机器人</span><span>教程</span><span>我的</span></div>
        <div class="pg-mini"><span>我的机器人</span><b>3 台在线</b><i>GS-S-0012 · 清洁中</i><i>GS-SW-0101 · 充电中</i></div>`,
      slots: [
        { id: 'mobile.home.banner', label: '首页机器人图', kind: 'image', rect: [5, 9, 90, 20], asset: 'native_robot_s', timing: 'next_enter' },
        { id: 'mobile.home.entry_add', label: '指标·机器人', kind: 'icon', rect: [5, 34, 18, 9], group: 'icon.entry', asset: 'ic_manual', textSlot:'mobile.home.entry_add.text', text:{'zh-Hans':'机器人'}, timing: 'next_enter' },
        { id: 'mobile.home.entry_add.text', label: '文案·机器人', kind:'text', text:{'zh-Hans':'机器人'}, maxChars:20 },
        { id: 'mobile.home.entry_report', label: '指标·待处理', kind: 'icon', rect: [27, 34, 18, 9], group: 'icon.entry', asset: 'ic_report', textSlot:'mobile.home.entry_report.text', text:{'zh-Hans':'待处理'}, timing: 'next_enter' },
        { id: 'mobile.home.entry_report.text', label: '文案·待处理', kind:'text', text:{'zh-Hans':'待处理'}, maxChars:20 },
        { id: 'mobile.home.entry_warranty', label: '指标·我的报事', kind: 'icon', rect: [49, 34, 18, 9], group: 'icon.entry', asset: 'ic_bell', textSlot:'mobile.home.entry_warranty.text', text:{'zh-Hans':'我的报事'}, timing: 'next_enter' },
        { id: 'mobile.home.entry_warranty.text', label: '文案·我的报事', kind:'text', text:{'zh-Hans':'我的报事'}, maxChars:20 },
        { id: 'mobile.home.title', label: '引导标题', kind: 'text', rect: [5, 48, 90, 6], font: { min: 13, max: 20, def: 16 }, maxChars: 30, timing: 'next_enter',
          text: { 'zh-Hans': '工作日报', en: 'Work report', ja: '作業日報', ar: 'تقرير العمل' } }
      ]
    }
  ];

  /* 音频：Sound ID + 语言 + 文案 + 音频 + 机型 + 场景 + 版本 */
  const audio = [
    { id: '01011', name: 'task_pause', scene: '任务控制', models: ['S', 'SW', 'M4', 'M6', '40', '50'], priority: 2,
      text: { 'zh-Hans': '任务暂停，会影响我的工作效率哦', en: 'Task paused, it will affect my work efficiency.', ja: '一時停止します', ar: '' },
      audio: { 'zh-Hans': true, en: true, ja: true, ar: false }, textVersion: 4, audioVersion: 3 },
    { id: '01012', name: 'continuetask', scene: '任务控制', models: ['S', 'SW', 'M4', 'M6', '40', '50'], priority: 2,
      text: { 'zh-Hans': '任务继续', en: 'Task continues', ja: '清掃を再開します', ar: '' },
      audio: { 'zh-Hans': true, en: true, ja: true, ar: false }, textVersion: 4, audioVersion: 4 },
    { id: '01016', name: 'init_succeed', scene: '定位', models: ['S', 'SW', '40', '50', 'M4', 'M6'], priority: 1,
      text: { 'zh-Hans': '定位成功', en: 'Location success', ja: 'Location success', ar: '' },
      audio: { 'zh-Hans': true, en: true, ja: true, ar: false }, textVersion: 2, audioVersion: 2, flag: '疑似未翻译' },
    { id: '01021', name: 'checkfloor', scene: '定位', models: ['S', 'SW', 'M4', 'M6', '40', '50'], priority: 1,
      text: { 'zh-Hans': '请确认当前所在楼层', en: 'Please confirm your current floor', ja: 'Please confirm your current floor', ar: '' },
      audio: { 'zh-Hans': true, en: true, ja: true, ar: false }, textVersion: 2, audioVersion: 2, flag: '疑似未翻译' },
    { id: '01045', name: 'booster_mode_is_on', scene: '助力', models: ['S', 'SW'], priority: 3,
      text: { 'zh-Hans': '助力模式已开启，请勿放开把手', en: 'Boost mode is on, please do not release the handle', ja: 'アシストモード開始', ar: '' },
      audio: { 'zh-Hans': true, en: true, ja: true, ar: false }, textVersion: 3, audioVersion: 3 },
    { id: '01050', name: 'Cleaning_mode', scene: '清洁模式', models: ['S', 'SW', '40', '50', 'M4', 'M6'], priority: 1,
      text: { 'zh-Hans': '清洗', en: 'scrubbing', ja: 'スクラブ', ar: '' },
      audio: { 'zh-Hans': true, en: true, ja: true, ar: false }, textVersion: 1, audioVersion: 1 },
    { id: '02001', name: 'recharge_start', scene: '回充', models: ['S', 'SW', '40', '50', 'M4', 'M6'], priority: 1,
      text: { 'zh-Hans': '电量不足，正在返回充电', en: 'Low battery, returning to charge', ja: 'バッテリー低下、充電に戻ります', ar: '' },
      audio: { 'zh-Hans': true, en: true, ja: false, ar: false }, textVersion: 5, audioVersion: 4 },
    { id: '02002', name: 'recharge_done', scene: '回充', models: ['S', 'SW', '40', '50', 'M4', 'M6'], priority: 1,
      text: { 'zh-Hans': '充电完成', en: 'Charging complete', ja: '充電完了', ar: '' },
      audio: { 'zh-Hans': true, en: true, ja: true, ar: false }, textVersion: 2, audioVersion: 2 }
  ];

  const devices = [
    { sn: 'GS-S-0012', model: 'S', group: '测试组', client: '2.8.4', content: 17, last: '2 分钟前', online: true, caps: ['text.autoshrink', 'slot.icon.tint', 'video.h264'] },
    { sn: 'GS-S-0013', model: 'S', group: '测试组', client: '2.8.4', content: 17, last: '1 分钟前', online: true, caps: ['text.autoshrink', 'slot.icon.tint', 'video.h264'] },
    { sn: 'GS-S-0021', model: 'S', group: '灰度 5%', client: '2.8.4', content: 17, last: '6 分钟前', online: true, caps: ['text.autoshrink', 'slot.icon.tint', 'video.h264'] },
    { sn: 'GS-S-0022', model: 'S', group: '灰度 5%', client: '2.8.4', content: 17, last: '3 小时前', online: false, caps: ['text.autoshrink', 'slot.icon.tint', 'video.h264'] },
    { sn: 'GS-S-0031', model: 'S', group: '线上', client: '2.8.4', content: 17, last: '12 分钟前', online: true, caps: ['text.autoshrink', 'slot.icon.tint', 'video.h264'] },
    { sn: 'GS-S-0032', model: 'S', group: '线上', client: '2.6.0', content: 16, last: '1 天前', online: false, caps: ['slot.icon.tint'] },
    { sn: 'GS-S-0033', model: 'S', group: '线上', client: '2.6.0', content: 16, last: '2 天前', online: false, caps: ['slot.icon.tint'] },
    { sn: 'GS-SW-0101', model: 'SW', group: '线上', client: '2.8.4', content: 17, last: '5 分钟前', online: true, caps: ['text.autoshrink', 'slot.icon.tint', 'video.h264'] },
    { sn: 'GS-SW-0102', model: 'SW', group: '线上', client: '2.8.4', content: 16, last: '4 小时前', online: true, caps: ['text.autoshrink', 'slot.icon.tint', 'video.h264'] }
  ];

  const bundles = {
    'gmind|S': { version: 17, templateVersion: 3, locales: ['zh-Hans', 'en', 'ja', 'ar'] },
    'gmind|SW': { version: 17, templateVersion: 3, locales: ['zh-Hans', 'en'] },
    'deploy|S': { version: 12, templateVersion: 2, locales: ['zh-Hans', 'en'] },
    'mobile|S': { version: 8, templateVersion: 1, locales: ['zh-Hans', 'en'] },
    'mobile|app': { version: 8, templateVersion: 1, locales: ['zh-Hans', 'en'] }
  };

  const releases = [
    { id: 'REL-20261128-02', type: '内容发布', end: 'gmind', model: 'S', from: 16, to: 17,
      status: 'completed', by: 'lin', at: '2026-11-28 14:20', note: '主页入口图标与英文文案更新',
      changes: [
        { page: '主页', slot: '主页标题', kind: '文案', before: '准备好，开始新一天', after: '准备好，开始新的一天' },
        { page: '主页', slot: '入口·任务', kind: '图标', before: '任务（旧图标）', after: '任务' }
      ],
      stats: { devices: 8, applied: 6, failed: 0 },
      targets: ['GS-S-0012', 'GS-S-0013', 'GS-S-0021', 'GS-S-0031', 'GS-S-0032', 'GS-S-0033', 'GS-S-0022', 'GS-SW-0102'],
      deviceState: {
        'GS-S-0012': { state: 'applied', progress: 100 },
        'GS-S-0013': { state: 'applied', progress: 100 },
        'GS-S-0021': { state: 'applied', progress: 100 },
        'GS-S-0031': { state: 'applied', progress: 100 },
        'GS-S-0022': { state: 'rolledback', progress: 100, reason: '已回到 v16' },
        'GS-S-0032': { state: 'skipped', progress: 0, reason: 'E_CAP 客户端版本过低' },
        'GS-S-0033': { state: 'skipped', progress: 0, reason: 'E_CAP 客户端版本过低' },
        'GS-SW-0102': { state: 'failed', progress: 62, reason: 'E_DISK 空间不足' }
      } }
  ];

  const audioScenes = ['任务控制', '定位', '助力', '清洁模式', '回充'];

  /* 来自《内容管理梳理》：56 个页面及其机型适用性 */
  const pages = [
    { id: "gmind.home", end: "gmind", name: "主页", apply: "universal", models: null, note: "更换任务、排班、手动、回家、告警、快捷、维护、设置等入口图标。", templateId: "gmind.home" },
    { id: "gmind.settings", end: "gmind", name: "设置页面", apply: "universal", models: null, note: "更换设置分类及各分类下功能项的图标，范围如下： / 部署 / 地图管理：远程部署、二维码部署 / 站点管理 / 任务管理 / 排班管理 / 任务报告 / 清洁配置 / 外设管理 /", templateId: "gmind.settings" },
    { id: "gmind.p7", end: "gmind", name: "缺省图", apply: "universal", models: null, note: "更换无任务、无地图、无站点、无二维码点、无排班等状态下的缺省图。", templateId: null },
    { id: "gmind.p11", end: "gmind", name: "清洁设置", apply: "per-model", models: null, note: "更换清扫、清洗、吸尘、尘推等清洁模式图标，具体模式按机型区分。", templateId: null },
    { id: "gmind.p13", end: "gmind", name: "日清页面", apply: "per-model", models: null, note: "更换滚刷、盘刷、HEPA、吸水扒、摄像头、传感器等日清检查图片。 / 按 S、SW、50、40、M4、M6 等机型分别配置，图片需对应各机型的检查内容。", templateId: null },
    { id: "gmind.p16", end: "gmind", name: "设备状态", apply: "per-model", models: null, note: "更换设备状态页的图标，包括清水过滤器、空气过滤器、边刷、水量、喷水泵、尘盒、尘箱、滤篮、吸风、急停、手自动、清洁速度、左防撞门、右防撞门等。 / 具体显示内容按机型区分。与设备在位", templateId: null },
    { id: "gmind.p22", end: "gmind", name: "设备在位检测", apply: "per-model", models: null, note: "更换设备在位检测页的图标，包括空气过滤器、尘盒、左防撞门、右防撞门等，具体显示内容按机型区分。 / 与设备状态页共用的设备图标，更换后同步更新。", templateId: null },
    { id: "gmind.p23", end: "gmind", name: "关于机器人", apply: "per-model", models: null, note: "更换关于机器人页面的机型图片。图片需与机型绑定，避免将 50 机型图片用于 S 机型等情况。", templateId: null },
    { id: "gmind.p24", end: "gmind", name: "手动页面", apply: "per-model", models: null, note: "更换清扫、清洗、吸尘、尘推等清洁模式图标，包含选中和未选中状态。 / 与清洁配置、手动、清洁模式选择等页面共用的图标，更换后同步更新，并适配各页面的显示尺寸。具体清洁模式按机型区分", templateId: null },
    { id: "gmind.p25", end: "gmind", name: "维护保养页面", apply: "per-model", models: null, note: "更换滚刷、盘刷、尘盒、机器人外观等维护保养图片，具体内容按机型区分。", templateId: null },
    { id: "gmind.p26", end: "gmind", name: "维护保养-引导页面", apply: "universal", models: null, note: "更换引导视频及配套引导文案。", templateId: null },
    { id: "gmind.p28", end: "gmind", name: "维护视频引导", apply: "universal", models: null, note: "更换维护操作引导视频。", templateId: null },
    { id: "gmind.p29", end: "gmind", name: "快捷", apply: "per-model", models: null, note: "更换快捷页面的图标及内容，具体配置按机型区分。", templateId: null },
    { id: "gmind.p30", end: "gmind", name: "任务进行中", apply: "per-model", models: null, note: "更换任务进行中页面的机型素材，素材需与当前机型一致。", templateId: null },
    { id: "gmind.clean_mode", end: "gmind", name: "清洁模式选择", apply: "per-model", models: null, note: "更换清扫、清洗、吸尘、尘推等清洁模式图标，包含选中和未选中状态。 / 与清洁配置、手动、清洁模式选择等页面共用的图标，更换后同步更新，并适配各页面的显示尺寸。具体清洁模式按机型区分", templateId: "gmind.clean_mode" },
    { id: "gmind.p32", end: "gmind", name: "主页未配置任务页面", apply: "per-model", models: null, note: "更换主页未配置任务时显示的机型素材，以及任务、排班、手动、回家、告警、快捷、维护、设置等入口图标。机型素材需与当前机型一致。", templateId: null },
    { id: "gmind.p33", end: "gmind", name: "定位页面/对桩定位", apply: "per-model", models: null, note: "更换对桩定位页面的机型素材，素材需与当前机型一致。", templateId: null },
    { id: "gmind.p34", end: "gmind", name: "定位页面/扫码定位", apply: "per-model", models: null, note: "更换扫码定位页面的机型素材，素材需与当前机型一致。", templateId: null },
    { id: "gmind.p35", end: "gmind", name: "机器人自检", apply: "universal", models: null, note: "配置机器人开始任务时的自检素材。", templateId: null },
    { id: "gmind.p36", end: "gmind", name: "回家自启动方式", apply: "per-model", models: null, note: "更换回家自启动方式页面的机型素材。", templateId: null },
    { id: "gmind.p37", end: "gmind", name: "把手放下", apply: "specific", models: ["S"], note: "配置放下把手的提示素材，适用于 S、小扫机型。", templateId: null },
    { id: "gmind.p38", end: "gmind", name: "告警引导-选择机型", apply: "universal", models: null, note: "更换告警引导中选择机型页面的素材。", templateId: null },
    { id: "gmind.p39", end: "gmind", name: "告警引导-视频页面", apply: "universal", models: null, note: "更换告警引导视频。", templateId: null },
    { id: "deploy.home", end: "deploy", name: "首页", apply: "per-model", models: null, note: "更换主页未配置时显示的机型素材，以及任务、排班、手动、回家、告警、快捷、维护、设置等入口图标。机型素材需与当前机型一致。", templateId: "deploy.home" },
    { id: "deploy.p4", end: "deploy", name: "设置", apply: "universal", models: null, note: "更换设置分类及各分类下功能项的图标，范围如下： / 部署 / 地图管理：本地部署、远程部署、二维码部署、试跑、客户培训 / 站点管理 / 任务管理 / 排班管理 / 任务报告 / ", templateId: null },
    { id: "deploy.p10", end: "deploy", name: "助力说明", apply: "per-model", models: null, note: "更换助力说明图片，图片需与当前机型一致。", templateId: null },
    { id: "deploy.p12", end: "deploy", name: "缺省图", apply: "universal", models: null, note: "更换无任务、无地图、无站点、无二维码点、无排班等状态下的缺省图。", templateId: null },
    { id: "deploy.p15", end: "deploy", name: "场景", apply: "universal", models: null, note: "更换场景说明及策略差异图标。", templateId: null },
    { id: "deploy.p16", end: "deploy", name: "本地部署- 地形与点", apply: "universal", models: null, note: "更换本地部署流程中“地形与点”的图标，包括添加外设点（工作站、充电桩）、添加维护点、添加虚拟墙、绘制其他地形和绘制其他点。", templateId: null },
    { id: "deploy.p17", end: "deploy", name: "添加外设", apply: "universal", models: null, note: "更换添加外设页面的图片。", templateId: null },
    { id: "deploy.p18", end: "deploy", name: "编辑地图/地形", apply: "per-model", models: null, note: "更换地形图标，具体内容按机型区分。", templateId: null },
    { id: "deploy.p20", end: "deploy", name: "编辑地图/点", apply: "per-model", models: null, note: "更换点位图标，具体内容按机型区分。", templateId: null },
    { id: "deploy.p22", end: "deploy", name: "本地部署- 区域与路径", apply: "universal", models: null, note: "更换本地部署流程中“区域与路径”的图标，包括框选区域、自动分区和录制路径。", templateId: null },
    { id: "deploy.p23", end: "deploy", name: "设备自检", apply: "per-model", models: null, note: "更换设备自检图片，按机型分别配置。", templateId: null },
    { id: "deploy.p24", end: "deploy", name: "任务进行中", apply: "per-model", models: null, note: "更换任务进行中页面的机型素材，素材需与当前机型一致。", templateId: null },
    { id: "deploy.p25", end: "deploy", name: "定位-对桩定位", apply: "per-model", models: null, note: "更换对桩定位页面的机型素材，素材需与当前机型一致。", templateId: null },
    { id: "deploy.p26", end: "deploy", name: "定位-扫码定位", apply: "per-model", models: null, note: "更换扫码定位页面的机型素材，素材需与当前机型一致。", templateId: null },
    { id: "deploy.p27", end: "deploy", name: "定位-推行定位", apply: "per-model", models: null, note: "更换推行定位页面的机型素材，素材需与当前机型一致。", templateId: null },
    { id: "deploy.p28", end: "deploy", name: "外设管理", apply: "universal", models: null, note: "更换外设管理页面的图标。", templateId: null },
    { id: "deploy.p29", end: "deploy", name: "清洁模式选择", apply: "per-model", models: null, note: "更换清扫、清洗、吸尘、尘推等清洁模式图标，包含选中和未选中状态。 / 与清洁配置、手动、清洁模式选择等页面共用的图标，更换后同步更新，并适配各页面的显示尺寸。具体清洁模式按机型区分", templateId: null },
    { id: "deploy.p30", end: "deploy", name: "清洁配置", apply: "per-model", models: null, note: "更换清扫、清洗、吸尘、尘推等清洁模式图标，具体模式按机型区分。", templateId: null },
    { id: "deploy.p31", end: "deploy", name: "日清", apply: "per-model", models: null, note: "更换滚刷、盘刷、HEPA、吸水扒、摄像头、传感器等日清检查图片。 / 按 S、SW、50、40、M4、M6 等机型分别配置，图片需对应各机型的检查内容。", templateId: null },
    { id: "deploy.p33", end: "deploy", name: "手动", apply: "per-model", models: null, note: "更换清扫、清洗、吸尘、尘推等清洁模式图标，包含选中和未选中状态。 / 与清洁配置、手动、清洁模式选择等页面共用的图标，更换后同步更新，并适配各页面的显示尺寸。具体清洁模式按机型区分", templateId: null },
    { id: "deploy.p34", end: "deploy", name: "维护保养清单", apply: "per-model", models: null, note: "更换滚刷、盘刷、尘盒、机器人外观、HEPA 过滤器、滤毛、滤篮、V 字吸水扒等维护保养图片，具体内容按机型区分。", templateId: null },
    { id: "deploy.p38", end: "deploy", name: "无法对桩", apply: "universal", models: null, note: "更换无法对桩页面的素材及提示文案。", templateId: null },
    { id: "deploy.p39", end: "deploy", name: "学习引导", apply: "universal", models: null, note: "更换学习引导视频及配套文案。", templateId: null },
    { id: "deploy.p40", end: "deploy", name: "快捷页面", apply: "per-model", models: null, note: "更换快捷页面的图标及内容，具体配置按机型区分。", templateId: null },
    { id: "deploy.p41", end: "deploy", name: "告警引导重启页面", apply: "universal", models: null, note: "配置告警引导重启页面的素材。", templateId: null },
    { id: "deploy.p42", end: "deploy", name: "告警引导页面-选择机型", apply: "universal", models: null, note: "更换告警引导中选择机型页面的素材。", templateId: null },
    { id: "deploy.p43", end: "deploy", name: "告警引导-视频页面", apply: "universal", models: null, note: "更换告警引导视频。", templateId: null },
      { id: "mobile.home", end: "mobile", name: "主页", apply: "per-model", models: null, note: "更换机器人、待处理、我的报事等入口图标，以及底部首页、机器人、产品教程、我的导航图标。 / 更换添加机器、登记保修、产品交付、意见反馈、设备保养、更多等功能图标，并配置机型素材。", templateId: "mobile.home" },
    { id: "mobile.p4", end: "mobile", name: "产品教程", apply: "per-model", models: null, note: "更换产品教程页面的机型素材。", templateId: null },
    { id: "mobile.mira", end: "mobile", name: "视频教程-mira", apply: "universal", models: null, note: "更换 mira 视频教程中的机型封面。", templateId: null },
    { id: "mobile.p6", end: "mobile", name: "机器人", apply: "per-model", models: null, note: "更换机器人列表中的机型素材。", templateId: null },
    { id: "mobile.p7", end: "mobile", name: "更多页面", apply: "universal", models: null, note: "更换更多页面的图标。", templateId: null },
    { id: "mobile.p8", end: "mobile", name: "我的", apply: "universal", models: null, note: "更换我的页面的图标。", templateId: null }
  ];

  // Developer-facing HTML prototype cases, selected from the three source sheets.
  // These are coded page mockups, not Qt/Android/Flutter builds or release targets.
  const nativePreviewPages = {
    gmind: ['gmind.home', 'gmind.p24', 'gmind.p29', 'gmind.p28', 'gmind.p25'],
    deploy: ['deploy.home', 'deploy.p33', 'deploy.p40', 'deploy.p34', 'deploy.p39'],
    mobile: ['mobile.home', 'mobile.p4', 'mobile.p7', 'mobile.p6', 'mobile.mira']
  };

  function addNativeCase(pageId, nativeType, designWidth, designHeight, slots) {
    const page = pages.find(p => p.id === pageId);
    if (!page) return;
    let tpl = templates.find(t => t.id === pageId);
    if (!tpl) {
      tpl = { id: pageId, end: page.end, name: page.name, glyph: 'device', templateVersion: 1, slots: [] };
      templates.push(tpl);
    }
    tpl.nativeType = nativeType;
    tpl.designWidth = designWidth;
    tpl.ratio = designWidth / designHeight;
    tpl.bg = null;
    if (slots) tpl.slots = slots;
    page.templateId = tpl.id;
  }
  const iconText = (pageId, key, label, glyph, kind='icon') => {
    const iconId = pageId + '.' + key;
    const textId = iconId + '.text';
    return [
      { id: iconId, label: '图标·' + label, kind, group: 'native.' + key, asset: glyph, textSlot: textId, text: { 'zh-Hans': label }, timing: 'next_enter' },
      { id: textId, label: '文案·' + label, kind: 'text', text: { 'zh-Hans': label }, maxChars: 24, timing: 'next_enter' }
    ];
  };
  const visual = (pageId, key, label, kind='image', asset='img_empty') => ({ id: pageId + '.' + key, label, kind, asset, group: 'native.' + key, timing: kind === 'video' ? 'after_playback' : 'next_enter' });
  const copy = (pageId, key, label, text) => ({ id: pageId + '.' + key, label, kind: 'text', maxChars: 80, text: { 'zh-Hans': text || label }, timing: 'next_enter' });

  addNativeCase('gmind.home', 'gmind-home', 1024, 600);
  addNativeCase('gmind.p24', 'gmind-manual', 1024, 600, [
    ...iconText('gmind.p24', 'sweep', '清扫', 'ic_sweep', 'mode'),
    ...iconText('gmind.p24', 'scrub', '清洗', 'ic_scrub', 'mode'),
    ...iconText('gmind.p24', 'vacuum', '吸尘', 'ic_vacuum', 'mode'),
    ...iconText('gmind.p24', 'dust', '尘推', 'ic_dust', 'mode'),
    copy('gmind.p24', 'tip', '操作提示', '请选择清洁模式，点击开始执行任务')
  ]);
  addNativeCase('gmind.p29', 'gmind-quick', 1024, 600, [
    ...iconText('gmind.p29', 'task', '快捷任务', 'ic_task'),
    ...iconText('gmind.p29', 'scan', '扫一扫', 'ic_map'),
    ...iconText('gmind.p29', 'wifi', 'WIFI', 'ic_wifi'),
    ...iconText('gmind.p29', 'direction', '方向切换', 'ic_sliders'),
    ...iconText('gmind.p29', 'connect', '连接机器人', 'ic_manual'),
    copy('gmind.p29', 'tip', '底部控制', '音量与清洁控制')
  ]);
  addNativeCase('gmind.p25', 'gmind-maintenance', 1024, 600, [
    visual('gmind.p25', 'outer', '外观擦拭', 'image', 'native_outer_gmind'),
    visual('gmind.p25', 'brush', '边刷', 'image', 'native_brush_gmind'),
    visual('gmind.p25', 'roller', '滚刷', 'image', 'native_roller_gmind'),
    visual('gmind.p25', 'squeegee', '尘盒', 'image', 'native_dustbox_gmind'),
    visual('gmind.p25', 'hepa', 'HEPA 过滤器', 'image', 'img_empty'),
    visual('gmind.p25', 'sensor', '传感器', 'image', 'img_empty')
  ]);
  addNativeCase('gmind.p28', 'gmind-video', 1024, 600, [
    copy('gmind.p28', 'title', '维护视频引导', '维护视频引导'),
    visual('gmind.p28', 'video', '维护引导视频', 'video', 'vid_maint')
  ]);

  addNativeCase('deploy.home', 'deploy-home', 1280, 800, [
    ...iconText('deploy.home', 'entry_task', '任务', 'ic_task'),
    ...iconText('deploy.home', 'entry_schedule', '排班', 'ic_schedule'),
    ...iconText('deploy.home', 'entry_manual', '手动', 'ic_manual'),
    ...iconText('deploy.home', 'entry_home', '回家', 'ic_home'),
    visual('deploy.home', 'robot_img', '机型图片', 'image', 'img_robot_s'),
    copy('deploy.home', 'location', '地图位置', '10F梯控'),
    copy('deploy.home', 'map_action', '地图操作', '地图管理')
  ]);
  addNativeCase('deploy.p33', 'deploy-manual', 1280, 800, [
    copy('deploy.p33', 'tip', '操作提示', '当前处于手动操作，点击开始进入手动清洁'),
    ...iconText('deploy.p33', 'scrub', '清洗', 'ic_scrub', 'mode'),
    ...iconText('deploy.p33', 'sweep', '尘推', 'ic_dust', 'mode'),
    copy('deploy.p33', 'side', '档位选项', '标准')
  ]);
  addNativeCase('deploy.p40', 'deploy-quick', 1280, 800, [
    ...iconText('deploy.p40', 'task', '快捷任务', 'ic_task'),
    ...iconText('deploy.p40', 'scan', '扫一扫', 'ic_map'),
    ...iconText('deploy.p40', 'wifi', 'WIFI', 'ic_wifi'),
    ...iconText('deploy.p40', 'direction', '方向切换', 'ic_sliders'),
    ...iconText('deploy.p40', 'water', '急速喷水', 'ic_scrub'),
    ...iconText('deploy.p40', 'filter', '过滤系统', 'ic_wrench'),
    copy('deploy.p40', 'volume', '音量控制', '音量控制')
  ]);
  addNativeCase('deploy.p34', 'deploy-maintenance', 1280, 800, [
    visual('deploy.p34', 'outer', '外观擦拭', 'image', 'native_outer_deploy'),
    visual('deploy.p34', 'brush', '尘刷', 'image', 'native_brush_deploy'),
    visual('deploy.p34', 'hepa', 'HEPA过滤器', 'image', 'native_filter_deploy'),
    visual('deploy.p34', 'roller', '滤毛', 'image', 'native_roller_deploy'),
    visual('deploy.p34', 'water', '污水箱滤篮', 'image', 'native_basket_deploy'),
    visual('deploy.p34', 'squeegee', '污水箱滤网', 'image', 'native_mesh_deploy')
  ]);
  addNativeCase('deploy.p39', 'deploy-video', 1280, 800, [
    copy('deploy.p39', 'title', '学习引导', '外观擦拭引导'),
    visual('deploy.p39', 'video', '学习引导视频', 'video', 'vid_learn'),
    copy('deploy.p39', 'step1', '步骤一', '使用干净的无尘布擦拭机器人外观、头盖、两侧及下方的干净布'),
    copy('deploy.p39', 'step2', '步骤二', '使用干净的无尘布擦拭机器人 3D 激光、前后视摄像头及传感器')
  ]);

  addNativeCase('mobile.home', 'mobile-home', 390, 868);
  addNativeCase('mobile.p4', 'mobile-tutorials', 390, 868, [
    copy('mobile.p4', 'title', '页面标题', '产品教程'),
    copy('mobile.p4', 'subtitle', '副标题', '解决您使用过程中的一切烦恼'),
    ...iconText('mobile.p4', 'video', '贴心产品服务介绍', 'ic_task'),
    ...iconText('mobile.p4', 'guide', '日常维护小知识', 'ic_wrench'),
    ...iconText('mobile.p4', 'browse', '随时随地查看', 'ic_map'),
    visual('mobile.p4', 'mira', 'Mira', 'image', 'native_mira'),
    visual('mobile.p4', 'marvel', 'Marvel', 'image', 'native_marvel'),
    visual('mobile.p4', 'beetle', 'Beetle', 'image', 'native_beetle'),
    visual('mobile.p4', 'one', 'OMNIE', 'image', 'native_omnie'),
    visual('mobile.p4', 's', 'S系列', 'image', 'native_robot_s'),
    visual('mobile.p4', 'sw', 'SW系列', 'image', 'native_robot_s')
  ]);
  addNativeCase('mobile.p7', 'mobile-more', 390, 868, [
    ...iconText('mobile.p7', 'alert', '告警列表', 'ic_bell'),
    ...iconText('mobile.p7', 'report', '任务报告', 'ic_report'),
    ...iconText('mobile.p7', 'warranty', '登记报修', 'ic_wrench'),
    ...iconText('mobile.p7', 'service', '服务记录', 'ic_schedule'),
    ...iconText('mobile.p7', 'schedule', '排班任务', 'ic_schedule'),
    ...iconText('mobile.p7', 'map', '地图管理', 'ic_map'),
    ...iconText('mobile.p7', 'settings', '设置', 'ic_gear'),
    ...iconText('mobile.p7', 'favorite', '重点关注', 'ic_bell'),
    ...iconText('mobile.p7', 'rename', '修改名称', 'ic_sliders'),
    ...iconText('mobile.p7', 'about', '关于机器', 'ic_manual'),
    ...iconText('mobile.p7', 'group', '机器分组', 'ic_map'),
    ...iconText('mobile.p7', 'unbind', '解绑机器人', 'ic_wrench')
  ]);
  addNativeCase('mobile.p6', 'mobile-robots', 390, 868, [
    copy('mobile.p6', 'title', '页面标题', '我的机器人'),
    visual('mobile.p6', 'robot', '机器人图片', 'image', 'native_robot_s'),
    copy('mobile.p6', 'model', '机器人名称', 'NT7-Mira 商用清洁机器人'),
    copy('mobile.p6', 'status', '运行状态', '工作中 · 在线')
  ]);
  addNativeCase('mobile.mira', 'mobile-video', 390, 868, [
    copy('mobile.mira', 'title', '页面标题', 'Mira'),
    visual('mobile.mira', 'cover', '视频封面', 'image', 'native_mira'),
    visual('mobile.mira', 'video', '视频教程', 'video', 'vid_learn'),
    copy('mobile.mira', 'description', '视频说明', '产品使用与维护视频教程')
  ]);

  const audit = [
    { at: '2026-11-28 14:20', who: 'lin', role: '发布管理员', action: '发布内容', target: 'gmind/S · v16 → v17', detail: '2 处改动，8 台目标设备', result: '完成' },
    { at: '2026-11-28 14:02', who: 'chen', role: '内容运营', action: '提交审核', target: 'gmind/S · v17', detail: '首页标题、入口图标', result: '通过' },
    { at: '2026-11-27 17:45', who: 'zhao', role: '本地化', action: '补充翻译', target: 'gmind/S · ar', detail: '12 条文案', result: '完成' },
    { at: '2026-11-26 10:11', who: 'chen', role: '内容运营', action: '替换素材', target: 'gmind/S · 机型图', detail: 'img_robot_s → 新 S 机型图', result: '完成' },
    { at: '2026-11-25 09:30', who: 'lin', role: '发布管理员', action: '回滚', target: 'gmind/S · v16', detail: '阿拉伯语缺音频，回滚', result: '完成' }
  ];

  const baseVersion = { gmind: 17, deploy: 12, mobile: 8 };
  ends.forEach(e => models.forEach(m => {
    const k = e.id + '|' + m;
    if (!bundles[k]) bundles[k] = { version: baseVersion[e.id] || 1, templateVersion: 1, locales: ['zh-Hans', 'en'] };
  }));

  // 首页文案区域：演示模板声明。真实客户端需提供相同资源键与区域映射。
  const homeTemplate = templates.find(t => t.id === 'gmind.home');
  [
    ['entry_task', '任务', [3, 30.5, 19, 7], 28],
    ['entry_schedule', '排班', [26, 30.5, 19, 7], 28],
    ['entry_manual', '手动', [3, 67, 19, 7], 28],
    ['entry_home', '回家', [26, 67, 19, 7], 28],
    ['tab_alert', '告警', [13.2, 87.5, 8, 7], 24],
    ['tab_maint', '维护保养', [35, 87.5, 13, 7], 24],
    ['tab_quick', '快捷', [61.4, 87.5, 9, 7], 24],
    ['tab_setting', '设置', [85.5, 87.5, 9, 7], 24]
  ].forEach(([key, text, rect, size]) => {
    const id = 'gmind.home.' + key + '.text';
    homeTemplate.slots.find(s => s.id === 'gmind.home.' + key).textSlot = id;
    homeTemplate.slots.push({ id, label: '文案·' + text, kind: 'text', rect, font: {def:size}, maxChars:20,
      text: {'zh-Hans':text}, coverBackground:'#f9fcff', timing:'next_enter' });
  });

  const AUDIO_SAMPLES = { '01011': '01011-task_pause', '01012': '01012-continuetask', '01016': '01016-init_succeed', '01021': '01021-checkfloor', '01045': '01045-booster' };
  audio.forEach(a => { if (AUDIO_SAMPLES[a.id]) a.src = { 'zh-Hans': 'assets/audio/' + AUDIO_SAMPLES[a.id] + '.wav' }; });

  const branchPages = Object.fromEntries(branches.map(b => [b.id, pages.filter(p=>b.ends.includes(p.end)).map(p => p.id)]));
  const branchAudio = Object.fromEntries(branches.map(b=>[b.id,b.line==='robot'?audio.map(a=>a.id):[]]));
  return { branchAudio, branchPages, nativePreviewPages, nativeDemoAssets, mobileModels, ends, models, locales, branches, softwareBranches, capabilities, assets, templates, pages, audio, devices, bundles, releases, audioScenes, audit };
})();
