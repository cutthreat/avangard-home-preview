(() => {
  const compactNavigation = matchMedia('(max-width: 840px)');
  const mobile = matchMedia('(max-width: 760px)');
  const header = document.querySelector('.v81-header');
  const navigation = header.querySelector('.v81-mobile-nav');
  const trigger = header.querySelector('.v81-mobile-menu-trigger');
  const menu = document.getElementById('mobile-menu-81');
  const desktop = document.querySelector('.v81-desktop-nav');
  if (desktop) {
    let timer, hovered;
    const cancel = () => clearTimeout(timer);
    const clearHover = () => {
      cancel();
      if (hovered && !hovered.contains(document.activeElement)) hovered.open = false;
      hovered = null;
    };
    for (const link of desktop.querySelectorAll('.av-section')) {
      const section = link.nextElementSibling;
      link.parentElement.addEventListener('pointerenter', e => {
        cancel();
        if (e.pointerType !== 'mouse' || !matchMedia('(hover:hover) and (width > 840px)').matches) return;
        timer = setTimeout(() => {
          if (section.open || !link.offsetWidth || desktop.querySelector('.menu-sheet :focus-visible')) return;
          hovered = section;
          section.open = true;
        }, 230);
      });
      link.parentElement.addEventListener('pointerleave', () => {
        cancel();
        if (hovered === section) timer = setTimeout(clearHover, 260);
      });
    }
    desktop.addEventListener('pointerdown', () => { cancel(); hovered = null; });
    document.addEventListener('keydown', () => { cancel(); hovered = null; });
    window.addEventListener('pagehide', clearHover);
  }
  const calculator = document.getElementById('leasing-calculator-panel');

  const shortcuts = document.querySelector('.v81-mobile-destinations');
  if (shortcuts) {
    // A shortcut to a section takes precedence only while its fragment is selected.
    const links = [...shortcuts.querySelectorAll('a')];
    const resting = links.map(link => link.getAttribute('aria-current'));
    function updateShortcut() {
      const anchor = location.hash && links.find(link =>
        link.getAttribute('href') === location.hash ||
        (link.hasAttribute('data-tires-calc-jump') && ['#t-price', '#ty81-payment-heading'].includes(location.hash)));
      links.forEach((link, i) => {
        const current = anchor ? (anchor === link ? 'location' : null) : resting[i];
        if (current) link.setAttribute('aria-current', current);
        else link.removeAttribute('aria-current');
      });
    }
    updateShortcut();
    window.addEventListener('hashchange', updateShortcut);
    window.addEventListener('pageshow', updateShortcut);

    // Browser scroll anchoring can shift the restored page as fonts and cards settle.
    // Keep this hint on the outgoing history entry only, never on a same-page shortcut.
    shortcuts.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey ||
          event.shiftKey || event.altKey || link.target === '_blank' || link.hasAttribute('data-calculator-open') ||
          link.origin !== location.origin || link.pathname === location.pathname) return;
      const avShortcutReturn = {y: scrollY, width: innerWidth, url: location.href};
      try { history.replaceState({...history.state, avShortcutReturn}, ''); } catch {}
    });
    window.addEventListener('pageshow', event => {
      const hint = history.state?.avShortcutReturn;
      if (!hint) return;
      const {avShortcutReturn, ...state} = history.state;
      try { history.replaceState(state, ''); } catch {}
      if ((!event.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') ||
          hint.url !== location.href || !Number.isFinite(hint.y) || hint.width !== innerWidth) return;
      const guard = new AbortController();
      const stop = () => guard.abort();
      for (const type of ['pointerdown','touchstart','wheel','keydown','click','pagehide']) {
        window.addEventListener(type, stop, {passive:true, capture:true, signal:guard.signal});
      }
      const restore = () => {
        if (guard.signal.aborted || location.href !== hint.url || innerWidth !== hint.width || document.querySelector('dialog[open]')) return;
        if (Math.abs(scrollY - hint.y) > 1) scrollTo({top:hint.y, behavior:'instant'});
      };
      document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(restore)));
      setTimeout(() => { restore(); stop(); }, 240);
    });
  }

  const documentPicker = document.querySelector('.v81-doc-picker');
  if (documentPicker) {
    function markCurrentKit() {
      const chosen = location.hash === '#ip-kit' ? '#ip-kit' : '#company-kit';
      for (const link of documentPicker.querySelectorAll('a')) {
        if (link.hash === chosen) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }
    markCurrentKit();
    window.addEventListener('hashchange', markCurrentKit);
  }

  // Keep one copy of each block, including its links, focus order and form state.
  function placeAfterAt(block, preceding, layout = mobile) {
    if (!block || !preceding) return;
    const originalPosition = document.createComment('original position');
    block.before(originalPosition);
    function position() {
      (layout.matches ? preceding : originalPosition).after(block);
    }
    position();
    layout.addEventListener('change', position);
  }

  const home = document.querySelector('.v81-home');
  if (home) {
    // Keep the company facts and the register together. The portrait belongs to the desktop hero.
    placeAfterAt(home.querySelector('.v81-stage-facts'), home.querySelector('.v81-mobile-services'));
    placeAfterAt(home.querySelector('.v81-calculator'), home.querySelector('.v81-lease-types'));
  }
  // The company event is a project story, not proof of registration or the next task.
  placeAfterAt(document.querySelector('.co81-hero > figure'), document.querySelector('.co81-directory'));
  placeAfterAt(document.querySelector('.lp81 > .lp81-facts'), document.querySelector('.lp81-hero-copy'));
  // On a phone the title and terms precede the comparison with other lease types.
  placeAfterAt(document.querySelector('.lp81-type > .lp81-type-tabs'), document.querySelector('.lp81-type > #lease-conditions'));
  placeAfterAt(document.querySelector('.inv81-glossary-head aside'), document.querySelector('.inv81-glossary .enc81-jump'));
  // Only optional context is folded. Keep the real nodes (IDs, links and listeners),
  // and put them back in place on rotation. The unenhanced page stays fully readable.
  const mobileEffects = [];
  function onPhone(setup) {
    let undo = null;
    mobileEffects.push(() => {
      if (mobile.matches && !undo) undo = setup();
      else if (!mobile.matches && undo) { undo(); undo = null; }
    });
  }
  function fold(nodes, title, kind = '', permanent = false) {
    const items = Array.from(nodes).filter(Boolean);
    if (!items.length) return;
    const setupFold = () => {
      const box = document.createElement('details');
      const summary = document.createElement('summary');
      box.className = ('v81-fold ' + kind).trim();
      items[0].before(box);
      box.append(summary);
      if (typeof title === 'string') summary.textContent = title;
      else {
        summary.setAttribute('aria-label', title.textContent.trim());
        summary.append(title);
      }
      box.append(...items.filter(node => node !== title));
      return () => {
        const focused = summary === document.activeElement;
        box.replaceWith(...items);
        if (focused) {
          const next = items.map(node => node.matches('a,button') ? node : node.querySelector('a,button')).find(Boolean);
          next?.focus({preventScroll: true});
        }
      };
    };
    if (permanent) setupFold();
    else onPhone(setupFold);
  }

  // Keep the links in place across rotation, zoom and changes in text size.
  const directory = document.querySelector('.v81-footer-groups');
  if (directory) {
    const groups = Array.from(directory.children, section => {
      const title = section.querySelector('h2'), list = section.querySelector('ul');
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.textContent = title.textContent;
      toggle.setAttribute('aria-controls', list.id);
      const expand = value => {
        toggle.setAttribute('aria-expanded', String(value));
        list.hidden = !value;
      };
      toggle.onclick = () => expand(list.hidden);
      return {title, list, toggle, expand};
    });
    let compact;
    function arrange() {
      const small = directory.clientWidth < parseFloat(getComputedStyle(directory).fontSize) * 56;
      if (small === compact) return;
      compact = small;
      directory.classList.toggle('foot-compact', compact);
      for (const {title, list, toggle, expand} of groups) {
        if (compact) {
          title.replaceChildren(toggle);
          expand(list.contains(document.activeElement) || toggle.getAttribute('aria-expanded') === 'true');
        } else {
          const focused = toggle === document.activeElement;
          title.textContent = toggle.textContent;
          list.hidden = false;
          if (focused) list.querySelector('a')?.focus({preventScroll:true});
        }
      }
    }
    arrange();
    new ResizeObserver(arrange).observe(directory);
  }

  document.querySelectorAll('#home-resources .v81-resources > section')
    .forEach(section => {
      const label = section.querySelector('h2,h3');
      if (label) fold(section.children, label, 'v81-link-fold');
    });
  // In product pages the conditions and the request form precede the company story.
  document.querySelectorAll('.v81-landing #programs-block article').forEach(card => {
    const name = card.querySelector('h3');
    if (name) fold([card], card.firstElementChild.textContent.includes('допобеспечением')
      ? 'С дополнительным обеспечением' : name.textContent, 'v81-program-fold');
  });
  for (const [selector, label] of [
    ['.v81-landing:not(.mc-programme) #about-company', 'Опыт и проекты компании'],
    ['.v81-landing:not(.mc-programme) #offer-details-block > div:last-child', 'Что учесть при выборе'],
    ['#leasing-fl-page #about-section', 'Как работает возвратный лизинг'],
    ['#leasing-fl-page #scheme-section', 'Схема передачи имущества и расчётов'],
    ['#leasing-fl-page #benefits-section', 'Дополнительные преимущества'],
    ['#leasing-fl-page #catalog-section', 'Что можно взять в лизинг'],
  ]) {
    const item = document.querySelector(selector);
    if (item) fold([item], label, '', item.id === 'about-company');
  }
  const terms = document.querySelector('dl#issue-terms') || document.querySelector('.issue81-terms')?.closest('.v81-table-frame');
  if (terms && !terms.closest('.iv-record')) {
    const heading = terms.previousElementSibling;
    fold([heading?.matches('h2') ? heading : null, terms], 'Полные условия выпуска');
    // Separate the exchange programme from the instrument the investor opened.
    const article = terms.closest('article');
    const programme = article?.querySelector(':scope > h2');
    if (programme && programme !== heading && programme.textContent.includes('программе')) {
      const group = [programme];
      while (group.at(-1).nextElementSibling?.matches('.v81-table-frame') &&
             group.at(-1).nextElementSibling !== terms) group.push(group.at(-1).nextElementSibling);
      fold(group, 'Биржевая программа и её документы');
    }
  }
  // Keep the public notice links at the top. The statutory text has a numbered index.
  const disclosure = document.querySelector('.rd81-details > .v81-article');
  if (disclosure) {
    const sections = [];
    for (const node of disclosure.children) {
      if (node.matches('p') && /^\d+\./.test(node.textContent.trim()) && node.querySelector('b,strong')) sections.push([]);
      sections.at(-1)?.push(node);
    }
    const titles = ['Регистрация, адрес и контакты', 'Устав', 'Виды сделок', 'Как оценивают клиента и имущество',
      'Типовые условия договора', 'Региональная сеть и дочерние компании', 'Годовая отчётность',
      'Уставный фонд', 'Уведомление Нацбанка о лизинге жилья'];
    if (sections.length === titles.length) sections.forEach((nodes, i) => fold(nodes, titles[i], 'rd81-detail', true));
  }

  // Archive searches always cover the whole list, including older records.
  const archive = document.querySelector('.corp81-find');
  if (archive) {
    const years = Array.from(document.querySelectorAll('.corp81-year'));
    const older = years.slice(2);
    const clients = document.querySelector('.corp81-clients');
    const extra = Array.from(clients?.children || []).slice(6);
    if (older.length || extra.length) onPhone(() => {
      const input = archive.querySelector('input');
      const control = document.createElement('button');
      control.type = 'button';
      control.className = 'text-link v81-archive-expand';
      const entries = older.length ? older : extra;
      const more = older.length ? 'Публикации за прошлые годы' : 'Все клиенты (' + clients.children.length + ')';
      (clients || older[0]).before(control);
      if (clients) clients.after(control);
      let expanded = false;
      function update() {
        control.hidden = Boolean(input.value.trim());
        if (clients && !control.hidden) archive.querySelector('[role="status"]').textContent = expanded ? 'Все клиенты: ' + clients.children.length : 'Показано 6 из ' + clients.children.length;
        control.textContent = expanded ? 'Свернуть список' : more;
        control.setAttribute('aria-expanded', String(expanded));
        entries.forEach(row => row.classList.toggle('v81-archive-later', !control.hidden && !expanded));
      }
      function reveal() {
        if (entries.some(node => node.matches(':target') || node.querySelector(':target'))) {
          expanded = true;
          update();
        }
      }
      control.addEventListener('click', () => {
        expanded = !expanded;
        update();
        if (expanded && clients) extra[0].scrollIntoView({block:'nearest'});
        if (!expanded) control.scrollIntoView({block: 'nearest'});
      });
      const reset = () => queueMicrotask(() => { if (control.isConnected) update(); });
      window.addEventListener('popstate', reset);
      input.addEventListener('input', update);
      archive.addEventListener('reset', reset);
      window.addEventListener('hashchange', reveal);
      update();
      reveal();
      return () => {
        window.removeEventListener('popstate', reset);
        input.removeEventListener('input', update);
        archive.removeEventListener('reset', reset);
        window.removeEventListener('hashchange', reveal);
        control.remove();
        if (clients && !input.value.trim()) archive.querySelector('[role="status"]').textContent = 'Все клиенты: ' + clients.children.length;
        entries.forEach(row => row.classList.remove('v81-archive-later'));
      };
    });
  }

  // For programmes the customer needs conditions before a preparation checklist.
  // Keep the section and its jump link in the same reading order, even on rotation.
  const preparation = document.querySelector('.ld81-checks');
  if (preparation) {
    const documents = document.querySelector('.ld81-conditions');
    const nav = document.querySelector('.ld81 .lp81-jump');
    const navItem = id => nav?.querySelector('a[href="#' + id + '"]')?.closest('li');
    if (documents && preparation.nextElementSibling === documents) {
      placeAfterAt(preparation, documents);
      placeAfterAt(navItem(preparation.id), navItem(documents.id));
    }
    const label = preparation.querySelector('h2');
    const checks = preparation.querySelector('ul');
    if (label && checks && label.nextElementSibling === checks) fold([label, checks], label, 'v81-preparation');
  }

  // The company evidence page contains short facts followed by twelve full records.
  const facts = document.querySelector('#av-proof-page > div > section:first-child > div:last-child');
  if (facts && facts.children.length > 2) {
    fold(Array.from(facts.children).slice(2), 'Рейтинги, проекты и инвестиции', 'v81-proof-facts');
  }
  const evidenceLabels = {
    'ap-panel-1': 'Основание компании', 'ap-panel-2': 'Свидетельство о регистрации',
    'ap-panel-3': 'Рейтинг деловой репутации', 'ap-panel-4': 'Отраслевые рейтинги',
    'ap-panel-5': 'Премия «Народная марка»', 'ap-panel-6': 'Отзывы клиентов',
    'ap-panel-7': 'Договоры лизинга', 'ap-panel-8': 'Участие в ассоциациях',
    'ap-panel-9': 'Руководители компании', 'ap-panel-10': 'Облигации и инвесторы',
    'ap-panel-11': 'Номинация «Лучший эмитент»', 'ap-panel-12': 'Проект ПРООН'
  };
  document.querySelectorAll('#apWidgetGrid > article > [id]').forEach(panel => {
    if (evidenceLabels[panel.id]) fold([panel], evidenceLabels[panel.id], 'rd81-detail', true);
  });

  // Keep a full article readable. Only group independent background material.
  const intro = document.querySelector('#leasing-fl-page > section:first-child:not([id])');
  if (intro?.nextElementSibling?.id === 'conditions-section') fold([intro], 'О программе первой сделки');
  const event = document.querySelector('.co81 > figure, .co81-hero > figure');
  if (event) event.querySelector('img').loading = 'lazy';
  const glossaryIndex = document.querySelector('.inv81-terms');
  if (glossaryIndex) {
    // Topic jump links lead directly to the first named terms. The search spans all topics.
    for (const section of glossaryIndex.children) {
      const more = Array.from(section.querySelectorAll('dl > div')).slice(5);
      if (more.length < 4) continue;
      more[0].tabIndex = -1;
      const control = document.createElement('button');
      control.className = 'text-link v81-archive-expand';
      control.type = 'button';
      const group = section.querySelector('dl');
      const input = document.querySelector('[data-term-search] input');
      const clear = document.querySelector('[data-clear-term-search]');
      group.after(control);
      let expanded = false;
      function update() {
        control.hidden = Boolean(input?.value.trim());
        control.textContent = expanded ? 'Свернуть раздел' : 'Показать ещё ' + more.length;
        control.setAttribute('aria-expanded', String(expanded));
        control.setAttribute('aria-label', control.textContent + ' · ' + section.querySelector('h2').textContent);
        more.forEach(row => row.classList.toggle('v81-archive-later', !control.hidden && !expanded));
      }
      function sync() {
        if (more.some(row => row.matches(':target'))) expanded = true;
        update();
      }
      control.addEventListener('click', () => {
        expanded = !expanded;
        update();
        if (expanded) (more[0].querySelector('button') || more[0]).focus();
        else control.scrollIntoView({block:'nearest'});
      });
      input?.addEventListener('input', sync);
      clear?.addEventListener('click', sync);
      window.addEventListener('pageshow', sync);
      window.addEventListener('hashchange', sync);
      sync();
    }
  }

  // Pair the original definition with its permanent link instead of showing the same index twice.
  const glossary = document.querySelector('.v81-investor-dictionary');
  if (glossary) {
    const list = glossary.querySelector(':scope > ul');
    const directory = document.getElementById('v81-section-pages');
    const clean = s => s.toLowerCase().trim().replaceAll('ё', 'е');
    const links = new Map(Array.from(directory?.querySelectorAll('a') || [], a => [clean(a.textContent), a]));
    const rows = Array.from(list?.children || [], row => {
      const name = row.querySelector(':scope > a');
      const answer = row.querySelector(':scope > div');
      const key = clean(name?.textContent || '');
      return { row, name, answer, key, target: links.get(key), text: clean(row.textContent) };
    });
    if (rows.length && rows.length === links.size && rows.every(row => row.answer && row.target)) {
      const search = document.createElement('div');
      search.className = 'v81-term-find';
      search.innerHTML = '<label>Найти термин<input type="search" autocomplete="off" placeholder="Например, дивиденды"></label><div role="status"></div>';
      const input = search.querySelector('input');
      const status = search.querySelector('[role="status"]');
      list.before(search);
      directory.hidden = true;
      for (const item of rows) {
        const box = document.createElement('details');
        const label = document.createElement('summary');
        label.textContent = item.name.textContent;
        box.className = 'v81-fold';
        item.link = item.target.cloneNode(false);
        item.link.className = 'text-link';
        item.link.textContent = 'Подробнее о термине';
        item.answer.append(item.link);
        box.append(label, item.answer);
        item.name.replaceWith(box);
        item.box = box;
      }
      const alphabet = document.createElement('div');
      alphabet.className = 'rd81-letters';
      alphabet.setAttribute('role','group');
      alphabet.setAttribute('aria-label','Первая буква термина');
      let initial = '';
      const letters = [...new Set(rows.map(item => item.key[0]))].sort((a,b)=>a.localeCompare(b,'ru'));
      for (const letter of ['', ...letters]) {
        const key = document.createElement('button');
        key.type = 'button';
        key.value = letter;
        key.textContent = letter.toUpperCase() || 'Все';
        key.addEventListener('click', () => {
          initial = letter;
          input.value = '';
          filterTerms();
        });
        alphabet.append(key);
      }
      search.after(alphabet);
      function filterTerms() {
        const query = clean(input.value);
        alphabet.hidden = Boolean(query);
        const exact = rows.filter(item => item.key.startsWith(initial) && item.key.includes(query));
        const results = exact.length || initial ? exact : rows.filter(item => item.text.includes(query));
        const visible = new Set(results);
        for (const key of alphabet.children)
          key.setAttribute('aria-pressed',String(!query && initial === key.value));
        for (const item of rows) {
          item.row.hidden = !visible.has(item);
          item.box.open = visible.has(item) && (results.length === 1 || item.key === query);
        }
        status.textContent = results.length ? (query || initial ? 'Найдено ' : 'Всего терминов ') + results.length : 'Попробуйте часть слова или другое название.';
      }
      input.addEventListener('input', () => {initial = ''; filterTerms();});
      filterTerms();
      window.addEventListener('pageshow', e => { if (!e.persisted && input.value) filterTerms(); });
    }
  }

  // In the issue glossaries a term remains a dl entry. Reveal one definition on request,
  // on an exact result or when following a shared link including its fragment.
  const termSearch = document.querySelector('[data-term-search] input');
  if (termSearch) onPhone(() => {
    const entries = Array.from(document.querySelectorAll('.inv81-terms dl > div'), (row, i) => {
      const dt = row.querySelector('dt');
      const dd = row.querySelector('dd');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'v81-definition';
      const oldId = dd.id;
      if (!oldId) dd.id = 'v81-definition-' + i;
      button.setAttribute('aria-controls', dd.id);
      button.append(...dt.childNodes);
      dt.append(button);
      const show = open => {
        button.setAttribute('aria-expanded', String(open));
        dd.hidden = !open;
      };
      button.addEventListener('click', () => show(dd.hidden));
      show(false);
      return {row, dt, dd, button, show, oldId};
    });
    function matched() {
      const query = termSearch.value.trim().toLowerCase();
      const count = entries.filter(item => !item.row.hidden).length;
      entries.forEach(({ row, button, show }) => show(!row.hidden && (
        row.matches(':target') || (query && (count <= 3 || query === button.textContent.toLowerCase().trim())))));
    }
    // Run after the dictionary's own text filter, including restoration on Back.
    const update = () => queueMicrotask(() => { if (mobile.matches) matched(); });
    const clear = document.querySelector('[data-clear-term-search]');
    clear?.addEventListener('click', update);
    termSearch.addEventListener('input', update);
    window.addEventListener('pageshow', update);
    matched();
    return () => {
      clear?.removeEventListener('click', update);
      termSearch.removeEventListener('input', update);
      window.removeEventListener('pageshow', update);
      entries.forEach(({button, dd, oldId}) => {
        button.replaceWith(...button.childNodes);
        dd.hidden = false;
        if (!oldId) dd.removeAttribute('id');
      });
    };
  });

  function revealMobileTarget(hash) {
    if (!hash) return;
    let id;
    try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    if (!target) return;
    if (target === document.getElementById('v81-section-pages') && glossary && target.hidden) {
      glossary.querySelector('input')?.focus();
      return;
    }
    if (!mobile.matches) return;
    let changed = target.classList.contains('v81-archive-later');
    const inner = target.querySelector(':scope > details.v81-preparation');
    if (inner && !inner.open) { inner.open = true; changed = true; }
    const term = target.closest('.inv81-terms dl > div')?.querySelector('.v81-definition[aria-expanded="false"]');
    if (term) { term.click(); changed = true; }
    for (let el = target; el; el = el.parentElement) {
      if (el.matches('details.v81-fold:not([open])')) { el.open = true; changed = true; }
    }
    if (changed) requestAnimationFrame(() => target.scrollIntoView({block: 'start'}));
  }
  function applyPhoneLayout() {
    const effects = mobile.matches ? mobileEffects : [...mobileEffects].reverse();
    effects.forEach(update => update());
    revealMobileTarget(location.hash);
  }

  // This legacy announcement used an otherwise empty table column for spacing.
  // Preserve every content node and leave financial data tables intact.
  for (const frame of document.querySelectorAll('.news-prose .v81-table-frame')) {
    const table = frame.querySelector(':scope > table');
    if (!table || table.rows.length !== 2 || table.querySelector('th,caption') || frame.children.length !== 1) continue;
    const [first, second] = table.rows;
    if (first.cells.length !== 1 || first.cells[0].colSpan !== 2 || second.cells.length !== 2 ||
        !second.cells[0].querySelector('h3 + ul') || second.cells[1].childElementCount || second.cells[1].textContent.trim()) continue;
    const copy = document.createElement('div');
    copy.className = 'v81-issue-copy';
    copy.append(...first.cells[0].childNodes, ...second.cells[0].childNodes);
    frame.replaceWith(copy);
  }

  // Only index long pages without an existing outline. Use stable fragment targets.
  const reading = document.querySelector('main .news-prose, main article.v81-landing');
  if (reading && !reading.closest('.news-record, .news-payout') && !document.querySelector('main .news-toc') && !reading.querySelector('nav, .v81-outline')) {
    const topics = [...reading.querySelectorAll('h2')].filter(h =>
      h.textContent.trim() && !h.closest('.v81-landing-cta, [hidden], #about-company, #stats-block, #contact, form'));
    if (topics.length >= 3 && reading.textContent.length > 3000) {
      const outline = document.createElement('details');
      outline.className = 'v81-outline';
      const summary = document.createElement('summary');
      summary.id = 'reading-index';
      summary.textContent = reading.matches('.news-prose') ? 'Разделы статьи' : 'Разделы программы';
      const nav = document.createElement('nav');
      nav.setAttribute('aria-label', summary.textContent);
      topics.forEach((h,i) => {
        if (!h.id) h.id = 'reading-topic-' + (i+1);
        h.tabIndex = -1;
        const link = document.createElement('a');
        link.href = '#' + h.id;
        link.textContent = h.textContent.trim().replace('ВЫБРАТЬ ПРЕДМЕТ ЛИЗИНГА','Выбрать предмет лизинга');
        nav.append(link);
      });
      outline.append(summary,nav);
      reading.before(outline);
      const side = matchMedia('(min-width:1100px)');
      if (reading.matches('.news-prose')) {
        const updateOutline = () => { outline.open = side.matches; };
        side.addEventListener('change', updateOutline);
        updateOutline();
      }
      const back = document.createElement('a');
      back.className = 'v81-return';
      back.href = '#' + summary.id;
      back.textContent = 'К списку разделов';
      back.addEventListener('click', () => {
        outline.open = true;
        summary.focus({preventScroll:true});
      });
      reading.after(back);
      if (location.hash.startsWith('#reading-')) requestAnimationFrame(() => {
        const h = document.getElementById(location.hash.slice(1));
        if (h) { revealMobileTarget(location.hash); h.scrollIntoView(); }
      });
    }
  }

  const splitIncome = matchMedia('(min-width: 761px)');
  for (const calc of document.querySelectorAll('.income81 .calc81-layout')) {
    placeAfterAt(calc.querySelector('.lc-output > .calc81-summary'), calc.querySelector('.income81-period'), splitIncome);
  }

  applyPhoneLayout();
  mobile.addEventListener('change', applyPhoneLayout);
  window.addEventListener('hashchange', () => revealMobileTarget(location.hash));
  document.addEventListener('click', event => {
    const a = event.target.closest('a[href]');
    if (a && a.hash && a.origin === location.origin && a.pathname === location.pathname &&
        a.search === location.search && !event.ctrlKey && !event.metaKey && !event.shiftKey) revealMobileTarget(a.hash);
  }, true);

  const choices = document.querySelectorAll('.v81-asset-grid, .v81-investor-routes, .v81-lease-types, .mc-choice-index, .mc-grid, .lp81-options, .sd81-dealers, .v81-guide-choices, .lp81-process, .income81-links, .newsroom, .news-selection-links');
  if (choices.length) {
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
      if (link.protocol !== 'http:' && link.protocol !== 'https:' && link.protocol !== 'file:') return;
      if (link.pathname === location.pathname && link.origin === location.origin && link.search === location.search) return;
      const group = Array.from(choices).findIndex(section => section.contains(link));
      const selection = group < 0 ? null : {group, href: link.getAttribute('href')};
      if (selection || history.state?.catalogueSelection) {
        try { history.replaceState({...history.state, catalogueSelection: selection}, ''); }
        catch { /* The native link also works in read-only offline previews. */ }
      }
    });
    window.addEventListener('pageshow', event => {
      if (!event.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
      const selection = history.state?.catalogueSelection;
      if (!selection) return;
      const selected = Array.from(choices[selection.group ?? 0]?.querySelectorAll('a[href]') || []).find(link =>
        link.getAttribute('href') === (selection.href ?? selection));
      if (!selected) return;
      requestAnimationFrame(() => {
        if (!selected.getClientRects().length) return;
        const headerBottom = Math.max(0, header.getBoundingClientRect().bottom);
        const jump = selected.closest('.lp81')?.querySelector('.lp81-jump');
        const jumpRect = jump?.getBoundingClientRect();
        const stickyBottom = jumpRect && getComputedStyle(jump).position === 'sticky' && jumpRect.top <= headerBottom + 1
          ? Math.max(headerBottom, jumpRect.bottom) : headerBottom;
        const rect = selected.getBoundingClientRect();
        if (rect.top < stickyBottom || rect.bottom > innerHeight) {
          selected.scrollIntoView({block: 'center', behavior: 'instant'});
        }
        selected.focus({preventScroll: true});
      });
    });
  }

  const lastLayout = new WeakMap();
  const localRequestReceiver = document.querySelector('meta[name="av-demo-attachments"][content="supported"]') &&
    !document.querySelector('meta[name="av-offline-root"]');
  const initializedExtras = new WeakSet();

  function prepareCalculatorExtras(root) {
    root.querySelectorAll('.calc81').forEach(calculator => {
      // The compact view is the only one that actually hides the inputs.
      const edit = calculator.querySelector('.calc81-mobile-edit');
      if (edit && !initializedExtras.has(edit)) {
        initializedExtras.add(edit);
        edit.textContent = 'К параметрам';
        edit.setAttribute('aria-label','Вернуться к параметрам расчёта');
        const origin = calculator.querySelector('[data-calc-example-price]');
        const inputs = calculator.querySelector('.lc-inputs');
        if (origin && inputs) {
          const hint = document.createElement('p');
          hint.className = 'calc81-example-hint';
          hint.textContent = calculator.dataset.program === 'leaseback'
            ? 'Стоимость для примера. Укажите ориентировочную стоимость своего имущества.'
            : 'Цена для примера. Укажите цену продавца для своего расчёта.';
          hint.dataset.defaultText = hint.textContent;
          if (origin.dataset.offerLabel) hint.textContent = origin.dataset.offerLabel;
          inputs.before(hint);
          origin.dataset.defaultText = 'Расчёт по цене из примера.';
          origin.textContent = origin.dataset.offerLabel || origin.dataset.defaultText;
        }
      }
      const summary = calculator.querySelector('[data-mobile-comparison]');
      if (!summary || initializedExtras.has(summary)) return;
      initializedExtras.add(summary);
      const table = calculator.querySelector('.calc81-comparison');
      const payment = summary.parentElement;
      const single = payment.querySelector('[data-mobile-single]');
      const compareLabel = calculator.querySelector('.calc81-compare-label');

      function copyText(destination, source) {
        const text = source.textContent;
        if (destination.textContent !== text) destination.textContent = text;
      }

      function syncComparison() {
        const visible = !table.hidden;
        summary.hidden = !visible;
        single.hidden = visible;
        const toggle = compareLabel.closest('button');
        const caption = visible ? 'Свернуть сравнение' : 'Сравнить графики';
        if (compareLabel.textContent !== caption) compareLabel.textContent = caption;
        toggle.setAttribute('aria-label', caption);
        toggle.title = caption;
        if (!visible) return;
        for (const field of summary.querySelectorAll('[data-mobile-compare]')) {
          copyText(field, table.querySelector('[data-compare-value="first"][data-compare-plan="' + field.dataset.mobileCompare + '"]'));
        }
        copyText(summary.querySelector('[data-mobile-compare-currency]'), table.querySelector('[data-compare-currency]'));
        copyText(summary.querySelector('[data-mobile-compare-difference]'), table.querySelector('[data-compare-difference]'));
      }

      syncComparison();
      const update = new MutationObserver(syncComparison);
      update.observe(table, {childList: true, subtree: true, attributes: true, attributeFilter: ['hidden']});
    });
    if (localRequestReceiver) root.querySelectorAll('[data-calc-attachment]').forEach(details => {
      if (initializedExtras.has(details)) return;
      initializedExtras.add(details);
      const file = details.querySelector('input[type="file"]');
      const remove = details.querySelector('[data-remove-calc-attachment]');
      const name = details.querySelector('[data-calc-file-name]');
      const pick = details.querySelector('[data-pick-offer]');
      const error = details.querySelector('#lc-attachment-error');
      details.hidden = false;
      file.disabled = false;
      function updateFile() {
        const attachment = file.files[0];
        const wrongSize = attachment && (!attachment.size || attachment.size > 10 * 1024 * 1024);
        const wrongFormat = attachment && !/\.(pdf|jpe?g|png|webp)$/i.test(attachment.name);
        const message = wrongSize ? 'Выберите непустой файл размером до 10 МБ.'
          : wrongFormat ? 'Подойдут PDF, JPG, PNG или WebP. Можно удалить файл и указать ссылку на имущество.'
          : attachment?.name.length > 255 ? 'Сократите имя файла до 255 символов.' : '';
        remove.hidden = !attachment;
        name.hidden = !attachment;
        name.textContent = attachment ? attachment.name : '';
        pick.textContent = attachment ? 'Заменить файл' : 'Приложить предложение';
        file.setAttribute('aria-invalid', String(Boolean(message)));
        file.setCustomValidity(message);
        error.textContent = message;
      }
      file.addEventListener('change', updateFile);
      file.addEventListener('invalid', event => {
        event.preventDefault();
        updateFile();
        if (file.form.querySelector(':invalid') === file) file.focus();
      });
      file.form.addEventListener('reset', () => queueMicrotask(updateFile));
      remove.addEventListener('click', () => {
        file.value = '';
        updateFile();
        file.focus();
      });
    });

    root.querySelectorAll('[data-use-schedule-summary]').forEach(button => {
      if (initializedExtras.has(button) || !(navigator.share || navigator.clipboard?.writeText)) return;
      initializedExtras.add(button);
      const dialog = button.closest('dialog');
      const status = dialog.querySelector('[data-schedule-share-status]');
      const canShare = typeof navigator.share === 'function';
      const action = canShare ? 'Поделиться расчётом' : 'Скопировать расчёт';
      button.setAttribute('aria-label', action);
      button.title = action;
      // Use a distinct copy symbol when the native share sheet isn't available.
      const shape = canShare
        ? '<path d="M12 15V2.8M7.8 7 12 2.8 16.2 7M7 10H5.8A1.8 1.8 0 0 0 4 11.8v7.4A1.8 1.8 0 0 0 5.8 21h12.4a1.8 1.8 0 0 0 1.8-1.8v-7.4a1.8 1.8 0 0 0-1.8-1.8H17"/>'
        : '<rect x="8" y="8" width="12.5" height="13" rx="2"/><path d="M15 5V4a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 4v10A1.5 1.5 0 0 0 5 15.5h.5"/>';
      button.innerHTML = '<svg aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + shape + '</svg>';
      button.hidden = false;
      dialog.addEventListener('close', () => { status.textContent = ''; status.hidden = true; });
      button.addEventListener('click', async () => {
        const terms = dialog.querySelector('#lc-schedule-summary').textContent.trim();
        const plan = dialog.querySelector('#lc-schedule-mode input:checked')?.parentElement.textContent.trim();
        const amounts = Array.from(dialog.querySelectorAll('.lc81-schedule-metrics > div'))
          .map(row => row.querySelector('dt').textContent + ' — ' + row.querySelector('dd').textContent);
        const currencyNote = dialog.querySelector('.calc81-contract-currency-note:not([hidden])')?.textContent.trim();
        const text = ['АВАНГАРД ЛИЗИНГ. Предварительный расчёт', [terms, plan].filter(Boolean).join(' · '), ...amounts, currencyNote].filter(Boolean).join('\n');
        button.disabled = true;
        status.hidden = true;
        try {
          if (canShare) await navigator.share({text});
          else {
            await navigator.clipboard.writeText(text);
            if (dialog.open) {
              status.textContent = 'Сводка скопирована.';
              status.hidden = false;
            }
          }
        } catch (error) {
          if (error.name !== 'AbortError' && dialog.open) {
            status.textContent = canShare ? 'Не удалось поделиться расчётом. Попробуйте ещё раз.' : 'Не удалось скопировать расчёт. Проверьте разрешение на копирование.';
            status.hidden = false;
          }
        } finally {
          button.disabled = false;
        }
      });
    });
  }

  function updateDisclosures(root) {
    root.querySelectorAll('[data-phone-disclosure]').forEach(details => {
      if (lastLayout.get(details) === mobile.matches) return;
      details.open = !mobile.matches;
      lastLayout.set(details, mobile.matches);
    });
  }
  updateDisclosures(document);
  prepareCalculatorExtras(document);
  mobile.addEventListener('change', () => updateDisclosures(document));
  // The drawer mounts a calculator on demand and can reuse it on the next visit.
  const drawerContent = calculator?.querySelector('.calc-drawer-content');
  if (drawerContent) new MutationObserver(() => {
    updateDisclosures(drawerContent);
    prepareCalculatorExtras(drawerContent);
  }).observe(drawerContent, { childList: true });
  document.querySelectorAll('.enc81 [data-phone-disclosure]').forEach(details => {
    details.addEventListener('click', event => {
      const link = event.target.closest('a[href^="#"]');
      if (!mobile.matches || !link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const destination = document.getElementById(link.hash.slice(1));
      if (destination && !details.contains(destination)) {
        details.open = false;
        destination.tabIndex = -1;
        destination.focus({ preventScroll: true });
      }
    });
  });

  if (typeof menu.showModal === 'function') {
    const close = menu.querySelector('[data-mobile-close]');
    // A single tap opens the section. Keep the selected heading and first actions visible together.
    const menuTitle = menu.querySelector('.v81-mobile-drawer-head');
    const menuBounds = new ResizeObserver(() => {
      if (menu.open) menu.style.setProperty('--v81-drawer-title', menuTitle.offsetHeight + 'px');
    });
    menuBounds.observe(menuTitle);
    for (const item of navigation.querySelectorAll('details')) {
      item.addEventListener('toggle', () => {
        if (!menu.open || !item.open) return;
        const row = item.getBoundingClientRect();
        const top = menuTitle.getBoundingClientRect().bottom;
        const bottom = menu.getBoundingClientRect().bottom;
        if (row.top < top || row.top + Math.min(row.height, 282) > bottom) {
          menu.scrollBy({top: row.top - top, behavior: 'instant'});
        }
      });
    }
    let returnFromCalculator = false;
    let fragmentDestination;
    trigger.setAttribute('role', 'button');
    trigger.setAttribute('aria-controls', menu.id);
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('keydown', event => {
      if (event.key === ' ') {
        event.preventDefault();
        trigger.click();
      }
    });
    document.documentElement.classList.add('v81-mobile-ready');

    let previousMenu = history.state?.avMenu;
    window.addEventListener('pageshow', event => {
      if (event.persisted) previousMenu = history.state?.avMenu;
    });
    trigger.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!compactNavigation.matches || menu.open) return;
      event.preventDefault();
      menu.querySelector('[data-mobile-navigation]').append(navigation);
      menu.showModal();
      const restore = previousMenu && Array.from(navigation.querySelectorAll('summary')).find(s => s.id === previousMenu.id);
      if (restore) restore.parentElement.open = true;
      menu.scrollTop = previousMenu?.top || 0;
      trigger.setAttribute('aria-expanded', 'true');
      (restore || close).focus({ preventScroll: true });
      previousMenu = null;
      try { history.replaceState({...history.state, avMenu:null}, ''); } catch {}
    });

    close.addEventListener('click', () => menu.close());
    menu.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      menu.close();
    });
    menu.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]');
      if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!event.defaultPrevented && !link.target && link.origin === location.origin && link.pathname !== location.pathname) {
        const id = navigation.querySelector('details[open] summary')?.id;
        try { history.replaceState({...history.state, avMenu:{id, top:menu.scrollTop}}, ''); } catch {}
      }
      returnFromCalculator = calculator.open;
      if (!event.defaultPrevented && !link.target && link.hash &&
          link.origin === location.origin && link.pathname === location.pathname && link.search === location.search) {
        fragmentDestination = document.getElementById(link.hash.slice(1));
      }
      menu.close();
    });

    menu.addEventListener('close', () => {
      navigation.querySelectorAll('details[open]').forEach((section) => { section.open = false; });
      header.append(navigation);
      trigger.setAttribute('aria-expanded', 'false');
      const destination = fragmentDestination;
      fragmentDestination = undefined;
      if (!compactNavigation.matches || calculator.open) return;
      if (destination?.getClientRects().length) {
        const heading = destination.querySelector(':scope > h1, :scope > h2, :scope > h3') || destination;
        if (heading.tabIndex < 0) heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      } else trigger.focus({ preventScroll: true });
    });

    calculator.addEventListener('close', () => {
      if (returnFromCalculator && compactNavigation.matches) trigger.focus({ preventScroll: true });
      returnFromCalculator = false;
    });

    compactNavigation.addEventListener('change', () => {
      if (!compactNavigation.matches && menu.open) menu.close();
      if (compactNavigation.matches) {
        const expanded = header.querySelector('.v81-desktop-nav .site-disclosure[open]');
        if (expanded) {
          const hadFocus = expanded.contains(document.activeElement);
          expanded.open = false;
          if (hadFocus) trigger.focus({preventScroll: true});
        }
      }
    });
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-mobile-calc]');
    if (!link || !mobile.matches) return;
    const block = link.closest('.embedded-calc');
    const heading = block.querySelector('#' + link.dataset.mobileCalc);
    if (!heading) return;
    event.preventDefault();
    const payments = heading.id === 'lc-payment-results';
    if (payments && block.hasAttribute('data-object-price-missing')) {
      const price = block.querySelector('#lc-price');
      price.focus({preventScroll:true});
      price.scrollIntoView({block:'center'});
      return;
    }
    block.toggleAttribute('data-mobile-result', payments);
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    // Scrolling all ancestors scrolled the close button out of the dialog.
    const drawer = block.closest('.calc-drawer');
    const content = block.closest('.calc-drawer-content');
    if (drawer && content) {
      drawer.scrollTop = 0;
      content.scrollTop = 0;
    } else heading.scrollIntoView({ block: 'start' });
  });
})();

