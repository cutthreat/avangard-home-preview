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
    let readingLine = 0;

    function updateCurrent() {
      let visible;
      let nearestTop = -Infinity;
      for (const [link, target] of sections) {
        const top = target?.getBoundingClientRect().top;
        if (top <= readingLine && top >= nearestTop) {
          visible = link;
          nearestTop = top;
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
      // Allow for the section shifting slightly as the font and sticky bar settle.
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
    });

    nav.dataset.ready = '';
    const geometry = new ResizeObserver(updateGeometry);
    geometry.observe(header);
    geometry.observe(nav);
    geometry.observe(page);
    document.fonts?.ready.then(updateGeometry);
    window.addEventListener('resize', updateGeometry);
    window.addEventListener('scroll', updateCurrent, {passive: true});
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
  const normalized = field => field.value.trim().replace(/[\s\u00a0]/g,'').replace(',','.');
  function validateTerm(field) {
    const v = normalized(field), n = Number(v);
    const isTerm = field.name === 'compare_months', percent = field.name === 'compare_advance';
    const problem = isTerm ? (!/^\d{1,3}$/.test(v) || n < 1) ? 'Укажите срок в целых месяцах от 1 до 999.' : ''
      : !/^\d{1,12}(\.\d{1,2})?$/.test(v) ? 'Введите число с точностью до двух знаков после запятой.'
      : percent && n > 100 ? 'Укажите аванс от 0 до 100 %.' :
        field.name === 'compare_price' && n === 0 ? 'Цена должна быть больше нуля.' : '';
    field.setCustomValidity(v ? problem : '');
  }
  for (const field of terms) field.addEventListener('input', () => validateTerm(field));
  form.addEventListener('reset', () => terms.forEach(field => field.setCustomValidity('')));
  function comparisonFields() {
    const values = terms.filter(field => normalized(field)).map(field =>
      field.dataset.term + ' — ' + normalized(field).replace('.',','));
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
      upload.querySelector('#lp81-proposal-help').append(' Добавьте выбранный файл к письму вручную.');
    }
    if (!canUpload && !proposalWorkspace && !comparison) {
      (upload.closest('[data-optional-attachment]') || upload).hidden = true;
      const intro = container.closest('.lp81-inquiry')?.querySelector('.lp81-inquiry-intro > p');
      if (offline && intro) {
        const fallback = document.createElement('div');
        fallback.className = 'preview-alternatives';
        for (const el of intro.parentNode.querySelectorAll(':scope > details, :scope > a[href^="tel:"]')) fallback.append(el);
        if (fallback.childElementCount) intro.closest('.lp81-inquiry').append(fallback);
        if (form.elements.objectDescription) form.elements.objectDescription.placeholder = 'Модель или задача';
      }
      if (intro && !page.hasAttribute('data-electronics-request')) intro.textContent = offline ? 'Добавьте ссылку на предложение продавца или опишите, что хотите приобрести.' : 'Укажите имущество и телефон. Можно добавить ссылку на предложение.';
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
        const attached = Boolean(attachment?.files.length);
        if (attached) form.querySelector('[data-lp81-remove-file]')?.click();
        if (comment) comment.value = saved?.comment ?? '';
        itemFields.forEach((field, index) => {
          field.value = (saved?.values || initialFields)[index];
          field.setCustomValidity('');
          if (field.tagName === 'SELECT') window.av81Choice?.(field);
          if (terms.includes(field)) validateTerm(field);
          if (field === form.elements.offer) field.dispatchEvent(new Event('input', {bubbles: true}));
        });
        key = next;
        linked = Boolean(initial && next === initial);
        message ||= saved ? 'Восстановлены данные выбранного имущества.' :
          'Предмет изменён. Данные прежнего объекта исключены из заявки.';
        if (attached) message += ' При необходимости выберите файл заново.';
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

  if (page.hasAttribute('data-electronics-request')) {
    // Keep customer input separate from the programme and CRM metadata.
    form.avOfferText = () => ['objectDescription', 'offer', 'comment']
      .map(name => form.elements[name]).filter(field => field && !field.disabled)
      .map(field => field.value.trim()).filter(Boolean).join('\n');
  }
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

  form.addEventListener('change', request.refresh);
  form.addEventListener('reset', () => queueMicrotask(() => {
    if (!form.hidden) form.querySelector('.request-identity').textContent =
      [subject?.value || container.dataset.selectedSubject, form.elements.audience?.value ||
        (audience === 'both' ? '' : audience === 'personal' ? 'Физическое лицо' : 'Юридическое лицо или ИП')].filter(Boolean).join(' · ');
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
    const body = drawer.querySelector('.lp81-offer-body');
    const launch = document.createElement('button');
    launch.type = 'button';
    launch.className = 'button-secondary lp81-offer-launch';
    launch.textContent = 'Приложить предложение';
    contact.classList.add('lp81-inquiry--compact');
    const intro = contact.querySelector('.lp81-inquiry-intro');
    container.before(drawer);
    body.append(container);
    form.setAttribute('aria-labelledby', 'lp81-offer-title');
    const upload = attachment.closest('.lp81-upload');
    comparison.before(upload);
    if (form.elements.offer?.type === 'url') upload.after(form.elements.offer.closest('label'));
    comparison.querySelector('summary').textContent = 'Сравнить условия предложения';
    comparison.open = false;
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'text-link lp81-offer-back';
    back.textContent = 'Вернуться на страницу';
    body.append(back);
    if (form.elements.comment && typeof prepareWrittenPreview === 'function') {
      // A short enquiry can go straight to the existing channel chooser without
      // requiring the full proposal's optional data or validating its unfinished fields.
      const quick = document.createElement('form');
      quick.className = 'av-request lp81-form lp81-offer-quick';
      quick.setAttribute('aria-labelledby', 'lp81-inquiry-title');
      quick.innerHTML = `
        <label class="application-comment">Ваш комментарий
          <textarea name="comment" rows="2" maxlength="1500" placeholder="Что хотите уточнить?"></textarea>
        </label>
        <div class="lp81-form-actions"><button type="submit" class="button-primary" disabled>Выбрать способ связи</button>
          <p class="av-channel" hidden></p></div>`;
      prepareWrittenPreview(quick, quick.querySelector('button'), quick.querySelector('.av-channel'), () => ({
        'Программа': subjectProgram, 'Источник': applicationSourcePage(),
        'Имущество': subject?.value || container.dataset.selectedSubject || subjectProgram,
      }));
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
      // The quick form's channel chooser includes the chat and preserves its draft.
      const chat = intro.querySelector('[data-deal-chat]');
      if (chat) chat.replaceWith(launch);
      else intro.append(launch);
      intro.querySelector('p').textContent = 'Укажите, что хотите взять в лизинг, или добавьте предложение продавца.';
      drawer.before(quick);
    } else {
      drawer.before(launch);
    }
    const route = '#lease-offer';
    let opener;
    function open(trigger) {
      if (drawer.open) return;
      opener = trigger || opener || launch;
      drawer.showModal();
      body.scrollTop = 0;
      if (trigger && location.hash !== route) {
        try {
          history.pushState({...history.state, lp81Offer: true}, '', route);
        } catch { /* Offline copies may disallow history changes. */ }
      }
    }
    const triggers = [launch, ...attachLinks, ...page.querySelectorAll('.ld81-hero a[href="#contact"]')];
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
    });
    function restore() {
      if (location.hash === route) open();
      else if (drawer.open) drawer.close();
    }
    window.addEventListener('popstate', restore);
    window.addEventListener('hashchange', restore);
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
        summary.textContent = 'Добавить ссылку или комментарий';
        extra.append(offerRow);
        if (url.value || location.hash === '#' + url.id) extra.open = true;
      }
      extra.append(note);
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

  if (!terminal) return;
  const service = document.querySelector('.v81-footer .foot-service');
  const officePhone = service?.querySelector('.foot-phones [href^="tel:"]');
  if (!officePhone || !intro) return;
  const phone = contact.querySelector(':scope > a[href^="tel:"],.lp81-inquiry-intro > a[href^="tel:"],.preview-alternatives > a[href^="tel:"]');
  const footerChat = service.querySelector('.foot-chat');
  const chat = intro.querySelector(':scope > [data-deal-chat]') || footerChat;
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
