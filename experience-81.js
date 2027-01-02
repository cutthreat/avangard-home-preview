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
  const privateChoice = nav.querySelector('#for-self');
  const businessChoice = nav.querySelector('#for-business');
  if (!privateChoice || !businessChoice) return;
  const routes = [...document.querySelectorAll('main a[data-catalogue-next]')]
    .map(link => [link, link.getAttribute('href')]);
  const businessOnly = nav.closest('main').querySelectorAll('[data-catalogue-business]');
  const roleHashes = new Set(['#for-business', '#leasing-offers', '#v81-offers-heading']);
  const customer = nav.closest('main').querySelector('[data-catalogue-choice] select[name="audience"]');
  const clientNames = {personal: 'Физическое лицо', business: 'Юридическое лицо или ИП'};
  let previousScope;

  function audience() {
    if (roleHashes.has(location.hash)) return 'business';
    if (location.hash === '#for-self') return 'personal';
    const scope = new URLSearchParams(location.search).get('scope');
    return ['business', 'personal'].includes(scope) ? scope : '';
  }
  window.avCatalogueAudience = audience;

  function update() {
    const scope = audience();
    nav.dataset.audience = scope;
    if (customer && scope && scope !== previousScope) {
      const params = new URLSearchParams(location.search);
      const explicitClient = params.has('av-calc') && ['physical', 'legal'].includes(params.get('client'));
      const label = clientNames[scope];
      if ((previousScope !== undefined || !explicitClient) && customer.value !== label &&
          [...customer.options].some(option => option.value === label)) {
        customer.value = label;
        customer.dispatchEvent(new Event('change', {bubbles: true}));
      }
    }
    previousScope = scope;
    if (personal) personal.hidden = scope === 'business';
    if (business) business.hidden = scope === 'personal';
    businessOnly.forEach(link => { link.hidden = scope === 'personal'; });
    for (const [link, active] of [[privateChoice, scope === 'personal'], [businessChoice, scope === 'business']]) {
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    for (const [link, original] of routes) {
      const destination = new URL(original, location.href);
      if (destination.origin !== location.origin) continue;
      const next = link.dataset.catalogueNext || scope;
      if (next) destination.searchParams.set('scope', next);
      link.setAttribute('href', next ? destination.href : original);
    }
  }

  privateChoice.href = '#for-self';
  businessChoice.href = '#for-business';
  window.addEventListener('hashchange', update);
  window.addEventListener('pageshow', update);
  update();
})();
// Follow user text scaling even if viewport width stays unchanged.
if ('ResizeObserver' in window) {
  const em = document.createElement('span');
  em.setAttribute('aria-hidden','true');
  em.style.cssText = 'position:absolute;top:0;left:0;inline-size:1rem;height:0;pointer-events:none';
  document.body.append(em);
  new ResizeObserver(([entry]) => {
    document.documentElement.classList.toggle('large-type', entry.contentRect.width >= 20);
  }).observe(em);
}