// Printable schedule is derived from the selected live plan, including the last instalment.
// Drawer calculators are cloned on demand, so initialise them on their first schedule action.
const printableSchedules81 = new WeakSet();
function setupPrintableSchedule81(dialog) {
  if (printableSchedules81.has(dialog)) return;
  const row=dialog.querySelector('.lc81-schedule-action-row');
  if (!row) return;
  printableSchedules81.add(dialog);
  const btn=(label,action)=>{
    const el=document.createElement('button');
    el.type='button'; el.className='text-link'; el.textContent=label;
    el.addEventListener('click',action);return el;
  };
  const back=()=>{dialog.querySelector('.schedule-preview')?.remove();document.querySelector('.schedule-paper')?.remove();};
  dialog.addEventListener('close',back);
  const open=btn('Версия для печати',()=>{
    const positions = [dialog, ...dialog.querySelectorAll('.lc-table-scroll,.lc-payment-list')]
      .map(el => [el, el.scrollTop, el.scrollLeft]);
    const paper=document.createElement('article');
    paper.className='schedule-paper';paper.lang='ru';
    const line=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;paper.append(el)};
    const get=s=>dialog.querySelector(s)?.textContent.trim()||'';
    line('h2','АВАНГАРД ЛИЗИНГ · График платежей');
    line('p',new Date().toLocaleDateString('ru-RU')+' · '+(dialog.querySelector('[name="schedule-mode"]:checked')?.parentElement.textContent.trim()||''));
    if (dialog.dataset.planContext) line('p',dialog.dataset.planContext);
    line('p',get('#lc-schedule-summary'));
    if (get('.calc81-contract-currency-note:not([hidden])')) line('p',get('.calc81-contract-currency-note:not([hidden])'));
    line('p',['Аванс '+get('[data-schedule-deposit]'),'Выкуп '+get('[data-schedule-buyout]'),'Всего '+get('[data-schedule-total]')].join(' · '));
    line('p','Предварительный расчёт. Условия уточняются по заявке.');
    if (get('.lc81-schedule-tax-note')) line('p',get('.lc81-schedule-tax-note'));
    const table=dialog.querySelector('table').cloneNode(true);
    table.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
    paper.append(table);
    const view=document.createElement('section');view.className='schedule-preview';
    const close=btn('К графику',()=>{
      back();
      open.focus({preventScroll:true});
      for (const [el,top,left] of positions) el.scrollTo({top,left,behavior:'instant'});
    });
    const print=btn('Печать',()=>{document.body.append(paper);window.print()});
    const scroll=document.createElement('div');scroll.tabIndex=0;scroll.append(paper.cloneNode(true));
    scroll.setAttribute('role','region');
    scroll.setAttribute('aria-label','Просмотр графика перед печатью');
    const hint=document.createElement('p');
    hint.className='schedule-paper-hint';
    hint.textContent='Прокрутите таблицу вправо, чтобы увидеть все столбцы.';
    view.append(close,print,hint,scroll);dialog.append(view);close.focus();
  });
  open.className = 'button-secondary schedule-print-trigger';
  open.setAttribute('aria-label', 'Версия для печати');
  open.title = 'Версия для печати';
  open.innerHTML = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V3h12v6M6 17H4V9h16v8h-2M7 14h10v7H7zM17 11h.01"/></svg><span>Печать</span>';
  row.append(open);
}
document.querySelectorAll('.lc81-schedule').forEach(setupPrintableSchedule81);
document.addEventListener('click', event => {
  const action = event.target.closest('[data-schedule]');
  const calculator = action?.closest('.embedded-calc');
  if (calculator) calculator.querySelectorAll('.lc81-schedule').forEach(setupPrintableSchedule81);
}, true);

// Reserve the actual bar height when enlarged text wraps within a destination.
const destinationBar81 = document.querySelector('.v81-mobile-destinations');
if (destinationBar81 && 'ResizeObserver' in window) {
  new ResizeObserver(() => {
    const root = document.documentElement.style;
    if (destinationBar81.offsetHeight) root.setProperty('--v81-bottom-nav-space', destinationBar81.offsetHeight + 'px');
    else root.removeProperty('--v81-bottom-nav-space');
  }).observe(destinationBar81);
}
