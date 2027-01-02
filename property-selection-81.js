/* Context filters for the property catalogue entry. */
window.createPropertySelection = function (panel, input, box, status, more, refresh) {
  const controls = panel.querySelector('[data-selection-controls]');
  const buttons = [...panel.querySelectorAll('[data-selection-mode]')];
  const fields = Object.fromEntries([...controls.querySelectorAll('select')].map(select => [select.name, select]));
  const chips = panel.querySelector('[data-selection-chips]');
  const reset = panel.querySelector('[data-selection-reset]');
  const note = panel.parentElement.querySelector('[data-selection-note]');
  fields.sort = status.parentElement.querySelector('select');
  const dataURL = panel.dataset.selectionIndex;
  const fixedMode = panel.dataset.selectionProfile;
  const getScope = () => window.avCatalogueAudience?.() || panel.dataset.selectionScope || '';
  const restricted = new Map();
  const pageSize = 8;
  const collator = new Intl.Collator('ru', {numeric: true, sensitivity: 'base'});
  const engineNames = {ev: 'Электромобиль', hybrid: 'Гибрид'};
  const kindNames = {model: 'Модель', make: 'Марка', section: 'Раздел'};
  const makeAliases = {'байди': 'BYD', 'бид': 'BYD', 'бюд': 'BYD', 'санни': 'SANY',
    'сани': 'SANY', 'либхер': 'Liebherr', 'зумлион': 'Zoomlion'};
  const clean = text => text.toLowerCase().replace(/ё/g, 'е').replace(/[^а-яa-z0-9]+/g, ' ').trim();
  const craneWord = /(^|\s)(автокран[а-я]*|краны?)(?=\s|$)/gi;
  const capacityWord = /(^|\s)(\d{1,3}(?:[.,]\d+)?)\s*(?:тонн[а-я]*|тн|т)(?=\s|$|[.,;])/gi;
  const engineWord = /(^|\s)(подключаемый\s+гибрид|гибрид[а-я]*|hybrid|phev|erev|hev|электромобил[а-я]*|электро|ev)(?=\s|$)/gi;
  const empty = {mode: '', make: '', value: '', sort: 'relevant'};
  let state = {...empty};
  let data, loadError, pendingLoad;
  let makes = {};
  let configuredMode = '';

  function parse(query) {
    const raw = query.trim();
    const craneMatches = [...raw.matchAll(craneWord)];
    const capacityMatches = [...raw.matchAll(capacityWord)];
    const engineMatches = [...raw.matchAll(engineWord)];
    const auto = craneMatches.length ? 'cranes' : engineMatches.length ? 'cars' : '';
    const mode = fixedMode || state.mode || auto;
    const capacity = mode === 'cranes' && capacityMatches.length === 1 &&
      !/\d\s*[-–—]\s*\d/.test(raw) ? capacityMatches[0] : null;
    const engine = mode === 'cars' && engineMatches.length === 1 ? engineMatches[0] : null;
    let rest = raw;
    if (mode === 'cranes') rest = rest.replace(craneWord, ' ');
    if (capacity) rest = rest.replace(capacityWord, ' ');
    if (engine) rest = rest.replace(engineWord, ' ');
    rest = clean(rest.replace(/\s+в\s+лизинг$/i, ''));
    let make = '';
    let makeToken = '';
    const candidates = [...(makes[mode] || []).map(name => [clean(name), name]),
      ...Object.entries(makeAliases).filter(([, name]) => makes[mode]?.includes(name))];
    for (const [token, name] of candidates.sort((a,b) => b[0].length - a[0].length)) {
      if (!token || !(' ' + rest + ' ').includes(' ' + token + ' ')) continue;
      make = name;
      makeToken = token;
      rest = (' ' + rest + ' ').replace(' ' + token + ' ', ' ').trim();
      break;
    }
    const value = capacity ? String(Number(capacity[2].replace(',', '.'))) :
      engine ? /^(?:электро|ev)/i.test(engine[2]) ? 'ev' : 'hybrid' : '';
    return {mode, make, makeToken, value, rest, capacity, engine};
  }

  function load() {
    if (data || pendingLoad || loadError) return;
    pendingLoad = fetch(dataURL).then(response => {
      if (!response.ok) throw new Error('Catalogue data unavailable');
      return response.json();
    }).then(rows => {
      if (!Array.isArray(rows.cars) || !Array.isArray(rows.cranes)) throw new Error('Invalid catalogue data');
      data = rows;
      for (const mode of ['cars', 'cranes']) {
        makes[mode] = [...new Set(data[mode].map(row => row[3]).filter(Boolean))].sort(collator.compare);
      }
      for (const [scope, paths] of Object.entries(rows.audienceOnly || {})) {
        for (const path of paths) restricted.set(rows.audienceBase + path, scope);
      }
      if (document.getElementById('property-categories')) {
        window.avPropertyAudiences = restricted;
        window.dispatchEvent(new CustomEvent('av:property-audiences', {detail: restricted}));
      }
    }).catch(() => { loadError = true; }).finally(() => {
      pendingLoad = null;
      refresh();
    });
  }

  function configure(mode) {
    if (configuredMode === mode) return;
    configuredMode = mode;
    const options = (values, all, label = value => value) =>
      [new Option(all, ''), ...values.map(value => new Option(label(value), value))];
    const exact = [...new Set(data[mode].map(row => row[4]).filter(Boolean))];
    fields.make.labels[0].querySelector('span').textContent = mode === 'cranes' ? 'Марка или шасси' : 'Марка';
    fields.value.labels[0].querySelector('span').textContent = mode === 'cranes' ? 'Грузоподъёмность' : 'Двигатель';
    for (const field of [fields.make, fields.value]) {
      field.setAttribute('aria-label', field.labels[0].querySelector('span').textContent);
    }
    fields.make.replaceChildren(...options(makes[mode], 'Все'));
    fields.value.replaceChildren(...(mode === 'cars' ?
      options(Object.keys(engineNames), 'Любой', key => engineNames[key]) :
      options(exact.sort((a,b) => Number(a)-Number(b)), 'Любая', value => value.replace('.', ',') + ' т')));
  }

  function writeInput(text) {
    input.value = text.replace(/\s+/g, ' ').trim();
  }

  function removeTyped(key, parsed) {
    if (key === 'value') {
      if (parsed.engine) writeInput(input.value.replace(engineWord, ' '));
      if (parsed.capacity) writeInput(input.value.replace(capacityWord, ' '));
    }
    if (key === 'make' && parsed.makeToken) {
      const pattern = parsed.makeToken.split(' ').join('[^а-яёa-z0-9]+');
      writeInput(input.value.replace(new RegExp('(^|[^а-яёa-z0-9])' + pattern + '(?=$|[^а-яёa-z0-9])', 'gi'), '$1'));
    }
  }

  function displayChips(parsed) {
    const active = {make: state.make || parsed.make, value: state.value || parsed.value};
    const shown = {make: active.make, value: parsed.mode === 'cranes' ?
      (active.value ? active.value.replace('.', ',') + ' т' : '') : engineNames[active.value]};
    // Keep the focused chip in the DOM until its filter has been removed.
    for (const chip of chips.querySelectorAll('button[data-remove-filter]')) {
      const label = shown[chip.dataset.removeFilter];
      chip.hidden = !label;
      chip.textContent = label ? label + ' ×' : '';
      if (label) chip.setAttribute('aria-label', 'Убрать фильтр «' + label + '»');
    }
  }

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const before = parse(input.value);
      const next = button.dataset.selectionMode;
      if (before.mode === next) return;
      if (before.mode && before.mode !== next) {
        removeTyped('value', before);
        removeTyped('make', before);
        if (before.mode === 'cranes') writeInput(input.value.replace(craneWord, ' '));
      }
      state = {...empty, mode: next};
      refresh(true);
    });
  }
  for (const [key, select] of Object.entries(fields)) {
    select.addEventListener('change', () => {
      const parsed = parse(input.value);
      const chosen = select.value;
      if (key !== 'sort') state.mode = parsed.mode;
      removeTyped(key, parsed);
      state[key] = chosen;
      refresh(true);
    });
  }
  chips.addEventListener('click', event => {
    const button = event.target.closest('[data-remove-filter]');
    if (!button) return;
    const key = button.dataset.removeFilter;
    const parsed = parse(input.value);
    state.mode = parsed.mode;
    state[key] = '';
    removeTyped(key, parsed);
    refresh(true);
    fields[key].focus({preventScroll: true});
  });
  reset.addEventListener('click', () => {
    const mode = parse(input.value).mode;
    writeInput('');
    state = {...empty, mode};
    refresh(true);
    input.focus({preventScroll: true});
  });

  function render(limit, start) {
    const parsed = parse(input.value);
    const {mode} = parsed;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.selectionMode === mode)));
    controls.hidden = !mode || !data;
    fields.sort.hidden = controls.hidden;
    note.hidden = true;
    if (!mode) return false;
    const scope = getScope();
    if (mode === 'cranes' && scope === 'personal') {
      controls.hidden = true;
      fields.sort.hidden = true;
      const change = document.createElement('a');
      change.href = '#for-business';
      change.className = 'property-change-audience';
      change.textContent = 'Искать для бизнеса и ИП';
      status.replaceChildren('Автокраны в каталоге доступны для бизнеса и ИП. ', change);
      return true;
    }
    if (!data) {
      load();
      status.textContent = loadError ? 'Подбор временно недоступен. Попробуйте общий поиск или выберите вид имущества ниже.' :
        'Загружаем подбор…';
      return true;
    }
    configure(mode);
    const make = state.make || parsed.make;
    const value = state.value || parsed.value;
    fields.make.value = make;
    fields.value.value = value;
    fields.sort.value = state.sort;
    displayChips(parsed);
    reset.hidden = !input.value.trim() && !make && !value && state.sort === 'relevant';
    note.hidden = !value;
    if (fixedMode && !input.value.trim() && !make && !value && state.sort === 'relevant') {
      fields.sort.hidden = true;
      status.textContent = '';
      return true;
    }
    note.textContent = mode === 'cars' ? 'Только версии с указанным типом двигателя.' :
      'Только разделы и модели с указанной грузоподъёмностью.';

    const words = parsed.rest.split(' ').filter(Boolean);
    const matches = data[mode].filter(([, title, , itemMake, itemValue, aliases]) => {
      if ((make && itemMake !== make) || (value && itemValue !== value)) return false;
      const text = clean(title + ' ' + (aliases || ''));
      const tokens = text.split(' ');
      return words.every(word => /^\d/.test(word) ? tokens.includes(word) :
        tokens.some(token => token.startsWith(word)));
    });
    const score = ([, title, kind, itemMake]) => {
      const name = clean(title);
      const detail = name.startsWith(clean(itemMake) + ' ') ? name.slice(clean(itemMake).length + 1) : name;
      if (words.length && (name === parsed.rest || detail === parsed.rest)) return -5;
      if (mode === 'cranes') return kind === 'section' && !itemMake ? -4 : kind === 'model' ? -3 : 0;
      return kind === 'make' ? -2 : 0;
    };
    matches.sort((a,b) => (state.sort === 'name' ? 0 : score(a) - score(b)) || collator.compare(a[1], b[1]));
    const visible = matches.slice(0, limit);
    status.textContent = matches.length ? 'Показано ' + visible.length + ' из ' + matches.length :
      'Ничего не найдено. Уточните запрос или уберите фильтр.';
    more.hidden = matches.length <= limit;
    if (!more.hidden) more.textContent = 'Показать ещё ' + Math.min(pageSize, matches.length - limit);
    const links = document.createDocumentFragment();
    for (const [url, title, kind, , itemValue, , dual] of visible.slice(start)) {
      const anchor = document.createElement('a');
      anchor.href = '/avangard-home-preview' + url;
      if (scope && dual) {
        const href = new URL(anchor.href);
        href.searchParams.set('scope', scope);
        anchor.href = href.href;
      }
      anchor.className = 'property-selection-result';
      const name = document.createElement('span');
      name.textContent = title;
      const summary = document.createElement('span');
      summary.className = 'property-selection-meta';
      const property = mode === 'cars' ? engineNames[itemValue] : (itemValue ? itemValue.replace('.', ',') + ' т' : '');
      summary.textContent = property ? kindNames[kind] + ' · ' + property : kindNames[kind];
      anchor.append(name, summary);
      links.append(anchor);
    }
    box.append(links);
    return true;
  }

  panel.hidden = false;
  return {
    render,
    active: () => Boolean(parse(input.value).mode),
    snapshot: () => ({...state}),
    restore: saved => { if (saved) state = {...empty, ...saved}; },
    ready: () => Boolean(data || loadError || (parse(input.value).mode === 'cranes' && getScope() === 'personal')),
    load,
    audienceReady: () => Boolean(data || loadError),
    allows: (url, scope) => !scope || !restricted.has(url) || restricted.get(url) === scope
  };
};
