function initLeasingCalculator(root, preferredExample, preferredClient, slot = "inline") {
  const program = root.dataset.program;
  const firstDeal = program === 'first';
  const leaseback = program === 'leaseback';
  const client = preferredClient || (['personal_car', 'home', 'house', 'model'].includes(program) ? 'physical' : 'legal');
  const compactResult = root.querySelector('[data-compact-result]');
  const isCurrencyEstimate = () => state.client === 'physical' && state.currency !== 'BYN';
  const contractCurrencyNote = compactResult?.querySelector('.calc81-result-header') ? document.createElement('p') : null;
  if (contractCurrencyNote) {
    contractCurrencyNote.className = 'calc81-contract-currency-note';
    contractCurrencyNote.setAttribute('role', 'status');
    contractCurrencyNote.textContent = 'Расчёт — ориентир в выбранной валюте. По общим условиям обязательства и платежи физлиц — в белорусских рублях.';
    contractCurrencyNote.hidden = true;
    compactResult.querySelector('.calc81-result-header').after(contractCurrencyNote);
  }
  const residential = compactResult && ['home', 'house'].includes(program);
  const programPrice = root.hasAttribute('data-price-min')
    ? [Number(root.dataset.priceMin), Number(root.dataset.priceMax), 1000] : null;
  const usedCarExample = ['Автомобиль с пробегом', 60000, 30, 48];
  const scenarios = {
    personal_car: [['Легковой автомобиль', 87000, 25, 36], usedCarExample],
    home: [['Однокомнатная квартира', 180000, 20, 60], ['Двухкомнатная квартира', 240000, 25, 72], ['Частный дом', 320000, 30, 84]],
    special_vehicle: [['Типовой расчёт', 305000, 25, 60], ['Проект на 72 месяца', 305000, 25, 72]],
    first: [['Старт без аванса', 10000, 0, 12], ['Точка продаж', 25000, 20, 12], ['Оснащение офиса', 18000, 15, 12]],
    leaseback: [['Недвижимость', 100000, 30, 60]],
    general: [['Автомобиль', 87000, 25, 36], ['Оборудование', 250000, 25, 60], ['Квартира', 180000, 20, 60]],
    equipment: [['Оборудование', 150000, 25, 60], ['Проект на 72 месяца', 200000, 30, 72]],
    model: [['Пример на 36 месяцев', 87000, 25, 36], ['Пример на 60 месяцев', 87000, 25, 60]],
    house: [['Дом на 60 месяцев', 250000, 25, 60], ['Дом на 84 месяца', 320000, 30, 84]],
    commercial_realty: [['Помещение на 60 месяцев', 250000, 25, 60], ['Помещение на 84 месяца', 400000, 30, 84]],
  }[program];
  if (compactResult && program === 'personal_car') scenarios.push(
    ['Электромобиль', 120000, 30, 48], ['Легковой автомобиль на 60 месяцев', 87000, 25, 60]
  );
  if (compactResult && program === 'general') scenarios.push(usedCarExample);
  if (compactResult && program === 'model') scenarios.push(['Пример на 24 месяца', 87000, 25, 24]);
  const rates = {
    physical: [24, 29],
    BYN: [28.8, 34.8],
    USD: [15.6, 20.4],
    EUR: [15.6, 20.4],
    RUB: [28.8, 32.4],
  };
  const leasebackRates = {
    physical: [26.2, 29.2],
    BYN: [26, 29],
    USD: [15.2, 17.2],
    EUR: [15.2, 17.2],
    RUB: [26, 29],
  };
  const inputs = {};
  const editableResidual = !!root.querySelector('#lc-residual');
  const fields = ['price','advance','term'];
  if (editableResidual) fields.push('residual');
  for (const name of fields) {
    inputs[name] = {
      number: root.querySelector('#lc-' + name),
      range: root.querySelector('[data-range="' + name + '"]'),
      unit: root.querySelector('[data-unit="' + name + '"]'),
      limits: root.querySelector('[data-limits="' + name + '"]'),
      feedback: root.querySelector('[data-feedback="' + name + '"]'),
    };
  }
  const approval = root.querySelector('[data-term-approval]');
  const fixedProgramLimits = root.hasAttribute('data-program-limits') && {
    advance: [Number(inputs.advance.number.min), Number(inputs.advance.number.max), 1],
    term: [Number(inputs.term.number.min), Number(inputs.term.number.max), 1],
  };
  const asset = root.querySelector('#lc-asset');
  const subjectSelect = root.querySelector('#lc-general-subject');
  if (subjectSelect && root.dataset.subjectKind) subjectSelect.value = root.dataset.subjectKind;
  let catalogueSubject = root.dataset.catalogueSubject;
  const currencies = root.querySelector('#lc-currencies');
  const currencySelect = currencies?.matches('select') ? currencies : null;
  const resultMode = compactResult?.querySelector('[data-result-mode]');
  const comparison = compactResult?.querySelector('#lc-comparison');
  const compareToggle = compactResult?.querySelector('[data-compare-toggle]');
  const amountBlock = compactResult?.querySelector('.calc81-amount');
  const targetPanel = compactResult?.querySelector('#lc-target-payment');
  const targetOpen = compactResult?.querySelector('[data-target-open]');
  const readonlyPayment = compactResult?.querySelector('[data-result-readonly]');
  const targetField = targetPanel?.querySelector('#lc-target-value');
  const targetMessage = targetPanel?.querySelector('#lc-target-message');
  const priceUnlock = root.querySelector('[data-price-unlock]');
  const priceConfirm = root.querySelector('#lc-price-confirm');
  const formattedPrice = root.querySelector('[data-formatted-price]');
  const individualInfo = compactResult?.querySelector('[data-individual-info]');
  const requestButton = compactResult && root.querySelector('[data-application] [data-apply]');
  const dialog = root.querySelector('#lc-dialog');
  const scheduleCurrencyNote = contractCurrencyNote && dialog?.querySelector('.lc81-schedule-title') ? contractCurrencyNote.cloneNode(true) : null;
  if (scheduleCurrencyNote) dialog.querySelector('.lc81-schedule-title').after(scheduleCurrencyNote);
  const compactSchedule = dialog.classList.contains('lc81-schedule');
  const scheduleMode = root.querySelector('#lc-schedule-mode');
  const lockHint = document.createElement('p');
  lockHint.className = 'calc81-lock-hint';
  lockHint.hidden = true;
  lockHint.textContent = 'Для смены графика снимите фиксацию платежа в расчёте.';
  scheduleMode.parentElement.append(lockHint);
  const scheduleScroll = root.querySelector('.lc-table-scroll');
  const paymentList = root.querySelector('.lc-payment-list');
  const number = new Intl.NumberFormat('ru-BY', {maximumFractionDigits: 0});
  const decimal = new Intl.NumberFormat('ru-BY', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const dateFormat = new Intl.DateTimeFormat('ru-BY', {day: '2-digit', month: '2-digit', year: 'numeric'});
  const state = {client, currency: 'BYN', residual: 1};
  const syncTypes = window.av81AssetChoices?.(subjectSelect || asset);
  const historyKey = JSON.stringify([location.pathname, program, slot, client]);
  const individualAdvance = root.hasAttribute('data-individual-advance');
  const priceCanBeBlank = Boolean(compactResult);

  const objectContext = root.hasAttribute('data-object-price');
  // On a model page examples change the figures, while the chosen vehicle stays in the request.
  const modelContext = !objectContext && ((program === 'model' && root.hasAttribute('data-model-page')) || root.hasAttribute('data-keep-subject')) && !!root.dataset.subject;
  const objectPriceNote = root.querySelector('#lc-object-price-origin');
  const objectPriceOrigins = {
    listing: 'Цена из объявления', example: 'Цена из примера расчёта',
    offer1: 'Цена продавца · первый вариант', offer2: 'Цена продавца · второй вариант'
  };
  const isOffer = () => objectPriceOrigin === 'offer1' || objectPriceOrigin === 'offer2';
  let objectPriceOrigin;
  const listingPrice = root.dataset.objectPrice?.match(/^([\d ]+) (BYN|USD|EUR|RUB)$/);
  const listingNumberMatches = () => listingPrice && state.price === Number(listingPrice[1].replaceAll(' ', ''));
  const effectivePriceOrigin = () => {
    if (isOffer() && state.currency !== 'BYN') return undefined;
    if (objectPriceOrigin !== 'listing') return objectPriceOrigin;
    return listingNumberMatches() && state.currency === listingPrice[2] ? 'listing' : undefined;
  };
  function priceSourceText() {
    const origin = effectivePriceOrigin();
    // A currency choice preserves the digits. Only label the original listing
    // while its number is unchanged, and distinguish it from a conversion.
    if (objectPriceOrigin === 'listing' && listingNumberMatches() && state.currency !== listingPrice[2]) {
      return 'Без пересчёта по курсу. В объявлении ' + listingPrice[0].replaceAll(' ', ' ');
    }
    const label = (objectContext || modelContext) && !subjectSelect && origin === 'example' && state.example?.label;
    return label && label !== root.dataset.subject
      ? objectPriceOrigins.example + ' «' + label + '»'
      : objectPriceOrigins[origin];
  }
  let result;
  let confirmedTarget;
  let targetDraft;
  let priceLocked = false;
  let paymentLocked = false;
  let unlockSource;
  const confirmHome = priceConfirm?.parentElement;
  const confirmNext = priceConfirm?.nextSibling;
  let opener;
  let applyFromSchedule = false;
  const subjects = {general: 'Общий расчёт', home: 'Жильё', personal_car: 'Легковой автомобиль',
    model: 'Легковой автомобиль', first: 'Первая сделка', leaseback: 'Возвратный лизинг',
    special_vehicle: 'Спецтехника', equipment: 'Оборудование', house: 'Частный дом',
    commercial_realty: 'Коммерческая недвижимость'};
  const generalAssets = ['auto', 'equipment', 'realty', 'auto'];
  const exampleProfiles = root.dataset.examples ? JSON.parse(root.dataset.examples) : null;
  const examplesForClient = () => {
    const examples = exampleProfiles?.[state.client] || scenarios;
    const preferred = examples.find(example => example[0] === preferredExample);
    return preferred ? [preferred, ...examples.filter(example => example !== preferred)] : examples;
  };
  if (asset && program === 'general') asset.value = 'auto';
  const scheduleNames = {annuity: 'Равные', diff: 'Убывающие'};
  const application = initApplication(root.querySelector('[data-application]'), selection => {
    const details = {
      'Программа': objectContext || modelContext || subjectSelect ? subjects[program] : root.dataset.subject || subjects[program],
      ...((objectContext || modelContext) && !subjectSelect ? {'Имущество': root.dataset.subject}
        : subjectSelect ? {'Имущество': catalogueSubject || subjectSelect.selectedOptions[0].textContent}
        : asset ? {'Имущество': asset.selectedOptions[0].textContent}
        : state.example ? {'Имущество': state.example.label} : {}),
      'Клиент': state.client === 'physical' ? 'Физическое лицо' : 'Юридическое лицо или ИП',
      'Валюта': state.currency, 'Стоимость': money(state.price), 'Срок': state.term + ' мес.',
      'Источник': applicationSourcePage()
    };
    const priceSource = priceSourceText();
    if (priceSource) details['Источник стоимости'] = priceSource;
    if (isCurrencyEstimate()) {
      details['Условия расчёта'] = 'Суммы в ' + state.currency + ' приведены для ориентира. По общим условиям платежи в BYN.';
    }
    if (!result) {
      details['Программа'] += ' · индивидуальные условия';
      if (individualAdvance) details['Аванс'] = state.advance + '% · по запросу';
      return details;
    }
    const modeLabels = {annuity: 'Аннуитетный', diff: 'Дифференцированный', both: 'Аннуитетный и дифференцированный'};
    const planModes = selection === 'both' ? ['annuity', 'diff'] : [selection];
    const target = planModes.includes('annuity') ? confirmedTarget : undefined;
    const amount = (getAmount) => planModes.map(mode => {
      const value = money(getAmount(result.plans[mode]), 2);
      return selection === 'both' ? scheduleNames[mode] + ' — ' + value : value;
    }).join(' · ');
    const total = compactResult && (amount(plan => plan.total[0])
      + ' · НДС в вознаграждении ' + amount(plan => plan.vat));
    return {
      ...details, 'Аванс': state.advance + '% · ' + money(result.deposit, 2),
      ...(leaseback && compactResult ? {'Сумма финансирования': money(result.base, 2)} : {}),
      'График': modeLabels[selection],
      ...(target !== undefined ? {'Желаемый платёж': money(target, 2)} : {}),
      'Первый платёж': amount(plan => plan.first), 'Последний платёж': amount(plan => plan.last),
      ...(compactResult ? {'Всего с авансом и выкупом': total} : {}),
      'Выкуп': money(result.buyout, 2)
    };
  }, () => {
    if (state.price === null) {
      root.removeAttribute('data-mobile-result');
      showMissingPrice();
      return false;
    }
    keepShownCalculation();
    return true;
  }, compactResult && renderRequestReview);

  // A price being edited and an accepted amount are different states.
  // Keep the input intact. No old or clamped payment can be quoted in the meantime.
  let priceDraft;
  const limitButton = document.createElement('button');
  limitButton.type = 'button';
  limitButton.className = 'button-secondary calc81-use-limit';
  limitButton.hidden = true;
  if (priceCanBeBlank) inputs.price.feedback.after(limitButton);
  limitButton.addEventListener('click', () => {
    const chosen = priceDraft?.limit;
    if (chosen === undefined) return;
    setInput('price', chosen);
    inputs.price.number.focus({preventScroll:true});
    // When the warning is removed the focused control changes height and
    // the browser can anchor on the price, leaving the new amount under the header.
    const amount = root.querySelector('.calc81-mobile-payment');
    if (!amount || !amount.getClientRects().length) return;
    requestAnimationFrame(() => {
      if (document.activeElement !== inputs.price.number || !amount.getClientRects().length) return;
      const pane = root.closest('.calc-drawer-content');
      const top = pane ? pane.getBoundingClientRect().top :
        Math.max(0, document.querySelector('.site-header')?.getBoundingClientRect().bottom || 0);
      const bottom = pane ? pane.getBoundingClientRect().bottom :
        Math.min(innerHeight, document.querySelector('.v81-mobile-destinations')?.getBoundingClientRect().top || innerHeight);
      // Keep the input in sight even on very short screens or with enlarged text.
      const by = Math.min(0, Math.max(amount.getBoundingClientRect().top - top - 10,
        inputs.price.number.getBoundingClientRect().bottom - bottom + 10));
      if (by < -1) (pane || window).scrollBy({top: Math.floor(by), behavior: 'instant'});
    });
  });

  function priceError() {
    if (!priceDraft) return 'Укажите стоимость в ' + state.currency + '.';
    if (priceDraft.limit === undefined) return 'Введите цену целым числом в ' + state.currency + '.';
    return 'Укажите цену ' + (priceDraft.low ? 'от ' : 'до ') +
      number.format(priceDraft.limit) + ' ' + state.currency + '.';
  }

  function editPrice(input) {
    const value = input.valueAsNumber;
    const [min, max] = inputLimits().price;
    const low = value < min;
    const high = !programPrice && value > max;
    if (Number.isSafeInteger(value) && !low && !high) {
      setInput('price', value);
      return;
    }
    priceDraft = input.value || input.validity.badInput ? {
      text: input.value, low, limit: low ? min : high ? max : undefined,
    } : undefined;
    setInput('price', null);
  }

  function syncPriceMessage(missing) {
    const {number: input, feedback} = inputs.price;
    if (!missing) priceDraft = undefined;
    root.toggleAttribute('data-price-error', !!priceDraft);
    limitButton.hidden = priceDraft?.limit === undefined;
    if (!limitButton.hidden) {
      const amount = number.format(priceDraft.limit) + ' ' + state.currency;
      // Blur may run between pointerdown and click. Keep the currency
      // formatter's nested amount in place when the limit is unchanged.
      const label = 'Указать ' + amount + ' для расчёта';
      if (limitButton.getAttribute('aria-label') !== label) {
        limitButton.textContent = 'Указать ' + amount;
        limitButton.setAttribute('aria-label', label);
      }
    }
    const notice = root.querySelector('[data-calc-needs-price]');
    notice.textContent = priceDraft ? 'Проверьте стоимость имущества.' : 'Платежи появятся после ввода стоимости.';
    if (priceDraft) {
      feedback.textContent = priceError();
      input.setAttribute('aria-invalid', 'true');
    } else {
      input.removeAttribute('aria-invalid');
    }
    const jump = root.querySelector('[data-mobile-calc="lc-payment-results"] .calc81-mobile-estimate');
    if (jump) jump.textContent = priceDraft ? 'К цене' : 'К платежам';
    if (missing) root.removeAttribute('data-mobile-result');
  }

  function showMissingPrice() {
    const {number: field, feedback} = inputs.price;
    feedback.textContent = priceError();
    field.setAttribute('aria-invalid', 'true');
    field.focus({preventScroll: true});
    field.scrollIntoView({block: 'center'});
  }

  function keepShownCalculation() {
    if (!targetDraft) return;
    if (state.advance !== targetDraft.advance || state.term !== targetDraft.term) confirmedTarget = undefined;
    closeTargetEditor(false);
    render();
  }

  function renderRequestReview(form, selection, details) {
    const individual = !result;
    const subject = form.querySelector('[data-request-subject]');
    const subjectName = details['Имущество'] || details['Программа'].replace(/ · индивидуальные условия$/, '');
    subject.textContent = subjectName.replace(/(^|\s)в лизинг(?=\s|$|[.,])/gu,'$1в\u00a0лизинг');
    subject.hidden = subject.textContent === subjects.general;
    const priceOrigin = form.querySelector('[data-request-price-origin]');
    if (priceOrigin) {
      priceOrigin.textContent = details['Источник стоимости'] || '';
      priceOrigin.hidden = !priceOrigin.textContent;
    }
    form.querySelector('[data-request-client]').textContent = details['Клиент'];
    form.querySelector('#lc-request-review').textContent = individual
      ? (programPrice ? 'Запрос по автомобилю' : 'Запрос индивидуальных условий') : 'Расчёт в заявке';
    form.querySelector('[data-edit]').textContent = individual ? 'К параметрам' : 'К расчёту';
    const brief = form.querySelector('.av-request-brief');
    brief.textContent = details['Стоимость'] + (individual && !individualAdvance ? '' : ' · ' + details['Срок']);
    let currencyInfo = form.querySelector('[data-request-currency-note]');
    if (details['Условия расчёта'] && !currencyInfo) {
      currencyInfo = document.createElement('p');
      currencyInfo.className = 'calc81-price-origin';
      currencyInfo.setAttribute('data-request-currency-note', '');
      brief.after(currencyInfo);
    }
    if (currencyInfo) {
      currencyInfo.textContent = details['Условия расчёта'] || '';
      currencyInfo.hidden = !currencyInfo.textContent;
    }
    form.querySelector('.calc81-request-caption').parentElement.hidden = individual;
    form.querySelector('.calc81-request-table').hidden = individual;
    form.querySelector('.calc81-request-details summary').textContent = individual ? 'Подробнее о заявке' : 'Подробнее о расчёте';
    for (const row of form.querySelectorAll('[data-request-plan]')) {
      const mode = row.dataset.requestPlan;
      row.hidden = individual || (selection !== 'both' && selection !== mode);
      if (!row.hidden) row.querySelector('dd').textContent = money(result.plans[mode].first, 2);
    }
    for (const row of form.querySelectorAll('[data-request-field]')) {
      const value = details[row.dataset.requestField];
      row.hidden = !value;
      row.querySelector('dd').textContent = value || '';
    }
    form.querySelector('[data-request-currency]').textContent = state.currency;
    form.querySelector('[data-vat-breakdown]').hidden = !result;
    for (const cell of form.querySelectorAll('[data-detail-plan]')) {
      const mode = cell.dataset.detailPlan;
      cell.hidden = individual || (selection !== 'both' && selection !== mode);
      const key = cell.dataset.detailValue;
      if (!cell.hidden && key) cell.textContent = decimal.format(paymentMetric(result.plans[mode], key));
    }
  }

  function paymentMetric(plan, key) {
    return key === 'total' ? plan.total[0] : plan[key];
  }

  function money(value, precision = 0, currency = state.currency) {
    return (precision ? decimal : number).format(value) + ' ' + currency;
  }

  function residualLimit() {
    // The separate tyre calculator sets its own buyout. Keep the car quote intact.
    if (!editableResidual || subjectSelect?.value === 'housing' ||
        (subjectSelect?.value === 'tires' && !separateTyres())) return 1;
    // Keep principal positive even when the advance is 76–80%.
    return Math.min(24,99-(state.advance || 0));
  }

  function inputLimits() {
    return {
      price: programPrice || (firstDeal ? [500, 35000, 1] : [10000, 1000000, 1000]),
      advance: fixedProgramLimits?.advance || (firstDeal ? [0, 40, 1] : leaseback ? [30, 30, 1] : [20, 80, 5]),
      residual: [1,residualLimit(),1],
      term: fixedProgramLimits?.term || (firstDeal ? [12, 12, 1] : [12, 120, 6]),
    };
  }

  function syncInputs() {
    const limits = inputLimits();
    const choosingTarget = Boolean(targetDraft);
    // A fixed buyout for housing or tyres must not erase a custom vehicle buyout.
    if (editableResidual && limits.residual[1] === 1) {
      state.priorResidual ??= state.residual;
      state.residual = 1;
    } else if (state.priorResidual !== undefined) {
      state.residual = state.priorResidual;
      state.priorResidual = undefined;
    }
    const units = {price: state.currency, advance: '%', residual: '%', term: 'мес.'};
    for (const [name, field] of Object.entries(inputs)) {
      const [autoMin, max, step] = limits[name];
      const manualAdvance = individualAdvance && name === 'advance' && autoMin > 0 && autoMin < max;
      const min = manualAdvance && !choosingTarget ? 0 : autoMin;
      const lockedPrice = priceLocked && name === 'price';
      const acceptsIndividualPrice = programPrice && name === 'price';
      const requested = state[name];
      const priceMissing = priceCanBeBlank && name === 'price' && requested === null;
      if (!priceMissing) state[name] = Math.max(min, acceptsIndividualPrice ? requested : Math.min(max, requested));
      field.number.min = min;
      if (!acceptsIndividualPrice) field.number.max = max;
      field.number.readOnly = min === max || lockedPrice || paymentLocked;
      if (!priceMissing || !priceDraft) field.number.value = state[name];
      else if (field.number.value !== priceDraft.text) field.number.value = priceDraft.text;
      const sliderValue = Math.min(max, state[name] ?? min);
      // The slider must be able to represent every whole amount in the input.
      Object.assign(field.range, {min, max, step: 1, value: sliderValue,
        hidden: field.number.readOnly || priceMissing || state[name] > max});
      field.range.setAttribute('aria-valuetext', number.format(sliderValue) + ' ' + units[name]);
      field.range.style.setProperty('--filled', (min === max ? 0 : (sliderValue - min) / (max - min) * 100) + '%');
      field.unit.textContent = units[name];
      field.limits.textContent = lockedPrice ? 'Стоимость зафиксирована' : min === max ? 'Фиксированное значение программы'
        : number.format(min) + ' — ' + number.format(max) + ' ' + units[name];
      if (name === 'residual' && max !== 1 && max < 24)
        field.limits.textContent += ' при авансе ' + state.advance + '%';
      if (manualAdvance && min < autoMin) {
        field.limits.textContent = 'До ' + autoMin + '% — по запросу, от ' + autoMin + ' до ' + max + '% — онлайн';
      }
      field.feedback.textContent = requested === state[name] ? '' :
        (requested < min ? 'Значение ниже минимума. ' : 'Значение выше максимума. ') +
        'Для расчёта использовано ' + number.format(state[name]) + ' ' + units[name] + '.';
    }
    if (targetPanel) {
      for (const control of [asset, subjectSelect, ...root.querySelectorAll('input[name="currency"]')]) {
        if (!control) continue;
        if (paymentLocked && !control.disabled) {
          control.disabled = true;
          control.dataset.lockedByPayment = '';
        } else if (!paymentLocked && control.hasAttribute('data-locked-by-payment')) {
          control.disabled = false;
          delete control.dataset.lockedByPayment;
        }
      }
      root.toggleAttribute('data-payment-locked', paymentLocked);
      lockHint.hidden = !paymentLocked;
      const different = scheduleMode.querySelector('input[value="diff"]');
      if (different) different.disabled = paymentLocked || firstDeal;
      const unlockLabel = 'Снять фиксацию стоимости и платежа';
      priceUnlock.setAttribute('aria-label', paymentLocked ? unlockLabel : 'Разблокировать стоимость имущества');
      targetOpen.title = paymentLocked ? unlockLabel : 'Подобрать по платежу';
      targetOpen.querySelector('[data-target-label]').textContent = targetOpen.title;
      targetOpen.setAttribute('aria-controls', paymentLocked ? 'lc-price-confirm' : 'lc-target-payment');
      targetOpen.querySelector('.calc81-pencil').hidden = paymentLocked;
      targetOpen.querySelector('[data-payment-lock]').hidden = !paymentLocked;
      compactResult.querySelector('[data-payment-note]').hidden = !paymentLocked;
      root.querySelectorAll('input[name="client"]').forEach(input => { input.disabled = choosingTarget || paymentLocked; });
    }
    syncTypes?.();
    if (approval) approval.hidden = state.term < 60;
    if (currencySelect) {
      currencySelect.hidden = separateTyres();
      currencySelect.disabled = priceLocked || paymentLocked || currencySelect.options.length === 1;
      window.av81Choice?.(currencySelect);
    }
    if (priceUnlock) {
      priceUnlock.hidden = !priceLocked;
      if (!priceLocked) showPriceConfirmation(false);
    }
  }

  function cents(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

// Confirmed against the published legal-entity, BYN, real-estate schedules.
// Other asset/currency/client combinations retain the existing calculation.
function calculateConfirmedLeaseback(parameters, firstPaymentMode, assetValue) {
  const {price, advance, term, client, currency} = parameters;
  if (client !== 'legal' || currency !== 'BYN' || assetValue !== 'realty' ||
      advance !== 30 || (parameters.residual ?? 1) !== 1 ||
      !Number.isSafeInteger(price) || price < 10000 || price > 1000000 ||
      !Number.isInteger(term) || term < 12 || term > 120) return null;

  const roundRatio = (a, b) => (2n * a + b) / (2n * b);
  const moneyValue = value => Number(value) / 100;
  const priceCents = BigInt(price) * 100n;
  const deposit = priceCents * 3n / 10n;
  const buyout = priceCents / 100n;
  const financed = priceCents - deposit;
  const principalTotal = financed - buyout;
  const n = BigInt(term);
  // Monthly reward including VAT, using the published term bands.
  const numerator = term <= 24 ? 52n : term <= 36 ? 55n : 58n;
  const denominator = 2000n;
  const factor = (denominator + numerator) ** n;
  const baseFactor = denominator ** n;
  const annuity = roundRatio((financed * factor - buyout * baseFactor) * numerator,
    denominator * (factor - baseFactor));
  const reward = balance => roundRatio(balance * numerator, denominator);
  if (firstPaymentMode) {
    return moneyValue(firstPaymentMode === 'annuity'
      ? annuity : roundRatio(principalTotal, n) + reward(financed));
  }

  const plans = {};
  for (const mode of ['annuity', 'diff']) {
    let balance = financed;
    const sum = [0n, 0n, 0n, 0n, 0n, 0n];
    const rows = [];
    function add(name, offset, items, extra = false) {
      items.forEach((value, i) => { sum[i] += value; });
      rows.push({name, offset, items: items.map(moneyValue), ...(extra ? {type: 'extra'} : {})});
    }
    add('Задаток (аванс)', 1, [deposit, 0n, 0n, 0n, 0n, 0n], true);
    for (let month = 1; month <= term; month++) {
      const i = BigInt(month);
      const gross = reward(balance);
      const net = roundRatio(gross * 5n, 6n);
      const vat = gross - net;
      const principal = month === term ? balance - buyout
        : mode === 'annuity' ? annuity - gross
        : roundRatio(principalTotal * i, n) - roundRatio(principalTotal * (i - 1n), n);
      add('Платёж № ' + month, month + 1, [principal + gross, vat, principal, 0n, net, vat]);
      balance -= principal;
    }
    add('Выкуп', term + 2, [buyout, 0n, buyout, 0n, 0n, 0n], true);
    const total = sum.map(moneyValue);
    plans[mode] = {first: rows[1].items[0], last: rows[term].items[0], rows, total, vat: total[1]};
  }
  return {plans, buyout: moneyValue(buyout), base: moneyValue(financed),
    deposit: moneyValue(deposit), includesVat: true, housing: false};
}

// Housing schedule uses the same cent-by-cent settlement as the published
// housing calculator. Unsupported inputs retain the existing fallback.
function calculateConfirmedHousing(parameters, annualRate, firstPaymentMode) {
  const {price, advance, term, client} = parameters;
  const residual = parameters.residual ?? 1;
  if (!Number.isSafeInteger(price) || price < 10000 || price > 1000000 ||
      !Number.isInteger(term) || term < 12 || term > 120 ||
      !['physical', 'legal'].includes(client) ||
      !Number.isFinite(advance) || advance < 0 || advance > 99 ||
      !Number.isFinite(residual) || residual < 0 || residual > 99 ||
      advance + residual > 100 || !Number.isFinite(annualRate) || annualRate < 0 || annualRate > 1000 ||
      (firstPaymentMode && !['annuity', 'diff'].includes(firstPaymentMode))) return null;

  const roundRatio = (n, d) => (2n * n + d) / (2n * d);
  const fraction = value => {
    const [mantissa, exponent = '0'] = String(value).toLowerCase().split('e');
    const parts = mantissa.split('.');
    const scale = (parts[1] || '').length - Number(exponent);
    const digits = BigInt(parts.join(''));
    return scale >= 0 ? [digits, 10n ** BigInt(scale)] : [digits * 10n ** BigInt(-scale), 1n];
  };
  const moneyValue = value => Number(value) / 100;
  const priceCents = BigInt(price) * 100n;
  const advanceRatio = fraction(advance);
  const residualRatio = fraction(residual);
  const deposit = roundRatio(priceCents * advanceRatio[0], 100n * advanceRatio[1]);
  const buyout = roundRatio(priceCents * residualRatio[0], 100n * residualRatio[1]);
  const financed = priceCents - deposit - buyout;
  const vatPercent = client === 'legal' ? 20n : 0n;
  const [rateNum, rateDen] = fraction(annualRate);
  const vatDen = 100n, vatNum = vatDen + vatPercent;
  let numerator = rateNum * vatNum, denominator = rateDen * 120000n;
  let x = numerator, y = denominator;
  while (y) [x, y] = [y, x % y];
  if (x) { numerator /= x; denominator /= x; }
  const n = BigInt(term);
  const q = (denominator + numerator) ** n, p = denominator ** n;
  const annuity = numerator ? roundRatio(financed * numerator * q, denominator * (q - p))
                           : roundRatio(financed, n);
  const interest = balance => roundRatio(balance * numerator, denominator);
  if (firstPaymentMode) {
    const reward = interest(financed);
    let principal = firstPaymentMode === 'annuity'
      ? (annuity > reward ? annuity - reward : 0n)
      : roundRatio(financed, n);
    if (principal > financed) principal = financed;
    return moneyValue(principal + reward);
  }

  const plans = {};
  for (const mode of ['annuity', 'diff']) {
    let balance = financed;
    const sum = [0n, 0n, 0n, 0n, 0n, 0n];
    const rows = [];
    const add = (name, offset, amounts, extra = false) => {
      amounts.forEach((amount, i) => { sum[i] += amount; });
      rows.push({name, offset, items: amounts.map(moneyValue), ...(extra ? {type: 'extra'} : {})});
    };
    add('Задаток (аванс)', 1, [deposit, 0n, 0n, 0n, 0n, 0n], true);
    for (let month = 1; month <= term; month++) {
      const i = BigInt(month);
      const gross = interest(balance);
      let principal = mode === 'annuity'
        ? (annuity > gross ? annuity - gross : 0n)
        : roundRatio(financed * i, n) - roundRatio(financed * (i - 1n), n);
      if (month === term || principal > balance) principal = balance;
      const net = roundRatio(gross * vatDen, vatNum);
      const vat = gross - net;
      add('Платёж № ' + month, month + 1, [principal + gross, vat, principal, 0n, net, vat]);
      balance -= principal;
    }
    add('Выкуп', term + 2, [buyout, 0n, buyout, 0n, 0n, 0n], true);
    const total = sum.map(moneyValue);
    plans[mode] = {first: rows[1].items[0], last: rows[term].items[0], rows, total, vat: total[1]};
  }
  return {plans, buyout: moneyValue(buyout), base: moneyValue(financed),
    deposit: moneyValue(deposit), includesVat: vatPercent > 0n, housing: true};
}

  function calculate(parameters = state, firstPaymentMode) {
    const matched = leaseback ? calculateConfirmedLeaseback(parameters, firstPaymentMode, asset?.value) : null;
    if (matched !== null) return matched;
    const {price, advance, term, client, currency} = parameters;
    const deposit = cents(price * advance / 100);
    const buyout = firstDeal ? 1.2 : cents(price * (parameters.residual ?? 1) / 100);
    const base = cents(price - deposit - buyout);
    const housing = residential || (program === 'general' &&
      subjectSelect?.value === 'housing');
    const vatRate = client === 'legal' ? 0.2 : 0;
    const rateKey = client === 'physical' ? client : currency;
    const [shortRate, longRate] = leasebackRates[rateKey];
    const annualRate = leaseback
      ? shortRate + (longRate - shortRate) * (Math.min(term, 60) - 12) / 48
      : rates[rateKey][term <= 12 ? 0 : 1];
    if (housing && !leaseback && !firstDeal) {
      const matchedHousing = calculateConfirmedHousing(parameters, annualRate, firstPaymentMode);
      if (matchedHousing !== null) return matchedHousing;
    }
    const rate = annualRate * (1 + vatRate) / 1200;
    const residual = leaseback ? buyout : 0;
    const factor = Math.pow(1 + rate, term);
    const equalPayment = firstDeal ? base / term + 1.2 : base * rate * factor / (factor - 1) + residual * rate;

    function installment(remaining, month, mode) {
      const reward = firstDeal ? 1.2 : cents((remaining + residual) * rate);
      const scheduledPrincipal = mode === 'annuity'
        ? cents(equalPayment - reward)
        : cents(base * month / term) - cents(base * (month - 1) / term);
      const principal = month === term ? remaining : Math.min(remaining, cents(scheduledPrincipal));
      return {reward, principal};
    }

    if (firstPaymentMode) {
      const {reward, principal} = installment(base, 1, firstPaymentMode);
      return cents(principal + reward);
    }

    const plans = {};
    for (const mode of firstDeal ? ['annuity'] : ['annuity', 'diff']) {
      let remaining = base;
      const months = [];
      for (let month = 1; month <= term; month++) {
        const {reward, principal} = installment(remaining, month, mode);
        const vat = cents(reward * vatRate / (1 + vatRate));
        months.push({name: 'Платёж № ' + month, offset: month + 1, items: [
          cents(principal + reward), vat, principal, 0, cents(reward - vat), vat,
        ]});
        remaining = cents(remaining - principal);
      }
      const rows = [
        {name: 'Задаток (аванс)', offset: 1, items: [deposit, 0, 0, 0, 0, 0], type: 'extra'},
        ...months,
        {name: 'Выкуп', offset: term + 2, items: [buyout, 0, buyout, 0, 0, 0], type: 'extra'},
      ];
      const total = rows.reduce((sum, row) => sum.map((value, index) => cents(value + row.items[index])), [0, 0, 0, 0, 0, 0]);
      plans[mode] = {first: months[0].items[0], last: months.at(-1).items[0], rows, total, vat: total[1]};
    }
    return {plans, buyout, base: base + residual, deposit, includesVat: vatRate > 0, housing};
  }

  function selectedResultMode() {
    return resultMode?.querySelector('input:checked')?.value || 'annuity';
  }

  function requestMode(viewedMode) {
    return comparison?.hidden === false ? 'both' : viewedMode;
  }

  function canEditTarget() {
    return Boolean(result) && selectedResultMode() === 'annuity' && comparison?.hidden !== false;
  }

  function chooseParameters(amount) {
    const {advance: [minAdvance, maxAdvance], term: [minTerm, maxTerm]} = inputLimits();
    const parameters = {...state};
    let best;
    let minimum;
    for (let advance = minAdvance; advance <= Math.min(maxAdvance,99-state.residual); advance++) {
      parameters.advance = advance;
      for (let term = minTerm; term <= maxTerm; term++) {
        parameters.term = term;
        const payment = calculate(parameters, 'annuity');
        if (!minimum || payment < minimum.payment) minimum = {advance, term, payment};
        const movement = Math.abs(advance - state.advance) + Math.abs(term - state.term);
        if (payment <= amount && (!best || payment > best.payment || (payment === best.payment && movement < best.movement))) {
          best = {advance, term, payment, movement};
        }
      }
    }
    return {match: best, minimum: minimum.payment};
  }

  function readTargetAmount() {
    const value = targetField.value.replace(/\s/g, '').replace(',', '.');
    return /^\d{1,9}(?:\.\d{1,2})?$/.test(value) && Number(value) > 0 ? Number(value) : undefined;
  }

  function showPriceConfirmation(open) {
    if (!priceConfirm) return;
    priceConfirm.hidden = !open;
    priceUnlock.setAttribute('aria-expanded', String(open && unlockSource === priceUnlock));
    if (paymentLocked) targetOpen.setAttribute('aria-expanded', String(open && unlockSource === targetOpen));
    if (!open && priceConfirm.parentElement !== confirmHome) confirmHome.insertBefore(priceConfirm, confirmNext);
  }

  function closeTargetEditor(restore) {
    if (restore) {
      state.advance = targetDraft.advance;
      state.term = targetDraft.term;
      state.residual = targetDraft.residual;
      priceLocked = targetDraft.priceLocked;
    }
    targetDraft = undefined;
    targetPanel.hidden = true;
    targetField.removeAttribute('aria-invalid');
    showPriceConfirmation(false);
  }

  function finishTarget(restore) {
    closeTargetEditor(restore);
    render();
    targetOpen.focus({preventScroll: true});
    if (window.matchMedia('(max-width: 760px)').matches) {
      compactResult.querySelector('#lc-payment-results').scrollIntoView({block: 'start'});
    }
  }

  function targetHint() {
    const {advance: [minAdvance, maxAdvance], term: [minTerm, maxTerm]} = inputLimits();
    if (minTerm === maxTerm) return 'Подберём аванс. Срок — ' + minTerm + ' мес.';
    if (minAdvance === maxAdvance) return 'Подберём срок. Аванс — ' + minAdvance + '%.';
    return 'Подберём аванс и срок. Стоимость имущества зафиксирована.';
  }

  function paymentDate(offset) {
    const now = new Date();
    const lastDay = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0).getDate();
    return dateFormat.format(new Date(now.getFullYear(), now.getMonth() + offset, Math.min(now.getDate(), lastDay)));
  }

  function renderCompactResult() {
    if (!compactResult || !result) return;
    const mode = selectedResultMode();
    const plan = result.plans[mode];
    const caption = mode === 'diff' ? 'Первый платёж' : 'Ежемесячный платёж';
    const payment = money(plan.first, 2);
    root.querySelectorAll('[data-result-payment]').forEach(field => { field.textContent = decimal.format(plan.first); });
    root.querySelectorAll('[data-result-unit]').forEach(field => { field.textContent = state.currency; });
    const forWhom = root.hasAttribute('data-show-client')
      ? (state.client === 'legal' ? 'Для бизнеса и ИП' : 'Для себя') : '';
    root.querySelectorAll('[data-result-caption]').forEach(field => {
      field.textContent = forWhom ? forWhom + ' · ' + (mode === 'diff' ? 'первый платёж' : 'в месяц') : caption;
    });
    const comparisonLabel = root.querySelector('[data-mobile-comparison] .calc81-estimate-label');
    if (comparisonLabel && forWhom) {
      let badge = comparisonLabel.querySelector('[data-comparison-client]');
      if (!badge) {
        badge = document.createElement('span');
        badge.setAttribute('data-comparison-client','');
        comparisonLabel.prepend(badge);
      }
      badge.textContent = forWhom + ' · ';
    }
    const liveResult = compactResult.querySelector('[data-result-live]');
    let mobileSubject = compactResult.querySelector('[data-mobile-subject]');
    if (!mobileSubject && objectContext) {
      mobileSubject = document.createElement('p');
      mobileSubject.className = 'calc81-mobile-subject';
      mobileSubject.setAttribute('data-mobile-subject', '');
      compactResult.querySelector('.calc81-result-header').after(mobileSubject);
    }
    if (mobileSubject) {
      const subject = subjectSelect && subjectSelect.selectedOptions[0].textContent;
      const source = objectContext && priceSourceText();
      mobileSubject.textContent = [subject, money(state.price), source].filter(Boolean).join(' · ');
    }
    const announcement = comparison?.hidden === false
      ? 'Первый платёж. Равные: ' + money(result.plans.annuity.first, 2)
        + '. Убывающие: ' + money(result.plans.diff.first, 2)
      : caption + ' ' + payment;
    if (liveResult && liveResult.textContent !== announcement) liveResult.textContent = announcement;
    const finalPayment = compactResult.querySelector('[data-result-last]');
    finalPayment.hidden = mode !== 'diff' && cents(plan.first) === cents(plan.last);
    finalPayment.querySelector('dd').textContent = money(plan.last, 2);
    compactResult.querySelector('[data-result-deposit]').textContent = money(result.deposit, 2);
    compactResult.querySelector('[data-result-advance]').textContent = state.advance + '%';
    compactResult.querySelector('[data-result-term]').textContent = state.term + ' мес.';
    compactResult.querySelector('[data-result-total]').textContent = money(plan.total[0], 2);
    const vatRow = compactResult.querySelector('.calc81-summary [data-vat-breakdown]');
    vatRow.hidden = false;
    vatRow.querySelector('dd').textContent = money(plan.vat, 2);
    const vatHelp = compactResult.querySelector('[data-vat-explanation]');
    if (vatHelp) {
      if (result.includesVat) {
        vatHelp.textContent = 'НДС на вознаграждение уже включён в платежи. Организация с правом на вычет может уменьшить НДС к уплате при наличии подтверждающих документов. ИП в Беларуси относит входной НДС на стоимость покупки. ' + (leaseback ? 'НДС в стоимости вашего имущества уточните по документам.' : 'НДС в цене имущества смотрите в документах продавца.');
      } else {
        vatHelp.textContent = 'Расчёт учитывает льготу по НДС на вознаграждение при лизинге с выкупом для граждан Беларуси и лиц с видом на жительство в Беларуси. Цена имущества может включать НДС продавца.';
      }
    }
    compactResult.querySelector('[data-schedule]').dataset.schedule = mode;
    application.selectSchedule(requestMode(mode));
    const choosingTarget = Boolean(targetDraft);
    const comparing = comparison?.hidden === false;
    const editable = canEditTarget();
    const savedAmount = editable ? confirmedTarget : undefined;
    targetOpen.hidden = choosingTarget || !editable;
    targetOpen.setAttribute('aria-expanded', String(choosingTarget));
    readonlyPayment.hidden = choosingTarget || comparing;
    amountBlock.hidden = comparing;
    const heading = compactResult.querySelector('#lc-payment-results');
    const headingText = comparing ? 'Сравнение платежей' : 'Платежи по лизингу';
    if (heading.textContent !== headingText) heading.textContent = headingText;
    if (choosingTarget) {
      if (!targetDraft.edited) targetField.value = decimal.format(savedAmount ?? plan.first);
      if (targetField.getAttribute('aria-invalid') !== 'true') {
        const hint = targetHint();
        if (targetMessage.textContent !== hint) targetMessage.textContent = hint;
      }
    }
    if (comparing) {
      comparison.querySelector('[data-vat-breakdown]').hidden = false;
      comparison.querySelector('[data-compare-currency]').textContent = state.currency;
      for (const cell of comparison.querySelectorAll('[data-compare-plan]')) {
        cell.textContent = decimal.format(paymentMetric(result.plans[cell.dataset.comparePlan], cell.dataset.compareValue));
      }
      const difference = cents(result.plans.diff.first - result.plans.annuity.first);
      comparison.querySelector('[data-compare-difference]').textContent = difference === 0 ? 'Первый платёж одинаковый.'
        : 'Первый платёж больше на ' + money(Math.abs(difference), 2) +
          (difference > 0 ? ' при убывающих платежах.' : ' при равных платежах.');
      const totalDifference = cents(result.plans.diff.total[0] - result.plans.annuity.total[0]);
      comparison.querySelector('[data-compare-total-difference]').textContent =
        totalDifference === 0 ? 'Итоги совпадают.'
          : 'За весь срок на ' + money(Math.abs(totalDifference), 2) + ' меньше ' +
            (totalDifference > 0 ? 'при равных платежах.' : 'при убывающих платежах.');
    }
  }

  function renderSchedule() {
    const mode = scheduleMode.querySelector('input:checked').value;
    application.selectSchedule(requestMode(mode));
    const plan = result.plans[mode];
    const summary = dialog.querySelector('#lc-schedule-summary');
    if (compactSchedule) {
      const subject = subjectSelect ? subjectSelect.selectedOptions[0].textContent + ' · ' : '';
      const priceSource = priceSourceText();
      summary.textContent = [subject + state.term + ' мес.', state.currency, priceSource].filter(Boolean).join(' · ');
      const printSubject = subjectSelect ? catalogueSubject : root.dataset.subject || subjects[program];
      dialog.dataset.planContext = [printSubject, state.client === 'physical'
        ? 'Физическое лицо' : 'Юридическое лицо или ИП'].filter(Boolean).join(' · ');
      dialog.querySelector('[data-apply-schedule]').textContent = root.querySelector('[data-apply][data-draft]') ? 'Обсудить расчёт' : requestMode(mode) === 'both'
        ? 'Оставить заявку с двумя графиками' : 'Оставить заявку с графиком';
      const metrics = {
        deposit: result.deposit, buyout: result.buyout, total: plan.total[0],
        price: state.price, first: plan.first, last: plan.last,
      };
      for (const [name, value] of Object.entries(metrics)) {
        const field = dialog.querySelector(`[data-schedule-${name}]`);
        if (field) field.textContent = decimal.format(value);
      }
    } else {
      const title = mode === 'annuity' ? 'Аннуитетный график платежей' : 'Дифференцированный график платежей';
      dialog.querySelector('#lc-schedule-title').textContent = firstDeal ? 'График платежей первой сделки' : title;
      summary.textContent = state.term + ' мес. · Аванс ' + money(result.deposit) + ' · Выкуп ' + money(result.buyout,2)
        + ' · Всего ' + money(plan.total[0], 2);
    }
    // The asset price may contain seller VAT; its amount is not an input.
    const table = scheduleScroll.querySelector('table');
    table.classList.add('lc81-tax-clarified');
    table.querySelectorAll('colgroup').forEach(group => group.remove());
    table.insertAdjacentHTML('afterbegin', "<colgroup><col class=\"lc81-col-payment\"><col class=\"lc81-col-date\"></colgroup><colgroup><col class=\"lc81-col-money\"><col class=\"lc81-col-money\"><col class=\"lc81-col-money\"><col class=\"lc81-col-money\"></colgroup>");
    table.querySelector('thead').innerHTML = "<tr><th scope=\"col\">Платёж</th><th scope=\"col\">Дата</th><th scope=\"col\">Сумма платежа</th><th scope=\"col\">Возмещение стоимости</th><th scope=\"col\">Вознаграждение</th><th scope=\"col\">НДС в вознаграждении</th></tr>";
    let taxNote = dialog.querySelector('.lc81-schedule-tax-note');
    if (!taxNote) {
      taxNote = document.createElement('p');
      taxNote.className = 'lc81-schedule-tax-note';
      (dialog.querySelector('.lc81-schedule-head') || dialog).append(taxNote);
    }
    taxNote.textContent = leaseback ? 'НДС в стоимости вашего имущества уточните по документам.' : state.client === 'physical' ? "НДС в цене уточните у продавца. Льгота по НДС на вознаграждение действует при выполнении её условий." : "НДС в цене имущества отдельно не рассчитан. Уточните его у продавца.";
    const components = row => {
      if (row.type === 'extra' && row.name === 'Задаток (аванс)') {
        return [row.items[0], null, null, null];
      }
      return [row.items[0], row.items[2], cents(row.items[4] + row.items[5]), row.items[5]];
    };
    const amountCells = row => components(row).map(amount =>
      '<td>' + (amount === null ? '—' : decimal.format(amount) +
        ' <span class="lc-table-unit">' + state.currency + '</span>') + '</td>'
    ).join('');
    scheduleScroll.querySelector('tbody').innerHTML = plan.rows.map(row =>
      '<tr class="' + (row.type || '') + '"><th scope="row">' + row.name +
      '</th><td>' + paymentDate(row.offset) + '</td>' + amountCells(row) + '</tr>'
    ).join('');
    scheduleScroll.querySelector('tfoot').innerHTML = '<tr><th scope="row" colspan="2">Итого</th>' +
      amountCells({items: plan.total, type: 'total'}) + '</tr>';
    scheduleScroll.scrollTop = 0;
    const list = paymentList.querySelector('ul');
    if (compactSchedule) list.setAttribute('aria-label', 'Платежи в ' + state.currency);
    list.innerHTML = [...plan.rows, {name: 'Итого', items: plan.total, type: 'total'}].map(row => {
      const date = row.offset ? paymentDate(row.offset) : '';
      const heading = compactSchedule
        ? `<span class="lc81-row-name">${row.name}</span><span class="lc81-row-date">${date}</span>`
          + `<strong class="lc81-row-amount">${decimal.format(row.items[0])}</strong>`
        : '<span>' + row.name + (date ? '<time>' + date + '</time>' : '') + '</span><strong>' + money(row.items[0], 2) + '</strong>';
      const labels = ['Возмещение стоимости', 'Вознаграждение', 'НДС в вознаграждении'];
      const values = components(row).slice(1);
      const details = values.every(value => value === null)
        ? '<div><dt>Авансовый платёж</dt><dd>' + money(row.items[0], 2) + '</dd></div>'
        : values.map((amount, index) => '<div><dt>' + labels[index] + '</dt><dd>' +
          money(amount, 2) + '</dd></div>').join('');
      return `<li data-payment-kind="${row.type || 'monthly'}"><details><summary>${heading}</summary><dl>${details}</dl></details></li>`;
    }).join('');
    paymentList.scrollTop = 0;
  }

  const tyrePanel = root.querySelector('.calc81-tyres');
  const tyreLink = tyrePanel?.querySelector('a');
  const tyrePage = tyreLink?.getAttribute('href');
  function separateTyres() {
    return !!tyrePanel && subjectSelect.value === 'tires' && state.client === 'physical';
  }
  function useTyreCalculator() {
    if (!tyrePanel) return false;
    const separate = separateTyres();
    root.toggleAttribute('data-tyre-program', separate);
    tyrePanel.hidden = !separate;
    if (!separate) return false;
    const params = new URLSearchParams();
    if (state.currency === 'BYN' && state.price > 0 && objectPriceOrigin !== 'example') {
      params.set('price', state.price);
      params.set('term', state.term);
      // The destination owns the allowed percentages. Missing means a new 0% quote.
      params.set('advance', state.advance);
    }
    tyreLink.setAttribute('href', tyrePage + (params.size ? '?' + params : ''));
    return true;
  }

  function render() {
    root.dataset.calcAudience = state.client;
    if (contractCurrencyNote) contractCurrencyNote.hidden = !isCurrencyEstimate();
    if (scheduleCurrencyNote) scheduleCurrencyNote.hidden = !isCurrencyEstimate();
    if (priceLocked && !paymentLocked && !canEditTarget()) {
      if (targetDraft && (selectedResultMode() !== 'annuity' || comparison?.hidden === false)) {
        closeTargetEditor(false);
        confirmedTarget = undefined;
      }
      if (!targetDraft) priceLocked = false;
    }
    syncInputs();
    if (objectContext && subjectSelect) {
      root.querySelector('[data-calc-object-name]').hidden = !catalogueSubject;
    }
    if (useTyreCalculator()) {
      result = null;
      markExamples();
      rememberCalculation();
      return;
    }
    const missingPrice = priceCanBeBlank && state.price === null;
    const exampleNote = root.querySelector('[data-calc-example-price]');
    if (exampleNote) {
      if (!exampleNote.dataset.defaultText) exampleNote.dataset.defaultText = exampleNote.textContent;
      const seller = isOffer() && priceSourceText();
      const hint = root.querySelector('.calc81-example-hint');
      if (seller) exampleNote.dataset.offerLabel = seller;
      else delete exampleNote.dataset.offerLabel;
      const selectedExample = modelContext && state.example && priceSourceText();
      exampleNote.textContent = seller || selectedExample || exampleNote.dataset.defaultText;
      if (hint) hint.textContent = seller || hint.dataset.defaultText;
      exampleNote.hidden = missingPrice || (objectPriceOrigin !== 'example' && !isOffer()) || objectContext;
    }
    if (!missingPrice) inputs.price.number.removeAttribute('aria-invalid');
    if (formattedPrice) formattedPrice.textContent = missingPrice ? '' : number.format(state.price);
    if (priceCanBeBlank) {
      syncPriceMessage(missingPrice);
      root.toggleAttribute('data-object-price-missing', missingPrice);
      root.querySelector('[data-calc-needs-price]').hidden = !missingPrice;
    }
    if (objectContext) {
      objectPriceNote.textContent = missingPrice ? 'Введите цену из предложения продавца.' : priceSourceText() || '';
      objectPriceNote.hidden = !!priceDraft || !objectPriceNote.textContent;
    }
    const requestedAdvance = individualAdvance && state.advance < inputLimits().advance[0];
    const individual = !missingPrice && (requestedAdvance || Boolean(programPrice && state.price > programPrice[1]));
    if (programPrice || individualAdvance) {
      individualInfo.textContent = requestedAdvance
        ? 'Для аванса ' + state.advance + '% специалист уточнит условия по вашему объекту.'
        : 'Специалист рассчитает платежи для выбранного автомобиля.';
      root.toggleAttribute('data-individual-price', individual);
      individualInfo.hidden = !individual;
      const label = requestButton.hasAttribute('data-draft') ? (individual ? 'Уточнить условия' : 'Обсудить расчёт') : individual ? 'Запросить условия' : 'Оставить заявку';
      if (requestButton.textContent !== label) requestButton.textContent = label;
      if (individual) {
        const heading = compactResult.querySelector('#lc-payment-results');
        if (heading.textContent !== 'Индивидуальные условия') heading.textContent = 'Индивидуальные условия';
      }
    }
    result = individual || missingPrice ? null : calculate();
    for (const note of root.querySelectorAll('[data-first-example]')) {
      note.textContent = 'Цена ' + money(state.price) + ' · аванс ' + state.advance + '%';
    }
    if (result) {
      for (const [mode, plan] of Object.entries(result.plans)) {
        const field = root.querySelector('[data-payment="' + mode + '"]');
        if (field) field.textContent = money(plan.first, firstDeal ? 2 : 0);
        const first = root.querySelector('[data-first="' + mode + '"]');
        if (first) {
          first.textContent = money(plan.first);
          root.querySelector('[data-last="' + mode + '"]').textContent = money(plan.last);
        }
      }
      const financed = root.querySelector('#lc-financed');
      if (financed) financed.textContent = money(result.base, firstDeal ? 2 : 0);
      const financingEstimate = root.querySelector('[data-financing-estimate]');
      if (financingEstimate) financingEstimate.textContent = financed.textContent;
      root.querySelector('#lc-buyout').textContent = money(result.buyout,2);
      renderCompactResult();
    }
    markExamples();
    if (dialog.open && result) renderSchedule();
    application.refresh();
    rememberCalculation();
  }

  function markExamples() {
    const list = examplesForClient();
    for (const button of root.querySelectorAll('[data-scenario]')) {
      const [, price, advance, term, mode, category] = list[Number(button.dataset.scenario)];
      const scenarioAsset = asset && program === 'general' ? generalAssets[Number(button.dataset.scenario)] : null;
      button.disabled = priceLocked || (scenarioAsset === 'equipment' && state.client === 'physical');
      const categoryMatches = !category || category === state.example?.category;
      const selected = categoryMatches && (!scenarioAsset || asset.value === scenarioAsset) && (!mode || mode === selectedResultMode())
        && state.residual === 1 && price === state.price && advance === state.advance && term === state.term && state.currency === 'BYN';
      button.setAttribute('aria-pressed', selected);
    }
  }

  function setFields(price, advance, term) {
    confirmedTarget = undefined;
    Object.assign(state, {price, advance, term, residual:1, priorResidual:undefined});
    render();
  }

  function resetCurrency() {
    state.currency = 'BYN';
    if (currencySelect) currencySelect.value = 'BYN';
    const byn = root.querySelector('input[name="currency"][value="BYN"]');
    if (byn) byn.checked = true;
  }

  function currencyAvailable(code) {
    return Array.from(currencySelect.options).some(option => option.value === code && !option.disabled && !option.hidden);
  }

  function selectClient() {
    if (currencySelect && !currencyAvailable(state.currency)) resetCurrency();
    if (!asset) return;
    for (const option of asset.querySelectorAll('[data-business]')) {
      option.disabled = state.client === 'physical';
      if (option.disabled && option.selected) asset.value = 'realty';
    }
  }

  function setInput(name, value) {
    if (name === 'price' && value !== null) priceDraft = undefined;
    if (!targetDraft && value !== state[name]) confirmedTarget = undefined;
    if (name === 'price' && value !== null) inputs.price.number.removeAttribute('aria-invalid');
    if (name === 'price' && value !== state.price) objectPriceOrigin = undefined;
    state[name] = value;
    render();
  }

  for (const [name, field] of Object.entries(inputs)) {
    field.range.addEventListener('input', () => setInput(name, field.range.valueAsNumber));
    if (compactResult || name==='residual') field.number.addEventListener('input', () => {
      const value = field.number.valueAsNumber;
      if (priceCanBeBlank && name === 'price') {
        if (!field.number.readOnly) editPrice(field.number);
        return;
      }
      if (field.number.readOnly || !Number.isSafeInteger(value) || !field.number.validity.valid) return;
      setInput(name, value);
    });
    function commitNumber() {
      if (field.number.readOnly) return;
      if (priceCanBeBlank && name === 'price') {
        if (!field.number.readOnly) editPrice(field.number);
        return;
      }
      const value = field.number.valueAsNumber;
      const rounded = Math.round(value);
      if (Number.isSafeInteger(rounded)) {
        if (targetDraft && name === 'advance' && individualAdvance && rounded < inputLimits().advance[0]) {
          closeTargetEditor(false);
          confirmedTarget = undefined;
        }
        setInput(name, rounded);
      } else render();
      if (!Number.isSafeInteger(rounded)) {
        field.feedback.textContent = 'Введите число. Для расчёта сохранено ' +
          number.format(state[name]) + ' ' + field.unit.textContent + '.';
      } else if (value !== state[name] && !field.feedback.textContent) {
        field.feedback.textContent = 'Значение округлено до ' +
          number.format(state[name]) + ' ' + field.unit.textContent + '.';
      }
    }
    field.number.addEventListener('change', commitNumber);
    field.number.addEventListener('blur', () => {
      if (field.number.valueAsNumber !== state[name] && !(state[name] === null && !field.number.value)) commitNumber();
    });
  }
  asset?.addEventListener('change', render);
  subjectSelect?.addEventListener('change', () => {
    catalogueSubject = subjectSelect.value === root.dataset.subjectKind ? root.dataset.catalogueSubject : undefined;
    keepShownCalculation();
    priceLocked = false;
    confirmedTarget = undefined;
    state.example = undefined;
    render();
  });
  for (const checkbox of root.querySelectorAll('input[name="client"],input[name="currency"]')) {
    checkbox.checked = state[checkbox.name] === checkbox.value;
    checkbox.addEventListener('change', () => {
      if (targetDraft) closeTargetEditor(true);
      confirmedTarget = undefined;
      if (checkbox.name === 'currency' && isOffer() && state.currency !== checkbox.value) {
        objectPriceOrigin = undefined;
        state.price = null;
      }
      state[checkbox.name] = checkbox.value;
      selectClient();

      if (checkbox.name === 'client' && exampleProfiles) {
        state.example = undefined;
        renderExamples();
      }
      render();
    });
  }
  currencySelect?.addEventListener('change', () => {
    if (state.currency === currencySelect.value) return;
    confirmedTarget = undefined;
    if (isOffer()) {
      objectPriceOrigin = undefined;
      state.price = null;
    }
    state.currency = currencySelect.value;
    render();
  });
  function refreshResultMode() {
    if (priceLocked && !paymentLocked && !canEditTarget()) {
      render();
      return;
    }
    renderCompactResult();
    markExamples();
    application.refresh();
    rememberCalculation();
  }

  function setComparison(expanded) {
    if (paymentLocked) showPriceConfirmation(false);
    const label = expanded ? 'Свернуть сравнение' : 'Сравнить расчёты';
    comparison.hidden = !expanded;
    compareToggle.setAttribute('aria-expanded', String(expanded));
    compareToggle.setAttribute('aria-label', label);
    compareToggle.title = label;
    refreshResultMode();
  }
  resultMode?.addEventListener('change', () => {
    if (paymentLocked && selectedResultMode() !== 'annuity') {
      const selected = resultMode.querySelector('input:checked');
      resultMode.querySelector('input[value="annuity"]').checked = true;
      selected.click();
      return;
    }
    if (comparison && !comparison.hidden) setComparison(false);
    else refreshResultMode();
  });
  resultMode?.addEventListener('click', event => {
    if (event.target.matches('input:checked') && comparison && !comparison.hidden) setComparison(false);
  });
  compareToggle?.addEventListener('click', () => setComparison(comparison.hidden));
  if (targetPanel) {
    targetOpen.addEventListener('click', () => {
      if (paymentLocked || !canEditTarget()) return;
      targetDraft = {
        advance: state.advance, term: state.term, residual: state.residual, priceLocked, edited: false,
      };
      priceLocked = true;
      targetPanel.hidden = false;
      render();
      targetField.focus();
      targetField.select();
    });
    targetField.addEventListener('input', () => {
      if (!targetDraft) return;
      targetDraft.edited = true;
      targetField.removeAttribute('aria-invalid');
      renderCompactResult();
    });
    targetPanel.addEventListener('submit', event => {
      event.preventDefault();
      if (!targetDraft || !canEditTarget()) return;
      if (targetDraft.edited) {
        const amount = readTargetAmount();
        if (amount === undefined) {
          targetField.setAttribute('aria-invalid', 'true');
          targetMessage.textContent = 'Введите платёж больше нуля.';
          targetField.focus();
          return;
        }
        const {match, minimum} = chooseParameters(amount);
        if (!match) {
          targetField.setAttribute('aria-invalid', 'true');
          targetMessage.textContent = 'Минимальный платёж при этой стоимости — ' + money(minimum, 2) + '.';
          targetField.focus();
          return;
        }
        Object.assign(state, {advance: match.advance, term: match.term});
        confirmedTarget = amount;
      } else if (state.advance !== targetDraft.advance || state.term !== targetDraft.term) {
        confirmedTarget = undefined;
      }
      paymentLocked = true;
      finishTarget(false);
    });
    targetPanel.querySelector('[data-target-cancel]').addEventListener('click', () => finishTarget(true));
    root.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !targetDraft || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      finishTarget(true);
    });
    if (priceConfirm) {
      const price = inputs.price.number;
      const keepPrice = priceConfirm.querySelector('[data-price-keep]');
      keepPrice.textContent = 'Отмена';
      priceConfirm.querySelector('[data-price-confirm]').textContent = 'Разблокировать';
      const hideConfirmation = () => {
        showPriceConfirmation(false);
        unlockSource.focus();
      };
      function askUnlock(source) {
        unlockSource = source;
        priceConfirm.querySelector('p').textContent = paymentLocked
          ? 'Снять фиксацию стоимости и ежемесячного платежа?' : 'Разблокировать стоимость?';
        if (source === targetOpen) targetOpen.after(priceConfirm);
        else if (source === priceUnlock && matchMedia('(max-width: 760px)').matches) {
          const priceField = inputs.price.number.closest('[data-calc-field]');
          const advanceField = inputs.advance?.number?.closest('[data-calc-field]');
          if (advanceField && advanceField.parentElement === priceField?.parentElement) advanceField.after(priceConfirm);
          else confirmHome.insertBefore(priceConfirm, confirmNext);
        } else if (source === priceUnlock) confirmHome.insertBefore(priceConfirm, confirmNext);
        else if (resultMode?.contains(source)) resultMode.after(priceConfirm);
        else inputs.term.number.closest('[data-calc-field]').after(priceConfirm);
        showPriceConfirmation(true);
        keepPrice.focus();
      }
      price.closest('.lc-value').addEventListener('click', () => {
        if (priceLocked) askUnlock(priceUnlock);
      });
      targetOpen.addEventListener('click', () => {
        if (paymentLocked) askUnlock(targetOpen);
      });
      for (const name of fields.slice(1)) {
        const field = inputs[name].number;
        field.closest('.lc-value').addEventListener('click', () => {
          if (paymentLocked) askUnlock(field);
        });
        field.addEventListener('keydown', event => {
          if (paymentLocked && event.key === 'Enter') {
            event.preventDefault();
            askUnlock(field);
          }
        });
      }
      resultMode?.addEventListener('click', event => {
        if (paymentLocked && event.target.matches('input[value="diff"]')) {
          event.preventDefault();
          event.stopImmediatePropagation();
          askUnlock(event.target);
        }
      }, true);
      keepPrice.addEventListener('click', hideConfirmation);
      priceConfirm.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        hideConfirmation();
      });
      priceConfirm.querySelector('[data-price-confirm]').addEventListener('click', () => {
        if (targetDraft) closeTargetEditor(true);
        const source = unlockSource;
        paymentLocked = false;
        priceLocked = false;
        confirmedTarget = undefined;
        render();
        if (resultMode?.contains(source)) source.click();
        (source === priceUnlock ? price : source).focus();
      });
    }
  }
  if (currencies) selectClient();

  const scenarioList = root.querySelector('#lc-scenarios');
  const shortExamples = compactResult && {
    general: ['Авто', 'Оборудование', 'Квартира', 'Авто с пробегом'], home: ['1 комната', '2 комнаты', 'Дом'],
    personal_car: ['Легковое авто', 'С пробегом', 'Электромобиль', 'На 60 месяцев'],
    model: ['36 месяцев', '60 месяцев', '24 месяца'],
  }[program];
  function applyExample([label, price, advance, term, mode, category], index) {
    if (asset && program === 'general') asset.value = generalAssets[index];
    if (category) state.example = {category, label};
    if (subjectSelect) {
      const byCategory = {
        car: 'auto', cars: 'auto', commercial: 'transport', cargo: 'transport', special: 'transport',
        'home-flat': 'housing', 'home-house': 'housing', 'corp-housing': 'housing',
        estate: 'realty', 'personal-estate': 'realty', equipment: 'equipment', production: 'equipment', climate: 'equipment',
      };
      subjectSelect.value = byCategory[category] || ['auto', 'equipment', 'housing', 'auto'][index] || 'auto';
      catalogueSubject = subjectSelect.value === root.dataset.subjectKind ? root.dataset.catalogueSubject : undefined;
    }
    if (mode && resultMode) resultMode.querySelector(`input[value="${mode}"]`).checked = true;
    resetCurrency();
    objectPriceOrigin = 'example';
    setFields(price, advance, term);
  }
  function renderExamples() {
    if (!scenarioList) return;
    scenarioList.replaceChildren();
    for (const [index, [label, price, advance, term, mode, category]] of examplesForClient().entries()) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.scenario = index;
      const details = document.createElement('span');
      const priceLabel = money(price, 0, 'BYN');
      const terms = `${advance}% · ${term}\u00a0мес.`;
      details.textContent = compactResult ? `${priceLabel}\nАванс ${terms}` : `${priceLabel} · ${terms}`;
      button.append(exampleProfiles ? label : shortExamples?.[index] || label, details);
      if (compactResult) button.setAttribute('aria-label', `${label}. ${priceLabel}. Аванс ${terms}` + (mode ? ' ' + scheduleNames[mode] + ' платежи' : ''));
      button.addEventListener('click', () => applyExample([label, price, advance, term, mode, category], index));
      scenarioList.append(button);
    }
  }
  renderExamples();

  for (const button of root.querySelectorAll('[data-schedule]')) {
    button.addEventListener('click', () => {
      if (!result) return;
      keepShownCalculation();
      opener = button;
      scheduleMode.querySelector(`input[value="${button.dataset.schedule}"]`).checked = true;
      renderSchedule();
      dialog.showModal();
      if (compactSchedule) {
        dialog.scrollTop = 0;
        scheduleScroll.scrollTop = 0;
        paymentList.scrollTop = 0;
        dialog.querySelector('#lc-schedule-title').focus({preventScroll: true});
      }
    });
  }
  dialog.querySelector('[data-apply-schedule]').addEventListener('click', () => {
    applyFromSchedule = true;
    dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (applyFromSchedule) {
      applyFromSchedule = false;
      application.open(requestMode(scheduleMode.querySelector('input:checked').value));
    } else opener?.focus({preventScroll:true});
  });
  scheduleMode.addEventListener('change', () => {
    if (paymentLocked || firstDeal) {
      scheduleMode.querySelector('input[value="annuity"]').checked = true;
      return;
    }
    if (resultMode) {
      const mode = scheduleMode.querySelector('input:checked').value;
      resultMode.querySelector(`input[value="${mode}"]`).checked = true;
    }
    render();
  });
  // Keep only calculation parameters in the history entry. Contact details and
  // the generated letter belong to the current form, outside browser history.
  function rememberCalculation() {
    if (targetDraft) return;
    const snapshot = {
      client: state.client, currency: state.currency, price: state.price,
      advance: state.advance, term: state.term,
      asset: asset?.value, subject: subjectSelect?.value, residual:state.residual, priorResidual:state.priorResidual,
      catalogue: !!catalogueSubject, example: state.example,
      mode: selectedResultMode(), compare: comparison?.hidden === false,
      priceOrigin: objectPriceOrigin, priceLocked, paymentLocked, confirmedTarget,
    };
    const previous = history.state?.avLeasingCalculations?.[historyKey];
    if (JSON.stringify(previous) === JSON.stringify(snapshot)) return;
    try {
      history.replaceState({
        ...history.state,
        avLeasingCalculations: {...history.state?.avLeasingCalculations, [historyKey]: snapshot}
      }, '');
    } catch { /* The browser may restrict History API use in local file previews. */ }
  }

  function restoreCalculation() {
    const saved = history.state?.avLeasingCalculations?.[historyKey];
    if (!saved || !['physical', 'legal'].includes(saved.client) ||
        !Object.hasOwn(rates, saved.currency) || saved.currency === 'physical' ||
        (!Number.isSafeInteger(saved.price) && !(priceCanBeBlank && saved.price === null)) ||
        !Number.isSafeInteger(saved.advance) || !Number.isSafeInteger(saved.term)) return false;
    state.client = saved.client;
    state.currency = saved.currency;
    priceDraft = undefined;
    state.price = saved.price;
    state.advance = saved.advance;
    state.term = saved.term;
    state.residual = editableResidual && Number.isSafeInteger(saved.residual) ? saved.residual : 1;
    state.priorResidual = editableResidual && Number.isSafeInteger(saved.priorResidual) ? saved.priorResidual : undefined;
    state.example = saved.example;
    selectClient();
    for (const option of root.querySelectorAll('input[name="client"],input[name="currency"]')) {
      option.checked = option.value === state[option.name];
    }
    if (currencySelect) currencySelect.value = state.currency;
    if (asset && Array.from(asset.options).some(option => option.value === saved.asset && !option.disabled)) {
      asset.value = saved.asset;
    }
    if (subjectSelect && Array.from(subjectSelect.options).some(option => option.value === saved.subject)) {
      subjectSelect.value = saved.subject;
    }
    catalogueSubject = saved.catalogue ? root.dataset.catalogueSubject : undefined;
    objectPriceOrigin = Object.hasOwn(objectPriceOrigins, saved.priceOrigin) ? saved.priceOrigin : undefined;
    priceLocked = !!saved.priceLocked;
    paymentLocked = !!saved.paymentLocked;
    confirmedTarget = saved.confirmedTarget;

    const mode = saved.mode === 'diff' ? 'diff' : 'annuity';
    if (resultMode) resultMode.querySelector(`input[value="${mode}"]`).checked = true;
    if (comparison) {
      comparison.hidden = !saved.compare;
      const label = saved.compare ? 'Свернуть сравнение' : 'Сравнить расчёты';
      compareToggle.setAttribute('aria-expanded', String(!!saved.compare));
      compareToggle.setAttribute('aria-label', label);
      compareToggle.title = label;
    }
    renderExamples();
    render();
    return true;
  }

  // History traversal can restore native input values after pageshow. Reapply
  // the calculation after that restoration, including on a new document.
  function afterHistoryTraversal() {
    setTimeout(() => {
      if (targetDraft) {
        syncInputs();
        return;
      }
      if (!restoreCalculation()) render();
    }, 0);
  }
  window.addEventListener('pageshow', afterHistoryTraversal);
  window.addEventListener('popstate', afterHistoryTraversal);

  application.useOffer = (price, variant) => {
    if (!compactResult || ![1, 2].includes(variant) || !Number.isSafeInteger(price)) {
      return 'Для точного расчёта укажите цену с копейками в заявке.';
    }
    const [min, max] = inputLimits().price;
    if (price < min || price > max) {
      return 'Онлайн можно рассчитать от ' + number.format(min) + ' до ' + number.format(max) +
        ' BYN. Для другой суммы укажите цену в заявке.';
    }
    if (priceLocked || paymentLocked || targetDraft) {
      return 'В калькуляторе зафиксирована стоимость или платёж. Сначала снимите фиксацию в текущем расчёте.';
    }
    if (currencySelect && !currencyAvailable('BYN')) return 'Для этой программы недоступен расчёт в BYN.';
    resetCurrency();
    objectPriceOrigin = 'offer' + variant;
    confirmedTarget = undefined;
    state.price = price;
    root.removeAttribute('data-mobile-result');
    render();
    return '';
  };
  const initialExample = examplesForClient()[0];
  if (restoreCalculation()) return application;
  if (objectContext) {
    const listing = root.dataset.objectPrice.match(/^([\d ]+) (BYN|USD|EUR|RUB)$/);
    const [, , advance, term] = scenarios[0];
    if (listing && currencySelect && currencyAvailable(listing[2])) {
      objectPriceOrigin = 'listing';
      state.currency = currencySelect.value = listing[2];
      setFields(Number(listing[1].replaceAll(' ', '')), advance, term);
    } else setFields(null, advance, term);
  } else if (preferredExample && initialExample?.[0] === preferredExample) applyExample(initialExample, 0);
  else {
    objectPriceOrigin = 'example';
    setFields(...scenarios[0].slice(1));
  }
  return application;
}

