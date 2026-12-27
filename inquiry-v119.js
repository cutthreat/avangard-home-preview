// One interaction model for embedded and on-demand applications. Keep the
// receiver's validation, channel selection, idempotency and payload unchanged.
(() => {
  const messages = {
    subject: 'Выберите имущество для расчёта.',
    audience: 'Укажите, кто оформляет лизинг.',
    region: 'Выберите регион.',
    phone: 'Введите номер телефона полностью.',
    offer: 'Вставьте ссылку целиком, начиная с https:// или http://.',
    consent: 'Подтвердите согласие на обработку данных для связи по заявке.',
  };
  const notices = new WeakMap();
  const pendingFocus = new WeakSet();
  let serial = 0;

  function supported(field) {
    return field.form?.matches('form.av-request') && field.willValidate &&
      Object.hasOwn(messages, field.name);
  }

  function issue(field) {
    if (field.name === 'phone') {
      const value = field.value.trim();
      const digits = value.replace(/\D/g, '').length;
      if (!/^\+?[\d\s()-]+$/.test(value) || digits < 7 || digits > 15 || (value.replace(/[\s()-]/g,'').startsWith('+375') && digits !== 12)) return messages.phone;
    }
    return field.validity.valid ? '' : messages[field.name];
  }

  function feedback(field, message) {
    let note = notices.get(field);
    if (!note && !message) return;
    if (!note) {
      note = document.createElement('span');
      note.id = 'av81-error-' + (++serial);
      note.className = 'v81-field-error';
      note.setAttribute('aria-live', 'polite');
      // The error is the field's description, never part of the consent text.
      if (field.name === 'consent') field.closest('label').after(note);
      else {
        const caption = field.closest('label')?.firstChild.textContent.trim();
        if (caption && !field.hasAttribute('aria-label') && !field.hasAttribute('aria-labelledby')) {
          field.setAttribute('aria-label', caption);
        }
        field.after(note);
      }
      notices.set(field, note);
    }
    const ids = new Set((field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
    if (message) {
      field.setAttribute('aria-invalid', 'true');
      ids.add(note.id);
    } else {
      field.removeAttribute('aria-invalid');
      ids.delete(note.id);
    }
    if (ids.size) field.setAttribute('aria-describedby', [...ids].join(' '));
    else field.removeAttribute('aria-describedby');
    if (note.textContent !== message) note.textContent = message;
  }

  // Use native constraint validation. Invalid events also cover Enter, dynamically
  // mounted forms and reportValidity() in the calculation's submission handler.
  document.addEventListener('invalid', event => {
    const field = event.target;
    if (!supported(field)) return;
    event.preventDefault();
    const form = field.form;
    feedback(field, issue(field));
    const disclosure = field.closest('details');
    if (disclosure) disclosure.open = true;
    if (pendingFocus.has(form)) return;
    pendingFocus.add(form);
    queueMicrotask(() => {
      pendingFocus.delete(form);
      const first = Array.from(form.elements).find(control =>
        control.willValidate && !control.validity.valid && control.getClientRects().length);
      if (!first) return;
      first.focus({preventScroll: true});
      first.scrollIntoView({block: 'center', behavior: 'instant'});
    });
  }, true);

  // No complaints while the first number or URL is still being typed.
  document.addEventListener('focusout', ({target: field, relatedTarget: next}) => {
    // The submit button must stay under the pointer until click. Native
    // validation handles the error and focus on submission, including Enter.
    if (next?.type === 'submit' && field.form && next.form === field.form) return;
    if (supported(field) && field.value && ['phone', 'offer'].includes(field.name)) {
      feedback(field, issue(field));
    }
  });
  function correct({target: field}) {
    if (notices.has(field) && supported(field)) feedback(field, issue(field));
  }
  document.addEventListener('input', correct);
  document.addEventListener('change', correct);
  document.addEventListener('reset', ({target: form}) => {
    if (!form.matches('form.av-request')) return;
    for (const field of form.elements) if (notices.has(field)) feedback(field, '');
  });
})();
