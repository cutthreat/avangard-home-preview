(() => {
  'use strict';
  const root = document.querySelector('main .vm-catalogue');
  if (!root) return;
  const toggle = root.querySelector('.vm-switch');
  const modeButtons = [...root.querySelectorAll('[data-vm-view]')];
  const key = 'avVehicleCatalogue';
  const saved = () => history.state?.[key];
  const have = () => saved()?.path === location.pathname ? saved() : {};
  function persist(changes) {
    try {
      history.replaceState({...history.state, [key]: {...have(), path: location.pathname, ...changes}}, '');
    } catch { /* Back navigation remains available from the real anchors. */ }
  }
  function setView(mode) {
    root.dataset.layout = mode === 'rows' ? 'rows' : 'tiles';
    for (const button of modeButtons)
      button.setAttribute('aria-pressed', String(button.dataset.vmView === root.dataset.layout));
  }
  if (toggle) {
    setView(have().view);
    toggle.hidden = false;
    toggle.addEventListener('click', e => {
      const button = e.target.closest('[data-vm-view]');
      if (!button) return;
      setView(button.dataset.vmView);
      persist({view:root.dataset.layout});
    });
    window.addEventListener('pageshow', () => setView(have().view));
  }
  // On the non-standard grids, preserve the actual version, not just the model.
  if (!root.querySelector('#land-q')) {
    // Filters can be applied in any order. Compare copies, retaining the path, values and hash.
    const addressKey = href => {
      const target = new URL(href, document.baseURI);
      target.searchParams.sort();
      return target.href;
    };
    root.addEventListener('click', event => {
      const a = event.target.closest('a[href]');
      if (!a || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      persist({link:a.href, y:a.getBoundingClientRect().top});
    });
    window.addEventListener('pageshow', () => {
      const {link,y} = have();
      if (!link) return;
      persist({link:null});
      requestAnimationFrame(() => {
        const expected = addressKey(link);
        const a = [...root.querySelectorAll('a[href]')].find(a => addressKey(a.href) === expected && a.getClientRects().length);
        if (!a || ![document.body,a].includes(document.activeElement)) return;
        a.focus({preventScroll:true});
        const box = a.getBoundingClientRect();
        const to = Math.max(85, Math.min(y,innerHeight-box.height-94));
        window.scrollBy({top:box.top-to,behavior:'instant'});
      });
    });
  }
  function imageFailure(e) {
    const shot = e.target.closest?.('.vm-photo');
    if (shot) shot.hidden = true;
  }
  root.addEventListener('error', imageFailure, true);
  for (const img of root.querySelectorAll('.vm-photo img')) {
    if (img.complete && !img.naturalWidth) imageFailure({target:img});
  }
  const config = document.getElementById('vm-comparable');
  if (!config) return;
  const records = JSON.parse(config.textContent);
  const models = Object.keys(records).map(path => {
    const anchor = [...root.querySelectorAll('.vm-series a.vm-card')].find(link => new URL(link.href).pathname === path);
    return anchor ? {...records[path], anchor} : null;
  }).filter(Boolean);
  if (models.length < 2) return;
  const create = (tag, cls, text) => {
    const x=document.createElement(tag);
    if (cls) x.className=cls;
    if (text !== undefined) x.textContent=text;
    return x;
  };
  function button(label,fn,css) {
    const b=create('button',css,label);
    b.type='button';
    b.addEventListener('click',fn);
    return b;
  }
  const dialog=create('dialog','vm-dialog');
  const title=create('h2',null,'Сравнение моделей');
  title.id='vm-compare-title';
  const close=button('×',()=>dialog.close(),'vm-close');
  close.setAttribute('aria-label','Закрыть сравнение');
  const header=create('header');
  header.append(title,close);
  const body=create('div','vm-content');
  dialog.setAttribute('aria-labelledby',title.id);
  dialog.append(header,body);
  dialog.addEventListener('error',imageFailure,true);
  document.body.append(dialog);
  let origin;
  dialog.addEventListener('close',()=>{
    if (origin?.isConnected && origin.getClientRects().length) origin.focus({preventScroll:true});
  });
  const photo = m => {
    const snap=m.anchor.querySelector('.vm-photo')?.cloneNode(true);
    return snap || create('span');
  };
  const note=()=>create('p','vm-note','Комплектация у продавца может отличаться.');
  function picker(first) {
    const caption=create('h3',null,first ? 'С какой моделью сравнить?' : 'Выберите первую модель');
    caption.tabIndex=-1;
    body.replaceChildren();
    if (first) {
      const picked=create('div','vm-picked');
      picked.append(create('strong',null,first.name),button('Изменить',()=>picker(),'vm-link'));
      body.append(picked);
    }
    body.append(caption,create('p','vm-context','Версии для США, 2026 г.'));
    for (const model of models) {
      if (model===first) continue;
      const choice=button('',()=>first ? compare(first,model) : picker(model),'vm-choice');
      const label=create('span');
      label.append(create('strong',null,model.name),create('small',null,model.kind+' · '+model.seats+' мест'));
      choice.append(photo(model),label);
      body.append(choice);
    }

    body.scrollTop=0;
    if (dialog.open) caption.focus({preventScroll:true});
  }
  function compare(left,right,stay) {
    if (left===right) return;
    const pair=[left,right];
    const controls=create('div','vm-pair');
    const selects=[];
    for (const [i,model] of pair.entries()) {
      const slot=create('div');
      const selection=create('select');
      selection.setAttribute('aria-label',i?'Вторая модель':'Первая модель');
      for (const [id,option] of models.entries()) {
        const entry=new Option(option.name,String(id),false,model===option);
        entry.disabled=option===pair[1-i];
        selection.add(entry);
      }
      selection.addEventListener('change',()=>{
        const target=models[Number(selection.value)];
        if (target && target!==pair[1-i]) compare(i?left:target,i?target:right,i);
      });
      selects.push(selection);
      slot.append(photo(model),selection);
      controls.append(slot);
    }
    const delta=Math.abs(left.mm-right.mm);
    const larger=Number(left.mm<right.mm);
    const units=delta<10 ? delta+' мм' : 'примерно на '+Math.round(delta/10)+' см';
    const desc=create('p','vm-difference',delta ? pair[larger].name+' длиннее '+pair[1-larger].name+' '+(delta<10?'на ':'')+units : 'У моделей одинаковая длина');
    desc.tabIndex=-1;
    desc.setAttribute('role','status');
    const sizes=create('dl');
    const format=new Intl.NumberFormat('ru-BY');
    const cols=[
      ['Длина',m=>format.format(m.mm)+' мм'],
      ['Мест',m=>m.seats],
      ['Двигатель',m=>m.engine==='Электро'?m.engine:'Бензин · '+m.engine],
      ['Кузов',m=>m.kind],
      ['Версия',m=>m.trim],
    ];
    for (const [key,read] of cols) {
      const row=create('div');
      row.append(create('dt',null,key));
      for (const m of pair) {
        const dd=create('dd');
        dd.append(create('span','visually-hidden',m.name+' '),document.createTextNode(String(read(m))));
        if (key==='Длина') {
          const bar=create('span','vm-length');
          bar.style.setProperty('--length',m.mm/Math.max(left.mm,right.mm)*100+'%');
          dd.append(bar);
        }
        row.append(dd);
      }
      sizes.append(row);
    }
    const sources=create('div','vm-sources');
    for (const m of pair) {
      const a=create('a',null,'Данные '+m.name);
      a.href=m.spec;
      a.target='_blank';
      a.rel='noopener noreferrer';
      sources.append(a);
    }
    body.replaceChildren(create('p','vm-context','Версии для США, 2026 г.'),controls,desc,sizes,note(),sources);
    body.scrollTop=0;
    if (stay===undefined) desc.focus({preventScroll:true});
    else selects[stay].focus({preventScroll:true});
  }
  function openDialog(from,first) {
    origin=from;
    picker(first);
    dialog.showModal();
    close.focus({preventScroll:true});
  }
  const launch=root.querySelector('[data-vm-compare]');
  launch.hidden=false;
  launch.addEventListener('click',()=>openDialog(launch));
  function comparisonFor(anchor,m) {
    if (!anchor || anchor.closest('.vm-item')) return;
    const box=create('div','vm-item');
    const b=button('',()=>openDialog(b,m),'vm-pick');
    b.title='Сравнить '+m.name+' с другой моделью';
    b.setAttribute('aria-label','Сравнить '+m.name+' с другой моделью');
    b.setAttribute('aria-haspopup','dialog');
    anchor.replaceWith(box);
    box.append(anchor,b);
  }
  for (const model of models) comparisonFor(model.anchor,model);
  function decorateResults() {
    for (const a of root.querySelectorAll('.vm-find .vm-grid>a.vm-card')) {
      const model=models.find(m=>new URL(m.anchor.href).pathname===new URL(a.href).pathname);
      if (model) comparisonFor(a,model);
    }
  }
  root.addEventListener('av:models',decorateResults);
  decorateResults();
})();
