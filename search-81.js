(() => {
  const offlineRoot = document.querySelector('meta[name="av-offline-root"]');
  function siteUrl(path) {
    if (!offlineRoot || !path.startsWith('/') || path.startsWith('//')) return new URL(path, location.href);
    const url = new URL(path.slice(1), new URL(offlineRoot.content, location.href));
    if (url.pathname.endsWith('/')) url.pathname += 'index.html';
    return url;
  }
  const params = new URLSearchParams(location.search);
  if (document.querySelector('[data-legacy-search]')) {
    const destination = siteUrl('/');
    destination.search = params;
    destination.searchParams.set('search', '1');
    location.replace(destination.href);
    return;
  }

  const inline = document.getElementById('direct-search');
  const panel = inline || document.getElementById('site-search-panel');
  if (!panel || (!inline && typeof panel.showModal !== 'function')) return;

  const form = panel.querySelector('form');
  const field = panel.querySelector('#search-query');
  const group = panel.querySelector('#search-scope');
  const content = panel.querySelector('.search-content');
  const suggestions = panel.querySelector('#search-suggestions');
  const examples = [...suggestions.querySelectorAll('[data-search-suggestion]')];
  const status = panel.querySelector('#search-status');
  const results = panel.querySelector('#search-results');
  const empty = panel.querySelector('#search-empty');
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'button-secondary';
  more.textContent = 'Показать ещё';
  more.hidden = true;
  results.after(more);
  const pageSize = 20;
  let matches = [];
  let shown = 0;
  const wider = panel.querySelector('#search-expand-scope');
  const fallback = siteUrl('/home/157/');
  const triggers = [...document.links].filter(link => {
    const url = new URL(link.href);
    return url.origin === fallback.origin && url.pathname === fallback.pathname;
  });
  const saved = history.state?.avangardSearch;
  let opener;
  let originPosition;
  let query = '';
  let scope = '';
  let lastResult = saved?.result;
  let resultScroll = saved?.scroll || 0;

  const stopWords = new Set(['в', 'на', 'с', 'по', 'о', 'и', 'или', 'для', 'как']);
  const tokenize = text => text.toLowerCase().replaceAll('ё', 'е').match(/[a-zа-я0-9]+/g) || [];
  const normalize = text => (text || '').trim().slice(0, field.maxLength);
  const index = avangardSearchIndex.map(item => ({
    ...item,
    titleWords: tokenize(item.title),
    aliasWords: tokenize(item.aliases),
    summaryWords: tokenize(item.description),
  }));
  const byAudience = group.hasAttribute('data-audience-scopes');
  if (!byAudience) {
    for (const name of new Set(index.map(item => item.group))) {
      group.add(new Option(name, name));
    }
  }
  const scopes = new Map([...group.options].map(option => [option.value, option.textContent]));
  const legacyLabels = new Map();
  if (byAudience) {
    for (const option of group.options) {
      if (!option.value) continue;
      legacyLabels.set(option.textContent, option.value);
      for (const label of (option.dataset.legacyScopes || '').split('|').filter(Boolean)) {
        legacyLabels.set(label, option.value);
      }
    }
  }

  function resolveScope(requested) {
    if (scopes.has(requested)) return requested;
    if (!byAudience || !requested) return '';
    if (legacyLabels.has(requested)) return legacyLabels.get(requested);
    const oldSection = index.filter(item => item.group === requested);
    if (!oldSection.length) return '';
    const compatible = [...scopes.keys()].filter(value =>
      value && oldSection.every(item => item.audiences?.includes(value))
    );
    return compatible.length === 1 ? compatible[0] : '';
  }

  function matchScore(item, terms) {
    const prefix = (words, term) => term.length >= 4 && words.some(word =>
      word.length >= 4 && (word.startsWith(term) || term.startsWith(word))
    );
    let score = 0;
    for (const term of terms) {
      if (item.titleWords.includes(term)) score += 12;
      else if (item.aliasWords.includes(term)) score += 9;
      else if (prefix(item.titleWords, term)) score += 7;
      else if (prefix(item.aliasWords, term)) score += 5;
      else if (item.summaryWords.includes(term) || prefix(item.summaryWords, term)) score += 2;
      else return 0;
    }
    return score;
  }

  function resultRow(item) {
    const row = document.createElement('li');
    const meta = document.createElement('p');
    meta.className = 'search-result-meta';
    const section = byAudience && scope ? scopes.get(scope) : item.group;
    meta.textContent = section + ' · ' + item.kind;
    const heading = document.createElement('h3');
    const link = document.createElement('a');
    const target = siteUrl(item.url);
    if (item.issues || item.issueAnchors) {
      const numbers = new Set(query.toLowerCase().match(/\d+/g) || []);
      const selected = item.issues?.filter(number => numbers.has(number));
      if (selected?.length === 1) target.searchParams.set('issue', selected[0]);
      const [firstNumber] = numbers;
      const anchor = item.issueAnchors?.[firstNumber];
      if (numbers.size === 1 && anchor) target.hash = anchor;
    }
    if (item.protocols) {
      const numbers = query.replace(/[–—−]/g, '-').replace(/\s*([-\/])\s*/g, '$1')
        .match(/\d{3,}(?:[-\/]\d+)*/g) || [];
      const relevant = [...new Set(numbers)].filter(number =>
        item.protocols.some(protocol => protocol.startsWith(number)));
      if (relevant.length === 1) target.searchParams.set('protocol', relevant[0]);
    }
    if (!inline && target.origin === location.origin) target.searchParams.set('q', query);
    if (!inline && scope && target.origin === location.origin) target.searchParams.set('scope', scope);
    link.href = target.href;
    link.textContent = item.title;
    link.dataset.searchResult = item.id;
    heading.append(link);
    const summary = document.createElement('p');
    summary.textContent = item.description;
    row.append(meta, heading, summary);
    return row;
  }

  function appendResults(count) {
    const batch = matches.slice(shown, shown + count);
    results.append(...batch.map(match => resultRow(match.item)));
    shown += batch.length;
    more.hidden = shown >= matches.length;
  }

  function render(nextQuery, nextScope, count = pageSize) {
    query = normalize(nextQuery);
    scope = resolveScope(nextScope);
    field.value = query;
    group.value = scope;
    const terms = [...new Set(tokenize(query).filter(term => !stopWords.has(term)))];
    const issueNumber = terms.find(term => /^(?:ico)?\d+$/.test(term))?.replace(/^ico/, '');
    const issueLookup = issueNumber && terms.every(term =>
      /^(?:\d+|ico\d*|выпуск[а-я]*|облигац[а-я]*|токен[а-я]*|номер|программ[а-я]*|й|го)$/.test(term)
    );
    matches = index
      .filter(item => !scope || (byAudience ? item.audiences?.includes(scope) : item.group === scope))
      .map(item => {
        const score = matchScore(item, terms);
        return {item, score: score && issueLookup && item.issueNumber === issueNumber ? score + 20 : score};
      })
      .filter(match => match.score)
      .sort((a, b) => b.score - a.score || Number(b.item.url.startsWith('/')) - Number(a.item.url.startsWith('/')));
    results.replaceChildren();
    shown = 0;
    appendResults(count);
    results.hidden = !matches.length;
    empty.hidden = !query || Boolean(matches.length);
    wider.hidden = !scope;
    suggestions.hidden = Boolean(query);
    if (byAudience) {
      for (const example of examples) example.hidden = example.dataset.searchScope !== scope;
    }
    status.textContent = !query ? ''
      : matches.length ? 'Найдено по запросу «' + query + '»: ' + matches.length
      : 'По запросу «' + query + '» ничего не найдено';
  }

  function remember() {
    try {
      history.replaceState({...history.state, avangardSearch: {
        query, scope, draft: field.value, shown, open: !inline && panel.open, result: lastResult, scroll: resultScroll,
        opener: triggers.indexOf(opener),
      }}, '');
    } catch {
      // The panel and result links also work when history entries are read-only.
    }
  }

  function show(trigger, restoreResult = false) {
    if (inline) {
      field.focus();
      return;
    }
    if (panel.open) return;
    opener = trigger;
    originPosition = {left: window.scrollX, top: window.scrollY};
    panel.showModal();
    content.scrollTop = resultScroll;
    const result = restoreResult && [...results.querySelectorAll('a')].find(link =>
      link.dataset.searchResult === lastResult
    );
    (result || (restoreResult && query ? status : field)).focus({preventScroll: true});
    remember();
  }

  function dismiss() {
    resultScroll = content.scrollTop;
    panel.close();
  }

  function search(nextQuery, nextScope, focusResults = true) {
    lastResult = undefined;
    resultScroll = 0;
    render(nextQuery, nextScope);
    if (inline && location.protocol !== 'file:') {
      const url = new URL(location.href);
      if (query) url.searchParams.set('q', query);
      else url.searchParams.delete('q');
      if (scope) url.searchParams.set('scope', scope);
      else url.searchParams.delete('scope');
      history.replaceState(history.state, '', url);
    }
    content.scrollTop = 0;
    if (focusResults && query) status.focus({preventScroll: true});
    else if (focusResults) field.focus({preventScroll: true});
    remember();
  }

  render(saved?.query ?? params.get('q'), saved?.scope ?? params.get('scope'), saved?.shown || pageSize);
  if (saved) field.value = saved.draft;

  for (const trigger of triggers) {
    if (!inline) trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', panel.id);
    trigger.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const requested = new URL(trigger.href).searchParams;
      if (requested.has('q')) search(requested.get('q'), requested.get('scope'), false);
      show(trigger, requested.has('q'));
    });
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    search(field.value, group.value);
  });
  group.addEventListener('change', () => search(field.value, group.value, false));
  for (const example of examples) {
    example.addEventListener('click', () => search(example.textContent, group.value));
  }
  more.addEventListener('click', () => {
    const firstNew = shown;
    appendResults(pageSize);
    results.children[firstNew]?.querySelector('a')?.focus();
    remember();
  });
  wider.addEventListener('click', () => search(query, ''));
  results.addEventListener('click', event => {
    const link = event.target.closest('[data-search-result]');
    if (!link) return;
    lastResult = link.dataset.searchResult;
    resultScroll = content.scrollTop;
    remember();
  });
  if (inline) return;
  panel.querySelector('[data-search-close]').addEventListener('click', dismiss);
  panel.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    dismiss();
  });
  panel.addEventListener('close', () => {
    remember();
    opener?.focus({preventScroll: true});
    if (originPosition) window.scrollTo({...originPosition, behavior: 'instant'});
  });

  if (saved?.open || (!saved && (params.get('search') === '1' || location.pathname === fallback.pathname))) {
    const restored = triggers[saved?.opener];
    const trigger = restored?.getClientRects().length ? restored : triggers.find(link => link.getClientRects().length);
    show(trigger, true);
  }
})();
