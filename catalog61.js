(() => {
  const fmt = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 2, minimumFractionDigits: 2});
  const money = cents => fmt.format(cents / 100) + '\u00a0BYN';
  // Store amounts in kopecks and areas in hundredths of a square metre.
  function readAmount(input, optional) {
    const raw = input.value.trim();
    if (!raw) return {value: optional ? 0 : null};
    const s = raw.replace(/[\u00a0\u202f]/g, ' ');
    if (optional && /^[−-]/.test(s)) return {error: 'Укажите 0 или положительную сумму. Если доплат нет, поле можно оставить пустым.'};
    if (!/^(?:\d+|\d{1,3}(?: \d{3})+)(?:[.,]\d{0,2})?$/.test(s)) {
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
      const name = input.closest('label').querySelector('span').textContent.split(',')[0].trim();
      const field = slot.querySelector('legend').textContent.trim() + ' · ' + name;
      const error = document.createElement('span');
      error.id = 'compare-error-' + index + '-' + s + '-' + j;
      error.hidden = true;
      output.before(error);
      const hint = input.getAttribute('aria-describedby') || '';
      return {input, optional, field, error, hint};
    }));

    function update() {
      const errors = [];
      const totals = fields.map((group, i) => {
        const values = group.map(({input, optional, field, error, hint}) => {
          const result = readAmount(input, optional);
          if (result.error) {
            input.setAttribute('aria-invalid', 'true');
            input.setAttribute('aria-describedby', (hint + ' ' + error.id).trim());
            error.textContent = result.error;
            errors.push(field + '. ' + result.error);
            return null;
          }
          input.removeAttribute('aria-invalid');
          if (hint) input.setAttribute('aria-describedby', hint);
          else input.removeAttribute('aria-describedby');
          error.textContent = '';
          return result.value;
        });
        const line = slots[i].querySelector('.ct-total');
        line.textContent = '';
        if (values.includes(null)) return null;
        const [price, extra, area] = values;
        if (mode === 'share') return extra / price * 100;
        const total = price + extra;
        const result = area ? Math.round(total * 100 / area) : total;
        line.textContent = money(total) + (area ? ' · ' + money(result) + '/м²' : '');
        return result;
      });
      if (errors.length) {
        output.replaceChildren(...errors.map(message => {
          const row = document.createElement('span');
          row.style.display = 'block';
          row.textContent = message;
          return row;
        }));
      } else if (totals.includes(null)) {
        output.textContent = '';
      } else if (mode === 'share') {
        output.textContent = 'Нужная сумма — ' + fmt.format(totals[0]) + '\u00a0% от оценки.' +
          (totals[0] > 100 ? ' Она превышает оценку объекта.' : '');
      } else if (totals[0] === totals[1]) {
        output.textContent = mode === 'area' ? 'Цена метра совпадает.' : 'Итоги совпадают.';
      } else {
        const cheaper = totals[0] < totals[1] ? 'Первый' : 'Второй';
        output.textContent = cheaper + ' вариант дешевле на ' + money(Math.abs(totals[0] - totals[1])) +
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
})();
