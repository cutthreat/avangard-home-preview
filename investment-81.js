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
      issueLink.setAttribute('href', valid && adjusted ? `${issuePath}?${parameters}` : issuePath);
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
    if (period) {
      quantity.value = values.units;
      period.checked = true;
    }
    render();
  }

  quantity.addEventListener('input', change);
  calculator.querySelector('.income81-period').addEventListener('change', change);
  window.addEventListener('pageshow', () => requestAnimationFrame(restore));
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

const issueFilter = document.getElementById('invest-issue-filter');
if (issueFilter) {
  const directory = issueFilter.closest('section');
  const rows = Array.from(directory.querySelectorAll('[data-issue-number]'));
  const more = directory.querySelector('[data-issue-more]');
  const moreLabel = more.textContent;
  const missing = directory.querySelector('[data-issue-missing]');
  const status = directory.querySelector('[data-filter-result]');
  const phone = matchMedia('(max-width: 760px)');
  const previewCount = 4;
  let expanded = false;

  function renderIssues() {
    const query = issueFilter.value.trim().toLocaleLowerCase('ru');
    const numbers = query.match(/\d+/g);
    const matches = !query ? rows : rows.filter(row => numbers?.length === 1
      ? row.dataset.issueNumber.includes(numbers[0])
      : row.textContent.toLocaleLowerCase('ru').includes(query));
    const compactList = phone.matches || directory.classList.contains('income81-list--featured');
    const limited = compactList && !query && !expanded;
    const visible = new Set(limited ? matches.slice(0, previewCount) : matches);
    rows.forEach(row => { row.hidden = !visible.has(row); });
    more.hidden = !compactList || !!query || rows.length <= previewCount;
    more.textContent = expanded ? 'Свернуть список' : moreLabel;
    more.setAttribute('aria-expanded', String(expanded));
    missing.hidden = !query || matches.length > 0;
    // The sample belongs to a specific issue, while the filter only finds rows.
    const filterActive = Boolean(query);
    const example = document.getElementById('income-calculator');
    if (example) example.hidden = filterActive;
    for (const link of document.querySelectorAll('a[href="#income-calculator"]')) {
      link.hidden = filterActive;
    }
    status.textContent = !query ? '' : matches.length
      ? 'Найдено выпусков — ' + matches.length : 'В этом списке такого выпуска нет.';
  }

  function saveIssues() {
    const url = new URL(location.href);
    const value = issueFilter.value.trim();
    if (value) url.searchParams.set('issue', value);
    else url.searchParams.delete('issue');
    try {
      history.replaceState({...history.state, issueListExpanded: expanded}, '', url);
    } catch {
      // A file viewer can restrict same-file URL changes. Filtering still works.
    }
  }

  function restoreIssues() {
    issueFilter.value = new URLSearchParams(location.search).get('issue') || '';
    expanded = history.state?.issueListExpanded === true;
    renderIssues();
  }
  directory.querySelector('[data-issue-search]').hidden = false;
  issueFilter.addEventListener('input', () => { saveIssues(); renderIssues(); });
  directory.querySelector('[data-issue-reset]').addEventListener('click', () => {
    issueFilter.value = '';
    saveIssues();
    renderIssues();
    issueFilter.focus();
  });
  more.addEventListener('click', () => {
    expanded = !expanded;
    saveIssues();
    renderIssues();
    if (expanded) rows[previewCount]?.querySelector('a')?.focus();
  });
  phone.addEventListener('change', renderIssues);
  window.addEventListener('pageshow', restoreIssues);
  window.addEventListener('popstate', restoreIssues);
  restoreIssues();
}
