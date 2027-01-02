(() => {
  const categories = document.getElementById('property-categories');
  const search = document.getElementById('property-search');
  const catalogue = categories || document.querySelector('main .land-list .property-count-summary')?.closest('main');
  if (!catalogue) return;

  const query = search?.querySelector('input');
  // The context selector already uses the hash. Keep that choice when moving inside the page.
  function reveal(target, focus = target) {
    focus.focus({preventScroll: true});
    target.scrollIntoView({block: 'start', behavior: 'instant'});
  }
  for (const [link, target, focus] of [
    [document.querySelector('.property-browse [data-property-jump]'), categories, categories],
    [categories?.querySelector('[data-property-jump]'), search, query],
  ]) {
    if (!link || !target || !focus) continue;
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      reveal(target, focus);
    });
  }

  const stateKey = 'avPropertyGroupFilters';
  const fields = new Map();
  const normalize = s => s.normalize('NFKC').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  function saveFilters() {
    const entries = [...fields].filter(([, field]) => field.input.value.trim()).map(([key, field]) => [key, field.input.value]);
    try {
      const state = {...history.state};
      if (entries.length) state[stateKey] = Object.fromEntries(entries);
      else delete state[stateKey];
      history.replaceState(state, '');
    } catch {
      // Filtering remains available when the browser limits history writes.
    }
  }
  function control(tag, kind, text) {
    const el = document.createElement(tag);
    el.className = kind;
    if (text) el.textContent = text;
    return el;
  }
  const selector = 'details:has(> summary.property-count-summary)';
  const groups = [...catalogue.querySelectorAll(selector)];
  for (const [index, group] of groups.entries()) {
    const summary = group.querySelector(':scope > summary.property-count-summary');
    const grid = group.querySelector(':scope > .land-grid');
    const links = [...(grid?.querySelectorAll(':scope > a[href]') ?? [])];
    if (!summary || links.length < 12) continue;

    const name = summary.querySelector('.property-count-label').textContent.trim();
    const id = 'property-group-filter-' + (index + 1);
    const panel = control('div', 'property-group-filter');
    const label = control('label', 'property-group-filter-label', 'Поиск по группе');
    label.htmlFor = id;
    const row = control('div', 'property-group-filter-row');
    const input = control('input', 'property-group-query');
    input.type = 'search';
    input.id = id;
    input.placeholder = 'Название, марка или модель';
    input.autocomplete = 'off';
    input.setAttribute('aria-label', 'Поиск по группе «' + name + '»');
    const reset = control('button', 'property-group-reset', 'Сбросить');
    reset.type = 'button';
    reset.hidden = true;
    reset.setAttribute('aria-label', 'Сбросить поиск по группе «' + name + '»');
    const status = control('p', 'property-group-status');
    status.setAttribute('role', 'status');
    const collapse = control('button', 'property-group-collapse', 'Свернуть группу');
    collapse.type = 'button';
    collapse.setAttribute('aria-label', 'Свернуть группу «' + name + '»');
    const keys = links.map(link => normalize(link.textContent));

    function update() {
      const typed = input.value.trim();
      const words = normalize(typed).split(' ').filter(Boolean);
      let visible = 0;
      let available = 0;
      links.forEach((link, index) => {
        const allowed = !link.hasAttribute('data-property-outside-role');
        if (allowed) available++;
        link.hidden = !allowed || (!!typed && (!words.length || !words.every(word => keys[index].includes(word))));
        if (!link.hidden) visible++;
      });
      reset.hidden = !typed;
      status.textContent = !typed ? '' : visible
        ? 'Показано ' + visible + ' из ' + available
        : 'Совпадений в этой группе нет. Сбросьте поиск, чтобы увидеть все пункты.';
    }

    row.append(input, reset);
    panel.append(label, row, status);
    grid.before(panel);
    grid.after(collapse);
    fields.set(categories ? name : String(index + 1), {input, update});

    input.addEventListener('input', update);
    input.addEventListener('change', saveFilters);
    reset.addEventListener('click', () => {
      input.value = '';
      input.focus();
      update();
      saveFilters();
    });
    collapse.addEventListener('click', () => {
      group.open = false;
      reveal(summary);
    });
  }

  function restoreFilters() {
    const saved = history.state?.[stateKey];
    for (const [key, field] of fields) {
      const entry = saved?.[key];
      if (typeof entry === 'string') field.input.value = entry;
      else field.input.value = '';
      field.update();
    }
  }
  // Use the catalogue's current history entry. A fresh URL gets a fresh selection.
  const linkState = 'avPropertyGroupReturn';
  if (categories) {
    const groups = [...categories.querySelectorAll('details')].map(group => {
      const summary = group.querySelector(':scope > summary');
      const count = summary?.querySelector('.property-count-value');
      return {group, summary, count, aria: summary?.getAttribute('aria-label'),
        label: summary?.querySelector('.property-count-label')?.textContent,
        links: [...group.querySelectorAll('.land-grid a[href]')]};
    });
    const links = [...categories.querySelectorAll('.land-grid a[href]')]
      .map(link => [link, link.pathname.replace(/^\/avangard-home-preview/, '')]);
    let roles = window.avPropertyAudiences;
    const changeAudience = () => {
      if (!roles) return;
      const current = window.avCatalogueAudience?.();
      for (const [link, path] of links) {
        const role = roles.get(path);
        const excluded = Boolean(role && current && role !== current);
        link.toggleAttribute('data-property-outside-role', excluded);
        link.hidden = excluded;
      }
      for (const {group, links, count, summary, aria, label} of groups) {
        const visible = links.filter(link => !link.hasAttribute('data-property-outside-role')).length;
        group.hidden = links.length > 0 && visible === 0;
        if (count) {
          count.textContent = String(visible);
          const one = visible % 10 === 1 && visible % 100 !== 11;
          const few = visible % 10 >= 2 && visible % 10 <= 4 && !(visible % 100 >= 12 && visible % 100 <= 14);
          summary.setAttribute('aria-label', current ? label + ', ' + visible + (one ? ' пункт' : few ? ' пункта' : ' пунктов') : aria);
        }
      }
      for (const field of fields.values()) field.update();
    };
    window.addEventListener('av:property-audiences', event => {
      roles = event.detail;
      changeAudience();
    });
    window.addEventListener('hashchange', changeAudience);
    window.addEventListener('pageshow', changeAudience);
    changeAudience();
  }
  catalogue.addEventListener('click', event => {
    const link = event.target.closest('.land-grid a[href]');
    if (!link || link.origin !== location.origin || event.defaultPrevented ||
        event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        link.target === '_blank') return;
    saveFilters();
    if (categories) return; // The main entry already restores all its disclosure states.
    const index = groups.indexOf(link.closest(selector));
    if (index < 0) return;
    const position = [...groups[index].querySelectorAll('.land-grid a[href]')].indexOf(link);
    if (position < 0) return;
    try {
      history.replaceState({...history.state, [linkState]: {index, position}}, '');
    } catch { /* Standard back navigation remains available. */ }
  });
  if (!categories) window.addEventListener('pageshow', () => {
    const saved = history.state?.[linkState];
    const group = saved && groups[saved.index];
    const target = group?.querySelectorAll('.land-grid a[href]')[saved.position];
    if (!target || target.hidden) return;
    const state = {...history.state};
    delete state[linkState];
    try { history.replaceState(state, ''); } catch { /* Still restore the visible target. */ }
    group.open = true;
    const fonts = document.fonts?.ready || Promise.resolve();
    fonts.then(() => requestAnimationFrame(() => {
      if (document.activeElement !== document.body && document.activeElement !== target) return;
      target.focus({preventScroll: true});
      const bounds = target.getBoundingClientRect();
      if (bounds.top < 82 || bounds.bottom > innerHeight - 72) target.scrollIntoView({block: 'center'});
    }));
  });
  window.addEventListener('pageshow', restoreFilters, {capture: true});
  restoreFilters();
})();
