(() => {
  'use strict';
  const assets = new URL('assets/al81/web/',document.currentScript.src);
  const labels = {
    auto: ['201','Легковое авто'], transport: ['607','Транспорт и спецтехника'],
    housing: ['411','Жильё'], realty: ['402','Коммерческая недвижимость'],
    equipment: ['503','Оборудование'], tires: ['wheel','Шины и диски'], other:['108','Другое']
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
      const [icon] = labels[option.value] || ['108',option.text];
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = name;
      input.value = option.value;
      input.setAttribute('aria-label',option.text);
      label.title = option.text;
      const image = new Image(22,22);
      image.src = icon === 'wheel' ? 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g fill="none" stroke="#e83b26"><circle cx="12" cy="12" r="9" stroke-width="5"/><circle cx="12" cy="12" r="3" stroke-width="3"/></g></svg>') : new URL(icon+'.svg',assets);
      if (option.value === 'housing') image.src = 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#e83b26" d="M2 10 11 2q1-1 2 0l9 8q1 2-1 3h-1v7q0 2-2 2h-4v-7h-4v7H6q-2 0-2-2v-7H3q-2-1-1-3"/></svg>');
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

  // Connect only on an explicit request on the two authorised sites.
  const live = location.protocol === 'https:' && (
    ['avangard.by','www.avangard.by'].includes(location.hostname) ||
    (location.hostname === 'cutthreat.github.io' && location.pathname.startsWith('/avangard-home-preview/'))
  );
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
    const proposal = request?.avOfferText?.() || '';
    if (!live && !line && window.av81PreviewChat) {
      e.preventDefault();
      const form = trigger.closest('form');
      const field = form?.elements.comment || form?.elements.message || form?.querySelector('textarea');
      const topic = form?.dataset.chatTopic || form?.elements.topic?.value || form?.elements.application_context?.value;
      if (proposal) window.av81PreviewChat.open(proposal, trigger, 'electronics');
      else window.av81PreviewChat.open(field?.value || '', trigger, topic, field);
      return;
    }
    if (!line && !live && trigger.matches('a')) return;
    e.preventDefault();
    if (pending || document.querySelector('.av-line-alternative[open]')) return;
    pending = true;
    const popup = trigger.closest('dialog[open]');
    trigger.setAttribute('aria-busy','true');
    const note = status(trigger,opening);
    const form = request || trigger.closest('form');
    const draft = form?.elements.comment || form?.elements.message || form?.querySelector('textarea');
    try {
      const toCopy = proposal || draft?.value.trim();
      const copy = toCopy && navigator.clipboard
        ? navigator.clipboard.writeText(toCopy).then(()=>true,()=>false) : false;
      await ensureWidget();
      const copied = await copy;
      if (popup && !popup.open || !trigger.isConnected) return;
      if (proposal && !copied && !trigger.hasAttribute('data-manual-copy')) {
        const manual = document.createElement('textarea');
        manual.readOnly = true;
        manual.value = proposal;
        manual.setAttribute('aria-label','Скопируйте текст для чата');
        note.textContent = 'Скопируйте текст и ещё раз нажмите кнопку чата.';
        note.append(manual);
        trigger.dataset.manualCopy = '';
        form.addEventListener('input', () => {
          if (note.contains(manual)) note.remove();
          trigger.removeAttribute('data-manual-copy');
        }, {once:true});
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
      popup?.close();
    } catch {
      note.remove();
      if (popup && !popup.open || !trigger.isConnected) return;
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
        (draft?.value.trim() ? ' Ваш текст остался в форме. Сообщение не отправлено.' : '');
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
      if (note.textContent === opening) note.remove();
      pending = false;
      trigger.removeAttribute('aria-busy');
    }
  });
  function hasRowPicture(control) {
    const row = control.closest('li');
    return !!row?.querySelector(':scope > img.av-pictogram') &&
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
    for (const link of document.querySelectorAll('main a,footer a,dialog a')) {
      if (textRole(link) || link.closest('nav,.v81-quick,.v81-social,.v81-footer-socials') ||
          link.querySelector('svg,img,.av-resource-label') || link.matches('[data-resource-link],[data-resource],.av-resource,.v81-asset-link')) continue;
      const href = link.getAttribute('href') || '';
      let kind;
      if (/^https:\/\/(?:nalog\.gov\.by|pravo\.by|etalonline\.by|pravo\.levonevsky\.org)\//.test(href) && !link.closest('li,dd')) kind = 'external';
      else if (link.hasAttribute('data-ask-topic') || link.hasAttribute('data-deal-chat')) kind = 'message';
      else if (/\/(?:docs_for_fiz|docsneeded|required_documents|lease_standards(?:\/tariffs)?)\/?(?:#.*)?$/.test(href)) kind = 'document';
      else if (link.matches('.lease-payment-action')) kind = 'calculate';
      else if (link.closest('.lp81-resources') && !/^https?:/.test(href)) kind = 'link';
      else if (link.matches('a[href^="https://"][target="_blank"],.v81-article a[href^="https://"],.mc-grid a[href^="https://"]') &&
        !link.matches('[class*="file"],[class*="download"],[class*="social"],[class*="doc"],[class*="external"]') &&
        !/\.(pdf|docx?|xlsx?|png|svg)(\?|$)/i.test(href) && !link.querySelector('span') &&
        !link.closest('p:not(:has(>a:only-child))') && !link.textContent.includes('↗') &&
        !link.matches('[data-action]') && ['','none','normal'].includes(getComputedStyle(link,'::before').content)) kind='external';
      // A navigable row with its own pictogram already signals the action.
      if (kind && !hasRowPicture(link)) link.dataset.signal = kind;
    }
  }
  // A row owns its graphic. Keep existing illustrations, file types, logos,
  // disclosure controls and native symbols in their original layout.
  const signs = [
    [/номер договора в ерип|оплата|сумм|аванс|цен[аы]|валют|стоимост/i,'101'],
    [/печат|распечат/i,'print'], [/скачать|скачиван|выгруз/i,'download'],
    [/калькулятор|рассчит|расч[её]т|посчитать/i,'calc'], [/сравн/i,'102'],
    [/график|срок|календар|выплат|по месяцам|дат[аы]|по годам|период/i,'calendar'],
    [/страхов|безопас|персональн|конфиденц|защит/i,'105'], [/регистрац|справк|согласи|подтверд/i,'904'],
    [/тариф|комисси|ставк/i,'tax'], [/вопрос|обсудить|связаться|консультац|чат|сообщени/i,'903'],
    [/заявк|предложени[ея] |заполнить|оформить/i,'901'], [/отч[её]т|рейтинг|статистик/i,'report'],
    [/договор|обслуживан|правила|услови[яй]/i,'906'], [/документ|бланк|согласие|заявлени/i,'902'],
    [/каталог|имущество|предметы|выбрать|все программ|варианты|разделы|карта сайта/i,'catalog'],
    [/квартир|жиль|жил[ао]|дом\b/i,'411'], [/недвиж|склад|помещени/i,'404'],
    [/оборудов|бизнес-проект/i,'503'], [/техник|электроник/i,'09'], [/коммерческие авто|фургон/i,'305'],
    [/легков|автомоб|авто\b/i,'201'], [/транспорт|грузов/i,'607'], [/регион|контакты|адрес|маршрут|карт[ые]/i,'location-pin'],
    [/токен|ico/i,'token'], [/инвести|облигаци|выпуск/i,'bond'], [/выкуп|залог|поручитель/i,'905'],
    [/компани|партн[её]р|юридическ|бизнес/i,'108'], [/частн|клиент|физлиц|команда/i,'107'],
    [/помощь|словар|новост|публикаци|энциклопеди|о лизинге/i,'109'], [/главн/i,'411']
  ];
  // Navigation explains location. Inline references belong to the surrounding sentence.
  // Mark an independent action only, never each occurrence of a keyword in a paragraph.
  const target = 'a[href],button,summary,main .av-highlights th[scope=row],main .v81-insurance-contacts dt';
  const navigation = '.news-rail,.v81-crumbs,.v81-quick,.v81-tree,.v81-footer-links,.v81-footer-groups section:not(.v81-footer-contacts),'+
    '.lp81-jump ul,.mc-jump,.sv81-fee-nav,.sv81-consent-nav,.lp81-siblings,.lp81-type-tabs,.fr81-fragments';
  const explicitAction = '[data-calculator-open],[data-open-line],[data-ask-topic],[data-deal-chat],[data-calc],'+
    '[data-calc-open],.button-primary,.button-secondary,[download],.av-file-link,[data-resource-link],[href^="tel:"],[href^="mailto:"]';
  function textRole(link) {
    if (!link.matches('a[href]') || link.matches(explicitAction)) return '';
    if (link.closest(navigation)) return 'navigation';
    if (link.matches('.av-consent-link')) return 'inline';
    const parent=link.closest('p,li,td,dd,figcaption,blockquote,label');
    if (!parent || link.closest('nav, .lp81-resources, .v81-actions') || link.querySelector('img,svg,picture')) return '';
    if (link.closest('h1,h2,h3,h4') || parent.querySelector('p,ul,ol,h2,h3,h4,button,details')) return '';
    // Keep standalone links in lists and link-only resource blocks as actions.
    const copy=[...parent.childNodes].some(n=>n.nodeType===3 && /[a-zа-яё0-9]/i.test(n.textContent));
    return copy ? 'inline' : '';
  }
  function signFor(node) {
    if (node.matches('.news-filters [data-topic], [data-unit-filter], .news-ledger th .ledger-link, .ledger-item > summary')) return;
    if (node.matches('[data-av-mark],[data-signal],[data-resource-link],[data-open-line],.av-icon-action,.brand,' +
      '.av-file-link,.av-section,.button-close,[role=radio]:has(.money81),.site-disclosure>summary,.so-programme-title,.calc81-amount-button') ||
      node.closest('.av-networks,.sv81-deal-feature,.v81-social,.v81-footer-socials') ||
      node.querySelector('img,svg,picture,.av-icon,.money81,.av-pictogram,.av-link-arrow,.route-icon') ||
      node.closest('dt:has(>img),.av-mobile-nav:has(svg)') || hasRowPicture(node)) return;
    const label = (node.getAttribute('aria-label') || node.textContent).trim();
    if (/^(?:19|20)\d{2}$/.test(node.textContent.trim()) || node.closest('.fr81-fragments')) return 'calendar';
    if (!label || /^([×+−–—→←↑↓↗‹›✕⋯…]+|\d+|BYN|USD|EUR|RUB|₽|€|\$)$/.test(node.textContent.trim())) return;
    if (node.matches('[data-invest-ask]')) return '903';
    const pseudos = ['::before','::after'].map(p=>getComputedStyle(node,p));
    if (pseudos.some(s=>s.display!=='none' && !['none','normal',''].includes(s.content) &&
        (s.content!=='""' || s.maskImage!=='none' || s.backgroundImage!=='none' ||
        (parseFloat(s.width)>3 && parseFloat(s.width)<=36 && parseFloat(s.height)>3)))) return;
    if (node.hasAttribute('data-calculator-open')) return 'calc';
    if (node.matches('[href^="tel:"]')) return 'call';
    if (node.matches('[href^="mailto:"]')) return 'mail';
    if (node.hasAttribute('data-calc') || node.hasAttribute('data-calc-open')) return 'calc';
    if (node.matches('[download]')) return 'download';
    if (node.textContent.trim()==='Главная') return '404';
    if (node.matches('[href^="https:"]')) return 'external-link';
    if (node.matches('summary')) return 'list';
    if (node.matches('.calc81-compare-button')) return '102';
    if (node.matches('button[aria-expanded]') && !node.matches('.button-primary,.button-secondary')) return 'toggle';
    return signs.find(([match])=>match.test(label))?.[1] ||
      (node.matches('th,dt,li') ? '906' : node.matches('button') ? '904' : 'link');
  }
  function decorate(nodes) {
    const batch=[];
    for (const node of nodes) {
      const role=textRole(node);
      if (role) {
        if (role==='inline') node.dataset.avInline='';
        continue;
      }
      const mark=signFor(node);
      if (mark) batch.push([node,mark,getComputedStyle(node).display]);
    }
    for (const [node,mark,display] of batch) {
      node.dataset.avMark=mark;
      if (display.includes('grid') || node.matches('th,dt,li')) node.dataset.avLayout='column';
      else if (display.includes('flex')) node.dataset.avLayout='flex';
      if (!['call','mail','list','toggle','print'].includes(mark)) {
        node.style.setProperty('--av-action-picture','url("' + new URL(mark+'.svg',assets).href + '")');
      }
    }
  }
  document.addEventListener('DOMContentLoaded',()=>{
    if (!document.body) return;
    enhance();
    decorate(document.querySelectorAll(target));
    // A single mutation delivery is a batch. Some background tabs defer animation
    // frames, so apply the marks before the newly opened panel can be painted.
    new MutationObserver(records=>{
      const added=new Set();
      for (const change of records) for (const child of change.addedNodes) {
        if (child.nodeType!==1) continue;
        if (child.matches(target)) added.add(child);
        child.querySelectorAll(target).forEach(c=>added.add(c));
      }
      if (added.size) decorate([...added].filter(c=>c.isConnected));
    }).observe(document.body,{subtree:true,childList:true});
  });
})();