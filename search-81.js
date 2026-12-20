(() => {
  const offlineRoot = document.querySelector('meta[name="av-offline-root"]');
  function siteUrl(path) {
    if (!offlineRoot || !path.startsWith('/') || path.startsWith('//')) return new URL(path, location.href);
    const url = new URL(path.slice(1), new URL(offlineRoot.content, location.href));
    if (location.protocol === 'file:' && url.pathname.endsWith('/')) url.pathname += 'index.html';
    const version = document.querySelector('meta[name="av-prototype-version"]')?.content;
    if (version && url.pathname.endsWith('.html')) url.searchParams.set('av',version);
    return url;
  }
  function recoverPage(section) {
    const path = location.pathname.slice(offlineRoot ? new URL(offlineRoot.content, location.href).pathname.length - 1 : 0).toLowerCase().replace(/\/+$/, '') + '/';
    const context = section.querySelector('.v81-recovery-context');
    const field = section.querySelector('#recovery-query');
    const pages = avangardSearchIndex.filter(item => item.url.startsWith('/home/') && item.url.endsWith('/'));
    if (/^\/(?:eng|en)\//.test(path)) {
      section.lang = 'en';
      section.querySelector('h1').textContent = 'Page not found';
      document.title = 'Page not found · AVANGARD LEASING';
      section.querySelector('[data-english-recovery]').hidden = false;
      section.querySelector('label').textContent = 'Search the Russian site';
      field.title = 'Enter a name or number';
      section.querySelector('button').textContent = 'Search';
      const links = section.querySelectorAll('nav a');
      links[0].textContent = 'Home in Russian';
      links[1].textContent = 'Site map in Russian';
      section.querySelector('nav').setAttribute('aria-label', 'Other links');
      return;
    }

    let closest;
    let title;
    for (const item of pages) {
      if (path.startsWith(item.url) && item.url.length > (closest?.url.length || 0)) closest = item;
    }
    const issue = path.match(/^\/home\/investors\/(bonds|tokens)\/(?:old-)?(?:issue|ico)[-_]?(\d+)(?:\/|\.html?\/)/);
    if (issue) {
      const [, family, number] = issue;
      const route = `/home/investors/${family}/`;
      const exact = pages.find(item => item.url.startsWith(route) && item.issueNumber === number);
      closest = exact || closest;
      if (exact && family === 'bonds') title = `Облигации · выпуск № ${number}`;
      if (!field.value) field.value = family === 'bonds' ? `${number} выпуск облигаций` : `ICO ${number}`;
    }
    const lot = path.match(/^\/home\/lessees\/imuschestvo\/[a-z0-9-]*\b(\d{4}-\d{2})(?:-|\/)/);
    if (lot) {
      const propertyPages = pages.filter(item => item.url.startsWith('/home/lessees/imuschestvo/') && item.url.endsWith(`-${lot[1]}/`));
      if (propertyPages.length === 1) closest = propertyPages[0];
    }
    if (!closest) return;
    const link = document.createElement('a');
    link.href = siteUrl(closest.url).href;
    link.textContent = title || closest.title;
    context.replaceChildren(link);
  }
  const recovery = document.querySelector('.v81-recovery');
  if (recovery) {
    if (typeof avangardSearchIndex !== 'undefined') recoverPage(recovery);
    const form = recovery.querySelector('form');
    const field = form.querySelector('input');
    const relatedLink = [...recovery.querySelectorAll('.v81-recovery-context a')].find(link => !link.parentElement.hidden);
    function rememberRecoveryFocus(target) {
      try {
        history.replaceState({...history.state, recoveryFocus: target, recoveryQuery: field.value}, '');
      } catch {
        // The recovery links and form remain usable in read-only history entries.
      }
    }
    relatedLink?.addEventListener('click', event => {
      if (event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) rememberRecoveryFocus('link');
    });
    form.addEventListener('submit', () => rememberRecoveryFocus('field'));
    window.addEventListener('pageshow', event => {
      if (!event.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
      const {recoveryFocus, recoveryQuery} = history.state || {};
      if (!recoveryFocus) return;
      field.value = recoveryQuery;
      (recoveryFocus === 'link' && relatedLink ? relatedLink : field).focus({preventScroll: true});
    });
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
  const clear = panel.querySelector('[data-search-clear]');
  const group = panel.querySelector('#search-scope');
  const content = panel.querySelector('.search-content');
  // On short screens the whole dialog scrolls, including the scope choices.
  const scroller = () => !inline && panel.open && getComputedStyle(panel).overflowY === 'auto' ? panel : content;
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
  let contextChoices = false;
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
  const inflections = new Set(['а', 'я', 'у', 'ю', 'е', 'ы', 'и', 'ов', 'ев', 'ым', 'им', 'ом', 'ем', 'ами', 'ями', 'ах', 'ях', 'ой', 'ей', 'ого', 'ему', 'ому']);
  const tokenize = text => text.toLowerCase().replaceAll('ё', 'е').match(/[a-zа-я0-9]+/g) || [];
  const searchTerms = text => [...new Set(tokenize(text).filter(term => !stopWords.has(term)))];
  const intentKey = terms => [...terms].sort().join(' ');
  const normalize = text => (text || '').trim().slice(0, field.maxLength);
  // Resolve the sibling script from this bundle, including subdirectory and offline previews.
  const source = new URL('search-index.js', document.currentScript.src);
  const revision = document.querySelector('meta[name="av-prototype-version"]')?.content;
  if (revision && source.protocol !== 'file:') source.searchParams.set('v', revision);
  let loading;
  let prepared;
  let renderId = 0;
  const available = () => typeof avangardSearchIndex !== 'undefined' && Array.isArray(avangardSearchIndex);
  function loadIndex() {
    if (available()) return Promise.resolve(true);
    if (!loading) {
      loading = new Promise(resolve => {
        const script = document.createElement('script');
        script.src = source.href;
        script.onerror = script.onload = () => {
          loading = null;
          script.remove();
          resolve(available());
        };
        document.head.append(script);
      });
    }
    return loading;
  }
  const entries = () => prepared ??= avangardSearchIndex.map(item => ({
    ...item,
    titleWords: tokenize(item.title),
    aliasWords: tokenize(item.aliases),
    summaryWords: tokenize(item.description),
    intentKeys: new Set(item.intents?.map(phrase => intentKey(searchTerms(phrase)))),
  }));
  const choices = [...group.querySelectorAll('input[name="scope"]')];
  const scopes = new Map(choices.map(option => [option.value, option.dataset.section]));
  const legacyLabels = new Map();
  for (const option of choices) {
    if (!option.value) continue;
    legacyLabels.set(option.dataset.section, option.value);
    for (const label of (option.dataset.legacyScopes || '').split('|').filter(Boolean)) {
      legacyLabels.set(label, option.value);
    }
  }

  function resolveScope(requested) {
    if (scopes.has(requested)) return requested;
    if (!requested) return '';
    if (legacyLabels.has(requested)) return legacyLabels.get(requested);
    if (!available()) return '';
    const oldSection = entries().filter(item => item.group === requested);
    if (!oldSection.length) return '';
    const compatible = [...scopes.keys()].filter(value =>
      value && oldSection.every(item => item.audiences?.includes(value))
    );
    return compatible.length === 1 ? compatible[0] : '';
  }

  function matchScore(item, terms) {
    const prefix = (words, term) => term.length >= 3 && words.some(word =>
      word.length >= 4 && (word.startsWith(term) || (term.startsWith(word) && inflections.has(term.slice(word.length))))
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

  function resultRow({item, direct}) {
    const row = document.createElement('li');
    row.toggleAttribute('data-search-context-choice', contextChoices && direct && Boolean(item.context));
    const meta = document.createElement('p');
    meta.className = 'search-result-meta';
    const audience = item.audiences?.length === 1 ? item.audiences[0] : '';
    const section = ((scope || audience) && scopes.get(scope || audience)) || item.group;
    meta.textContent = [...new Set([item.context || section, item.kind !== 'Страница' && item.kind]
      .filter(Boolean))].join(' · ');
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
    results.append(...batch.map(resultRow));
    shown += batch.length;
    more.hidden = shown >= matches.length;
  }

  function render(nextQuery, nextScope, count = pageSize, editing = false) {
    const request = ++renderId;
    query = normalize(nextQuery);
    scope = resolveScope(nextScope);
    // Reassigning the normalized string while typing loses the next word's space and the caret.
    if (!editing) field.value = query;
    clear.hidden = !field.value;
    choices.find(option => option.value === scope).checked = true;
    promptForScope();
    const terms = searchTerms(query);
    const requestIntent = intentKey(terms);
    const symbol = tokenize(query).join(' ').match(/\bavangard (?:usd|eur|byn|rub) \d+\b/)?.[0];
    const numbers = terms.filter(term => /^(?:ico)?\d+$/.test(term));
    const issueNumber = numbers.length === 1 && numbers[0].replace(/^ico/, '');
    const currency = terms.find(term => /^(?:usd|eur|byn|rub)$/.test(term));
    const trade = terms.find(term => /^(?:купить|продать|покупк[аиуе]|продаж[аиуе])$/.test(term));
    const issueLookup = issueNumber && terms.every(term =>
      term === currency || term === trade || (symbol && term === 'avangard') ||
      /^(?:\d+|ico\d*|выпуск[а-я]*|облигац[а-я]*|токен[а-я]*|погаш[ае][а-я]*|выплат[а-я]*|купоны?|выкуп[а-я]*|доход|ставка|номер|программ[а-я]*|й|го)$/.test(term)
    );
    const incomplete = editing && query && (!terms.length || (terms.length === 1 &&
      terms[0].length < 3 && !/\d/.test(query)));
    if (terms.length && !incomplete && !available()) {
      results.hidden = more.hidden = empty.hidden = suggestions.hidden = true;
      status.textContent = 'Ищем…';
      loadIndex().then(ready => {
        if (request !== renderId) return;
        if (!ready) {
          status.textContent = 'Поиск не загрузился. Нажмите «Найти», чтобы попробовать снова.';
          return;
        }
        render(nextQuery, nextScope, count, editing);
        if (panel.open && lastResult) {
          scroller().scrollTop = resultScroll;
          if (document.activeElement === status) selectedResult()?.focus({preventScroll:true});
        }
        remember();
      });
      return;
    }
    matches = !terms.length || incomplete ? [] : entries()
      .filter(item => !scope || item.audiences?.includes(scope))
      .filter(item => !symbol || !item.issueSymbols || item.issueSymbols.some(value => tokenize(value).join(' ') === symbol))
      .map(item => {
        const slot = item.issueNumber;
        const exactIssue = issueLookup && slot === issueNumber &&
          (!currency || item.issueCurrency?.toLowerCase() === currency) &&
          !terms.some(word => /^(ico|токен)/.test(word) && !item.url.includes('/tokens/')) &&
          !terms.some(word => /^облигац/.test(word) && !item.url.includes('/bonds/'));
        if (issueLookup && slot && !exactIssue) return {item, score:0, direct:false};
        return {item, direct: Boolean(exactIssue) || item.intentKeys.has(requestIntent),
          score: matchScore(item, terms) + (exactIssue ? 1000 : 0)};
      })
      .filter(match => match.direct || match.score)
      .sort((a, b) => Number(b.direct) - Number(a.direct)
        || b.score - a.score || Number(b.item.url.startsWith('/')) - Number(a.item.url.startsWith('/')));
    const hit = issueLookup && trade
      ? matches.find(m => m.direct && m.item.issueNumber === issueNumber)
      : null;
    if (hit?.item.tradeGuide) {
      const url = hit.item.tradeGuide;
      const guide = entries().find(item => item.url === url);
      if (guide) {
        const sell = /^прод/.test(trade) && url.includes('/buyselltokens/');
        matches = matches.filter(m => m.item !== guide);
        matches.splice(1, 0, {item: {...guide, issues:[issueNumber], url: url + (sell ? '#sell-token' : '')}, direct:true});
      }
    }
    contextChoices = new Set(matches.filter(match => match.direct && match.item.context).map(match => match.item.context)).size > 1;
    results.replaceChildren();
    shown = 0;
    appendResults(count);
    results.hidden = !matches.length;
    empty.hidden = !query || incomplete || Boolean(matches.length);
    wider.hidden = !scope;
    suggestions.hidden = Boolean(query) && !incomplete;
    for (const example of examples) example.hidden = example.dataset.searchScope !== scope;
    status.textContent = !query ? ''
      : incomplete ? 'Продолжайте ввод или нажмите «Найти»'
      : matches.length ? 'Результатов: ' + matches.length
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

  function selectedResult() {
    return [...results.querySelectorAll('a')].find(link => link.dataset.searchResult === lastResult);
  }

  function show(trigger, restoreResult = false) {
    if (inline) {
      field.focus();
      return;
    }
    if (panel.open) return;
    loadIndex();
    opener = trigger;
    originPosition = {left: window.scrollX, top: window.scrollY};
    panel.showModal();
    scroller().scrollTop = resultScroll;
    const result = restoreResult && selectedResult();
    (result || (restoreResult && query ? status : field)).focus({preventScroll: true});
    remember();
  }

  function dismiss() {
    flushInput();
    resultScroll = scroller().scrollTop;
    panel.close();
  }

  function search(nextQuery, nextScope, focusResults = true, editing = false) {
    clearTimeout(inputTimer);
    inputTimer = undefined;
    lastResult = undefined;
    resultScroll = 0;
    render(nextQuery, nextScope, pageSize, editing);
    if (inline && location.protocol !== 'file:') {
      const url = new URL(location.href);
      if (query) url.searchParams.set('q', query);
      else url.searchParams.delete('q');
      if (scope) url.searchParams.set('scope', scope);
      else url.searchParams.delete('scope');
      history.replaceState(history.state, '', url);
    }
    scroller().scrollTop = 0;
    if (focusResults && query) {
      status.focus({preventScroll: true});
      if (scroller() === panel) status.scrollIntoView({block: 'center'});
    }
    else if (focusResults) field.focus({preventScroll: true});
    remember();
  }

  let inputTimer;
  function flushInput() {
    if (inputTimer !== undefined) search(field.value, scope, false, true);
  }
  function preview() {
    ++renderId;
    clearTimeout(inputTimer);
    inputTimer = undefined;
    clear.hidden = !field.value;
    if (!normalize(field.value)) {
      search('', scope, false, true);
      return;
    }
    // No stale links during the debounce interval. Never move focus on live updates.
    results.hidden = more.hidden = empty.hidden = suggestions.hidden = true;
    status.textContent = '';
    inputTimer = setTimeout(flushInput, 180);
  }
  field.addEventListener('input', event => { if (!event.isComposing) preview(); });
  field.addEventListener('compositionend', preview);
  clear.addEventListener('click', () => {
    field.focus({preventScroll:true});
    search('', scope, false);
  });
  render(saved?.draft ?? saved?.query ?? params.get('q'), saved?.scope ?? params.get('scope'),
    saved?.shown || pageSize, false);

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
    search(field.value, scope);
  });
  function promptForScope() {
    field.placeholder = 'Например, ' + ({personal: 'квартира', invest: 'облигации', clients: 'ЕРИП'}[scope] || 'офис');
  }
  group.addEventListener('change', event => {
    search(field.value, event.target.value, false);
  });
  for (const example of examples) {
    example.addEventListener('click', () => search(example.textContent, scope));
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
    resultScroll = scroller().scrollTop;
    remember();
  });
  if (inline) {
    window.addEventListener('pageshow', event => {
      if (event.persisted || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') {
        selectedResult()?.focus({preventScroll: true});
      }
    });
    return;
  }
  panel.querySelector('[data-search-close]').addEventListener('click', dismiss);
  panel.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.isComposing) return;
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
