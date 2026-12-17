(() => {
  const index = document.querySelector('.mc-choice-index');
  if (index) {
    const field = index.querySelector('.mc-choice-filter');
    const more = index.querySelector('details');
    const query = field?.querySelector('input');
    const address = new URL(location.href);
    let browsingAll = Boolean(history.state?.catalogueExpanded);
    function remember() {
      try {
        history.replaceState({...history.state, catalogueExpanded: browsingAll}, '', address);
      } catch { /* An offline file can still be filtered without rewriting its address. */ }
    }
    if (more) {
      more.open = browsingAll;
      more.addEventListener('toggle', () => {
        if (!query?.value.trim()) {
          browsingAll = more.open;
          remember();
        }
      });
    }
    if (!field) return;
    const reset = field.querySelector('button');
    const status = field.querySelector('[role="status"]');
    const first = index.querySelector('.mc-choice-first');
    const toggle = more.querySelector('summary');
    const normal = value => value.toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/[‐‑–-]/g, ' ').trim();
    const rows = Array.from(index.querySelectorAll('li'), item => ({
      item, text: normal(item.dataset.choice + ' ' + item.textContent)
    }));
    function filter() {
      const value = query.value.trim();
      const terms = value ? normal(value).split(/\s+/) : [];
      let matches = 0;
      for (const {item, text} of rows) {
        item.hidden = !terms.every(term => text.includes(term));
        if (!item.hidden) matches++;
      }
      first.hidden = !first.querySelector('li:not([hidden])');
      more.hidden = !more.querySelector('li:not([hidden])');
      toggle.hidden = Boolean(value);
      more.open = value ? !more.hidden : browsingAll;
      reset.hidden = !value;
      status.textContent = value ? (matches ? 'Найдено разделов: ' + matches : 'Совпадений нет. Попробуйте другое название.') : '';
      if (value) address.searchParams.set('find', value);
      else address.searchParams.delete('find');
      remember();
    }
    query.value = address.searchParams.get('find') || '';
    query.addEventListener('input', filter);
    reset.addEventListener('click', () => { query.value = ''; filter(); query.focus(); });
    field.hidden = false;
    filter();
    return;
  }
  const grid = document.querySelector('.mc-grid');
  const current = new URL(location.href);
  function carryFilter(link, query, sort) {
    const destination = new URL(link.href);
    if (query) destination.searchParams.set('q', query);
    else destination.searchParams.delete('q');
    if (sort === 'desc') destination.searchParams.set('sort', sort);
    else destination.searchParams.delete('sort');
    link.href = destination.href;
  }
  if (!grid) {
    document.querySelectorAll('.mc-page a:is([href*="#catalog-card-"], [href*="#catalog-version-"])').forEach(link =>
      carryFilter(link, current.searchParams.get('q'), current.searchParams.get('sort')));
    return;
  }
  const query = document.querySelector('#model-query');
  const sort = document.querySelector('#model-sort');
  const empty = document.querySelector('.mc-empty');
  const count = document.querySelector('.mc-count');
  const rows = Array.from(grid.children);
  const more = document.querySelector('.mc-more');
  const phone = matchMedia('(max-width: 620px)');
  const previewCount = 8;
  const selected = document.getElementById(location.hash.slice(1));
  let expanded = Boolean(history.state?.modelsExpanded);
  const normal = text => text.toLocaleLowerCase('ru').replace(/[-‐‑–]/g,' ').trim();
  const collator = new Intl.Collator('ru', {numeric:true});
  function render() {
    const value = query.value.trim();
    const terms = normal(value).split(/\s+/);
    rows.sort((a,b) => collator.compare(a.dataset.name, b.dataset.name) * (sort.value === 'desc' ? -1 : 1));
    const matches = rows.filter(row => terms.every(term => normal(row.textContent).includes(term)));
    const selectedIndex = matches.indexOf(selected?.closest('li'));
    const canExpand = phone.matches && !value && matches.length > previewCount;
    const showAll = expanded || selectedIndex >= previewCount;
    const shown = canExpand && !showAll ? matches.slice(0, previewCount) : matches;
    const visible = new Set(shown);
    for (const row of rows) row.hidden = !visible.has(row);
    grid.append(...rows);
    count.textContent = canExpand && !showAll ? `Показано ${shown.length} из ${matches.length} моделей` : `Найдено моделей: ${matches.length}`;
    more.hidden = !canExpand || selectedIndex >= previewCount;
    more.textContent = showAll ? 'Свернуть список' : `Ещё модели (${matches.length - previewCount})`;
    more.setAttribute('aria-expanded', String(showAll));
    empty.hidden = matches.length !== 0;
    const ask = empty.querySelector('[data-model-question]');
    if (ask) {
      ask.dataset.askSubject = 'Подбор BYD · ' + query.value.trim().slice(0,100);
      ask.dataset.askDraft = 'Интересует модель ' + query.value.trim().slice(0,100) + '. Подскажите, можно ли оформить её в лизинг?';
    }
    grid.querySelectorAll('[data-model-link]').forEach(link => carryFilter(link, value, sort.value));
    if (value) current.searchParams.set('q', value);
    else current.searchParams.delete('q');
    if (sort.value === 'desc') current.searchParams.set('sort', 'desc');
    else current.searchParams.delete('sort');
    try { history.replaceState({...history.state, modelsExpanded: expanded}, '', current); } catch { /* Локальная копия может запретить замену URL. */ }
  }
  query.value = current.searchParams.get('q') || '';
  sort.value = current.searchParams.get('sort') === 'desc' ? 'desc' : 'asc';
  query.addEventListener('input', render);
  sort.addEventListener('change', render);
  phone.addEventListener('change', render);
  more.addEventListener('click', () => {
    expanded = !expanded;
    render();
    if (expanded) grid.querySelectorAll('li:not([hidden])')[previewCount]?.focus({preventScroll: false});
  });
  empty.querySelector('button').addEventListener('click', () => {query.value = ''; render(); query.focus();});
  document.querySelector('.mc-controls').hidden = false;
  render();
  if (selected && grid.contains(selected) && !selected.closest('[hidden]')) {
    selected.focus({preventScroll: true});
    selected.scrollIntoView({block: 'center', behavior: 'instant'});
  }
})();
