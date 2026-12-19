(() => {
  'use strict';

  const header = document.querySelector('.v81-header');
  const conditions = document.querySelector('.v81-programme #conditions-section');
  if (header && conditions) {
    const mobileHeader = header.querySelector('.v81-mobile-nav');
    const updateClearance = () => {
      const compactHeight = mobileHeader?.getBoundingClientRect().height || 0;
      conditions.closest('.v81-programme').style.setProperty('--v81-programme-clearance', (compactHeight || 64) + 14 + 'px');
    };
    updateClearance();
    if (mobileHeader && 'ResizeObserver' in window) new ResizeObserver(updateClearance).observe(mobileHeader);
  }

  const contents = document.getElementById('article-contents');
  if (contents) {
    const openContents = () => {
      if (location.hash === '#article-contents') contents.open = true;
    };
    openContents();
    window.addEventListener('hashchange', openContents);
  }

  // Offer keyboard access to the same search, without intercepting text editing.
  const search = document.querySelector('.v81-header .head-search');
  const panel = document.getElementById('site-search-panel');
  if (search && panel) {
    const hint = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
    search.title = 'Поиск по сайту (' + hint + ')';
    search.setAttribute('aria-keyshortcuts', 'Control+k Meta+k');
    window.addEventListener('keydown', event => {
      if (event.key?.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey) ||
          event.repeat || event.isComposing || event.altKey || event.shiftKey || event.defaultPrevented ||
          document.querySelector('dialog[open]') || event.target.isContentEditable ||
          event.target.closest?.('input,textarea,select,[role="textbox"]')) return;
      event.preventDefault();
      search.focus({preventScroll:true});
      search.click();
    });
  }

  // On narrow screens only a real horizontal overflow should cost the reader an extra row.
  // Keep the original table, caption, heading associations and native scrolling.
  const frames = document.querySelectorAll('main .v81-table-frame');
  if (frames.length && 'ResizeObserver' in window) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    for (const frame of frames) {
      const table = frame.querySelector(':scope > table');
      if (!table) continue;
      const tools = document.createElement('div');
      tools.className = 'v81-table-tools';
      tools.hidden = true;
      tools.setAttribute('role', 'group');
      tools.setAttribute('aria-label','Просмотр столбцов');
      const description = document.createElement('span');
      description.textContent = 'Столбцы таблицы';
      tools.append(description);
      const button = (label, direction) => {
        const control = document.createElement('button');
        control.type = 'button';
        control.className = 'v81-column-step';
        control.setAttribute('aria-label', label);
        control.addEventListener('click', () => {
          frame.scrollBy({left:direction * Math.max(1,frame.clientWidth * .8),
            behavior: reduced.matches ? 'instant' : 'smooth'});
        });
        tools.append(control);
        return control;
      };
      const previous = button('Предыдущие столбцы', -1);
      const next = button('Следующие столбцы', 1);
      const originalTab = frame.getAttribute('tabindex');
      function update() {
        const right = frame.scrollWidth - frame.clientWidth;
        const show = frame.clientWidth > 0 && right > 2;
        if (show && !tools.isConnected) frame.before(tools);
        tools.hidden = !show;
        if (show) {
          previous.disabled = frame.scrollLeft < 1;
          next.disabled = frame.scrollLeft > right - 1;
          frame.tabIndex = 0;
        } else if (originalTab === null) frame.removeAttribute('tabindex');
        else frame.setAttribute('tabindex', originalTab);
      }
      const watcher = new ResizeObserver(update);
      watcher.observe(frame);
      watcher.observe(table);
      frame.addEventListener('scroll',update,{passive:true});
      update();
    }
  }

  // Close only if a press started AND ended on the backdrop. Never discard a quote.
  for (const modal of document.querySelectorAll('dialog#mobile-menu-81,dialog#site-search-panel')) {
    function outside(event) {
      if (event.target !== modal) return false;
      const r = modal.getBoundingClientRect();
      return event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom;
    }
    let startingPointer = null;
    modal.addEventListener('pointerdown', event => {
      startingPointer = event.isPrimary && event.button === 0 && outside(event) ? event.pointerId : null;
    });
    modal.addEventListener('pointercancel', () => { startingPointer = null; });
    modal.addEventListener('click', event => {
      if (startingPointer !== null && outside(event) && modal.open) {
        if (modal.requestClose) modal.requestClose();
        else modal.close();
      }
      startingPointer = null;
    });
    modal.addEventListener('close', () => { startingPointer = null; });
  }
})();

