(() => {
  const trigger = document.querySelector('[data-general-application-open]');
  const drawer = document.getElementById('general-application-drawer');
  if (!trigger || !drawer) return;

  if (typeof drawer.showModal !== 'function') {
    trigger.addEventListener('click', () => { location.href = '/home/company/contacts/'; });
    return;
  }

  const body = drawer.querySelector('.lp81-offer-body');
  const close = drawer.querySelector('[data-general-application-close]');
  let openedFromHash = false;

  function open(fromTrigger = false) {
    if (drawer.open) return;
    if (fromTrigger && location.hash !== '#contact') {
      try {
        const state = history.state && typeof history.state === 'object' ? history.state : {};
        history.pushState({...state, v81GeneralApplication: true}, '', '#contact');
      } catch { /* Keep the form available in file previews. */ }
    }
    openedFromHash = location.hash === '#contact';
    drawer.showModal();
    body.scrollTop = 0;
  }

  trigger.addEventListener('click', () => open(true));
  close.addEventListener('click', () => drawer.close());

  // Only close when both pointer events started and ended outside the panel.
  const outside = event => {
    const rect = drawer.getBoundingClientRect();
    return event.target === drawer && (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom);
  };
  let onBackdrop = false;
  drawer.addEventListener('pointerdown', event => { onBackdrop = outside(event); });
  drawer.addEventListener('click', event => {
    if (onBackdrop && outside(event)) drawer.close();
    onBackdrop = false;
  });
  drawer.addEventListener('close', () => {
    if (drawer.open) return;
    if (openedFromHash && location.hash === '#contact') {
      try {
        if (history.state?.v81GeneralApplication) history.back();
        else history.replaceState(history.state, '', location.pathname + location.search);
      } catch { /* File preview. */ }
    }
    openedFromHash = false;
    trigger.focus({preventScroll: true});
  });

  // Preserve direct links to the previously inline #contact form.
  function restoreFragment() {
    if (location.hash === '#contact') open();
    else if (drawer.open && openedFromHash) drawer.close();
  }
  window.addEventListener('popstate', restoreFragment);
  window.addEventListener('hashchange', restoreFragment);
  restoreFragment();
})();
