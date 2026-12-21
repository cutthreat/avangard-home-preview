(() => {
  const dialog = document.getElementById('ask81');
  if (!dialog || !dialog.showModal) return;
  const form = dialog.querySelector('form');
  const heading = dialog.querySelector('h2');
  const subject = dialog.querySelector('#ask81-subject');
  const hint = dialog.querySelector('#ask81-hint');
  const result = dialog.querySelector('.ask81-result');
  const mail = dialog.querySelector('[data-ask-mail]');
  const submit = form.querySelector('[type=submit]');
  const local = false;
  const drafts = new Map();
  const fields = form.elements;
  let trigger, current, address;
  const again = dialog.querySelector('[data-ask-again]');
  again.addEventListener('click',()=>{
    delete current.receipt;
    display();
    focusOn(question);
  });
  const question = fields.message;
  const name = fields.namedItem('name');
  const phone = fields.phone;
  const consent = fields.consent;
  const cooperation = () => trigger.dataset.askTopic === 'cooperation';
  // Analytics hook. Never include input, free text, selected IDs or contact data.
  function track(stage) {
    dialog.dispatchEvent(new CustomEvent('av:question',{bubbles:true,detail:{
      stage, topic:trigger.dataset.askTopic, channel:local?'preview':'email'
    }}));
  }
  if (!local) {
    form.querySelector('.ask81-contact').hidden = true;
    form.querySelector('.av-consent-field').hidden = true;
    name.disabled = phone.disabled = consent.disabled = true;
  }
  function error(field, message) {
    const container = field.closest('.ask81-field,.av-consent-field');
    let notice = container.querySelector('.ask81-error');
    if (!notice && message) {
      notice = document.createElement('small');
      notice.className = 'ask81-error';
      notice.id = 'ask81-error-' + field.name;
      container.append(notice);
    }
    if (!notice) return;
    notice.hidden = !message;
    notice.textContent = message;
    if (message) {
      field.setAttribute('aria-invalid','true');
      field.setAttribute('aria-describedby',notice.id);
    } else {
      field.removeAttribute('aria-invalid');
      if (field === question) field.setAttribute('aria-describedby',hint.id);
      else field.removeAttribute('aria-describedby');
    }
  }
  function validate(field) {
    if (field === question && !question.value.trim())
      return cooperation() ? 'Опишите предложение.' : 'Напишите, что хотите уточнить.';
    if (field === name && !name.value.trim()) return 'Укажите имя.';
    if (field === phone && (!/^\+?[0-9 ()-]+$/.test(phone.value.trim()) ||
        !/^[0-9]{7,15}$/.test(phone.value.replace(/\D/g,'')))) return 'Укажите телефон с кодом города или оператора.';
    if (field === consent && !consent.checked) return 'Для ответа нужно согласие на обработку данных.';
    return '';
  }
  const inputs = [question, name, phone, consent];
  function display() {
    const {pending, receipt, failure} = current;
    form.hidden = !!receipt;
    again.hidden = !receipt;
    for (const field of inputs) if (local || field === question) field.disabled = !!pending;
    submit.disabled = !!pending;
    submit.textContent = local ? (cooperation() ? 'Подготовить предложение' : 'Подготовить вопрос') : 'Открыть почту';
    result.textContent = pending ? 'Готовим обращение…' : receipt ?
      'Обращение подготовлено. Чтобы связаться со специалистом, напишите на ' + address + '.' : failure || '';
  }
  function focusOn(element) {
    element.focus({preventScroll:true});
    element.scrollIntoView({block:'nearest'});
  }
  function show(link) {
    trigger = link;
    const data = link.dataset;
    const choice = link.hasAttribute('data-ask-payout') ?
      document.querySelector('#payout-by-issue select') : null;
    const release = choice?.value ? choice.selectedOptions[0].textContent.trim() : '';
    const title = [data.askSubject,release].filter(Boolean).join(' · ');
    const key = data.askTopic + '|' + title;
    if (!drafts.has(key)) drafts.set(key,{});
    current = drafts.get(key);
    form.dataset.chatTopic = key;
    heading.textContent = data.askTitle;
    subject.textContent = title;
    address = link.hasAttribute('data-ask-invest') ? 'invest@avangard.by' : 'info@avangard.by';
    mail.textContent = address;
    mail.href = 'mailto:'+address+'?subject='+encodeURIComponent(title);
    hint.textContent = [data.askHint, local ? '' : 'Скопируйте текст и вставьте его в чат или письмо.'].filter(Boolean).join(' ');
    form.querySelector('[for="ask81-question"]').textContent = cooperation() ? 'Ваше предложение' : 'Ваш вопрос';
    for (const field of inputs) error(field,'');
    question.value = link.closest('.programme-question')?.querySelector('textarea')?.value ?? current.question ?? data.askDraft ?? '';
    consent.checked = false;
    display();
    dialog.showModal();
    dialog.scrollTop = 0;
    heading.focus({preventScroll:true});
    track('open');
  }
  for (const a of document.querySelectorAll('main a[data-ask-topic]')) {
    const inline = a.closest('.programme-question')?.querySelector('[data-inline-question]');
    if (inline && a.closest('#lease-faq') && document.querySelector('#contact.lp81-inquiry')) {
      // A question is an alternative to a quote. Collect it once, inside the dialog.
      inline.remove();
      a.closest('.programme-question').classList.replace('programme-question', 'lp81-faq-link');
      a.textContent = 'Задать свой вопрос';
    } else if (inline) {
      inline.hidden = false;
      a.textContent = local ? 'Продолжить' : 'Выбрать способ связи';
      a.className = 'button-secondary';
      a.setAttribute('aria-label', a.textContent + ' по программе');
    }
    a.setAttribute('aria-haspopup','dialog');
    a.setAttribute('aria-controls',dialog.id);
    a.addEventListener('click',e=>{
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      show(a);
    });
  }
  dialog.querySelector('.ask81-close').onclick = () => dialog.close();
  dialog.addEventListener('close',()=>{
    if (!dialog.open) {
      if (!current.pending && !current.receipt) track('close');
      trigger?.focus({preventScroll:true});
    }
  });
  form.addEventListener('input',e=>{
    if (!inputs.includes(e.target)) return;
    if (e.target===question) {
      current.question=question.value;
      const inline = trigger?.closest('.programme-question')?.querySelector('textarea');
      if (inline) inline.value = question.value;
    }
    if (e.target.hasAttribute('aria-invalid')) error(e.target,validate(e.target));
  });
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if (!current || current.pending || current.receipt) return;
    let first;
    for (const field of inputs) {
      if (field.disabled) continue;
      const message = validate(field);
      error(field,message);
      if (message) first ||= field;
    }
    if (first) { focusOn(first); track('invalid'); return; }
    if (!local) {
      track('email-intent');
      try {
        await navigator.clipboard.writeText(question.value.trim());
        result.textContent = 'Текст скопирован. Вставьте его в письмо и отправьте самостоятельно.';
        location.href = mail.href;
      } catch {
        question.select();
        result.textContent = 'Скопируйте текст и отправьте его на ' + address + '.';
      }
      return;
    }
    track('submit');
    const draft = current;
    const body = JSON.stringify({
      name:name.value.trim(),phone:phone.value.trim(),company:'',email:'',
      topic:cooperation()?'Сотрудничество':trigger.dataset.askTopic==='general'?'Общие вопросы':'Консультация',
      message:subject.textContent+'\n'+question.value.trim(),consent:consent.checked
    });
    if (draft.body !== body) { draft.id = crypto.randomUUID(); draft.body = body; }
    draft.pending = true;
    draft.failure = '';
    display();
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(),15000);
    try {
      const response = await fetch('/api/demo-feedback',{method:'POST',signal:controller.signal,
        headers:{'Content-Type':'application/json','Idempotency-Key':draft.id},body});
      if (!response.ok) throw Error();
      const receipt = await response.json();
      if (!receipt.id) throw Error();
      draft.receipt = receipt.id;
      delete draft.question;
      delete draft.body;
      if (current===draft) {
        form.reset();
        track('receipt');
      }
    } catch {
      draft.failure = 'Не удалось подтвердить отправку. Текст сохранён. Повторите попытку или напишите нам.';
      if (current===draft) track('error');
    } finally {
      clearTimeout(timeout);
      draft.pending=false;
      if (current===draft) {
        display();
        if (dialog.open) focusOn(result);
      }
    }
  });
})();