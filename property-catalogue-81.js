(() => {
  const categories = document.getElementById('property-categories');
  const search = document.getElementById('property-search');
  if (!categories || !search) return;

  const query = search.querySelector('input');
  // The context selector already uses the hash. Keep that choice when moving inside the page.
  function reveal(target, focus = target) {
    focus.focus({preventScroll: true});
    target.scrollIntoView({block: 'start', behavior: 'instant'});
  }
  for (const [link, target, focus] of [
    [document.querySelector('.property-browse [data-property-jump]'), categories, categories],
    [categories.querySelector('[data-property-jump]'), search, query],
  ]) {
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
  for (const [index, group] of [...categories.querySelectorAll('details')].entries()) {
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
      links.forEach((link, index) => {
        link.hidden = !!typed && (!words.length || !words.every(word => keys[index].includes(word)));
        if (!link.hidden) visible++;
      });
      reset.hidden = !typed;
      status.textContent = !typed ? '' : visible
        ? 'Показано ' + visible + ' из ' + links.length
        : 'Совпадений в этой группе нет. Сбросьте поиск, чтобы увидеть все пункты.';
    }

    row.append(input, reset);
    panel.append(label, row, status);
    grid.before(panel);
    grid.after(collapse);
    fields.set(name, {input, update});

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
      field.input.value = typeof saved?.[key] === 'string' ? saved[key] : '';
      field.update();
    }
  }
  // Use the catalogue's current history entry. A fresh URL gets a fresh selection.
  categories.addEventListener('click', event => {
    if (event.target.closest('.land-grid a[href]')) saveFilters();
  });
  window.addEventListener('pageshow', restoreFilters, {capture: true});
  restoreFilters();
})();
