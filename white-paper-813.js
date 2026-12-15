(() => {
  const controls = document.querySelector('[data-term-search]');
  const article = controls.closest('article');
  const input = controls.querySelector('input');
  const status = controls.querySelector('[role="status"]');
  const navigation = article.querySelector('nav');
  const questions = article.querySelector('.enc81-questions');
  const normalize = text => text.normalize('NFKC').toLowerCase().replaceAll('ё', 'е').trim();
  const topics = Array.from(article.querySelectorAll('.inv81-terms section'), section => ({
    section,
    rows: Array.from(section.querySelectorAll('dl > div'), row => ({
      row,
      text: normalize(row.querySelector('dfn').textContent + ' ' + row.querySelector('dd').textContent)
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
    status.textContent = !query ? '' : count ? 'Найдено определений: ' + count : 'Совпадений нет. Попробуйте сокращение или часть названия.';
  }

  controls.hidden = false;
  input.addEventListener('input', filterTerms);
  window.addEventListener('hashchange', () => {
    if (!input.value || !location.hash) return;
    input.value = '';
    filterTerms();
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  });
})();
