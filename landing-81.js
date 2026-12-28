(()=>{
const hero=document.querySelector('.land-hero');
if(hero)document.querySelector('main').addEventListener('click',e=>{
 const el=e.target.closest('a,button');if(!el)return;
 const action=el.hasAttribute('data-calculator-open')?'calculate':el.hasAttribute('data-deal-chat')?'chat':el.hash==='#lease-offer'?'proposal':el.closest('.land-grid')?'related':null;
 if(action)document.dispatchEvent(new CustomEvent('av:landing-action',{detail:{action,path:location.pathname}}));
});
const back=document.querySelector('.mk-back[href*="#catalog-version-"]');
if(back){
 const filters=new URLSearchParams(location.search), dest=new URL(back.href);
 for(const key of ['q','drive','sort']) if(filters.has(key))dest.searchParams.set(key,filters.get(key));
 back.href=dest.href;
}
// Return to the document link in this history entry, without retaining form data.
const kitLinks=[...document.querySelectorAll('main details .land-actions a[href]')].filter(a=>
 a.origin===location.origin && a.pathname.endsWith('/home/lessees/docsneeded/') &&
 (a.hash==='#company-kit' || a.hash==='#ip-kit'));
if(kitLinks.length){
 const key='avDocumentLink';
 function saveKit(value){
  try{
   const state={...history.state};
   if(value)state[key]=value;
   else delete state[key];
   history.replaceState(state,'');
  }catch{/* The document link works without history state. */}
 }
 for(const link of kitLinks)link.addEventListener('click',e=>{
  if(e.defaultPrevented || e.button!==0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || link.target==='_blank')return;
  saveKit({kit:link.hash,hash:location.hash,y:link.getBoundingClientRect().top});
 });
 window.addEventListener('pageshow',e=>{
  const item=history.state?.[key];
  if(!item)return;
  saveKit(null);
  if(item.hash!==location.hash || !Number.isFinite(item.y) ||
     (!e.persisted && performance.getEntriesByType('navigation')[0]?.type!=='back_forward'))return;
  const link=kitLinks.find(a=>a.hash===item.kit);
  if(!link)return;
  link.closest('details').open=true;
  link.focus({preventScroll:true});
  (document.fonts?.ready || Promise.resolve()).then(()=>requestAnimationFrame(()=>{
   if(document.activeElement!==link || location.hash!==item.hash)return;
   const rect=link.getBoundingClientRect();
   const y=Math.min(Math.max(item.y,Math.min(148,innerHeight/3)),innerHeight-rect.height-96);
   window.scrollBy({top:rect.top-y,behavior:'instant'});
  }));
 });
}
const q=document.getElementById('land-q');
if(!q)return;
const status=q.nextElementSibling,box=status.nextElementSibling;
const brandModels=q.hasAttribute('data-brand-models')
  ? new Set([...document.querySelectorAll('main .land-list a[id^="model-"][href]')].map(a=>new URL(a.href).pathname.replace(/.*?(?=\/home\/)/,'')))
  : null;
const customer=document.querySelector('main [data-catalogue-choice] select[name="audience"]');
const clean=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]+/g,' ').trim();
// Ищем короткие названия по границе слова. «Дача» и «выдача» ведут к разным товарам.
const wordsAtStart = new Map([
 ['маз', /(?:^| )маз(?= |[0-9]|$)/],
 ['кафе', /(?:^| )кафе(?= |$)/],
 ['ozon', /(?:^| )ozon(?= |$)/],
 ['дом', /(?:^| )дом/],
 ['дач', /(?:^| )дач/],
]);
const stem=w=>{
 if(w==='кафе')return w;
 if(/^дач(?:а|и|у|е|ах|ам)?$/.test(w))return 'дач';
 if(/^подъемн(?:ый|ая|ые|ую|ого|ых)$/.test(w))return 'подъемн';
 if(/^(?:автомобил(?:ь|и|я|ей|ю|ем)|авто)$/.test(w))return 'автомобил';
 if(/^(?:погрузчики|погрузчиков)$/.test(w))return 'погрузчик';
 return w.replace(/(ами|ах|ые|ой|ов|ая|ое|ую|ки|а|е|ы|у)$/,'');
};
const terms=s=>clean(s).split(' ').filter(w=>w.length>1).map(stem);
// Parse tonnes before punctuation is removed. A capacity must never match digits
// from a model index. Ranges denote categories, not individual machines.
const readCapacity=raw=>{
 // Latin T is also a model suffix (Chery iCar 03T). A bare "25t" is a unit.
 raw=raw.trim().replace(/^([1-9]\d*(?:[.,]\d+)?)t$/i,'$1 т').replace(/(\d)\s+t(?=$|[\s.])/gi,'$1 т');
 const match=/(^|[\s(])(\d+(?:[.,]\d+)?)(?:\s*[-–—]\s*(\d+(?:[.,]\d+)?))?\s*(?:тонн(?:а|ы|у)?|тн|т)(?=$|[\s).,;:/])/i.exec(raw);
 if(!match)return null;
 const left=raw.slice(0,match.index),right=raw.slice(match.index+match[0].length);
 const range=!!match[3];
 const parse=value=>/^\d{1,6}(?:[.,]\d{1,6})?$/.test(value)?Number(value.replace(',','.')):NaN;
 const from=parse(match[2]),to=range?parse(match[3]):from;
 const rest=(left+' '+right).trim();
 return {from,to,range,rest,invalid:!(from>0 && to>=from) ||
         /(?:^|[\s(])\d+[.,]?\s*$/.test(left) || /\d\s*(?:тонн(?:а|ы|у)?|тн|т)(?=$|[\s).,;:/])/i.test(rest)};
};
const titleTonnes=new Map();
const compatible=(item,wanted)=>item && !item.invalid &&
 (wanted.range ? item.range && item.from===wanted.from && item.to===wanted.to :
   item.from<=wanted.from && item.to>=wanted.to);
