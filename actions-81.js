(() => {
  'use strict';
  const assets = new URL('assets/al81/web/',document.currentScript.src);
  const labels = {
    auto: ['201','Легковое авто'], transport: ['607','Транспорт и спецтехника'],
    housing: ['home','Жильё'], realty: ['402','Коммерческая недвижимость'],
    equipment: ['503','Оборудование'], tires: ['wheel','Шины и диски'], other:['catalog','Другое']
  };
  let group = 0;
  // Keep the select as the common source for deep links, restoration, examples and validation.
  window.av81AssetChoices = select => {
    if (!select?.options?.length) return;
    const source = select.closest('label') || select;
    const set = document.createElement('fieldset');
    set.className = 'asset-choices';
    const legend = document.createElement('legend');
    legend.textContent = 'Тип имущества';
    const caption = document.createElement('span');
    caption.className = 'asset-caption';
    caption.setAttribute('aria-live','polite');
    const rail = document.createElement('div');
    rail.className = 'asset-rail';
    set.append(legend,rail,caption);
    const name = 'asset-choice-' + (++group);
    const items = Array.from(select.options, option => {
      const [icon] = labels[option.value] || ['catalog',option.text];
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = name;
      input.value = option.value;
      input.setAttribute('aria-label',option.text);
      label.title = option.text;
      const image = new Image(22,22);
      image.src = new URL(icon+'.svg',assets);
      image.alt = '';
      label.append(input,image);
      rail.append(label);
      input.addEventListener('change', () => {
        if (input.checked && !select.disabled && !option.disabled) {
          select.value = option.value;
          select.dispatchEvent(new Event('change',{bubbles:true}));
        }
      });
      return {input,option,label};
    });
    const order=['housing','realty','equipment','auto','transport','tires','other'];
    for (const entry of items.sort((a,b)=>order.indexOf(a.input.value)-order.indexOf(b.input.value)))
      rail.append(entry.label);
    function sync() {
      caption.textContent = select.selectedOptions[0]?.text || '';
      set.disabled = select.disabled;
      for (const {input,option,label} of items) {
        input.checked = option.selected;
        input.disabled = option.disabled;
        label.hidden = option.hidden || option.disabled;
      }
    }
    source.after(set);
    source.hidden = true;
    sync();
    return sync;
  };

  // Load the real line only after an explicit click. Local tests can opt into
  // the isolated preview without creating conversations with operators.
  const localHost = ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const localStub = localHost && new URLSearchParams(location.search).get('chat') === 'preview';
  const live = (localHost && !localStub && ['http:','https:'].includes(location.protocol)) ||
    (location.protocol === 'https:' && (
      ['avangard.by','www.avangard.by'].includes(location.hostname) ||
      (location.hostname === 'cutthreat.github.io' && location.pathname.startsWith('/avangard-home-preview/'))
    ));
  window.av81LiveLine = live;
  const english = document.documentElement.lang === 'en';
  const opening = english ? 'Opening chat…' : 'Открываем чат…';
  let line, loading, pending;
  function ready(widget) {
    if (live && typeof widget?.open === 'function') line = widget;
  }
  window.addEventListener('onBitrixLiveChat', event => ready(event.detail?.widget || window.BXLiveChat));
  function ensureWidget() {
    ready(window.BXLiveChat);
    if (line) return Promise.resolve();
    if (!live) return Promise.reject();
    if (!loading) loading = new Promise((resolve,reject) => {
      const script = document.querySelector('script[src*="/crm/site_button/"]');
      const timer = setInterval(() => {
        ready(window.BXLiveChat);
        if (line) return finish(true);
        const channel = window.BX?.SiteButton?.config?.widgets?.find(w=>w.id==='openline_livechat');
        if (channel?.isWorkTimeChecked && channel.isWorkTimeNow === false) finish(false);
      },100);
      const timeout = setTimeout(() => finish(false),15000);
      function finish(ok) {
        clearTimeout(timeout);
        clearInterval(timer);
        if (ok) resolve(); else reject();
      }
      if (script) return;
      const s = document.createElement('script');
      s.src = 'https://cdn-ru.bitrix24.ru/b16464310/crm/site_button/loader_2_rmwa2c.js';
      s.onerror = () => { s.remove(); finish(false); };
      document.head.append(s);
    }).finally(() => { loading = null; });
    return loading;
  }
  function status(trigger, text) {
    const host = trigger.closest('dialog[open]') || document.body;
    let note = host.querySelector('.av-line-status');
    if (!note) {
      note = document.createElement('div');
      note.className = 'av-line-status';
      note.setAttribute('role','status');
      host.append(note);
    }
    note.textContent = text;
    return note;
  }
  document.addEventListener('click',async e => {
    const trigger = e.target.closest('[data-deal-chat],[data-open-line],[data-line-launch]');
    if (!trigger || e.defaultPrevented || e.button || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
    const electronics = trigger.closest('[data-electronics-request]');
    const request = electronics && (trigger.matches('[data-electronics-chat]') || trigger.closest('#contact'))
      ? electronics.querySelector('#contact form') : null;
    const offer = request?.elements.offer;
    const url = offer && !offer.disabled ? offer.value.trim() : '';
    if (url && (!offer.reportValidity() || !/^https?:\/\//i.test(url))) {
      e.preventDefault();
      if (offer.validity.valid) {
        offer.setCustomValidity('Добавьте ссылку магазина, начинающуюся с https:// или http://.');
        offer.reportValidity();
        offer.setCustomValidity('');
      }
      return;
    }
    // A contact panel can place its chat action in the intro, beside its form.
    // Limit the lookup to that panel so another form's draft is never reused.
    const enclosingForm = trigger.closest('form');
    const panelForm = !request && !enclosingForm
      ? trigger.closest('.lp81-inquiry')?.querySelector('form.av-request') : null;
    const form = request || enclosingForm || panelForm;
    const structured = form?.avChatDraft;
    const entered = structured ? structured() : form?.avRequestText?.() || form?.avOfferText?.() || request?.avOfferText?.() || '';
    if (structured && !entered) {
      e.preventDefault();
      return;
    }
    const subject = form?.avChatSubject?.();
    const subjectLine = subject?.title ? 'Имущество: ' + subject.title : '';
    const proposal = subjectLine && !entered.split('\n').includes(subjectLine)
      ? [subjectLine, entered].filter(Boolean).join('\n') : entered;
    if (!live && !line && window.av81PreviewChat) {
      e.preventDefault();
      const field = form?.elements.comment || form?.elements.message || form?.querySelector('textarea');
      const topic = form?.dataset.chatTopic || form?.elements.topic?.value || form?.elements.application_context?.value;
      const baseTopic = structured ? topic : request ? 'electronics' : topic;
      const stableTopic = form?.dataset.chatTopic || form?.elements.topic?.value || '';
      const chatTopic = subject?.key ? JSON.stringify([stableTopic, subject.key]) : baseTopic;
      // A simple comment can be edited in either place. A composed request
      // must not be written back into the comment field as a whole.
      const source = !subject && field && proposal === field.value ? field : undefined;
      if (proposal) window.av81PreviewChat.open(proposal, trigger, chatTopic, source);
      else window.av81PreviewChat.open(field?.value || '', trigger, topic, field);
      return;
    }
    if (!line && !live && trigger.matches('a')) return;
    e.preventDefault();
    if (pending || document.querySelector('.av-line-alternative[open]')) return;
    pending = true;
    const popup = trigger.closest('dialog[open]');
    let changed = false;
    const invalidate = () => { changed = true; };
    const watchedForms = [...new Set([form, form?.avContextForm].filter(Boolean))];
    for (const watched of watchedForms)
      for (const type of ['input','change','reset','submit']) watched.addEventListener(type, invalidate);
    const stale = () => changed || (popup && !popup.open) || !trigger.isConnected ||
      (structured && structured !== form.avChatDraft);
    trigger.setAttribute('aria-busy','true');
    const note = status(trigger,opening);
    const draft = form?.elements.comment || form?.elements.message || form?.querySelector('textarea');
    try {
      const toCopy = proposal || draft?.value.trim();
      const copy = toCopy && navigator.clipboard
        ? navigator.clipboard.writeText(toCopy).then(()=>true,()=>false) : false;
      await ensureWidget();
      const copied = await copy;
      if (stale()) {
        if (changed && (!popup || popup.open)) {
          note.textContent = 'Данные изменились. Откройте чат ещё раз.';
          setTimeout(()=>note.remove(),6000);
        }
        return;
      }
      if (proposal && !copied && !trigger.hasAttribute('data-manual-copy')) {
        const manual = document.createElement('textarea');
        manual.readOnly = true;
        manual.value = proposal;
        manual.setAttribute('aria-label','Скопируйте текст для чата');
        note.textContent = 'Скопируйте текст, снова откройте чат и вставьте его в сообщение.';
        note.append(manual);
        trigger.dataset.manualCopy = '';
        const clearManual = () => {
          if (note.contains(manual)) note.remove();
          trigger.removeAttribute('data-manual-copy');
          for (const watched of watchedForms)
            for (const type of ['input','change','reset','submit']) watched.removeEventListener(type,clearManual);
          popup?.removeEventListener('close',clearManual);
        };
        for (const watched of watchedForms)
          for (const type of ['input','change','reset','submit']) watched.addEventListener(type,clearManual);
        popup?.addEventListener('close',clearManual);
        manual.focus(); manual.select();
        return;
      }
      if (!proposal && draft?.value.trim() && !copied && !trigger.hasAttribute('data-manual-copy')) {
        trigger.dataset.manualCopy = '';
        draft.addEventListener('input',()=>trigger.removeAttribute('data-manual-copy'),{once:true});
        draft.focus(); draft.select();
        note.textContent = 'Скопируйте выделенный текст и снова откройте чат.';
        setTimeout(()=>note.remove(),6000);
        return;
      }
      if (proposal) trigger.removeAttribute('data-manual-copy');
      if (await line.open() === false) throw new Error('Chat unavailable');
      if (stale()) {
        if (changed && (!popup || popup.open)) {
          note.textContent = 'Данные изменились. Обновите текст перед отправкой.';
          setTimeout(()=>note.remove(),6000);
        }
        return;
      }
      popup?.close();
      if (toCopy && copied) {
        const handoff = document.createElement('div');
        handoff.className = 'av-line-status av-line-paste';
        handoff.setAttribute('role','status');
        handoff.setAttribute('aria-atomic','true');
        handoff.textContent = 'Текст обращения скопирован. Вставьте его в чат.';
        document.body.append(handoff);
        setTimeout(()=>handoff.remove(),10000);
      }
    } catch {
      note.remove();
      if (stale()) return;
      const channel = window.BX?.SiteButton?.config?.widgets?.find(w=>w.id==='openline_livechat');
      const closed = channel?.isWorkTimeChecked && channel.isWorkTimeNow === false;
      const fallback = document.createElement('dialog');
      fallback.className = 'av-line-alternative';
      fallback.setAttribute('aria-labelledby','line-alternative-title');
      fallback.innerHTML = '<form method="dialog"><button type="submit" aria-label="Закрыть">×</button></form>' +
        '<h2 id="line-alternative-title"></h2><p></p>' +
        '<a class="button-primary" href="mailto:info@avangard.by">Написать на почту</a>' +
        '<a href="tel:+375173710000">+375 17 371-00-00</a>';
      fallback.querySelector('h2').textContent = closed ? 'Сейчас чат закрыт' : 'Не удалось открыть чат';
      fallback.querySelector('p').textContent = (closed ? 'Сейчас у операторов нерабочее время.' : 'Попробуйте позже или выберите другой способ связи.') +
        (proposal || draft?.value.trim() ? ' Данные сохранены в форме. Сообщение не отправлено.' : '');
      if (english) {
        fallback.querySelector('button').setAttribute('aria-label','Close');
        fallback.querySelector('h2').textContent = closed ? 'Chat is closed' : 'Chat unavailable';
        fallback.querySelector('p').textContent = 'Please email us or call during business hours.';
        fallback.querySelector('a').textContent = 'Email us';
      }
      const email = fallback.querySelector('a');
      const recipient = popup?.querySelector('[data-ask-mail]')?.href;
      if (recipient?.startsWith('mailto:')) email.href = recipient;
      const body = proposal || draft?.value.trim();
      if (body) email.href += (email.href.includes('?') ? '&' : '?') + 'body=' + encodeURIComponent(body);
      fallback.addEventListener('close',()=>{fallback.remove(); trigger.focus({preventScroll:true});},{once:true});
      document.body.append(fallback);
      fallback.showModal();
      return;
    } finally {
      for (const watched of watchedForms)
        for (const type of ['input','change','reset','submit']) watched.removeEventListener(type, invalidate);
      if (note.textContent === opening) note.remove();
      pending = false;
      trigger.removeAttribute('aria-busy');
    }
  });
  const graphics = 'img,svg,picture,canvas,.av-icon,.money81,.av-pictogram,.av-link-arrow,.route-icon,.v81-bars,[data-visual],[role="img"]';
  function hasOwnVisual(control) {
    if (control.querySelector(graphics)) return true;
    const row = control.closest('li,dt,.v81-investor-routes > div,[data-visual],.v81-asset-link');
    return !!row?.querySelector(':scope > :is(' + graphics + ')') &&
      row.querySelectorAll('a[href],button,summary').length === 1;
  }
  function enhance() {
    if (live && !document.querySelector('[data-line-launch]')) {
      const launch = document.createElement('button');
      launch.type = 'button';
      launch.dataset.lineLaunch = '';
      launch.className = 'av-native-launch';
      launch.setAttribute('aria-label',english ? 'Open chat (in Russian)' : 'Открыть чат');
      launch.setAttribute('aria-haspopup','dialog');
      document.body.append(launch);
    }
    if (line || live) document.querySelectorAll('[data-open-line]').forEach(el => el.hidden = false);
  }
  function groupedResource(link, href) {
    if (link.matches('.lp81-step-link')) {
      if (link.hash === '#lease-options' || link.hash === '#leasing-offers') return 'catalog';
      if (link.matches('[href*="/partners_dealers/219/"]')) return 'supplier';
      if (link.matches('[href$="/payment_options/"]')) return 'payment';
    }
    if (link.closest('.rd81-invest')) {
      if (link.matches('[href$="/leasing_objects/"]')) return 'catalog';
      if (link.matches('[href$="/company/clients/"]')) return 'clients';
      if (link.matches('[href$="/company/contacts/"]')) return 'contacts';
      if (href.startsWith('https://') && link.origin !== location.origin) return 'external';
    }
    if (!link.closest('.lp81-resources')) return;
    if (link.matches('[href*="/leasing_products/leaseback/"],[href$="/lessees/leaseback/"]')) return 'asset-return';
    if (link.matches('[href*="/usloviya-sdelki/"],[href*="/leasing_tires_conditions/"],[href*="/zhilaya-nedvizhimost/#conditions-section"]')) return 'document';
    if (link.matches('[href$="/leasing_objects/"],[href$="/oborudovanie-v-lizing/"]')) return 'catalog';
    if (link.matches('[href*="/239/#"],[href$="/leasing_products/"]')) return 'comparison';
    if (link.matches('[href$="/first_deal/"]')) return 'application';
    if (href.startsWith('https://') && link.origin !== location.origin) return 'external';
  }
  // Semantic destinations for independent controls. Keep inline links, menus
  // and cards with their own illustrations outside the action pictogram set.
  function actionDestination(link) {
    if (link.matches('[data-ask-topic],[data-invest-ask],[data-deal-chat],[data-calculator-open],[data-corporate-link]')) return;
    const localAnchor = link.getAttribute('href')?.startsWith('#');
    const path = localAnchor ? '' : link.pathname;
    const anchor = link.hash;
    if (link.matches('.button-primary,.button-secondary')) {
      if (link.matches('[href$="/lease_tires/tires-calc/"]') || anchor === '#calculator-section') return 'calculate';
      if (link.hasAttribute('data-tires-apply')) return 'application';
      if (['#programme-options','#horeca-equipment','#lease-options','#models'].includes(anchor)) return 'catalog';
    }
    if (!link.closest('.lp81-resources,.v81-actions,.lp81-calculate-actions,.iv-actions,.iv-resources,.fr81-help,.v81-first-step-actions,.news-actions') &&
        !link.matches('.lp81-step-link')) return;
    if (link.origin !== location.origin) {
      if (['sinergia.by','finstore.by','app.finstore.by','belarusbank.by','aigenis.by'].includes(link.hostname)) return 'external';
      if (!['www.avangard.by','avangard.by'].includes(link.hostname)) return;
    }
    if (path.endsWith('/company/partners_dealers/221/')) return 'handshake';
    if (path.endsWith('/company/partners_dealers/219/')) return 'supplier';
    if (path.includes('/aboutleasing/terminology/') || path.includes('/investors/investordictionary/')) return 'glossary';
    if (link.closest('.lp81-resources') || link.matches('.lp81-step-link')) return;
    if (anchor === '#contact') return 'application';
    if (anchor === '#business-payment') return 'payment';
    if (anchor === '#lp81-offer-url') return 'attach';
    if (anchor === '#lease-compare') return 'comparison';
    if (anchor === '#income-calculator' || anchor === '#examples-section') return 'calculate';
    if (anchor === '#horeca-equipment') return 'catalog';
    if (['#conditions-section','#lease-conditions','#issue-security','#offer-terms','#credit-consent'].includes(anchor)) return 'document';
    if (['#regional-process','#mechanism-section','#scheme-section','#package'].includes(anchor)) return 'checklist';
    if (anchor === '#reception-schedule' || path.endsWith('/company/personal_questions_schedule/')) return 'calendar';
    if (path.endsWith('/lessees/leasing_objects/commercial_car/')) return 'commercial-vehicle';
    if (path.endsWith('/lessees/leasing_objects/car/')) return 'automobile';
    if (path.endsWith('/buysellinstructions/kupit_obligatsii_cherez_mobilnoye_prilozheniye/')) return 'checklist';
    if (path.endsWith('/company/clients/')) return 'clients';
    if (path.endsWith('/lessees/leasing_objects/')) return 'catalog';
    if (path.endsWith('/important_info/presentaciia_kompanii_avangard_leasing/')) return 'document';
    if (path.endsWith('/investors/albondsquotes/')) return 'bond';
    if (path.endsWith('/investors/avangard_financials/')) return 'report';
    if (path.endsWith('/investfaq/depository_account/')) return 'checklist';
    if (/\/company\/contacts\/(?:kak_dobratsya\/)?$/.test(path)) return 'contacts';
    if (path.endsWith('/company/requisits/') || path.endsWith('/payment_options/')) return 'payment';
    if (path.endsWith('/investors/investfaq/') || path.includes('/aboutleasing/faq/')) return 'glossary';
    if (path.endsWith('/investors/bonds/') || path.endsWith('/investors/buysellinstructions/')) return 'bond';
    if (path.endsWith('/investors/buyselltokens/')) return 'token';
    if (path.endsWith('/fizlitsa/usloviya-sdelki/') || path.endsWith('/lessees/leasing_objects/industrial_equipment/')) return 'document';
    if (path.endsWith('/fizlitsa/leasing_objects/')) return 'catalog';
  }
  function resourceFor(link) {
    if (!link.matches('main a,footer a,dialog a') || link.closest('nav,.v81-quick,.v81-social,.v81-footer-socials') ||
        link.querySelector('.av-resource-label') ||
        link.matches('[data-resource],.av-resource,.v81-asset-link,[download]')) return;
    const href = link.getAttribute('href') || '';
    const purpose = actionDestination(link);
    if (purpose) return purpose;
    let kind;
    if (/^https:\/\/(?:nalog\.gov\.by|pravo\.by|etalonline\.by|pravo\.levonevsky\.org)\//.test(href) && !link.closest('li,dd')) kind = 'external';
    else if (link.hasAttribute('data-ask-topic') || link.hasAttribute('data-deal-chat')) kind = 'message';
    else if (/\/(?:docs_for_fiz|docsneeded|required_documents|lease_standards(?:\/tariffs)?)\/?(?:#.*)?$/.test(href)) kind = 'document';
    else if (link.matches('.lease-payment-action')) kind = 'calculate';
    else if (link.matches('.lp81-step-link') || link.closest('.lp81-resources,.rd81-invest')) kind = groupedResource(link, href);
    else if (link.matches('a[href^="https://"][target="_blank"],.v81-article a[href^="https://"],.mc-grid a[href^="https://"]') &&
      !link.matches('[class*="file"],[class*="download"],[class*="social"],[class*="doc"],[class*="external"]') &&
      !/\.(pdf|docx?|xlsx?|png|svg)(\?|$)/i.test(href) && !link.querySelector('span') &&
      !link.closest('p:not(:has(>a:only-child))') && !link.textContent.includes('↗') &&
      !link.matches('[data-action]') && ['','none','normal'].includes(getComputedStyle(link,'::before').content)) kind='external';
    return kind;
  }
  // B62. Graphics belong to components, not to words in the label.
  // These selectors describe behaviour, including controls created after page load.
  const target = 'a[href],button,summary';
  const navigation = 'nav,.menu-grid,.v81-menu-links,.v81-crumbs,.v81-quick,.v81-tree,.v81-footer-links,' +
    '.v81-footer-groups section:not(.v81-footer-contacts),.lp81-jump ul,.mc-jump,.sv81-fee-nav,' +
    '.sv81-consent-nav,.lp81-siblings,.lp81-type-tabs,.fr81-fragments,.land-trail';
  const editorial = '.v81-news,.news-row,.news-pick,.news-video,.news-rail,.news-end,' +
    '.news-toc,.news-filters,.v81-heading,.enc81-links,.iv-name,h1,h2,h3,h4,h5,h6';
  const actions = [
    ['[href^="tel:"]','call'], ['[href^="mailto:"],[data-mail-retry]','mail'],
    ['[download],[data-iv-export]','download'], ['[data-print-document],[data-print]','print'],
    ['[data-ask-topic],[data-invest-ask],[data-deal-chat]','903'],
    ['[data-calculator-open],[data-calc],[data-calc-open],.lease-payment-action','calc'],
    ['[data-compare-toggle],.calc81-compare-button','compare'],
    ['[data-schedule],.income81-breakdown > summary','calendar'],
    ['[data-programme-request],[data-apply],[data-apply-schedule],[data-lp81-inquiry],.lp81-form-actions [type="submit"],.calc81-request-send [type="submit"]','901'],
    ['.iv-form [type="submit"]','call'],
    ['.mc-model-audience a[href="#contact"],.button-primary[href="#contact"],.button-secondary[href="#contact"]','901'],
    ['[href="#lease-offer"],.lp81-offer-launch','attach'],
    ['.button-primary[href$="/home/lizing-dlya-chastnyh-lits-i-biznesa/"],.button-primary[data-choose-model],.button-primary[href="#catalog"],.button-primary[href="#property"],.button-primary[href="#assets"],.button-primary[href="#land-q"]','catalog'],
    ['.iv-resources a[href*="avangard_financials"]','report'],
    ['.iv-resources a[href*="/bonds/"]','bond'],['.iv-resources a[href*="/tokens/"]','token'],
    ['.iv-resources a[href="#income-calculator"]','calc'],
    ['.company-map-actions a,.v81-footer-contacts a[href*="maps"]','location-pin']
  ];
  const explicitAction = actions.map(([selector])=>selector).join(',') +
    ',[data-open-line],[data-resource-link],[data-signal],.av-file-link,.button-primary,.button-secondary';
  function textRole(link) {
    if (!link.matches('a[href]')) return '';
    if (link.matches('.av-consent-link')) return 'inline';
    if (link.closest('.menu-grid,.v81-menu-links') && !link.matches('[href^="tel:"],[href^="mailto:"],[data-open-line],[data-resource-link]')) return 'navigation';
    if (link.matches(explicitAction)) return '';
    if (link.parentElement?.matches('.ct-links') &&
        [...link.parentElement.childNodes].some(n => n.nodeType === 3 && n.textContent.includes('·'))) return 'text';
    if (link.closest(navigation) || link.closest(editorial) || link.hasAttribute('data-corporate-link')) return 'text';
    const parent = link.closest('p,li,td,dd,figcaption,blockquote,label');
    if (!parent || link.closest('.lp81-resources,.v81-actions') || link.querySelector('img,svg,picture')) return '';
    if (parent.querySelector('p,ul,ol,h2,h3,h4,button,details')) return '';
    // Text may be nested in emphasis, strong or a span.
    const prose = [...parent.childNodes].some(n => n !== link && !n.contains(link) &&
      (n.nodeType===3 || (n.nodeType===1 && !n.matches('a,button,[aria-hidden="true"]') && !n.querySelector('a,button'))) &&
      /[a-zа-яё0-9]/i.test(n.textContent));
    return prose ? 'inline' : '';
  }
  function signFor(node) {
    // These mobile disclosures own their plus/minus indicators. Do not infer
    // another mark from browser-specific computed pseudo-element styles.
    if (node.matches('#home-resources .v81-link-fold > summary,.v81-program-group > summary')) return;
    if (node.matches('[data-av-mark],[data-signal],[data-resource-link],[data-open-line],.av-icon-action,.brand,' +
      '.av-file-link,.av-section,.nav-calculator,.button-close,.site-disclosure>summary,.so-programme-title,.calc81-amount-button,' +
      '.news-filters [data-topic],[data-unit-filter],.news-ledger th .ledger-link,.ledger-item > summary') ||
      node.closest('.av-networks,.sv81-deal-feature,.v81-social,.v81-footer-socials,.av-mobile-nav:has(svg)') ||
      hasOwnVisual(node)) return;
    const signal=resourceFor(node);
    if (signal) return {signal};
    const match=actions.find(([selector])=>node.matches(selector));
    if (!match && !node.matches('summary')) return;
    const pseudos = ['::before','::after'].map(p=>getComputedStyle(node,p));
    if (pseudos.some(s=>s.display!=='none' && !['none','normal',''].includes(s.content) &&
        (s.content!=='""' || s.maskImage!=='none' || s.backgroundImage!=='none' ||
        (parseFloat(s.width)>3 && parseFloat(s.width)<=36 && parseFloat(s.height)>3)))) return;
    // Only supply a disclosure indicator when the component has none.
    return {mark:match?.[1] || 'list',display:getComputedStyle(node).display};
  }
  // Keep the icon and a wrapped label centred as one compact group.
  const actionLabels = new Set();
  let actionFitPending = false;
  function fitActionLabel(label) {
    if (!label.isConnected) { actionLabels.delete(label); return; }
    label.style.maxWidth = '';
    if (!label.getClientRects().length) return;
    const range = document.createRange();
    range.selectNodeContents(label);
    const lines = [...range.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0);
    if (lines.length > 1) label.style.maxWidth = (Math.ceil(Math.max(...lines.map(rect => rect.width))) + 2) + 'px';
  }
  function scheduleActionFit() {
    if (actionFitPending) return;
    actionFitPending = true;
    requestAnimationFrame(() => {
      actionFitPending = false;
      actionLabels.forEach(fitActionLabel);
    });
  }
  function wrapActionLabel(node) {
    if (!node.matches(':is(a,button):is(.button-primary,.button-secondary)') ||
        !node.matches('[data-av-mark],[data-signal],[data-open-line]') ||
        !getComputedStyle(node).display.includes('flex') || node.childNodes.length !== 1 ||
        node.firstChild.nodeType !== 3 || !node.textContent.trim()) return;
    const label = document.createElement('span');
    label.className = 'av-action-label';
    label.style.minWidth = '0';
    label.style.textAlign = 'start';
    label.append(node.firstChild);
    node.append(label);
    actionLabels.add(label);
    fitActionLabel(label);
  }
  function decorate(nodes) {
    const batch=[];
    for (const node of nodes) {
      const role=textRole(node);
      if (role) {
        if (role==='inline') node.dataset.avInline='';
        continue;
      }
      const sign=signFor(node);
      if (sign) batch.push([node,sign]);
    }
    for (const [node,{signal,mark,display}] of batch) {
      if (signal) { node.dataset.signal=signal; continue; }
      node.dataset.avMark=mark;
      if (display.includes('grid')) node.dataset.avLayout='column';
      else if (display.includes('flex')) node.dataset.avLayout='flex';
      if (!['call','mail','list','toggle','print'].includes(mark)) {
        node.style.setProperty('--av-action-picture','url("' + new URL(mark+'.svg',assets).href + '")');
      }
    }
    for (const node of nodes) wrapActionLabel(node);
  }
  document.addEventListener('DOMContentLoaded',()=>{
    if (!document.body) return;
    enhance();
    decorate(document.querySelectorAll(target));
    window.addEventListener('resize', scheduleActionFit);
    document.addEventListener('focusin', scheduleActionFit, true);
    document.addEventListener('toggle', scheduleActionFit, true);
    document.fonts?.ready.then(scheduleActionFit);
    // A single mutation delivery is a batch. Some background tabs defer animation
    // frames, so apply the marks before the newly opened panel can be painted.
    new MutationObserver(records=>{
      const added=new Set();
      for (const change of records) for (const child of change.addedNodes) {
        if (child.nodeType===3) {
          if (change.target.nodeType===1 && change.target.matches(target)) added.add(change.target);
          continue;
        }
        if (child.nodeType!==1) continue;
        if (child.matches(target)) added.add(child);
        child.querySelectorAll(target).forEach(c=>added.add(c));
      }
      if (added.size) decorate([...added].filter(c=>c.isConnected));
    }).observe(document.body,{subtree:true,childList:true});
  });
})();
