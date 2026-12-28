// Offline pages already carry a build query. Keep it and any fragment.
function investmentDestination(path, values) {
  const destination = new URL(path, document.baseURI);
  for (const [key, value] of new URLSearchParams(values)) destination.searchParams.set(key, value);
  return destination.href;
}

function rememberIncomeSelection(values) {
  try {
    history.replaceState({...history.state, incomeSelection: {...history.state?.incomeSelection, ...values}}, '');
  } catch {
    // Native form restoration still works in an offline viewer with read-only history.
  }
}

function initializeIncomeCalculator(calculator) {
  const quantity = calculator.querySelector('[data-income-quantity]');
  const warning = calculator.querySelector('[data-income-error]');
  const amount = calculator.querySelector('[data-income-payment]');
  const balance = calculator.querySelector('[data-income-nominal]');
  const dates = calculator.querySelector('[data-income-dates]');
  const breakdown = calculator.querySelector('[data-income-breakdown]');
  const monthList = breakdown.querySelector('[data-income-months]');
  const periods = Array.from(calculator.querySelectorAll('.income81-period input'));
  const issueLink = calculator.querySelector('[data-income-issue-link]');
  const issuePath = issueLink?.getAttribute('href');
  const { start, nominal, rate, currency, incomeKind } = calculator.dataset;
  const base = new Date(start + 'T00:00:00Z');
  const day = 86_400_000;
  const money = new Intl.NumberFormat('ru-BY', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const date = new Intl.DateTimeFormat('ru-BY', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'});
  const monthLabel = new Intl.DateTimeFormat('ru-BY', {month: 'long', year: 'numeric', timeZone: 'UTC'});

  function render() {
    const period = periods.find(option => option.checked);
    const months = Number(period.value);
    const count = quantity.valueAsNumber;
    const valid = quantity.value !== '' && quantity.validity.valid;
    quantity.setAttribute('aria-invalid', String(!valid));
    warning.textContent = valid ? '' : `Введите целое число от 1 до ${quantity.max}.`;
    const periodEnd = Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + months, 0);
    dates.textContent = `${date.format(base)} — ${date.format(periodEnd)}`;

    let incomeCents = 0;
    const parts = document.createDocumentFragment();
    if (valid) {
      for (let month = 0; month < months; month++) {
        const startOfMonth = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + month, 1));
        const year = startOfMonth.getUTCFullYear();
        const nextMonth = Date.UTC(year, startOfMonth.getUTCMonth() + 1, 1);
        const monthDays = (nextMonth - startOfMonth.getTime()) / day;
        const yearDays = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / day;
        const centsPerUnit = Number(nominal) * Number(rate) * monthDays / (100 * yearDays);
        const monthlyCents = incomeKind === 'bonds' ? Math.round(centsPerUnit) * count : Math.round(centsPerUnit * count);
        incomeCents += monthlyCents;
        const row = document.createElement('div');
        const label = document.createElement('dt');
        const value = document.createElement('dd');
        label.textContent = monthLabel.format(startOfMonth);
        value.textContent = `${money.format(monthlyCents / 100)} ${currency}`;
        row.append(label, value);
        parts.append(row);
      }
    }
    amount.textContent = valid ? `${money.format(incomeCents / 100)} ${currency}` : '—';
    balance.textContent = valid ? `${money.format(count * Number(nominal))} ${currency}` : '—';
    monthList.replaceChildren(parts);
    breakdown.hidden = !valid;
    if (issueLink) {
      const adjusted = quantity.value !== quantity.defaultValue || !period.defaultChecked;
      const parameters = new URLSearchParams({units: quantity.value, months: period.value});
      issueLink.setAttribute('href', valid && adjusted ? investmentDestination(issuePath, parameters) : issuePath);
    }
  }

  function change() {
    rememberIncomeSelection({[incomeKind]: {units: quantity.value, months: periods.find(option => option.checked).value}});
    render();
  }
  function restore() {
    let values = history.state?.incomeSelection?.[incomeKind];
    if (!values && !issueLink) {
      const params = new URLSearchParams(location.search);
      if (params.has('units') && params.has('months')) {
        values = {units: params.get('units'), months: params.get('months')};
      }
    }
    const period = periods.find(option => option.value === values?.months);
    quantity.value = period ? values.units : quantity.defaultValue;
    const selectedPeriod = period || periods.find(option => option.defaultChecked);
    if (selectedPeriod) selectedPeriod.checked = true;
    render();
  }

  quantity.addEventListener('input', change);
  calculator.querySelector('.income81-period').addEventListener('change', change);
  window.addEventListener('pageshow', () => requestAnimationFrame(restore));
  // Native anchors create a history entry without the calculator state.
  // Seed it from the current fields before any other component restores the page.
  window.addEventListener('popstate', event => {
    if (event.state == null) change();
    else restore();
  });
  restore();
}

