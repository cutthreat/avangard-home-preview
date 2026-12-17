(() => {
  const page = document.querySelector('.py81');
  const copyIcon = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 5V4a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h1"/></svg>';
  let activeCopy;
  function clearCopy() {
    if (!activeCopy) return;
    clearTimeout(activeCopy.timer);
    activeCopy.status.textContent = '';
    activeCopy = undefined;
  }
  function enableCopy(value, label, target, caption='') {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'rd81-copy';
    button.innerHTML = copyIcon;
    button.append(caption);
    button.title = 'Скопировать ' + label;
    button.setAttribute('aria-label',button.title);
    const status = document.createElement('span');
    status.setAttribute('role','status');
    status.className = 'rd81-notice';
    target.append(button, status);
    button.addEventListener('click', async () => {
      clearCopy();
      const attempt = {status};
      activeCopy = attempt;
      let message;
      try {
        await navigator.clipboard.writeText(value());
        message = 'Скопировано';
      } catch {
        message = 'Выделите и скопируйте вручную';
      }
      if (activeCopy !== attempt) return;
      status.textContent = message;
      attempt.timer = setTimeout(clearCopy, 3500);
    });
  }
  document.querySelectorAll('.py81-fields dd,.rd81-number').forEach(field=>{
    const text = field.textContent.trim();
    if (/^BY[0-9A-Z]{26}$|^\d{9}$|^[A-Z]{8}$/.test(text)) {
      field.classList.add('rd81-key');
      const value = document.createElement('span');
      if (text.length === 28) {
        value.className = 'rd81-iban';
        for (const part of text.match(/.{4}/g)) {
          const block = document.createElement('span');
          block.textContent = part;
          value.append(block);
        }
      } else value.textContent = text;
      field.replaceChildren(value);
      enableCopy(()=>text, text, field);
    }
  });
  if (page) {
    const picker = page.querySelector('.py81-picker');
    const links = Array.from(picker.querySelectorAll('li a'));
    const group = picker.querySelector('ul');
    group.setAttribute('role','radiogroup');
    const go = picker.querySelector('.py81-go');
    const action = document.createElement('a');
    action.className = 'button-primary';
    action.textContent = 'Перейти в ЕРИП';
    go.append(action);
    const help = document.createElement('p');
    help.className = 'erip-destination';
    help.textContent = 'Откроется сервис ЕРИП. Перед оплатой сверьте услугу и сумму.';
    go.after(help);
    const radios = links.map((link,index)=>{
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'erip-service';
      input.value = link.querySelector('strong').textContent;
      input.defaultChecked = index === 0;
      label.append(input,...link.childNodes);
      link.parentElement.setAttribute('role','presentation');
      link.replaceWith(label);
      return input;
    });
    function sync() {
      const i = Math.max(0,radios.findIndex(el=>el.checked));
      action.href = links[i].href;
      action.setAttribute('aria-label','Перейти в ЕРИП · '+radios[i].nextElementSibling.textContent);
      clearCopy();
    }
    enableCopy(()=>group.querySelector(':checked').value,'код услуги ЕРИП',go,'Копировать код');
    group.addEventListener('change',sync);
    window.addEventListener('pageshow',sync);
    sync();
  }
  function openSection() {
    const section = document.getElementById(location.hash.slice(1));
    if (!section?.matches('details[id^="pay-"],details.rd81-detail')) return;
    section.open = true;
    section.scrollIntoView({block:'start'});
  }
  window.addEventListener('hashchange',openSection);
  openSection();
})();