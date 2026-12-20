// Compact display only. Keep ISO text for copying, payloads, search and print.
(() => {
  if (!getComputedStyle(document.documentElement).getPropertyValue('--money81-ready')) return;
  const units = {
    BYN: ['Бр', 'Белорусский рубль'],
    USD: ['$', 'Доллар США'],
    EUR: ['€', 'Евро'],
    RUB: ['₽', 'Российский рубль']
  };
  const codePattern = /\b(BYN|USD|EUR|RUB)(\.sc)?\b(?!\.[a-zA-Z]|\/[A-Z])/g;
  const areas = [
    '.calc81', '.lc81-schedule', '.ty81', '[data-tires-payment]',
    '.iv-currency', '.iv-sheet', '.inv81-example', '.b62-calc', '.b62-yield',
    '.news-facts', '.news-redemption-value', '.news-redemption-breakdown', '.av-paid', '.av-coupon',
    '.news-issue-event', '.news-redemption-record', '.issue81-summary',
    '.lp81-facts', '.ld81-facts', '.so-terms', '.v81-article li strong', '.v81-article li span', '.lp81-example-values', '.sv81-property-price', '.sv81-lot-price',
    '.sv81-facts', '.v81-mobile-first-deal', '.v81-first-terms', '.so-directory-list',
    '.v81-wide-table td', '.v81-table-compact dd'
  ].join(',');
  const isolated = '[data-result-unit],[data-unit="price"],.lc-table-unit,.iv-currency,.news-redemption-value span,.ty81-monthly span,.b62-yield span';
  const skip = 'svg,.money81-amount,select,.av-choices,textarea,script,style,template,noscript,.money81,.visually-hidden,[data-result-live],.calc81-currency-note,[data-feedback],dfn,code';
  function sign(code) {
    const el = document.createElement('i');
    el.className = 'money81';
    el.dataset.unitCode = code;
    el.dataset.symbol = units[code][0];
    el.title = units[code][1] + ' (' + code + ')';
    el.setAttribute('role','img');
    el.setAttribute('aria-label',el.title);
    const raw = document.createElement('em');
    raw.textContent = code;
    el.append(raw);
    return el;
  }

  // Retain the native picker for touch, keyboard and screen readers.
  // CSS follows :checked, including programmatic changes from a preset.
  function format(node) {
    const el = node.parentElement;
    let text = node.nodeValue;
    if (!el || !text || el.closest(skip)) return;
    if (el.closest('main,footer') && !el.closest('form,[contenteditable]')) {
      const glued = text.replace(/№[ \t]+(?=\d)/g,'№\u00a0')
        .replace(/(\d) +(?=м²|кг(?![а-я])|м³|шт\.|мес\.)/gu,'$1\u00a0')
        .replace(/\b(\d{1,2}) (января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря) (\d{4})\b/gu,'$1\u00a0$2\u00a0$3');
      if (glued !== text) node.nodeValue = text = glued;
    }
    if (!el || !text || !/(BYN|USD|RUB|EUR)/.test(text) || el.closest(skip)) return;
    const invest = document.body.dataset.area === 'investments' && !el.closest('.calc81[data-program],.calc-drawer,.lc81-schedule');
    const single = !invest && el.matches(isolated);
    const compact = !invest && !!el.closest(areas);
    const output = document.createDocumentFragment();
    let from = 0;
    for (const match of text.matchAll(codePattern)) {
      const before = text.slice(from,match.index);
      const amount = before.match(/(?:\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+)(?:[.,]\d+)?(?:[ \u00a0\u202f]+(?:тыс\.?|млн|млрд))?[ \u00a0\u202f]*$/);
      if (amount) {
        output.append(before.slice(0,amount.index));
        const pair = document.createElement('span');
        pair.className = 'money81-amount';
        pair.append(amount[0].trimEnd());
        if (compact && !match[2]) {
          pair.append('\u00a0',sign(match[1]));
        } else pair.append('\u00a0'+match[0]);
        output.append(pair);
      } else if (single && !match[2]) {
        const joined = el.matches('.calc81-amount-value [data-result-unit]') || el.previousElementSibling?.matches('[data-result-payment]');
        output.append(joined ? '\u00a0' : before,sign(match[1]));
      } else continue;
      from = match.index + match[0].length;
    }
    if (from) {
      output.append(text.slice(from));
      node.replaceWith(output);
    }
  }

  function scan(root) {
    if (root.nodeType === Node.TEXT_NODE) {
      format(root);
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE || root.matches('.money81,.money81-face,.money81-amount')) return;
    const walker = document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    const changes = [];
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if (/BYN|USD|RUB|EUR|№|\d +[а-я]/.test(t.nodeValue)) changes.push(t);
    }
    changes.forEach(format);
  }
  if (!document.body) return;
  scan(document.body);
  const observer = new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) {
      if (node.isConnected) scan(node);
    }
  });
  observer.observe(document.body,{childList:true,subtree:true});
})();
