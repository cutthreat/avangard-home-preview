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