const incomePanels = document.querySelectorAll('[data-income-kind]');
incomePanels.forEach(initializeIncomeCalculator);
const issueSelector = document.getElementById('income-issue');
if (issueSelector) {
  const instruments = Array.from(issueSelector.querySelectorAll('input[name=instrument]'));
  function selectIssue() {
    const selected = instruments.find(input => input.checked);
    for (const panel of incomePanels) panel.hidden = panel.dataset.incomeKind !== selected.value;
    const selection = issueSelector.parentElement.querySelector('[data-income-example]');
    if (selection) selection.textContent = selected.value === 'tokens' ? 'ICO № 813 · USD.sc' : '№ 62 · BYN';
    return selected.value;
  }
  function restoreIssue() {
    const saved = history.state?.incomeSelection?.instrument;
    const match = instruments.find(option => option.value === saved);
    if (match) match.checked = true;
    selectIssue();
  }
  issueSelector.addEventListener('change', () => {
    rememberIncomeSelection({instrument: selectIssue()});
  });
  window.addEventListener('pageshow', () => requestAnimationFrame(restoreIssue));
  restoreIssue();
}

function setupIssueDirectory(shelf) {
  const find = s => shelf.querySelector(s);
  const rows = Array.from(shelf.querySelectorAll('.iv-row'));
  const fixed = shelf.dataset.fixed;
  const filter = find('input');
  const currency = find('[data-iv-cur]');
  const state = find('[data-iv-state]');
  const pager = find('[data-iv-pages]');
  const filters = document.createElement('button');
  filters.type = 'button';
  filters.className = 'iv-filter-toggle';
  filters.textContent = 'Фильтры';
  currency.id = filter.id + '-currency';
  state.id = filter.id + '-state';
  filters.setAttribute('aria-controls', currency.id + ' ' + state.id);
  filters.setAttribute('aria-expanded','false');
  filters.onclick = () => filters.setAttribute('aria-expanded', String(filters.getAttribute('aria-expanded') !== 'true'));
  currency.before(filters);
  const selectedFilters = document.createElement('span');
  selectedFilters.className = 'iv-selected-filters';
  find('.iv-tools').append(selectedFilters);
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'text-link iv-clear';
  clear.textContent = 'Сбросить фильтры';
  clear.hidden = true;
  find('.iv-tools').after(clear);
  const perPage = 6;
  let kind, page;

  function setKind(value) {
    kind = fixed || (value === 'tokens' ? 'tokens' : 'bonds');
    const bonds = kind === 'bonds';
    shelf.dataset.active = kind;
    for (const link of shelf.querySelectorAll('[data-iv-kind]')) {
      if (link.dataset.ivKind === kind) link.setAttribute('aria-current', fixed ? 'page' : 'true');
      else link.removeAttribute('aria-current');
    }
    if (!fixed) {
      find('[data-iv-guide]').hidden = !bonds;
      find('[data-iv-token]').hidden = bonds;
    }
    const currencies = new Set(rows.filter(r => r.dataset.kind === kind).map(r => r.dataset.currency));
    currency.replaceChildren(new Option('Валюта',''), ...Array.from(currencies).sort().map(c => new Option(c,c)));
    const needsCheck = rows.some(row => row.dataset.kind === kind && row.dataset.state === 'check');
    const check = state.querySelector('[value="check"]');
    check.hidden = check.disabled = !needsCheck;
    find('[data-iv-check]').hidden = !needsCheck;
    state.value = '';
  }

  function draw(updateUrl = true, newInstrument = false) {
    for (const field of [currency,state]) window.av81Choice?.(field);
    filters.setAttribute('aria-controls', [currency,state].map(s=>s.dataset.choicesId || s.id).join(' '));
    const query = filter.value.trim().replace(/^(?:ICO|выпуск)?\s*№?\s*/i,'');
    const found = rows.filter(({dataset:d}) => d.kind === kind &&
      (!currency.value || d.currency === currency.value) && (!state.value || d.state === state.value) &&
      d.issueNumber.includes(query));
    const exact = found.find(r => r.dataset.issueNumber === query);
    const purchase = document.querySelector('.iv-actions a[href*="/buysell"]');
    if (purchase) {
      const url = new URL(purchase.href);
      if (exact?.dataset.state === 'open') url.searchParams.set('issue', query);
      else url.searchParams.delete('issue');
      purchase.href = url.href;
    }
    if (exact) found.unshift(...found.splice(found.indexOf(exact),1));
    const example = document.querySelector('.iv-actions a[href="#income-calculator"]');
    const sample = kind === 'bonds' ? '62' : '813';
    const selected = exact || (found.length === 1 ? found[0] : null);
    if (example) {
      const label = kind === 'bonds' ? '№ 62' : 'ICO 813';
      example.textContent = (selected?.dataset.issueNumber === sample ? 'Рассчитать доход · ' : 'Пример расчёта · ') + label;
      example.onclick = () => syncExample();
    }
    const consult = document.querySelector('.iv-actions [data-invest-ask]');
    if (consult) {
      consult.dataset.defaultTopic ??= consult.dataset.investAsk;
      consult.dataset.investAsk = consult.dataset.defaultTopic;
      consult.removeAttribute('aria-label');
      consult.removeAttribute('data-issue-context');
      consult.textContent = 'Получить консультацию';
      if (exact) {
        consult.dataset.investAsk = exact.dataset.issueTopic;
        consult.dataset.issueContext = exact.dataset.issueNumber;
        consult.setAttribute('aria-label', consult.textContent + ' · ' + exact.dataset.issueTopic);
      }
    }
    const download = find('[data-iv-export]');
    download.hidden = !found.length;
    download.onclick = () => {
      const header = ['Выпуск','Валюта','Статус','Тип ставки','Ставка','Условия ставки',
        'Выплата дохода','Тип даты','Погашение','Примечание','Источник'];
      const csv = [header, ...found.map(row => JSON.parse(row.dataset.export))]
        .map(fields => fields.map(field => '"' + field.replaceAll('"', '""') + '"').join(';')).join('\r\n');
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob(['\uFEFF', csv], {type:'text/csv;charset=utf-8'}));
      link.download = 'avangard-' + kind + '.csv';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    };
    const total = Math.ceil(found.length / perPage);
    page = Math.max(1, Math.min(page, total));
    const first = (page-1)*perPage;
    const shown = found.slice(first, first+perPage);
    rows.forEach(row => {row.hidden = !shown.includes(row);});
    selectedFilters.textContent = [currency.value, state.value && state.selectedOptions[0]?.text].filter(Boolean).join(' · ');
    selectedFilters.hidden = !selectedFilters.textContent;
    clear.hidden = !found.length || !(filter.value || state.value || currency.value);
    find('.iv-empty').hidden = !!found.length;
    find('.iv-labels').hidden = !found.length;
    find('.iv-foot').hidden = !found.length;
    find('[data-iv-count]').textContent = found.length === 1 ? '1 выпуск' : found.length ? `${first+1}–${first+shown.length} из ${found.length}` : '';
    pager.hidden = total < 2;
    pager.replaceChildren();
    function add(target, text, title) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.setAttribute('aria-label',title);
      b.disabled = target < 1 || target > total;
      if (target === page) b.setAttribute('aria-current','page');
      b.onclick = () => {
        if (target === page) return;
        page = target;
        draw();
        shelf.focus({preventScroll:true});
        shelf.scrollIntoView({block:'start'});
      };
      pager.append(b);
    }
    add(page-1, '‹', 'Предыдущая страница');
    const start = Math.max(1,Math.min(page-1,total-2));
    for(let p=start; p<=Math.min(total,start+2);p++) add(p, String(p), 'Страница '+p+' из '+total);
    add(page+1, '›', 'Следующая страница');
    if (updateUrl) {
      const url = new URL(location.href);
      const values = {instrument: !fixed && kind==='tokens' ? kind : '', issue: filter.value.trim(), currency: currency.value,
        state: state.value, page: page>1 ? page : ''};
      for (const [k,v] of Object.entries(values)) v ? url.searchParams.set(k,v) : url.searchParams.delete(k);
      try {
        if (newInstrument) {
          const incomeSelection = {...history.state?.incomeSelection, instrument: kind};
          history.pushState({...history.state, incomeSelection}, '', url);
        } else {
          history.replaceState(history.state, '', url);
        }
      } catch { /* File preview can disallow URL changes. */ }
    }
  }

  function syncExample(instrument = kind) {
    const option = Array.from(issueSelector?.querySelectorAll('input') || []).find(input => input.value === instrument);
    if (option && !option.checked) {
      option.checked = true;
      option.dispatchEvent(new Event('change',{bubbles:true}));
    }
  }
  function restore() {
    const args = new URLSearchParams(location.search);
    setKind(args.get('instrument'));
    filter.value = (args.get('issue') || '').slice(0,24);
    currency.value = args.get('currency') || '';
    state.value = args.get('state') || '';
    if (currency.selectedIndex<0) currency.value='';
    if (state.selectedIndex<0 || state.selectedOptions[0].hidden) state.value='';
    page = parseInt(args.get('page'),10) || 1;
    draw(false);
    syncExample(history.state?.incomeSelection?.instrument || kind);
  }
  if (!fixed) shelf.querySelectorAll('[data-iv-kind]').forEach(link => {
    link.onclick = e => {
      if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (kind === link.dataset.ivKind) return;
      setKind(link.dataset.ivKind);
      filter.value = '';
      page = 1;
      draw(true, true);
      syncExample();
    };
  });
  const apply = () => { page = 1; draw(); };
  currency.onchange = state.onchange = apply;
  filter.oninput = apply;
  clear.onclick = find('[data-iv-reset]').onclick = () => {
    currency.value = state.value = filter.value = '';
    apply();
    filter.focus();
  };
  find('.iv-tools').hidden = false;
  restore();
  window.addEventListener('popstate', event => {
    if (event.state != null) restore();
    else if (issueSelector) rememberIncomeSelection({instrument: issueSelector.querySelector(':checked').value});
  });
  // Persist the exact link only in the list's own history entry. Neither a
  // direct URL nor an instrument switch is a return from an issue page.
  const identity = () => [kind,filter.value,currency.value,state.value,page].join('\u001f');
  shelf.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey) return;
    const link = event.target.closest('.iv-row .iv-name a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self') ||
        link.origin !== location.origin || link.pathname === location.pathname) return;
    const issueReturn = {url:link.href, list:location.href, selection:identity()};
    try {
      history.replaceState({...history.state, issueReturn}, '');
    } catch { /* Some offline viewers do not support updating history. */ }
  });

  window.addEventListener('pageshow', event => {
    const saved = history.state?.issueReturn;
    if (saved) {
      const {issueReturn, ...rest} = history.state;
      try { history.replaceState(rest, ''); } catch { /* Read-only preview. */ }
    }
    const returning = saved && (event.persisted ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward');
    const before = identity();
    const initialFocus = document.activeElement;
    requestAnimationFrame(() => {
      if (returning && (identity() !== before || document.activeElement !== initialFocus)) return;
      restore();
      if (!returning || document.activeElement !== document.body && document.activeElement !== document.documentElement) return;
      const matches = saved.list === location.href && saved.selection === identity();
      const link = matches && rows.filter(row => !row.hidden).map(row => row.querySelector('.iv-name a[href]'))
        .find(a => a && a.href === saved.url && a.getClientRects().length);
      const target = link || filter;
      if (!target.getClientRects().length) return;
      target.focus({preventScroll:true});
      const rect = target.getBoundingClientRect();
      const atPoint = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      if (!atPoint || !target.contains(atPoint)) target.scrollIntoView({block:'center',behavior:'instant'});
    });
  });
}

