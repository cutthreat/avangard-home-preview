(() => {
  const offlineRoot = document.querySelector('meta[name="av-offline-root"]');
  function siteUrl(path) {
    if (!offlineRoot || !path.startsWith('/') || path.startsWith('//')) return new URL(path, location.href);
    const url = new URL(path.slice(1), new URL(offlineRoot.content, location.href));
    if (location.protocol === 'file:' && url.pathname.endsWith('/')) url.pathname += 'index.html';
    const version = document.querySelector('meta[name="av-prototype-version"]')?.content;
    if (version && url.pathname.endsWith('.html')) url.searchParams.set('av',version);
    return url;
  }
  function recoverPage(section) {
    const path = location.pathname.slice(offlineRoot ? new URL(offlineRoot.content, location.href).pathname.length - 1 : 0).toLowerCase().replace(/\/+$/, '') + '/';
    const context = section.querySelector('.v81-recovery-context');
    const field = section.querySelector('#recovery-query');
    const pages = avangardSearchIndex.filter(item => item.url.startsWith('/home/') && item.url.endsWith('/'));
    let closest;
    let title;
    for (const item of pages) {
      if (path.startsWith(item.url) && item.url.length > (closest?.url.length || 0)) closest = item;
    }
    const issue = path.match(/^\/home\/investors\/(bonds|tokens)\/(?:old-)?(?:issue|ico)[-_]?(\d+)(?:\/|\.html?\/)/);
    if (issue) {
      const [, family, number] = issue;
      const route = `/home/investors/${family}/`;
      const exact = pages.find(item => item.url.startsWith(route) && item.issueNumber === number);
      closest = exact || closest;
      if (exact && family === 'bonds') title = `Облигации · выпуск № ${number}`;
      if (!field.value) field.value = family === 'bonds' ? `${number} выпуск облигаций` : `ICO ${number}`;
    }
    const lot = path.match(/^\/home\/lessees\/imuschestvo\/[a-z0-9-]*\b(\d{4}-\d{2})(?:-|\/)/);
    if (lot) {
      const propertyPages = pages.filter(item => item.url.startsWith('/home/lessees/imuschestvo/') && item.url.endsWith(`-${lot[1]}/`));
      if (propertyPages.length === 1) closest = propertyPages[0];
    }
    if (!closest) return;
    const link = document.createElement('a');
    link.href = siteUrl(closest.url).href;
    link.textContent = title || closest.title;
    context.replaceChildren(link);
  }
  const recovery = document.querySelector('.v81-recovery');
  if (recovery) {
    if (typeof avangardSearchIndex !== 'undefined') recoverPage(recovery);
    const form = recovery.querySelector('form');
    const field = form.querySelector('input');
    const relatedLink = [...recovery.querySelectorAll('.v81-recovery-context a')].find(link => !link.parentElement.hidden);
    function rememberRecoveryFocus(target) {
      try {
        history.replaceState({...history.state, recoveryFocus: target, recoveryQuery: field.value}, '');
      } catch {
        // The recovery links and form remain usable in read-only history entries.
      }
    }
    relatedLink?.addEventListener('click', event => {
      if (event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) rememberRecoveryFocus('link');
    });
    form.addEventListener('submit', () => rememberRecoveryFocus('field'));
    window.addEventListener('pageshow', event => {
      if (!event.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
      const {recoveryFocus, recoveryQuery} = history.state || {};
      if (!recoveryFocus) return;
      field.value = recoveryQuery;
      (recoveryFocus === 'link' && relatedLink ? relatedLink : field).focus({preventScroll: true});
    });
  }
  const params = new URLSearchParams(location.search);
  if (document.querySelector('[data-legacy-search]')) {
    const destination = siteUrl('/');
    destination.search = params;
    destination.searchParams.set('search', '1');
    location.replace(destination.href);
    return;
  }

  const inline = document.getElementById('direct-search');
  const panel = inline || document.getElementById('site-search-panel');
  if (!panel || (!inline && typeof panel.showModal !== 'function')) return;

  const form = panel.querySelector('form');
  const field = panel.querySelector('#search-query');
  const clear = panel.querySelector('[data-search-clear]');
  const group = panel.querySelector('#search-scope');
  const content = panel.querySelector('.search-content');
  // On short screens the whole dialog scrolls, including the scope choices.
  const scroller = () => !inline && panel.open && getComputedStyle(panel).overflowY === 'auto' ? panel : content;
  const suggestions = panel.querySelector('#search-suggestions');
  const examples = [...suggestions.querySelectorAll('[data-search-suggestion]')];
  const status = panel.querySelector('#search-status');
  const results = panel.querySelector('#search-results');
  const empty = panel.querySelector('#search-empty');
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'button-secondary';
  more.textContent = 'Показать ещё';
  more.hidden = true;
  results.after(more);
  const pageSize = 20;
  let matches = [];
  let shown = 0;
  let contextChoices = false;
  const wider = panel.querySelector('#search-expand-scope');
  const fallback = siteUrl('/home/157/');
  const triggers = [...document.links].filter(link => {
    const url = new URL(link.href);
    return url.origin === fallback.origin && url.pathname === fallback.pathname;
  });
  const saved = history.state?.avangardSearch;
  let opener;
  let originPosition;
  let query = '';
  let scope = '';
  let lastResult = saved?.result;
  let resultScroll = saved?.scroll || 0;

  const stopWords = new Set(['в', 'на', 'с', 'по', 'о', 'и', 'или', 'для', 'как']);
  const inflections = new Set(['а', 'я', 'у', 'ю', 'е', 'ы', 'и', 'ов', 'ев', 'ым', 'им', 'ом', 'ем', 'ами', 'ями', 'ах', 'ях', 'ой', 'ей', 'ого', 'ему', 'ому']);
  const tokenize = text => text.toLowerCase().replace(/[éë]|e[\u0301\u0308]/g,'e').replaceAll('ё', 'е').match(/[a-zа-я0-9]+/g) || [];
  const searchTerms = text => [...new Set(tokenize(text).filter(term => !stopWords.has(term)))];
  const intentKey = terms => [...terms].sort().join(' ');
  const normalize = text => (text || '').trim().slice(0, field.maxLength);
  // Resolve the sibling script from this bundle, including subdirectory and offline previews.
  const source = new URL('search-index.js', document.currentScript.src);
  const revision = document.querySelector('meta[name="av-prototype-version"]')?.content;
  if (revision && source.protocol !== 'file:') source.searchParams.set('v', '82a72e5d8864');
  let loading;
  let prepared;
  let renderId = 0;
  const available = () => typeof avangardSearchIndex !== 'undefined' && Array.isArray(avangardSearchIndex);
  function loadIndex() {
    if (available()) return Promise.resolve(true);
    if (!loading) {
      loading = new Promise(resolve => {
        const script = document.createElement('script');
        script.src = source.href;
        script.onerror = script.onload = () => {
          loading = null;
          script.remove();
          resolve(available());
        };
        document.head.append(script);
      });
    }
    return loading;
  }
  const entries = () => prepared ??= avangardSearchIndex.filter(item => !item.url.endsWith('/byd-yuan-up-soglasovanie-20261008/')).map(item => ({
    ...item,
    titleWords: tokenize(item.title),
    aliasWords: tokenize(item.aliases),
    summaryWords: tokenize(item.description),
    intentKeys: new Set(item.intents?.map(phrase => intentKey(searchTerms(phrase)))),
  }));
  const choices = [...group.querySelectorAll('input[name="scope"]')];
  const scopes = new Map(choices.map(option => [option.value, option.dataset.section]));
  const legacyLabels = new Map();
  for (const option of choices) {
    if (!option.value) continue;
    legacyLabels.set(option.dataset.section, option.value);
    for (const label of (option.dataset.legacyScopes || '').split('|').filter(Boolean)) {
      legacyLabels.set(label, option.value);
    }
  }

  function resolveScope(requested) {
    if (scopes.has(requested)) return requested;
    if (!requested) return '';
    if (legacyLabels.has(requested)) return legacyLabels.get(requested);
    if (!available()) return '';
    const oldSection = entries().filter(item => item.group === requested);
    if (!oldSection.length) return '';
    const compatible = [...scopes.keys()].filter(value =>
      value && oldSection.every(item => item.audiences?.includes(value))
    );
    return compatible.length === 1 ? compatible[0] : '';
  }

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
  const atlant='sollers atlant',line=[atlant,atlant+' грузопассажирский фургон',atlant+' цельнометаллический фургон',atlant+' шасси'];
  if(/^(?:соллерс атлант|соллерс atlant|sollers атлант)$/.test(query))return line;
  const body=query.match(/^(?:(?:соллерс |sollers )?(?:атлант|atlant)|соллерс|sollers) (комби|цмф|грузовой фургон|шасси)$/)?.[1] ||
    query.match(/^(комби|цмф|грузовой фургон|шасси) (?:атлант|atlant|соллерс|sollers)$/)?.[1];
  if(body)return [line[body==='комби'?1:body==='шасси'?3:2]];

  if(/^(?:rox|рокс) ?0?1(?: в лизинг)?$/.test(query))return ['rox 1'];
  const audi = query.match(/^(?:audi )?(q5|q5 e tron|q5 sportback|sq5|q8|q8 sport|rs q8|sq8)$/);
  if (audi) {
    const model = audi[1];
    const variants = model === 'q5' ? ['q5', 'q5 e tron', 'q5 sportback']
      : model === 'q8' ? ['q8', 'q8 sport'] : [model];
    return variants.map(name => 'audi ' + name);
  }
  if(/^(?:(?:renault|рено) )?экспресс$/.test(query))return ['renault express'];
  if(/^(?:(?:chrysler|крайслер) )?вояджер$/.test(query))return ['chrysler voyager'];

  if(/^(?:(?:mercedes(?: benz)?|мерседес(?: бенц)?) )?(?:gl|гл) ?63(?: ?(?:amg|амг))?$/.test(query))return ['mercedes benz gl класс amg'];
  if(/^(?:(?:mercedes(?: benz)?|мерседес(?: бенц)?) )?вито$/.test(query))return ['mercedes benz vito'];
  if(/^(?:(?:toyota|тойота) )?pro ace city$/.test(query))return ['toyota proace city'];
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
  // Only a standalone tonnage or a complete crane designation.
  // Never collapse decimal tokens (3,2 is not 32) or reinterpret other equipment.
  if (/^(?:краны? )?70 (?:т|тн|тонн)$/.test(text) || /^краны? 70$/.test(text))return 'автокран 70 тонн';
  if (/^краны? 32 (?:т|тн|тонны)$/.test(text))return 'автокран 32 тонны';
  if (/^краны? 3 2 (?:т|тн|тонны)$/.test(text))return 'кран 3 2 тонны';
  if (/^подвесн(?:ой|ые) краны? 3 2 (?:т|тн|тонны)$/.test(text))return 'подвесные краны 3 2 тонны';
  if (/^кс[0-9]{5}$/.test(text))return 'кс '+text.slice(2);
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
  if(yeCode && (text!==honda)){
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
// Только полное название семейства. Сохраняем + до разбиения запроса на слова.
function yuanQuery(raw) {
  const s = raw.toLowerCase().trim().replace(/[\s‐‑–-]+/g, ' ');
  const m = s.match(/^(?:(?:byd|бид|б[аи]й ?ди|би ?уай ?ди) )?(?:yuan|юань?)(?: ?(\+)| (p|pl|plu|plus|п|пл|плю|плюс|pr|pro|пр|про|u|up|а|ап))?$/u);
  if (!m) return null;
  const t = m[1] || m[2];
  if (!t) return 'byd yuan';
  if (t === 'p' || t === 'п') return 'byd yuan p';
  if (/^(pr|пр)/u.test(t)) return 'byd yuan pro';
  if (/^[uа]/u.test(t)) return 'byd yuan up';
  return 'byd yuan plus';
}
function yuanNames(query) {
  if (query === 'byd yuan') return [query, query+' plus', query+' pro', query+' up'];
  if (query === 'byd yuan p') return ['byd yuan plus', 'byd yuan pro'];
  return [query];
}
const normalizeVehicle156 = value => {
  value = value.replace(/^ауди(?= |$)/u, 'audi');
  const audiCode = value.match(/^(audi )?(rs ?q ?8|s ?q ?[58]|q ?[58])(?: (sport|sportback|e tron))?$/);
  if (audiCode) {
    const [, make = '', model, trim] = audiCode;
    const code = model.replaceAll(' ', '').replace(/^rsq/, 'rs q');
    return make + code + (trim ? ' ' + trim : '');
  }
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
const modelCode = text => familyQuery(text).replace(/(?:^| )etron(?= |$)/g, part=>part.replace('etron','e tron')).replace(/^(honda )?e n$/, '$1enseries').replace(/^((?:bmw )?x[0-9]+) m(?=$| в лизинг$)/, '$1m');
  function matchScore(item, terms, family) {
    const prefix = (words, term) => term.length >= 3 && words.some(word =>
      word.length >= 4 && (word.startsWith(term) || (term.startsWith(word) && inflections.has(term.slice(word.length))))
    );
    let score = 0;
    for (const term of terms) {
      if (item.titleWords.includes(term) || (term==='niva' && item.titleWords.includes('нива'))) score += 12;
      else if (/^v[0-9]$/.test(term) && terms.includes('volvo') && item.titleWords.some(word=>word.startsWith(term))) score += 9;
      else if (term==='21' && terms.includes('niva') && terms.includes('lada') && item.titleWords.some(word=>/^21[23]1$/.test(word))) score += 9;
      else if (family && family===term && item.titleWords[0]==='bmw' &&
        (item.titleWords[1]==='i'+family || item.titleWords[1]===family+'m')) score += 8;
      else if (item.aliasWords.includes(term)) score += 9;
      else if (prefix(item.titleWords, term)) score += 7;
      else if (prefix(item.aliasWords, term)) score += 5;
      else if (item.summaryWords.includes(term) || prefix(item.summaryWords, term)) score += 2;
      else return 0;
    }
    return score;
  }

  function resultRow({item, direct}) {
    const row = document.createElement('li');
    row.toggleAttribute('data-search-context-choice', contextChoices && direct && Boolean(item.context));
    const meta = document.createElement('p');
    meta.className = 'search-result-meta';
    const audience = item.audiences?.length === 1 ? item.audiences[0] : '';
    const section = item.section || ((scope || audience) && scopes.get(scope || audience)) || item.group;
    meta.textContent = [...new Set([item.context || section, item.kind !== 'Страница' && item.kind]
      .filter(Boolean))].join(' · ');
    const heading = document.createElement('h3');
    const link = document.createElement('a');
    const target = siteUrl(item.url);
    const phrase = query.toLocaleLowerCase('ru').replaceAll('ё','е').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
    const product = item.equipment && Object.hasOwn(item.equipment,phrase) && item.equipment[phrase];
    if (product) target.searchParams.set('product',product[0]);
    if (item.issues || item.issueAnchors) {
      const numbers = new Set(query.toLowerCase().match(/\d+/g) || []);
      const selected = item.issues?.filter(number => numbers.has(number));
      if (selected?.length === 1) target.searchParams.set('issue', selected[0]);
      const [firstNumber] = numbers;
      const anchor = item.issueAnchors?.[firstNumber];
      if (numbers.size === 1 && anchor) target.hash = anchor;
    }
    if (item.protocols) {
      const numbers = query.replace(/[–—−]/g, '-').replace(/\s*([-\/])\s*/g, '$1')
        .match(/\d{3,}(?:[-\/]\d+)*/g) || [];
      const relevant = [...new Set(numbers)].filter(number =>
        item.protocols.some(protocol => protocol.startsWith(number)));
      if (relevant.length === 1) target.searchParams.set('protocol', relevant[0]);
    }
    if (!inline && !product && target.origin === location.origin) target.searchParams.set('q', query);
    const generalCalculator = item.url === '/home/lessees/ca/';
    if ((!inline || item.catalogueChoice || generalCalculator) && scope && target.origin === location.origin) {
      target.searchParams.set('scope', scope);
      if (generalCalculator && !target.searchParams.has('client') && ['personal','business'].includes(scope)) {
        target.searchParams.set('client', scope === 'personal' ? 'physical' : 'legal');
      }
    }
    link.href = target.href;
    link.textContent = item.url==="/home/lizing-dlya-chastnyh-lits-i-biznesa/legkovye-avtomobili-v-lizing/avtomobili-rox-v-lizing/rox-1-v-lizing/" ? "ROX 01 в лизинг" : item.resultTitle || item.title;
    link.dataset.searchResult = item.id;
    heading.append(link);
    const summary = document.createElement('p');
    summary.textContent = product ? product[1] : item.description;
    if (av21Choice(link,false)) {
      row.classList.add('av21-hit');
      row.append(heading);
    } else row.append(meta, heading, summary);
    if (item.powerLabel) {
      const title=link.textContent.trim();
      if (!title.toLowerCase().includes(item.powerLabel.toLowerCase())) {
        link.setAttribute('aria-label',title+' · '+item.powerLabel);
      }
      if (item.powerLabel==='Электромобиль') {
        const icon=new Image(18,18);
        icon.src='/avangard-home-preview/assets/al81/web/bolt-car.svg';
        icon.alt='';
        icon.setAttribute('aria-hidden','true');
        if (item.url === '/home/lizing-dlya-chastnyh-lits-i-biznesa/dongfeng-honda-v-lizing/dongfeng-honda-m-nv-v-lizing/' && title.endsWith('M-NV в лизинг')) {
          link.classList.add('av-vehicle-result');
          const words=document.createElement('span');
          words.style.cssText='font:inherit;color:inherit;text-decoration:inherit';
          words.textContent=title.slice(0,-'M-NV в лизинг'.length);
          const index = document.createElement('span');
          index.style.cssText='display:inline-block;max-width:100%;font:inherit;color:inherit;text-decoration:inherit';
          index.textContent='M-NV';words.append(index,' в лизинг');
          link.replaceChildren(words);
        }
        link.append(icon);
      } else if (!summary.textContent) summary.textContent=item.powerLabel;
    }
    markCatalogueLink(link);
    return row;
  }



function markCatalogueLink(a) {
 if(a.origin!==location.origin)return;
 const path=a.pathname.replace(/^\/avangard-home-preview\//,'/');
 const parts=path.split('/');
 if(!path.startsWith('/home/lizing-dlya-chastnyh-lits-i-biznesa/') || !['legkovye-avtomobili-v-lizing','gruzovye-avto-v-lizing'].includes(parts[3]) || ![6,7].includes(parts.length))return;
 const slug=parts[4];
 // The list owns the alignment column, including models with no approved mark.
 if(!a.dataset.av21){
   a.classList.add('av-vehicle-result');
   // Preserve the untouched title in the search index and any appended EV badge.
   const label=a.firstChild;
   if(label?.nodeType===Node.TEXT_NODE)label.data=label.data.replace(/ в лизинг$/u,' в\u00a0лизинг');
 }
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
  function appendResults(count) {
    const batch = matches.slice(shown, shown + count);
    results.append(...batch.map(resultRow));
    shown += batch.length;
    more.hidden = shown >= matches.length;
  }

  function render(nextQuery, nextScope, count = pageSize, editing = false) {
    const request = ++renderId;
    query = normalize(nextQuery);
    scope = resolveScope(nextScope);
    // Reassigning the normalized string while typing loses the next word's space and the caret.
    if (!editing) field.value = query;
    clear.hidden = !field.value;
    choices.find(option => option.value === scope).checked = true;
    promptForScope();
    const lookup = yuanQuery(query) || modelCode(normalizeVehicle156(tokenize(query).join(' ')));
    const pairs = yuanQuery(query) ? yuanNames(lookup) : sobolVariant181(query) || specificModels(lookup);
    const terms = searchTerms(lookup);
    const family = lookup.match(/^(?:bmw )?(x[0-9]+)$/)?.[1];
    const requestIntent = intentKey(terms);
    const symbol = tokenize(query).join(' ').match(/\bavangard (?:usd|eur|byn|rub) \d+\b/)?.[0];
    const numbers = terms.filter(term => /^(?:ico)?\d+$/.test(term));
    const issueNumber = numbers.length === 1 && numbers[0].replace(/^ico/, '');
    const currency = terms.find(term => /^(?:usd|eur|byn|rub)$/.test(term));
    const trade = terms.find(term => /^(?:купить|продать|покупк[аиуе]|продаж[аиуе])$/.test(term));
    const issueLookup = issueNumber && terms.every(term =>
      term === currency || term === trade || (symbol && term === 'avangard') ||
      /^(?:\d+|ico\d*|выпуск[а-я]*|облигац[а-я]*|токен[а-я]*|погаш[ае][а-я]*|выплат[а-я]*|купоны?|выкуп[а-я]*|доход|ставка|номер|программ[а-я]*|й|го)$/.test(term)
    );
    const incomplete = editing && query && (!terms.length || (terms.length === 1 &&
      terms[0].length < 3 && !/\d/.test(query)));
    if (terms.length && !incomplete && !available()) {
      results.hidden = more.hidden = empty.hidden = suggestions.hidden = true;
      status.textContent = 'Ищем…';
      loadIndex().then(ready => {
        if (request !== renderId) return;
        if (!ready) {
          status.textContent = 'Поиск не загрузился. Нажмите «Найти», чтобы попробовать снова.';
          return;
        }
        render(nextQuery, nextScope, count, editing);
        if (panel.open && lastResult) {
          scroller().scrollTop = resultScroll;
          if (document.activeElement === status) selectedResult()?.focus({preventScroll:true});
        }
        remember();
      });
      return;
    }
    matches = !terms.length || incomplete ? [] : entries()
      .filter(item => !scope || item.audiences?.includes(scope))
      .filter(item => !symbol || !item.issueSymbols || item.issueSymbols.some(value => tokenize(value).join(' ') === symbol))
      .map(item => {
        if(pairs){
          const rank=pairs.indexOf(item.titleWords.join(' ').replace(/ в лизинг$/,''));
          return {item, direct:rank>=0,score:rank<0?0:60-rank};
        }
        const slot = item.issueNumber;
        const exactIssue = issueLookup && slot === issueNumber &&
          (!currency || item.issueCurrency?.toLowerCase() === currency) &&
          !terms.some(word => /^(ico|токен)/.test(word) && !item.url.includes('/tokens/')) &&
          !terms.some(word => /^облигац/.test(word) && !item.url.includes('/bonds/'));
        if (issueLookup && slot && !exactIssue) return {item, score:0, direct:false};
        return {item, direct: Boolean(exactIssue) || item.intentKeys.has(requestIntent),
          score: (/^(?:peugeot )?boxer$/.test(lookup) && item.titleWords.join(' ')==='peugeot boxer в лизинг' ? 60 : lookup==='honda m nv' && item.url.endsWith('/honda-m-nv-v-lizing/') ? 60 : lookup==='хонда' && item.url.endsWith('/avtomobili-honda-v-lizing/') ? 60 : lookup==='лада' && item.url.endsWith('/avtomobili-lada-vaz-v-lizing/') ? 60 : matchScore(item, terms, family)) + (exactIssue ? 1000 : 0)
            + (/^(?:(?:nissan )?nv200|(?:toyota )?verso)$/.test(lookup) &&
               item.titleWords.join(' ').replace(/ в лизинг$/,'') === (lookup.endsWith('nv200') ? 'nissan nv200' : 'toyota verso') ? 12 : 0)};
      })
      .filter(match => match.direct || match.score)
      .sort((a, b) => Number(b.direct) - Number(a.direct)
        || b.score - a.score || Number(b.item.url.startsWith('/')) - Number(a.item.url.startsWith('/')));
    const hit = issueLookup && trade
      ? matches.find(m => m.direct && m.item.issueNumber === issueNumber)
      : null;
    if (hit?.item.tradeGuide) {
      const url = hit.item.tradeGuide;
      const guide = entries().find(item => item.url === url);
      if (guide) {
        const sell = /^прод/.test(trade) && url.includes('/buyselltokens/');
        matches = matches.filter(m => m.item !== guide);
        matches.splice(1, 0, {item: {...guide, issues:[issueNumber], url: url + (sell ? '#sell-token' : '')}, direct:true});
      }
    }
    contextChoices = new Set(matches.filter(match => match.direct && match.item.context).map(match => match.item.context)).size > 1;
    results.replaceChildren();
    shown = 0;
    appendResults(count);
    results.hidden = !matches.length;
    empty.hidden = !query || incomplete || Boolean(matches.length);
    wider.hidden = !scope;
    suggestions.hidden = Boolean(query) && !incomplete;
    for (const example of examples) example.hidden = example.dataset.searchScope !== scope;
    status.textContent = !query ? ''
      : incomplete ? 'Продолжайте ввод или нажмите «Найти»'
      : matches.length ? 'Результатов: ' + matches.length
      : 'По запросу «' + query + '» ничего не найдено';
  }

  function remember() {
    try {
      history.replaceState({...history.state, avangardSearch: {
        query, scope, draft: field.value, shown, open: !inline && panel.open, result: lastResult, scroll: resultScroll,
        opener: triggers.indexOf(opener),
      }}, '');
    } catch {
      // The panel and result links also work when history entries are read-only.
    }
  }

  function selectedResult() {
    return [...results.querySelectorAll('a')].find(link => link.dataset.searchResult === lastResult);
  }

  function show(trigger, restoreResult = false) {
    if (inline) {
      field.focus();
      return;
    }
    if (panel.open) return;
    loadIndex();
    opener = trigger;
    originPosition = {left: window.scrollX, top: window.scrollY};
    panel.showModal();
    scroller().scrollTop = resultScroll;
    const result = restoreResult && selectedResult();
    (result || (restoreResult && query ? status : field)).focus({preventScroll: true});
    remember();
  }

  function dismiss() {
    flushInput();
    resultScroll = scroller().scrollTop;
    panel.close();
  }

  function search(nextQuery, nextScope, focusResults = true, editing = false) {
    clearTimeout(inputTimer);
    inputTimer = undefined;
    lastResult = undefined;
    resultScroll = 0;
    render(nextQuery, nextScope, pageSize, editing);
    if (inline && location.protocol !== 'file:') {
      const url = new URL(location.href);
      if (query) url.searchParams.set('q', query);
      else url.searchParams.delete('q');
      if (scope) url.searchParams.set('scope', scope);
      else url.searchParams.delete('scope');
      history.replaceState(history.state, '', url);
    }
    scroller().scrollTop = 0;
    if (focusResults && query) {
      status.focus({preventScroll: true});
      if (scroller() === panel) status.scrollIntoView({block: 'center'});
    }
    else if (focusResults) field.focus({preventScroll: true});
    remember();
  }

  let inputTimer;
  function flushInput() {
    if (inputTimer !== undefined) search(field.value, scope, false, true);
  }
  function preview() {
    ++renderId;
    clearTimeout(inputTimer);
    inputTimer = undefined;
    clear.hidden = !field.value;
    if (!normalize(field.value)) {
      search('', scope, false, true);
      return;
    }
    // No stale links during the debounce interval. Never move focus on live updates.
    results.hidden = more.hidden = empty.hidden = suggestions.hidden = true;
    status.textContent = '';
    inputTimer = setTimeout(flushInput, 180);
  }
  field.addEventListener('input', event => { if (!event.isComposing) preview(); });
  field.addEventListener('compositionend', preview);
  clear.addEventListener('click', () => {
    field.focus({preventScroll:true});
    search('', scope, false);
  });
  render(saved?.draft ?? saved?.query ?? params.get('q'), saved?.scope ?? params.get('scope'),
    saved?.shown || pageSize, false);

  for (const trigger of triggers) {
    if (!inline) trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', panel.id);
    trigger.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const requested = new URL(trigger.href).searchParams;
      if (requested.has('q')) search(requested.get('q'), requested.get('scope'), false);
      show(trigger, requested.has('q'));
    });
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    search(field.value, scope);
  });
  function promptForScope() {
    field.placeholder = 'Например, ' + ({personal: 'квартира', invest: 'облигации', clients: 'ЕРИП'}[scope] || 'офис');
  }
  group.addEventListener('change', event => {
    search(field.value, event.target.value, false);
  });
  for (const example of examples) {
    example.addEventListener('click', () => search(example.textContent, scope));
  }
  more.addEventListener('click', () => {
    const firstNew = shown;
    appendResults(pageSize);
    results.children[firstNew]?.querySelector('a')?.focus();
    remember();
  });
  wider.addEventListener('click', () => search(query, ''));
  results.addEventListener('click', event => {
    const link = event.target.closest('[data-search-result]');
    if (!link) return;
    lastResult = link.dataset.searchResult;
    resultScroll = scroller().scrollTop;
    remember();
  });
  if (inline) {
    window.addEventListener('pageshow', event => {
      if (event.persisted || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') {
        selectedResult()?.focus({preventScroll: true});
      }
    });
    return;
  }
  panel.querySelector('[data-search-close]').addEventListener('click', dismiss);
  panel.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.isComposing) return;
    event.preventDefault();
    dismiss();
  });
  panel.addEventListener('close', () => {
    remember();
    opener?.focus({preventScroll: true});
    if (originPosition) window.scrollTo({...originPosition, behavior: 'instant'});
  });

  if (saved?.open || (!saved && (params.get('search') === '1' || location.pathname === fallback.pathname))) {
    const restored = triggers[saved?.opener];
    const trigger = restored?.getClientRects().length ? restored : triggers.find(link => link.getClientRects().length);
    show(trigger, true);
  }
})();
