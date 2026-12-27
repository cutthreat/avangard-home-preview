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
  const chat = dialog.querySelector('[data-open-line]');
  const contacts = form.querySelector('.ask81-contact');
  const calculation = form.querySelector('.ask81-calculation');
  const letter = dialog.querySelector('.ask81-letter');
  const local = false;
  // In the local preparation flow, retain only the person's input for a deliberate handoff.
  const followup = local ? document.createElement('div') : null;
  if (followup) {
    followup.className = 'written-preview ask81-followup';
    followup.hidden = true;
    followup.innerHTML = '<div><button type="button" class="button-primary" data-signal="message">Обсудить сделку</button>' +
      '<a class="button-secondary" href="mailto:info@avangard.by">Написать на почту</a></div>';
    result.after(followup);
    const chatButton = followup.querySelector('button');
    chatButton.addEventListener('click', () => {
      if (current?.prepared && window.av81PreviewChat)
        window.av81PreviewChat.open(preparedText(current.prepared), chatButton, form.dataset.chatTopic);
    });
  }
  const preparedText = item => [item.message, 'Имя: ' + item.name, 'Телефон: ' + item.phone].join('\n');
  const drafts = new Map();
  const fields = form.elements;
  const posBuyout = dialog.classList.contains('ask81-pos');
  let trigger, current, address, balance = false, paymentInquiry = false;
  const again = dialog.querySelector('[data-ask-again]');
  again.addEventListener('click',()=>{
    if (current.prepared) {
      question.value = current.prepared.message;
      name.value = current.prepared.name;
      phone.value = current.prepared.phone;
      consent.checked = false;
      current.question = current.prepared.message;
      delete current.prepared;
    }
    delete current.receipt;
    delete current.letter;
    display();
    focusOn(balance ? fields.contractNumber : question);
  });
  const question = fields.message;
  // Preserve the visible topic when a question is handed to the chat.
  // Contract-balance requests use their dedicated, validated draft instead.
  form.avRequestText = () => [subject.textContent.trim(), question.value.trim()].filter(Boolean).join('\n');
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
  const purposes = {
    balance: {
      title:'Остаток по договору', detail:'Сколько ещё нужно внести по договору.',
      request:'Прошу сообщить остаток по договору с учётом поступивших платежей.'
    },
    buyout: {
      title:'Полный выкуп', detail:'Сколько нужно для выкупа имущества.',
      request:'Прошу рассчитать сумму полного выкупа имущества.'
    },
    payment: {
      title:'Ближайший платёж', detail:'Когда и сколько платить по графику.',
      request:'Прошу сообщить сумму и срок ближайшего платежа по графику.'
    }
  };
  function today() {
    const now = new Date();
    return [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-');
  }
  function calculationRequest() {
    const date = fields.calculationDate.value.split('-').reverse().join('.');
    if (posBuyout) {
      const text = [trigger.dataset.askRequest, 'Номер договора: ' + fields.contractNumber.value.trim(),
        'Дата договора: ' + date, question.value.trim() && 'Комментарий: ' + question.value.trim()]
        .filter(Boolean).join('\n');
      return {message:text, text};
    }
    const isPaymentDate = paymentInquiry && fields.calculation.value === 'payment';
    const request = isPaymentDate ? 'Прошу уточнить сумму платежа по графику на указанную дату.' : purposes[fields.calculation.value].request;
    const message = [request, 'Номер договора: ' + fields.contractNumber.value.trim(),
      (isPaymentDate ? 'Дата платежа: ' : 'Дата расчёта: ') + date, question.value.trim() && 'Комментарий: ' + question.value.trim()]
      .filter(Boolean).join('\n');
    return {message, text:message + '\n\nИмя: ' + name.value.trim() + '\nТелефон: ' + phone.value.trim()};
  }
  function updatePurpose() {
    if (posBuyout) {
      calculation.querySelector('.ask81-meaning').textContent =
        'Укажите данные договора. Вы сможете проверить запрос о сумме выкупа и документах перед отправкой.';
      return;
    }
    const {title, detail} = purposes[fields.calculation.value];
    const isPaymentDate = paymentInquiry && fields.calculation.value === 'payment';
    calculation.querySelector('.ask81-meaning').textContent = isPaymentDate ? 'Укажите номер договора и дату платежа по графику.' : detail;
    calculation.querySelector('[for="ask81-date"]').textContent = isPaymentDate ? 'Дата платежа' : 'Дата расчёта';
    mail.href = 'mailto:' + address + '?subject=' + encodeURIComponent(isPaymentDate ? 'Платёж по договору на дату' : title);
  }
  if (letter) {
    const copy = letter.querySelector('[data-letter-copy]');
    copy.addEventListener('click', async () => {
      const draft = current;
      const text = letter.querySelector('textarea');
      try {
        await navigator.clipboard.writeText(text.value);
        if (draft === current && draft.letter) result.textContent = posBuyout ?
          'Текст скопирован. Вы можете вставить его в письмо или чат.' : 'Текст скопирован. Вставьте его в письмо для ' + address + '.';
      } catch {
        if (draft !== current || !draft.letter) return;
        text.focus();
        text.select();
        result.textContent = 'Скопируйте выделенный текст и отправьте его на ' + address + '.';
      }
    });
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
    if (field === fields.contractNumber && !/[\p{L}\p{N}]/u.test(field.value))
      return 'Укажите номер договора.';
    if (posBuyout && field === fields.calculationDate) {
      if (field.validity.rangeOverflow) return 'Дата договора не может быть в будущем.';
      if (!field.validity.valid || !/^\d{4}-\d\d-\d\d$/.test(field.value)) return 'Укажите дату договора.';
    }
    if (field === fields.calculationDate && (!field.validity.valid || !/^\d{4}-\d\d-\d\d$/.test(field.value)))
      return paymentInquiry && fields.calculation.value === 'payment' ? 'Укажите дату платежа.' : 'Укажите дату расчёта.';
    if (field === question && question.required && !question.value.trim())
      return cooperation() ? 'Опишите предложение.' : 'Напишите, что хотите уточнить.';
    if (field === name && !name.value.trim()) return 'Укажите имя.';
    if (field === phone) {
      const value = phone.value.trim().replace(/[ ()-]/g,'');
      if (!/^\+?\d{7,15}$/.test(value)) return 'Укажите телефон с кодом города или оператора.';
      if (balance && value.startsWith('+375') && value.length !== 13) return 'После +375 укажите 9 цифр.';
    }
    if (field === consent && !consent.checked) return 'Для ответа нужно согласие на обработку данных.';
    return '';
  }
  const inputs = calculation ? [fields.contractNumber,fields.calculationDate,name,phone,question,consent]
    : [question, name, phone, consent];
  function validRequest() {
    let first;
    for (const field of inputs) {
      if (field.matches(':disabled')) continue;
      const message = validate(field);
      error(field,message);
      if (message) first ||= field;
    }
    if (!first) return true;
    focusOn(first);
    track('invalid');
    return false;
  }
  function display() {
    const {pending, receipt, failure, letter:ready} = current;
    form.hidden = !!(receipt || ready);
    again.hidden = !form.hidden;
    again.textContent = balance ? 'Изменить запрос' : current.prepared ? 'Изменить вопрос' : 'Задать ещё один вопрос';
    if (followup) {
      followup.hidden = !(receipt && current.prepared);
      followup.querySelector('button').hidden = !window.av81PreviewChat;
      if (current.prepared) followup.querySelector('a').href = 'mailto:' + address + '?subject=' +
        encodeURIComponent(subject.textContent || 'Вопрос') + '&body=' + encodeURIComponent(preparedText(current.prepared));
    }
    const consentField = form.querySelector('.av-consent-field');
    consentField.hidden = !local && !balance;
    contacts.hidden = consentField.hidden || posBuyout;
    name.disabled = phone.disabled = contacts.hidden || !!pending;
    consent.disabled = consentField.hidden || !!pending;
    question.disabled = !!pending;
    if (calculation) {
      calculation.hidden = !balance;
      calculation.disabled = !balance || !!pending;
      letter.hidden = !ready;
      letter.querySelector('textarea').value = ready?.text || '';
      const open = letter.querySelector('[data-letter-open]');
      open.removeAttribute('href');
      if (ready) open.href = mail.href + '&body=' + encodeURIComponent(ready.text);
      if (posBuyout) {
        // Only the reviewed text can enter the chat. Editing invalidates a pending handoff.
        letter.dataset.chatTopic = form.dataset.chatTopic;
        letter.avChatDraft = () => ready && current.letter === ready ? ready.text : '';
      }
      mail.hidden = balance;
    }
    submit.disabled = !!pending;
    chat.disabled = !!pending;
    submit.textContent = posBuyout ? 'Подготовить запрос' : balance ? 'Подготовить письмо' : local ? (cooperation() ? 'Подготовить предложение' : 'Подготовить вопрос') : 'Открыть почту';
    result.textContent = pending ? 'Готовим обращение…' : ready ?
      (posBuyout && !chat.hidden ? 'Проверьте текст. Отправьте запрос на ' + address + ' из своей почты или вставьте его в чат.' :
      'Проверьте текст и отправьте письмо на ' + address + ' из своей почты.') : receipt ?
      'Данные подготовлены, но ещё не переданы специалисту. Выберите способ связи.' : failure || '';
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
    balance = !!calculation && (posBuyout || link.hasAttribute('data-ask-balance'));
    paymentInquiry = balance && link.hasAttribute('data-ask-payment');
    dialog.classList.toggle('ask81-balance', balance);
    form.dataset.chatTopic = key;
    heading.textContent = data.askTitle;
    subject.textContent = balance ? '' : title;
    question.required = !balance;
    question.rows = balance ? 2 : 3;
    address = posBuyout ? 'pos@avangard.by' : link.hasAttribute('data-ask-invest') ? 'invest@avangard.by' : 'info@avangard.by';
    mail.textContent = address;
    mail.href = 'mailto:'+address+'?subject='+encodeURIComponent(title);
    hint.textContent = [data.askHint, local || balance ? '' : 'Скопируйте текст и вставьте его в чат или письмо.'].filter(Boolean).join(' ');
    form.querySelector('[for="ask81-question"]').textContent = balance ? 'Комментарий (необязательно)' : cooperation() ? 'Ваше предложение' : 'Ваш вопрос';
    if (calculation) {
      name.value = current.name || '';
      phone.value = current.phone || '';
      chat.textContent = balance && window.av81LiveLine ? 'Скопировать и открыть чат' : 'Обсудить в чате';
      if (!posBuyout) form.querySelector('.ask81-paste').hidden = !balance || !window.av81LiveLine;
      if (balance) {
        contacts.after(question.parentElement);
        if (!posBuyout) fields.calculation.value = current.calculation || (paymentInquiry ? 'payment' : 'balance');
        fields.contractNumber.value = current.contractNumber || '';
        fields.calculationDate.max = posBuyout ? today() : '';
        fields.calculationDate.value = current.calculationDate ?? (paymentInquiry || posBuyout ? '' : today());
        updatePurpose();
        if (!posBuyout) form.avChatDraft = () => !current.pending && !form.hidden && validRequest() ? calculationRequest().text : '';
      } else {
        contacts.before(question.parentElement);
        fields.contractNumber.value = fields.calculationDate.value = '';
        delete form.avChatDraft;
      }
    }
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
      if (!current.pending && !current.receipt && !current.letter) track('close');
      if (posBuyout && current.letter) {
        // Reopen at the editable fields and ask for consent again, without losing the input.
        delete current.letter;
        display();
      }
      trigger?.focus({preventScroll:true});
    }
  });
  form.addEventListener('input',e=>{
    if (!current) return;
    if (calculation && ['calculation','contractNumber','calculationDate','name','phone'].includes(e.target.name)) {
      current[e.target.name] = e.target.value;
      if (e.target.name === 'calculation') updatePurpose();
    }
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
    if (!current || current.pending || current.receipt || current.letter || !validRequest()) return;
    const request = balance ? calculationRequest() : null;
    if (request && (posBuyout || !local)) {
      current.letter = request;
      track('email-intent');
      display();
      focusOn(result);
      return;
    }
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
      message:request ? request.message : subject.textContent+'\n'+question.value.trim(),consent:consent.checked
    });
    if (draft.body !== body) { draft.id = crypto.randomUUID(); draft.body = body; }
    const prepared = request ? null : {message:question.value.trim(), name:name.value.trim(), phone:phone.value.trim()};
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
      if (request) draft.letter = request;
      else {
        draft.receipt = receipt.id;
        draft.prepared = prepared;
        delete draft.question;
        delete draft.name;
        delete draft.phone;
      }
      delete draft.body;
      if (current===draft) {
        if (!request) form.reset();
        track('receipt');
      }
    } catch {
      draft.failure = request ? 'Не удалось подготовить письмо. Данные сохранены в форме. Повторите попытку или откройте чат.' :
        'Не удалось подтвердить отправку. Текст сохранён. Повторите попытку или напишите нам.';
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
