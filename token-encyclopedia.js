(() => {
  const controls = document.querySelector('[data-term-search]');
  const article = controls.closest('article');
  const input = controls.querySelector('input');
  const status = controls.querySelector('[role="status"]');
  const clear = controls.querySelector('[data-clear-term-search]');
  const navigation = article.querySelector('nav');
  const questions = article.querySelector('.enc81-questions');
  const normalize = text => text.normalize('NFKC').toLowerCase().replaceAll('ё', 'е').trim();
  const topics = Array.from(article.querySelectorAll('.inv81-terms section'), section => ({
    section,
    rows: Array.from(section.querySelectorAll('dl > div'), row => ({
      row,
      text: normalize(row.querySelector('dfn').textContent + ' ' + row.querySelector('dd').firstChild.textContent)
    }))
  }));

  function filterTerms() {
    const query = normalize(input.value);
    const words = query.split(/\s+/);
    let count = 0;
    for (const { section, rows } of topics) {
      let matches = 0;
      for (const { row, text } of rows) {
        const visible = words.every(word => text.includes(word));
        row.hidden = !visible;
        if (visible) matches++;
      }
      section.hidden = matches === 0;
      count += matches;
    }
    navigation.hidden = questions.hidden = Boolean(query);
    clear.hidden = !query || Boolean(count);
    status.textContent = !query ? '' : count ? 'Найдено определений: ' + count : 'Совпадений нет. Попробуйте сокращение или часть названия.';
  }

  controls.hidden = false;
  input.addEventListener('input', filterTerms);
  clear.addEventListener('click', () => {
    input.value = '';
    filterTerms();
    input.focus();
  });
  article.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || link.getAttribute('href').startsWith('#') || event.button !== 0
        || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    try {
      history.replaceState({...history.state, termSearch: {query: input.value, href: link.href}}, '');
    } catch {
      // A read-only history entry can still navigate to the definition's link.
    }
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
    const saved = history.state?.termSearch;
    if (!saved) return;
    input.value = saved.query;
    filterTerms();
    const link = Array.from(article.querySelectorAll('a[href]')).find(a => a.href === saved.href && a.getClientRects().length);
    (link || input).focus({preventScroll: true});
  });
  window.addEventListener('hashchange', () => {
    if (!input.value || !location.hash) return;
    input.value = '';
    filterTerms();
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  });
})();
