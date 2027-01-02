// The original select owns validation, the submitted value and restored state.
// The visible buttons implement the single-choice keyboard pattern.
(() => {
  'use strict';
  // Shared by the short radio group and the full asset catalogue.
  const art = new URL('assets/al81/web/', document.currentScript.src);
  const iconRoles = {
    "subject": {
      "Легковой автомобиль": "201",
      "Автомобиль": "201",
      "Новый автомобиль": "201",
      "Легковые автомобили": "201",
      "Автопарк": "fleet",
      "Автомобиль или спецтехника": "201",
      "Автомобиль с пробегом": "06",
      "Коммерческий автомобиль": "van",
      "Коммерческие автомобили": "van",
      "Транспорт": "607",
      "Транспорт и спецтехника": "607",
      "Автотранспорт и спецтехника": "607",
      "Грузовой автомобиль": "607",
      "Грузовики": "607",
      "Другой транспорт": "607",
      "Прицепы и полуприцепы": "trailer",
      "Автобусы": "bus",
      "Спецтехника для личных задач": "excavator",
      "Спецтехника": "excavator",
      "Недвижимость": "407",
      "Дом или таунхаус": "home",
      "Жилая недвижимость": "home",
      "Квартира или апартаменты": "apartment",
      "Жильё для сотрудников": "404",
      "Офис": "402",
      "Склад": "406",
      "Магазин или цех": "409",
      "Магазин": "409",
      "Производственное помещение": "503",
      "Другое помещение": "407",
      "Оснащение склада": "shelves",
      "Оборудование": "503",
      "Станки и линии": "503",
      "Оборудование и станки": "503",
      "Техника и электроника": "09",
      "Ноутбуки и компьютеры": "09",
      "Рабочие места": "monitor",
      "Компьютерная техника": "monitor",
      "iPhone и другие смартфоны": "701",
      "Точки продаж": "terminal",
      "Бытовая техника": "02",
      "Солнечные панели для дома": "05",
      "Солнечные панели": "05",
      "Климат в доме": "208",
      "Климат и вентиляция": "208",
      "Домашняя мастерская": "wrench",
      "Уход за участком": "field",
      "Энергоснабжение": "04",
      "Другой актив": "catalog",
      "Другое имущество": "catalog",
      "Другое оборудование": "catalog"
    },
    "audience": {
      "Физлицо": "107",
      "Физическое лицо": "107",
      "Юрлицо или ИП": "108",
      "Юридическое лицо или ИП": "108"
    },
    "topic": {
      "Общий вопрос": "903",
      "Консультация по лизингу": "calc",
      "Действующий договор": "904",
      "Инвестиции": "invest",
      "Сотрудничество": "108",
      "Первая сделка в лизинг": "901",
      "Возвратный лизинг": "return-asset",
      "Промышленное оборудование": "503",
      "Складское оборудование": "forklift",
      "Экскаваторы": "excavator",
      "Спецтехника": "crane",
      "Техника в лизинг": "monitor",
      "Вопрос по договору": "902",
      "Уточнить номер договора": "902",
      "Досрочное закрытие договора лизинга": "905",
      "Платёж организации или ИП": "wallet",
      "Страховой случай": "105",
      "Выкуп POS-терминала": "pos-card-v114",
      "Тарифы по договору": "checklist",
      "Погашение облигаций № 48": "bond",
      "Вопрос об облигациях": "bond",
      "Наличие и цена облигаций": "bond"
    },
    "purpose": {
      "Открываю кафе или ресторан": "cafe",
      "Обновляю оборудование": "wrench"
    }
  };
  window.av81ChoiceImage = (label, field) => {
    const table = iconRoles[field];
    const key = label.trim().replace(/\s+/g,' ');
    if (!table || !Object.prototype.hasOwnProperty.call(table,key)) return null;
    const code = table[key];
    const image = document.createElement('img');
    image.src = new URL(code + '.svg',art);
    image.width = image.height = 20;
    image.className = 'av-choice-icon';
    image.alt = '';
    return image;
  };
  const bindings = new WeakMap();
  let sequence = 0;
  // Keep the native selects in the tab sequence if their companion CSS is missing.
  // The same group styles ship in choices-81.css and news-controls-81.css.
  let choiceStyleReady = false;
  function hasChoiceStyle() {
    if (choiceStyleReady) return true;
    if (!document.body) return false;
    const probe = document.createElement('span');
    probe.className = 'av-choice-source';
    document.body.append(probe);
    choiceStyleReady = getComputedStyle(probe).display === 'none';
    probe.remove();
    return choiceStyleReady;
  }
  function upgrade(el) {
    if (!hasChoiceStyle()) return;
    if (!el || el.multiple || el.matches('#lc-general-subject,#lc-asset,#tk81-number,[data-native-select]')) return;
    const bound = bindings.get(el);
    if (bound) return bound();
    const calculator = el.id === 'lc-currencies';
    const filter = el.matches('[data-iv-cur],[data-iv-state]');
    const placeholder = o => !o.value && (el.required || o.disabled || /^Выберите/.test(o.text));
    const options = () => Array.from(el.options).filter(o=>!placeholder(o) && !o.hidden);
    if (!options().length || options().length>6) return;
    const label = el.closest('label');
    const caption = el.getAttribute('aria-label') || (label && [...label.childNodes].filter(n=>n.nodeType===3)
      .map(n=>n.textContent).join(' ').trim()) || el.labels?.[0]?.textContent.trim() || 'Год';
    const group = document.createElement('div');
    group.className = 'av-choices';
    group.dataset.field = filter ? (el.hasAttribute('data-iv-cur') ? 'nominal' : 'status') : el.name || el.id || 'year';
    group.id = el.dataset.choicesId = 'av-choice-'+(++sequence);
    group.setAttribute('role','radiogroup');
    group.setAttribute('aria-label',caption);
    if(el.required) group.setAttribute('aria-required','true');
    const title = document.createElement('span');
    title.className = 'av-choice-title';
    title.textContent = calculator ? 'Валюта' : filter ? (el.hasAttribute('data-iv-cur') ? 'Валюта' : 'Статус') : caption;
    const rail = document.createElement('div');
    rail.className = 'av-choice-items';
    const hint = document.createElement('span');
    hint.className = 'av-choice-error';
    hint.setAttribute('role','alert');
    hint.hidden = true;
    group.append(title,rail,hint);
    if (calculator) el.closest('.lc-inputs').before(group);
    else if (label) {
      label.after(group);
      label.classList.add('av-choice-label');
    } else el.after(group);
    el.classList.add('av-choice-source');
    el.tabIndex=-1;
    const name = opt => {
      if (calculator) return opt.value;
      if (filter && opt.value==='') return 'Все';
      if (el.name==='audience') return opt.text.startsWith('Физ') ? 'Физлицо' : 'Юрлицо или ИП';
      return opt.text;
    };
    function make(opt) {
      const b=document.createElement('button');
      b.type='button';
      b.setAttribute('role','radio');
      if (calculator) {
        const symbol = document.createElement('i');
        symbol.className = 'money81';
        symbol.dataset.unitCode = opt.value;
        symbol.dataset.symbol = ({BYN:'Бр', USD:'$', EUR:'€', RUB:'₽'})[opt.value] || opt.value;
        symbol.setAttribute('aria-hidden','true');
        const code = document.createElement('em');
        code.textContent = opt.value;
        symbol.append(code);
        b.append(symbol);
        b.title = ({BYN:'Белорусский рубль',USD:'Доллар США',EUR:'Евро',RUB:'Российский рубль'})[opt.value] || opt.value;
        b.setAttribute('aria-label',b.title + ' (' + opt.value + ')');
      } else if (el.name==='compareCurrency' && ['BYN','EUR','USD','RUB'].includes(opt.value)) {
        const glyph=document.createElement('i');
        glyph.className='av-unit-icon';
        glyph.dataset.unit=({BYN:'Br',USD:'$',EUR:'€',RUB:'₽'})[opt.value];
        glyph.setAttribute('aria-hidden','true');
        b.append(glyph,name(opt));
      } else if (['subject','audience','topic','purpose','region'].includes(group.dataset.field)) {
        const caption = document.createElement('span');
        caption.textContent = name(opt);
        const icon = window.av81ChoiceImage(name(opt),group.dataset.field);
        if (icon) b.append(icon);
        b.append(caption);
      } else b.textContent=name(opt);
      b.value=opt.value;
      b.onclick=()=>{
        if (el.disabled||opt.disabled||opt.hidden) return;
        el.selectedIndex=opt.index;
        el.dispatchEvent(new Event('input',{bubbles:true}));
        el.dispatchEvent(new Event('change',{bubbles:true}));
        sync();
      };
      return b;
    }
    let shown=[];
    function sync() {
      const list=options();
      group.hidden=el.hidden || !list.length || list.length>6 || label?.hidden === true;
      const native=list.length>6 || !list.length;
      el.classList.toggle('av-choice-source',!native);
      label?.classList.toggle('av-choice-label',!native);
      el.tabIndex=native ? 0 : -1;
      if (group.hidden) return;
      if (list.length!==shown.length || list.some((o,i)=>o!==shown[i]||name(o)!==rail.children[i]?.textContent)){
        shown=list;
        rail.replaceChildren(...list.map(make));
      }
      const focus=shown.find(o=>o.selected&&!o.disabled)||shown.find(o=>!o.disabled);
      shown.forEach((opt,i)=>{
        const b=rail.children[i];
        b.disabled=el.disabled||opt.disabled;
        b.setAttribute('aria-checked',String(opt.selected));
        b.tabIndex=opt===focus ? 0 : -1;
      });
      if (el.validity.valid) {
        hint.hidden=true;
        group.removeAttribute('aria-invalid');
      }
    }
    rail.onkeydown=e=>{
      const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'];
      if (!keys.includes(e.key)) return;
      e.preventDefault();
      const items=[...rail.querySelectorAll('button:enabled')];
      const i=items.indexOf(e.target),n=items.length;
      const index=e.key==='Home'?0:e.key==='End'?n-1:(i+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+n)%n;
      items[index]?.focus();
      items[index]?.click();
    };
    el.addEventListener('invalid',event=>{
      if (group.hidden) return;
      event.preventDefault();
      group.setAttribute('aria-invalid','true');
      hint.textContent='Выберите вариант';
      hint.hidden=false;
      if(!el.form || el.form.querySelector(':invalid')===el) rail.querySelector('button:enabled')?.focus();
    });
    el.addEventListener('change',sync);
    el.form?.addEventListener('reset',()=>queueMicrotask(()=>{hint.hidden=true;group.removeAttribute('aria-invalid');sync()}));
    new MutationObserver(sync).observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','disabled','selected']});
    bindings.set(el,sync);
    sync();
  }
  window.av81Choice=upgrade;
  const mount=()=>document.querySelectorAll('main select, dialog select').forEach(upgrade);
  document.addEventListener('DOMContentLoaded',mount);
  window.addEventListener('pageshow',mount);
  window.addEventListener('popstate',()=>queueMicrotask(mount));
})();