// Touch browsers may leave focus on the previous field after a button tap.
// Preserve the origin for ordinary dismissals and respect intentional navigation.
(() => {
  const origins = new WeakMap();
  let pressed;
  document.addEventListener('click', event => {
    const item = event.target.closest('a,button,summary');
    pressed = item;
    queueMicrotask(() => { if (pressed === item) pressed = null; });
  }, true);
  document.addEventListener('beforetoggle', event => {
    const dialog = event.target;
    if (dialog.tagName !== 'DIALOG' || event.newState !== 'open') return;
    const trigger = pressed || document.activeElement;
    origins.set(dialog, { trigger, x:scrollX, y:scrollY, url:location.href });
  },true);
  document.addEventListener('close', event => {
    const dialog = event.target;
    const saved = origins.get(dialog);
    if (!saved || dialog.open) return;
    origins.delete(dialog);
    if (saved.url !== location.href || dialog.matches('#mobile-menu-81,#site-search-panel,#leasing-calculator-panel')) return;
    const {trigger,x,y} = saved;
    const parent = trigger?.closest('dialog[open]');
    if (document.querySelector('dialog[open]') && !parent) return;
    if (!trigger?.isConnected || !trigger.getClientRects().length) return;
    // Applying from the schedule can deliberately focus a newly visible form.
    if (document.activeElement.closest('form.av-request') && !trigger.closest('form.av-request')) return;
    if (document.activeElement === document.body || dialog.contains(document.activeElement))
      trigger.focus({preventScroll:true});
    if (scrollX !== x || scrollY !== y) window.scrollTo({left:x, top:y, behavior:'instant'});
  },true);
})();