(() => {
  const inlineCalculator = document.querySelector('.embedded-calc');
  const inlineParams = new URLSearchParams(location.search);
  // A direct calculator link wins. A single unambiguous search audience
  // is only a starting value. Subsequent edits belong to this history entry.
  const searchedClients = inlineParams.getAll('scope');
  const fromScope = searchedClients.length === 1
    ? new Map([['personal','physical'], ['business','legal']]).get(searchedClients[0]) : undefined;
  const clients = inlineParams.getAll('client');
  const clientParameter = inlineParams.has('av-calc') ? undefined
    : clients.length === 1 ? clients[0] : clients.length ? undefined : fromScope;
  const inlineClient = inlineCalculator?.dataset.program === 'general' && ['physical','legal'].includes(clientParameter)
    ? clientParameter : undefined;
  if (inlineCalculator?.dataset.program === 'general') inlineCalculator.dataset.showClient = '';
  const inlineApplication = inlineCalculator && initLeasingCalculator(inlineCalculator, undefined, inlineClient);
  const programmeRequest = document.querySelector('[data-programme-request]');
  if (programmeRequest && inlineApplication) {
    programmeRequest.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const price = inlineCalculator.querySelector('#lc-price');
      if (price.value !== '') inlineCalculator.setAttribute('data-mobile-result', '');
      inlineApplication.open();
    });
  }

  const drawer = document.querySelector('#leasing-calculator-panel');
  if (!drawer || typeof drawer.showModal !== 'function') return;

  const content = drawer.querySelector('.calc-drawer-content');
  const title = drawer.querySelector('#calc-drawer-title');
  const close = drawer.querySelector('button');
  const templates = new Map([...document.querySelectorAll('template[data-calculator-template]')]
    .map(template => [template.dataset.calculatorTemplate, template]));
  const mounted = new Map();
  // The same listing can be requested for a person or a company. Scope is
  // local to this destination. A direct visit never reads a previous choice.
  const field = document.querySelector('main [data-catalogue-choice] select[name="audience"]');
  const labels = new Map([['legal', 'Юридическое лицо или ИП'], ['physical', 'Физическое лицо']]);
  const toRole = value => [...labels].find(([, label]) => value === label)?.[0];
  const direct = inlineParams.getAll('av-calc');
  const chosen = direct.length ? direct.length === 1 && clients.length === 1 && clients[0] : fromScope;
  const entryPoints = field ? Array.from(document.querySelectorAll('a[data-calc-subject][data-calculator-open]'))
    .filter(a => !a.closest('#model-audience') && !a.hasAttribute('data-calc-business-only') &&
      (!direct.length || direct[0] === a.dataset.calculatorOpen)) : [];
  const originalClients = new Map(entryPoints.map(a => [a, a.dataset.calculatorClient || '']));
  function pointTo(client) {
    if (!labels.has(client)) return;
    for (const a of entryPoints) {
      a.dataset.calculatorClient = client;
      const url = new URL(a.href);
      if (!url.searchParams.has('av-calc') || url.origin !== location.origin) continue;
      url.searchParams.set('client', client);
      a.href = url.href;
    }
  }
  function chooseClient(value) {
    if (!field || !labels.has(value)) return;
    if (field.value !== labels.get(value)) {
      field.value = labels.get(value);
      field.dispatchEvent(new Event('change', {bubbles:true}));
    } else pointTo(value);
  }
  if (field) {
    field.addEventListener('change', () => pointTo(toRole(field.value)));
    if (field.value) pointTo(toRole(field.value));
    else if (!direct.length || entryPoints.length) {
      // A dedicated product can supply a starting role. An explicit choice wins.
      const initial = !direct.length && !searchedClients.length && field.dataset.initialClient;
      chooseClient(chosen || initial);
    }
  }
  // Follow the explicit choice only along known dual-audience destinations.
  // Never change the global menu, file links, other companies or dedicated products.
  const routes = Array.from(document.querySelectorAll('main a[data-catalogue-next]'),
    a => [a, a.getAttribute('href')]);
  const catalogue = document.querySelector('.catalogue-audience');
  function updateDestinations() {
    const scope = catalogue
      ? (location.hash === '#for-business' ? 'business' : location.hash === '#for-self' ? 'personal' : '')
      : (toRole(field?.value) === 'legal' ? 'business' : toRole(field?.value) === 'physical' ? 'personal' : '');
    for (const [link,original] of routes) {
      const next = link.dataset.catalogueNext || scope;
      if (!next) {
        if (link.getAttribute('href') !== original) link.setAttribute('href', original);
        continue;
      }
      const url = new URL(original, location.href);
      if (url.origin !== location.origin) continue;
      url.searchParams.set('scope',next);
      link.href = url.href;
    }
  }
  if (routes.length) {
    field?.addEventListener('change', updateDestinations);
    if (catalogue) window.addEventListener('hashchange', updateDestinations);
    if (field) {
      window.addEventListener('pageshow', event => {
        if (!event.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
        setTimeout(() => {
          const client = toRole(field.value);
          if (client) pointTo(client);
          updateDestinations();
        }, 0);
      });
    }
    updateDestinations();
  }
  let session;

  function calculatorFor(trigger) {
    const program = trigger.dataset.calculatorOpen;
    if (inlineCalculator?.dataset.program === program &&
        (!trigger.dataset.calculatorClient || program !== 'general' || trigger.dataset.calculatorClient === 'legal')) {
      return {calculator: inlineCalculator, application: inlineApplication};
    }

    const template = templates.get(program);
    if (!template) return;
    const subject = trigger.dataset.calcSubject;
    const initialClient = originalClients.get(trigger) ?? trigger.dataset.calculatorClient;
    const slot = JSON.stringify([program, trigger.dataset.calcSource, initialClient || 'legal',
      trigger.hasAttribute('data-individual-advance'), trigger.hasAttribute('data-calc-business-only')]);
    if (!mounted.has(slot)) {
      const calculator = template.content.firstElementChild.cloneNode(true);
      calculator.removeAttribute('id');
      if (subject) {
        calculator.dataset.subject = subject;
        if (trigger.dataset.calcKind) calculator.dataset.subjectKind = trigger.dataset.calcKind;
        if (trigger.hasAttribute('data-catalogue-subject')) calculator.dataset.catalogueSubject = subject;
        if (!calculator.classList.contains('calc81')) {
          calculator.querySelector('#lc-heading').textContent = 'Расчёт платежей · ' + subject;
        }
      }
      if (trigger.hasAttribute('data-calc-object-price')) {
        calculator.dataset.objectPrice = trigger.dataset.calcObjectPrice;
        const name = calculator.querySelector('[data-calc-object-name]');
        name.textContent = subject;
        name.hidden = false;
        calculator.querySelector('#lc-price').setAttribute('aria-describedby', 'lc-object-price-origin lc-price-limits lc-price-feedback');
      }
      const preferred = trigger.dataset.calculatorClient;
      if (field && subject && !trigger.hasAttribute('data-calc-business-only')) {
        calculator.dataset.showClient = '';
        calculator.addEventListener('change', event => {
          if (event.target.matches('input[name="client"]:checked')) chooseClient(event.target.value);
        });
      }
      if (trigger.hasAttribute('data-individual-advance')) calculator.setAttribute('data-individual-advance', '');
      const application = initLeasingCalculator(calculator, trigger.dataset.calcExample, preferred, slot);
      mounted.set(slot, {calculator, application});
    }
    return mounted.get(slot);
  }

  function openCalculator(trigger, opener, offer) {
      if (session && !drawer.open) releaseDrawer(false);
      if (session) return 'Сначала закройте текущий расчёт.';
      const entry = calculatorFor(trigger);
      if (!entry) return 'Калькулятор недоступен. Укажите цену в заявке.';
      const {calculator, application} = entry;
      if (offer) {
        const problem = application.useOffer(offer.price, offer.variant);
        if (problem) return problem;
      }
      session = {trigger: opener, calculator, application, x: window.scrollX, y: window.scrollY};
      if (inlineCalculator) {
        const placeholder = document.createElement('div');
        placeholder.setAttribute('aria-hidden', 'true');
        placeholder.style.height = inlineCalculator.getBoundingClientRect().height + 'px';
        placeholder.style.marginTop = getComputedStyle(inlineCalculator).marginTop;
        inlineCalculator.replaceWith(placeholder);
        session.placeholder = placeholder;
      }
      title.textContent = calculator.querySelector('#lc-heading').textContent;
      content.append(calculator);
      if (trigger.hasAttribute('data-calc-business-only')) {
        const privateOption = calculator.querySelector('input[name="client"][value="physical"]');
        if (privateOption) {
          privateOption.disabled = true;
          privateOption.closest('label')?.setAttribute('hidden', '');
        }
      }
      if (trigger.closest('#model-audience') || originalClients.has(trigger)) {
        const client = trigger.dataset.calculatorClient;
        const option = Array.from(calculator.querySelectorAll('input[name="client"]')).find(input => input.value === client);
        if (option && !option.checked && !option.disabled) option.click();
      }
      if (calculator.hasAttribute('data-show-client') && (field.value || trigger.closest('#model-audience'))) {
        chooseClient(calculator.querySelector('input[name="client"]:checked')?.value);
      }
      drawer.showModal();
      content.scrollTop = 0;
      close.focus({preventScroll: true});
      return '';
  }

  for (const trigger of document.querySelectorAll('[data-calculator-open]')) {
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', drawer.id);
    trigger.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!openCalculator(trigger, trigger)) event.preventDefault();
    });
  }
  const quotes = document.querySelector('main .ct-compare:not([data-mode="share"])');
  if (quotes) {
    const sources = document.querySelectorAll('main [data-calculator-open][data-calc-subject]');
    const trigger = sources.length === 1 ? sources[0] : null;
    if (trigger && trigger.dataset.calculatorOpen !== 'general' && templates.has(trigger.dataset.calculatorOpen)) {
      window.av81OpenQuote = (opener, price, variant) => openCalculator(trigger, opener, {price, variant});
    }
  }

  // Context links remain on the object page and can be reopened directly.
  const shared = new URLSearchParams(location.search);
  const requestedCalculator = shared.get('av-calc');
  const requestedClient = shared.get('client') || '';
  if (requestedCalculator) {
    const trigger = Array.from(document.querySelectorAll('a[data-calculator-open][href*="av-calc="]'))
      .find(link => link.dataset.calculatorOpen === requestedCalculator &&
        (link.dataset.calculatorClient || '') === requestedClient && link.getClientRects().length);
    if (trigger) trigger.click();
  }

  content.addEventListener('click', event => {
    if (!event.target.closest('.lc-jump-results')) return;
    event.preventDefault();
    const heading = content.querySelector('#lc-payment-results');
    heading.focus({preventScroll: true});
    heading.scrollIntoView({block: 'start'});
  });

  drawer.addEventListener('cancel', event => {
    if (event.target === drawer && session?.application.returnToCalculation()) event.preventDefault();
  });
  function releaseDrawer(restoreFocus) {
    if (!session || drawer.open) return;
    const {trigger, calculator, application, placeholder, x, y} = session;
    if (calculator.classList.contains('calc81')) application.close();
    calculator.remove();
    if (placeholder) placeholder.replaceWith(inlineCalculator);
    session = undefined;
    if (!restoreFocus) return;
    const closedMenu = trigger.closest('.site-disclosure:not([open])');
    const focusTarget = closedMenu ? closedMenu.querySelector('summary') : trigger;
    focusTarget.focus({preventScroll: true});
    window.scrollTo({left: x, top: y, behavior: 'instant'});
  }
  // The close event can arrive after the next scroll, between locating
  // a control and clicking it. Restore the page when the dialog actually
  // leaves the top layer, before the next input. Watch only this drawer.
  const drawerState = new MutationObserver(() => {
    if (!drawer.open) releaseDrawer(true);
  });
  drawerState.observe(drawer, {attributes: true, attributeFilter: ['open']});
})();
