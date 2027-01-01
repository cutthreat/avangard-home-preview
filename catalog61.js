(() => {
  const requestArt = new URL('assets/al81/web/901.svg', document.currentScript.src);
  const calcArt = new URL('assets/al81/web/calc.svg', document.currentScript.src);
  const fmt = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 2, minimumFractionDigits: 2});
  const money = cents => fmt.format(cents / 100) + '\u00a0BYN';
  // Store amounts in kopecks and areas in hundredths of a square metre.
  function readAmount(input, optional) {
    const raw = input.value.trim();
    if (!raw) return {value: optional ? 0 : null};
    const s = raw.replace(/[\u00a0\u202f]/g, ' ');
    if (optional && /^[−-]/.test(s)) return {error: 'Укажите 0 или положительную сумму. Если доплат нет, введите 0.'};
    if (!/^(?:\d+|\d{1,3}(?: \d{3})+)(?:[.,]\d{1,2})?$/.test(s)) {
      if (/^[\d ]+[.,]\d* \d[\d ]*$/.test(s)) {
        return {error: 'Введите дробную часть без пробелов. Например, 12\u00a0345,67.'};
      }
      if (/^[\d ]+(?:[.,]\d{1,2})?$/.test(s) && s.includes(' ')) {
        return {error: 'Проверьте пробелы между цифрами. Например, 12\u00a0345 или 12345.'};
      }
      return {error: optional
        ? 'Введите сумму от 0, до двух знаков после запятой.'
        : 'Введите число больше нуля без букв, до двух знаков после запятой.'};
    }
    const [whole, part = ''] = s.replace(/ /g, '').split(/[.,]/);
    if (whole.length > 11) return {error: 'До запятой можно ввести не более 11 цифр.'};
    const value = Number(whole) * 100 + Number(part.padEnd(2, '0'));
    if (!value && !optional) return {error: 'Введите число больше нуля.'};
    return {value};
  }

  document.querySelectorAll('.ct-compare').forEach((root, index) => {
    const mode = root.dataset.mode;
    const slots = Array.from(root.querySelectorAll('fieldset'));
    const output = root.querySelector('output');
    const clear = root.querySelector('.ct-note button');
    if (!slots.length || !clear || !output) return;
    const fields = slots.map((slot, s) => Array.from(slot.querySelectorAll('input'), (input, j) => {
      const optional = j === 1 && mode !== 'share';
      const error = document.createElement('span');
      error.id = 'compare-error-' + index + '-' + s + '-' + j;
      error.className = 'ct-field-error';
      error.setAttribute('aria-live','polite');
      error.setAttribute('aria-atomic','true');
      input.closest('label').after(error);
      const hint = input.getAttribute('aria-describedby') || '';
      return {input, optional, error, hint};
    }));

    if (slots.length === 2 && typeof ResizeObserver === 'function') {
      const heights = new WeakMap();
      const alignErrors = new ResizeObserver(entries => {
        for (const {target, contentRect} of entries) heights.set(target, contentRect.height);
        for (let j = 0; j < fields[0].length; j++) {
          const pair = fields.map(row => row[j].error);
          const tallest = Math.max(...pair.map(node => heights.get(node) || 0));
          for (const node of pair) {
            const gap = tallest - (heights.get(node) || 0);
            if (gap > 0) node.style.setProperty('--ct-space', gap + 'px');
            else node.style.removeProperty('--ct-space');
            node.toggleAttribute('data-align', gap > 0);
          }
        }
      });
      for (const row of fields) for (const {error} of row) alignErrors.observe(error);
    }

    const canQuote = mode !== 'share' && typeof window.av81OpenQuote === 'function';
    const actions = canQuote ? slots.map((slot, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ct-calculate';
      button.hidden = true;
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-controls', 'leasing-calculator-panel');
      const icon = document.createElement('img');
      icon.width = icon.height = 16;
      icon.src = calcArt.href;
      icon.alt = '';
      const caption = document.createElement('span');
      caption.textContent = 'Рассчитать платежи';
      button.append(icon, caption);
      const status = document.createElement('p');
      status.className = 'ct-status';
      status.setAttribute('role', 'status');
      const inquiry = document.createElement('a');
      inquiry.href = '#contact';
      const requestIcon = icon.cloneNode(false);
      requestIcon.src = requestArt.href;
      const requestCaption = document.createElement('span');
      requestCaption.textContent = 'Перенести цену в заявку';
      inquiry.append(requestIcon, requestCaption);
      inquiry.hidden = true;
      inquiry.className = 'ct-inquiry text-link';
      status.id = 'ct-price-note-' + Array.from(document.querySelectorAll('.ct-options fieldset')).indexOf(slot);
      inquiry.setAttribute('aria-describedby', status.id);
      slot.append(button, inquiry, status);
      const name = slot.querySelector('legend').textContent;
      button.addEventListener('click', () => {
        const cents = readAmount(fields[i][0].input, false).value;
        if (!cents) {
          update();
          fields[i][0].input.focus();
          return;
        }
        status.textContent = window.av81OpenQuote(button, cents / 100, i + 1);
        if (status.textContent) status.scrollIntoView({block: 'center', behavior: 'instant'});
      });
      inquiry.addEventListener('click', event => {
        if (event.button !== 0 || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
        const field = document.querySelector('main #contact .lp81-offer-quick textarea[name="comment"]');
        const cents = readAmount(fields[i][0].input, false).value;
        if (!field || !cents) return;
        event.preventDefault();
        const line = 'Цена продавца — ' + money(cents) + '.';
        const note = field.value;
        const previous = lastTransfer && note.startsWith(lastTransfer);
        let text;
        if (previous) {
          text = line + note.slice(lastTransfer.length);
        } else if (note.trimStart().startsWith('Цена продавца — ')) {
          status.textContent = 'В заявке уже указана цена. Проверьте её и измените вручную или удалите старую цену перед переносом.';
          status.scrollIntoView({block:'center', behavior:'instant'});
          return;
        } else {
          text = note.trim() ? line + '\n' + note : line;
        }
        if (field.maxLength > 0 && text.length > field.maxLength) {
          status.textContent = 'В комментарии недостаточно места для цены. Сократите его или укажите сумму вручную.';
          status.scrollIntoView({block:'center', behavior:'instant'});
          return;
        }
        lastTransfer = line;
        field.value = text;
        field.dispatchEvent(new Event('input', {bubbles:true}));
        field.focus({preventScroll:true});
        field.scrollIntoView({block:'center', behavior:'instant'});
      });
      return (cents) => {
        const problem = !cents ? '' : cents % 100
          ? 'Калькулятор принимает целые рубли. Цену с копейками можно передать специалисту.'
          : cents < 10000 * 100 || cents > 1000000 * 100
          ? 'Онлайн можно рассчитать от 10\u00a0000 до 1\u00a0000\u00a0000\u00a0BYN. Для другой суммы обратитесь к специалисту.'
          : '';
        button.hidden = !cents || !!problem;
        inquiry.hidden = !problem;
        status.textContent = problem;
        if (cents) {
          const amount = (cents / 100).toLocaleString('ru-RU', {maximumFractionDigits: 2}) + '\u00a0BYN';
          caption.textContent = 'Расчёт по цене ' + amount;
          const suffix = '. ' + name + ', цена продавца ' + money(cents) + ' без доплат';
          button.setAttribute('aria-label', caption.textContent + '. ' + name + ', без доплат');
          inquiry.setAttribute('aria-label', inquiry.textContent + suffix);
        }
      };
    }) : [];
    let lastTransfer;
    if (canQuote) {
      root.querySelector('.ct-note span').textContent =
        'Для лизинга берём цену продавца без доплат. Сравнение не учитывает стоимость финансирования.';
    }

    function update() {
      let invalid = false;
      const missing = [];
      const costs = [];
      const totals = fields.map((group, i) => {
        const values = group.map(({input, optional, error, hint}) => {
          const result = readAmount(input, optional);
          if (result.error) {
            input.setAttribute('aria-invalid', 'true');
            input.setAttribute('aria-describedby', (hint + ' ' + error.id).trim());
            if (error.textContent !== result.error) error.textContent = result.error;
            invalid = true;
            return null;
          }
          input.removeAttribute('aria-invalid');
          if (hint) input.setAttribute('aria-describedby', hint);
          else input.removeAttribute('aria-describedby');
          if (error.textContent) error.textContent = '';
          return result.value;
        });
        const line = slots[i].querySelector('.ct-total');
        line.textContent = '';
        actions[i]?.(values[0]);
        if (mode !== 'share' && group[1].input.value.trim() === '') missing.push(i);
        if (values.includes(null)) return null;
        const [price, extra, area] = values;
        if (mode === 'share') return extra / price * 100;
        const total = price + extra;
        costs.push(total);
        const result = area ? Math.round(total * 100 / area) : total;
        const baseOnly = !group[1].input.value.trim();
        line.textContent = (baseOnly ? 'Без доплат ' : 'Итого ') + money(total);
        if (area) line.append(document.createElement('br'), 'За м² ' + money(result));
        return result;
      });
      if (invalid || totals.includes(null)) {
        output.textContent = '';
      } else if (mode === 'share') {
        output.textContent = 'Нужная сумма — ' + fmt.format(totals[0]) + '\u00a0% от оценки.' +
          (totals[0] > 100 ? ' Она превышает оценку объекта.' : '');
      } else if (missing.length === 1) {
        const which = missing[0] === 0 ? 'первого' : 'второго';
        output.textContent = 'Укажите доплаты для ' + which + ' варианта. Если их нет, введите 0.';
      } else if (mode === 'area') {
        const line = (a, b) => a === b ? 'одинаково' :
          (a < b ? 'первый вариант дешевле на ' : 'второй вариант дешевле на ') + money(Math.abs(a - b));
        const metric = document.createElement('div');
        const budget = document.createElement('div');
        metric.textContent = 'За м² — ' + line(totals[0], totals[1]) + '.';
        budget.textContent = 'За весь объект — ' + line(costs[0], costs[1]) + '.';
        if (missing.length) budget.textContent += ' Доплаты не учтены.';
        output.replaceChildren(metric,budget);
      } else if (totals[0] === totals[1]) {
        output.textContent = missing.length
          ? (mode === 'area' ? 'Цена метра без доплат совпадает.' : 'Цены без доплат совпадают.')
          : mode === 'area' ? 'Цена метра совпадает.' : 'Итоги совпадают.';
      } else {
        const cheaper = totals[0] < totals[1] ? 'Первый' : 'Второй';
        output.textContent = (missing.length ? 'Без учёта доплат ' + cheaper.toLowerCase() : cheaper) +
          ' вариант дешевле на ' + money(Math.abs(totals[0] - totals[1])) +
          (mode === 'area' ? ' за м².' : '.');
      }
    }

    root.addEventListener('input', update);
    clear.addEventListener('click', () => {
      root.querySelectorAll('input').forEach(input => { input.value = ''; });
      update();
      fields[0][0].input.focus();
    });
    root.addEventListener('toggle', () => {
      if (root.open) document.dispatchEvent(new CustomEvent('av:landing-action', {
        detail: {action: 'compare-offers', path: location.pathname}
      }));
    });
    root.hidden = false;
    update();
  });
  // Only the current navigation entry owns the comparison. Never store contact data.
  const comparison = document.querySelector('main .ct-compare');
  if (!comparison) return;
  const amounts = [...comparison.querySelectorAll('fieldset input')];
  const localAmount = text => /^[0-9., \u00a0\u202f−-]{0,17}$/.test(text);
  const links = [...document.querySelectorAll('main a[href]')].filter(a =>
    a.origin === location.origin && a.pathname !== location.pathname && !a.hasAttribute('download') &&
    (!a.target || a.target === '_self') && !a.hasAttribute('data-calculator-open') &&
    !a.hasAttribute('data-deal-chat'));
  const write = item => {
    try {
      const data = {...history.state};
      if (item) data.avCatalogReturn = item;
      else delete data.avCatalogReturn;
      history.replaceState(data, '');
    } catch { /* Local navigation also works without history entries. */ }
  };
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.shiftKey || event.altKey || event.ctrlKey) return;
    const link = event.target.closest('a');
    const index = links.indexOf(link);
    if (index < 0) return;
    write({index, path:location.pathname, hash:location.hash, target:link.pathname, y:link.getBoundingClientRect().top,
      opened:comparison.open, values:amounts.map(el => localAmount(el.value) ? el.value : '')});
  });
  window.addEventListener('pageshow', event => {
    const entry = history.state?.avCatalogReturn;
    if (!entry) return;
    write(null);
    if ((!event.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') ||
        location.pathname !== entry.path || location.hash !== entry.hash ||
        !Array.isArray(entry.values) || entry.values.length !== amounts.length) return;
    const link = links[entry.index];
    if (!link || link.pathname !== entry.target || !Number.isFinite(entry.y)) return;
    if (document.activeElement !== document.body && document.activeElement !== link) return;
    if (!event.persisted && entry.values.every(v => typeof v === 'string' && localAmount(v))) {
      amounts.forEach((el,i) => { el.value = entry.values[i]; });
      amounts[0]?.dispatchEvent(new Event('input', {bubbles:true}));
      comparison.open = !!entry.opened;
    }
    (document.fonts?.ready || Promise.resolve()).then(() => requestAnimationFrame(() => {
      if (location.hash !== entry.hash || (document.activeElement !== document.body && document.activeElement !== link)) return;
      if (!link.getClientRects().length) return;
      link.focus({preventScroll:true});
      const rect = link.getBoundingClientRect();
      const y = Math.max(Math.min(120, innerHeight / 4),
        Math.min(entry.y, innerHeight - rect.height - 108));
      window.scrollBy({top:rect.top - y,behavior:'instant'});
    }));
  });
})();
