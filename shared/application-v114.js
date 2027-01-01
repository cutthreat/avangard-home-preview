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
  const comment = document.createElement('label');
  comment.className = 'application-comment';
  comment.innerHTML = 'Ваш комментарий <small>Необязательно</small><textarea name="comment" rows="2" maxlength="1500" placeholder="Что важно учесть при расчёте?"></textarea>';
  (form.querySelector('.av-consent-field') || submit).before(comment);
  // The local receiver is only a preparation step: offer an explicit handoff.
  const localNext = testReceiver ? document.createElement('div') : null;
  if (localNext) {
    localNext.className = 'written-preview av-request-next';
    localNext.hidden = true;
    localNext.innerHTML = '<div><button type="button" class="button-primary" data-deal-chat data-signal="message">Обсудить сделку</button>' +
      '<a class="button-secondary" href="mailto:info@avangard.by">Написать на почту</a>' +
      '<button type="button" class="text-link" data-copy-comment>Скопировать сообщение</button></div>' +
      '<p role="status"></p>';
    const chat = localNext.querySelector('[data-deal-chat]');
    chat.hidden = !(window.av81LiveLine || window.av81PreviewChat);
    chat.setAttribute('aria-haspopup', 'dialog');
    const copyStatus = localNext.querySelector('[role=status]');
    const localDraft = () => {
      if (localNext.hidden || pending) return '';
      const entered = form.avRequestText ? form.avRequestText() : form.avOfferText ? form.avOfferText() :
        [form.elements.offer?.value.trim(), form.elements.comment?.value.trim()].filter(Boolean).join('\n');
      return [phone.value.trim() && 'Телефон: ' + phone.value.trim(), entered].filter(Boolean).join('\n');
    };
    const invalidateNext = () => {
      if (localNext.hidden) return;
      localNext.hidden = true;
      if (form.avChatDraft === localDraft) delete form.avChatDraft;
      status.textContent = '';
      copyStatus.textContent = '';
    };
    for (const type of ['input', 'change', 'reset']) form.addEventListener(type, invalidateNext);
    localNext.querySelector('[data-copy-comment]').addEventListener('click', async () => {
      const text = localDraft();
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        copyStatus.textContent = 'Сообщение скопировано. Вставьте его в письмо.';
      } catch {
        const manual = document.createElement('textarea');
        manual.readOnly = true;
        manual.value = text;
        manual.setAttribute('aria-label', 'Текст обращения');
        copyStatus.textContent = 'Скопируйте выделенный текст.';
        copyStatus.append(manual);
        manual.focus();
        manual.select();
      }
    });
    // Keep the result before its follow-up actions in reading and visual order.
    const sendArea = submit.closest('.calc81-request-send');
    if (sendArea) sendArea.after(status, localNext);
    else form.append(status, localNext);
    localNext.activate = () => {
      localNext.hidden = false;
      form.avChatDraft = localDraft;
    };
    localNext.updateMail = () => {
      if (localNext.hidden) return;
      localNext.querySelector('a[href^="mailto:"]').href = 'mailto:info@avangard.by?subject=' +
        encodeURIComponent(container.dataset.mailSubject || 'Заявка на лизинг') + '&body=' + encodeURIComponent(localDraft());
    };
  }
  // Include the visible calculation in a customer-controlled draft, without posting it.
  if (launch && !form.avRequestText) {
    form.avRequestText = () => {
      const selection = mode?.value || 'annuity';
      const details = calculateSnapshot(selection);
      if (!details) return '';
      const keys = ['Имущество', 'Программа', 'Клиент', 'Валюта', 'Стоимость', 'Источник стоимости', 'Условия расчёта',
        'Аванс', 'Срок', 'График', 'Сумма финансирования', 'Желаемый платёж',
        'Первый платёж', 'Последний платёж', 'Всего с авансом и выкупом', 'Выкуп'];
      const lines = keys.filter(key => details[key] !== undefined && details[key] !== null && details[key] !== '')
        .map(key => key + ': ' + (key === 'График'
          ? ({annuity: 'Равные', diff: 'Убывающие', both: 'Равные и убывающие'}[selection] || details[key])
          : details[key]));
      const offer = form.elements.offer;
      if (offer && !offer.disabled && offer.value.trim()) lines.push('Предложение продавца: ' + offer.value.trim());
      const comment = form.elements.comment?.value.trim();
      if (comment) lines.push('Комментарий: ' + comment);
      return lines.length ? ['Предварительный расчёт', ...lines].join('\n') : '';
    };
  }
  if (preview) {
    const heading = form.querySelector('h3');
    if (heading) heading.textContent = 'Обсудить расчёт';
    const offer = form.elements.offer;
    if (offer && !form.querySelector('[data-comparison]')) {
      const help = document.createElement('p');
      help.className = 'lc-hint';
      help.textContent = form.closest('.ap114') ? 'Файл приложите к письму вручную.' :
        'Если предложение в файле, приложите его к письму вручную.';
      offer.closest('label')?.after(help);
    }
    const secondary = document.querySelector('[data-programme-request]');
    if (secondary && container.closest('#calculator-section')) {
      secondary.textContent = 'Обсудить расчёт';
      const intro = secondary.parentElement.querySelector('p');
      if (intro) intro.textContent = 'Проверьте параметры, добавьте комментарий и выберите способ связи.';
    }
    if (launch) {
      launch.dataset.draft = '';
      launch.textContent = 'Обсудить расчёт';
    }
    prepareWrittenPreview(form, submit, channel, () => {
      const details = calculateSnapshot(mode?.value || 'annuity');
      if (!details) return '';
      const offer = form.elements.offer;
      if (!offer.disabled && offer.value.trim()) details['Предложение продавца'] = offer.value.trim();
      return details;
    });
  } else {
    submit.textContent = cms ? 'Отправить заявку' : 'Подготовить заявку';
    channel.hidden = !cms;
    channel.textContent = cms ? 'Специалист свяжется с вами по указанному телефону.' : '';
  }

  // A calculator can be reopened for another asset. Keep notes in this form only.
  const quotes = new Map();
  let quoteKey;
  form.addEventListener('reset', () => {
    quotes.clear();
    quoteKey = undefined;
  });
  function selectQuote(details) {
    const next = JSON.stringify([details['Клиент'], details['Имущество']]);
    if (quoteKey === next) return;
    const {offer, comment} = form.elements;
    if (quoteKey !== undefined) {
      quotes.set(quoteKey, {offer: offer.value, comment: comment.value});
      const saved = quotes.get(next);
      offer.value = saved?.offer ?? '';
      comment.value = saved?.comment ?? '';
      if (attachment?.files.length) {
        attachment.value = '';
        attachment.dispatchEvent(new Event('change', {bubbles:true}));
      }
      offer.dispatchEvent(new Event('change', {bubbles:true}));
    }
    quoteKey = next;
  }

  function setIdentity(subject, client) {
    identity.textContent = String(subject || '').replace(/(^|\s)в лизинг(?=\s|$|[.,])/gu,'$1в\u00a0лизинг');
    if (client) {
      const audience = document.createElement('span');
      audience.className = 'request-client';
      audience.style.display = 'block';
      audience.style.fontWeight = '450';
      audience.textContent = String(client).replace(/или ИП$/u,'или\u00a0ИП');
      if (subject) identity.append(' ');
      identity.append(audience);
    }
    identity.hidden = !identity.textContent;
  }

  function refresh() {
    if (form.hidden) return;
    const selection = mode?.value || 'annuity';
    const details = calculateSnapshot(selection);
    if (renderReview && details) {
      selectQuote(details);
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
    const choice = form.querySelector('.subject81');
    setIdentity(choice ? details?.['Объект'] : container.dataset.selectedSubject || details?.['Имущество'],
      choice ? '' : details?.['Клиент']);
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
    const contact = phone.value.trim().replace(/[\s()-]/g, '');
    const digits = contact.replace(/\D/g, '');
    phone.setCustomValidity(/^\+?[\d\s()-]+$/.test(contact) && digits.length >= 7 && digits.length <= 15 && (!contact.startsWith('+375') || digits.length === 12)
      ? '' : 'Введите номер телефона полностью.');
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
    const application = {phone: contact, consent: true, calculation: details, comment: form.elements.comment.value.trim()};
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
    status.textContent = 'Готовим заявку…';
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
      if (localNext) {
        localNext.activate();
        status.textContent = 'Данные подготовлены, но ещё не переданы специалисту. Выберите способ связи.';
        const tyreReview = container.closest('.lp81-inquiry')?.querySelector(
          '[data-tires-request]:not([hidden]) [data-tires-review]:not([hidden])');
        const housingReview = container.closest('.lp81-inquiry')?.querySelector('.lp81-example-review:not([hidden])');
        if (launch && form.avRequestText) status.textContent += ' Проверьте параметры расчёта перед отправкой.';
        else if (renderReview || tyreReview || housingReview) status.textContent += ' Параметры расчёта уточните при обращении.';
        else if (container.hasAttribute('data-lp81-application')) {
          const selected = form.elements.subject?.value?.trim() ||
            form.querySelector('.subject81-control #subject-value')?.textContent?.trim();
          if (selected && selected !== 'Не выбрано' && form.avChatSubject?.()?.title !== selected)
            status.textContent += ' Выбранный вид имущества уточните при обращении.';
        }
        if (container.dataset.chatSubject) status.textContent += ' В чате укажите: ' + container.dataset.chatSubject + '.';
      } else status.textContent = 'Заявка подготовлена. Для передачи специалисту откройте чат или напишите на info@avangard.by.';
      if (file) status.textContent += ' Приложите файл «' + file.name + '» вручную.';
      if (wasOpen && container.isConnected && !container.closest('dialog:not([open])')) status.focus();
      previousPayload = '';
      previousAttachment = undefined;
    } catch {
      status.textContent = 'Не удалось подтвердить отправку. Проверьте соединение и повторите с теми же данными.';
    } finally {
      pending = false;
      form.removeAttribute('aria-busy');
      for (const [control, disabled] of previousAvailability) control.disabled = disabled;
      localNext?.updateMail();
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
    open, refresh, setIdentity, returnToCalculation,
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
    form.elements.message.required = false;
  }
  button.disabled = false;
  button.textContent = 'Выбрать способ связи';
  channel.hidden = true;
  const text = form.elements.comment || form.elements.message;
  const context = document.createElement('input');
  context.type = 'hidden';
  context.name = 'application_context';
  const draft = document.createElement('div');
  draft.className = 'written-preview';
  draft.hidden = true;
  draft.innerHTML = '<p role="status"></p><div><button type="button" class="button-primary" data-open-line hidden>Обсудить сделку</button>' +
    '<button class="text-link" type="button" data-copy-comment>Скопировать комментарий</button>' +
    '<a class="button-secondary" href="mailto:info@avangard.by">Открыть почту</a></div>';
  form.append(context,draft);
  if (form.dataset.mailSubject) draft.querySelector('a[href^="mailto:"]').href =
    'mailto:info@avangard.by?subject=' + encodeURIComponent(form.dataset.mailSubject);
  const chat = draft.querySelector('[data-open-line]');
  if (window.av81LiveLine || window.av81PreviewChat) { chat.hidden=false; chat.setAttribute('aria-haspopup','dialog'); }
  const status = draft.querySelector('p');
  const copy = draft.querySelector('[data-copy-comment]');
  const toCopy = () => form.avRequestText ? form.avRequestText() : form.avOfferText ? form.avOfferText() : text.value.trim();
  const isRequest = Boolean(form.avRequestText || form.avOfferText);
  if (isRequest) copy.textContent = 'Скопировать запрос';
  const localAttachment = form.querySelector(':is([data-proposal-workspace],[data-comparison]) input[type="file"]');
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(toCopy());
      status.textContent = (isRequest ? 'Запрос скопирован. Вставьте его в письмо.' : 'Комментарий скопирован. Вставьте его в письмо.') +
        (localAttachment?.files.length ? ' Приложите выбранный файл вручную.' : '');
    } catch {
      if (isRequest) {
        const manual = document.createElement('textarea');
        manual.readOnly = true;
        manual.value = toCopy();
        manual.setAttribute('aria-label', 'Текст запроса');
        status.textContent = 'Скопируйте выделенный запрос вручную.';
        status.append(manual);
        manual.focus(); manual.select();
      } else {
        text.focus(); text.select();
        status.textContent = 'Скопируйте выделенный комментарий вручную.';
      }
    }
  };
  function invalidate(event) {
    if (event.target === text) {
      copy.hidden = !toCopy();
      status.textContent = contextualHint();
      return;
    }
    draft.hidden = true;
    context.value = '';
  }
  function hint(){
    if (isRequest && toCopy()) return window.av81LiveLine
      ? 'При открытии чата запрос скопируется. Вставьте его в сообщение и проверьте перед отправкой. Для письма нажмите «Скопировать запрос», откройте почту, вставьте текст и отправьте письмо.' +
        (localAttachment?.files.length ? ' Файл приложите вручную.' : '')
      : 'Скопируйте запрос и вставьте его в чат или письмо.' +
        (localAttachment?.files.length ? ' Файл приложите вручную.' : '');
    if (window.av81LiveLine) return (text.value.trim()
      ? 'При открытии чата комментарий скопируется. Вставьте и отправьте его самостоятельно.'
      : 'Откройте чат или напишите на info@avangard.by.') +
      (localAttachment?.files.length ? ' Приложите файл вручную.' : '');
    return (text.value.trim() ? 'Вставьте свой комментарий в письмо для info@avangard.by.' : 'Адрес для письма — info@avangard.by.') +
      (localAttachment?.files.length ? ' Приложите выбранный файл вручную.' : '');
  }
  function contextualHint() {
    if (form.closest('.ap114') && isRequest && toCopy() && window.av81LiveLine)
      return 'Запрос ещё не отправлен. При открытии чата текст скопируется: вставьте его и отправьте. Для письма скопируйте запрос, вставьте в письмо и отправьте.' +
        (localAttachment?.files.length ? ' Файл приложите вручную.' : '');
    return 'Чтобы специалист получил запрос, отправьте сообщение. ' + hint() + (form.dataset.chatSubject && !chat.hidden ? ' В чате укажите: ' + form.dataset.chatSubject + '.' : '');
  }
  for (const type of ['input','change','reset']) form.addEventListener(type,invalidate);
  form.addEventListener('submit', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!form.reportValidity()) { form.querySelector(':invalid')?.focus(); return; }
    const details = compose();
    if (!details) return;
    const file = localAttachment?.files[0];
    context.value = JSON.stringify(file ? {...details, attachmentName:file.name} : details);
    copy.hidden = !toCopy();
    draft.hidden = false;
    status.textContent = contextualHint();
    (chat.hidden ? draft.querySelector('a') : chat).focus({preventScroll:true});
    const contactSection = form.closest('.ap114 #contact');
    if (contactSection && matchMedia('(min-width: 761px)').matches &&
        contactSection.getBoundingClientRect().height + 112 <= window.innerHeight) {
      contactSection.scrollIntoView({block:'start',behavior:'instant'});
    } else draft.scrollIntoView({block:'nearest',behavior:'instant'});
  },true);
}
