// Preview only. No CRM, third-party scripts, browser cookies or persistent messages.
(() => {
  'use strict';
  if (/^(www\.)?avangard\.by$/i.test(location.hostname)) return;
  const policy='https://avangard.by/home/company/politika-pd-avangard-lizing-cookies/';
  const mark='<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M3 2h18v16H9l-6 4V2zm3 4v2h12V6zm0 4v2h12v-2zm0 4v2h8v-2z" fill-rule="evenodd"/></svg>';
  const host=document.createElement('div');
  host.className='av-preview';
  host.innerHTML='<section hidden class="av-cookie" aria-labelledby="av-cookie-title">'+
    '<h2 class="av-cookie-head" id="av-cookie-title"><button type="button" aria-expanded="false" aria-controls="av-cookie-body">Файлы куки</button></h2>'+
    '<div id="av-cookie-body" hidden>'+
    '<p>Для работы сайта нужны технические cookie. Остальные помогают улучшать сайт и подбирать предложения. <a href="'+policy+'" target="_blank" rel="noopener">Политика cookie</a></p>'+
    '<div class="av-decisions"><button type="button" data-mode="all">Разрешить все</button><button type="button" data-mode="basic">Только необходимые</button><button type="button" data-config aria-haspopup="dialog">Настроить</button></div></div></section>'+
    '<dialog class="av-config" aria-labelledby="av-config-title"><header><h2 id="av-config-title">Настройки файлов cookie</h2><button type="button" class="preview-x" aria-label="Закрыть">×</button></header>'+
    '<p>Необходимые cookie всегда включены. Остальные категории можно менять в любой момент.</p>'+
    '<div class="av-prefs"></div><p>Настройки cookie можно изменить в любое время. <a href="'+policy+'" target="_blank" rel="noopener">Политика cookie</a></p>'+
    '<div class="av-decisions"><button type="button" data-mode="basic">Только необходимые</button><button type="button" data-mode="save">Сохранить выбор</button><button type="button" data-mode="all">Разрешить все</button></div></dialog>'+
    '<button type="button" class="av-launch" aria-haspopup="dialog" aria-label="Открыть чат" hidden>'+mark+'</button>'+
    '<dialog class="av-line" aria-labelledby="av-line-title"><header>'+mark+'<div><h2 id="av-line-title">АВАНГАРД ЛИЗИНГ</h2><span>Открытая линия</span></div><button type="button" class="preview-x" aria-label="Закрыть чат">×</button></header>'+
    '<div role="log" aria-label="Диалог" aria-live="polite" class="av-log"><p>Здравствуйте! Чем можем помочь?</p><p>Сообщения в этом окне не отправляются. Для связи используйте телефон или электронную почту.</p></div>'+
    '<form method="dialog"><textarea placeholder="Напишите сообщение…" aria-label="Сообщение" rows="2" maxlength="8000" required></textarea>'+
    '<button type="submit" aria-label="Подготовить сообщение" disabled><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M2 2 23 12 2 22l2-8 12-2L4 10Z"/></svg></button></form></dialog>';
  document.body.append(host);
  const $=s=>host.querySelector(s);
  const banner=$('.av-cookie'),settings=$('.av-config'),chat=$('.av-line'),launcher=$('.av-launch');
  const footer=document.querySelector('.v81-footer-links');
  const footerRoot=footer?.closest('footer');
  const manage=document.createElement('button');
  manage.type='button';manage.className='av-foot-button';
  manage.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 7h4m5 0h11M2 17h11m5 0h4"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/></svg>Настройки cookie';
  manage.setAttribute('aria-haspopup','dialog');
  (footer||host).append(manage);
  const groups=[
    ['essential','Необходимые','Работа сайта, безопасность форм и сохранение выбора. Всегда включены.'],
    ['analytics','Аналитика','Статистика посещений и действий помогает улучшать страницы и сервисы.'],
    ['functional','Функциональные','Дополнительные функции сайта. Чат открывается по вашему запросу.'],
    ['marketing','Маркетинг','Оценка эффективности рекламы и подбор предложений.']
  ];
  const controls=groups.map(([key,title,detail],i)=>{
    const row=document.createElement('label');
    row.innerHTML='<span><strong>'+title+'</strong><span>'+detail+'</span></span><input type="checkbox" role="switch" aria-label="'+title+'">';
    $('.av-prefs').append(row);
    const check=row.querySelector('input');
    check.disabled=!i;check.name=key;
    return check;
  });
  const key='avangard.preview.preferences.v1';
  let prefs;
  try{const saved=JSON.parse(localStorage.getItem(key));if(saved?.essential===true)prefs=saved}catch{}
  // The local simulator never loads a third-party widget or sends data.
  launcher.hidden=false;
  const dock = document.querySelector('.v81-mobile-destinations');
  // Check the actual text lines under the handle. Empty parts of a column
  // and section backgrounds are safe. Do not change consent or its timer.
  function hidesReadableContent(panel) {
    const hit = r => r.width && r.height && r.right > panel.left - 3 && r.left < panel.right + 3 &&
      r.bottom > panel.top - 3 && r.top < panel.bottom + 3;
    const seen = new Set();
    const line = document.createRange();
    for (let y=panel.top+1; y<=panel.bottom; y+=11) {
      for (let x=panel.left+1; x<=panel.right; x+=14) {
        for (const el of document.elementsFromPoint(x,y)) {
          if (seen.has(el) || host.contains(el)) continue;
          seen.add(el);
          if (el.matches('a[href],button,input,textarea,select,summary,[role=button],img,video')) return true;
          for (const node of el.childNodes) {
            if (node.nodeType!==3 || !node.textContent.trim()) continue;
            line.selectNodeContents(node);
            if (Array.from(line.getClientRects()).some(hit)) return true;
          }
        }
      }
    }
    return false;
  }
  function placeLauncher(){
    const {height} = launcher.getBoundingClientRect();
    if (!height) return;
    const width = document.documentElement.clientWidth;
    const inset = parseFloat(getComputedStyle(launcher).right) || 14;
    const offset = inset;
    const bottom = dock?.getBoundingClientRect();
    const panel = banner.getBoundingClientRect();
    const dockHeight = bottom?.height ? innerHeight-bottom.top : 0;
    // Yield the bottom edge while the closed handle would obscure a request.
    // This neither records a preference nor changes the inactivity timer.
    const obstructsRequest = panel.height && !banner.classList.contains('is-expanded') &&
      !banner.contains(document.activeElement) && (hidesReadableContent(panel) || [...document.querySelectorAll('#contact.lp81-inquiry,.lp81-contact-bar,.lp81-contact-bar + .foot-service:not([hidden]),main .calc81 .calc81-layout,main .lp81-jump,main .lp81-choice,main .lp81-hero-copy .lp81-facts,main .lp81-sibling,main .v81-asset-link,main .land-actions,main .v81-actions')].some(area => {
        const r = area.getBoundingClientRect();
        return r.bottom > panel.top && r.top < panel.bottom && r.right > panel.left && r.left < panel.right;
      }));
    banner.style.visibility = obstructsRequest ? 'hidden' : '';
    const panelHeight = !obstructsRequest && panel.height ? dockHeight+panel.height : 0;
    const clearance = Math.max(0, dockHeight, panel.right > width-inset-height-10 ? panelHeight : 0);
    const floor = Math.ceil(clearance+inset);
    const limit = innerHeight-floor;
    // Keep the draft-aware action while it is reachable above the mobile dock.
    // Visibility preserves the launcher's box so that it can reappear on scroll.
    const quick = document.querySelector('#contact .lp81-quick-chat[data-deal-chat]');
    const box = quick?.getBoundingClientRect();
    const bar = document.querySelector('.lp81-jump');
    const head = document.querySelector('.site-header, .v81-header');
    const belowHeader = Math.max(0, head?.getBoundingClientRect().bottom || 0,
      bar && getComputedStyle(bar).position === 'sticky' && bar.getBoundingClientRect().top < 95
        ? bar.getBoundingClientRect().bottom : 0);
    const useInline = box?.height && box.top >= belowHeader && box.bottom <= innerHeight - dockHeight &&
      getComputedStyle(quick).visibility === 'visible' && document.activeElement !== launcher;
    if (useInline) {
      launcher.style.visibility = 'hidden';
      return;
    }
    const left = width-offset-height;
    const footerTop = footerRoot?.getBoundingClientRect().top ?? Infinity;
    const inFooter = footerTop < limit;
    // A floating action belongs near the lower corner, never beside a
    // page title. A crowded rail can temporarily stay free of the launcher.
    const travel = Math.min(height*2, innerHeight*.2);
    const top = Math.max(68, belowHeader+8, limit-height-travel);
    // Sample the right-hand strip. Gather real line boxes instead of treating
    // an entire paragraph or full-width row as an obstacle.
    const obstacles=[], visited=new Set();
    const collect = r => {
      if (r.width && r.height && r.right>left-4 && r.left<width-inset+4 &&
          r.bottom>=top && r.top<=limit+4) obstacles.push([r.top-4,r.bottom+4]);
    };
    const text=document.createRange();
    // These rows are clickable over their full area, including the space by the arrow.
    const controls='button,select,input,textarea,summary,label:has(input),label[for],.calc81 .lc-output dd,.calc81 .calc81-comparison td,a.button-primary,a.button-secondary,[role=button],.lc-value,.lc-input input,.av-choice-group,'+
      '.lp81-contact-bar a,.av-consent,.foot-actions a,.foot-up,.lp81-jump,.lp81-sibling,.v81-asset-link,.v81-home-audience a,.v81-task-routes > li,.lp81-choice:has(a),.sd81-categories > li,.sd81-dealers > li';
    // Footer rows have predictable markup. Read their labels directly, including
    // the rightmost line of a wrapped link, without hit-testing the entire strip.
    if (inFooter) {
      for (const item of footerRoot.querySelectorAll('a,button,p')) {
        const box=item.getBoundingClientRect();
        if (box.bottom<top || box.top>limit+4 || box.right<left-4 || !box.height) continue;
        if (item.matches('button')) collect(box);
        else if (item.matches('a[href]')) {
          for (const part of item.getClientRects()) collect(part);
        }
        else {
          text.selectNodeContents(item);
          for (const rect of text.getClientRects()) collect(rect);
        }
      }
    }
    for (let y=Math.min(limit,footerTop-1);y>=top;y-=12) {
      for (let x=left+2;x<width-offset;x+=16) {
        for (const hit of document.elementsFromPoint(x,y)) {
          if (host.contains(hit) || visited.has(hit) || hit===document.documentElement || hit===document.body) continue;
          visited.add(hit);
          // An arrow may be a sibling of a stretched link, or ignore pointer events.
          if (hit.matches('li,article,div,a')) {
            for (const icon of hit.querySelectorAll(':scope > [aria-hidden="true"],:scope > .av-pictogram')) {
              if (icon.childElementCount === 0 || icon.matches('svg')) collect(icon.getBoundingClientRect());
            }
          }
          const control=hit.closest(controls);
          const link=!control && hit.closest('a[href]');
          if (link) {
            // The whole row receives a click, even beyond its short label.
            // For wrapped links use each real line and leave the gaps free.
            for (const rect of link.getClientRects()) collect(rect);
          }
          else if (control) collect(control.getBoundingClientRect());
          else if (hit.matches('svg,img,video,canvas,[data-al-icon]')) collect(hit.getBoundingClientRect());
          else if (hit.matches('a,li:has(a)') && hit.getBoundingClientRect().right>left &&
              getComputedStyle(hit,'::after').content !== 'none') collect(hit.getBoundingClientRect());
          else for (const node of hit.childNodes) {
            if (node.nodeType!==3 || !node.textContent.trim()) continue;
            text.selectNodeContents(node);
            for (const rect of text.getClientRects()) collect(rect);
          }
        }
      }
    }
    let edge=limit;
    obstacles.sort((a,b)=>b[1]-a[1]);
    for (const [start,end] of obstacles) if (end>edge-height && start<edge) edge=start;
    // Leave the page controls reachable even in short windows. Visibility
    // preserves the geometry for the next scroll, resize or layout change.
    if (edge-height < top) {
      if (document.activeElement !== launcher) launcher.style.visibility = 'hidden';
      return;
    }
    launcher.style.bottom = Math.ceil(innerHeight-edge)+'px';
    launcher.style.visibility = '';
  }
  launcher.addEventListener('blur', () => requestAnimationFrame(placeLauncher));
  const observer = new ResizeObserver(placeLauncher);
  for(const node of [banner,dock,launcher,footerRoot]) if(node) observer.observe(node);
  // Opening optional fields can shift consent or a submit action without scrolling.
  for (const area of document.querySelectorAll('#contact.lp81-inquiry,.lp81-contact-bar,.v81-home-audience,.v81-general')) observer.observe(area);
  for (const area of document.querySelectorAll('main .land-list, main .land-find')) observer.observe(area);
  window.addEventListener('resize',placeLauncher);
  function finishMotion(event){
    if(event.target!==banner)return;
    if(event.animationName==='av-cookie-enter')banner.classList.remove('is-entering');
    if(event.animationName==='av-cookie-up')banner.classList.remove('is-rising');
    placeLauncher();
  }
  banner.addEventListener('animationend',finishMotion);
  banner.addEventListener('animationcancel',finishMotion);
  let settled, placementFrame;
  function afterScroll() {
    clearTimeout(settled);
    // The footer can scroll past several controls in 120 ms.
    if (innerHeight <= 700 || (innerWidth <= 760 && document.querySelector('main .vm-catalogue[data-make="Voyah"]')) || footerRoot && footerRoot.getBoundingClientRect().top < innerHeight) {
      if (!placementFrame) placementFrame=requestAnimationFrame(() => {
        placementFrame=0;
        placeLauncher();
      });
    } else {
      settled=setTimeout(placeLauncher,120);
    }
  }
  window.addEventListener('scroll',afterScroll,{passive:true});
  document.addEventListener('focusin',afterScroll);
  document.addEventListener('input',afterScroll);
  document.addEventListener('click',afterScroll);
  window.addEventListener('load',afterScroll);
  document.fonts.ready.then(placeLauncher);
  document.addEventListener('toggle',afterScroll,true);
  document.addEventListener('close',afterScroll,true);
  // Inactivity only changes the visibility of the handle. Only decide() records a choice.
  const handle = $('.av-cookie-head button');
  const body = $('#av-cookie-body');
  const configButton = $('[data-config]');
  let dimTimer, hideTimer, overHandle = false, configOrigin;
  function pauseHandle(){
    clearTimeout(dimTimer);
    clearTimeout(hideTimer);
    banner.classList.remove('is-idle');
  }
  function idleAllowed(){
    return !banner.hidden && body.hidden && !document.hidden && !overHandle &&
      !banner.contains(document.activeElement) && !settings.open;
  }
  function scheduleHandle(){
    pauseHandle();
    if(!idleAllowed())return;
    dimTimer=setTimeout(()=>{
      if(!idleAllowed())return;
      banner.classList.add('is-idle');
      hideTimer=setTimeout(()=>{
        if(!idleAllowed())return;
        banner.hidden=true;
        placeLauncher();
      },9000);
    },3500);
  }
  function expandBanner(open){
    banner.classList.remove('is-entering');
    banner.classList.toggle('is-rising',open);
    body.hidden=!open;
    handle.setAttribute('aria-expanded',String(open));
    banner.classList.toggle('is-expanded',open);
    banner.scrollTop=0;
    scheduleHandle();
    placeLauncher();
  }
  handle.onclick=()=>expandBanner(body.hidden);
  banner.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||body.hidden)return;
    event.preventDefault();
    handle.focus({preventScroll:true});
    expandBanner(false);
  });
  banner.addEventListener('pointerenter',event=>{
    if(event.pointerType!=='mouse')return;
    overHandle=true;
    pauseHandle();
  });
  banner.addEventListener('pointerleave',()=>{
    overHandle=false;
    scheduleHandle();
  });
  banner.addEventListener('focusin',pauseHandle);
  banner.addEventListener('focusout',()=>queueMicrotask(scheduleHandle));
  document.addEventListener('visibilitychange',scheduleHandle);
  window.addEventListener('pagehide',pauseHandle);
  window.addEventListener('pageshow',event=>{
    if(!event.persisted)return;
    // A choice may have been made on the next page before navigating back.
    try {
      const saved=JSON.parse(localStorage.getItem(key));
      if(saved?.essential===true)prefs=saved;
    }catch{}
    if(prefs)banner.hidden=true;
    overHandle=false;
    scheduleHandle();
    placeLauncher();
  });
  function reflect(){
    banner.hidden=!!prefs;
    expandBanner(false);
    if(!prefs)banner.classList.add('is-entering');
  }
  // A second entry is offered only if the complete section menu fits.
  const nav=document.querySelector('.lp81-jump');
  const links=nav?.querySelector('ul');
  if (links) {
    const action=document.createElement('button');
    action.type='button';
    action.className='av-jump-chat';
    action.innerHTML=mark+'Обсудить сделку';
    action.setAttribute('aria-haspopup','dialog');
    if(window.av81LiveLine) action.dataset.lineLaunch='';
    else action.onclick=()=>openLine('',action);
    nav.append(action);
    const leadChat=document.querySelector('.lp81-hero [data-deal-chat],.ld81-hero [data-deal-chat]');
    let duplicate=!!leadChat;
    const fit=()=>{
      const gap=parseFloat(getComputedStyle(links).columnGap)||0;
      const items=Array.from(links.children);
      const used=items.reduce((n,el)=>n+el.offsetWidth,0)+gap*(items.length-1);
      nav.classList.toggle('has-chat',!duplicate && innerWidth>840 && nav.clientWidth>=used+action.offsetWidth+24);
    };
    // Keep a single visible text action until its counterpart has scrolled out.
    if (leadChat && 'IntersectionObserver' in window) {
      new IntersectionObserver(([entry])=>{
        duplicate=entry.isIntersecting;
        fit();
      },{rootMargin:'-52px 0px 0px'}).observe(leadChat);
    } else duplicate=false;
    const sizes=new ResizeObserver(fit);
    sizes.observe(nav);
    sizes.observe(action);
    document.fonts.ready.then(fit);
    fit();
  }
  settings.addEventListener('close',()=>{
    if(configOrigin?.getClientRects().length)configOrigin.focus({preventScroll:true});
    configOrigin=null;
    scheduleHandle();
  });
  function configure(event){
    configOrigin=event.currentTarget;
    pauseHandle();
    for(const el of controls) el.checked=el.disabled||prefs?.[el.name]===true;
    settings.showModal();
  }
  function decide(mode){
    prefs=Object.fromEntries(controls.map(i=>[i.name,i.disabled||mode==='all'||(mode==='save'&&i.checked)]));
    try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}
    if(settings.open) settings.close();
    reflect();
  }
  reflect();
  configButton.onclick=manage.onclick=configure;
  for (const b of host.querySelectorAll('[data-mode]')) b.onclick=()=>decide(b.dataset.mode);
  for (const dialog of [chat,settings]){
    function dismiss(){
      dialog.close();
      if(dialog===chat) finishChat();
    }
    dialog.querySelector('.preview-x').onclick=dismiss;
    dialog.addEventListener('click',e=>{
      const r=dialog.getBoundingClientRect();
      if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) dismiss();
    });
  }
  if(window.av81LiveLine){
    launcher.dataset.lineLaunch='';
    chat.remove();
    return;
  }
  const input=$('textarea'),submit=$('[type=submit]'),log=$('.av-log');
  let origin,initial='',field,thread;
  const drafts=new WeakMap();
  const remaining=document.createElement('span');
  remaining.id='av-line-limit';
  remaining.setAttribute('role','status');
  chat.querySelector('form').before(remaining);
  input.setAttribute('aria-describedby',remaining.id);
  const sync=()=>{
    submit.disabled=!input.value.trim();
    const left=input.maxLength-input.value.length;
    remaining.textContent=left<=input.maxLength/5?' Осталось символов — '+left+'.':'';
  };
  function openLine(text='',trigger=launcher,topic='',source){
    // Native close events are queued. A fast reopen must read the previous
    // draft before changing the trigger, topic or source field.
    if(chat.open)return;
    if(thread)finishChat();
    origin=trigger;
    field=source;
    if (!drafts.has(trigger)) drafts.set(trigger,new Map());
    const threads=drafts.get(trigger);
    if (!threads.has(topic)) threads.set(topic,{});
    thread=threads.get(topic);
    initial=text;
    input.maxLength=field?.maxLength>0?Math.min(8000,field.maxLength):8000;
    input.value=thread.initial===initial?thread.value:text;
    thread.sent=false;
    log.querySelectorAll('.av-outgoing,.av-outgoing + small').forEach(el=>el.remove());
    if (thread.bubbles) log.append(...thread.bubbles);
    sync();
    chat.showModal();
    input.focus({preventScroll:true});
    log.scrollTop=log.scrollHeight;
  }
  launcher.onclick=()=>openLine();
  function finishChat(){
    if(chat.open||!thread)return;
    thread.bubbles=Array.from(log.querySelectorAll('.av-outgoing,.av-outgoing + small'));
    thread.initial=initial;
    thread.value=input.value;
    if (field && field.value===initial && input.value!==initial && !thread.sent &&
        (field.maxLength < 0 || input.value.length <= field.maxLength)) {
      field.value=input.value;
      thread.initial=input.value;
      field.dispatchEvent(new Event('input',{bubbles:true}));
    }
    thread=null;
    if(origin?.isConnected)origin.focus({preventScroll:true});
  }
  chat.addEventListener('close',finishChat);
  input.addEventListener('input',sync);
  input.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!matchMedia('(pointer:coarse)').matches){
      e.preventDefault();if(!submit.disabled)submit.click();
    }
  });
  chat.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    if(!input.value.trim())return;
    const bubble=document.createElement('p'),receipt=document.createElement('small');
    bubble.className='av-outgoing';bubble.textContent=input.value.trim();
    receipt.textContent='Черновик сообщения';
    thread.sent=true;
    log.append(bubble,receipt);
    input.value='';sync();input.focus({preventScroll:true});log.scrollTop=log.scrollHeight;
  };
  window.av81PreviewChat={open:openLine};
  function expose(){
    document.querySelectorAll('[data-open-line],[data-deal-chat]').forEach(b=>{
      b.hidden=false;b.setAttribute('aria-haspopup','dialog');
      if(b.hasAttribute('data-open-line'))b.textContent='Обсудить в чате';
    });
  }
  document.addEventListener('DOMContentLoaded',expose);
  expose();
})();