(() => {
  const nav = document.querySelector('.catalogue-audience');
  if (!nav) return;
  const personal = document.getElementById('personal-offers');
  const business = document.getElementById('leasing-offers');
  const choices = [...nav.querySelectorAll('a')];
  function update() {
    const self = location.hash === '#for-self';
    const legal = location.hash === '#for-business';
    personal.hidden = legal;
    business.hidden = self;
    nav.parentNode.querySelector('.mc-section').hidden = self;
    choices.forEach((link, index) => {
      if (index === 0 ? self : legal) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  choices.forEach((a,i) => { a.href = i ? '#for-business' : '#for-self'; });
  window.addEventListener('hashchange',update);
  window.addEventListener('pageshow',update);
  update();
})();

/* One shared entry into the same conversation. Public preview never contacts CRM. */
(() => {
  'use strict';
  const main = document.querySelector('body:is(.v81,.en81) #main');
  if (!main || document.getElementById('av81-chat')) return;
  const bar = document.querySelector('.v81-mobile-destinations');
  const mobile = matchMedia('(max-width:760px)');
  const en = document.documentElement.lang.startsWith('en');
  const name = en ? 'Chat' : 'Чат';
  const message = en ? 'Message us' : 'Написать в чат';
  const base = document.querySelector('meta[name="av-offline-root"]')?.content || '/';
  const contacts = en && document.getElementById('en-contact') ? '#en-contact' : base + 'home/company/contacts/';
  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'av81-chat-trigger';
  launcher.setAttribute('aria-label', message);
  launcher.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.6-3.3A7.5 7.5 0 1 1 20 11.5Z"/><path d="M9 11.5h7m-7 3h5"/></svg><span></span>';
  const dialog = document.createElement('dialog');
  dialog.id = 'av81-chat';
  dialog.className = 'av81-chat';
  dialog.setAttribute('aria-labelledby','av81-chat-title');
  dialog.innerHTML = '<div class="av81-chat-head"><h2 id="av81-chat-title" tabindex="-1"></h2><button type="button" class="av81-chat-close">×</button></div><div class="av81-chat-body"><p class="av81-chat-context"></p><p class="av81-chat-note" role="status"></p><a class="text-link av81-chat-contacts"></a></div>';
  document.body.append(dialog);
  const heading = dialog.querySelector('h2');
  heading.textContent = en ? 'Chat with Avangard Leasing' : 'Чат с Авангард Лизинг';
  const close = dialog.querySelector('button');
  close.setAttribute('aria-label', en ? 'Close chat' : 'Закрыть чат');
  const link = dialog.querySelector('a');
  link.href = contacts;
  link.textContent = en ? 'Contact details' : 'Контакты';
  let origin = null;
  let pending = false;
  const place = () => {
    const inBar = !!bar && mobile.matches;
    const focused = document.activeElement === launcher;
    (inBar ? bar : document.body).append(launcher);
    if(focused) launcher.focus({preventScroll:true});
    launcher.querySelector('span').textContent = inBar ? name : message;
  };
  place();
  mobile.addEventListener('change', place);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    const target = origin?.isConnected ? origin : launcher;
    if (!dialog.open) target.focus({preventScroll:true});
  });
  function annotate(el) {
    el.setAttribute('aria-haspopup','dialog');
    el.setAttribute('aria-controls',dialog.id);
  }
  annotate(launcher);
  // Explicit advisory actions only: formal applications and specialized service routes stay intact.
  const consultation = /^(Задать вопрос по программе|Задать вопрос без списка|Уточнить условия|Задать вопрос по договору)$/;
  const context = new Map();
  for (const el of main.querySelectorAll('a[data-ask-subject][data-ask-topic]')) {
    if (!['consultation','contract'].includes(el.dataset.askTopic) || !consultation.test(el.textContent.trim())) continue;
    context.set(el,{topic:el.dataset.askSubject,kind:el.dataset.askTopic});
    annotate(el);
  }
  const cleanPath = location.pathname.replace(/^\/avangard-home-preview(?=\/)/,'').replace(/\/index\.html$/,'/');
  if (/^\/home\/investors(?:\/(?:bonds|tokens))?\/$/.test(cleanPath)) {
    for (const el of main.querySelectorAll('button[data-invest-ask]')) {
      if (el.textContent.trim() !== 'Получить консультацию') continue;
      context.set(el,{topic:el.dataset.investAsk || 'Инвестиции',kind:'investment'});
      annotate(el);
    }
  }
  async function open(originButton) {
    if (pending || dialog.open || document.querySelector('dialog[open]')) return;
    origin = originButton;
    const own = context.get(originButton) || {kind:'general',topic:main.querySelector('h1')?.textContent.trim()||''};
    // Deployment supplies an adapter only after a consent-aware provider is configured.
    // It receives public context only. It must not open or load the provider without the existing consent gate.
    const adapter = window.avglOpenLine;
    let opened = false;
    if (location.hostname !== 'cutthreat.github.io' && typeof adapter?.open === 'function') {
      pending = true;
      try { opened = await adapter.open({kind:own.kind,topic:own.topic,source:cleanPath,trigger:originButton}) === true; }
      catch { /* Use the contact fallback instead of claiming an open chat. */ }
      finally { pending = false; }
    }
    if (opened || document.querySelector('dialog[open]')) return;
    dialog.querySelector('.av81-chat-context').textContent = own.topic ? (en ? 'Subject: ' : 'Тема: ') + own.topic : '';
    const demo = location.hostname === 'cutthreat.github.io' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    dialog.querySelector('.av81-chat-note').textContent = demo
      ? (en ? 'Preview: messages are not sent.' : 'Это превью. Сообщения не отправляются.')
      : (en ? 'Chat is unavailable. Please use our contact details.' : 'Сейчас чат недоступен. Связаться с нами можно через контакты.');
    dialog.showModal();
    heading.focus({preventScroll:true});
  }
  document.addEventListener('click', event => {
    if(event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const el = event.target.closest?.('a,button');
    if (el !== launcher && !context.has(el)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    open(el);
  }, true);
})();
