/* Hand-built HTML prototype screens reconstructed from workbook references.
   These are not native Qt, Android, or Flutter builds and are never runtime proof. */
window.NATIVE_PREVIEW = (() => {
  const PAGE_IDS = {
    gmind: ['gmind.home', 'gmind.p24', 'gmind.p29', 'gmind.p28', 'gmind.p25'],
    deploy: ['deploy.home', 'deploy.p33', 'deploy.p40', 'deploy.p34', 'deploy.p39'],
    mobile: ['mobile.home', 'mobile.p4', 'mobile.p7', 'mobile.p6', 'mobile.mira']
  };
  function render(tpl, helpers) {
    const { state, value, assetOf, imageUrl, svg, esc, published, interactive=true } = helpers;
    const w=tpl.designWidth||1024,h=Math.round(w/(tpl.ratio||1.7));
    const slots=new Map(tpl.slots.map(s=>[s.id,s]));
    const val=id=>{
      const current=value(tpl.id,id,published);
      return !published&&state.slot===id&&state.dockSelectedAsset?{...current,asset:state.dockSelectedAsset}:current;
    };
    const slot=(id,content,cls='',label='')=>{
      const s=slots.get(id); if(!s)return content;
      const action=interactive?`data-act="select-slot" data-slot="${esc(id)}" data-group="${esc(s.group||'')}" role="button" tabindex="0"`:'';
      return `<div class="native-target ${cls} ${state.slot===id?'is-selected':''} ${state.runSelectedMode===id?'is-run-selected':''}" ${action} aria-label="${esc(label||s.label)}" title="${esc(s.label)}">${content}</div>`;
    };
    const text=(id,fallback)=>{
      const s=slots.get(id); if(!s)return fallback||'';
      const v=val(id),current=String(v.text?.[state.locale]||'').trim();
      const source=String(v.text?.['zh-Hans']||s.text?.['zh-Hans']||fallback||'');
      return esc(current||source);
    };
    const asset=(id)=>assetOf(val(id));
    const icon=(id,fallback='grid',label='')=>{
      const a=asset(id),url=a&&(imageUrl(a.id)||a.src);
      const visual=url?`<img src="${url}" alt="">`:svg(a?.glyph||fallback,'native-icon');
      const target=slot(id,visual,'native-icon-target',label||slots.get(id)?.label);
      const textId=slots.get(id)?.textSlot;
      return `<div class="native-entry">${target}${textId?slot(textId,`<span>${text(textId,label)}</span>`,'native-label-target',label):''}</div>`;
    };
    const image=(id,fallback='robot')=>{
      const a=asset(id),url=a&&(imageUrl(a.id)||a.src);
      if(url)return `<img class="native-uploaded-image" src="${url}" alt="${esc(a.name)}">`;
      if(a?.model||a?.art==='robot')return robotArt(a.model||state.model);
      return `<span class="native-art native-art-${esc(fallback)}" aria-hidden="true"><i></i><b></b><em></em></span>`;
    };
    const imageTarget=(id,fallback,label)=>slot(id,image(id,fallback),'native-image-target',label);
    const video=(id,label)=>{
      const a=asset(id),url=a&&(imageUrl(a.id)||a.src);
      const content=url&&a.kind==='video'
        ? `<video src="${url}" controls playsinline aria-label="${esc(label)}"></video>`
        : `<div class="native-video-placeholder"><span class="video-scene"><i class="video-robot"></i><b></b></span><span class="video-disclaimer">演示画面 · 原始视频素材待提供</span><span class="video-play">${svg('play')}</span></div>`;
      return slot(id,content,'native-video-target',label);
    };
    const status=(mode='robot')=>`<div class="native-status ${mode}"><span>${mode==='mobile'?'14:12':'A　♧　▣'}</span><span>◉ ◌ ▰ ▴ ▾　76% ▣　17:19</span></div>`;
    const backTitle=(title)=>`<header class="native-title"><span class="native-back">‹</span><b>${esc(title)}</b><span class="native-title-action">${tpl.nativeType.includes('maintenance')?'维护视频引导':''}</span></header>`;
    const footer=(labels=['告警','维护保养','快捷','设置'])=>`<nav class="native-robot-nav">${labels.map((n,i)=>`<div class="native-nav-item"><span class="nav-symbol">${svg(['bell','wrench','sliders','gear'][i])}</span><span>${esc(n)}</span></div>`).join('')}</nav>`;
    const mobileNav=(active='首页')=>`<nav class="native-mobile-nav">${['首页','机器人','产品教程','我的'].map((n,i)=>`<div class="${n===active?'active':''}">${svg(['home','robot','video','gear'][i])}<span>${n}</span></div>`).join('')}</nav>`;
    const gmindHome=()=>`<div class="native-screen gmind-home">
      ${status()}<div class="gmind-home-main"><div class="gmind-home-grid">
        ${[['gmind.home.entry_task','任务','broom'],['gmind.home.entry_schedule','排班','calendar'],['gmind.home.entry_manual','手动','robot'],['gmind.home.entry_home','回家','home']].map(([id,label,glyph])=>`<div class="gmind-home-card">${icon(id,glyph,label)}</div>`).join('')}
      </div><section class="gmind-task-card"><div class="task-place"><span>●</span> Ssxccq <button>切换地图</button></div><p>全场任务20261111_02</p><div class="task-stats"><div><b>112.5 m²</b><small>清洁面积</small></div><div><b>00:22:30</b><small>预计时间</small></div></div><div class="task-mode"><span>清洗　◆</span><span>预览</span></div><button class="task-play">▶</button></section></div>
      ${footer()}</div>`;
    const deployHome=()=>`<div class="native-screen deploy-home">
      ${status()}<div class="deploy-home-main"><div class="deploy-home-grid">
        ${[['deploy.home.entry_task','任务','broom'],['deploy.home.entry_schedule','排班','calendar'],['deploy.home.entry_manual','手动','robot'],['deploy.home.entry_home','回家','home']].map(([id,label,glyph])=>`<div class="deploy-home-card">${icon(id,glyph,label)}</div>`).join('')}
      </div><section class="deploy-robot-panel"><div class="task-place"><span>${svg('pin')}</span> 10F梯控<button>地图管理</button></div><div class="robot-art-large">${imageTarget('deploy.home.robot_img','robot','机型图片')}</div><span class="deploy-unassigned">未配置任务</span></section></div>${footer()}</div>`;
    const gmindManual=()=>`<div class="native-screen gmind-manual">${status()}${backTitle('手动')}<div class="manual-stage"><div class="manual-grid">${[['gmind.p24.sweep','清扫','broom'],['gmind.p24.scrub','清洗','scrub'],['gmind.p24.vacuum','吸尘','vacuum'],['gmind.p24.dust','尘推','dust']].map(([id,n,g])=>`<div class="manual-card">${icon(id,g,n)}</div>`).join('')}</div><div class="manual-message">${slot('gmind.p24.tip',`<span>${text('gmind.p24.tip','请选择清洁模式，点击开始执行任务')}</span>`,'native-copy-target','操作提示')}</div><button class="manual-start">${state.runRunning ? "■ 停止" : "▶"}</button></div><div class="native-bottom-status">◉　◌　▣　Wi-Fi　75%　17:57</div></div>`;
    const deployManual=()=>`<div class="native-screen deploy-manual">${status()}${backTitle('手动')}<div class="deploy-manual-body"><main><div class="deploy-alert">${slot('deploy.p33.tip',`<span>${text('deploy.p33.tip','当前处于手动操作，点击开始进入手动清洁')}</span>`,'native-copy-target','操作提示')}</div><div class="deploy-mode-grid">${[['deploy.p33.scrub','清洗','scrub'],['deploy.p33.sweep','尘推','dust']].map(([id,n,g])=>`<div class="deploy-mode-card">${icon(id,g,n)}</div>`).join('')}</div><button class="manual-start">${state.runRunning ? "■ 停止" : "▶"}</button></main><aside class="deploy-gear"><span>档位</span><span>轻柔</span><b>标准</b><span>强劲</span><button>参数配置</button></aside></div></div>`;
    const gmindQuick=()=>`<div class="native-screen gmind-quick">${status()}${backTitle('快捷')}<div class="quick-layout"><div class="quick-shortcuts">${[['gmind.p29.task','快捷任务','check'],['gmind.p29.scan','扫一扫','scan']].map(([id,n,g])=>`<div class="quick-shortcut">${icon(id,g,n)}</div>`).join('')}</div><div class="quick-settings">${[['gmind.p29.wifi','WIFI','wifi'],['gmind.p29.direction','方向切换','sliders'],['gmind.p29.connect','连接机器人','robot']].map(([id,n,g])=>`<div class="quick-setting">${icon(id,g,n)}</div>`).join('')}</div></div><div class="quick-controls"><span>◖♪</span><i></i></div></div>`;
    const deployQuick=()=>`<div class="native-screen deploy-quick">${status()}${backTitle('快捷')}<div class="deploy-quick-body"><div class="quick-shortcuts">${[['deploy.p40.task','快捷任务','check'],['deploy.p40.scan','扫一扫','scan']].map(([id,n,g])=>`<div class="quick-shortcut">${icon(id,g,n)}</div>`).join('')}</div><div class="deploy-quick-settings">${[['deploy.p40.wifi','WIFI','wifi'],['deploy.p40.direction','方向切换','sliders'],['deploy.p40.water','急速喷水','scrub'],['deploy.p40.filter','过滤系统','wrench']].map(([id,n,g])=>`<div class="quick-setting">${icon(id,g,n)}</div>`).join('')}</div></div><div class="quick-controls"><span>◖♪</span>${slot('deploy.p40.volume','<i></i>','volume-control','音量控制')}</div></div>`;
    const maintenance=(prefix,deploy=false)=>{
      const ids=deploy?['outer','brush','hepa','roller','water','squeegee']:['outer','brush','roller','squeegee','hepa','sensor'];
      const labels=deploy?['外观擦拭','尘刷','HEPA过滤器','滤毛','污水箱滤篮','污水箱滤网']:['外观擦拭','边刷','滚刷','尘盒','HEPA过滤器','传感器'];
      return `<div class="native-screen ${deploy?'deploy-maintenance':'gmind-maintenance'}">${status()}${backTitle('维护保养')}<div class="maintenance-filters"><button>维护清单　⌄</button><button>全部　⌄</button><span>耗材更换</span><button>全部　⌄</button></div><div class="maintenance-grid">${ids.map((key,i)=>{
        const id=`${prefix}.${key}`;
        return `<article class="maintenance-card">${imageTarget(id,['robot','brush','roller','box','filter','sensor'][i],labels[i])}<div class="maintenance-card-copy"><b>${esc(labels[i])}</b><small>${i%2?'三个步骤':'两个步骤'}</small><button>视频引导　›</button></div></article>`;
      }).join('')}</div></div>`;
    };
    const videoPage=(type)=>{
      const mobile=type==='mobile-video',deploy=type==='deploy-video',prefix=mobile?'mobile.mira':deploy?'deploy.p39':'gmind.p28';
      if(mobile)return `<div class="native-screen mobile-screen mobile-video">${status('mobile')}${backTitle('Mira')}<div class="mobile-video-hero"><b>${slot('mobile.mira.title',text('mobile.mira.title','MIRA'),'native-copy-target','页面标题')}</b><span>产品使用与维护视频教程</span>${imageTarget('mobile.mira.cover','robot','视频封面')}</div>${video('mobile.mira.video','视频教程')}${slot('mobile.mira.description',`<span>${text('mobile.mira.description','产品使用与维护视频教程')}</span>`,'native-copy-target','视频说明')}<div class="android-system-nav">◀　○　□</div></div>`;
      if(deploy)return `<div class="native-screen deploy-video">${status()}<div class="video-page-title">${slot('deploy.p39.title',`<b>${text('deploy.p39.title','外观擦拭引导')}</b>`,'native-copy-target','页面标题')}<button>×</button></div><div class="deploy-video-body">${video('deploy.p39.video','学习引导视频')}<aside>${[['step1','1'],['step2','2']].map(([key,n])=>`<div class="video-step"><b>${n}</b>${slot(`deploy.p39.${key}`,`<span>${text(`deploy.p39.${key}`,key==='step1'?'使用干净的无尘布擦拭机器人外观':'擦拭激光、摄像头及传感器')}</span>`,'native-copy-target',`步骤${n}`)}</div>`).join('')}</aside></div></div>`;
      return `<div class="native-screen gmind-video">${status()}<div class="video-page-title">${slot('gmind.p28.title',`<b>${text('gmind.p28.title','维护视频引导')}</b>`,'native-copy-target','页面标题')}<button>×</button></div>${video('gmind.p28.video','维护引导视频')}</div>`;
    };
    const mobileHome=()=>`<div class="native-screen mobile-screen mobile-home">${status('mobile')}<header class="mobile-welcome"><b>欢迎</b><span>▣　▤</span></header><div class="mobile-stats">${[['mobile.home.entry_add','46','机器人','robot'],['mobile.home.entry_report','30','待处理','check'],['mobile.home.entry_warranty','842','我的报事','bell']].map(([id,n,l,g])=>`<div class="mobile-stat-card">${slot(id,svg(asset(id)?.glyph||g),'native-stat-icon',l)}<b>${n}</b>${slot(slots.get(id)?.textSlot,`<span>${text(slots.get(id)?.textSlot,l)}</span>`,'native-stat-label',l)}</div>`).join('')}</div><div class="mobile-section-title">${slot('mobile.home.title',`<b>${text('mobile.home.title','工作日报')}</b>`,'native-copy-target','页面标题')}<span>更多　➜</span></div><div class="mobile-order-card"><small>B23-云平台　 <span>12.17</span></small><div class="mobile-robot-row">${imageTarget('mobile.home.banner','robot','首页机器人图')}<div><b>56936.78</b><span>清洁面积(ft²)</span><strong>9.01</strong><small>清洁时长(h)</small></div></div><div class="mobile-card-actions"><span>0.00　　56936.78　　6318</span><span>清洁效率</span></div><div class="mobile-pagination">━━　━　━　━</div></div><div class="mobile-home-shortcuts"><div>${svg('plus')}<span>添加机器人</span></div><div>${svg('wrench')}<span>登记报修</span></div><div>${svg('layers')}<span>产品交付</span></div></div>${mobileNav('首页')}<div class="android-system-nav">▤　○　□</div></div>`;
    const mobileTutorials=()=>`<div class="native-screen mobile-screen mobile-tutorials">${status('mobile')}<div class="mobile-tutorial-intro">${slot('mobile.p4.title',`<b>${text('mobile.p4.title','产品教程')}</b>`,'native-copy-target','页面标题')}<p>${text('mobile.p4.subtitle','解决您使用过程中的一切烦恼')}</p><div class="tutorial-orbit"><div class="tutorial-bot"><i></i><b></b></div></div><div class="tutorial-actions">${[['mobile.p4.video','贴心产品服务介绍','blue'],['mobile.p4.guide','日常维护小知识','cyan'],['mobile.p4.browse','随时随地查看','green']].map(([id,n,c])=>`<div class="tutorial-action ${c}">${icon(id,'video',n)}</div>`).join('')}</div></div><div class="mobile-product-grid">${[['mira','Mira'],['marvel','Marvel'],['beetle','Beetle'],['one','OMNIE'],['s','S'],['sw','SW']].map(([k,n])=>`<article>${imageTarget(`mobile.p4.${k}`,'robot',n)}<b>${esc(n)}</b></article>`).join('')}</div>${mobileNav('产品教程')}<div class="android-system-nav">▤　○　□</div></div>`;
    const mobileMore=()=>`<div class="native-screen mobile-screen mobile-more">${status('mobile')}${backTitle('更多')}<div class="more-groups"><h4>告警与任务</h4><div class="more-grid">${[['alert','告警列表','bell'],['report','任务报告','layers']].map(([k,n,g])=>`<div class="more-item">${icon(`mobile.p7.${k}`,g,n)}</div>`).join('')}<h4 class="more-group-title">售后服务</h4>${[['warranty','登记报修','wrench'],['service','服务记录','check']].map(([k,n,g])=>`<div class="more-item">${icon(`mobile.p7.${k}`,g,n)}</div>`).join('')}<h4 class="more-group-title">更多功能</h4>${[['schedule','排班任务','calendar'],['map','地图管理','map'],['settings','设置','gear'],['favorite','重点关注','bell'],['rename','修改名称','sliders'],['about','关于机器','robot'],['group','机器分组','layers'],['unbind','解绑机器人','wrench']].map(([k,n,g])=>`<div class="more-item">${icon(`mobile.p7.${k}`,g,n)}</div>`).join('')}</div></div><div class="android-system-nav">▤　○　□</div></div>`;
    const mobileRobots=()=>`<div class="native-screen mobile-screen mobile-robots">${status('mobile')}<header class="mobile-robot-head"><b>全部　在线　离线</b><span>⌕</span></header><div class="mobile-model-filters"><span>全部</span><span>M4</span><span>M6</span><span>S</span><span>SW</span><span>40</span></div><div class="mobile-robot-hero">${imageTarget('mobile.p6.robot','robot','机器人图片')}</div><div class="mobile-robot-tabs"><b>我的机器人(1)</b><span>机器分组</span></div><article class="mobile-robot-card"><div class="robot-card-copy"><b>${slot('mobile.p6.model',text('mobile.p6.model','N17-Mira 软件测试样机-杨美蕾'),'native-copy-target','机器人名称')}</b><span>TEST00-0000-000-N017</span>${slot('mobile.p6.status',`<small>${text('mobile.p6.status','离线')}</small>`,'native-copy-target','运行状态')}</div></article><p class="mobile-empty-note">没有更多数据了</p>${mobileNav('机器人')}<div class="android-system-nav">▤　○　□</div></div>`;
    const className=tpl.nativeType;
    const body={
      'gmind-home':gmindHome,'deploy-home':deployHome,'gmind-manual':gmindManual,'deploy-manual':deployManual,
      'gmind-quick':gmindQuick,'deploy-quick':deployQuick,
      'gmind-maintenance':()=>maintenance('gmind.p25',false),'deploy-maintenance':()=>maintenance('deploy.p34',true),
      'gmind-video':()=>videoPage('gmind-video'),'deploy-video':()=>videoPage('deploy-video'),
      'mobile-home':mobileHome,'mobile-tutorials':mobileTutorials,'mobile-more':mobileMore,'mobile-robots':mobileRobots,'mobile-video':()=>videoPage('mobile-video')
    }[className];
    if(!body)return `<div class="pg native-page" data-w="${w}" style="width:${w}px;height:${h}px"></div>`;
    return `<div class="pg native-page ${esc(className)}" dir="${state.locale==='ar'?'rtl':'ltr'}" data-w="${w}" style="width:${w}px;height:${h}px">${body()}</div>`;
  }

  function robotArt(model='S') {
    return `<span class="native-robot-art model-${String(model).toLowerCase()}"><i></i><b></b><em></em><small>${String(model).toUpperCase()}</small></span>`;
  }
  return { PAGE_IDS, render };
})();
