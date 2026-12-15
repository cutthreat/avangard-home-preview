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
      el, topic: el.dataset.newsTopic, date: el.dataset.newsDate, text: normalize(el.textContent + ' ' + (el.dataset.keywords || '')),
    }));
    const localRows = entries.filter(row => !row.el.classList.contains('news-row-old')).map(row => {
      const numbers = (row.el.dataset.newsIssues || '').split(' ').filter(Boolean);
      const link = row.el.querySelector('h2 a');
      if (numbers.length) row.text += ' ' + numbers.join(' ');
      return { numbers, link, href: link.href };
    });
    const older = room.querySelector('.news-archive');
    const more = room.querySelector('.news-more');
    const reset = room.querySelector('.news-reset');
    const status = room.querySelector('.news-status');
    const batch = 10;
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
      reset.hidden = !topic && !terms.length;
      status.textContent = reset.hidden ? '' : matches.length ? 'Найдено публикаций: ' + matches.length : 'По этому запросу публикаций нет.';
      room.classList.toggle('news-filtered', !reset.hidden);
    }
    function writeUrl(push) {
      const url = new URL(location.href);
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
    reset.addEventListener('click', () => {
      search.value = '';
      topic = '';
      limit = batch;
      writeUrl(true);
      render();
      search.focus();
    });
    window.addEventListener('popstate', restore);
    desktop.addEventListener('change', render);
    restore();
    const selected = document.getElementById(location.hash.slice(1));
    if (selected?.matches('.news-row h2 a') && room.contains(selected) && !selected.closest('[hidden]')) {
      selected.focus({preventScroll: true});
      selected.scrollIntoView({block: 'start', behavior: 'instant'});
    }
  }

  const archiveLink = document.querySelector('[data-news-back]');
  if (archiveLink) {
    const source = new URL(archiveLink.href);
    const incoming = new URLSearchParams(location.search);
    for (const key of archiveKeys) {
      const value = incoming.get('news-' + key);
      if (value) source.searchParams.set(key, value);
    }
    if (source.search) {
      const crumbs = archiveLink.closest('.news-detail').querySelectorAll('.v81-crumbs a');
      const archiveCrumb = [...crumbs].find(link => link.href === archiveLink.href);
      const label = source.searchParams.has('q') ? 'К результатам поиска' :
        source.searchParams.has('topic') ? 'К подборке новостей' : 'К списку новостей';
      source.hash = archiveLink.dataset.newsBack;
      archiveLink.href = source.href;
      archiveLink.textContent = label;
      if (archiveCrumb) {
        archiveCrumb.href = source.href;
        archiveCrumb.textContent = label;
      }
    }
  }

  const lookup = document.querySelector('.news-lookup');
  if (lookup) {
    const select = lookup.querySelector('select');
    const result = lookup.querySelector('.news-lookup-result');
    const missing = lookup.querySelector('.news-lookup-missing');
    const links = lookup.parentElement.querySelector('.news-selection-links');
    const table = document.getElementById('income-table');
    function showLink(destination, href, label, pdf = false) {
      destination.hidden = !href;
      destination.classList.toggle('av-file-link', pdf);
      if (href) {
        destination.href = href;
        destination.textContent = label;
        if (pdf) {
          const format = document.createElement('span');
          format.className = 'av-file-format';
          format.textContent = 'PDF';
          destination.append(' ', format);
        }
      } else {
        destination.removeAttribute('href');
        destination.textContent = '';
      }
    }
    const payoutAction = document.querySelector('[data-payout-navigation]');
    const payoutDocuments = document.querySelector('[data-investment-documents]');
    const documentFallback = '#income-table';
    function setNavigation(link, target, text) {
      if (!link) return;
      link.href = target;
      link.querySelector('span').textContent = text;
    }
    function update() {
      const option = select.selectedOptions[0];
      const amount = (option?.dataset.amount || '').replace(/(\d)\.(?=\d)/g, '$1,');
      const parts = amount.match(/^(.+?)\s+\((.+)\)$/u);
      result.querySelector('strong').textContent = parts ? parts[1] : amount;
      const equivalent = option?.dataset.equivalent;
      result.querySelector('[data-equivalent]').textContent = equivalent
        ? 'Эквивалент в валюте индексации — ' + equivalent
        : parts?.[2] || '';
      result.querySelector('[data-timing]').textContent = option?.dataset.timing || '';
      result.hidden = !amount;
      const number = select.value;
      const issueLink = number ? table.querySelector('[data-payout-issue="' + number + '"]') : null;
      const issue = issueLink?.href;
      const pdf = number && table.querySelector('[data-payout-document="' + number + '"]')?.href;
      const documentSection = option?.dataset.documentSection;
      const documentHref = pdf || (issue && documentSection ? new URL('#' + documentSection, issue).href : '');
      const name = lookup.dataset.instrument === 'tokens' ? 'ICO ' + number : 'выпуска № ' + number;
      showLink(links.querySelector('[data-selected-issue]'), issue, 'Условия ' + name);
      showLink(links.querySelector('[data-issue-doc]'), documentHref, (pdf ? 'Декларация ' : 'Документы ') + name, Boolean(pdf));
      const income = issueLink?.hasAttribute('data-payout-calculator') && issue;
      const paid = issueLink?.pathname.replace(/index\.html$/, '').endsWith('/issue48/');
      const target = income ? new URL('#income-calculator', issue).href
        : paid ? new URL('#issue48-terms', issue).href : issue || '#payout-by-issue';
      setNavigation(payoutAction, target, income ? 'Доход' : paid ? 'Погашение' : issue ? 'Выпуск' : 'Выплаты');
      setNavigation(payoutDocuments, documentHref || documentFallback, documentHref ? 'Документы' : 'Таблица');
      links.hidden = !issue && !documentHref;
    }
    function restoreIssue() {
      const number = new URLSearchParams(location.search).get('issue');
      select.value = number || '';
      missing.hidden = !number || Boolean(select.value);
      if (select.selectedIndex < 0) select.value = '';
      update();
    }
    select.addEventListener('change', () => {
      missing.hidden = true;
      update();
      const url = new URL(location.href);
      if (select.value) url.searchParams.set('issue', select.value);
      else url.searchParams.delete('issue');
      try { history.replaceState(history.state, '', url); }
      catch { /* The selection also works in local file viewers. */ }
    });
    window.addEventListener('pageshow', restoreIssue);
    lookup.hidden = false;
    restoreIssue();
  }
})();
