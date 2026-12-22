/* Local archive. The complete list and the original articles remain readable without scripts. */
(() => {
  const archiveKeys = ['topic', 'q', 'shown'];
  function publicationDate(text) {
    const date = text.trim();
    const iso = date.match(/^20\d{2}-\d{2}-\d{2}$/);
    if (iso) return iso[0];
    const parts = date.match(/^(\d{1,2})\.(\d{1,2})\.(20\d{2})$/);
    if (parts) return [parts[3], parts[2].padStart(2, '0'), parts[1].padStart(2, '0')].join('-');
    return '';
  }
  const room = document.querySelector('.newsroom');
  if (room) {
    const search = room.querySelector('input[type="search"]');
    const topics = [...room.querySelectorAll('[data-topic]')];
    const normalize = text => (text.toLocaleLowerCase('ru').replaceAll('ё', 'е')
      .replace(/\bico(?=\d)/g, 'ico ').match(/[a-zа-я0-9]+/g) || []).join(' ');
    const desktop = matchMedia('(min-width: 761px)');
    const entries = [...room.querySelectorAll('[data-news-topic]')].map(el => ({
      el, topic: el.dataset.newsTopic, date: el.dataset.newsDate,
      text: normalize([...el.querySelectorAll('.news-meta > *,h2,p,:scope > a')].map(n => n.textContent).join(' ')
        + ' ' + (el.dataset.keywords || '') + ' ' + (el.dataset.newsDate || '')),
    }));
    const localRows = entries.filter(row => {
      const url = new URL(row.el.querySelector('a').href);
      return url.origin === location.origin && (url.protocol !== 'file:' || !row.el.classList.contains('news-row-old'));
    }).map(row => {
      const numbers = (row.el.dataset.newsIssues || '').split(' ').filter(Boolean);
      const link = row.el.querySelector('a');
      if (numbers.length) row.text += ' ' + numbers.join(' ');
      return { numbers, link, href: link.href };
    });
    const older = room.querySelector('.news-archive');
    const more = room.querySelector('.news-more');
    const clear = room.querySelector('.news-clear');
    const status = room.querySelector('.news-status');
    const batch = 10;
    const footTopics = document.querySelectorAll('[data-foot-news]');
    // A leasing trigger owns a dialog listener. Keep navigation to income a plain link.
    const leasing = document.querySelector('.foot-calc');
    const investmentsUrl = document.querySelector('[data-foot-invest]')?.getAttribute('href');
    const income = document.createElement('a');
    if (leasing && investmentsUrl) {
      income.className = leasing.className;
      income.href = investmentsUrl + '#income-calculator';
      income.append(leasing.querySelector('.av-pictogram').cloneNode(true), 'Рассчитать доход');
    }
    let topic = '';
    let limit = batch;

    function archiveState() {
      return { topic, q: search.value.trim(), shown: limit > batch ? String(limit) : '' };
    }

    function render() {
      const normalized = normalize(search.value);
      const terms = normalized.split(' ').filter(Boolean);
      const date = publicationDate(search.value);
      const symbol = normalized.match(/\bavangard (?:usd|eur|byn|rub) \d+\b/)?.[0];
      const state = archiveState();
      localRows.forEach(({ numbers, link, href }) => {
        const matches = numbers.filter(n => terms.includes(n));
        const target = new URL(href);
        if (!date && matches.length === 1) target.searchParams.set('issue', matches[0]);
        for (const key of archiveKeys) {
          if (state[key]) target.searchParams.set('news-' + key, state[key]);
        }
        link.href = target.href;
      });
      const featureOnSide = desktop.matches && !topic && !terms.length;
      const matches = entries.filter(row => {
        if ((featureOnSide && row.el.classList.contains('news-featured')) || (topic && topic !== row.topic)) return false;
        if (date) return row.date === date;
        const words = ' ' + row.text + ' ';
        if (symbol && !words.includes(' ' + symbol + ' ')) return false;
        return terms.every(term => /^\d+$/.test(term) ? words.includes(' ' + term + ' ') : row.text.includes(term));
      });
      const visible = new Set(matches.slice(0, limit));
      entries.forEach(row => { row.el.hidden = !visible.has(row); });
      topics.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.topic === topic)));
      older.hidden = !older.querySelector('li:not([hidden])');
      more.hidden = matches.length <= limit;
      clear.hidden = !search.value;
      status.textContent = !terms.length ? '' : matches.length ?
        'Показано ' + Math.min(limit, matches.length) + ' из ' + matches.length :
        'Ничего не нашли. Проверьте номер выпуска, дату или выберите другую тему.';
      more.textContent = 'Показать ещё ' + Math.min(batch, Math.max(0, matches.length - limit));
      room.classList.toggle('news-filtered', Boolean(topic || terms.length));
      // Two shortcuts lead to the same archive with different topics.
      const investing = topic === 'invest';
      footTopics.forEach(link => {
        if (link.dataset.footNews === (investing ? 'invest' : 'all')) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
      if (leasing && investmentsUrl) {
        if (investing && leasing.isConnected) leasing.replaceWith(income);
        if (!investing && income.isConnected) income.replaceWith(leasing);
      }
    }
    function writeUrl(push) {
      const url = new URL(location.href);
      url.hash = '';
      for (const [key, value] of Object.entries(archiveState())) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      if (url.href !== location.href) {
        try { history[push ? 'pushState' : 'replaceState'](push ? null : history.state, '', url); }
        catch { /* Some file viewers do not support same-file query history. */ }
      }
    }
    function restore() {
      const params = new URLSearchParams(location.search);
      topic = topics.some(b => b.dataset.topic === params.get('topic')) ? params.get('topic') : '';
      search.value = params.get('q') || '';
      limit = Math.max(batch, Math.min(entries.length, Number.parseInt(params.get('shown'), 10) || batch));
      render();
    }
    older.open = true;
    older.querySelector('summary').hidden = true;
    room.querySelectorAll('[data-news-ui]').forEach(el => { el.hidden = false; });
    topics.forEach(button => button.addEventListener('click', () => {
      if (topic === button.dataset.topic) return;
      topic = button.dataset.topic;
      limit = batch;
      writeUrl(true);
      render();
    }));
    search.addEventListener('input', () => { limit = batch; writeUrl(false); render(); });
    more.addEventListener('click', () => {
      const previous = new Set(entries.filter(row => !row.el.hidden));
      limit += batch;
      writeUrl(false);
      render();
      entries.find(row => !row.el.hidden && !previous.has(row))?.el.querySelector('a')?.focus();
    });
    clear.addEventListener('click', () => {
      search.value = '';
      limit = batch;
      writeUrl(false);
      render();
      search.focus();
    });
    window.addEventListener('popstate', restore);
    desktop.addEventListener('change', render);
    restore();
    const selected = document.getElementById(location.hash.slice(1));
    if (selected?.matches('.news-row a') && room.contains(selected) && !selected.closest('[hidden]')) {
      selected.focus({preventScroll: true});
      selected.scrollIntoView({block: 'start', behavior: 'instant'});
    }
  }

  const rail = document.querySelector('.news-rail');
  if (rail) {
    const toc = rail.querySelector('details');
    const wide = matchMedia('(min-width: 960px)');
    const fit = () => { toc.open = wide.matches; };
    fit();
    wide.addEventListener('change', fit);
    const jumps = [...rail.querySelectorAll('a[href^="#"]')];
    const sectionLinks = jumps.map(a => [a,document.getElementById(a.hash.slice(1))]).filter(([,h]) => h);
    let current, pending;
    function track() {
      pending = false;
      const next = sectionLinks.filter(([,h]) => h.getBoundingClientRect().top <= 175).at(-1)?.[0];
      if (current === next) return;
      current?.removeAttribute('aria-current');
      next?.setAttribute('aria-current','location');
      current = next;
    }
    window.addEventListener('scroll', () => {
      if (!pending) { pending = true; requestAnimationFrame(track); }
    }, {passive:true});
    track();
  }

  const archiveLink = document.querySelector('[data-news-back]');
  if (archiveLink) {
    const source = new URL(archiveLink.href);
    const incoming = new URLSearchParams(location.search);
    for (const key of archiveKeys) {
      const value = incoming.get('news-' + key);
      if (value) source.searchParams.set(key, value);
    }
    const origin = incoming.get('news-from');
    const parentLink = document.querySelector('[data-parent-review]');
    const parentId = parentLink?.dataset.parentReview;
    // One level of drill-down from a review. Never accept a URL as a return target.
    for (const link of document.querySelectorAll('[data-report], [data-parent-review]')) {
      const target = new URL(link.href);
      for (const key of archiveKeys) {
        const value = source.searchParams.get(key);
        if (value) target.searchParams.set('news-' + key, value);
      }
      if (link.hasAttribute('data-report')) target.searchParams.set('news-from', archiveLink.dataset.newsBack);
      link.href = target.href;
    }
    if (source.search) {
      const crumbs = archiveLink.closest('.news-detail').querySelectorAll('.v81-crumbs a');
      const archiveCrumb = [...crumbs].find(link => link.href === archiveLink.href);
      const label = source.searchParams.has('q') ? 'К результатам поиска' :
        source.searchParams.has('topic') ? 'К подборке новостей' : 'К списку новостей';
      source.hash = origin && origin === parentId ? parentId : archiveLink.dataset.newsBack;
      archiveLink.href = source.href;
      archiveLink.textContent = label;
      if (archiveCrumb) archiveCrumb.href = source.href;
    }
  }

  // Both layouts use the same choice, including a direct link from an issue card.
  const lookup = document.querySelector('.news-lookup');
  if (lookup) {
    const select = lookup.querySelector('select');
    const ledger = document.getElementById('income-table');
    const missing = lookup.querySelector('.news-lookup-missing');
    const units = [...lookup.querySelectorAll('[data-unit-filter]')];
    const items = [...ledger.querySelectorAll('[data-number]')];
    const rows = items.filter(el => el.matches('tr'));
    const status = ledger.querySelector('[data-count]');
    const note = ledger.querySelector('[data-exception-text]');
    const payoutAction = document.querySelector('[data-payout-navigation]');
    const payoutDocuments = document.querySelector('[data-investment-documents]');
    function setNavigation(link, target, text) {
      if (!link) return;
      link.href = target;
      link.querySelector('span').textContent = text;
    }
    function render(unit, save = true) {
      const number = select.value;
      const chosen = rows.find(row => row.dataset.number === number);
      units.forEach(el => el.setAttribute('aria-pressed', String(!number && el.dataset.unitFilter === unit)));
      items.forEach(row => {
        row.hidden = number ? row.dataset.number !== number : !!unit && row.dataset.unit !== unit;
        if (row.matches('details')) row.open = !!number && !row.hidden;
      });
      status.textContent = number || unit ?
        'Показано ' + rows.filter(row => !row.hidden).length + ' из ' + rows.length :
        'Все выпуски · ' + rows.length;
      note.textContent = chosen?.dataset.exception || '';
      note.hidden = !note.textContent;
      const issueLink = chosen?.querySelector('[data-payout-issue]');
      const issue = issueLink?.href;
      const section = select.selectedOptions[0]?.dataset.documentSection;
      const file = chosen?.querySelector('[data-payout-document]')?.href ||
        (issue && section ? new URL('#' + section, issue).href : '');
      const income = issueLink?.hasAttribute('data-payout-calculator');
      const paid = issueLink?.pathname.replace(/index\.html$/, '').endsWith('/issue48/');
      setNavigation(payoutAction, income ? new URL('#income-calculator', issue).href :
        paid ? new URL('#issue48-terms', issue).href : issue || '#payout-by-issue',
        income ? 'Доход' : paid ? 'Погашение' : issue ? 'Выпуск' : lookup.dataset.baseLabel || 'Выплаты');
      setNavigation(payoutDocuments, file || '#income-table', file ? 'Документы' : 'Таблица');
      if (!save) return;
      missing.hidden = true;
      const url = new URL(location.href);
      for (const [name, value] of [['issue', number], ['currency', unit]]) {
        if (value) url.searchParams.set(name, value);
        else url.searchParams.delete(name);
      }
      try { history.replaceState(history.state, '', url); } catch { /* Offline viewer */ }
    }
    function restore() {
      const params = new URLSearchParams(location.search);
      const number = params.get('issue');
      select.value = number || '';
      missing.hidden = !number || Boolean(select.value);
      if (select.selectedIndex < 0) select.value = '';
      const currency = units.find(el => el.dataset.unitFilter === params.get('currency'));
      render(number ? '' : currency?.dataset.unitFilter || '', false);
    }
    select.addEventListener('change', () => render(''));
    units.forEach(el => el.addEventListener('click', () => {
      select.value = '';
      render(el.dataset.unitFilter);
    }));
    window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
    window.addEventListener('popstate', restore);
    lookup.hidden = false;
    restore();
  }
})();
