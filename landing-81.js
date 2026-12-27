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
const q=document.getElementById('land-q');
if(!q)return;
const status=q.nextElementSibling,box=status.nextElementSibling;
const clean=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]+/g,' ').trim();
const terms=s=>clean(s).split(' ').filter(w=>w.length>1).map(w=>w.replace(/(ами|ах|ые|ой|ов|ая|ое|ую|ки|а|е|ы|у)$/,''));
function show(){
 box.replaceChildren();
 const words=terms(q.value);
 if(!words.length){status.textContent='';return}
 if(!window.landings81)return;
 // Separate short makes such as МАЗ from КамАЗ. Preserve partial model searches.
 const hits=window.landings81.filter(([,title,,aliases])=>{
   const text=clean(aliases ? title+' '+aliases : title);
   return words.every(word=>word==='маз' ? /(?:^| )маз(?= |[0-9]|$)/.test(text) : text.includes(word));
 });
 // Put a category or model starting with the query ahead of substring matches.
 const search=clean(q.value);
 const priority=([url,title,,aliases])=>clean(title).startsWith(search)?0:
   aliases && clean(aliases).startsWith(search)?1:
   url.startsWith('/home/company/partners_dealers/')?3:2;
 if(hits.length>1)hits.sort((a,b)=>priority(a)-priority(b));
 status.textContent=hits.length>8?'Первые 8 из '+hits.length+'. Уточните запрос.':hits.length?'Найдено вариантов — '+hits.length:'Попробуйте указать только марку или тип имущества.';
 const visible=hits.slice(0,8);
 const distinct=visible.length<3 || new Set(visible.map(row=>row[2])).size>1;
 for(const [url,title,icon] of visible){
 const a=document.createElement('a');a.href=url.startsWith("/")?"/avangard-home-preview"+url:url;
 if(distinct && icon){
   const img=new Image(20,20);img.alt='';img.src='/avangard-home-preview/assets/al81/web/'+icon+'.svg';a.append(img);
 }else a.className='land-text';
 const label=document.createElement('span');label.textContent=title;
 a.append(label);box.append(a);
 }
}
let loaded=false;
function init(){
 if(loaded)return;loaded=true;
 const script=document.createElement('script');script.src='/avangard-home-preview/landings-index.js?v=123';script.onload=show;
 script.onerror=()=>{loaded=false;status.textContent='Выберите направление в списке ниже.'};
 document.head.append(script)
}
q.addEventListener('focus',init);q.addEventListener('input',()=>{init();show()})
})();