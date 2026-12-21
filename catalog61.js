(()=>{
const root=document.querySelector('.ct-compare');
if(!root)return;
const mode=root.dataset.mode, slots=Array.from(root.querySelectorAll('fieldset')),output=root.querySelector('output');
const fmt=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2,minimumFractionDigits:2});
const money=v=>fmt.format(v)+'\u00a0BYN';
function update(){
 const totals=slots.map(slot=>{
  const nums=Array.from(slot.querySelectorAll('input'),(el,j)=>{
   const raw=el.value.replace(/[\s\u00a0]+/g,'').replace(',','.');
   const optional=j===1&&mode!=='share';
   el.removeAttribute('aria-invalid');
   if(!raw)return optional?0:null;
   if(!/^\d{1,11}(\.\d{0,2})?$/.test(raw)||(!optional&&Number(raw)===0)){
    el.setAttribute('aria-invalid','true');return null;
   }
   return Number(raw);
  });
  const line=slot.querySelector('.ct-total');
  if(nums.includes(null)){line.textContent='';return null}
  const [price,add,area]=nums, total=Math.round((price+add)*100)/100;
  if(mode==='share'){line.textContent='';return add/price*100}
  line.textContent=money(total)+(area?' · '+money(total/area)+'/м²':'');
  return area?total/area:total;
 });
 const invalid=root.querySelector('[aria-invalid="true"]');
 output.textContent=invalid?'Проверьте выделенное поле. Введите число больше нуля, до двух знаков после запятой.':totals.includes(null)?'':mode==='share'?
 'Нужная сумма — '+fmt.format(totals[0])+'\u00a0% от оценки.'+(totals[0]>100?' Она превышает оценку объекта.':''):
 Math.abs(totals[0]-totals[1])<.005?(mode==='area'?'Цена метра совпадает.':'Итоги совпадают.'):
 (totals[0]<totals[1]?'Первый':'Второй')+' вариант дешевле на '+money(Math.abs(totals[0]-totals[1]))+(mode==='area'?' за м².':'.');
}
root.addEventListener('input',update);
root.querySelector('button').onclick=()=>{root.querySelectorAll('input').forEach(el=>el.value='');update();root.querySelector('input').focus()};
root.addEventListener('toggle',()=>{if(root.open)document.dispatchEvent(new CustomEvent('av:landing-action',{detail:{action:'compare-offers',path:location.pathname}}))});
root.hidden=false;
})();