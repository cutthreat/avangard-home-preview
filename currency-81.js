// Compact display only. Keep ISO text for copying, payloads, search and print.
(() => {
  if (!getComputedStyle(document.documentElement).getPropertyValue('--money81-ready')) return;
  const units = {
    BYN: ['Бр', 'Белорусский рубль'],
    USD: ['$', 'Доллар США'],
    EUR: ['€', 'Евро'],
    RUB: ['₽', 'Российский рубль']
  };
  const codePattern = /\b(BYN|USD|EUR|RUB)\b(?!\.[a-zA-Z]|\/[A-Z])/g;
  const currencyPicker = 'select#lc-currencies';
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
  const skip = 'select,textarea,script,style,template,noscript,.money81,.visually-hidden,[data-result-live],.calc81-currency-note,[data-feedback],dfn,code';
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
  function picker(select) {
    if (select.hasAttribute('data-money-picker') || !CSS.supports('selector(:has(*))')) return;
    const options = Array.from(select.options);
    if (!options.length || options.some(o => !Object.hasOwn(units,o.value))) return;
    const face = document.createElement('i');
    face.className = 'money81-face';
    face.setAttribute('aria-hidden','true');
    for (const opt of options) {
      opt.textContent = opt.value + ' · ' + units[opt.value][1];
      face.append(sign(opt.value));
    }
    select.after(face);
    select.setAttribute('data-money-picker','');
  }

  function format(node) {
    const el = node.parentElement;
    const text = node.nodeValue;
    if (!el || !text || !/(BYN|USD|RUB|EUR)/.test(text) || el.closest(skip)) return;
    const single = el.matches(isolated);
    const output = document.createDocumentFragment();
    let from = 0;
    for (const match of text.matchAll(codePattern)) {
      const before = text.slice(0, match.index);
      // Keep codes in running copy, indexation clauses, account details and token tickers.
      if (!single && !/\d\s*(?:(?:тыс\.?|млн|млрд)\s+)?$/.test(before)) continue;
      output.append(text.slice(from,match.index).replace(/ $/,'\u00a0'), sign(match[1]));
      from = match.index + match[0].length;
    }
    if (from) {
      output.append(text.slice(from));
      node.replaceWith(output);
    }
  }

  function scan(root) {
    if (root.nodeType === Node.TEXT_NODE) {
      if (root.parentElement?.closest(areas)) format(root);
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE || root.matches('.money81,.money81-face')) return;
    if (root.matches(currencyPicker)) picker(root);
    root.querySelectorAll(currencyPicker).forEach(picker);
    const walker = document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    const changes = [];
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if (/BYN|USD|RUB|EUR/.test(t.nodeValue) && t.parentElement.closest(areas)) changes.push(t);
    }
    changes.forEach(format);
  }
  scan(document.body);
  const observer = new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) {
      if (node.isConnected) scan(node);
    }
  });
  // Observe only blocks that redraw money, including lazily mounted calculators.
  for (const section of document.querySelectorAll('main .calc81,.av-paid,.b62-calc,.calc-drawer-content,.iv-sheet,.ty81-request,.ty81,.lc81-schedule')) {
    observer.observe(section,{childList:true,subtree:true});
  }
})();