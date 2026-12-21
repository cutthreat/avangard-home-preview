(()=>{
 for(const box of document.querySelectorAll('main .sel-copy')){
  const btn=box.querySelector('button'),status=box.querySelector('[role=status]'),area=box.querySelector('textarea');
  const panel=box.closest('.sel-panel'),prefix=area.value.split('\n').slice(0,2).join('\n');
  function update(){
   area.hidden=true;status.textContent='';
   if(!panel)return;
   const lines=Array.from(panel.querySelectorAll('input:checked'),el=>'• '+el.value);
   btn.disabled=!lines.length;
   if(!lines.length)status.textContent='Выберите хотя бы один пункт';
   area.value=[prefix,...lines].join('\n');
  }
  panel?.addEventListener('change',update);
  btn.addEventListener('click',async()=>{
    try {await navigator.clipboard.writeText(area.value);status.textContent='Скопировано. Можно вставить в сообщение.'}
    catch {area.hidden=false;area.focus();area.select();status.textContent='Скопируйте выделенный текст.'}
  });
  update();box.hidden=false;
 }
})();