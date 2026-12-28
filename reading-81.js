(() => {
  const page = document.querySelector('.py81');
  const copyIcon = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 5V4a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h1"/></svg>';
  let activeCopy;
  function clearCopy() {
    if (!activeCopy) return;
    clearTimeout(activeCopy.timer);
    activeCopy.status.textContent = '';
    activeCopy = undefined;
  }
  function enableCopy(value, label, target, caption='') {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'rd81-copy';
    button.innerHTML = copyIcon;
    button.append(caption);
    button.title = 'Скопировать ' + label;
    button.setAttribute('aria-label',button.title);
    const status = document.createElement('span');
    status.setAttribute('role','status');
    status.className = 'rd81-notice';
    target.append(button, status);
    button.addEventListener('click', async () => {
      clearCopy();
      const attempt = {status};
      activeCopy = attempt;
      let message;
      try {
        await navigator.clipboard.writeText(value());
        message = 'Скопировано';
      } catch {
        message = 'Выделите и скопируйте вручную';
      }
      if (activeCopy !== attempt) return;
      status.textContent = message;
      attempt.timer = setTimeout(clearCopy, 3500);
    });
  }
  document.querySelectorAll('.py81-fields dd,.rd81-number').forEach(field=>{
    const text = field.textContent.trim();
    if (/^BY[0-9A-Z]{26}$|^\d{9}$|^[A-Z]{8}$/.test(text)) {
      field.classList.add('rd81-key');
      const value = document.createElement('span');
      if (text.length === 28) {
        value.className = 'rd81-iban';
        for (const part of text.match(/.{4}/g)) {
          const block = document.createElement('span');
          block.textContent = part;
          value.append(block);
        }
      } else value.textContent = text;
      field.replaceChildren(value);
      enableCopy(()=>text, text, field);
    }
  });
  if (page) {
    const picker = page.querySelector('.py81-picker');
    const links = Array.from(picker.querySelectorAll('li a'));
    const group = picker.querySelector('ul');
    group.setAttribute('role','radiogroup');
    const go = picker.querySelector('.py81-go');
    const action = document.createElement('a');
    action.className = 'button-primary';
    action.textContent = 'Перейти в ЕРИП';
    go.append(action);
    const help = document.createElement('p');
    help.className = 'erip-destination';
    help.textContent = 'Откроется сервис ЕРИП. Перед оплатой сверьте услугу и сумму.';
    go.after(help);
    const radios = links.map((link,index)=>{
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'erip-service';
      input.value = link.querySelector('strong').textContent;
      input.defaultChecked = index === 0;
      label.append(input,...link.childNodes);
      link.parentElement.setAttribute('role','presentation');
      link.replaceWith(label);
      return input;
    });
    function sync() {
      const i = Math.max(0,radios.findIndex(el=>el.checked));
      action.href = links[i].href;
      action.setAttribute('aria-label','Перейти в ЕРИП · '+radios[i].nextElementSibling.textContent);
      clearCopy();
    }
    enableCopy(()=>group.querySelector(':checked').value,'код услуги ЕРИП',go,'Копировать код');
    group.addEventListener('change',sync);
    window.addEventListener('pageshow',sync);
    sync();
  }
  function openSection() {
    const section = document.getElementById(location.hash.slice(1));
    if (!section?.matches('details[id^="pay-"],details.rd81-detail')) return;
    section.open = true;
    section.scrollIntoView({block:'start'});
  }
  window.addEventListener('hashchange',openSection);
  openSection();
})();

// A reader can open a term, an answer or the catalogue and resume at the same link.
(() => {
  const article = document.querySelector('main article.enc81, main article.v81-article, main .lp81-type, main .lp81-index, main .py81:has(.py81-business-payment)');
  if (!article || (!article.matches('.py81') && !document.querySelector('main [data-section="leasing"]'))) return;
  // Only the glossary entry paired with the comparison in this resource list.
  const term = article.querySelector('#lease-faq .lp81-resources a[href*="/aboutleasing/terminology/"]');
  if (term && !term.querySelector('img,svg') && !term.hasAttribute('data-signal')) {
    const book = new URL('assets/al81/web/109.svg', document.currentScript.src);
    term.style.setProperty('--mark', 'url("' + book.href + '")');
    term.dataset.signal = 'definition';
  }
  const links = () => Array.from(article.querySelectorAll('a[href]'));
  const key = 'avReadingReturn';
  function remember(hint) {
    try {
      const state = {...history.state};
      if (hint) state[key] = hint;
      else delete state[key];
      history.replaceState(state, '');
    } catch { /* Normal link navigation remains available. */ }
  }
  window.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.shiftKey || event.ctrlKey ||
        event.altKey || event.metaKey) return;
    const link = event.target.closest('a[href]');
    if (!link || !article.contains(link) || link.origin !== location.origin ||
        link.pathname === location.pathname || link.search || link.target && link.target !== '_self' ||
        link.matches('[download],[data-calculator-open],[data-ask-topic],[aria-haspopup]')) return;
    remember({path:location.pathname, hash:location.hash, index:links().indexOf(link),
      to:link.pathname + link.hash, y:link.getBoundingClientRect().top});
  });
  window.addEventListener('pageshow', event => {
    const hint = history.state?.[key];
    if (!hint) return;
    remember(null);
    if ((!event.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') ||
        hint.path !== location.pathname || hint.hash !== location.hash || !Number.isFinite(hint.y) ||
        !Number.isInteger(hint.index) || document.querySelector('dialog[open]')) return;
    const link = links()[hint.index];
    if (!link || link.pathname + link.hash !== hint.to ||
        (document.activeElement !== document.body && document.activeElement !== link)) return;
    const group = link.closest('details');
    if (group) group.open = true;
    if (!link.getClientRects().length) return;
    link.focus({preventScroll:true});
    const guard = new AbortController();
    const cancel = () => guard.abort();
    for (const type of ['pagehide','wheel','touchstart','keydown','pointerdown']) {
      window.addEventListener(type, cancel, {passive:true, capture:true, signal:guard.signal});
    }
    (document.fonts?.ready || Promise.resolve()).then(() => requestAnimationFrame(() => {
      const stopped = guard.signal.aborted;
      cancel();
      if (stopped || document.activeElement !== link || document.querySelector('dialog[open]') ||
          location.hash !== hint.hash) return;
      const rect = link.getBoundingClientRect();
      const top = Math.min(118, innerHeight / 4);
      const bottom = Math.max(top, innerHeight - rect.height - 104);
      if (rect.top >= top && rect.top <= bottom) return;
      window.scrollBy({top:rect.top - Math.max(top,Math.min(hint.y,bottom)),behavior:'instant'});
    }));
  });
})();
