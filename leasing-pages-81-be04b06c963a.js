(() => {
  const page = document.querySelector('.lp81') || document.querySelector('[data-lp81-application]')?.closest('main');
  if (!page) return;
  const offline = document.querySelector('meta[name="av-offline-root"]') || location.protocol === 'file:';


  function focusSection(target) {
    const heading = document.getElementById(target.getAttribute('aria-labelledby')) ||
      target.querySelector('h2') || target;
    heading.tabIndex = -1;
    heading.focus({preventScroll: true});
  }

  function initPageNavigation(nav) {
    const header = document.querySelector('.v81-header');
    const toggle = nav.querySelector('.lp81-jump-toggle');
    const label = nav.querySelector('.lp81-jump-current');
    const defaultLabel = label.textContent;
    const sections = new Map([...nav.querySelectorAll('a[href^="#"]')].map(link => [
      link, document.getElementById(link.hash.slice(1)),
    ]));
    // Keep a direct route to the form as the reader works through the terms.
    const application = nav.querySelector('ul a[href="#contact"]');
    const destination = application && sections.get(application);
    let shortcut;
    const contactLabel = 'К заявке';

    if (destination?.querySelector('form') && page.classList.contains('lp81')) {
      shortcut = application.cloneNode(true);
      shortcut.className = 'lp81-shortcut';
      shortcut.removeAttribute('aria-current');
      shortcut.textContent = contactLabel;
      application.closest('li').classList.add('lp81-application-item');
      nav.append(shortcut);
    }
    let active;
    let anchorTop = 0;
    let readingLine = 0;

    function updateCurrent() {
      const fragment = location.hash;
      const bottomLimit = Math.abs(document.documentElement.scrollHeight - innerHeight - scrollY) <= 2;
      let visible, reached, next;
      let nearestTop = -Infinity, previousBottom = -Infinity, nextTop = Infinity;
      for (const [link, target] of sections) {
        if (!target) continue;
        const {top, bottom} = target.getBoundingClientRect();
        if (bottom <= top) continue;

        // At the end of a page several links can share a single scroll position.
        // Respect the chosen fragment only while its heading is actually at the destination.
        if (link.hash === fragment && top >= anchorTop - 3 && top < innerHeight &&
            (top <= anchorTop + 3 || bottomLimit)) reached = link;
        if (top <= readingLine && top >= nearestTop) {
          visible = link;
          nearestTop = top;
          previousBottom = bottom;
        } else if (top > readingLine && top < nextTop) {
          next = link;
          nextTop = top;
        }
      }

      // In a gap, follow the next heading only after the previous block passes the bar.
      if (previousBottom < readingLine && next && nextTop <= readingLine + 80) visible = next;
      if (reached) visible = reached;
      if (destination) {
        const form = destination.getBoundingClientRect();
        if (form.bottom > anchorTop && form.top < innerHeight && destination.contains(document.activeElement)) {
          visible = application;
        }
      }
      if (shortcut) {
        // The end of a short page may prevent the form reaching the reading line.
        // Keep the action stable when the first field receives focus or the keyboard opens.
        const formTop = destination.getBoundingClientRect().top;
        const atForm = visible === application || formTop <= Math.max(readingLine, innerHeight * .43);
        const next = atForm ? '#main' : '#contact';
        if (shortcut.hash !== next) {
          shortcut.textContent = atForm ? 'К началу' : contactLabel;
          shortcut.setAttribute('href', next);
        }
      }
      if (visible === active) return;
      active?.removeAttribute('aria-current');
      visible?.setAttribute('aria-current', 'location');
      label.textContent = visible?.textContent || defaultLabel;
      active = visible;
    }

    function updateGeometry() {
      const headerStyle = getComputedStyle(header);
      const headerHeight = ['sticky', 'fixed'].includes(headerStyle.position)
        ? Math.max(0, header.offsetHeight + (parseFloat(headerStyle.top) || 0)) : 0;
      page.style.setProperty('--lp81-sticky-top', `${headerHeight}px`);
      const barHeight = getComputedStyle(nav).position === 'sticky' ? nav.offsetHeight : 0;
      const scrollPadding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const clearance = headerHeight + barHeight + 18;
      page.style.setProperty('--lp81-anchor-offset', `${Math.max(0, clearance - scrollPadding)}px`);
      anchorTop = clearance;
      readingLine = clearance + Math.max(8, barHeight / 2);
      updateCurrent();
    }

    const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
    const close = () => toggle.setAttribute('aria-expanded', 'false');
    toggle.addEventListener('click', () => toggle.setAttribute('aria-expanded', String(!isOpen())));
    nav.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !isOpen()) return;
      close();
      toggle.focus();
    });
    nav.addEventListener('focusout', event => {
      if (event.relatedTarget && !nav.contains(event.relatedTarget)) close();
    });
    document.addEventListener('pointerdown', event => {
      if (isOpen() && !nav.contains(event.target)) close();
    });
    nav.addEventListener('click', event => {
      const link = event.target.closest('a');
      const target = shortcut && link === shortcut ? document.querySelector(link.hash) : sections.get(link);
      if (!target || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const moveFocus = isOpen() || event.detail === 0;
      close();
      if (location.hash !== link.hash) history.pushState(history.state, '', link.hash);
      if (target.id === 'main') {
        focusSection(target.querySelector('h1') || target);
        window.scrollTo({top:0,behavior:'instant'});
        return;
      }
      revealFragment(link.hash);
      if (moveFocus) focusSection(target);
      target.scrollIntoView({block: 'start'});
      // No scroll event is emitted if both headings are already in view.
      updateCurrent();
    });

    nav.dataset.ready = '';
    const geometry = new ResizeObserver(updateGeometry);
    geometry.observe(header);
    geometry.observe(nav);
    geometry.observe(page);
    document.fonts?.ready.then(updateGeometry);
    window.addEventListener('resize', updateGeometry);
    window.addEventListener('hashchange', updateCurrent);
    window.addEventListener('pageshow', updateCurrent);
    window.addEventListener('scroll', updateCurrent, {passive: true});
    destination?.addEventListener('focusin', updateCurrent);
    destination?.addEventListener('focusout', () => requestAnimationFrame(updateCurrent));
    updateGeometry();
  }

  const navigation = page.querySelector('.lp81-jump');
  if (navigation) initPageNavigation(navigation);

  function revealFragment(hash) {
    const target = document.getElementById(hash.slice(1));
    if (!target || !page.contains(target)) return;
    let expanded = false;
    for (let disclosure = target.closest('details'); disclosure; disclosure = disclosure.parentElement.closest('details')) {
      if (!disclosure.open) {
        disclosure.open = true;
        expanded = true;
      }
    }
    if (expanded) target.scrollIntoView({block: 'start', behavior: 'instant'});
  }

  page.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link && !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      revealFragment(link.hash);
      const target = document.getElementById(link.hash.slice(1));
      if (event.detail === 0 && link.matches('.lp81-step-link:not([data-calculator-open])') && target) {
        requestAnimationFrame(() => focusSection(target));
      }
    }
  });
  window.addEventListener('hashchange', () => revealFragment(location.hash));
  revealFragment(location.hash);

  const container = document.querySelector('[data-lp81-application]');
  if (!container) return;

  const {audience, subjectProgram} = container.dataset;
  const form = container.querySelector('form');
  const subject = form.elements.subject;
  const region = form.elements.region;
  const attachment = form.elements.attachment;
  const proposalWorkspace = form.querySelector('[data-proposal-workspace]');
  const comparison = form.querySelector('[data-comparison]');
  const terms = [...form.querySelectorAll('[data-comparison] [data-term]')];
  comparison?.addEventListener('invalid', () => { comparison.open = true; }, true);
  // Preserve the original input while editing. Only monetary amounts may
  // contain thousands groups, and never spaces in the fractional part.
  function parseTerm(field) {
    const raw = field.value.trim();
    if (!raw) return {value:'', error:''};
    const months = field.name === 'compare_months';
    const percent = field.name === 'compare_advance';
    if (months) {
      if (!/^\d{1,3}$/.test(raw) || Number(raw) < 1) {
        return {error:'Укажите целое число месяцев от 1 до 999 без пробелов.'};
      }
      return {value:String(Number(raw)), error:''};
    }
    if (percent) {
      if (!/^\d{1,3}(?:[.,]\d{1,2})?$/.test(raw) || Number(raw.replace(',', '.')) > 100) {
        return {error:'Укажите от 0 до 100 без пробелов, например 20 или 20,5.'};
      }
      return {value:raw.replace('.', ','), error:''};
    }
    if (!/^(?:\d{1,12}|\d{1,3}(?:[ \u00a0\u202f]\d{3}){1,3})(?:[.,]\d{1,2})?$/.test(raw)) {
      return {error:'Введите сумму, например 35 001,20 или 35001.20.'};
    }
    const [whole, fraction = ''] = raw.replace(/[ \u00a0\u202f]/g,'').split(/[.,]/);
    if (field.name === 'compare_price' && !/[1-9]/.test(whole + fraction)) {
      return {error:'Цена должна быть больше нуля.'};
    }
    const digits = whole.replace(/^0+(?=\d)/,'').replace(/\B(?=(\d{3})+(?!\d))/g,' ');
    return {value:digits + ',' + fraction.padEnd(2,'0'), error:''};
  }
  const termNotices = new WeakMap();
  function termFeedback(field, message) {
    let note = termNotices.get(field);
    if (!note && !message) return;
    if (!note) {
      note = document.createElement('span');
      const row = field.closest('.comparison-grid');
      if (row) row.style.alignItems = 'start';
      note.id = 'lp81-error-' + field.name;
      note.className = 'v81-field-error';
      note.setAttribute('aria-live','polite');
      field.setAttribute('aria-label', field.dataset.term);
      field.after(note);
      termNotices.set(field,note);
    }
    if (message) {
      field.setAttribute('aria-invalid','true');
      field.setAttribute('aria-describedby',note.id);
    } else {
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
    }
    note.hidden = !message;
    if (note.textContent !== message) note.textContent = message;
  }
  function validateTerm(field, show = false) {
    const {error} = parseTerm(field);
    field.setCustomValidity(error);
    termFeedback(field, show || field.hasAttribute('aria-invalid') ? error : '');
  }
  for (const field of terms) {
    field.addEventListener('input', () => validateTerm(field));
    field.addEventListener('blur', event => {
      if (event.relatedTarget?.type !== 'submit') validateTerm(field, true);
    });
    field.addEventListener('invalid', () => validateTerm(field, true));
  }
  form.addEventListener('reset', () => terms.forEach(field => {
    field.setCustomValidity('');
    termFeedback(field, '');
  }));
  function comparisonFields() {
    const values = [];
    for (const field of terms) {
      const {value, error} = parseTerm(field);
      if (error) return {};
      if (value) values.push(field.dataset.term + ' — ' + value);
    }
    return values.length ? {'Сравнение': [form.elements.compareCurrency.value, ...values].join('; ')} : {};
  }
  const optionalFields = form.querySelector('[data-lp81-optional-fields]');
  optionalFields?.addEventListener('invalid', () => { optionalFields.open = true; }, true);
  if (attachment) {
    const canUpload = Boolean(document.querySelector('meta[name="av-demo-attachments"][content="supported"]'));
    const upload = attachment.closest('.lp81-upload');
    const error = upload.querySelector('#lp81-proposal-error');
    const remove = upload.querySelector('[data-lp81-remove-file]');
    const fileName = upload.querySelector('[data-lp81-file-name]');
    attachment.disabled = !canUpload && !proposalWorkspace && !comparison;
    if (!canUpload && (proposalWorkspace || comparison)) {
      const help = upload.querySelector('#lp81-proposal-help');
      if (container.dataset.quotePair) {
        help.textContent = 'Один файл до 10 МБ (PDF, JPG, PNG или WebP). Файлы не отправляются автоматически. Если документов два, приложите оба к письму вручную или уточните в чате, как их передать.';
      } else {
        help.append(' Выбранный файл не отправляется автоматически: к письму приложите его вручную, а в чате уточните способ передачи.');
      }
    }
    if (!canUpload && !proposalWorkspace && !comparison) {
      (upload.closest('[data-optional-attachment]') || upload).hidden = true;
      const intro = container.closest('.lp81-inquiry')?.querySelector('.lp81-inquiry-intro > p');
      if (offline && intro) {
        const fallback = document.createElement('div');
        fallback.className = 'preview-alternatives';
        for (const el of intro.parentNode.querySelectorAll(':scope > details, :scope > a[href^="tel:"]')) fallback.append(el);
        if (fallback.childElementCount) intro.closest('.lp81-inquiry').append(fallback);
        if (form.elements.objectDescription && !form.elements.objectDescription.placeholder) {
          form.elements.objectDescription.placeholder = 'Модель или задача';
        }
      }
      if (intro && !intro.hasAttribute('data-request-instructions') && !page.hasAttribute('data-electronics-request')) intro.textContent = offline ? 'Добавьте ссылку на предложение продавца или опишите, что хотите приобрести.' : 'Укажите имущество и телефон. Можно добавить ссылку на предложение.';
      for (const trigger of page.querySelectorAll('a[href="#lease-offer"]')) {
        trigger.href = '#contact';
        trigger.textContent = 'Подготовить запрос';
      }
      if (location.hash === '#lease-offer') location.replace('#contact');
    }

    function updateAttachment() {
      const file = attachment.files[0];
      let message = '';
      if (file && (file.name.length > 255 || !/\.(pdf|jpe?g|png|webp)$/i.test(file.name))) {
        message = 'Выберите PDF или фото в формате JPG, PNG или WebP.';
      } else if (file && (!file.size || file.size > 10 * 1024 * 1024)) {
        message = 'Выберите непустой файл размером до 10 МБ.';
      }
      if (message && proposalWorkspace) message += ' Можно удалить файл и вставить список или ссылку.';
      attachment.setCustomValidity(message);
      attachment.setAttribute('aria-invalid', Boolean(message));
      error.textContent = message;
      fileName.textContent = file?.name || '';
      fileName.hidden = !file;
      remove.hidden = !file;
    }

    attachment.addEventListener('change', updateAttachment);
    remove.addEventListener('click', () => {
      attachment.value = '';
      attachment.dispatchEvent(new Event('change', {bubbles: true}));
      attachment.focus();
    });
    form.addEventListener('reset', () => queueMicrotask(updateAttachment));
  }
  const equipmentList = form.elements.equipmentList;
  const purpose = form.elements.purpose;
  if (proposalWorkspace) {
    const offer = form.elements.offer;
    const error = form.querySelector('[data-horeca-error]');

    function updateProposal() {
      const value = equipmentList.value.trim();
      const linkOnly = /^\S+$/.test(value) &&
        (/^(?:[a-z][a-z0-9+.-]*:\/\/|www\.)/i.test(value) ||
          /^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}(?:[/:?#]|$)/i.test(value));
      let message = '';
      offer.value = '';
      if (linkOnly) {
        try {
          const url = new URL(value.includes('://') ? value : 'https://' + value);
          if (!['https:', 'http:'].includes(url.protocol) || !url.hostname || url.username || url.password) {
            throw new Error('Invalid offer URL');
          }
          offer.value = url.href;
        } catch {
          message = 'Проверьте адрес ссылки или опишите оборудование текстом.';
        }
      } else if (!value && !attachment.files.length) {
        message = 'Добавьте список оборудования, ссылку или файл.';
      }
      equipmentList.setCustomValidity(message);
      equipmentList.removeAttribute('aria-invalid');
      error.textContent = '';
      error.hidden = true;
    }

    equipmentList.addEventListener('input', updateProposal);
    equipmentList.addEventListener('invalid', () => {
      equipmentList.setAttribute('aria-invalid', 'true');
      error.textContent = equipmentList.validationMessage;
      error.hidden = false;
    });
    attachment.addEventListener('change', updateProposal);
    form.addEventListener('reset', () => queueMicrotask(updateProposal));

    proposalWorkspace.addEventListener('dragover', event => {
      if (event.dataTransfer.types.includes('Files')) event.preventDefault();
    });
    proposalWorkspace.addEventListener('drop', event => {
      if (!event.dataTransfer.files.length) return;
      event.preventDefault();
      if (form.getAttribute('aria-busy') === 'true') return;
      if (event.dataTransfer.files.length !== 1) {
        error.textContent = 'Добавьте один файл.';
        error.hidden = false;
        return;
      }
      attachment.files = event.dataTransfer.files;
      attachment.dispatchEvent(new Event('change', {bubbles: true}));
    });

    for (const link of page.querySelectorAll('a[data-horeca-purpose]')) {
      link.addEventListener('click', event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (form.getAttribute('aria-busy') === 'true') return;
        purpose.value = link.dataset.horecaPurpose;
        purpose.dispatchEvent(new Event('change', {bubbles: true}));
        if (event.detail === 0) focusSection(container.closest('#contact'));
      });
    }
    updateProposal();
  }

  let housingExample = null;
  const exampleTemplate = page.querySelector('#lp81-example-review');
  if (exampleTemplate) {
    const contact = container.closest('#contact');
    const intro = contact.querySelector('.lp81-inquiry-intro');
    const note = intro.querySelector('p');
    const parts = exampleTemplate.content.cloneNode(true);
    const review = parts.querySelector('.lp81-example-review');
    const change = review.querySelector('[data-change-example]');
    const remove = review.querySelector('[data-remove-example]');
    const triggers = page.querySelectorAll('.lp81-example-cta');
    let originalSubject;
    let picked;
    review.hidden = true;
    const hotline = intro.querySelector('a[href^="tel:"]');
    intro.insertBefore(review, hotline);

    function clearExample(restoreSubject = true) {
      if (!housingExample) return;
      if (restoreSubject && subject) {subject.value = originalSubject; window.av81Choice?.(subject);}
      housingExample = null;
      picked.removeAttribute('aria-current');
      review.hidden = true;
      note.hidden = form.hidden = false;
      contact.classList.remove('lp81-has-example');
      // Removing a quote must invalidate the channel chooser just like selecting one.
      if (restoreSubject) form.dispatchEvent(new Event('change', {bubbles: true}));
      else request.refresh();
    }
    remove.addEventListener('click', () => {
      if (form.getAttribute('aria-busy') === 'true') return;
      clearExample();
      focusSection(contact);
    });
    subject?.addEventListener('change', () => clearExample(false));
    form.addEventListener('reset', () => clearExample(false));
    change.addEventListener('click', () => {
      const card = picked.closest('article');
      const hash = '#' + card.id;
      revealFragment(hash);
      if (location.hash !== hash) history.pushState(history.state, '', hash);
      picked.focus({preventScroll:true});
      card.scrollIntoView({block:'start'});
    });

    for (const button of triggers) {
      button.hidden = false;
      button.addEventListener('click', () => {
        if (form.getAttribute('aria-busy') === 'true') return;
        const card = button.closest('article');
        const name = card.querySelector('h3').textContent.trim();
        const {price, advance, term, client} = button.dataset;
        if (!housingExample) originalSubject = subject?.value;
        if (subject) subject.value = card.id === 'example-townhouse' ? 'Дом или таунхаус' : 'Квартира или апартаменты';
        window.av81Choice?.(subject);
        // These are reference inputs only. Never attribute a quoted price or an approved payment to the applicant.
        housingExample = {'Программа': 'По примеру · ' + name, 'Клиент': client,
          'Стоимость': price + ' (пример)', 'Аванс': advance, 'Срок': term};
        request.refresh();
        picked?.removeAttribute('aria-current');
        picked = button;
        picked.setAttribute('aria-current', 'true');
        review.querySelector('[data-example-name]').textContent = name;
        const keep = text => text.replaceAll(' ', '\u00a0');
        review.querySelector('[data-example-terms]').replaceChildren(
          client + ' · ' + keep(price), document.createElement('br'),
          'Аванс ' + advance.replace(/\([^)]+\)/, keep) + ' · ' + keep(term)
        );
        review.hidden = false;
        note.hidden = true;
        contact.classList.add('lp81-has-example');
        container.querySelector('.av-request-status').textContent = '';
        container.querySelector('[data-mail-retry]').hidden = true;
        form.dispatchEvent(new Event('change',{bubbles:true}));
        if (location.hash !== '#contact') history.pushState(history.state, '', '#contact');
        focusSection(contact);
        contact.scrollIntoView({block:'start'});
      });
    }
  }
  const picker = form.querySelector('.subject81');
  const selection = picker && setupSubject(picker);
  form.avChatSubject = () => {
    const chosen = selection?.();
    if (chosen?.['Тип'] && chosen?.['Имущество'])
      return {key: chosen['Тип'], title: chosen['Объект'] ||
        (chosen['Тип'] === picker.dataset.default && container.dataset.selectedSubject?.trim()) || chosen['Имущество']};
    const option = subject?.selectedOptions?.[0];
    const value = subject?.value?.trim();
    const title = option?.textContent.trim();
    return value && title ? {key: value, title} : null;
  };
  function setupSubject(node) {
    const entries = JSON.parse(node.dataset.catalogue);
    const control = node.querySelector('.subject81-control');
    const value = node.querySelector('#subject-value');
    const list = node.querySelector('#subject-options');
    const notice = node.querySelector('[role=status]');
    const client = form.elements.audience;
    const initial = node.dataset.default;
    let key = initial;
    let linked = Boolean(initial);
    const draftByItem = new Map();
    const itemFields = [form.elements.offer, form.elements.objectDescription,
      form.elements.compareCurrency, ...terms].filter(Boolean);
    const initialFields = itemFields.map(field => field.value);
    const permitted = () => {
      const selected = client?.value ? (client.value === 'Физическое лицо' ? 'personal' : 'business') : audience;
      return entries.filter(item => ['both','general'].includes(selected) || ['both',selected].includes(item.audience));
    };
    const current = () => permitted().find(item => item.key === key);
    function display() {
      const item = current();
      value.textContent = item ? item.title : 'Не выбрано';
      control.setAttribute('aria-expanded','false');
      list.hidden = true;
    }
    function close() {
      display();
      control.focus({preventScroll:true});
    }
    function select(next, message = '') {
      if (key !== next) {
        // initApplication creates the comment field after this picker is mounted.
        const comment = form.elements.comment;
        draftByItem.set(key, {values: itemFields.map(field => field.value), comment: comment?.value});
        const saved = draftByItem.get(next);
        // A general enquiry without a chosen object is still the same enquiry
        // when the visitor selects an object for the first time.
        const fromGeneralDraft = !key && !saved && (!initial || audience === 'general');
        if (fromGeneralDraft) draftByItem.delete(key);
        const attached = Boolean(attachment?.files.length);
        if (attached && !fromGeneralDraft) form.querySelector('[data-lp81-remove-file]')?.click();
        if (comment && !fromGeneralDraft) comment.value = saved?.comment ?? '';
        itemFields.forEach((field, index) => {
          if (!fromGeneralDraft) field.value = (saved?.values || initialFields)[index];
          field.setCustomValidity('');
          if (field.tagName === 'SELECT') window.av81Choice?.(field);
          if (terms.includes(field)) validateTerm(field);
          if (field === form.elements.offer) field.dispatchEvent(new Event('input', {bubbles: true}));
        });
        key = next;
        linked = Boolean(initial && next === initial);
        message ||= fromGeneralDraft ? '' : saved ? 'Восстановлены данные выбранного имущества.' :
          'Предмет изменён. Данные прежнего объекта исключены из заявки.';
        if (attached && !fromGeneralDraft) message += ' При необходимости выберите файл заново.';
        notice.textContent = message;
        node.dispatchEvent(new Event('change', {bubbles:true}));
      }
      close();
    }
    function option(label, action, checked = false) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      if (window.av81ChoiceImage && !/^(←|Очистить|Отмена)/.test(label)) {
        const icon = window.av81ChoiceImage(label,'subject');
        if (icon) button.prepend(icon);
      }
      if (checked) button.setAttribute('aria-current','true');
      button.onclick = action;
      list.append(button);
    }
    function show(group) {
      list.replaceChildren();
      list.hidden = false;
      control.setAttribute('aria-expanded','true');
      const items = permitted();
      if (group) {
        option('← Все категории', () => show());
        for (const item of items.filter(item => item.group === group)) {
          option(item.title, () => select(item.key), item.key === key);
        }
      } else {
        for (const [id,name] of new Map(items.map(i => [i.group,i.category]))) {
          option(name, () => show(id));
        }
      }
      if (key) option('Очистить выбор', () => select(''));
      option('Отмена', close);
      (list.querySelector('[aria-current]') || list.firstChild).focus();
    }
    control.onclick = () => list.hidden ? show(current()?.group || node.dataset.group) : close();
    node.addEventListener('keydown', event => {
      if (!list.hidden && event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    });
    form.addEventListener('focusin', event => {
      if (!node.contains(event.target)) display();
    });
    client?.addEventListener('change', () => {
      if (key && !current()) select('', 'Этот предмет недоступен выбранному клиенту. Выберите другой или оставьте поле пустым.');
    });
    form.addEventListener('reset', () => queueMicrotask(() => {
      draftByItem.clear();
      key = initial;
      linked = Boolean(initial);
      notice.textContent = '';
      display();
    }));
    display();
    return () => {
      const item = current();
      const model = linked && node.dataset.object;
      return {
        'Программа': linked ? subjectProgram : 'Общая заявка на лизинг',
        ...(item ? {'Группа': item.group, 'Тип': item.key, 'Имущество': item.title} : {}),
        ...(model ? {'Объект': model, 'Карточка': node.dataset.card} : {}),
      };
    };
  }

  if (form.elements.offer || form.elements.objectDescription || terms.length) {
    // Only information entered by the customer belongs in a manually shared draft.
    // Programme, audience and source stay in the structured application context.
    form.avOfferText = () => {
      const entered = name => {
        const field = form.elements[name];
        return field && !field.disabled ? field.value.trim() : '';
      };
      const comparison = comparisonFields()['Сравнение'];
      return [entered('objectDescription'), entered('offer'),
        comparison ? 'Условия предложения: ' + comparison : '', entered('comment')]
        .filter(Boolean).join('\n');
    };
  }
  // Keep the visible choice and object context in the request the customer shares.
  form.avRequestText = () => {
    const subject = form.avChatSubject()?.title || (!picker && container.dataset.selectedSubject?.trim());
    const client = form.elements.audience?.value?.trim() ||
      (!form.elements.audience && audience === 'business' ? 'Юридическое лицо или ИП' : '');
    const region = form.elements.region?.value?.trim();
    const entered = form.avOfferText ? form.avOfferText() : form.elements.comment?.value.trim() || '';
    const enteredLines = entered.split('\n');
    const context = [subject && 'Имущество: ' + subject, client && 'Клиент: ' + client,
      region && 'Регион: ' + region].filter(line => line && !enteredLines.includes(line));
    return [...context, entered].filter(Boolean).join('\n');
  };
  const request = initApplication(container, () => {
    const client = form.elements.audience?.value ||
      (audience === 'both' ? '' : audience === 'personal' ? 'Физическое лицо' : 'Юридическое лицо или ИП');
    if (selection) {
      const choice = selection();
      const description = form.elements.objectDescription?.value.trim();
      return {...choice, ...comparisonFields(), ...(page.dataset.category ? {'Категория':page.dataset.category} : {}), 'Источник': applicationSourcePage(),
        ...(audience !== 'general' && client ? {'Клиент':client} : {}),
        ...(description ? {'Описание':description} : {})};
    }
    const selected = subject?.value ?? container.dataset.selectedSubject;
    const description = form.elements.objectDescription?.value.trim();
    const program = region?.value ? subjectProgram + ' · ' + region.value : subjectProgram;
    const tireFacts = page.querySelector('[data-tires-request]')?.dataset.tiresFacts;
    return {
      ...(page.dataset.category ? {'Категория':page.dataset.category} : {}),
      'Программа': program, 'Имущество': description ? selected + ' · ' + description : selected, 'Клиент': client,
      'Стоимость': container.dataset.propertyPrice || 'Уточняется по объекту', 'Срок': 'По согласованию',
      'Источник': applicationSourcePage(),
      ...(equipmentList?.value.trim() && !form.elements.offer.value
        ? {'Список оборудования': equipmentList.value.trim()} : {}),
      ...(purpose?.value ? {'Цель проекта': purpose.value} : {}),
      ...(tireFacts ? JSON.parse(tireFacts) : {}),
      ...housingExample, ...comparisonFields(),
    };
  });

  // Do not promise a phone call when the selected channel does not collect a phone number.
  if (form.elements.phone?.disabled) {
    const intro = container.closest('.lp81-inquiry')?.querySelector('.lp81-inquiry-intro > p');
    if (intro && /телефон/i.test(intro.textContent)) {
      const revised = intro.textContent
        .replace(/Укажите телефон и приложите предложение или оставьте комментарий\./i, 'Приложите предложение или оставьте комментарий.')
        .replace(/Специалист свяжется с вами по указанному телефону\./i, 'Выберите удобный способ связи.')
        .replace(/Укажите имущество и телефон\./i, 'Укажите имущество.')
        .replace(/Укажите транспорт и телефон\./i, 'Укажите транспорт.')
        .replace(/Сообщите тип имущества и телефон\./i, 'Сообщите тип имущества.')
        .replace(/Выберите тип автомобиля и оставьте телефон\./i, 'Выберите тип автомобиля.')
        .replace(/Укажите телефон\.\s*/i, '')
        .replace(/Оставьте номер телефона\.\s*/i, '').trim();
      intro.textContent = !revised || /телефон/i.test(revised)
        ? 'Укажите, что вас интересует, и добавьте ссылку на предложение, если она есть.' : revised;
    }
  } else if (!(location.protocol === 'https:' &&
      document.querySelector('meta[name="av-form-channel"][content="cms"]') && window.AvLeadFormLibrary)) {
    const intro = container.closest('.lp81-inquiry')?.querySelector('.lp81-inquiry-intro > p');
    if (intro) intro.textContent = intro.textContent.replace(
      /Специалист свяжется с вами по указанному телефону\./i,
      'Укажите телефон и выберите удобный способ связи.');
  }

  form.addEventListener('change', request.refresh);
  form.addEventListener('reset', () => queueMicrotask(() => {
    if (!form.hidden) request.setIdentity(subject?.value || container.dataset.selectedSubject,
      form.elements.audience?.value ||
      (audience === 'both' ? '' : audience === 'personal' ? 'Физическое лицо' : 'Юридическое лицо или ИП'));
  }));
  for (const link of document.querySelectorAll('[data-lp81-inquiry]:is([data-subject], [data-region])')) {
    const field = link.dataset.region ? region : subject;
    if (!field) continue;
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (form.getAttribute('aria-busy') === 'true') return;
      field.value = link.dataset.region || link.dataset.subject;
      field.dispatchEvent(new Event('change', {bubbles: true}));
      if (event.detail === 0 && field === subject) {
        requestAnimationFrame(() => subject.focus({preventScroll: true}));
      }
    });
  }

  // Upgrade only programmes that already offer the seller's file as an entry point.
  // Keep the original form (including FileList and all validation/preview listeners) in the DOM.
  const attachLinks = [...page.querySelectorAll('a[href="#lease-offer"]')];
  const contact = container.closest('#contact.lp81-inquiry');
  if (attachLinks.length && contact && comparison && attachment && !attachment.disabled &&
      typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal) {
    const drawer = document.createElement('dialog');
    drawer.className = 'lp81-offer-drawer';
    drawer.id = 'lp81-offer-drawer';
    drawer.setAttribute('aria-labelledby', 'lp81-offer-title');
    drawer.innerHTML = `
      <div class="lp81-offer-head">
        <h2 id="lp81-offer-title" tabindex="-1" autofocus>Приложить предложение</h2>
        <button type="button" aria-label="Закрыть форму"><span aria-hidden="true">×</span></button>
      </div>
      <div class="lp81-offer-body"></div>`;
    const actionLabel = container.dataset.offerAction || 'Приложить предложение';
    drawer.querySelector('#lp81-offer-title').textContent =
      contact.querySelector('.lp81-inquiry-intro h2')?.textContent.trim() || 'Заявка на лизинг';
    const body = drawer.querySelector('.lp81-offer-body');
    const launch = document.createElement('button');
    launch.type = 'button';
    launch.className = 'button-secondary lp81-offer-launch';
    launch.textContent = actionLabel;
    contact.classList.add('lp81-inquiry--compact');
    const intro = contact.querySelector('.lp81-inquiry-intro');
    container.before(drawer);
    body.append(container);
    form.setAttribute('aria-labelledby', 'lp81-offer-title');
    const upload = attachment.closest('.lp81-upload');
    comparison.before(upload);
    if (form.elements.offer?.type === 'url') upload.after(form.elements.offer.closest('label'));
    comparison.querySelector('summary').textContent = container.dataset.offerComparisonLabel || 'Сравнить условия предложения';
    comparison.open = false;
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'text-link lp81-offer-back';
    back.textContent = 'Вернуться на страницу';
    body.append(back);
    let addOffer;
    if (form.elements.comment) {
      // The short entry and the drawer share the same draft and one application.
      const quick = document.createElement('form');
      quick.className = 'av-request lp81-form lp81-offer-quick';
      quick.setAttribute('aria-labelledby', 'lp81-inquiry-title');
      quick.dataset.chatTopic = subjectProgram;
      quick.innerHTML = `
        <label class="application-comment"><span>Что хотите взять в лизинг?</span> <small>Необязательно</small>
          <textarea name="comment" rows="2" maxlength="1500" placeholder="Например, имущество и его цена"></textarea>
        </label>
        <button type="button" class="text-link lp81-add-offer" data-signal="attach">Добавить ссылку или файл</button>
        <p class="lp81-added-offer" role="status" hidden></p>
        <div class="lp81-form-actions lp81-quick-actions"></div>
        <p class="lp81-quick-chat-hint" hidden></p>`;
      addOffer = quick.querySelector('.lp81-add-offer');
      launch.type = 'submit';
      launch.className = 'button-primary lp81-offer-launch';
      launch.textContent = 'Перейти к заявке';
      const actions = quick.querySelector('.lp81-quick-actions');
      actions.append(launch);
      let chat = intro.querySelector('[data-deal-chat]');
      if (!chat) {
        chat = document.createElement('a');
        chat.href = document.querySelector('footer a[data-deal-chat][href$="/home/company/contacts/"], main a[data-deal-chat][href$="/home/company/contacts/"]')?.getAttribute('href')
          || '/avangard-home-preview/home/company/contacts/';
        chat.dataset.dealChat = '';
      }
      chat.className = 'text-link lp81-quick-chat';
      chat.textContent = 'Обсудить сделку';
      chat.dataset.signal = 'message';
      chat.setAttribute('aria-haspopup', 'dialog');
      actions.append(chat);
      const note = quick.elements.comment;
      const comment = form.elements.comment;
      const mirror = (from, to) => {
        if (to.value === from.value) return;
        to.value = from.value;
        to.dispatchEvent(new Event('input', {bubbles:true}));
      };
      note.value = comment.value;
      note.addEventListener('input', () => mirror(note, comment));
      comment.addEventListener('input', () => mirror(comment, note));
      form.addEventListener('reset', () => queueMicrotask(() => mirror(comment, note)));
      quick.avOfferText = () => form.avOfferText ? form.avOfferText() : note.value.trim();
      quick.avChatSubject = () => form.avChatSubject();
      quick.avContextForm = form;
      const added = quick.querySelector('.lp81-added-offer');
      const chatHint = quick.querySelector('.lp81-quick-chat-hint');
      const updateSummary = () => {
        const url = form.elements.offer;
        const hasLink = Boolean(url?.value.trim());
        const hasFile = !!attachment.files.length;
        const supplied = terms.filter(field => field.value.trim());
        const badTerm = supplied.find(field => parseTerm(field).error);
        const parts = [];
        if (hasLink) parts.push(url.validity.valid ? 'Ссылка добавлена' : 'Проверьте ссылку');
        if (hasFile) parts.push(attachment.validity.valid ? 'Файл выбран' : 'Проверьте файл');
        if (badTerm) parts.push('Проверьте поле «' + badTerm.dataset.term + '»');
        else for (const field of supplied) {
          const value = parseTerm(field).value;
          if (field.name === 'compare_months') parts.push('Срок ' + value + ' мес.');
          else if (field.name === 'compare_advance') parts.push('Аванс ' + value + '%');
          else parts.push(field.dataset.term + ' ' + value + ' ' + form.elements.compareCurrency.value);
        }
        added.hidden = !parts.length;
        added.textContent = parts.join(' · ');
        const termsOnly = supplied.length && !hasLink && !hasFile;
        addOffer.dataset.signal = termsOnly || badTerm ? 'comparison' : 'attach';
        const script = document.querySelector('script[src*="leasing-pages-"]');
        if ((termsOnly || badTerm) && script) {
          const mark = new URL('assets/al81/web/compare.svg',script.src);
          addOffer.style.setProperty('--mark','url("' + mark.href + '")');
        }
        else addOffer.style.removeProperty('--mark');
        if (badTerm) addOffer.textContent = 'Исправить условия сравнения';
        else if (termsOnly) addOffer.textContent = 'Изменить условия сравнения';
        else if (!parts.length) addOffer.textContent = 'Добавить ссылку или файл';
        else if (supplied.length || hasLink && hasFile) addOffer.textContent = 'Изменить данные предложения';
        else addOffer.textContent = hasLink ? 'Изменить ссылку' : 'Заменить файл';
        const hasText = Boolean(quick.avOfferText());
        chatHint.hidden = !hasText && !attachment.files.length;
        chatHint.textContent = (hasText && window.av81LiveLine
          ? 'При открытии чата вставьте скопированный текст и отправьте его.'
          : hasText ? 'Перед отправкой проверьте текст в чате.' : '') +
          (attachment.files.length ? ' Файл приложите в чате вручную.' : '');
      };
      for (const type of ['input', 'change', 'reset']) form.addEventListener(type, () => queueMicrotask(updateSummary));
      note.addEventListener('input', updateSummary);
      updateSummary();
      intro.querySelector('p').textContent = container.dataset.offerIntro ||
        'Опишите имущество. К заявке можно добавить ссылку или файл продавца.';
      // Ask for quote terms only where the page or programme identifies the subject.
      // A hand-written brief (including a sale and leaseback) keeps priority.
      const selected = container.dataset.selectedSubject?.trim();
      const catalogue = page.matches('.lp81.land') && page.querySelector('.land-hero');
      const isCatalogueItem = catalogue && selected && selected === subjectProgram &&
        !subject && !picker && !container.dataset.offerIntro;
      function quotePrompt() {
        if (container.dataset.quickLabel || container.hasAttribute('data-owner-request')) return;
        if (isCatalogueItem) {
          switch (container.dataset.quotePair) {
            case 'chassis':
              return ['Цена, аванс и срок лизинга', 'Цена в сборе или продавец и цена каждой части',
                'Если у вас два счёта, укажите продавца и сумму по каждому.'];
            case 'mount':
              return ['Цена, аванс и срок лизинга', 'Цена в сборе или цены шасси и установки',
                'Если монтаж оплачивается отдельно, укажите исполнителя и стоимость работ.'];
            case 'models':
              return ['Модели, цены и срок лизинга', 'Модель, комплектация и цена каждой машины',
                'Чтобы сравнить две машины, укажите одинаковые аванс и срок.'];
          }
          const kind = catalogue.querySelector('[data-calculator-open]')?.dataset.calculatorOpen;
          if (!kind || kind === 'general') return ['Имущество, цена и срок лизинга',
            'Что выбрали, цена и валюта, срок в месяцах', 'Если цены пока нет, укажите примерный бюджет.'];
          if (kind === 'home' || kind === 'commercial_realty') return ['Цена объекта, аванс и срок',
            'Цена и валюта, первый взнос и срок в месяцах', 'Если ещё выбираете объект, укажите район и бюджет.'];
          if (kind === 'equipment') return ['Количество, цена и срок лизинга',
            'Количество, цена за единицу и срок в месяцах', 'Если сравниваете комплекты, укажите, что входит в цену.'];
          return ['Цена, аванс и срок лизинга', 'Цена и валюта, аванс в процентах, срок в месяцах',
            'Если цены пока нет, укажите примерный бюджет.'];
        }
        // Match programme identities from the request, never a keyword in article text.
        switch (subjectProgram) {
          case 'Кассы и POS-терминалы в лизинг':
            return ['Модель, количество и цена', 'Касса или терминал, количество и цена за единицу', 'Если есть счёт поставщика, его можно приложить.'];
          case 'Спецпредложение по автолизингу':
          case 'Коммерческие автомобили в лизинг':
            return ['Вид транспорта, цена и срок', 'Тип или модель, цена и валюта, срок в месяцах', 'Можно добавить ссылку на объявление или предложение продавца.'];
          case 'Вентиляция и кондиционеры в лизинг':
            return ['Оборудование и стоимость комплекта', 'Что входит в комплект, его цена и срок лизинга', 'Уточните, включён ли монтаж в цену поставщика.'];
          case 'Легковые автомобили для бизнеса':
            return ['Модель, количество и цена', 'Сколько машин нужно, модель и цена одной машины', 'Если ещё выбираете автомобили, укажите бюджет на одну машину.'];
          case 'Энергетическое оборудование в лизинг':
            return ['Оборудование, цена и срок', 'Вид установки, мощность, цена и срок в месяцах', 'Можно приложить спецификацию или счёт поставщика.'];
          case 'Лизинг для бизнеса':
            return ['Цена, аванс и срок лизинга', 'Модель, цена с валютой, аванс и срок в месяцах', 'Если цены пока нет, укажите примерный бюджет.'];
          case 'Офисная техника в лизинг':
          case 'Оргтехника в лизинг':
            return ['Модели, количество и цена', 'Какая техника нужна, сколько единиц и по какой цене', 'Для нескольких позиций можно приложить один счёт.'];
          case 'Коммерческая недвижимость в лизинг':
          case 'Недвижимость для бизнеса':
            return ['Помещение, цена и срок лизинга', 'Вид помещения, город, цена и срок в месяцах', 'Если объект уже выбран, можно добавить ссылку на объявление.'];
          case 'Техника в лизинг для бизнеса':
            return ['Вид техники, цена и срок', 'Тип или модель, цена и валюта, срок в месяцах', 'Если цены пока нет, укажите примерный бюджет.'];
          case 'Грузовые автомобили в лизинг':
          case 'Грузовая техника Shacman в лизинг с авансом от 0%':
            return ['Модель, количество и цена', 'Вид грузовика, количество и цена одной машины', 'Если модель ещё не выбрали, укажите тип кузова и бюджет.'];
          case 'Легковые автомобили в лизинг с авансом от 0%':
          case 'Автомобили BYD в лизинг':
            return ['Модель, цена и срок лизинга', 'Марка и модель, цена и валюта, срок в месяцах', 'Если ещё выбираете автомобиль, укажите примерный бюджет.'];
          case 'Оборудование в лизинг для бизнеса':
            return ['Оборудование, цена и срок', 'Вид или модель, цена комплекта и срок в месяцах', 'Можно приложить спецификацию или счёт поставщика.'];
          case 'Складское оборудование и техника в лизинг с авансом от 0%':
            return ['Техника, количество и цена', 'Что выбрали, количество и цена за единицу', 'Если есть несколько позиций, приложите предложение поставщика.'];
          case 'Прицепы и полуприцепы в лизинг':
            return ['Тип прицепа, цена и срок', 'Прицеп или полуприцеп, модель, цена и срок в месяцах', 'Можно добавить ссылку на объявление или предложение продавца.'];
          case 'Складские помещения в лизинг':
            return ['Местоположение, цена и срок', 'Город, площадь склада, цена и срок в месяцах', 'Если склад уже выбран, можно добавить ссылку на объявление.'];
          case 'Седельный тягач SHACMAN X6000 в лизинг':
            return ['Цена, аванс и срок лизинга', 'Цена и валюта, аванс в процентах, срок в месяцах', 'Если цены пока нет, укажите примерный бюджет.'];
          case 'Солнечные панели для бизнеса':
            return ['Мощность и стоимость комплекта', 'Мощность, цена комплекта и срок лизинга', 'Уточните, входят ли в цену инвертор и монтаж.'];
          case 'Квартира-студия в лизинг для бизнеса':
          case 'Однокомнатная квартира в лизинг для бизнеса':
          case 'Двухкомнатная квартира в лизинг для бизнеса':
          case 'Трёхкомнатная квартира в лизинг для бизнеса':
            return ['Цена жилья, аванс и срок', 'Цена и валюта, первый взнос и срок в месяцах', 'Если ещё выбираете жильё, укажите район и бюджет.'];
          case 'Трансформаторы в лизинг':
          case 'Мини-электростанции в лизинг':
          case 'Генераторы в лизинг':
            return ['Мощность, количество и цена', 'Мощность, количество и цена за единицу', 'Можно приложить спецификацию или счёт поставщика.'];
          case 'Ноутбуки для бизнеса в лизинг':
            return ['Модель, количество и цена', 'Модель, количество и цена одного ноутбука', 'Если выбираете несколько моделей, можно приложить общий счёт.'];
        }
      }
      const prompt = quotePrompt();
      if (prompt) {
        const [label, hint, advice] = prompt;
        const context = document.createElement('strong');
        const applicant = document.createElement('span');
        const field = quick.querySelector('.application-comment span');
        const row = comment.closest('label');
        const caption = row?.firstChild;
        if (caption?.nodeType === Node.TEXT_NODE)
          caption.replaceWith(document.createElement('span'), ' ');
        const fullField = row?.querySelector('span:first-child');
        const originalKey = picker?.dataset.default;
        const heading = intro.querySelector('h2');
        const panelHeading = drawer.querySelector('#lp81-offer-title');
        const pageTitle = heading.textContent;
        const tip = document.createTextNode(advice);
        function showQuoteContext() {
          const item = form.avChatSubject();
          const changed = originalKey && item?.key !== originalKey;
          const title = item?.title || (changed ? 'Имущество не выбрано' : selected || subjectProgram);
          const usePrice = item && (subject || (picker && item.key !== originalKey));
          field.textContent = usePrice ? 'Цена, аванс и срок лизинга'
            : changed ? 'Имущество, цена и срок лизинга' : label;
          if (fullField) fullField.textContent = field.textContent;
          note.placeholder = comment.placeholder = usePrice
            ? 'Цена и валюта, аванс в процентах, срок в месяцах'
            : changed ? 'Что выбрали, цена и валюта, срок в месяцах' : hint;
          if (picker) {
            mirror(comment, note);
            if (originalKey) {
              const caption = changed ? 'Заявка на лизинг' : pageTitle;
              heading.textContent = panelHeading.textContent = caption;
              tip.data = changed ? 'Можно добавить ссылку или предложение продавца.' : advice;
            }
          }
          const client = form.elements.audience?.value ||
            (audience === 'business' ? 'Юридическое лицо или ИП' : '');
          context.textContent = title;
          applicant.textContent = client && !/для бизнеса/i.test(title)
            ? ' · ' + (client === 'Юридическое лицо или ИП' ? 'Для бизнеса и ИП' : client)
            : '';
        }
        intro.querySelector('p').replaceChildren(context, applicant, document.createElement('br'), tip);
        showQuoteContext();
        form.addEventListener('change', showQuoteContext);
        form.addEventListener('reset', () => queueMicrotask(showQuoteContext));
        drawer.addEventListener('close', showQuoteContext);
        if (!container.dataset.offerComparisonLabel)
          comparison.querySelector('summary').textContent = 'Сравнить с другим расчётом лизинга';
        const termsLegend = comparison.querySelector('fieldset legend');
        if (termsLegend) termsLegend.textContent = 'Условия другой лизинговой компании';
        // The short action and the drawer must prepare the same description for chat.
        quick.avRequestText = () => form.avRequestText();
      }
      drawer.before(quick);
      quick.addEventListener('submit', event => { event.preventDefault(); open(launch); });
      chat.addEventListener('click', event => {
        const fields = [form.elements.offer, ...terms, attachment].filter(field => field && !field.disabled);
        const invalid = fields.find(field => !field.checkValidity());
        if (!invalid) return;
        event.preventDefault();
        event.stopPropagation();
        if (comparison?.contains(invalid)) comparison.open = true;
        open(chat);
        requestAnimationFrame(() => invalid.reportValidity());
      });
    } else {
      drawer.before(launch);
    }
    // The same controls serve every entry into this drawer. Move the actual
    // rows before showModal so DOM order, Tab and reading order stay together.
    function orderOfferFields(entry) {
      const note = form.elements.comment?.closest('label');
      const link = form.elements.offer?.type === 'url' ? form.elements.offer.closest('label') : null;
      const extra = form.elements.objectDescription;
      const detail = extra?.closest('details') || extra?.closest('label');
      const children = Array.from(form.children);
      const rows = [note, detail, upload, link, comparison].filter(Boolean);
      if (!note || !rows.every(row => row.parentElement === form)) return;
      const contactRow = children.find(row => row.contains(form.elements.phone) ||
        row.matches('.av-consent-field, .lp81-form-actions'));
      if (!contactRow) return;
      const selections = children.slice(0, children.indexOf(contactRow)).filter(row =>
        !rows.includes(row) && (row.matches('.subject81,.av-choices,.av-choice-label') ||
        row.querySelector('select[name="audience"],select[name="subject"],select[name="region"]')));
      const suggestion = form.querySelector(':scope > .sv81-suggest-product');
      const quote = [...selections, note, suggestion, detail];
      const order = {
        application: [...quote, upload, link, comparison],
        attachment: [upload, link, ...quote, comparison],
        link: [link, upload, ...quote, comparison],
        competing: [upload, comparison, link, ...quote],
        terms: [comparison, ...quote, upload, link]
      }[entry].filter(Boolean);
      // When possible leave focusable controls (especially the file) in place.
      let anchor = contactRow;
      for (const row of order.reverse()) {
        if (row.nextElementSibling !== anchor) form.insertBefore(row, anchor);
        anchor = row;
      }
    }


    // Restoring the exact fragment may put a focused trigger under the fixed mobile menu.
    function revealOfferTrigger(trigger) {
      if (drawer.open || document.activeElement !== trigger || !trigger?.getClientRects().length) return;
      const dock = document.querySelector('nav.v81-mobile-destinations');
      if (!dock?.offsetHeight) return;
      const bottom = dock.getBoundingClientRect().top;
      if (bottom <= 0 || bottom >= innerHeight) return;
      const head = document.querySelector('.site-header, .v81-header');
      let top = Math.max(0, head?.getBoundingClientRect().bottom || 0);
      const jump = document.querySelector('.lp81-jump');
      const bar = jump?.getBoundingClientRect();
      if (bar?.height && bar.top <= top + 1 && getComputedStyle(jump).position === 'sticky')
        top = Math.max(top, bar.bottom);
      const rect = trigger.getBoundingClientRect();
      const gap = 8;
      if (rect.height + 2 * gap > bottom - top) return;
      const shift = rect.bottom > bottom - gap ? Math.ceil(rect.bottom - bottom + gap)
        : rect.top < top + gap ? Math.floor(rect.top - top - gap) : 0;
      if (shift) window.scrollBy({top:shift, behavior:'instant'});
    }

    const route = '#lease-offer';
    let opener;
    let returnFragment;
    function open(trigger) {
      if (drawer.open) return;
      if (trigger) returnFragment = location.hash;
      opener = trigger || opener || launch;
      const editTerms = opener === addOffer && !!addOffer && terms.some(field => field.value.trim()) &&
        !form.elements.offer?.value.trim() && !attachment.files.length;
      const badTerm = terms.find(field => parseTerm(field).error);
      const compareLink = opener?.hasAttribute('data-offer-compare');
      const entry = badTerm || editTerms ? 'terms'
        : compareLink ? 'competing'
        : opener?.hasAttribute('data-offer-url-first') ? 'link'
        : opener === addOffer || opener?.dataset.signal === 'attach' ? 'attachment'
        : 'application';
      orderOfferFields(entry);
      comparison.open = entry === 'terms' || entry === 'competing';
      drawer.showModal();
      body.scrollTop = 0;
      // Opening the comparison must not scroll the promised upload off screen.
      if (badTerm) {
        validateTerm(badTerm, true);
        requestAnimationFrame(() => {
          if (!drawer.open || !comparison.open) return;
          badTerm.focus({preventScroll:true});
          badTerm.scrollIntoView({block:'center', behavior:'instant'});
        });
      }

      if (trigger && location.hash !== route) {
        try {
          history.pushState({...history.state, lp81Offer: true}, '', route);
        } catch { /* Offline copies may disallow history changes. */ }
      }
    }
    const triggers = [launch, ...(addOffer ? [addOffer] : []), ...attachLinks,
      ...page.querySelectorAll('.ld81-hero a[href="#contact"]')];
    for (const trigger of triggers) {
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.setAttribute('aria-controls', drawer.id);
      trigger.addEventListener('click', event => {
        if (event.defaultPrevented || event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        open(trigger);
      });
    }
    drawer.querySelector('.lp81-offer-head button').onclick = back.onclick = () => drawer.close();
    const outside = event => {
      const r = drawer.getBoundingClientRect();
      return event.target === drawer && (event.clientX < r.left || event.clientX > r.right ||
        event.clientY < r.top || event.clientY > r.bottom);
    };
    let onBackdrop = false;
    drawer.addEventListener('pointerdown', event => {onBackdrop = outside(event);});
    drawer.addEventListener('click', event => {
      if (onBackdrop && outside(event)) drawer.close();
      onBackdrop = false;
    });
    drawer.addEventListener('close', () => {
      if (drawer.open) return;
      if (location.hash === route) {
        if (history.state?.lp81Offer) history.back();
        else history.replaceState(history.state, '', location.pathname + location.search);
      }
      const destination = opener?.getClientRects().length ? opener : launch;
      destination.focus({preventScroll:true});
      requestAnimationFrame(() => {
        if (location.hash !== route) revealOfferTrigger(destination);
      });
    });
    function restore() {
      if (location.hash === route) open();
      else if (drawer.open) drawer.close();
    }
    window.addEventListener('popstate', restore);
    // Native history traversal may focus the fragment or the page after
    // dialog.close(). Restore only the opener for this exact return address.
    function restoreOpener(event) {
      restore();
      if (!opener || location.hash !== returnFragment || !event.oldURL.endsWith(route)) return;
      const trigger = opener;
      const fragment = returnFragment;
      requestAnimationFrame(() => {
        if (location.hash !== fragment || drawer.open || opener !== trigger ||
            !trigger.isConnected || !trigger.getClientRects().length) return;
        const active = document.activeElement;
        const target = fragment && document.getElementById(fragment.slice(1));
        if (!active || active === document.body || active === document.documentElement ||
            active === target || active === contact) {
          trigger.focus({preventScroll:true});
        }
        revealOfferTrigger(trigger);
      });
    }
    window.addEventListener('hashchange', restoreOpener);
    restore();
  }

  // The request is the only open contact form. Keep fields and their listeners
  // in the original form so changes, validation and the example picker still work.
  if (!contact || !contact.closest('main')) return;
  const intro = contact.querySelector('.lp81-inquiry-intro');
  // Only merge the two neighbouring contact areas at the actual end of main.
  // In particular, leave catalogues with related items after the form intact.
  function isLastInquiry() {
    for (let node = contact; node && node.tagName !== 'MAIN'; node = node.parentElement) {
      for (let next = node.nextElementSibling; next; next = next.nextElementSibling) {
        if (!next.matches('template,script,dialog')) return false;
      }
    }
    return true;
  }
  const terminal = isLastInquiry();

  if ((terminal || document.querySelector('#lease-faq')) && !form.closest('dialog') && !form.querySelector('[data-lp81-optional-fields]')) {
    const note = form.querySelector(':scope > .application-comment');
    const kind = subject?.closest('details.lp81-offer-help');
    const housing = Boolean(exampleTemplate);
    if (note && !(kind && subject.required) && !form.classList.contains('preview-draft') && !form.elements.comment.required) {
      const extra = document.createElement('details');
      extra.className = 'lp81-offer-help lp81-extra';
      const summary = document.createElement('summary');
      summary.textContent = kind ? (subject.getAttribute('aria-label') || 'Вид имущества') + ' и комментарий'
                                 : 'Добавить комментарий';
      if (container.hasAttribute('data-quote-comment')) {
        summary.textContent = kind ? 'Вид имущества, цена и аванс' : 'Цена, аванс и комментарий';
        note.querySelector('textarea').placeholder = 'Модель, цена продавца и желаемый аванс';
      }
      const url = form.elements.offer;
      const offerRow = url?.closest('label');
      const phoneRow = form.elements.phone?.closest('label');
      const supplementary = !kind && url?.type === 'url' && !url.required && phoneRow &&
        offerRow?.parentElement === form && phoneRow.nextElementSibling === offerRow &&
        !page.querySelector('a[href="#lp81-offer-url"]');
      (kind || (supplementary && offerRow) || note).before(extra);
      extra.append(summary);
      if (kind) {
        extra.append(...Array.from(kind.children).filter(child => child.tagName !== 'SUMMARY'));
        kind.remove();
      }
      if (supplementary) {
        summary.textContent = container.hasAttribute('data-quote-comment') ? 'Ссылка, цена и аванс' : 'Добавить ссылку или комментарий';
        extra.append(offerRow);
        if (url.value || location.hash === '#' + url.id) extra.open = true;
      }
      extra.append(note);
      if (page.matches('.lp81--personal.lp81--equipment') && subject) {
        const input = note.querySelector('textarea');
        const syncOther = () => {
          if (subject.value === 'Другое оборудование') {
            extra.open = true;
            input.placeholder = 'Какое оборудование вам нужно?';
          } else input.placeholder = 'Что важно учесть при расчёте?';
        };
        subject.addEventListener('change', syncOther);
        form.addEventListener('reset', () => queueMicrotask(syncOther));
        syncOther();
      }
      extra.addEventListener('invalid', () => { extra.open = true; }, true);
      form.addEventListener('reset', () => { extra.open = false; });
    }
    if (equipmentList && proposalWorkspace) {
      intro.querySelector('h2 + p').textContent = 'Укажите оборудование и количество или приложите предложение продавца.';
      const hint = proposalWorkspace.querySelector('#horeca-list-help');
      if (hint) hint.textContent = 'Можно вставить ссылку на предложение.';
      equipmentList.rows = 2;
    }
    if (housing) {
      const heading = intro.querySelector('h2');
      const title = [...heading.childNodes].find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
      if (title) title.textContent = 'Расчёт по жилью';
      intro.querySelector('h2 + p').textContent = 'Есть объявление? Добавьте ссылку. Без неё укажите район и цену.';
      contact.classList.add('lp81-housing-request');
    }
    if (contact.matches('.lp81-inquiry--known-subject') && subject) {
      // Keep explicit selections visible, even when the extra fields are folded.
      const sync = () => form.classList.toggle('lp81-default-kind', subject.selectedIndex === 0);
      sync();
      form.addEventListener('change', sync);
      form.addEventListener('reset', () => queueMicrotask(sync));
    }
  }

  // Related items may separate a quick application from the full footer.
  // A second chat there would discard the draft. Keep contacts and calculator.
  const nearDraft = contact.querySelector('.lp81-quick-actions .lp81-quick-chat[data-deal-chat]');
  if (nearDraft) document.querySelector('.v81-footer .foot-service .foot-chat')?.remove();
  if (!terminal) return;
  const service = document.querySelector('.v81-footer .foot-service');
  const officePhone = service?.querySelector('.foot-phones [href^="tel:"]');
  if (!officePhone || !intro) return;
  const phone = contact.querySelector(':scope > a[href^="tel:"],.lp81-inquiry-intro > a[href^="tel:"],.preview-alternatives > a[href^="tel:"]');
  const footerChat = service.querySelector('.foot-chat');
  const chat = nearDraft ? null : intro.querySelector(':scope > [data-deal-chat]') || footerChat;
  const bar = document.createElement('div');
  bar.className = 'lp81-contact-bar';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.textContent = 'Все контакты и часы работы';
  service.id ||= 'lp81-office';
  toggle.setAttribute('aria-controls', service.id);
  const expand = open => {
    service.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => expand(service.hidden));
  service.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented) {
      expand(false);
      toggle.focus();
    }
  });
  service.before(bar);
  bar.append(phone || officePhone.cloneNode(true));
  if (!phone || phone.href === officePhone.href) officePhone.hidden = true;
  if (chat) {
    chat.className = 'text-link';
    bar.append(chat);
    // The widget reveals all its launchers on DOMContentLoaded. Keep one node.
    if (footerChat && footerChat !== chat) footerChat.remove();
  }
  bar.append(toggle);
  expand(false);
  contact.classList.add('lp81-final');
  document.body.classList.add('lp81-final-page');
})();
