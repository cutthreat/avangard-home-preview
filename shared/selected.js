(() => {
  const navigation = document.querySelector('.site-nav');
  const openSection = () => navigation.querySelector('.site-disclosure[open]');

  function dismiss(section, returnFocus = false) {
    if (!section) return;
    section.open = false;
    if (returnFocus) section.querySelector('summary').focus();
  }

  for (const section of navigation.querySelectorAll('.site-disclosure')) {
    const close = section.querySelector('.menu-close');
    close.hidden = false;
    close.addEventListener('click', () => dismiss(section, true));
    section.addEventListener('focusout', (event) => {
      if (event.relatedTarget && !section.contains(event.relatedTarget)) dismiss(section);
    });
  }

  document.addEventListener('keydown', (event) => {
    const section = openSection();
    if (event.key === 'Escape' && section) {
      event.preventDefault();
      dismiss(section, true);
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!navigation.contains(event.target)) dismiss(openSection());
  });
  navigation.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    dismiss(openSection());
    const href = link.getAttribute('href');
    if (href.startsWith('#')) {
      const destination = document.getElementById(href.slice(1));
      if (destination) {
        destination.tabIndex = -1;
        destination.focus({preventScroll: true});
      }
    }
  });
  window.addEventListener('pagehide', () => dismiss(openSection()));

  const offers = document.querySelector('.offer-switch');
  if (offers) {
    const panels = document.querySelectorAll('.offer-view');
    function selectOffer() {
      const target = offers.querySelector('input:checked').getAttribute('aria-controls');
      for (const panel of panels) panel.hidden = panel.id !== target;
    }
    offers.hidden = false;
    offers.addEventListener('change', selectOffer);
    window.addEventListener('pageshow', selectOffer);
    selectOffer();
  }
})();
