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
  const testReceiver = false;
  const offlineForm = document.querySelector('meta[name="av-offline-root"]') !== null ||
    location.protocol === 'file:' || (!testReceiver && !!document.querySelector('meta[name="av-local-receiver"]'));
  const cms = !testReceiver && location.protocol === 'https:' &&
    document.querySelector('meta[name="av-form-channel"][content="cms"]') && window.AvLeadFormLibrary;
  let pending = false;
  let previousPayload = '';
  let previousAttachment;
  let requestId;

  // Static previews never post or place form data in a mailto URL.
  const preview = offlineForm || (!cms && !testReceiver);
  const channel = form.querySelector('.av-channel');
  const identity = document.createElement('p');
  if (container.hasAttribute('data-lp81-application')) {
    identity.className = 'request-identity';
    form.prepend(identity);
  }
  if (preview) {
    const heading = form.querySelector('h3');
    if (heading) heading.textContent = 'Письмо с расчётом';
    const offer = form.elements.offer;
    if (offer) {
      const help = document.createElement('p');
      help.className = 'lc-hint';
      help.textContent = 'Если предложение в файле, приложите его к письму вручную.';
      offer.closest('label')?.after(help);
    }
    if (launch) {
      launch.dataset.draft = '';
      launch.textContent = 'Подготовить письмо с расчётом';
    }
    prepareWrittenPreview(form, submit, channel, () => {
      const details = calculateSnapshot(mode?.value || 'annuity');
      if (!details) return '';
      const offer = form.elements.offer;
      if (!offer.disabled && offer.value.trim()) details['Предложение продавца'] = offer.value.trim();
      return ['Прошу рассчитать лизинг.', ...Object.entries(details).map(([k,v]) => k + ': ' + v)].join('\n');
    });
  } else {
    submit.textContent = 'Отправить заявку';
    channel.textContent = cms ? 'Специалист свяжется с вами по указанному телефону.' :
      'Тестовая форма. Используйте вымышленные данные. Заявка не поступит специалисту.';
    channel.hidden = false;
  }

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
    identity.textContent = [container.dataset.selectedSubject || details?.['Имущество'],details?.['Клиент']].filter(Boolean).join(' · ');
    submit.disabled = pending || !details;
    if (!pending) status.textContent = details ? '' : 'Укажите корректные параметры расчёта.';
  }

  function open(preferredMode) {
    if (pending || !readyToOpen()) return;
    if (mode && preferredMode) mode.value = preferredMode;
    form.querySelector('.written-preview')?.setAttribute('hidden','');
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
    if (pending || preview) { event.stopImmediatePropagation(); return; }
    const contact = phone.value.trim();
    const digits = contact.replace(/\D/g, '');
    phone.setCustomValidity(/^\+?[\d\s()-]+$/.test(contact) && digits.length >= 7 && digits.length <= 15
      ? '' : 'Укажите номер телефона с кодом города или оператора.');
    if (!form.reportValidity()) { event.stopImmediatePropagation(); return; }
    const details = calculateSnapshot(mode?.value || 'annuity');
    if (!details) { event.stopImmediatePropagation(); refresh(); return; }
    const offer = form.elements.offer;
    if (!offer.disabled && offer.value.trim()) details['Предложение продавца'] = offer.value.trim();
    if (cms) {
      form.elements.calculation_comment.value = Object.entries(details).map(([k, v]) => k + ': ' + v).join('\n');
      form.elements.client_type.value = details['Клиент'] || '';
      pending = true;
      form.inert = true;
      form.setAttribute('aria-busy', 'true');
      status.textContent = 'Отправляем заявку…';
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
    const previousAvailability = Array.from(form.elements, control => [control, control.disabled]);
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
      status.textContent = 'Тестовый номер ' + receipt.id + '. Специалисту заявка не отправлена.';
      if (file) status.textContent += ' Получен файл «' + receipt.attachment.name + '».';
      if (wasOpen && container.isConnected && !container.closest('dialog:not([open])')) status.focus();
      previousPayload = '';
      previousAttachment = undefined;
    } catch {
      status.textContent = 'Подтверждение не получено. Проверьте соединение и повторите отправку с этими данными.';
    } finally {
      pending = false;
      form.removeAttribute('aria-busy');
      for (const [control, disabled] of previousAvailability) control.disabled = disabled;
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
  const offlineRoot = document.querySelector('meta[name="av-offline-root"]');
  const offlinePath = offlineRoot && new URL(offlineRoot.content, location.href).pathname;
  const path = offlinePath && location.pathname.startsWith(offlinePath)
    ? '/' + location.pathname.slice(offlinePath.length)
    : location.pathname.replace(/^\/avangard-home-preview(?=\/|$)/, '');
  return new URL(path.replace(/index\.html$/, '') || '/', 'https://avangard.by').href;
}

function prepareWrittenPreview(form, button, channel, compose) {
  for (const field of form.querySelectorAll('[name=phone],[name=consent],[name=name],[name=email],[name=company]')) {
    field.disabled = true;
    const block = field.closest('.av-consent-field') || field.closest('.sv81-consent, label');
    if (block) block.hidden = true;
  }
  form.classList.add('preview-draft');
  if (form.id === 'general-feedback') {
    form.querySelector('details')?.setAttribute('hidden','');
    form.elements.message.required = true;
  }
  button.disabled = false;
  button.textContent = 'Подготовить текст письма';
  channel.hidden = false;
  channel.textContent = 'Превью не отправляет заявки. Готовый текст можно отправить на info@avangard.by.';
  if (form.id === 'general-feedback') channel.textContent = 'Предпросмотр без отправки. Не указывайте личные данные и реквизиты договора. Для связи напишите на info@avangard.by.';
  const draft = document.createElement('div');
  draft.className = 'written-preview';
  draft.hidden = true;
  draft.innerHTML = '<strong>Текст письма</strong><textarea readonly aria-label="Текст письма" rows="6"></textarea>' +
    '<div><button class="button-secondary" type="button">Скопировать текст</button> <a class="text-link" href="mailto:info@avangard.by">info@avangard.by</a></div>' +
    '<p role="status"></p>';
  form.append(draft);
  const text = draft.querySelector('textarea');
  const status = draft.querySelector('p');
  const localAttachment = form.querySelector('[data-proposal-workspace] input[type="file"]');
  draft.querySelector('button').onclick = async () => {
    try {
      await navigator.clipboard.writeText(text.value);
      status.textContent = localAttachment?.files.length
        ? 'Текст скопирован. Вставьте его в письмо и приложите выбранный файл.'
        : 'Текст скопирован. Вставьте его в письмо и отправьте самостоятельно.';
    } catch {
      text.focus();
      text.select();
      status.textContent = 'Скопируйте выделенный текст вручную.';
    }
  };
  const invalidate = () => { draft.hidden = true; text.value = ''; };
  for (const type of ['input','change','reset']) form.addEventListener(type,invalidate);
  form.addEventListener('submit', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!form.reportValidity()) {
      form.querySelector(':invalid')?.focus();
      return;
    }
    const letter = compose();
    if (!letter) return;
    const file = localAttachment?.files[0];
    text.value = file ? letter + '\nФайл для приложения: ' + file.name.replace(/[\r\n]+/g, ' ') : letter;
    draft.hidden = false;
    status.textContent = file ? 'Перед отправкой письма приложите выбранный файл вручную.'
      : 'Письмо ещё не отправлено. Проверьте текст перед отправкой.';
    text.focus({preventScroll:true});
    draft.scrollIntoView({block:'nearest',behavior:'instant'});
  },true);
}
