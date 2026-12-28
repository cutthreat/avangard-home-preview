(() => {
  const bondTrade = document.querySelector('[data-trade-bonds]');
  if (bondTrade) {
    const numbers = new URLSearchParams(location.search).getAll('issue');
    const currencies = JSON.parse(bondTrade.dataset.tradeBonds);
    const number = numbers[0];
    if (numbers.length === 1 && /^[1-9]\d*$/.test(number) && Object.hasOwn(currencies,number)) {
      const subject = 'Облигации № ' + number + ' · ' + currencies[number];
      const label = document.createElement('p');
      label.textContent = subject;
      bondTrade.append(label);
      // Carry only the validated issue to our guide, its breadcrumb and the register.
      const guide = document.querySelector('[data-bond-route="guide"]')?.href;
      for (const link of document.querySelectorAll('main a[data-bond-route], main .v81-crumbs a[href]')) {
        if (!link.dataset.bondRoute && link.href !== guide) continue;
        const url = new URL(link.href);
        if (url.protocol !== location.protocol || url.origin !== location.origin) continue;
        url.searchParams.set('issue', number);
        link.href = url.href;
        if (link.dataset.bondRoute === 'list') link.textContent = 'Выпуск № ' + number + ' в реестре';
      }
      if (document.querySelector('[data-bond-route="broker"]')) {
        const prep = document.querySelector('.sv81-trade-prep');
        prep.querySelector('h2').textContent = 'Перед сделкой';
        prep.querySelector('p').textContent = 'Сверьте срок погашения, валюту и порядок выплат в документах выпуска. Уточните текущую цену и доступное количество облигаций.';
      }
      for (const action of document.querySelectorAll('[data-ask-topic="bondtrade"]')) {
        action.dataset.askSubject = subject + ' · Наличие и цена';
        action.dataset.askHint = 'Укажите количество бумаг и что вас интересует — покупка или продажа.';
        action.textContent = 'Спросить о выпуске № ' + number;
      }
    }
  }
  const questions = document.querySelector('.sv81-investor-questions');
  if (questions) {
    const groups = Array.from(questions.querySelectorAll('details'));
    const wide = window.matchMedia('(min-width: 48rem)');
    const arrangeQuestions = (saved) => {
      groups.forEach((group, i) => {
        group.open = saved?.wide === wide.matches ? saved.open[i] : wide.matches || group.hasAttribute('data-first-answer') || group.matches(':focus-within');
      });
    };
    arrangeQuestions(history.state?.bondQuestions);
    wide.addEventListener('change', () => arrangeQuestions());
    questions.addEventListener('click', event => {
      const anchor = event.target.closest('a[href]');
      if (anchor) {
        const selection = {wide: wide.matches, open: groups.map(group => group.open), href: anchor.href};
        history.replaceState({...history.state, bondQuestions: selection}, '');
      }
    });
    window.addEventListener('pageshow', event => {
      const saved = history.state?.bondQuestions;
      if (!saved || !(event.persisted || performance.getEntriesByType('navigation')[0]?.type === 'back_forward')) return;
      const selected = Array.from(questions.querySelectorAll('a')).find(anchor => anchor.href === saved.href);
      if (selected) {
        const group = selected.closest('details');
        if (group) group.open = true;
        selected.focus({preventScroll: true});
      }
    });
  }
  const tradeGuide = document.querySelector('.sv81-bond-guide');
  const tokenTrade = document.querySelector('.sv81-token-trade');
  if (tokenTrade) {
    const picker = tokenTrade.querySelector('select');
    const choices = [...tokenTrade.querySelectorAll('[data-token-issue]')];
    const routes = [...tokenTrade.querySelectorAll('[data-flow]')];
    const panels = [...tokenTrade.querySelectorAll('.tk81-flow')];
    const holder = tokenTrade.querySelector('[data-token-picker]');
    const open = holder.querySelector('.ico-open');
    const dialog = holder.querySelector('dialog');
    const search = dialog.querySelector('input');
    const currencies = dialog.querySelector('.ico-currencies');
    const list = dialog.querySelector('.ico-list');
    const clear = dialog.querySelector('[data-clear]');
    const issues = choices.map(el => ({
      number: el.dataset.tokenIssue,
      currency: el.dataset.currency,
      state: {closed:'Погашен', open:'В обращении', check:'Уточнить статус'}[el.dataset.state]
    }));
    holder.hidden = false;
    if (typeof dialog.showModal === 'function') {
      picker.hidden = true;
      open.hidden = false;
      open.id = 'ico-trigger';
      holder.querySelector('label').htmlFor = open.id;
      let currency = '';
      function selectIssue(number) {
        picker.value = number;
        picker.dispatchEvent(new Event('change', {bubbles:true}));
        dialog.close();
      }
      function filterIssues() {
        const query = search.value.trim().replace(/^(?:ICO)?\s*№?\s*/i,'');
        const visible = issues.filter(x => (!currency || x.currency === currency) && x.number.includes(query));
        currencies.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b.value===currency)));
        list.replaceChildren();
        dialog.querySelector('[role="status"]').textContent = visible.length ?
          'Найдено выпусков: ' + visible.length : 'Нет совпадений. Проверьте номер или выберите другую валюту.';
        for (const x of visible) {
          const row = document.createElement('button');
          row.type = 'button';
          const name = document.createElement('strong');
          const state = document.createElement('span');
          name.textContent = 'ICO № ' + x.number + ' · ' + x.currency;
          state.textContent = x.state;
          row.append(name,state);
          if (picker.value === x.number) row.setAttribute('aria-current','true');
          row.onclick = () => selectIssue(x.number);
          list.append(row);
        }
        list.scrollTop = 0;
      }
      for (const code of ['', ...new Set(issues.map(x => x.currency))]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.value = code;
        button.textContent = code || 'Все';
        button.onclick = () => { currency = code; filterIssues(); };
        currencies.append(button);
      }
      search.addEventListener('input',filterIssues);
      search.addEventListener('keydown',e => {
        if (e.key === 'Enter' && !e.isComposing && list.children.length === 1) {
          e.preventDefault();
          list.firstChild.click();
        }
        if (e.key === 'ArrowDown' && list.firstChild) {e.preventDefault();list.firstChild.focus();}
      });
      open.onclick = () => {
        currency = '';
        search.value = '';
        clear.hidden = !picker.value;
        filterIssues();
        dialog.showModal();
        search.focus();
      };
      clear.onclick = () => selectIssue('');
      dialog.querySelector('[data-dismiss]').onclick = () => dialog.close();
      dialog.addEventListener('click',e => {
        const r = dialog.getBoundingClientRect();
        if (e.target === dialog && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) dialog.close();
      });
    }
    function renderTrade() {
      const numbers = new URLSearchParams(location.search).getAll('issue');
      const selected = numbers.length === 1 && choices.find(el => el.dataset.tokenIssue === numbers[0]);
      picker.value = selected ? numbers[0] : '';
      open.textContent = selected ? picker.selectedOptions[0].textContent : 'Выбрать выпуск ICO';
      open.setAttribute('aria-label',selected ? 'Изменить выпуск ' + open.textContent : open.textContent);
      tokenTrade.querySelector('[data-token-invalid]').hidden = !numbers.length || !!selected;
      tokenTrade.querySelector('[data-token-general]').hidden = !!selected;
      choices.forEach(el => el.hidden = el !== selected);
      const route = routes.find(el => el.hash === location.hash) || routes[0];
      routes.forEach(el => {
        if (el === route) el.setAttribute('aria-current','true');
        else el.removeAttribute('aria-current');
      });
      const closed = selected && selected.dataset.state === 'closed';
      const pending = selected && selected.dataset.state === 'check';
      tokenTrade.querySelector('.tk81-nav').hidden = !!(closed || pending);
      tokenTrade.querySelector('.tk81-check').hidden = !pending;
      const current = tokenTrade.querySelector('.tk81-current');
      current.hidden = !selected;
      current.textContent = selected ? picker.selectedOptions[0].textContent + ' · Изменить' : '';
      tokenTrade.querySelector('.tk81-closed').hidden = !closed;
      panels.forEach(el => el.hidden = !!(closed || pending) || el.id !== route.dataset.flow);
      const topic = selected ? picker.selectedOptions[0].textContent : 'Токены';
      const action = pending ? 'Уточнить статус выпуска' : closed ? 'Вопрос о выплатах' : panels.find(el => !el.hidden).querySelector('h2').textContent;
      tokenTrade.querySelectorAll('[data-invest-ask]').forEach(el => {
        el.dataset.investAsk = topic + ' · ' + action;
        el.setAttribute('aria-label',el.textContent+' · '+el.dataset.investAsk);
      });
    }
    picker.addEventListener('change', () => {
      const url = new URL(location.href);
      if (picker.value) url.searchParams.set('issue',picker.value);
      else url.searchParams.delete('issue');
      try { history.replaceState(history.state,'',url); }
      catch { location.assign(url); return; }
      renderTrade();
    });
    routes.forEach(el => el.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      event.stopPropagation();
      if (location.hash !== el.hash) history.pushState({...history.state,tradeReturnTo:null},'',el.hash);
      renderTrade();
    }));
    window.addEventListener('popstate',renderTrade);
    window.addEventListener('hashchange',renderTrade);
    window.addEventListener('pageshow',renderTrade);
    renderTrade();
  }
  const issueOperations = document.querySelector('a[data-token-operations]');
  const issueEvidence = document.querySelector('a[data-issue-evidence]');
  const security = document.querySelector('.sv81-security');
  const deal = document.querySelector('.sv81-deal-directory, .sv81-deal');
  const reports = document.querySelector('.fr81');
  const companyVisit = document.querySelector('main a[data-company-visit-link]');
  const disclosurePage = document.querySelector('[data-disclosure-navigation]');
  const corporatePage = document.querySelector('[data-corporate-navigation]');
  const tireCalculator = document.querySelector('[data-tires-calculator]');
  const tireRequest = document.querySelector('[data-tires-request]');
  const tirePage = (tireCalculator || tireRequest)?.closest('main');
  const posPage = document.querySelector('.sv81-pos');
  const feePage = document.querySelector('.sv81-fee-page');
  const register = disclosurePage?.querySelector('[data-disclosure-register]');
  if (register) {
    const filters = register.querySelector('form');
    const protocol = filters.elements.protocol;
    const year = filters.elements.year;
    const status = filters.querySelector('[role="status"]');
    const reset = filters.querySelector('button[type="reset"]');
    const empty = register.querySelector('.rd81-empty');
    const groups = Array.from(register.querySelectorAll('[data-disclosure-year]'), section => ({
      section,
      rows: Array.from(section.querySelectorAll('[data-disclosure-number]')),
    }));
    const normalizeNumber = value => value.trim().replace(/^протокол(?:а)?\s*/iu, '')
      .replace(/[№\s]/g, '').replace(/[–—−]/g, '-');
    const plural = new Intl.PluralRules('ru');
    const nouns = {one: 'документ', few: 'документа', many: 'документов', other: 'документа'};

    function showRegister() {
      const number = normalizeNumber(protocol.value);
      const selectedYear = year.value;
      let total = 0;
      for (const {section, rows} of groups) {
        const inYear = !selectedYear || section.dataset.disclosureYear === selectedYear;
        let visible = 0;
        for (const row of rows) {
          row.hidden = !inYear || !row.dataset.disclosureNumber.startsWith(number);
          if (!row.hidden) visible += 1;
        }
        section.hidden = !visible;
        total += visible;
      }
      const form = plural.select(total);
      const found = form === 'one' ? 'Найден' : 'Найдено';
      status.textContent = total ? `${found} ${total} ${nouns[form]}` : 'Документы не найдены';
      reset.hidden = !number && !selectedYear;
      empty.hidden = total > 0;
    }

    function restoreRegister() {
      const requested = new URLSearchParams(location.search);
      protocol.value = (requested.get('protocol') || '').slice(0, protocol.maxLength);
      year.value = requested.get('year') || '';
      if (year.selectedIndex < 0) year.value = '';
      showRegister();
    }

    function saveRegister() {
      const url = new URL(location.href);
      for (const [name, value] of [['protocol', normalizeNumber(protocol.value)], ['year', year.value]]) {
        if (value) url.searchParams.set(name, value);
        else url.searchParams.delete(name);
      }
      if (url.href !== location.href) history.replaceState(history.state, '', url);
      showRegister();
    }

    protocol.addEventListener('input', saveRegister);
    year.addEventListener('change', saveRegister);
    filters.addEventListener('submit', event => {
      event.preventDefault();
      saveRegister();
    });
    filters.addEventListener('reset', event => {
      event.preventDefault();
      protocol.value = '';
      year.value = '';
      saveRegister();
      protocol.focus();
    });
    window.addEventListener('popstate', restoreRegister);
    restoreRegister();
    filters.hidden = false;
  }
  const archiveSearch = corporatePage?.querySelector('[data-archive-search]');
  if (archiveSearch) {
    const field = archiveSearch.elements.filter;
    const status = archiveSearch.querySelector('[role="status"]');
    const empty = archiveSearch.querySelector('[data-archive-empty]');
    const reset = archiveSearch.querySelector('button[type="reset"]');
    const normalize = text => (text.toLocaleLowerCase('ru').normalize('NFD').replace(/\p{M}/gu, '')
      .match(/[\p{L}\p{N}]+/gu) || []);
    const onlinerAliases = normalize('онлинер онлайнер').join(' ');
    const plural = new Intl.PluralRules('ru');
    const nouns = {one: 'результат', few: 'результата', many: 'результатов', other: 'результата'};
    const rows = Array.from(corporatePage.querySelectorAll('[data-archive-item]'), row => {
      const label = normalize(row.textContent).join(' ');
      return {row, label: label.includes('onliner') ? `${label} ${onlinerAliases}` : label};
    });
    const groups = Array.from(corporatePage.querySelectorAll('[data-archive-group]'));

    function updateArchive() {
      const terms = normalize(field.value);
      let count = 0;
      for (const {row, label} of rows) {
        row.hidden = !terms.every(term => label.includes(term));
        if (!row.hidden) count += 1;
      }
      for (const group of groups) group.hidden = !group.querySelector('[data-archive-item]:not([hidden])');
      status.textContent = count ? `${count} ${nouns[plural.select(count)]}` : 'Совпадений нет';
      reset.hidden = !field.value;
      empty.hidden = count > 0;
    }

    function readArchiveFilter() {
      field.value = (new URLSearchParams(location.search).get('filter') || '').slice(0, field.maxLength);
      updateArchive();
    }

    function saveArchiveFilter() {
      const url = new URL(location.href);
      const value = field.value.trim().slice(0, field.maxLength);
      if (value) url.searchParams.set('filter', value);
      else url.searchParams.delete('filter');
      if (url.href !== location.href) history.replaceState(history.state, '', url);
      updateArchive();
    }

    field.addEventListener('input', saveArchiveFilter);
    archiveSearch.addEventListener('submit', event => {
      event.preventDefault();
      saveArchiveFilter();
    });
    archiveSearch.addEventListener('reset', event => {
      event.preventDefault();
      field.value = '';
      saveArchiveFilter();
      field.focus();
    });
    window.addEventListener('popstate', readArchiveFilter);
    readArchiveFilter();
    archiveSearch.hidden = false;
  }
  const archive = reports?.querySelector('.fr81-archive');
  if (archive && location.hash === '#v81-section-pages') archive.open = true;
  const returnScope = tradeGuide || deal || reports || security || issueOperations?.parentElement
    || issueEvidence?.closest('main') || companyVisit?.closest('main') || disclosurePage || corporatePage || tirePage || posPage || feePage;
  if (returnScope) {
    const key = tradeGuide ? 'tradeReturnTo' : deal ? 'dealReturnTo' : reports ? 'reportReturnTo'
      : issueOperations ? 'issueTradeReturnTo' : companyVisit ? 'companyVisitReturnTo'
      : disclosurePage ? 'disclosureReturnTo' : corporatePage ? 'corporateReturnTo'
      : tirePage ? 'tiresReturnTo' : posPage ? 'posReturnTo' : feePage ? 'feeReturnTo' : 'issueEvidenceReturnTo';
    const selector = tradeGuide || security ? 'a[href]'
      : issueOperations ? 'a[data-token-operations]'
      : issueEvidence ? 'a[data-issue-evidence], .issue81-current-security a[href]'
      : companyVisit ? 'a[data-company-visit-link]'
      : disclosurePage ? 'a[data-disclosure-link]'
      : corporatePage ? 'a[data-corporate-link]'
      : tirePage ? 'a[data-tires-link]'
      : posPage ? 'a[data-pos-link]'
      : feePage ? 'a[data-fee-route]'
      : '.sv81-deal-feature a, .sv81-deal-list a, .sv81-deal-copy .text-link, .sv81-deal-all a, a[data-report-route]';
    returnScope.addEventListener('click', event => {
      const link = event.target.closest(selector);
      if (link && !link.hasAttribute('data-ask-topic') && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        const href = link.getAttribute('href');
        const target = corporatePage
          ? {href, index: Array.from(returnScope.querySelectorAll(selector)).indexOf(link)}
          : href;
        history.replaceState({...history.state, [key]: target}, '');
      }
    });
    const restoreServiceFocus = () => {
      const saved = history.state?.[key];
      if (!saved) return;
      const candidates = Array.from(returnScope.querySelectorAll(selector));
      const href = typeof saved === 'string' ? saved : saved.href;
      const preferred = candidates[saved.index];
      const link = preferred?.getAttribute('href') === href
        ? preferred : candidates.find(item => item.getAttribute('href') === href);
      if (!link) return;
      const disclosure = link.closest('details');
      if (disclosure) disclosure.open = true;
      requestAnimationFrame(() => link.focus({preventScroll: true}));
    };
    if (tradeGuide) window.addEventListener('popstate', restoreServiceFocus);
    window.addEventListener('pageshow', event => {
      if (event.persisted || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') restoreServiceFocus();
    });
  }
  const sectionActions = document.querySelectorAll(
    '.sv81-region-list a[data-region], :is(.sv81-region-intro, .sv81-deal-hero) .v81-actions a[href^="#"], .fr81-fragments a[href^="#"], :is(a[data-issue-evidence], a[data-company-visit-link], a[data-disclosure-link], a[data-corporate-link], a[data-pos-jump], a[data-fee-jump], a[data-consent-jump])[href^="#"]',
  );
  if (sectionActions.length) {
    const origins = new Map();
    for (const link of sectionActions) {
      link.addEventListener('click', event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (link.hash !== location.hash) origins.set(link.hash, {hash: location.hash, link});
      });
    }
    window.addEventListener('hashchange', event => {
      const previousHash = new URL(event.oldURL).hash;
      const origin = origins.get(previousHash);
      if (origin?.hash === location.hash) {
        origin.link.focus({preventScroll: true});
        return;
      }
      if (corporatePage && previousHash && history.state?.corporateReturnTo?.href === previousHash) {
        Array.from(sectionActions).find(link => link.hash === previousHash)?.focus({preventScroll: true});
        return;
      }
      const destination = origins.get(location.hash);
      if (destination?.hash === previousHash && document.activeElement === destination.link) {
        document.getElementById(location.hash.slice(1))?.focus({preventScroll: true});
      }
    });
  }
  if (feePage) {
    const openFeeFromHash = (moveFocus = false) => {
      const row = document.getElementById(location.hash.slice(1));
      if (!row?.matches('.sv81-fee-list details')) return;
      row.open = true;
      if (moveFocus) row.querySelector('summary').focus({preventScroll: true});
    };
    openFeeFromHash();
    window.addEventListener('hashchange', () => openFeeFromHash(true));
    window.addEventListener('pageshow', event => {
      if (!event.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
        requestAnimationFrame(() => openFeeFromHash(true));
      }
    });
  }
  const printDocument = document.querySelector('[data-print-document]');
  if (printDocument && typeof window.print === 'function') {
    const heading = printDocument.parentElement;
    const actions = document.querySelector('.sv81-screen-action');
    if (actions) {
      const phone = window.matchMedia('(max-width: 760px)');
      const positionPrint = () => (phone.matches ? actions : heading).append(printDocument);
      positionPrint();
      phone.addEventListener('change', positionPrint);
    }
    printDocument.hidden = false;
    printDocument.addEventListener('click', () => window.print());
  }
  if (tirePage) {
    const config = JSON.parse((tireCalculator || tireRequest).dataset.tiresConfig);
    const amounts = new Intl.NumberFormat('ru-BY', {minimumFractionDigits: 2, maximumFractionDigits: 2});
    const keys = ['price', 'term', 'advance', 'months'];
    let unavailableAdvance = '';
    const priceValue = value => {
      const amount = (value || '').replace(/\s/g, '').replace(',', '.');
      const cents = Math.round(Number(amount) * 100);
      return /^\d+(?:\.\d{1,2})?$/.test(amount) && cents > 0 && Number.isSafeInteger(cents) ? cents : 0;
    };
    const monthValue = value => {
      const text = (value || '').trim();
      return /^\d+$/.test(text) && Number(text) > 0 && Number.isSafeInteger(Number(text)) ? String(Number(text)) : '';
    };

    function draft(values) {
      const price = priceValue(values.price);
      const months = monthValue(values.term);
      const individual = values.term === 'other' || (months && !config.months.includes(Number(months)));
      return {
        price: price ? String(price / 100) : '',
        term: individual ? 'other' : months,
        advance: config.advances.map(String).includes(values.advance) ? values.advance : '',
        months: individual ? monthValue(values.months) || months : '',
      };
    }

    function estimate(params) {
      const cents = priceValue(params.price);
      const term = Number(params.term);
      if (!cents || !config.months.includes(term) || params.advance === '') return null;
      const down = Math.round(cents * (Number(params.advance) / 100));
      const buyout = Math.round(cents * (config.buyout / 100));
      const monthly = Math.round((cents - down - buyout) / term + cents * (config.monthlyCharge / 100));
      const totalCents = monthly * term + down + buyout;
      return Number.isSafeInteger(totalCents)
        ? {monthly: monthly / 100, down: down / 100, buyout: buyout / 100, total: totalCents / 100}
        : null;
    }

    function setParameters(url, params) {
      for (const key of keys) {
        // Preserve an unanswered choice on edits, Back and return from conditions.
        if (key === 'advance') url.searchParams.set(key, params.advance || unavailableAdvance);
        else if (params[key]) url.searchParams.set(key, params[key]);
        else url.searchParams.delete(key);
      }
      return url;
    }

    function updateRoute(link, params) {
      link.href = setParameters(new URL(link.href), params).href;
    }

    const currency = value => amounts.format(value) + ' BYN';
    if (tireCalculator) {
      const form = tireCalculator.querySelector('form');
      const apply = tireCalculator.querySelector('[data-tires-apply]');
      const conditions = tireCalculator.querySelector('[data-tires-conditions]');
      const error = form.querySelector('#ty81-error');
      const customTerm = form.querySelector('[data-tires-custom-term]');
      const resultHeading = tireCalculator.querySelector('#ty81-payment-heading');
      const priceInput = form.elements.price;
      const resultLink = document.querySelectorAll('[data-tires-calc-jump]');
      const quoteAmounts = tireCalculator.querySelector('[data-tires-amounts]');
      const individualNote = tireCalculator.querySelector('[data-tires-individual]');
      form.querySelector('option[value="other"]').hidden = false;
      const outputs = Object.entries({monthly: '#t-month', down: '#t-down', buyout: '#t-buyout', total: '#t-total'})
        .map(([field, selector]) => [field, tireCalculator.querySelector(selector)]);

      function updateTires() {
        const values = Object.fromEntries(keys.map(key => [key, form.elements[key].value]));
        const params = draft(values);
        const individual = params.term === 'other';
        const result = estimate(params);
        const hasPrice = Boolean(values.price.trim());
        const invalidPrice = hasPrice && !params.price;
        const invalidTerm = individual && values.months.trim() && !params.months;
        customTerm.hidden = !individual;
        form.elements.months.disabled = !individual;
        form.elements.price.setAttribute('aria-invalid', String(invalidPrice));
        form.elements.months.setAttribute('aria-invalid', String(Boolean(invalidTerm)));
        form.elements.advance.setAttribute('aria-invalid', String(params.advance === ''));
        if (params.advance !== '') unavailableAdvance = '';
        error.textContent = invalidPrice ? 'Введите стоимость больше нуля. Можно указать копейки.'
          : invalidTerm ? 'Укажите срок целым числом месяцев больше нуля.'
          : !params.term ? 'Выберите срок из списка.'
          : unavailableAdvance ? `В расчёте шин нет аванса ${unavailableAdvance}%. Выберите другой аванс.`
          : params.advance === '' ? 'Выберите аванс из списка.'
          : !individual && hasPrice && !result ? 'Сумма слишком велика для точного расчёта.' : '';
        resultHeading.textContent = individual ? 'Запрос на другой срок' : 'Ежемесячный платёж';
        quoteAmounts.hidden = individual;
        individualNote.hidden = !individual;
        for (const [field, output] of outputs) output.textContent = result ? amounts.format(result[field]) : '—';
        const hasSummary = Boolean(result || (individual && params.price && !invalidTerm));
        for (const link of resultLink) link.hash = hasSummary ? '#ty81-payment-heading' : '#t-price';
        apply.textContent = individual ? 'Передать запрос' : result ? 'Передать расчёт' : 'Оставить заявку';
        updateRoute(apply, params);
        updateRoute(conditions, params);
        return params;
      }

      function readTires() {
        const saved = new URLSearchParams(location.search);
        const params = draft(Object.fromEntries(saved));
        const requested = saved.get('advance') || '';
        unavailableAdvance = params.advance === '' && /^\d{1,2}$/.test(requested) ? requested : '';
        form.elements.price.value = params.price ? amounts.format(Number(params.price)) : saved.get('price') || '';
        form.elements.term.value = saved.has('term') ? params.term : String(config.months[0]);
        form.elements.advance.value = saved.has('advance') ? params.advance : '0';
        form.elements.months.value = saved.get('months') || params.months;
        updateTires();
      }

      function saveTires() {
        const url = setParameters(new URL(location.href), updateTires());
        if (location.protocol !== 'file:' && url.href !== location.href) history.replaceState(history.state, '', url);
      }

      for (const link of resultLink) link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const target = link.hash === '#ty81-payment-heading' ? resultHeading : priceInput;
        // Use native fragment history so Back restores the previous position and shortcut.
        if (location.hash !== link.hash) location.hash = link.hash;
        event.preventDefault();
        target.focus({preventScroll: true});
        target.scrollIntoView({block: 'center'});
      });
      form.addEventListener('input', saveTires);
      form.addEventListener('submit', event => {
        event.preventDefault();
        saveTires();
      });
      window.addEventListener('popstate', () => {
        readTires();
        // Returning from a fragment must also dismiss the keyboard and reveal navigation.
        if (!location.hash && document.activeElement === priceInput) {
          priceInput.blur();
          document.querySelector('.v81-mobile-destinations [data-tires-calc-jump]')?.focus({preventScroll: true});
        }
      });
      readTires();
    } else {
      const saved = new URLSearchParams(location.search);
      if (keys.some(key => saved.has(key))) {
        const params = draft(Object.fromEntries(saved));
        const result = estimate(params);
        const individual = params.term === 'other';
        const term = individual ? (params.months ? `${params.months} мес. · уточнить` : 'Уточнить')
          : params.term ? `${params.term} мес.` : '';
        const facts = {
          ...(params.price ? {'Стоимость': currency(Number(params.price))} : {}),
          ...(term ? {[individual ? 'Желаемый срок' : 'Срок']: term} : {}),
          ...(params.advance === '' ? {} : {'Аванс': `${params.advance}%`}),
        };
        const review = Object.keys(facts).length > 0;
        tireRequest.hidden = false;
        tireRequest.querySelector('[data-tires-review]').hidden = !review;
        tireRequest.querySelector('[data-tires-review-error]').hidden = review;
        tireRequest.querySelector('[data-tires-request-title]').textContent = individual ? 'Запрос на другой срок'
          : result ? 'Ваш расчёт' : 'Параметры расчёта';
        tireRequest.querySelector('[data-tires-parameters]').textContent = Object.entries(facts).map(([label, value]) => `${label} ${value}`).join(' · ');
        const payment = tireRequest.querySelector('[data-tires-payment]');
        payment.hidden = !result;
        if (result) {
          payment.textContent = `Ежемесячный платёж ${currency(result.monthly)}`;
          Object.assign(facts, {
            'Аванс': `${params.advance}% · ${currency(result.down)}`,
            'Валюта': 'BYN', 'График': 'Равные платежи', 'Первый платёж': currency(result.monthly),
            'Выкуп': currency(result.buyout),
            'Всего с авансом и выкупом': currency(result.total),
          });
        }
        tireRequest.dataset.tiresFacts = JSON.stringify(facts);
        for (const link of tirePage.querySelectorAll('[data-tires-reopen]')) updateRoute(link, params);
      }
    }
  }
  const gallery = document.querySelector('.sv81-gallery');
  if (gallery) {
    const previews = Array.from(gallery.querySelectorAll('[data-photo]'));
    const full = Array.from(gallery.querySelectorAll('[data-photo-full]'));
    const dialog = gallery.querySelector('.sv81-photo-dialog');
    const mainImage = gallery.querySelector('#lot-photo');
    const mainLink = gallery.querySelector('[data-gallery-open]');
    const largeImage = gallery.querySelector('[data-gallery-large]');
    const close = gallery.querySelector('[data-gallery-close]');
    let selected = 0;
    let opener;
    function showPhoto(index) {
      selected = (index + full.length) % full.length;
      const photo = full[selected];
      const label = photo.dataset.photoFull;
      for (const image of [mainImage, largeImage]) { image.src = photo.href; image.alt = label; }
      mainLink.href = photo.href;
      gallery.querySelector('.sv81-photo-caption').textContent = label;
      gallery.querySelector('[data-gallery-caption]').textContent = label;
      for (const link of [...previews, ...full]) {
        const active = Number(link.dataset.photoIndex) === selected;
        if (active) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
        if (link.hasAttribute('data-photo-full')) link.tabIndex = active ? 0 : -1;
      }
    }
    if (full.length && dialog && typeof dialog.showModal === 'function') {
      gallery.querySelector('.sv81-photo-controls').hidden = false;
      gallery.querySelector('[data-gallery-all]').hidden = false;
      showPhoto(0);
      previews.forEach(link => link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        showPhoto(Number(link.dataset.photoIndex));
      }));
      full.forEach(link => link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        showPhoto(Number(link.dataset.photoIndex));
      }));
      for (const button of gallery.querySelectorAll('[data-gallery-prev], [data-gallery-next]')) {
        button.addEventListener('click', () => showPhoto(selected + (button.hasAttribute('data-gallery-next') ? 1 : -1)));
      }
      for (const trigger of [mainLink, gallery.querySelector('[data-gallery-all]')]) {
        trigger.addEventListener('click', event => {
          if (event.ctrlKey || event.metaKey || event.shiftKey) return;
          event.preventDefault();
          opener = trigger;
          dialog.showModal();
          close.focus();
        });
      }
      close.addEventListener('click', () => dialog.close());
      dialog.addEventListener('close', () => { if (opener && opener.isConnected) opener.focus(); });
      dialog.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        const withinGrid = event.target.closest('.sv81-dialog-thumbs');
        if (!withinGrid && !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? full.length - 1 : selected + (event.key === 'ArrowRight' ? 1 : -1);
        showPhoto(next);
        if (withinGrid) full[selected].focus();
      });
    }
  }
  const feedbackQuery = new URLSearchParams(location.search);
  const topic = feedbackQuery.get('topic');
  const feeNumber = feedbackQuery.get('service');
  const feeReturnLink = topic === 'tariffs' && feeNumber
    ? Array.from(document.querySelectorAll('[data-feedback-fee]')).find(link => link.dataset.feedbackFee === feeNumber)
    : null;
  const returnLink = feeReturnLink || Array.from(document.querySelectorAll('[data-feedback-topic]'))
    .find(link => link.dataset.feedbackTopic === topic);
  if (returnLink) {
    returnLink.hidden = false;
    const entry = document.querySelector('[data-feedback-entry]');
    if (entry) {
      const target = new URL(entry.href);
      target.searchParams.set('topic', topic);
      if (feeReturnLink) target.searchParams.set('service', feeNumber);
      entry.href = target.href;
      if (returnLink.dataset.subject) {
        entry.dataset.askSubject = returnLink.dataset.subject;
        entry.dataset.askTopic = topic;
        entry.dataset.askHint = returnLink.dataset.intro || '';
      }
    }
  }
  const form = document.getElementById('general-feedback');
  if (!form) return;
  const offlineFeedback = document.querySelector('meta[name="av-offline-root"]') || location.protocol === 'file:';
  const topicField = form.elements.topic;
  const message = form.elements.message;
  const introduction = document.querySelector('[data-feedback-intro]');
  const generalIntro = introduction.textContent;
  if (returnLink) {
    const option = new Option(returnLink.dataset.topicLabel || returnLink.dataset.subject, topic);
    option.dataset.category = 'Консультация';
    option.dataset.subject = returnLink.dataset.subject;
    topicField.prepend(option);
  }
  const entryTopic = Array.from(topicField.options).find(option => option.value === topic);
  if (entryTopic) entryTopic.defaultSelected = true;
  const selectedTopic = () => topicField.selectedOptions[0];
  const prefix = () => selectedTopic().dataset.subject ? selectedTopic().dataset.subject + '\n' : '';
  const fullLength = message.maxLength;
  function updateTopic() {
    const subjectIntro = returnLink?.dataset.intro || 'Опишите, что хотите уточнить по действующему договору лизинга.';
    introduction.textContent = returnLink && topicField.value === topic ? subjectIntro : generalIntro;
    message.maxLength = fullLength;
    checkMessageLength();
  }
  function checkMessageLength() {
    message.setCustomValidity(message.value.length > message.maxLength
      ? 'Сократите сообщение до ' + message.maxLength + ' знаков.' : '');
  }
  topicField.addEventListener('change', updateTopic);
  message.addEventListener('input', checkMessageLength);
  window.addEventListener('pageshow', updateTopic);
  updateTopic();
  let lastPayload, requestId;
  const status = form.querySelector('[role=status]');
  const button = form.querySelector('button');
  if (offlineFeedback) {
    prepareWrittenPreview(form,button,form.querySelector('.av-channel'),
      () => ({topic:selectedTopic().textContent, context:prefix().trim()}));
  } else {
    button.textContent = 'Подготовить обращение';
  }
  const phone = form.elements.phone;
  const fields = [...form.querySelectorAll('input, textarea')];
  const invalidMessages = {
    name: 'Укажите имя.',
    phone: 'Укажите номер с кодом города или оператора.',
    email: 'Укажите адрес электронной почты в формате name@example.by.',
    consent: 'Подтвердите согласие на обработку данных.',
  };
  form.noValidate = true;

  function fieldError(field) {
    if (field.name === 'name' && !field.value.trim()) return invalidMessages.name;
    if (field === phone) {
      const digits = phone.value.replace(/\D/g, '');
      if (!/^\+?[\d ()-]+$/.test(phone.value) || digits.length < 7 || digits.length > 15) {
        return invalidMessages.phone;
      }
    }
    return field.validity.valid ? '' : invalidMessages[field.name] || field.validationMessage;
  }

  function showFieldError(field, text) {
    const id = 'fb81-error-' + field.name;
    let notice = document.getElementById(id);
    if (!notice && !text) return;
    if (!notice) {
      notice = document.createElement('span');
      notice.id = id;
      notice.className = 'fb81-field-error';
      field.closest('label').after(notice);
    }
    notice.textContent = text;
    notice.hidden = !text;
    if (text) {
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', id);
    } else {
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
    }
  }

  form.addEventListener('input', event => {
    if (fields.includes(event.target) && event.target.getAttribute('aria-invalid') === 'true') {
      showFieldError(event.target, fieldError(event.target));
    }
  });
  function validateFeedback() {
    let first;
    for (const field of fields) {
      const text = fieldError(field);
      showFieldError(field, text);
      if (text && !first) first = field;
    }
    if (!first) return true;
    const details = first.closest('details');
    if (details) details.open = true;
    status.textContent = '';
    first.focus({preventScroll: true});
    first.closest('label').scrollIntoView({block: 'center'});
    return false;
  }

  window.visualViewport?.addEventListener('resize', () => {
    const field = document.activeElement;
    if (!fields.includes(field) || field.getAttribute('aria-invalid') !== 'true') return;
    const {top, bottom} = field.getBoundingClientRect();
    const viewport = window.visualViewport;
    if (top < viewport.offsetTop + 70 || bottom > viewport.offsetTop + viewport.height - 24) {
      field.closest('label').scrollIntoView({block: 'center'});
    }
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (offlineFeedback || button.disabled) return;
    if (!validateFeedback()) return;
    const data=Object.fromEntries(new FormData(form));
    data.topic=selectedTopic().dataset.category;
    data.consent=form.elements.consent.checked;
    if (prefix()) data.context = prefix().trim();
    const payload=JSON.stringify(data);
    if (lastPayload!==payload) { requestId=crypto.randomUUID(); lastPayload=payload; }
    button.disabled=true;
    status.textContent='Готовим обращение…';
    try {
      const result=await fetch(form.action,{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':requestId},body:payload});
      if (!result.ok) throw Error('feedback');
      const receipt=await result.json();
      if (!receipt.id) throw Error('receipt');
      status.textContent='Обращение подготовлено. Передайте его в чат или напишите на info@avangard.by.';
      status.focus();
    } catch {
      status.textContent='Не удалось подтвердить отправку. Проверьте соединение и повторите. Введённые данные сохранены.';
    } finally { button.disabled=false; }
  });
})();

