(() => {
  const compactNavigation = matchMedia('(max-width: 840px)');
  const mobile = matchMedia('(max-width: 760px)');
  const header = document.querySelector('.v81-header');
  const navigation = header.querySelector('.v81-mobile-nav');
  const trigger = header.querySelector('.v81-mobile-menu-trigger');
  const menu = document.getElementById('mobile-menu-81');
  const calculator = document.getElementById('leasing-calculator-panel');

  const shortcuts = document.querySelector('.v81-mobile-destinations');
  if (shortcuts) {
    // A shortcut to a section takes precedence only while its fragment is selected.
    const links = [...shortcuts.querySelectorAll('a')];
    const resting = links.map(link => link.getAttribute('aria-current'));
    function updateShortcut() {
      const anchor = location.hash && links.find(link => link.getAttribute('href') === location.hash);
      links.forEach((link, i) => {
        const current = anchor ? (anchor === link ? 'location' : null) : resting[i];
        if (current) link.setAttribute('aria-current', current);
        else link.removeAttribute('aria-current');
      });
    }
    updateShortcut();
    window.addEventListener('hashchange', updateShortcut);
    window.addEventListener('pageshow', updateShortcut);
  }

  const documentPicker = document.querySelector('.v81-doc-picker');
  if (documentPicker) {
    function markCurrentKit() {
      const chosen = location.hash === '#ip-kit' ? '#ip-kit' : '#company-kit';
      for (const link of documentPicker.querySelectorAll('a')) {
        if (mobile.matches && link.hash === chosen) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }
    }
    markCurrentKit();
    window.addEventListener('hashchange', markCurrentKit);
    mobile.addEventListener('change', markCurrentKit);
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
    placeAfterAt(home.querySelector('.v81-stage-facts'), home.querySelector('#leasing-offers'));
    placeAfterAt(home.querySelector('.v81-media-stage'), home.querySelector('.v81-company-intro'));
    placeAfterAt(home.querySelector('.v81-invest'), home.querySelector('.v81-media-stage'));
  }
  placeAfterAt(document.querySelector('.lp81 > .lp81-facts'), document.querySelector('.lp81-hero-copy'));
  placeAfterAt(document.querySelector('.inv81-glossary-head aside'), document.querySelector('.inv81-glossary .enc81-jump'));
  const fleet = document.querySelector('.lp81--transport.lp81--business');
  if (fleet) placeAfterAt(fleet.querySelector('.lp81-jump'), fleet.querySelector('.lp81-hero'),
                          matchMedia('(min-width: 761px)'));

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
        const action = visible ? 'Сравнение' : 'Сравнить';
        if (compareLabel.textContent !== action) compareLabel.textContent = action;
        const toggle = compareLabel.closest('button');
        toggle.setAttribute('aria-label', visible ? 'Сравнение платежей, свернуть' : 'Сравнить расчёты');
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
      details.hidden = false;
      file.disabled = false;
      function updateFile() {
        const attachment = file.files[0];
        const tooLarge = attachment && attachment.size > 10 * 1024 * 1024;
        const wrongFormat = attachment && !/\.(pdf|jpe?g|png|webp)$/i.test(attachment.name);
        remove.hidden = !attachment;
        file.setAttribute('aria-invalid', String(Boolean(tooLarge || wrongFormat)));
        file.setCustomValidity(tooLarge ? 'Максимальный размер файла — 10 МБ.' :
          wrongFormat ? 'Выберите PDF, JPG, PNG или WebP.' : '');
      }
      file.addEventListener('change', () => {
        updateFile();
        file.reportValidity();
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
      button.hidden = false;
      button.textContent = navigator.share ? 'Поделиться расчётом' : 'Скопировать сводку';
      dialog.addEventListener('close', () => { status.textContent = ''; status.hidden = true; });
      button.addEventListener('click', async () => {
        const terms = dialog.querySelector('#lc-schedule-summary').textContent.trim();
        const plan = dialog.querySelector('#lc-schedule-mode input:checked')?.parentElement.textContent.trim();
        const amounts = Array.from(dialog.querySelectorAll('.lc81-schedule-metrics > div'))
          .map(row => row.querySelector('dt').textContent + ' — ' + row.querySelector('dd').textContent);
        const text = ['АВАНГАРД ЛИЗИНГ. Предварительный расчёт', [terms, plan].filter(Boolean).join(' · '), ...amounts].join('\n');
        button.disabled = true;
        status.hidden = true;
        try {
          if (navigator.share) await navigator.share({text});
          else {
            await navigator.clipboard.writeText(text);
            if (dialog.open) {
              status.textContent = 'Сводка скопирована.';
              status.hidden = false;
            }
          }
        } catch (error) {
          if (error.name !== 'AbortError' && dialog.open) {
            status.textContent = 'Не удалось поделиться расчётом. Попробуйте ещё раз.';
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
  const drawerContent = calculator.querySelector('.calc-drawer-content');
  new MutationObserver(() => {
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
    const filters = Array.from(menu.querySelectorAll('[data-menu-filter]'));
    const branches = navigation.querySelectorAll('[data-menu-audience]');
    let selectedAudience = 'all';
    try {
      const saved = sessionStorage.getItem('v81-menu-audience');
      if (filters.some(button => button.dataset.menuFilter === saved)) selectedAudience = saved;
    } catch { /* The menu also works when storage is unavailable. */ }

    function filterNavigation(audience) {
      selectedAudience = audience;
      for (const button of filters) {
        button.setAttribute('aria-pressed', String(button.dataset.menuFilter === audience));
      }
      for (const branch of branches) {
        const group = branch.dataset.menuAudience;
        branch.hidden = audience !== 'all' && group !== 'common' && group !== audience;
        const disclosure = branch.querySelector('details[open]');
        if (branch.hidden && disclosure) disclosure.open = false;
      }
    }

    for (const button of filters) {
      button.addEventListener('click', () => {
        filterNavigation(button.dataset.menuFilter);
        try { sessionStorage.setItem('v81-menu-audience', selectedAudience); }
        catch { /* Keep the selection for this page. */ }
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

    trigger.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!compactNavigation.matches || menu.open) return;
      event.preventDefault();
      menu.querySelector('[data-mobile-navigation]').append(navigation);
      filterNavigation(selectedAudience);
      menu.showModal();
      menu.scrollTop = 0;
      trigger.setAttribute('aria-expanded', 'true');
      close.focus({ preventScroll: true });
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
      returnFromCalculator = calculator.open;
      if (!event.defaultPrevented && !link.target && link.hash &&
          link.origin === location.origin && link.pathname === location.pathname && link.search === location.search) {
        fragmentDestination = document.getElementById(link.hash.slice(1));
      }
      menu.close();
    });

    menu.addEventListener('close', () => {
      navigation.querySelectorAll('details[open]').forEach((section) => { section.open = false; });
      for (const branch of branches) branch.hidden = false;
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
    });
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-mobile-calc]');
    if (!link || !mobile.matches) return;
    const block = link.closest('.embedded-calc');
    const heading = block.querySelector('#' + link.dataset.mobileCalc);
    if (!heading) return;
    event.preventDefault();
    block.toggleAttribute('data-mobile-result', heading.id === 'lc-payment-results');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start' });
  });
})();
