(() => {
  const index = document.querySelector('.mc-choice-index');
  if (index) {
    const field = index.querySelector('.mc-choice-filter');
    const more = index.querySelector('details');
    const query = field?.querySelector('input');
    const address = new URL(location.href);
    let browsingAll = Boolean(history.state?.catalogueExpanded);
    let batch = Number(history.state?.catalogueBatch) || 0;
    function remember() {
      try {
        history.replaceState({...history.state, catalogueExpanded: browsingAll, catalogueBatch:batch}, '', address);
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
    const pages = document.createElement('div');
    pages.className = 'choice-paging';
    pages.innerHTML = '<button type="button" aria-label="Предыдущие марки">←</button><span role="status"></span><button type="button" aria-label="Следующие марки">→</button>';
    const [back, summary, forward] = pages.children;
    more.append(pages);
    const step = 10;
    const entries = rows.filter(row => more.contains(row.item));
    const turn = offset => {
      batch += offset;
      filter();
      const link = more.querySelector('li:not([hidden]) a');
      link?.focus({preventScroll:true});
      if (link && link.getBoundingClientRect().top < 120) link.scrollIntoView({block:'center'});
    };
    back.onclick = () => turn(-1);
    forward.onclick = () => turn(1);
    function filter() {
      const value = query.value.trim();
      const normalized = normal(value);
      const terms = value.toLowerCase()==='vw' && first.classList.contains('mc-choice-cars') ? ['volkswagen'] : value ? normalized.split(/\s+/) : [];
      let matches = 0;
      for (const {item, text} of rows) {
        item.hidden = !terms.every(term => text.includes(term));
        if (!item.hidden) matches++;
      }
      first.hidden = !first.querySelector('li:not([hidden])');
      more.hidden = !more.querySelector('li:not([hidden])');
      const hits = entries.filter(row => !row.item.hidden);
      batch = Math.max(0,Math.min(batch,Math.ceil(hits.length / step)-1));
      hits.forEach(({item},i) => item.hidden = Math.floor(i/step) !== batch);
      pages.hidden = hits.length <= step;
      back.disabled = batch === 0;
      forward.disabled = (batch + 1)*step >= hits.length;
      summary.textContent = (batch*step+1) + '–' + Math.min((batch+1)*step,hits.length) + ' из ' + hits.length;
      toggle.hidden = Boolean(value);
      more.open = value ? !more.hidden : browsingAll;
      reset.hidden = !value;
      status.textContent = value ? (matches ? 'Найдено разделов: ' + matches : 'Совпадений нет. Попробуйте другое название.') : '';
      if (value) address.searchParams.set('find', value);
      else address.searchParams.delete('find');
      remember();
    }
    query.value = address.searchParams.get('find') || '';
    query.addEventListener('input', () => {batch=0;filter();});
    reset.addEventListener('click', () => { query.value = ''; batch=0;filter(); query.focus(); });
    field.hidden = false;
    filter();
    return;
  }
  const grid = document.querySelector('.mc-grid');
  const current = new URL(location.href);
  function carryFilter(link, query, sort) {
    const destination = new URL(link.href);
    if (current.searchParams.has('drive')) destination.searchParams.set('drive',current.searchParams.get('drive'));
    else destination.searchParams.delete('drive');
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
// Только полное название семейства. Сохраняем + до разбиения запроса на слова.
function yuanQuery(raw) {
  const s = raw.toLowerCase().trim().replace(/[\s‐‑–-]+/g, ' ');
  const m = s.match(/^(?:(?:byd|бид|б[аи]й ?ди|би ?уай ?ди) )?(?:yuan|юань?)(?: ?(\+)| (p|pl|plu|plus|п|пл|плю|плюс|pr|pro|пр|про|u|up|а|ап))?$/u);
  if (!m) return null;
  const t = m[1] || m[2];
  if (!t) return 'byd yuan';
  if (t === 'p' || t === 'п') return 'byd yuan p';
  if (/^(pr|пр)/u.test(t)) return 'byd yuan pro';
  if (/^[uа]/u.test(t)) return 'byd yuan up';
  return 'byd yuan plus';
}

  const normal = text => text.toLocaleLowerCase('ru').replace(/[-‐‑–]/g,' ').trim();
  const collator = new Intl.Collator('ru', {numeric:true});
  const drives = {all:'Все',ev:'Электро',hybrid:'Гибриды'};
  let drive = Object.hasOwn(drives,current.searchParams.get('drive')) ? current.searchParams.get('drive') : 'all';
  const filters = document.createElement('div');
  filters.className = 'drive-filter';
  filters.setAttribute('role','group');
  filters.setAttribute('aria-label','Тип двигателя');
  // A single model may have both an electric and a hybrid version.
  const versions = new Map(rows.map(row => {
    const common = row.dataset.name + ' ' + row.querySelector('p,.vm-spec').textContent;
    return [row, Array.from(row.querySelectorAll('a[data-engine]'), link => ({
      link, text: normal(common + ' ' + link.textContent)
    }))];
  }));
  const selectedRow = selected && grid.contains(selected) ? selected.closest('li') : null;
  if (selectedRow && drive !== 'all' && !versions.get(selectedRow).some(({link}) =>
    (selected === selectedRow || selected === link) && link.dataset.engine === drive)) drive = 'all';
  if (grid.querySelector('[data-engine="ev"]') && grid.querySelector('[data-engine="hybrid"]')) {
    for (const [key,text] of Object.entries(drives)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.drive = key;
      button.textContent = text;
      button.onclick = () => { drive = key; expanded = false; render(); };
      filters.append(button);
    }
    document.querySelector('.mc-controls').after(filters);
  }
  function render() {
    for (const button of filters.children) button.setAttribute('aria-pressed',String(button.dataset.drive === drive));
    if (drive === 'all') current.searchParams.delete('drive');
    else current.searchParams.set('drive',drive);
    const value = query.value.trim();
    const byYuan = rows.some(r => r.dataset.name === 'BYD Yuan') && yuanQuery(value);
    const sp = normal(value).replace(/\s+/g,' ').match(/^(?:(?:byd|бид|байди) )?сонг про(?: ?(дм|dm))?$/u);
    const bySong = sp && rows.some(r=>r.dataset.name==='BYD Song Pro') && (sp[1] ? 'byd song pro dm' : 'byd song pro');
    const terms = normal(byYuan || bySong || value).split(/\s+/);
    // A separate series letter in “Song L” must not match the middle of “Plus”.
    const matchesQuery = text => terms.every(term =>
      terms.length > 1 && /^[a-z]$/.test(term)
        ? text.startsWith(term) || text.includes(' ' + term)
        : text.includes(term));
    rows.sort((a,b) => collator.compare(a.dataset.name, b.dataset.name) * (sort.value === 'desc' ? -1 : 1));
    const matches = rows.filter(row => {
      const options = versions.get(row);
      for (const {link,text} of options) {
        link.hidden = (drive !== 'all' && link.dataset.engine !== drive) ||
          !matchesQuery(text);
      }
      return options.some(({link}) => !link.hidden);
    });
    const selectedIndex = selectedRow && !selected.hidden ? matches.indexOf(selectedRow) : -1;
    if (selectedRow && selectedIndex < 0) current.hash = '';
    const canExpand = !value && matches.length > previewCount;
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
  empty.querySelector('button').addEventListener('click', () => {query.value = ''; drive = 'all'; expanded = false; render(); query.focus();});
  document.querySelector('.mc-controls').hidden = false;
  render();
  if (selectedRow && !selected.closest('[hidden]')) {
    selected.focus({preventScroll: true});
    selected.scrollIntoView({block: 'center', behavior: 'instant'});
  }
})();
