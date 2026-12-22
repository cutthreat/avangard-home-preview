(() => {
  const parameters = new URLSearchParams(location.search);
  // Reuse the mounted calculator, including any changes to the user's deal.
  function choosePlan(root, mode) {
    if (!root || !['compare', 'annuity', 'diff'].includes(mode)) return;
    const compare = root.querySelector('[data-compare-toggle]');
    if (!compare) return;
    const expanded = compare.getAttribute('aria-expanded') === 'true';
    if (mode === 'compare') {
      if (!expanded) compare.click();
      return;
    }
    const option = root.querySelector('input[name="result-mode"][value="' + mode + '"]');
    if (option && (expanded || !option.checked)) option.click();
  }
  choosePlan(document.querySelector('main #calculator'), parameters.get('view'));
  const withdrawnReference = parameters.get('preview-withdrawn');
  const relatedApartments = document.querySelector('[data-related-apartments]');
  if (withdrawnReference && relatedApartments) {
    const alternatives = Array.from(relatedApartments.querySelectorAll('[data-apartment-reference]'));
    for (const apartment of alternatives) {
      apartment.hidden = apartment.dataset.apartmentReference === withdrawnReference;
      const link = apartment.querySelector('a[href]');
      if (link && !apartment.hidden) {
        const url = new URL(link.href);
        if (url.origin === location.origin) {
          url.searchParams.set('preview-withdrawn', withdrawnReference);
          link.href = url.pathname + url.search + url.hash;
        }
      }
    }
    relatedApartments.hidden = alternatives.every(apartment => apartment.hidden);
  }
  const programGroups = document.querySelectorAll('.v81-program-group');
  if (programGroups.length) {
    const phoneLayout = matchMedia('(max-width: 600px)');
    const fitProgramGroups = () => {
      for (const group of programGroups) group.open = !phoneLayout.matches;
    };
    fitProgramGroups();
    phoneLayout.addEventListener('change', fitProgramGroups);
  }

  const calculatorDrawer = document.getElementById('leasing-calculator-panel');
  if (calculatorDrawer) {
    // The calculator binds its opening handler before this module.
    document.querySelectorAll('[data-start-plan]').forEach(link => {
      link.addEventListener('click', event => {
        if (event.defaultPrevented && calculatorDrawer.open) {
          choosePlan(calculatorDrawer.querySelector('.embedded-calc'), link.dataset.startPlan);
        }
      });
    });
    let pressedBackdrop = false;

    function isCalculatorBackdrop(event) {
      if (event.target !== calculatorDrawer) return false;
      const {left, right, top, bottom} = calculatorDrawer.getBoundingClientRect();
      return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
    }

    calculatorDrawer.addEventListener('pointerdown', event => {
      pressedBackdrop = event.isPrimary && event.button === 0 && isCalculatorBackdrop(event);
    });
    calculatorDrawer.addEventListener('pointercancel', () => { pressedBackdrop = false; });
    calculatorDrawer.addEventListener('click', event => {
      const clickedBackdrop = pressedBackdrop && isCalculatorBackdrop(event);
      pressedBackdrop = false;
      if (clickedBackdrop) calculatorDrawer.close();
    });
  }

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  for (const carousel of document.querySelectorAll('.v81-carousel')) {
    const cards = carousel.querySelector('.v81-carousel-cards');
    const slides = Array.from(cards.children);
    const controls = carousel.querySelector('.v81-carousel-controls');
    const [previous, next] = controls.querySelectorAll('button');
    const status = controls.querySelector('[role="status"]');
    let start = history.state?.leasingCarousels?.[cards.id] ?? 0;
    let columns = 1;

    function render() {
      columns = Number(getComputedStyle(cards).getPropertyValue('--v81-carousel-columns')) || 1;
      start = Math.max(0, Math.min(start, slides.length - columns));
      const end = Math.min(start + columns, slides.length);
      slides.forEach((slide, index) => { slide.hidden = index < start || index >= end; });
      previous.setAttribute('aria-disabled', String(start === 0));
      next.setAttribute('aria-disabled', String(end === slides.length));
      const range = columns === 1 ? `${start + 1}` : `${start + 1}–${end}`;
      const message = `${range} из ${slides.length}`;
      if (status.textContent !== message) status.textContent = message;
    }

    function move(direction) {
      const control = direction < 0 ? previous : next;
      if (control.getAttribute('aria-disabled') === 'true') return;
      start += direction;
      render();
      history.replaceState({ ...history.state,
        leasingCarousels: { ...history.state?.leasingCarousels, [cards.id]: start },
      }, '');
      if (!reducedMotion.matches) cards.animate([{ opacity: .73 }, { opacity: 1 }], 170);
    }

    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    cards.addEventListener('keydown', (event) => {
      if (event.target !== cards || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    });

    let touch = null;
    let suppressClick = false;
    cards.addEventListener('pointerdown', (event) => {
      suppressClick = false;
      if (event.pointerType === 'touch' && event.isPrimary) {
        touch = { x: event.clientX, y: event.clientY, id: event.pointerId };
      }
    });
    cards.addEventListener('pointercancel', () => { touch = null; });
    cards.addEventListener('pointerup', (event) => {
      if (touch?.id !== event.pointerId) return;
      const horizontal = event.clientX - touch.x;
      const vertical = event.clientY - touch.y;
      touch = null;
      if (Math.abs(horizontal) < 48 || Math.abs(horizontal) < 1.5 * Math.abs(vertical)) return;
      suppressClick = true;
      move(horizontal < 0 ? 1 : -1);
    });
    cards.addEventListener('click', (event) => {
      if (suppressClick && event.detail) event.preventDefault();
      suppressClick = false;
    });

    controls.hidden = false;
    new ResizeObserver(render).observe(cards);
    render();
  }
})();
