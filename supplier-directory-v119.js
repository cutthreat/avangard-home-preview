(() => {
  const field = document.querySelector('.sd81-filter input[type="search"]');
  if (!field) return;
  const controls = field.closest('.sd81-filter');
  const status = controls.querySelector('[role="status"]');
  const topics = Array.from(controls.querySelectorAll('[data-topic]'));
  const reset = controls.querySelector('.sd81-reset');
  const emptyMessage = topics.length
    ? 'Продавец не найден.'
    : 'Совпадений нет. Измените запрос или передайте своё КП.';
  let topic = '';
  const normalize = text => text.toLocaleLowerCase('ru').replaceAll('ё', 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const list = document.getElementById(field.getAttribute('aria-controls'));
  const rows = Array.from(list.children,
    element => ({element, name: normalize(element.dataset.dealer || element.dataset.supplier)}));
  const directoryTools = controls.parentElement;
  const ownOffer = directoryTools.querySelector('.sd81-own-offer');
  if (ownOffer && new URLSearchParams(location.search).get('equipment') === 'industrial') {
    ownOffer.querySelector('[data-equipment-offer]').hidden = true;
    ownOffer.querySelector('[data-industrial-offer]').hidden = false;
  }
  const dealerOffer = directoryTools.querySelector('.sd81-dealer-offer');
  const topicPicker = controls.querySelector('.sd81-topic-picker');
  const narrowScreen = window.matchMedia('(max-width: 680px)');
  let previousOfferState;
  function filter() {
    const words = normalize(field.value).split(' ').filter(Boolean);
    let count = 0;
    for (const row of rows) {
      const inTopic = !topic || row.element.dataset.topics.split(' ').includes(topic);
      row.element.hidden = !inTopic || !words.every(word => row.name.includes(word));
      if (!row.element.hidden) count++;
    }
    reset.hidden = !field.value && !topic;
    status.textContent = count ? (words.length || topic ? 'Найдено: ' : 'Всего: ') + count : emptyMessage;
    if (dealerOffer) {
      // Open the alternative when no seller matches. Keep the reader's choice
      // as long as the result and viewport stay in the same state.
      const offerState = !narrowScreen.matches || !count;
      if (offerState !== previousOfferState) dealerOffer.open = offerState;
      previousOfferState = offerState;
    }
    if (ownOffer) {
      const showMatchesFirst = narrowScreen.matches && words.length > 0 && count > 0;
      if (showMatchesFirst && list.nextElementSibling !== ownOffer) list.after(ownOffer);
      if (!showMatchesFirst && ownOffer.parentElement !== directoryTools) directoryTools.append(ownOffer);
    }
  }
  function chooseTopic(value) {
    topic = value;
    if (dealerOffer) {
      const commercial = dealerOffer.querySelector('[data-dealer-commercial]');
      const auto = dealerOffer.querySelector('[data-dealer-auto]');
      if (commercial && auto) {
        auto.hidden = topic === 'commercial';
        commercial.hidden = !auto.hidden;
      }
    }
    for (const button of topics) button.setAttribute('aria-pressed', String(button.dataset.topic === topic));
    if (topicPicker) topicPicker.querySelector('summary').textContent =
      (topic && topics.find(button => button.dataset.topic === topic)?.textContent) || 'Вид транспорта';
    filter();
  }
  function rememberTopic() {
    if (!dealerOffer) return;
    const address = new URL(location.href);
    if (topic) address.searchParams.set('vehicle', topic);
    else address.searchParams.delete('vehicle');
    history.replaceState({...history.state, supplierFilter:{query:field.value, topic}}, '', address);
  }
  for (const button of topics) button.addEventListener('click', () => {
    chooseTopic(button.dataset.topic);
    rememberTopic();
    const summary = topicPicker?.querySelector('summary');
    if (summary?.getClientRects().length) {
      topicPicker.open = false;
      summary.focus();
    }
  });
  reset.addEventListener('click', () => {
    field.value = '';
    chooseTopic('');
    rememberTopic();
    field.focus();
  });
  // Save the filter in this history entry when following a link. A return
  // from either the supplier or the offer form restores the same shortlist.
  const main = field.closest('main');
  main.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const returnTo = link.getAttribute('href');
    history.replaceState({...history.state, supplierFilter: {query: field.value, topic, returnTo}}, '');
  });
  const saved = history.state?.supplierFilter;
  if (saved) {
    field.value = saved.query;
    chooseTopic(saved.topic);
  } else if (dealerOffer) {
    const initial = new URLSearchParams(location.search).get('vehicle');
    if (initial && topics.some(button => button.dataset.topic === initial)) chooseTopic(initial);
  }
  controls.hidden = false;
  field.addEventListener('input', filter);
  field.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing || !field.value.trim()) return;
    const destination = list.querySelector('li:not([hidden]) a[href]') || reset;
    event.preventDefault();
    destination.focus();
    destination.scrollIntoView({block: 'nearest'});
  });
  window.addEventListener('pageshow', event => {
    filter();
    const target = history.state?.supplierFilter?.returnTo;
    if (!target || !(event.persisted || performance.getEntriesByType('navigation')[0]?.type === 'back_forward')) return;
    const link = Array.from(main.querySelectorAll('a[href]'))
      .find(anchor => anchor.getAttribute('href') === target && anchor.getClientRects().length);
    if (link) requestAnimationFrame(() => link.focus({preventScroll: true}));
  });
  if (ownOffer) narrowScreen.addEventListener('change', filter);
  filter();
})();
