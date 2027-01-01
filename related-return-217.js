(() => {
  const group = 'main .land-list a.land-text[href],main .land-list a.mk-brand-link[href],main .land-actions a.vm-guide-entry[href]';
  const key = 'avRelatedReturn';
  const list = Array.from(document.querySelectorAll(group));
  if (!list.length) return;
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest(group);
    const index = list.indexOf(link);
    if (index === -1 || link.origin !== location.origin || link.pathname === location.pathname || link.download || (link.target && link.target !== '_self')) return;
    const pos = {from: location.pathname, hash: location.hash, index, to: link.pathname, top: link.getBoundingClientRect().top};
    try {history.replaceState({...history.state, [key]: pos}, '');} catch {}
  });
  window.addEventListener('pageshow', event => {
    const pos = history.state?.[key];
    if (!pos || pos.from !== location.pathname || pos.hash !== location.hash || !Number.isFinite(pos.top)) return;
    const h = {...history.state}; delete h[key];
    try {history.replaceState(h, '');} catch {}
    if (!event.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
    const link = list[pos.index];
    if (!link || link.pathname !== pos.to) return;
    (document.fonts?.ready || Promise.resolve()).then(() => requestAnimationFrame(() => {
      if (location.hash !== pos.hash || (document.activeElement !== document.body && document.activeElement !== link)) return;
      link.focus({preventScroll:true});
      const box = link.getBoundingClientRect();
      const bottom = document.querySelector('.v81-mobile-destinations')?.getBoundingClientRect().top || innerHeight;
      const min = innerWidth < 760 ? 78 : 160;
      const y = Math.max(min, Math.min(pos.top, bottom - box.height - 20));
      if (Math.abs(y-box.top) > 1) window.scrollBy({top:box.top-y,behavior:'instant'});
    }));
  });
})();