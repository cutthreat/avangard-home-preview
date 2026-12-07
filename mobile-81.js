(() => {
  const compactNavigation = matchMedia('(max-width: 840px)');
  const mobile = matchMedia('(max-width: 760px)');
  const header = document.querySelector('.v81-header');
  const navigation = header.querySelector('.v81-mobile-nav');
  const trigger = header.querySelector('.v81-mobile-menu-trigger');
  const menu = document.getElementById('mobile-menu-81');
  const calculator = document.getElementById('leasing-calculator-panel');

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

  placeAfterAt(document.querySelector('.v81-stage-facts'), document.querySelector('.v81-home #leasing-offers'),
               matchMedia('(width < 600px)'));
  placeAfterAt(document.querySelector('.lp81 > .lp81-facts'), document.querySelector('.lp81-hero-copy'));
  placeAfterAt(document.querySelector('.inv81-glossary-head aside'), document.querySelector('.inv81-glossary .enc81-jump'));
  const fleet = document.querySelector('.lp81--transport.lp81--business');
  if (fleet) placeAfterAt(fleet.querySelector('.lp81-jump'), fleet.querySelector('.lp81-hero'),
                          matchMedia('(min-width: 761px)'));

  const choices = document.querySelector('.mc-choice-index, .lp81-options, .sd81-dealers, .v81-guide-choices');
  if (choices) {
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
      if (link.protocol !== 'http:' && link.protocol !== 'https:' && link.protocol !== 'file:') return;
      if (link.pathname === location.pathname && link.origin === location.origin && link.search === location.search) return;
      const selection = choices.contains(link) ? link.getAttribute('href') : null;
      if (selection || history.state?.catalogueSelection) {
        try { history.replaceState({...history.state, catalogueSelection: selection}, ''); }
        catch { /* The native link also works in read-only offline previews. */ }
      }
    });
    window.addEventListener('pageshow', event => {
      if (!event.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
      const selected = Array.from(choices.querySelectorAll('a[href]')).find(link =>
        link.getAttribute('href') === history.state?.catalogueSelection);
      if (selected) requestAnimationFrame(() => selected.focus({preventScroll: true}));
    });
  }

  const lastLayout = new WeakMap();
  function updateDisclosures(root) {
    root.querySelectorAll('[data-phone-disclosure]').forEach(details => {
      if (lastLayout.get(details) === mobile.matches) return;
      details.open = !mobile.matches;
      lastLayout.set(details, mobile.matches);
    });
  }
  updateDisclosures(document);
  mobile.addEventListener('change', () => updateDisclosures(document));
  // The drawer mounts a calculator on demand and can reuse it on the next visit.
  const drawerContent = calculator.querySelector('.calc-drawer-content');
  new MutationObserver(() => updateDisclosures(drawerContent)).observe(drawerContent, { childList: true });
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
    let returnFromCalculator = false;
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
      if (!event.target.closest('a[href]') || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      returnFromCalculator = calculator.open;
      menu.close();
    });

    menu.addEventListener('close', () => {
      navigation.querySelectorAll('details[open]').forEach((section) => { section.open = false; });
      header.append(navigation);
      trigger.setAttribute('aria-expanded', 'false');
      if (compactNavigation.matches && !calculator.open) trigger.focus({ preventScroll: true });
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