const byTitle=title=>{
 if(!titleTonnes.has(title))titleTonnes.set(title,readCapacity(title));
 return titleTonnes.get(title);
};
function show(){
 box.replaceChildren();
 const pax=q.hasAttribute('data-pax-search');
 const tonnes=pax ? null : readCapacity(q.value);
 if(!pax && (tonnes?.invalid || (!tonnes && /\d[\s.,–—-]*(?:тонн(?:а|ы|у)?|тн|т)(?=$|[\s).,;:/])/i.test(q.value) && /(?:^|[\s(])[-.,\d]/.test(q.value)))){
   status.textContent='Укажите грузоподъёмность, например 25 т или 3,2 т.';return;
 }
 const query=tonnes ? clean(tonnes.rest+' '+tonnes.from+' т') : clean(q.value);
 const paxQuery=clean(q.value).replace(/(6750) +(де|дп|de|dp)(?= |$)/g,'$1$2');
 const words=brandModels ? query.split(' ').filter(Boolean) : pax?paxQuery.split(' ').filter(w=>w.length>1).map(w=>/[0-9]/.test(w)?w:terms(w)[0]):terms(tonnes?tonnes.rest:query);
 if(!words.length && !tonnes){status.textContent='';return}
 if(!window.landings81)return;
 // Separate short makes such as МАЗ from КамАЗ. Preserve partial model searches.
 let hits=window.landings81.filter(([url,title,kind,aliases])=>{
   if(brandModels && !brandModels.has(url))return false;
   if(pax && (kind!=='bus' || url===location.pathname.replace(/.*?(?=\/home\/)/,'') || !url.startsWith('/home/lizing-dlya-chastnyh-lits-i-biznesa/')))return false;
   const text=clean(aliases ? title+' '+aliases : title);
   return words.every(word=>wordsAtStart.has(word) ? wordsAtStart.get(word).test(text) : text.includes(word));
 });
 if(!pax){
   const own=location.pathname.replace(/.*?(?=\/home\/)/,'');
   if(hits.some(row=>row[0]===own)){
     hits=hits.filter(row=>row[0]!==own);
     if(!hits.length){status.textContent='Этот раздел уже открыт. Выберите вариант ниже.';return}
   }
 }
 // Сначала точный раздел или модель. «25 т» — это грузоподъёмность, а не часть индекса 250.
 const search=query;
 const key=s=>terms(s).filter(w=>w!=='лизинг' && w!=='тонн').sort().join(' ');
 const exact=key(search);
 let rangeOnly=false;
 if(tonnes){
   hits=hits.filter(row=>compatible(byTitle(row[1]),tonnes));
   if(!tonnes.range){
     const exactHits=hits.filter(row=>!byTitle(row[1]).range);
     if(exactHits.length)hits=exactHits;
     else rangeOnly=hits.length>0;
   }
 }
 const priority=([url,title,,aliases])=>{
   const name=clean(title);
   if(name===search || name===search+' в лизинг')return -6;
   if(exact && key(name)===exact)return -5;
   if(aliases && clean(aliases)===search)return -4;
   const item=name.replace(/ в лизинг$/,'');
   if(exact==='автомобил' && item==='легковые автомобили')return -3;
   if(tonnes)return item.split(' ').length;
   if(!pax && !/\d/.test(search) && words.length===1 && item.split(' ').length<=2 &&
       !/\d/.test(item) && terms(item).includes(exact))return -2;
   if(name.startsWith(search))return 0;
   if(aliases && clean(aliases).startsWith(search))return 1;
   return url.startsWith('/home/company/partners_dealers/')?3:2;
 };
 if(hits.length>1){
   const scores=new Map(hits.map(row=>[row,priority(row)]));
   hits.sort((a,b)=>scores.get(a)-scores.get(b));
 }
 status.textContent=brandModels && !hits.length ? 'Такой модели нет в списке. Проверьте название или оставьте заявку.' : rangeOnly?'Точного совпадения нет. Посмотрите раздел с подходящим диапазоном грузоподъёмности.':hits.length>8?'Первые 8 из '+hits.length+'. Уточните запрос.':hits.length?'Найдено вариантов — '+hits.length:tonnes?'Точного совпадения по грузоподъёмности нет. Попробуйте поиск по марке или модели.':pax?'Попробуйте другую марку или часть номера модели. Ниже можно выбрать тип рейса.':'Попробуйте указать только марку или тип имущества.';
 const visible=hits.slice(0,8);
 const distinct=visible.length<3 || new Set(visible.map(row=>row[2])).size>1;
 const audience=document.querySelector('.catalogue-audience');
 // Only an explicit selection applies. The neutral catalogue also shows personal categories.
 const scope=audience ? (location.hash==='#for-business'?'business':location.hash==='#for-self'?'personal':'') :
  customer?.value==='Юридическое лицо или ИП' ? 'business' : customer?.value==='Физическое лицо' ? 'personal' : '';
 for(const [url,title,icon,,dual] of visible){
 const a=document.createElement('a');a.href=url.startsWith("/")?"/avangard-home-preview"+url:url;
 if(scope && dual===1 && a.origin===location.origin){
   const dest=new URL(a.href);
   dest.searchParams.set('scope',scope);
   a.href=dest.href;
 }
 if(distinct && icon){
   const img=new Image(20,20);img.alt='';img.src='/avangard-home-preview/assets/al81/web/'+icon+'.svg';a.append(img);
 }else a.className='land-text';
 const label=document.createElement('span');label.textContent=(tonnes && byTitle(title).range?'Раздел по диапазону. ':'')+title;
 a.append(label);box.append(a);
 }
 if(!pending?.list)restoreFocus();
}
let loaded=false;
function init(){
 if(loaded)return;loaded=true;
 const script=document.createElement('script');script.src='/avangard-home-preview/landings-index.js?v=10edc48398d9';script.onload=()=>{show();if(pending?.list)restoreFocus()};
 script.onerror=()=>{loaded=false;if(pending?.list)restoreFocus();status.textContent='Выберите направление в списке ниже.'};
 document.head.append(script)
}
// Only the current catalogue entry owns the return position, never an application.
const stateKey='avCatalogueReturn';
let pending=null;
function remember(value){
 try{
   const state={...history.state};
   if(value)state[stateKey]=value;
   else delete state[stateKey];
   history.replaceState(state,'');
 }catch{/* Ordinary link navigation still works without history access. */}
}
// Preserve the catalogue entry only. A list return should also work without a search.
const gridSelector='main .land-list .land-grid a[href]';
const groups=[...document.querySelectorAll('main .land-list details')].filter(d=>d.querySelector('.land-grid'));
const expanded=()=>groups.flatMap((d,index)=>d.open?[index]:[]);
document.addEventListener('click',event=>{
 const link=event.target.closest('a[href]');
 if(!link || event.defaultPrevented || event.button!==0 || event.ctrlKey || event.metaKey ||
    event.altKey || event.shiftKey || link.target==='_blank' || link.origin!==location.origin)return;
 const list=link.matches(gridSelector);
 if(!list && !box.contains(link))return;
 if(link.pathname===location.pathname && link.search===location.search)return;
 remember({query:q.value,href:link.getAttribute('href'),list,open:expanded(),
           y:link.getBoundingClientRect().top,atTop:window.scrollY<1,hash:location.hash});
});
function restoreFocus(){
 const item=pending;
 if(!item)return;
 const links=item.list ? document.querySelectorAll(gridSelector) : box.children;
 const match=[...links].find(a=>a.getAttribute('href')===item.href && a.getClientRects().length);
 const layoutReady=document.fonts ? document.fonts.ready : Promise.resolve();
 layoutReady.then(()=>requestAnimationFrame(()=>{
   if(item!==pending || item.query!==q.value || location.hash!==item.hash)return;
   pending=null;
   if(document.activeElement!==document.body && document.activeElement!==match &&
      document.activeElement!==q)return;
   const target=match||q;
   target.focus({preventScroll:true});
   const rect=target.getBoundingClientRect();
   const y=Math.max(Math.min(144,innerHeight/3), Math.min(item.y,innerHeight-rect.height-96));
   if(item.atTop && rect.top+window.scrollY+rect.height<=innerHeight-72)
     window.scrollTo({top:0,behavior:'instant'});
   else window.scrollBy({top:rect.top-y,behavior:'instant'});
 }));
}
window.addEventListener('pageshow',()=>{
 const item=history.state?.[stateKey];
 if(!item || item.hash!==location.hash || typeof item.query!=='string' ||
    (!item.list && !item.query.trim()) || !Number.isFinite(item.y))return;
 remember(null);
 if(Array.isArray(item.open))groups.forEach((group,i)=>{group.open=item.open.includes(i)});
 pending=item;
 q.value=item.query;
 if(!item.query.trim())restoreFocus();
 else if(window.landings81){show();if(item.list)restoreFocus()}
 else init();
});
function cancelRestore(){pending=null}
for(const type of ['pointerdown','keydown','wheel','pagehide','hashchange'])
 window.addEventListener(type,cancelRestore,{passive:true});
customer?.addEventListener('change',()=>{if(q.value.trim() && window.landings81)show()});
if(document.querySelector('.catalogue-audience')){
 window.addEventListener('hashchange',()=>{if(q.value.trim() && window.landings81)show()});
}
q.addEventListener('focus',init);
q.addEventListener('input',()=>{cancelRestore();init();show()});
})();