function setupInvestorContact(dialog) {
  const form = dialog.querySelector('form');
  const status = dialog.querySelector('.iv-status');
  const context = dialog.querySelector('.iv-context');
  const submit = form.querySelector('[type=submit]');
  const local = false;
  let requestId, lastBody, pending = false;
  for (const button of document.querySelectorAll('[data-invest-ask]')) {
    button.hidden = false;
    button.onclick = () => {
      if(pending) return;
      const calc = button.closest('[data-income-kind]');
      const row = button.closest('.iv-row');
      let subject = button.dataset.investAsk;
      if (button.dataset.intent && !subject.endsWith(button.dataset.intent)) subject += ' · '+button.dataset.intent;
      if (calc) {
        const qty = calc.querySelector('[data-income-quantity]');
        if (!qty.value || !qty.validity.valid) { qty.focus(); return; }
        const period = calc.querySelector('.income81-period input:checked').value;
        subject = (calc.dataset.incomeKind === 'bonds' ? 'Облигации · ' : 'Токены · ')+subject+' · '+qty.value+' шт. · '+period+' мес. · '+calc.querySelector('[data-income-dates]').textContent;
        subject += (calc.dataset.incomeKind === 'bonds' ? ' · Купоны по расчёту ' : ' · Доход по расчёту ')+calc.querySelector('[data-income-payment]').textContent;
      } else if (button.closest('.news-redeemed-issue')) {
        const count = document.getElementById('paid-count');
        if (count.value && count.validity.valid && count.value !== count.defaultValue) subject += ' · '+count.value+' шт.';
      } else if (button.closest('.b62')) {
        const units = document.querySelector('.b62 [data-income-quantity]');
        if (units.value && units.validity.valid && units.value !== units.defaultValue) subject += ' · '+units.value+' шт.';
      } else if (!row) {
        const shelf = document.querySelector('.iv-shelf');
        if (shelf && !button.hasAttribute('data-issue-context')) {
          subject = shelf.dataset.active === 'tokens' ? 'Токены' : 'Облигации';
          const number = shelf.querySelector('input').value.trim();
          const filters = Array.from(shelf.querySelectorAll('select')).filter(s => s.value);
          if (!shelf.dataset.fixed && !number && !filters.length && shelf.dataset.active !== 'tokens') subject = 'Облигации и токены';
          if (/^\d{1,4}$/.test(number)) subject += ' · Поиск по номеру «'+number+'»';
          for (const select of filters) subject += ' · '+select.selectedOptions[0].textContent;
        }
      }
      if (context.textContent !== subject) form.elements.message.value = '';
      context.textContent = subject;
      status.textContent = '';
      form.hidden = !local;
      dialog.querySelector('.iv-mail').hidden = !!local;
      form.elements.consent.checked = false;
      clearError();
      const to = 'mailto:invest@avangard.by?subject='+encodeURIComponent('Вопрос об инвестициях')+
        '&body='+encodeURIComponent('Здравствуйте! Меня интересует консультация.\n'+subject+'\n\n');
      dialog.querySelectorAll('a[href^="mailto:"]').forEach(a => {a.href = to;});
      dialog.showModal();
      dialog.scrollTop = 0;
    };
  }
  dialog.querySelector('.iv-close').onclick = () => dialog.close();
  function clearError() {
    form.querySelector('.iv-error')?.remove();
    form.querySelectorAll('[aria-invalid]').forEach(el => {
      el.removeAttribute('aria-invalid');
      el.removeAttribute('aria-describedby');
    });
  }
  form.oninput = () => {clearError();status.textContent='';};
  form.onsubmit = async e => {
    e.preventDefault();
    if (!local || pending) return;
    clearError();
    const f = form.elements;
    const invalid = (field, message) => {
      field.setAttribute('aria-invalid','true');
      const error = document.createElement('span');
      error.className = 'iv-error';
      error.id = 'iv-error';
      error.textContent = message;
      field.closest('label').after(error);
      field.setAttribute('aria-describedby',error.id);
      field.focus();
    };
    const name = f.namedItem('name').value.trim();
    const phone = f.phone.value.trim();
    if (!name) return invalid(f.namedItem('name'),'Укажите, как к вам обращаться.');
    if (!/^\+?[\d ()-]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g,'')))
      return invalid(f.phone,'Проверьте номер телефона. Нужно от 7 до 15 цифр.');
    if (!f.consent.checked) return invalid(f.consent,'Для обратного звонка нужно согласие на обработку данных.');
    const body = JSON.stringify({name, phone, company:'', email:'', topic:'Консультация',
      message:'Инвестиции · '+context.textContent+'\n'+f.message.value.trim(), consent:true});
    if(body !== lastBody) { requestId = crypto.randomUUID(); lastBody = body; }
    pending = submit.disabled = true;
    status.textContent = 'Готовим обращение…';
    try {
      const res = await fetch('/api/demo-feedback',{method:'POST', headers:{'Content-Type':'application/json','Idempotency-Key':requestId},body});
      const receipt = res.ok && await res.json();
      if (!receipt?.id) throw new Error();
      lastBody = '';
      status.textContent = 'Обращение подготовлено. Для связи со специалистом напишите на invest@avangard.by.';
      status.focus();
    } catch {
      status.textContent = 'Не удалось подтвердить отправку. Попробуйте ещё раз или напишите нам.';
    } finally { pending = submit.disabled = false; }
  };
}
document.querySelectorAll('.iv-shelf').forEach(setupIssueDirectory);
document.querySelectorAll('.iv-dialog').forEach(setupInvestorContact);
// Keep the issue page on the same calculation and history path as the catalogue.
function setupBondPage(page) {
  const field = page.querySelector('[data-income-quantity]');
  const controls = page.querySelectorAll('[data-delta]');
  function syncButtons() {
    for (const btn of controls) btn.disabled = !field.value || !field.validity.valid ||
      (btn.dataset.delta === '-1' ? field.valueAsNumber <= Number(field.min) : field.valueAsNumber >= Number(field.max));
  }
  for (const btn of controls) btn.onclick = () => {
    field.stepUp(Number(btn.dataset.delta));
    field.dispatchEvent(new Event('input',{bubbles:true}));
  };
  field.addEventListener('input',syncButtons);
  window.addEventListener('pageshow',()=>requestAnimationFrame(syncButtons));
  syncButtons();

  const year = page.querySelector('.b62-calendar select');
  year.parentElement.hidden = false;
  function showYear() {
    for(const rows of page.querySelectorAll('[data-bond-year]')) rows.hidden = rows.dataset.bondYear !== year.value;
  }
  year.onchange = showYear;
  showYear();
  window.addEventListener('pageshow',()=>requestAnimationFrame(showYear));
  const buyback = page.querySelector('#issue-buyback');
  function revealOffer() {
    if(location.hash === '#issue-buyback') buyback.open = true;
  }
  window.addEventListener('hashchange',revealOffer);
  revealOffer();
}
document.querySelectorAll('.b62').forEach(setupBondPage);

(() => {
  const block = document.querySelector('.av-paid');
  if (!block) return;
  const count = block.querySelector('input');
  const amount = block.querySelector('output');
  const fmt = new Intl.NumberFormat('ru-RU', {minimumFractionDigits:2, maximumFractionDigits:2});
  function update() {
    const n = count.valueAsNumber;
    const valid = Number.isInteger(n) && count.validity.valid;
    count.setAttribute('aria-invalid', String(!valid));
    amount.textContent = valid ? fmt.format(n * 101644 / 100) + ' BYN' : 'Введите целое число от 1 до 2 000';
  }
  count.addEventListener('input',update);
  update();
  block.hidden = false;
})();
