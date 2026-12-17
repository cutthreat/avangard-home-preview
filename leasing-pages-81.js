(() => {
  const page = document.querySelector('.lp81') || document.querySelector('[data-lp81-application]')?.closest('main');
  if (!page) return;
  const offline = document.querySelector('meta[name="av-offline-root"]') || location.protocol === 'file:';
  const phoneOnly = offline && page.querySelector('[data-lp81-application] input[name="attachment"]');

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
    const contactLabel = phoneOnly ? 'Связаться' : 'К заявке';
    if (phoneOnly && application) application.textContent = 'Связаться';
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
  const optionalFields = form.querySelector('[data-lp81-optional-fields]');
  optionalFields?.addEventListener('invalid', () => { optionalFields.open = true; }, true);
  if (attachment) {
    const canUpload = Boolean(document.querySelector('meta[name="av-demo-attachments"][content="supported"]'));
    const upload = attachment.closest('.lp81-upload');
    const error = upload.querySelector('#lp81-proposal-error');
    const remove = upload.querySelector('[data-lp81-remove-file]');
    const fileName = upload.querySelector('[data-lp81-file-name]');
    attachment.disabled = !canUpload;
    if (offline) {
      const inquiry = container.closest('.lp81-inquiry');
      const intro = inquiry.querySelector('.lp81-inquiry-intro');
      intro.querySelector('h2').textContent = 'Обсудить предложение';
      const note = intro.querySelector('p');
      note.textContent = 'Подготовьте ссылку, цену или файл предложения. По телефону подскажем, как его передать.';
      intro.querySelectorAll('a[href^="tel:"]:not(details a)').forEach(link => { link.hidden = true; });
      const hotline = document.createElement('a');
      hotline.href = 'tel:+375173710000';
      hotline.className = 'button-primary';
      hotline.textContent = 'Позвонить +375 17 371-00-00';
      container.replaceChildren(hotline);
      for (const trigger of page.querySelectorAll('a[href="#lease-offer"], a[href="#lp81-offer-url"]')) {
        trigger.href = '#contact';
        trigger.textContent = 'Обсудить предложение';
      }
      if (['#lease-offer', '#lp81-offer-url'].includes(location.hash)) location.replace('#contact');
      return;
    }
    if (!canUpload) {
      (upload.closest('[data-optional-attachment]') || upload).hidden = true;
      const intro = container.closest('.lp81-inquiry')?.querySelector('.lp81-inquiry-intro > p');
      if (intro) intro.textContent = 'Укажите имущество и телефон. Можно добавить ссылку на предложение.';
      for (const trigger of page.querySelectorAll('a[href="#lease-offer"]')) {
        trigger.href = '#lp81-offer-url';
        trigger.textContent = 'Передать ссылку на предложение';
      }
      if (location.hash === '#lease-offer') location.replace('#lp81-offer-url');
    }

    function updateAttachment() {
      const file = attachment.files[0];
      let message = '';
      if (file && (file.name.length > 255 || !/\.(pdf|jpe?g|png|webp)$/i.test(file.name))) {
        message = 'Выберите PDF или фото в формате JPG, PNG или WebP.';
      } else if (file && (!file.size || file.size > 10 * 1024 * 1024)) {
        message = 'Выберите непустой файл размером до 10 МБ.';
      }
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
      updateAttachment();
      attachment.focus();
    });
    form.addEventListener('reset', () => queueMicrotask(updateAttachment));
  }
  let housingExample = null;
  const exampleTemplate = page.querySelector('#lp81-example-review');
  if (exampleTemplate) {
    const contact = container.closest('#contact');
    const intro = contact.querySelector('.lp81-inquiry-intro');
    const note = intro.querySelector('p');
    const parts = exampleTemplate.content.cloneNode(true);
    const review = parts.querySelector('.lp81-example-review');
    const mail = parts.querySelector('.lp81-example-mail');
    const change = review.querySelector('[data-change-example]');
    const remove = review.querySelector('[data-remove-example]');
    const triggers = page.querySelectorAll('.lp81-example-cta');
    let originalSubject;
    let picked;
    review.hidden = mail.hidden = true;
    const hotline = intro.querySelector('a[href^="tel:"]');
    intro.insertBefore(review, hotline);
    if (offline) container.append(mail);

    function clearExample(restoreSubject = true) {
      if (!housingExample) return;
      if (restoreSubject && subject) subject.value = originalSubject;
      housingExample = null;
      picked.removeAttribute('aria-current');
      review.hidden = mail.hidden = true;
      note.hidden = form.hidden = false;
      mail.querySelector('a').removeAttribute('href');
      contact.classList.remove('lp81-has-example');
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
        // These are reference inputs only. Never attribute a quoted price or an approved payment to the applicant.
        housingExample = {'Программа': 'По примеру · ' + name, 'Клиент': client,
          'Стоимость': price + ' (пример)', 'Аванс': advance, 'Срок': term};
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
        if (offline) {
          // The static edition has no receiver. Only public example data goes into the draft.
          const body = ['Прошу рассчитать лизинг жилья по примеру «' + name + '».', client,
            'Стоимость в примере: ' + price, 'Аванс: ' + advance, 'Срок: ' + term].join('\r\n');
          mail.querySelector('a').href = 'mailto:info@avangard.by?subject=' + encodeURIComponent('Расчёт лизинга жилья') + '&body=' + encodeURIComponent(body);
          form.hidden = true;
          mail.hidden = false;
        }
        if (location.hash !== '#contact') history.pushState(history.state, '', '#contact');
        focusSection(contact);
        contact.scrollIntoView({block:'start'});
      });
    }
  }
  initApplication(container, () => {
    const client = form.elements.audience?.value ||
      (audience === 'personal' ? 'Физическое лицо' : 'Юридическое лицо или ИП');
    const selected = subject?.value ?? container.dataset.selectedSubject;
    const description = form.elements.objectDescription?.value.trim();
    const program = region?.value ? subjectProgram + ' · ' + region.value : subjectProgram;
    const tireFacts = page.querySelector('[data-tires-request]')?.dataset.tiresFacts;
    return {
      'Программа': program, 'Имущество': description ? selected + ' · ' + description : selected, 'Клиент': client,
      'Стоимость': container.dataset.propertyPrice || 'Уточняется по объекту', 'Срок': 'По согласованию',
      'Источник': applicationSourcePage(),
      ...(tireFacts ? JSON.parse(tireFacts) : {}),
      ...housingExample,
    };
  });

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
})();
