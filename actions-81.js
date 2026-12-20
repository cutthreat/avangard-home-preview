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

  // Subscribe to the native widget. Never create a production chat on preview hosts.
  let line;
  const live = location.protocol === 'https:' && ['avangard.by','www.avangard.by'].includes(location.hostname);
  function ready(widget) {
    if (!widget || typeof widget.open !== 'function') return;
    line = widget;
    for (const button of document.querySelectorAll('[data-open-line]')) button.hidden = false;
  }
  window.addEventListener('onBitrixLiveChat', event => ready(event.detail?.widget));
  ready(window.BXLiveChat);
  let loading;
  function ensureWidget() {
    if (line) return Promise.resolve();
    if (!live) return Promise.reject();
    if (!loading) loading = new Promise((resolve,reject) => {
      const onReady = () => { if (line) { clearTimeout(timeout); resolve(); } };
      const failed = () => { window.removeEventListener('onBitrixLiveChat',onReady); reject(); };
      const timeout = setTimeout(failed,8000);
      window.addEventListener('onBitrixLiveChat',onReady,{once:true});
      if (document.querySelector('script[src*="/crm/site_button/"]')) return;
      const s = document.createElement('script');
      s.src = 'https://cdn-ru.bitrix24.ru/b16464310/crm/site_button/loader_2_rmwa2c.js';
      s.onerror = failed;
      document.head.append(s);
    });
    return loading;
  }
  document.addEventListener('click',async e => {
    const trigger = e.target.closest('[data-deal-chat],[data-open-line]');
    if (!trigger || e.defaultPrevented || e.button || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
    if (!live && !line && window.av81PreviewChat) {
      e.preventDefault();
      const form = trigger.closest('form');
      const field = form?.elements.comment || form?.elements.message || form?.querySelector('textarea');
      const topic = form?.dataset.chatTopic || form?.elements.topic?.value || form?.elements.application_context?.value;
      window.av81PreviewChat.open(field?.value || '', trigger, topic, field);
      return;
    }
    if (!line && !live && trigger.matches('a')) return;
    e.preventDefault();
    if (trigger.hasAttribute('aria-busy')) return;
    const popup = trigger.closest('dialog[open]');
    trigger.setAttribute('aria-busy','true');
    try {
      await ensureWidget();
      if (popup && !popup.open) return;
      const form = trigger.closest('form');
      const draft = form?.elements.comment || form?.elements.message || form?.querySelector('textarea');
      if (draft?.value.trim()) {
        // Only the visitor can paste and send the message in the widget.
        try { await navigator.clipboard.writeText(draft.value.trim()); }
        catch {
          const note = trigger.closest('.written-preview')?.querySelector('p') || trigger.closest('dialog')?.querySelector('.ask81-result');
          if (note && !trigger.hasAttribute('data-manual-copy')) {
            trigger.dataset.manualCopy = '';
            draft.addEventListener('input',()=>trigger.removeAttribute('data-manual-copy'),{once:true});
            draft.focus();
            draft.select();
            note.textContent = 'Скопируйте выделенный текст вручную и снова откройте чат.';
            return;
          }
        }
      }
      if (popup && !popup.open) return;
      line.open();
      popup?.close();
    } catch {
      if (trigger.href) location.assign(trigger.href);
      else {
        const note = trigger.closest('.written-preview')?.querySelector('p') || trigger.closest('dialog')?.querySelector('.ask81-result');
        if (note) note.textContent = 'Чат недоступен. Ваш текст сохранён на странице. Можно написать на почту.';
      }
    } finally { trigger.removeAttribute('aria-busy'); }
  });
  function enhance() {
    if (line || live) document.querySelectorAll('[data-open-line]').forEach(el => el.hidden = false);
    for (const link of document.querySelectorAll('main a,footer a,dialog a')) {
      if (link.closest('nav,.v81-quick,.v81-social,.v81-footer-socials') ||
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
      if (kind && !link.closest('li:has(> .av-pictogram):has(> [aria-hidden])')) link.dataset.signal = kind;
    }
  }
  document.addEventListener('DOMContentLoaded',enhance);
})();