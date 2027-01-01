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


function markCatalogueLink(a) {
 if(a.origin!==location.origin)return;
 const path=a.pathname.replace(/^\/avangard-home-preview\//,'/');
 const parts=path.split('/');
 if(!path.startsWith('/home/lizing-dlya-chastnyh-lits-i-biznesa/') || !['legkovye-avtomobili-v-lizing','gruzovye-avto-v-lizing'].includes(parts[3]) || ![6,7].includes(parts.length))return;
 const slug=parts[4];
 // A mixed make directory can also contain a separate wordmark-only brand.
 if(["/home/lizing-dlya-chastnyh-lits-i-biznesa/legkovye-avtomobili-v-lizing/avtomobili-audi-v-lizing/audi-e5-sportback-v-lizing/"].includes(path))return;
 if(!Object.hasOwn(markCatalogueLink.files,slug))return;
 const src=markCatalogueLink.files[slug];
 const face=document.createElement('i'),inner=document.createElement('i'),picture=new Image(48,32);
 face.className='av-face '+(a.dataset.av21==='vw'?'av-row':'av-mixed');
 face.setAttribute('aria-hidden','true');
 face.dataset.face=src.split('.')[0];
 picture.alt=''; picture.decoding='async'; picture.src='/avangard-home-preview/marques-81/'+src;
 inner.append(picture);face.append(inner);
 if(a.dataset.av21!=='vw'){
   const mark=a.querySelector(':scope > img');
   if(mark?.src.endsWith('/201.svg'))mark.remove();
   else if(mark)a.append(mark);
   a.classList.add('av-hit-mark');
 }
 a.prepend(face);
}
markCatalogueLink.files={"avtomobili-changan-v-lizing":"changan.png","avtomobili-deepal-v-lizing":"deepal.png","avtomobili-tesla-v-lizing":"tesla.png","avtomobili-voyah-v-lizing":"voyah.png","avtomobili-byd-v-lizing":"byd.png","avtomobili-subaru-v-lizing":"subaru.png","avtomobili-maz-v-lizing":"maz.png","avtomobili-lamborghini-v-lizing":"lamborghini.png","avtomobili-mercedes-benz-v-lizing":"mercedes-benz.png","avtomobili-xiaomi-v-lizing":"xiaomi.png","avtomobili-arcfox-v-lizing":"arcfox.png","avtomobili-porsche-v-lizing":"porsche.png","lada-v-lizing":"lada.png","gazel-v-lizing":"gaz.png","avtomobili-bmw-v-lizing":"bmw.png","avtomobili-gac-v-lizing":"gac.png","avtomobili-gmc-v-lizing":"gmc.png","avtomobili-hyundai-v-lizing":"hyundai.png","avtomobili-lada-vaz-v-lizing":"lada.png","avtomobili-li-auto-v-lizing":"li-auto.png","avtomobili-volkswagen-v-lizing":"volkswagen.png","avtomobili-avatr-v-lizing":"avatr.png","avtomobili-belgee-v-lizing":"belgee.svg","avtomobili-chrysler-v-lizing":"chrysler.png","avtomobili-geely-v-lizing":"geely.png","lynk-co-v-lizing":"lynk-and-co.png","avtomobili-nissan-v-lizing":"nissan.png","avtomobili-smart-v-lizing":"smart.png","avtomobili-ssangyong-v-lizing":"ssangyong.png","avtomobili-volvo-v-lizing":"volvo.png","avtomobili-xpeng-v-lizing":"xpeng.png","avtomobili-gaz-v-lizing":"gaz.png","avtomobili-acura-v-lizing":"acura.png","avtomobili-aito-v-lizing":"aito.png","avtomobili-alfa-romeo-v-lizing":"alfa-romeo.png","avtomobili-audi-v-lizing":"audi.png","avtomobili-baic-v-lizing":"baic-motor.png","avtomobili-baw-v-lizing":"baw.svg","avtomobili-baojun-v-lizing":"baojun.png","avtomobili-bentley-v-lizing":"bentley.png","avtomobili-buick-v-lizing":"buick.png","avtomobili-cadillac-v-lizing":"cadillac.png","avtomobili-chery-v-lizing":"chery.png","avtomobili-chevrolet-v-lizing":"chevrolet.png","avtomobili-citroen-v-lizing":"citroen.png","avtomobili-cupra-v-lizing":"cupra.png","avtomobili-ds-v-lizing":"ds.png","avtomobili-dacia-v-lizing":"dacia.png","avtomobili-denza-v-lizing":"denza.png","avtomobili-dodge-v-lizing":"dodge.png","avtomobili-exeed-v-lizing":"exeed.png","avtomobili-fangchengbao-v-lizing":"fangchengbao.png","avtomobili-fiat-v-lizing":"fiat.png","avtomobili-ford-v-lizing":"ford.png","avtomobili-genesis-v-lizing":"genesis.png","avtomobili-great-wall-v-lizing":"great-wall.png","avtomobili-haima-v-lizing":"haima.png","avtomobili-haval-v-lizing":"haval.png","avtomobili-hiphi-v-lizing":"hiphi.png","avtomobili-honda-v-lizing":"honda.png","avtomobili-hongqi-v-lizing":"hongqi.png","avtomobili-huawei-v-lizing":"huawei.png","avtomobili-im-motors-v-lizing":"im.png","im-v-lizing":"im.png","avtomobili-infiniti-v-lizing":"infiniti.png","avtomobili-iveco-v-lizing":"iveco.png","avtomobili-jac-v-lizing":"jac.png","avtomobili-jaguar-v-lizing":"jaguar.png","avtomobili-jeep-v-lizing":"jeep.png","avtomobili-jetour-v-lizing":"jetour.png","avtomobili-kaiyi-v-lizing":"kaiyi.png","avtomobili-kia-v-lizing":"kia.png","avtomobili-land-rover-v-lizing":"land-rover.png","avtomobili-leapmotor-v-lizing":"leapmotor.png","avtomobili-leopard-v-lizing":"fangchengbao.png","avtomobili-lexus-v-lizing":"lexus.png","avtomobili-lifan-v-lizing":"lifan.png","avtomobili-lincoln-v-lizing":"lincoln.png","avtomobili-livan-v-lizing":"livan.png","avtomobili-lotus-v-lizing":"lotus.png","avtomobili-man-v-lizing":"man.png","avtomobili-mg-v-lizing":"mg.png","avtomobili-mhero-v-lizing":"mhero.png","m-hero-v-lizing":"mhero.png","avtomobili-mini-v-lizing":"mini.png","avtomobili-maextro-v-lizing":"maextro.png","avtomobili-maserati-v-lizing":"maserati.png","avtomobili-maxus-v-lizing":"maxus.png","avtomobili-mazda-v-lizing":"mazda.png","avtomobili-mitsubishi-v-lizing":"mitsubishi.png","avtomobili-nio-v-lizing":"nio.png","avtomobili-omoda-v-lizing":"omoda.png","avtomobili-opel-v-lizing":"opel.png","avtomobili-ora-v-lizing":"ora.png","avtomobili-peugeot-v-lizing":"peugeot.png","avtomobili-polestar-v-lizing":"polestar.png","avtomobili-ram-v-lizing":"ram.png","avtomobili-renault-v-lizing":"renault.png","reno-v-lizing-v-lizing":"renault.png","avtomobili-roewe-v-lizing":"roewe.png","avtomobili-rox-v-lizing":"rox.png","avtomobili-seat-v-lizing":"seat.png","avtomobili-seres-v-lizing":"seres.svg","avtomobili-saipa-v-lizing":"saipa.png","avtomobili-shenlan-v-lizing":"deepal.png","avtomobili-sollers-v-lizing":"sollers.png","avtomobili-stelato-v-lizing":"stelato.png","avtomobili-suzuki-v-lizing":"suzuki.png","avtomobili-tank-v-lizing":"tank.png","avtomobili-toyota-v-lizing":"toyota.png","avtomobili-venucia-v-lizing":"venucia.png","avtomobili-weltmeister-v-lizing":"weltmeister.png","avtomobili-wuling-v-lizing":"wuling.png","avtomobili-zeekr-v-lizing":"zeekr.png","avtomobili-zotye-v-lizing":"zotye.png","avtomobili-skoda-v-lizing":"skoda.png","avtomobili-gazel-v-lizing":"gaz.png","bmv-v-lizing":"bmw.png","avtomobil-ford-v-lizing":"ford.png","henday-v-lizing":"hyundai.png","kia-v-lizing":"kia.png","toyota-v-lizing":"toyota.png","folksvagen-v-lizing":"volkswagen.png","shkoda-v-lizing":"skoda.png","gruzovaya-tehnika-shacman-v-lizing":"shacman.png"};
function av21Choice(anchor,brand) {
  const path=anchor.pathname.replace(/^\/avangard-home-preview\//,'/');
  const values=av21Choice.byPath[path];
  if(!values || anchor.origin!==location.origin || anchor.querySelector('img')) return false;
  const [name,sub,first,second,last]=values;
  const desc=last ? sub+' '+first+'. '+second+' '+last+'.' : [sub,first,second].filter(Boolean).join('. ');
  anchor.dataset.av21=last?'crane':'vw';
  anchor.setAttribute('aria-label',anchor.textContent.trim());
  anchor.setAttribute('aria-description',desc.replace(/\.\./g,'.'));
  anchor.replaceChildren();
  values.forEach((value,i)=>{
    if(!value)return;
    const cell=document.createElement('span');
    cell.className='av21-'+i;
    if (i===0 && !last && !brand) {
      const make=document.createElement('span');
      make.className='av21-make';
      make.textContent='Volkswagen ';
      cell.append(make, name);
    } else cell.textContent=value;
    anchor.append(cell);
  });
  return true;
}
av21Choice.byPath={"/home/lizing-dlya-chastnyh-lits-i-biznesa/legkovye-avtomobili-v-lizing/avtomobili-volkswagen-v-lizing/volkswagen-golf-alltrack-v-lizing/":["Golf Alltrack","Пример 2020 г.","Полный привод","Клиренс выше",""],"/home/lizing-dlya-chastnyh-lits-i-biznesa/legkovye-avtomobili-v-lizing/avtomobili-volkswagen-v-lizing/volkswagen-golf-gtd-v-lizing/":["Golf GTD","Пример 2020 г.","Дизель","200 л. с.",""],"/home/lizing-dlya-chastnyh-lits-i-biznesa/legkovye-avtomobili-v-lizing/avtomobili-volkswagen-v-lizing/volkswagen-golf-gti-v-lizing/":["Golf GTI","Пример 2020 г.","Бензин","245 л. с.",""],"/home/lizing-dlya-chastnyh-lits-i-biznesa/legkovye-avtomobili-v-lizing/avtomobili-volkswagen-v-lizing/volkswagen-golf-r-v-lizing/":["Golf R","Пример 2020 г.","Полный привод","320 л. с.",""],"/home/lizing-dlya-chastnyh-lits-i-biznesa/legkovye-avtomobili-v-lizing/avtomobili-volkswagen-v-lizing/volkswagen-golf-sportsvan-v-lizing/":["Golf Sportsvan","Пример 2017 г.","Задний ряд","Сдвиг до 18 см",""],"/home/lizing-dlya-chastnyh-lits-i-biznesa/legkovye-avtomobili-v-lizing/avtomobili-volkswagen-v-lizing/volkswagen-golf-v-lizing/":["Golf","","Расчёт без выбора версии","",""],"/home/lizing-dlya-chastnyh-lits-i-biznesa/avtokran-sany-stc250t5-v-lizing/":["SANY STC250T5","Макс. груз","25 т","Стрела","41 м"],"/home/lizing-dlya-chastnyh-lits-i-biznesa/avtokran-sany-stc300t5-v-lizing/":["SANY STC300T5","Макс. груз","30 т","Стрела","43 м"]};
const group=q.closest('.vm-find');
const status=group?.querySelector(':scope > [role=status]')||q.nextElementSibling;
const box=group?.querySelector(':scope > .vm-grid')||status.nextElementSibling;
const brandModels=q.hasAttribute('data-brand-models')
  ? new Set([...document.querySelectorAll('main .vm-series a[id^="model-"][href],main:not(:has(.vm-series)) .land-list a[id^="model-"][href]')].map(a=>new URL(a.href).pathname.replace(/.*?(?=\/home\/)/,'')))
  : null;
// Render the same information, including the powertrain, in a filtered row.
const modelView=brandModels && new Map([...document.querySelectorAll('main .vm-series a[id^="model-"][href],main:not(:has(.vm-series)) .land-list a[id^="model-"][href]')].map(a=>[new URL(a.href).pathname.replace(/.*?(?=\/home\/)/,''),a]));
const customer=document.querySelector('main [data-catalogue-choice] select[name="audience"]');
const clean=s=>s.toLowerCase().replace(/[éë]|e[\u0301\u0308]/g,'e').replace(/ё/g,'е').replace(/[^а-яa-z0-9]+/g,' ').trim();
// Ищем короткие названия по границе слова. «Дача» и «выдача» ведут к разным товарам.
// Treat the specification letter as part of the BMW model code, never as a match in the make.
const familyAliases = {"дискавери спорт": "discovery sport", "паджеро спорт": "pajero sport", "гранд чероки": "grand cherokee", "дискавери": "discovery", "гольф гти": "golf gti", "гольф гтд": "golf gtd", "форестер": "forester", "гольф гт": "golf gt", "паджеро": "pajero", "гольф р": "golf r", "тигуан": "tiguan", "пассат": "passat", "чероки": "cherokee", "гольф": "golf"};
const modelBrands = {"фольксваген": "volkswagen", "фольцваген": "volkswagen", "vw": "volkswagen", "мицубиси": "mitsubishi", "митсубиси": "mitsubishi", "джип": "jeep", "ленд ровер": "land rover", "лэнд ровер": "land rover", "субару": "subaru"};
const exactModelNames = {"поло": "polo", "поло седан": "polo sedan", "поло sedan": "polo sedan", "polo седан": "polo sedan", "пассат сша": "passat usa", "лавида": "lavida", "лавида xr": "lavida xr", "транспортер": "transporter", "роуг спорт": "rogue sport", "рог спорт": "rogue sport", "роуг": "rogue", "фьюжн сша": "fusion usa", "фьюжн": "fusion", "версо": "verso", "ниссан ноут": "nissan note"};
const vanAndModelQueries = {"daily грузовая":"daily cargo","daily грузовой":"daily cargo","daily грузовой фургон":"daily cargo","daily карго":"daily cargo","daily пасс":"daily passenger","daily пассажирская":"daily passenger","daily пассажирский":"daily passenger","daily пассажирский фургон":"daily passenger","daily фургон":"daily cargo","doblo грузовой":"doblo cargo","doblo карго":"doblo cargo","doblo фургон":"doblo cargo","ducato грузовая":"ducato cargo","ducato грузовой":"ducato cargo","ducato грузовой фургон":"ducato cargo","ducato карго":"ducato cargo","ducato пасс":"ducato passenger","ducato пассажирская":"ducato passenger","ducato пассажирский":"ducato passenger","ducato пассажирский фургон":"ducato passenger","ducato фургон":"ducato cargo","fiat doblo грузовой":"fiat doblo cargo","fiat doblo карго":"fiat doblo cargo","fiat doblo фургон":"doblo cargo","fiat ducato грузовая":"fiat ducato cargo","fiat ducato грузовой":"fiat ducato cargo","fiat ducato грузовой фургон":"fiat ducato cargo","fiat ducato карго":"fiat ducato cargo","fiat ducato пасс":"fiat ducato passenger","fiat ducato пассажирская":"fiat ducato passenger","fiat ducato пассажирский":"fiat ducato passenger","fiat ducato пассажирский фургон":"fiat ducato passenger","fiat ducato фургон":"ducato cargo","fiat добло":"fiat doblo","fiat добло cargo":"fiat doblo cargo","fiat добло crew cab":"fiat doblo crew cab","fiat добло грузовой":"fiat doblo cargo","fiat добло карго":"fiat doblo cargo","fiat добло фургон":"doblo cargo","fiat дукато":"fiat ducato","fiat дукато cargo":"fiat ducato cargo","fiat дукато passenger":"fiat ducato passenger","fiat дукато грузовая":"fiat ducato cargo","fiat дукато грузовой":"fiat ducato cargo","fiat дукато грузовой фургон":"fiat ducato cargo","fiat дукато карго":"fiat ducato cargo","fiat дукато пасс":"fiat ducato passenger","fiat дукато пассажирская":"fiat ducato passenger","fiat дукато пассажирский":"fiat ducato passenger","fiat дукато пассажирский фургон":"fiat ducato passenger","fiat дукато фургон":"ducato cargo","fiat таленто":"fiat talento","fiat типо":"fiat tipo","fidato грузовая":"fidato cargo","fidato грузовой":"fidato cargo","fidato грузовой фургон":"fidato cargo","fidato карго":"fidato cargo","fidato пасс":"fidato passenger","fidato пассажирская":"fidato passenger","fidato пассажирский":"fidato passenger","fidato пассажирский фургон":"fidato passenger","fidato фургон":"fidato cargo","focus а":"focus active","focus ак":"focus active","focus акт":"focus active","focus акти":"focus active","focus актив":"focus active","ford focus а":"focus active","ford focus ак":"focus active","ford focus акт":"focus active","ford focus акти":"focus active","ford focus актив":"ford focus active","ford фокус":"ford focus","ford фокус active":"ford focus active","ford фокус а":"focus active","ford фокус ак":"focus active","ford фокус акт":"focus active","ford фокус акти":"focus active","ford фокус актив":"ford focus active","ibiza купра":"ibiza cupra","iveco daily грузовая":"iveco daily cargo","iveco daily грузовой":"iveco daily cargo","iveco daily грузовой фургон":"iveco daily cargo","iveco daily карго":"iveco daily cargo","iveco daily пасс":"iveco daily passenger","iveco daily пассажирская":"iveco daily passenger","iveco daily пассажирский":"iveco daily passenger","iveco daily пассажирский фургон":"iveco daily passenger","iveco daily фургон":"daily cargo","iveco fidato грузовая":"iveco fidato cargo","iveco fidato грузовой":"iveco fidato cargo","iveco fidato грузовой фургон":"iveco fidato cargo","iveco fidato карго":"iveco fidato cargo","iveco fidato пасс":"iveco fidato passenger","iveco fidato пассажирская":"iveco fidato passenger","iveco fidato пассажирский":"iveco fidato passenger","iveco fidato пассажирский фургон":"iveco fidato passenger","iveco fidato фургон":"fidato cargo","iveco turbo дейли":"iveco turbo daily","iveco дейли":"iveco daily","iveco дейли cargo":"iveco daily cargo","iveco дейли passenger":"iveco daily passenger","iveco дейли грузовая":"iveco daily cargo","iveco дейли грузовой":"iveco daily cargo","iveco дейли грузовой фургон":"iveco daily cargo","iveco дейли карго":"iveco daily cargo","iveco дейли пасс":"iveco daily passenger","iveco дейли пассажирская":"iveco daily passenger","iveco дейли пассажирский":"iveco daily passenger","iveco дейли пассажирский фургон":"iveco daily passenger","iveco дейли фургон":"daily cargo","iveco дэйли":"iveco daily","iveco дэйли cargo":"iveco daily cargo","iveco дэйли passenger":"iveco daily passenger","iveco дэйли грузовая":"iveco daily cargo","iveco дэйли грузовой":"iveco daily cargo","iveco дэйли грузовой фургон":"iveco daily cargo","iveco дэйли карго":"iveco daily cargo","iveco дэйли пасс":"iveco daily passenger","iveco дэйли пассажирская":"iveco daily passenger","iveco дэйли пассажирский":"iveco daily passenger","iveco дэйли пассажирский фургон":"iveco daily passenger","iveco дэйли фургон":"daily cargo","iveco турбо daily":"iveco turbo daily","iveco турбо дейли":"iveco turbo daily","iveco турбо дэйли":"iveco turbo daily","iveco фидато":"iveco fidato","iveco фидато cargo":"iveco fidato cargo","iveco фидато passenger":"iveco fidato passenger","iveco фидато грузовая":"iveco fidato cargo","iveco фидато грузовой":"iveco fidato cargo","iveco фидато грузовой фургон":"iveco fidato cargo","iveco фидато карго":"iveco fidato cargo","iveco фидато пасс":"iveco fidato passenger","iveco фидато пассажирская":"iveco fidato passenger","iveco фидато пассажирский":"iveco fidato passenger","iveco фидато пассажирский фургон":"iveco fidato passenger","iveco фидато фургон":"fidato cargo","proace в":"proace verso","proace ве":"proace verso","proace вер":"proace verso","proace верс":"proace verso","proace версо":"proace verso","seat ibiza купра":"ibiza cupra","seat алтеа":"altea","seat алтеа xl":"altea xl","seat алтеа хл":"altea xl","seat альтеа":"altea","seat альтеа xl":"altea xl","seat альтеа хл":"altea xl","seat ибиза":"ibiza","seat ибиза cupra":"ibiza cupra","seat ибиза купра":"ibiza cupra","seat ибица":"ibiza","seat ибица cupra":"ibiza cupra","seat ибица купра":"ibiza cupra","seat толедо":"toledo","toyota proace в":"proace verso","toyota proace ве":"proace verso","toyota proace вер":"proace verso","toyota proace верс":"proace verso","toyota proace версо":"toyota proace verso","toyota аурис":"toyota auris","toyota про эйс":"toyota proace","toyota про эйс в":"proace verso","toyota про эйс ве":"proace verso","toyota про эйс вер":"proace verso","toyota про эйс верс":"proace verso","toyota про эйс версо":"toyota proace verso","toyota про эйс сити":"toyota proace city","toyota проейс в":"proace verso","toyota проейс ве":"proace verso","toyota проейс вер":"proace verso","toyota проейс верс":"proace verso","toyota проейс версо":"proace verso","toyota проейс сити":"proace city","toyota проэйс":"toyota proace","toyota проэйс verso":"toyota proace verso","toyota проэйс в":"proace verso","toyota проэйс ве":"proace verso","toyota проэйс вер":"proace verso","toyota проэйс верс":"proace verso","toyota проэйс версо":"toyota proace verso","toyota проэйс сити":"toyota proace city","toyota ярис":"yaris","toyota ярис кросс":"yaris cross","turbo дейли":"turbo daily","алтеа":"altea","алтеа xl":"altea xl","алтеа хл":"altea xl","альтеа":"altea","альтеа xl":"altea xl","альтеа хл":"altea xl","аурис":"auris","дейли":"daily","дейли cargo":"daily cargo","дейли passenger":"daily passenger","дейли грузовая":"daily cargo","дейли грузовой":"daily cargo","дейли грузовой фургон":"daily cargo","дейли карго":"daily cargo","дейли пасс":"daily passenger","дейли пассажирская":"daily passenger","дейли пассажирский":"daily passenger","дейли пассажирский фургон":"daily passenger","дейли фургон":"daily cargo","добло":"doblo","добло cargo":"doblo cargo","добло crew cab":"doblo crew cab","добло грузовой":"doblo cargo","добло карго":"doblo cargo","добло фургон":"doblo cargo","дукато":"ducato","дукато cargo":"ducato cargo","дукато passenger":"ducato passenger","дукато грузовая":"ducato cargo","дукато грузовой":"ducato cargo","дукато грузовой фургон":"ducato cargo","дукато карго":"ducato cargo","дукато пасс":"ducato passenger","дукато пассажирская":"ducato passenger","дукато пассажирский":"ducato passenger","дукато пассажирский фургон":"ducato passenger","дукато фургон":"ducato cargo","дэйли":"daily","дэйли cargo":"daily cargo","дэйли passenger":"daily passenger","дэйли грузовая":"daily cargo","дэйли грузовой":"daily cargo","дэйли грузовой фургон":"daily cargo","дэйли карго":"daily cargo","дэйли пасс":"daily passenger","дэйли пассажирская":"daily passenger","дэйли пассажирский":"daily passenger","дэйли пассажирский фургон":"daily passenger","дэйли фургон":"daily cargo","ибиза":"ibiza","ибиза cupra":"ibiza cupra","ибиза купра":"ibiza cupra","ибица":"ibiza","ибица cupra":"ibiza cupra","ибица купра":"ibiza cupra","ивеко":"iveco","ивеко daily":"iveco daily","ивеко daily cargo":"iveco daily cargo","ивеко daily passenger":"iveco daily passenger","ивеко daily грузовая":"iveco daily cargo","ивеко daily грузовой":"iveco daily cargo","ивеко daily грузовой фургон":"iveco daily cargo","ивеко daily карго":"iveco daily cargo","ивеко daily пасс":"iveco daily passenger","ивеко daily пассажирская":"iveco daily passenger","ивеко daily пассажирский":"iveco daily passenger","ивеко daily пассажирский фургон":"iveco daily passenger","ивеко daily фургон":"daily cargo","ивеко fidato":"iveco fidato","ивеко fidato cargo":"iveco fidato cargo","ивеко fidato passenger":"iveco fidato passenger","ивеко fidato грузовая":"iveco fidato cargo","ивеко fidato грузовой":"iveco fidato cargo","ивеко fidato грузовой фургон":"iveco fidato cargo","ивеко fidato карго":"iveco fidato cargo","ивеко fidato пасс":"iveco fidato passenger","ивеко fidato пассажирская":"iveco fidato passenger","ивеко fidato пассажирский":"iveco fidato passenger","ивеко fidato пассажирский фургон":"iveco fidato passenger","ивеко fidato фургон":"fidato cargo","ивеко turbo daily":"iveco turbo daily","ивеко turbo дейли":"iveco turbo daily","ивеко дейли":"iveco daily","ивеко дейли cargo":"iveco daily cargo","ивеко дейли passenger":"iveco daily passenger","ивеко дейли грузовая":"iveco daily cargo","ивеко дейли грузовой":"iveco daily cargo","ивеко дейли грузовой фургон":"iveco daily cargo","ивеко дейли карго":"iveco daily cargo","ивеко дейли пасс":"iveco daily passenger","ивеко дейли пассажирская":"iveco daily passenger","ивеко дейли пассажирский":"iveco daily passenger","ивеко дейли пассажирский фургон":"iveco daily passenger","ивеко дейли фургон":"daily cargo","ивеко дэйли":"iveco daily","ивеко дэйли cargo":"iveco daily cargo","ивеко дэйли passenger":"iveco daily passenger","ивеко дэйли грузовая":"iveco daily cargo","ивеко дэйли грузовой":"iveco daily cargo","ивеко дэйли грузовой фургон":"iveco daily cargo","ивеко дэйли карго":"iveco daily cargo","ивеко дэйли пасс":"iveco daily passenger","ивеко дэйли пассажирская":"iveco daily passenger","ивеко дэйли пассажирский":"iveco daily passenger","ивеко дэйли пассажирский фургон":"iveco daily passenger","ивеко дэйли фургон":"daily cargo","ивеко турбо daily":"iveco turbo daily","ивеко турбо дейли":"iveco turbo daily","ивеко турбо дэйли":"iveco turbo daily","ивеко фидато":"iveco fidato","ивеко фидато cargo":"iveco fidato cargo","ивеко фидато passenger":"iveco fidato passenger","ивеко фидато грузовая":"iveco fidato cargo","ивеко фидато грузовой":"iveco fidato cargo","ивеко фидато грузовой фургон":"iveco fidato cargo","ивеко фидато карго":"iveco fidato cargo","ивеко фидато пасс":"iveco fidato passenger","ивеко фидато пассажирская":"iveco fidato passenger","ивеко фидато пассажирский":"iveco fidato passenger","ивеко фидато пассажирский фургон":"iveco fidato passenger","ивеко фидато фургон":"fidato cargo","про эйс":"proace","про эйс в":"proace verso","про эйс ве":"proace verso","про эйс вер":"proace verso","про эйс верс":"proace verso","про эйс версо":"proace verso","про эйс сити":"proace city","проейс в":"proace verso","проейс ве":"proace verso","проейс вер":"proace verso","проейс верс":"proace verso","проейс версо":"proace verso","проейс сити":"proace city","проэйс":"proace","проэйс verso":"proace verso","проэйс в":"proace verso","проэйс ве":"proace verso","проэйс вер":"proace verso","проэйс верс":"proace verso","проэйс версо":"proace verso","проэйс сити":"proace city","сеат ibiza купра":"ibiza cupra","сеат алтеа":"altea","сеат алтеа xl":"altea xl","сеат алтеа хл":"altea xl","сеат альтеа":"altea","сеат альтеа xl":"altea xl","сеат альтеа хл":"altea xl","сеат ибиза":"ibiza","сеат ибиза cupra":"ibiza cupra","сеат ибиза купра":"ibiza cupra","сеат ибица":"ibiza","сеат ибица cupra":"ibiza cupra","сеат ибица купра":"ibiza cupra","сеат толедо":"toledo","таленто":"talento","типо":"tipo","тойота auris":"toyota auris","тойота proace":"toyota proace","тойота proace city":"toyota proace city","тойота proace verso":"toyota proace verso","тойота proace в":"proace verso","тойота proace ве":"proace verso","тойота proace вер":"proace verso","тойота proace верс":"proace verso","тойота proace версо":"toyota proace verso","тойота аурис":"toyota auris","тойота про эйс":"toyota proace","тойота про эйс в":"proace verso","тойота про эйс ве":"proace verso","тойота про эйс вер":"proace verso","тойота про эйс верс":"proace verso","тойота про эйс версо":"toyota proace verso","тойота про эйс сити":"toyota proace city","тойота проейс в":"proace verso","тойота проейс ве":"proace verso","тойота проейс вер":"proace verso","тойота проейс верс":"proace verso","тойота проейс версо":"proace verso","тойота проейс сити":"proace city","тойота проэйс":"toyota proace","тойота проэйс verso":"toyota proace verso","тойота проэйс в":"proace verso","тойота проэйс ве":"proace verso","тойота проэйс вер":"proace verso","тойота проэйс верс":"proace verso","тойота проэйс версо":"toyota proace verso","тойота проэйс сити":"toyota proace city","тойота ярис":"yaris","тойота ярис кросс":"yaris cross","толедо":"toledo","турбо daily":"turbo daily","турбо дейли":"turbo daily","турбо дэйли":"turbo daily","фиат doblo":"fiat doblo","фиат doblo cargo":"fiat doblo cargo","фиат doblo crew cab":"fiat doblo crew cab","фиат doblo грузовой":"fiat doblo cargo","фиат doblo карго":"fiat doblo cargo","фиат doblo фургон":"doblo cargo","фиат ducato":"fiat ducato","фиат ducato cargo":"fiat ducato cargo","фиат ducato passenger":"fiat ducato passenger","фиат ducato грузовая":"fiat ducato cargo","фиат ducato грузовой":"fiat ducato cargo","фиат ducato грузовой фургон":"fiat ducato cargo","фиат ducato карго":"fiat ducato cargo","фиат ducato пасс":"fiat ducato passenger","фиат ducato пассажирская":"fiat ducato passenger","фиат ducato пассажирский":"fiat ducato passenger","фиат ducato пассажирский фургон":"fiat ducato passenger","фиат ducato фургон":"ducato cargo","фиат talento":"fiat talento","фиат tipo":"fiat tipo","фиат добло":"fiat doblo","фиат добло cargo":"fiat doblo cargo","фиат добло crew cab":"fiat doblo crew cab","фиат добло грузовой":"fiat doblo cargo","фиат добло карго":"fiat doblo cargo","фиат добло фургон":"doblo cargo","фиат дукато":"fiat ducato","фиат дукато cargo":"fiat ducato cargo","фиат дукато passenger":"fiat ducato passenger","фиат дукато грузовая":"fiat ducato cargo","фиат дукато грузовой":"fiat ducato cargo","фиат дукато грузовой фургон":"fiat ducato cargo","фиат дукато карго":"fiat ducato cargo","фиат дукато пасс":"fiat ducato passenger","фиат дукато пассажирская":"fiat ducato passenger","фиат дукато пассажирский":"fiat ducato passenger","фиат дукато пассажирский фургон":"fiat ducato passenger","фиат дукато фургон":"ducato cargo","фиат таленто":"fiat talento","фиат типо":"fiat tipo","фидато":"fidato","фидато cargo":"fidato cargo","фидато passenger":"fidato passenger","фидато грузовая":"fidato cargo","фидато грузовой":"fidato cargo","фидато грузовой фургон":"fidato cargo","фидато карго":"fidato cargo","фидато пасс":"fidato passenger","фидато пассажирская":"fidato passenger","фидато пассажирский":"fidato passenger","фидато пассажирский фургон":"fidato passenger","фидато фургон":"fidato cargo","фокус":"focus","фокус active":"focus active","фокус а":"focus active","фокус ак":"focus active","фокус акт":"focus active","фокус акти":"focus active","фокус актив":"focus active","форд focus":"ford focus","форд focus active":"ford focus active","форд focus а":"focus active","форд focus ак":"focus active","форд focus акт":"focus active","форд focus акти":"focus active","форд focus актив":"ford focus active","форд фокус":"ford focus","форд фокус active":"ford focus active","форд фокус а":"focus active","форд фокус ак":"focus active","форд фокус акт":"focus active","форд фокус акти":"focus active","форд фокус актив":"ford focus active","ярис":"yaris","ярис кросс":"yaris cross"};
// Match complete model names only. A version prefix is meaningful next to its own model.
// In both indices DS and Citroen have distinct records for 4 and 5.
function sobolVariant181(raw) {
  const name=raw.trim().toLowerCase().replace(/\s+/g,' ');
  if (/^(?:газ )?(?:соболь )?4 ?[хx×] ?4$/u.test(name))return ['газ соболь 4 4'];
  if (/^(?:газ )?соболь 2[.,]8$/u.test(name))return ['газ соболь 2 8'];
  if (/^(?:газ )?соболь (?:28|4 ?[хx×] ?2)$/u.test(name))return [];
  return null;
}
function specificModels(query) {
  if (/^(?:ford )?(?:equator|evos) (?:ev|hev|bev)$/.test(query)) return [query.startsWith('ford ') ? query : 'ford '+query];
  if(query==='mitsubishi м')return ['mitsubishi mirage','mitsubishi montero sport'];
  if(query==='bentley continental gt coupe')return ['bentley continental gt'];
  const match=query.match(/^(?:(citroen|ds automobiles) )?ds([45])$/);
  if(!match)return null;
  const [,make,digit]=match;
  const names=['ds '+digit,'citroen ds'+digit];
  return make?[names[make==='citroen'?1:0]]:names;
}
function vehicleName(text) {
  const ds=text.match(/^(?:(ситроен|citroen|ds automobiles) )?(?:ds|дс) ?([45])$/);
  if(ds)return (ds[1]==='ds automobiles'?'ds automobiles ':ds[1]?'citroen ':'')+'ds'+ds[2];
  if(/^ds automobiles [45]$/.test(text))return 'ds automobiles ds'+text.slice(-1);
  // Keep Volvo codes whole. «70 тонн» and equipment designations bypass this rule.
  const series=text.match(/^(?:(volvo|вольво) )?(v|в|ви|хс|xc|икс си) ?([0-9]{1,3})(?: (cross(?: country)?))?$/);
  if(series && (series[1] || series[3]==='70')){
    const [,make,stem,num,tail]=series;
    return 'volvo '+(['v','в','ви'].includes(stem)?'v':'xc')+num+(tail?' '+tail:'');
  }
  const coupe=text.replace(/^(?:бентли|bentley) /,'');
  const continental=coupe.match(/^(?:continental|континенталь)(?: (gt|гт|gtc|гтс)(?: ([а-яa-z]+))?)?$/);
  if(continental) {
    const [,trim,body]=continental;
    if(!body || ['кабриолет','convertible'].some(x=>x.startsWith(body)))
      return 'bentley continental gt'+(body || trim==='gtc' || trim==='гтс'?' convertible':'');
    if(body==='купе'||body==='coupe')return 'bentley continental gt coupe';
  }
  if(coupe==='кабриолет' && text!==coupe)return 'bentley continental gt convertible';
  if(/^бент[ае]йга$/.test(coupe))return 'bentley bentayga';
  if(/^флай?инг сп[уе]р$/.test(coupe))return 'bentley flying spur';
  const italian=text.replace(/^(?:альфа ромео|alfa romeo) /,'');
  if(italian==='джулия'||italian==='giulia')return 'alfa romeo giulia';
  if(/^(?:джул[ьи]етта|giulietta)$/.test(italian))return 'alfa romeo giulietta';
  const buick=text.replace(/^(?:бьюик|buick) /,'');
  if(buick==='каскада')return 'buick cascada';
  if(/^в[еэ]лит ?6$/.test(buick))return 'buick velite 6';
  const opel=text.replace(/^(?:опель|opel) /,'');
  const names={ампера:'ampera',антара:'antara',инсигния:'insignia',инсигниа:'insignia'};
  if(Object.hasOwn(names,opel))return 'opel '+names[opel];
  const lada = text.replace(/^(?:лада|lada|ваз|vaz) /, '');
  const honda = text.replace(/^(?:хонда|honda) /, '');
  const family = lada.replace(/^(?:нива|niva)(?= |$)/,'niva').replace(/ (?:нива|niva)$/,' niva');
  if (/^(?:нив|niv|niva)$/.test(family)) return 'lada niva';
  if (/^niva (2|21)$/.test(family)) return 'lada niva 21';
  if (/^niva 21[23]$/.test(family)) return 'lada '+family.slice(-3);
  if (/^niva /.test(family)) {
    const variant=family.slice(5);
    if(['легенд','legend'].some(x=>x.startsWith(variant)))return 'lada niva legend';
    if(['тревел','трэвел','travel'].some(x=>x.startsWith(variant)))return 'lada niva travel';
  }
  const cars={гранта:'granta','гранта седан':'granta sedan','гранта лифтбек':'granta liftback',ларгус:'largus','ларгус кросс':'largus cross',искра:'iskra'};
  if(Object.hasOwn(cars,lada))return 'lada '+cars[lada];
  if(/^(?:cr|hr|xr|ur) ?v$/.test(honda))return 'honda '+honda.slice(0,2)+' v';
  if(/^ср ?в$/.test(honda))return 'honda cr v';
  const yeCode=honda.match(/^(ye )?([sсpрп]) ?7$/);
  if(yeCode && (text!==honda || (typeof document!=='undefined' && document.getElementById?.('model-honda-ye-p7-v-lizing')))){
    const index=/^[sс]$/.test(yeCode[2])?'s7':'p7';
    return 'honda '+(yeCode[1]||'')+index;
  }
  if(text!==honda){
    const names={'м нв':'m nv',фит:'fit',везел:'vezel',пилот:'pilot',инсайт:'insight'};
    if(Object.hasOwn(names,honda))return 'honda '+names[honda];
  }
  const number=family.match(/^(?:niva )?(2121|2131)(?: niva)?$/);
  if(number && text!==number[1] && !family.startsWith('niva '+number[1]+' ')) return 'lada '+number[1];
  if (/^niva (?:легенд|легенда|legend)(?: 3d)?$/.test(family)) return 'lada niva legend';
  if (/^niva (?:тревел|трэвел|travel)$/.test(family)) return 'lada niva travel';
  const ray=lada.match(/^(?:икс ?р[еэ]й|хрей|x ?ray)(?: (к|кр|кро|крос|кросс|cross))?$/);
  if(ray) return 'lada xray'+(ray[1]?' cross':'');
  if (/^(?:веста|vesta)(?: (?:св|sw)(?: (?:кросс|cross))?)?$/.test(lada))
    return 'lada '+lada.replace('веста','vesta').replace('св','sw').replace('кросс','cross');
  if (/^(?:гранта|granta) (?:прима|prima)$/.test(lada)) return 'lada granta prima';
  const breeze=honda.match(/^(?:бриз|breeze)(?: (г|ги|гиб|гибр|гибри|гибрид|hybrid))?$/);
  if(breeze) return 'honda breeze'+(breeze[1]?' hybrid':'');
  const local={сивик:'civic',аккорд:'accord',одиссей:'odyssey',срв:'cr v',лайф:'life',элизион:'elysion',элисион:'elysion'};
  if(Object.hasOwn(local,honda))return 'honda '+local[honda];
  return '';
}
function familyQuery(text) {
  // Only match the version after a complete family name or as a distinct search.
  const step153 = text.match(/^(?:(дачия|дачиа|дасия|dacia|рено|renault) )?(?:(сандеро|sandero|логан|logan|лоджи|lodgy) )?([a-zа-я]+)$/);
  if(step153){
    const [,make,family,version]=step153;
    const ren=make==='рено'||make==='renault';
    const label=make?(ren?'renault ':'dacia '):'';
    if((family || version.length>=4) && ['степвей','степвэй','stepway'].some(s=>s.startsWith(version))){
      if(!family)return label+'stepway';
      if(family==='лоджи'||family==='lodgy')return ren?'renault lodgy stepway':'dacia lodgy';
      return label+((family==='логан'||family==='logan')?'logan':'sandero')+' stepway';
    }
  }
  // Exact makes and context-specific prefixes. Keep "дача" as real estate on its own.
  if (text==='саип' || text==='сайп') return 'saipa';
  if (text==='даси') return 'dacia';
  const sa=text.match(/^(?:(?:саипа|сайпа|saipa) )?(квик|quik|шахин)$/);
  if (sa) return sa[1]==='шахин'?'saipa shahin':'saipa quick';
  const typed=text.match(/^(саипа|сайпа|saipa|дачия|дачиа|дасия|dacia|рено|renault|дача)(?: (.*))?$/);
  const marks={'саипа':'saipa','сайпа':'saipa','дачия':'dacia','дачиа':'dacia','дасия':'dacia','дача':'dacia','рено':'renault'};
  const brand153=typed?(marks[typed[1]]||typed[1]):'';
  const word153=typed?(typed[2]||''):text;
  if(typed && !word153 && ['saipa','dacia'].includes(brand153) && text!=='дача') return brand153;
  if (/^elkomix[- ]60 quick master$/.test(text))return 'elkomix quick master';
  if (brand153!=='renault' && brand153!=='saipa' && /^(?:лоджи|lodgy) (?:степвей|stepway)$/.test(word153)) return 'dacia lodgy';
  if (brand153!=='saipa' && (!typed || typed[1]!=='дача')) {
    const familyPrefix153=brand153?brand153+' ':'';
    if (/^(?:сандеро|sandero) (?:степвей|stepway)$/.test(word153))return familyPrefix153+'sandero stepway';
    if (/^(?:степвей|stepway)$/.test(word153))return familyPrefix153+'stepway';
    if ((brand153 && word153.length>=2 || word153.length>=4) && ['сандеро','sandero'].some(s=>s.startsWith(word153)))return familyPrefix153+'sandero';
    if ((brand153==='dacia' && word153.length>=2 || !brand153 && word153.length>=5) && ['спринг','spring'].some(s=>s.startsWith(word153)))return familyPrefix153+'spring';
    if (/^(?:логан|logan) (?:степвей|stepway)$/.test(word153))return familyPrefix153+'logan stepway';
    if ((brand153 && word153.length>=3 || word153.length>=4) && ['логан','logan'].some(s=>s.startsWith(word153)))return familyPrefix153+'logan';
    if ((brand153 && word153.length>=2 || word153.length>=4) && ['дастер','duster'].some(s=>s.startsWith(word153)))return familyPrefix153+'duster';
    if (brand153 && ['доккер','докер','dokker'].some(s=>word153.length>=2&&s.startsWith(word153)))return familyPrefix153+'dokker';
    if (brand153 && 'lodgy'.startsWith(word153) && word153.length>=3)return familyPrefix153+'lodgy';
  }
  if(brand153==='saipa' && word153){
    if(['квик','quik','quick'].some(s=>s.startsWith(word153)))return 'saipa quick';
    if(['шахин','shahin'].some(s=>s.startsWith(word153)))return 'saipa shahin';
  }
  if (word153 && brand153!=='saipa' &&
      !(typed && typed[1]==='дача' && !/^(?:доккер|докер|лодж|лоджи|dokker|lodgy)$/.test(word153))){
    const carPrefix = brand153 ? brand153+' ' : '';
    if((brand153 || word153.length>=4) && ['доккер','докер'].some(s=>s.startsWith(word153)))return carPrefix+'dokker';
    if((brand153 || word153.length>=4) && 'лоджи'.startsWith(word153))return carPrefix+'lodgy';
    if(brand153 && /^(?:dokker|lodgy)$/.test(word153))return carPrefix+word153;
    if(typed && /^(?:дачия|дасия|дачиа)$/.test(typed[1]) && /^(?:[a-z])/.test(word153))return 'dacia '+word153;
  }
  if (!typed && word153.length>=3 && 'квик'.startsWith(word153))return 'saipa quick';
  if (!typed && word153==='шахи')return 'saipa shahin';
  // Do not turn short, unqualified prefixes such as мон and монт into a car query.
  const makesM=['мицубиси','митсубиси','мицубиши','митсубиши'];
  if(text.length>=3 && makesM.some(make=>make.startsWith(text)))return 'mitsubishi';
  text=text.replace(/^(?:миц|митс)уби[сш]и /,'mitsubishi ');
  const typedMake=text.startsWith('mitsubishi ');
  const partM=typedMake?text.slice(11):text;
  if(typedMake && partM==='м')return text;
  const allowedM=[['аутлендер','outlander',3],['монтеро','montero',5],['мираж','mirage',5],['паджеро','pajero',5]];
  if(partM)for(const [ru,en,min] of allowedM){
    if((typedMake || partM.length>=min) && ru.startsWith(partM))return 'mitsubishi '+en;
  }
  const sportModel=text.match(/^(mitsubishi )?(монтеро|montero|аутлендер|outlander|паджеро|pajero)(?: (спорт|sport|спор|спо|сп|с))?$/);
  if(sportModel){
    const name=({'монтеро':'montero','аутлендер':'outlander','паджеро':'pajero'})[sportModel[2]]||sportModel[2];
    return (sportModel[1]||'')+name+(sportModel[3]?' sport':'');
  }
  text=text.replace(/^хонда (?=[a-z0-9])/, 'honda ');
  text=text.replace(/^фольксваген (?=[a-z])/, 'volkswagen ')
           .replace(/^джили (?=[a-z])/, 'geely ')
           .replace(/^вельтмайстер (?=[a-z])/, 'weltmeister ');
  const vehicle=vehicleName(text);
  if(vehicle)return vehicle;
  if (Object.hasOwn(vanAndModelQueries,text)) return vanAndModelQueries[text];
  text=text.replace(/^((?:(?:фольксваген|фольцваген|volkswagen|vw) )?(?:поло|polo)) (?:с|се|сед|седа|седан)$/, '$1 sedan');
  text=text.replace(/^((?:(?:фольксваген|фольцваген|volkswagen|vw) )?)поло sedan$/, '$1polo sedan');
  const compact = text.replace(/^(?:(?:nissan|ниссан) )?(e )?nv (200|300|400)$/,
    (word, electric, code) => (/^(?:ниссан|nissan) /.test(word) ? 'nissan ' : '')+(electric||'')+'nv'+code);
  if (compact!==text) return compact;
  if (Object.hasOwn(exactModelNames,text)) return exactModelNames[text];
  const make = text.match(/^(vw|фольксваген|фольцваген|volkswagen|nissan|ниссан|toyota|тойота|форд|ford) (.+)$/);
  if (make) {
    const alias = {vw:'volkswagen',фольксваген:'volkswagen',фольцваген:'volkswagen',ниссан:'nissan',тойота:'toyota',форд:'ford'}[make[1]] || make[1];
    const code = Object.hasOwn(exactModelNames,make[2]) ? exactModelNames[make[2]] : make[2];
    if (/^(?:polo(?: sedan)?|passat usa|lavida(?: xr)?|transporter|rogue(?: sport)?|note|nv[234]00|fusion(?: usa)?|verso)$/.test(code))
      return alias+' '+code;
  }
  const brand = Object.keys(modelBrands).find(word => text.startsWith(word+' '));
  const value = brand ? text.slice(brand.length+1) : text;
  const family = Object.keys(familyAliases).find(word => value===word || value.startsWith(word+' '));
  if (!family) return text.replace(/^(infiniti )?qx (30|50|55|60|70|80)(?= |$)/,'$1qx$2');
  return (brand ? modelBrands[brand]+' ' : '')+familyAliases[family]+value.slice(family.length);
}
const normalizeVehicle156 = value => {
  const sylphy = value.match(/^(?:(?:ниссан|нисан|nissan) )?(?:sylphy|сил[ь]?фи)(?: (гибрид|hybrid|[eе] ?(?:power|пауэр)))?$/u);
  if (sylphy) return 'nissan sylphy'+(sylphy[1]?' hybrid':'');
  if (/^(?:(?:ниссан|нисан|nissan) )?(?:лиф|leaf)$/u.test(value)) return 'nissan leaf';
  const nv = value.match(/^(?:(?:ниссан|nissan) )?([eе] ?)?(?:nv|нв) ?(200|300|400)$/u);
  if (nv && (!nv[1] || nv[2]==='200')) return 'nissan '+(nv[1]?'e ':'')+'nv'+nv[2];
  const equator = value.match(/^(?:(?:ford|форд) )?(?:equator|экватор)(?: (sport|спорт|p ?h ?e ?v|пхев|ev|hev|bev))?$/u);
  if (equator) {
    const trim = equator[1];
    if (!trim) return 'ford equator';
    if (trim==='спорт') return 'ford equator sport';
    if (trim==='пхев' || trim.replace(/ /g,'')==='phev') return 'ford equator phev';
    return 'ford equator '+trim;
  }
  if (/^(?:(?:ford|форд) )?(?:evos|эвос)$/u.test(value)) return 'ford evos';
  const k7 = value.match(/^(?:(kia|киа|кия|jac|джак) )?[kк] ?7(?: (490|560))?$/u);
  if (k7) {
    const make = k7[1] ? (/^(?:jac|джак)$/.test(k7[1]) ? 'jac ' : 'kia ') : '';
    return make+'k7'+(k7[2] ? ' '+k7[2] : '');
  }
  const t9 = value.match(/^(?:(?:jac|джак) )?[tт] ?9(?: ?(hunter|хантер))?$/u);
  if (t9) return 'jac t9'+(t9[1] ? ' hunter' : '');
  const pickup = value.match(/^(?:(jac|джак|changan|чанган) )?(?:hunter|хантер)$/u);
  if (pickup) return !pickup[1] ? 'hunter' : /^(?:jac|джак)$/.test(pickup[1]) ? 'jac hunter' : 'changan hunter';
  if (/^(?:(?:honda|хонда) )?(?:m ?nv|м ?нв)$/u.test(value)) return 'honda m nv';
  const xy = value.match(/^(?:(?:джили|geely) )?син[ъь]?юэ(?: ?([lл]))?$/u);
  if (xy) return xy[1] ? 'geely xingyue l' : 'geely xingyue';
  const sp = value.match(/^(?:(?:byd|бид|байди) )?сонг про(?: ?(дм|dm))?$/u);
  if (sp) return sp[1] ? 'byd song pro dm' : 'byd song pro';
  value = value.replace(/^пежо(?= |$)/u,'peugeot').replace(/^((?:peugeot )?408) ?[xх]$/u,'$1x');
  if (/^(?:(?:gac|гак) )?(?:(?:trumpchi|трампчи) )?(?:ge|ге) ?3$/.test(value))
    return /^(?:gac|гак) /.test(value)?'gac ge3':'ge3';
  if (/^(?:(?:seres|серес) )?(?:sf|сф) ?5$/.test(value))
    return /^(?:seres|серес) /.test(value)?'seres sf5':'sf5';
  if (/^серес [57]$/.test(value)) return 'seres '+value.slice(-1);
  if (/^(?:(?:maxus|максус) )?[тt] ?90$/.test(value))
    return /^(?:maxus|максус) /.test(value)?'maxus t90':'t90';
  if (/^максус (?:d60|g50|g90)$/.test(value)) return 'maxus '+value.slice(7);
  if (/^гак (?:aion (?:s|v|rt|y)|trumpchi (?:gs8|m8|e9|es9))$/.test(value)) return 'gac '+value.slice(4);
  return value;
};
const modelCode = text => familyQuery(text).replace(/(?:^| )etron(?= |$)/g, part=>part.replace('etron','e tron')).replace(/^(honda )?e n$/, '$1enseries').replace(/^(?:fiat )?500е(?=$| в лизинг$)/, code=>code.slice(0,-1)+'e').replace(/^((?:bmw )?x[0-9]+) m(?=$| в лизинг$)/, '$1m');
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
const modelGroup=brandModels && q.closest('.land-find')?.nextElementSibling;
const allModels=modelGroup?.matches('.land-list') && modelGroup.querySelector('a[id^="model-"]') ? modelGroup : null;
const resetModels=allModels && document.createElement('button');
function modelResults(active){
 if(!allModels)return;
 allModels.hidden=active;
 const generalHint=q.closest('[data-compare-note]')?.querySelector('.vm-market');
 if(!active)box.classList.remove('vm-filter-pair');
 if(generalHint && !active){generalHint.hidden=false;generalHint.querySelector('.vm-alt-year').hidden=false;}
 const regions=document.querySelector('main .vm-cities');
 if(regions)regions.hidden=active;
 resetModels.hidden=!active;
}
if(allModels){
 resetModels.type='button';
 resetModels.className='av-all-models';
 resetModels.textContent=brandModels.size>1 ? 'Все модели ('+brandModels.size+')' : 'К списку моделей';
 resetModels.hidden=true;
 box.after(resetModels);
 resetModels.addEventListener('click',()=>{
   cancelRestore();q.value='';show();
   const heading=document.getElementById('vm-title')||allModels.querySelector('h2');
   if(heading)heading.tabIndex=-1;
   (heading||q).focus({preventScroll:true});
   q.closest('.land-find').scrollIntoView({block:'start',behavior:'instant'});
 });
 window.addEventListener('hashchange',()=>{
   if(!allModels.hidden || !location.hash.startsWith('#model-'))return;
   const link=document.getElementById(location.hash.slice(1));
   if(!link || (!allModels.contains(link) && !link.closest('.vm-cities')))return;
   q.value='';show();
   const group=link.closest('details');
   if(group)group.open=true;
   link.focus({preventScroll:true});
   link.scrollIntoView({block:'center',behavior:'instant'});
 });
}
function show(){
 if(box?.hasAttribute('aria-busy'))box.removeAttribute('aria-busy');
 modelResults(false);
 box.replaceChildren();
 const pax=q.hasAttribute('data-pax-search');
 const tonnes=(pax||brandModels) ? null : readCapacity(q.value);
 if(!pax && !brandModels && (tonnes?.invalid || (!tonnes && /\d[\s.,–—-]*(?:тонн(?:а|ы|у)?|тн|т)(?=$|[\s).,;:/])/i.test(q.value) && /(?:^|[\s(])[-.,\d]/.test(q.value)))){
   status.textContent='Укажите грузоподъёмность, например 25 т или 3,2 т.';return;
 }
 const namedModel=brandModels&&({
  'ГАЗ':{'газель 3221':'газ 3221'},
  'Leopard':{'bao 5':'leopard 5','bao5':'leopard 5','bao 8':'leopard 8','bao8':'leopard 8','fangchengbao bao 5':'leopard 5','fangchengbao bao 8':'leopard 8','бао 5':'leopard 5','бао 8':'leopard 8'},
  'Geely':{'emgrand gs':'geely gs','geely emgrand gs':'geely gs'},
  'Shenlan':{'deepal s7':'shenlan s7'}
 }[q.closest('[data-make]')?.dataset.make]?.[clean(q.value)]);
 const query=typeof namedModel==='string'?namedModel:tonnes ? clean(tonnes.rest+' '+tonnes.from+' т') : (brandModels && clean(q.value)==='ноут' && q.closest('[data-make="Nissan"]') ? 'note' : modelCode(normalizeVehicle156(clean(q.value))));
 // Golf R is a version. R inside Alltrack or Sportsvan does not describe it.
 const designation=(!pax && !tonnes && query.match(/ ([a-z])$/))?.[1];
 const paxQuery=clean(q.value).replace(/(6750) +(де|дп|de|dp)(?= |$)/g,'$1$2');
 const words=brandModels ? query.split(' ').filter(Boolean) : pax?paxQuery.split(' ').filter(w=>w.length>1).map(w=>/[0-9]/.test(w)?w:terms(w)[0]):terms(tonnes?tonnes.rest:query);
 if(!words.length && !tonnes){status.textContent='';return}
 if(!window.landings81)return;
 modelResults(true);
 // Separate short makes such as МАЗ from КамАЗ. Preserve partial model searches.
 const make193=brandModels && q.closest('[data-make]')?.dataset.make;
 const typed193=clean(q.value);
 const alias193 = (make193==='Geely'||make193==='Livan') &&
    /^(?:(?:geely|джили) )?(?:(?:livan|ливан) )?(?:livan|ливан|ruilan|руилан|жуйлан) ?7$/u.test(typed193);
 const prima193=make193==='Lada (ВАЗ)' && /^(?:(?:лада|lada) )?(?:прима|prima)$/u.test(typed193);
 const jacModels = brandModels && q.closest('[data-make="JAC"]');
 // The S between E-Tron and the body name is a separate version.
 const sportbackS=/(?:^| )e tron s sportback(?: |$)/.test(query);
 const jacSeries = jacModels && query==='n';
 const jac35 = jacModels && /^(?:jac )?n ?35$/.test(query);
 const make183=brandModels && q.closest('[data-make]')?.dataset.make;
 const typed183=clean(q.value);
 let explicit183=null;
 if(make183==='Leopard'){
   const model=typed183.match(/^(?:(?:leopard )?(?:bao|бао) ?|fangchengbao (?:bao )?)(5|8)$/u);
   if(model)explicit183=['leopard '+model[1]];
   else if(/^(?:bao|бао)$/u.test(typed183))explicit183=['leopard 5','leopard 8'];
 }else if(make183==='Geely'){
   const term=typed183.replace(/^(?:geely|джили) /u,'');
   if(/^[кk][хx] ?11$/u.test(term))explicit183=['geely kx11'];
   else if(/^(?:монджаро|монжаро)$/u.test(term))explicit183=['geely monjaro'];
 }
 const pairs=explicit183 || (brandModels && q.closest('[data-make="SERES"]') && /^(?:seres )?5$/.test(query) ? ['seres 5'] : (q.closest('[data-make="ГАЗ"]') && sobolVariant181(q.value)) || specificModels(query));
 let hits=window.landings81.filter(([url,title,kind,aliases])=>{
   if(brandModels && !brandModels.has(url))return false;
   if(alias193)return clean(title).replace(/ в лизинг$/,'')===(make193==='Geely'?'geely livan 7':'livan ruilan 7');
   if(prima193)return clean(title).replace(/ в лизинг$/,'')==='lada granta prima';
   if(pairs && !pax)return pairs.includes(clean(title).replace(/ в лизинг$/,''));
   if(sportbackS && !/(?:^| )e tron s sportback(?: |$)/.test(clean(title)))return false;
   if(jac35)return url==="/home/lizing-dlya-chastnyh-lits-i-biznesa/legkovye-avtomobili-v-lizing/avtomobili-jac-v-lizing/jac-n-35-v-lizing/";
   if(jacSeries)return /(?:^| )jac n[ 0-9]/.test(clean(title));
   if(pax && (kind!=='bus' || url===location.pathname.replace(/.*?(?=\/home\/)/,'') || !url.startsWith('/home/lizing-dlya-chastnyh-lits-i-biznesa/')))return false;
   const text=clean(aliases ? title+' '+aliases : title).replace(/(?:^| )нива(?= |$)/g, s=>s.replace('нива','niva'));
   return words.every(word=>wordsAtStart.has(word) ? wordsAtStart.get(word).test(text) : text.includes(word));
 });
 if(designation){
   // Prefer a genuine suffix. During typing, 'Golf G' still leads to GTI and GTD.
   const suffix=hits.filter(([,title,,aliases])=>clean(title+' '+(aliases||'')).split(' ').includes(designation));
   hits=suffix.length ? suffix : hits.filter(([,title,,aliases])=>(' '+clean(title+' '+(aliases||''))).includes(' '+query));
 }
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
   const label=modelView?.get(url)?.querySelector('.vm-name')?.textContent;
   if(/^(?:(?:nissan )?nv200|(?:toyota )?verso)$/.test(search) &&
      name.replace(/ в лизинг$/,'').replace(/^(?:nissan|toyota) /,'')===search.replace(/^(?:nissan|toyota) /,''))return -7;
   if(label && clean(label)===search)return -6;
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
 status.textContent=allModels && hits.length===1 ? 'Найдена 1 модель' : brandModels && !hits.length ? 'Модель не найдена. Проверьте название или выберите её из списка.' : rangeOnly?'Точного совпадения нет. Посмотрите раздел с подходящим диапазоном грузоподъёмности.':!allModels && hits.length>8?'Первые 8 из '+hits.length+'. Уточните запрос.':hits.length?'Найдено вариантов — '+hits.length:tonnes?'Точного совпадения по грузоподъёмности нет. Попробуйте поиск по марке или модели.':pax?'Попробуйте другую марку или часть номера модели. Ниже можно выбрать тип рейса.':'Попробуйте указать только марку или тип имущества.';
 // In one reviewed family the two named versions have comparable photos;
 // put both first in DOM order. Partial and unrelated searches keep relevance order.
 const pair=allModels && hits.length===4 && hits.every(([url])=>
   modelView?.get(url)?.dataset.modelFamily==='opel-combo');
 box.classList.toggle('vm-filter-pair',!!pair);
 if(pair)hits.sort((a,b)=>Number(modelView.get(a[0]).dataset.familyOrder)-Number(modelView.get(b[0]).dataset.familyOrder));
 const visible=allModels ? hits : hits.slice(0,8);
 const hint=q.closest('[data-compare-note]')?.querySelector('.vm-market');
 const familyRows=visible.length>0 && visible.every(([url])=>Object.hasOwn(av21Choice.byPath,url));
 if(hint){
   hint.hidden=!visible.some(([path])=>{const card=modelView?.get(path);return card && !card.dataset.seriesExample && !card.hasAttribute('data-model-market') && card.querySelector('.vm-spec');});
   hint.querySelector('.vm-alt-year').hidden=true;
 }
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
 if(!familyRows && (distinct || icon==='bolt-car') && icon){
   const img=new Image(20,20);img.alt='';img.src='/avangard-home-preview/assets/al81/web/'+icon+'.svg';a.append(img);
 }else a.className='land-text';
 const label=document.createElement('span');label.textContent=(tonnes && byTitle(title).range?'Раздел по диапазону. ':'')+title;
 a.append(label);
 const original=modelView?.get(url);
 if(original){
   a.className=original.className;
   for(const key of ['aria-label','aria-description','data-av21']) if(original.hasAttribute(key))a.setAttribute(key,original.getAttribute(key));
   a.replaceChildren(...Array.from(original.childNodes,node=>node.cloneNode(true)));
   // Search clones can inherit deferred loading from a distant catalogue row.
   // Warm only the first four displayed matches, never the complete list.
   if(allModels && box.childElementCount<4){
     const photo=a.querySelector('.vm-photo img');
     if(photo){
       photo.loading='eager';
       photo.decoding='sync';
     }
   }
   if(original.dataset.seriesExample){
     // Only the filtered copy changes. The comparison has its own market, year and data.
     const example=original.dataset.seriesExample;
     a.setAttribute('aria-description',example);
     a.querySelectorAll('.vm-rule,.vm-points').forEach(element=>element.remove());
     const spec=a.querySelector('.vm-spec');
     const split=example.lastIndexOf('. ');
     spec.textContent=split<0 ? example : example.slice(0,split+1);
     if(split>=0){
       const power=document.createElement('span');
       power.className='vm-variant';
       power.textContent=example.slice(split+2);
       spec.after(power);
     }
   }
 }else{
   if(icon==='bolt-car' && a.querySelector('img') && !title.toLowerCase().includes('электромоб')){
     a.setAttribute('aria-label',title+' · Электромобиль');
   }
   av21Choice(a,brandModels);
   markCatalogueLink(a);
 }
 box.append(a);
 }
 if(allModels)box.dispatchEvent(new CustomEvent('av:models',{bubbles:true}));
 if(!pending?.list)restoreFocus();
}
let loaded=false;
function init(){
 if(loaded)return;loaded=true;
 const script=document.createElement('script');script.src='/avangard-home-preview/landings-index.js?v=f36610e918ed';script.onload=()=>{show();if(pending?.list)restoreFocus()};
 script.onerror=()=>{loaded=false;if(box?.hasAttribute('aria-busy')){box.replaceChildren();box.removeAttribute('aria-busy')}modelResults(false);if(pending?.list)restoreFocus();else if(pending){modelResults(false);pending=null}status.textContent='Выберите направление в списке ниже.'};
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
 const links=item.list ? document.querySelectorAll(gridSelector) : box.querySelectorAll('a[href]');
 const match=[...links].find(a=>a.getAttribute('href')===item.href && a.getClientRects().length);
 const layoutReady=document.fonts ? document.fonts.ready : Promise.resolve();
 layoutReady.then(()=>requestAnimationFrame(()=>{
   if(item!==pending || item.query!==q.value || location.hash!==item.hash)return;
   pending=null;
   const originalAnchor = !item.list && allModels?.contains(document.activeElement) &&
        document.activeElement.getAttribute('href')===item.href;
   if(!originalAnchor && document.activeElement!==document.body && document.activeElement!==match &&
      document.activeElement!==q &&
      !(allModels?.contains(document.activeElement) && document.activeElement.getAttribute('href')===item.href))return;
   const target=match||q;
   target.focus({preventScroll:true});
   const rect=target.getBoundingClientRect();
   let y=Math.max(Math.min(144,innerHeight/3), Math.min(item.y,innerHeight-rect.height-96));
   // On small screens keep a short selection and its filter together when both fit.
   if(brandModels && match && !item.list && innerWidth<=600 && links.length<=3){
     const offset=rect.top-q.getBoundingClientRect().top;
     const title=q.closest('[data-make="ГАЗ"]')?.querySelector('.vm-heading');
     const titleMargin=title ? q.getBoundingClientRect().top-title.getBoundingClientRect().top+75 : 78;
     const heading193=q.closest('.vm-find')?.querySelector('.vm-heading');
     const minY=rect.top-q.getBoundingClientRect().top+78;
     const withHeading=heading193?rect.top-heading193.getBoundingClientRect().top+78:minY;
     const maxY=innerHeight-82-(Math.max(...Array.from(links,a=>a.getBoundingClientRect().bottom))-rect.top);
     if(withHeading<=maxY)y=withHeading;else if(minY<=maxY)y=Math.max(minY,Math.min(item.y,maxY));
   }
   if(item.atTop && rect.top+window.scrollY+rect.height<=innerHeight-72)
     window.scrollTo({top:0,behavior:'instant'});
   else window.scrollBy({top:rect.top-y,behavior:'instant'});
 }));
}
function restoreFromEntry(){
 const item=history.state?.[stateKey];
 if(!item || item.hash!==location.hash || typeof item.query!=='string' ||
    (!item.list && !item.query.trim()) || !Number.isFinite(item.y))return;
 remember(null);
 if(Array.isArray(item.open))groups.forEach((group,i)=>{group.open=item.open.includes(i)});
 pending=item;
 q.value=item.query;
 if(!item.list && item.query.trim() && allModels){
   modelResults(true);
   if(!window.landings81){
     const origin=Array.from(allModels.querySelectorAll('a.vm-card[href]')).find(a=>a.getAttribute('href')===item.href);
     if(origin){
       const row=origin.cloneNode(true);
       row.removeAttribute('id');
       const img=row.querySelector('.vm-photo img');
       if(img){img.loading='eager';img.decoding='sync'}
       box.setAttribute('aria-busy','true');
       box.replaceChildren(row);
       status.textContent='Выбранная модель';
     }
   }
 }
 if(!item.query.trim())restoreFocus();
 else if(window.landings81){show();if(item.list)restoreFocus()}
 else init();
}
window.addEventListener('pageshow',restoreFromEntry);
if(brandModels && q.closest('[data-make="Geely"],[data-make="Leopard"]') && q.value.trim() && history.state?.[stateKey]?.hash===location.hash){
   if(allModels)allModels.hidden=true;
   if(!window.landings81)init();
 }
function cancelRestore(){pending=null}
for(const type of ['pointerdown','keydown','wheel','pagehide','hashchange'])
 window.addEventListener(type,cancelRestore,{passive:true});
customer?.addEventListener('change',()=>{if(q.value.trim() && window.landings81)show()});
if(document.querySelector('.catalogue-audience')){
 window.addEventListener('hashchange',()=>{if(q.value.trim() && window.landings81)show()});
}
// A short list may fit above the bottom bar even when toggling layouts has moved it down.
if(brandModels && q.closest('[data-make="ГАЗ"]')){
  const catalog=q.closest('.vm-catalogue');
  let frame;
  function bringIntoView(){
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      if(innerWidth>600 || !/^((газ )?соболь)$/iu.test(q.value.trim()) || box.children.length!==3)return;
      const field=q.getBoundingClientRect(), last=box.lastElementChild.getBoundingClientRect();
      const bottom=document.querySelector('nav.v81-mobile-destinations')?.getBoundingClientRect().top||innerHeight-58;
      const delta=last.bottom-bottom+16;
      if(delta>0 && field.top-delta>=74 && field.top<innerHeight/2)
        window.scrollBy({top:Math.ceil(delta),behavior:'instant'});
    });
  }
  // Keep the hit target stable between pointerdown and click. No movement on blur.
  q.addEventListener('search',bringIntoView);
  catalog.addEventListener('click',event=>{if(event.target.closest('[data-vm-view]'))bringIntoView()});
}
q.addEventListener('focus',init);
q.addEventListener('input',()=>{cancelRestore();init();show()});
})();