/* All calculator entry points share the same form and calculation snapshot. */
function initApplication(container, calculateSnapshot, readyToOpen = () => true, renderReview) {
  const form = container.querySelector('form');
  const launch = container.querySelector('[data-apply]');
  const status = container.querySelector(':scope > .av-request-status');
  const retryMail = container.querySelector('[data-mail-retry]');
  const summary = form.querySelector('.av-request-summary');
  const brief = form.querySelector('.av-request-brief');
  const reviewDisclosure = renderReview && form.querySelector('.av-request-details');
  const submit = form.querySelector('[type="submit"]');
  const phone = form.elements.phone;
  const mode = form.elements.mode;
  const attachment = form.elements.attachment;
  form.id = 'application-' + (container.closest('[data-program]')?.dataset.program || 'tires');
  launch?.setAttribute('aria-controls', form.id);
  // Keep receiver modes and technical identifiers internal. Public copy describes the user's action and its result.
  const testReceiver = document.querySelector('meta[name="av-local-receiver"]') !== null;
  const offlineForm = document.querySelector('meta[name="av-offline-root"]') !== null ||
    (testReceiver && location.protocol === 'file:');
  const cms = !testReceiver && location.protocol === 'https:' &&
    document.querySelector('meta[name="av-form-channel"][content="cms"]') && window.AvLeadFormLibrary;
  let pending = false;
  let previousPayload = '';
  let previousAttachment;
  let requestId;

  const emailChannel = !cms && !testReceiver && !offlineForm;
  submit.textContent = emailChannel ? 'Открыть письмо с заявкой' : 'Отправить заявку';
  const channel = form.querySelector('.av-channel');
  if (offlineForm) {
    const hotline = document.createElement('a');
    hotline.href = 'tel:+375173710000';
    hotline.textContent = '+375 17 371-00-00';
    channel.replaceChildren('Для связи позвоните ', hotline, '.');
  } else {
    channel.textContent = cms ? 'Специалист свяжется с вами по указанному телефону.'
      : emailChannel ? 'Заявка откроется в почтовом приложении. Отправьте её на info@avangard.by.' : '';
  }
  channel.hidden = !channel.textContent;

  function refresh() {
    if (form.hidden) return;
    const selection = mode?.value || 'annuity';
    const details = calculateSnapshot(selection);
    if (renderReview && details) {
      renderReview(form, selection, details);
    } else if (brief && summary) {
      brief.textContent = details ? [details['Имущество'] || details['Программа'], details['Стоимость'],
        details['Срок'], details['Первый платёж'] && 'Первый платёж ' + details['Первый платёж']].filter(Boolean).join(' · ') : '';
      summary.replaceChildren();
      for (const [label, value] of Object.entries(details || {})) {
        if (label === 'Источник') continue;
        const row = document.createElement('div');
        const term = document.createElement('dt');
        const amount = document.createElement('dd');
        term.textContent = label;
        amount.textContent = value;
        row.append(term, amount);
        summary.append(row);
      }
    }
    retryMail.hidden = true;
    retryMail.removeAttribute('href');
    submit.disabled = pending || !details || offlineForm;
    if (!pending) status.textContent = details ? '' : 'Укажите корректные параметры расчёта.';
  }

  function open(preferredMode) {
    if (pending || !readyToOpen()) return;
    if (mode && preferredMode) mode.value = preferredMode;
    if (reviewDisclosure) reviewDisclosure.open = false;
    form.hidden = false;
    if (launch) {
      launch.hidden = true;
      launch.setAttribute('aria-expanded', 'true');
    }
    refresh();
    const drawerContent = renderReview && form.closest('.calc-drawer-content');
    if (drawerContent) drawerContent.scrollTop = 0;
    form.querySelector('h3')?.focus({preventScroll: Boolean(drawerContent)});
  }

  function collapse(restoreFocus = !form.hidden) {
    if (!launch) return;
    form.hidden = true;
    launch.hidden = false;
    launch.setAttribute('aria-expanded', 'false');
    retryMail.hidden = true;
    retryMail.removeAttribute('href');
    if (restoreFocus && container.isConnected && !container.closest('dialog:not([open])')) launch.focus();
  }

  function returnToCalculation() {
    if (!launch || form.hidden || pending) return false;
    collapse();
    status.textContent = '';
    return true;
  }

  launch?.addEventListener('click', () => open());
  form.querySelector('[data-edit]')?.addEventListener('click', returnToCalculation);
  mode?.addEventListener('change', refresh);
  phone.addEventListener('input', () => {
    phone.setCustomValidity('');
    refresh();
  });
  form.elements.consent.addEventListener('change', refresh);
  form.elements.offer.addEventListener('input', refresh);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending || offlineForm) { event.stopImmediatePropagation(); return; }
    const contact = phone.value.trim();
    const digits = contact.replace(/\D/g, '');
    phone.setCustomValidity(/^\+?[\d\s()-]+$/.test(contact) && digits.length >= 7 && digits.length <= 15
      ? '' : 'Укажите номер телефона с кодом города или оператора.');
    if (!form.reportValidity()) { event.stopImmediatePropagation(); return; }
    const details = calculateSnapshot(mode?.value || 'annuity');
    if (!details) { event.stopImmediatePropagation(); refresh(); return; }
    const offer = form.elements.offer.value.trim();
    if (offer) details['Предложение продавца'] = offer;
    if (cms) {
      form.elements.calculation_comment.value = Object.entries(details).map(([k, v]) => k + ': ' + v).join('\n');
      form.elements.client_type.value = details['Клиент'] || '';
      pending = true;
      form.inert = true;
      form.setAttribute('aria-busy', 'true');
      status.textContent = 'Отправляем заявку…';
      return;
    }
    if (emailChannel) {
      const body = ['Прошу связаться по заявке на лизинг.', 'Телефон: ' + contact,
        'Даю согласие на обработку персональных данных для связи по этой заявке.',
        ...Object.entries(details).map(([key, value]) => key + ': ' + value)].join('\r\n');
      retryMail.href = 'mailto:info@avangard.by?subject=' + encodeURIComponent('Заявка на лизинг по расчёту') + '&body=' + encodeURIComponent(body);
      retryMail.hidden = false;
      retryMail.click();
      status.textContent = 'Завершите отправку в почтовом приложении. Для связи также доступен телефон +375 17 371-00-00.';
      return;
    }
    const file = attachment?.disabled ? null : attachment?.files[0];
    const application = {phone: contact, consent: true, calculation: details};
    if (file) application.attachmentName = file.name;
    const payload = JSON.stringify(application);
    if (payload !== previousPayload || file !== previousAttachment) {
      requestId = crypto.randomUUID();
      previousPayload = payload;
      previousAttachment = file;
    }
    const headers = {'Idempotency-Key': requestId};
    let body = payload;
    if (file) {
      body = new FormData();
      body.append('application', payload);
      body.append('attachment', file, 'proposal');
    } else {
      headers['Content-Type'] = 'application/json';
    }
    pending = true;
    for (const control of form.elements) control.disabled = true;
    form.setAttribute('aria-busy', 'true');
    status.textContent = 'Отправляем заявку…';
    try {
      const response = await fetch('/api/demo-applications', {method: 'POST', headers, body,
        signal: AbortSignal.timeout(12000)});
      if (file && response.status === 413) {
        status.textContent = 'Файл слишком большой. Выберите файл размером до 10 МБ.';
        status.focus();
        return;
      }
      if (file && response.status === 422 && (await response.json()).error === 'invalid_attachment') {
        status.textContent = 'Не удалось прочитать файл. Приложите PDF или фото в формате JPG, PNG или WebP.';
        status.focus();
        return;
      }
      if (!response.ok) throw new Error('receiver');
      const receipt = await response.json();
      if (!/^TEST-[0-9a-f]{12}$/.test(receipt.id)) throw new Error('receipt');
      if (file && (receipt.attachment?.name !== file.name || receipt.attachment.size !== file.size)) throw new Error('attachment');
      const wasOpen = !form.hidden;
      form.reset();
      collapse();
      status.textContent = 'Заявка принята.';
      if (file) status.textContent += ' Получен файл «' + receipt.attachment.name + '».';
      if (wasOpen && container.isConnected && !container.closest('dialog:not([open])')) status.focus();
      previousPayload = '';
      previousAttachment = undefined;
    } catch {
      status.textContent = 'Подтверждение не получено. Проверьте соединение и повторите отправку с этими данными.';
    } finally {
      pending = false;
      form.removeAttribute('aria-busy');
      for (const control of form.elements) control.disabled = false;
    }
  });
  if (cms) {
    for (const [name, value] of [['calculation_comment', ''], ['client_type', ''], ['contact_channel', 'phone']]) {
      const field = document.createElement('input');
      field.type = 'hidden'; field.name = name; field.value = value;
      if (name === 'calculation_comment') field.dataset.avRole = 'comment';
      form.append(field);
    }
    form.elements.consent.dataset.avRole = 'consent';
    const feedback = document.createElement('span');
    feedback.dataset.avRole = 'status';
    feedback.hidden = true;
    form.append(feedback);
    let accepted = false;
    form.addEventListener('reset', () => { accepted = pending; });
    new MutationObserver(() => {
      if (!feedback.textContent || !pending) return;
      pending = false;
      form.inert = false;
      form.removeAttribute('aria-busy');
      if (accepted) { collapse(); accepted = false; }
      status.textContent = feedback.textContent;
      if (container.isConnected && !container.closest('dialog:not([open])')) status.focus();
    }).observe(feedback, {childList: true, subtree: true, characterData: true});
    cms.init(form, {endpoint: '/assets/snippets/landing/leads_proxy.php',
      formName: 'Заявка по расчёту лизинга', formId: form.id, product: form.id.replace('application-', ''),
      title: 'Заявка по расчёту лизинга', requireConsent: true, consentSource: 'leasing_calculator',
      consentUrl: form.querySelector('.av-consent a').href});
  }
  if (!launch) refresh();
  return {
    open, refresh, returnToCalculation,
    close() { if (!form.hidden) collapse(false); },
    selectSchedule(value) { if (mode) mode.value = value; }
  };
}

function applicationSourcePage() {
  return location.protocol === 'file:' ? location.pathname.split('/').pop() : location.pathname;
}