// Use only the categories already visible on the supplier page. The query
// never becomes a model, a price or an application without an explicit click.
(() => {
  const supplier = document.querySelector('.sv81-packaging');
  const keys = new URLSearchParams(location.search).getAll('product');
  if (!supplier || keys.length !== 1 || !/^[a-z0-9_]+$/.test(keys[0])) return;
  const link = [...supplier.querySelectorAll('.sv81-supplier-products a[href]')].find(a =>
    new URL(a.href).pathname.split('/').filter(Boolean).at(-1) === keys[0]);
  if (!link) return;
  const title = link.textContent.trim();
  const intro = supplier.querySelector('.sv81-supplier-hero .v81-lead');
  const catalog = supplier.querySelector('.sv81-supplier-actions a[href^="https:"]');
  if (intro) {
    const category = document.createElement('strong');
    category.textContent = title;
    intro.replaceChildren(category, document.createElement('br'),
      'Уточните модель и цену у «Синергии». АВАНГАРД ЛИЗИНГ рассчитает платежи по предложению поставщика.');
  }
  if (catalog) {
    catalog.href = link.href;
    catalog.textContent = 'Модели у поставщика';
  }
  function suggestCategory() {
    for (const field of document.querySelectorAll('.lp81-form textarea[name="comment"]')) {
      const label = field.closest('label');
      if (!label || !field.closest('#contact, .lp81-offer-drawer, dialog')) continue;
      const use = document.createElement('button');
      use.type = 'button';
      use.className = 'text-link sv81-suggest-product';
      const parts = () => field.value.split('\n');
      const included = () => parts().some(line => line === title);
      const next = () => (field.value ? field.value + '\n' : '') + title;
      function refresh() {
        use.textContent = (included() ? 'Убрать «' : 'Добавить «') + title + '»';
        use.hidden = !included() && ((field.maxLength >= 0 && next().length > field.maxLength)
          || field.value.toLocaleLowerCase('ru').includes(title.toLocaleLowerCase('ru')));
      }
      use.addEventListener('click', () => {
        const lines = parts();
        const i = lines.indexOf(title);
        if (i < 0) field.value = next();
        else {
          lines.splice(i,1);
          field.value = lines.join('\n');
        }
        field.dispatchEvent(new Event('input', {bubbles:true}));
      });
      field.addEventListener('input', refresh);
      field.form.addEventListener('reset', () => queueMicrotask(refresh));
      label.after(use);
      refresh();
    }
  }
  if (document.readyState === 'loading' || document.readyState === 'interactive')
    document.addEventListener('DOMContentLoaded', suggestCategory, {once:true});
  else suggestCategory();
})();
