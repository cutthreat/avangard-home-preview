// Preserve old bookmarks without adding the directory to Back navigation.
(() => {
  function resolveOffer() {
    if (location.hash !== '#all-inclusive') return;
    const link = document.querySelector('.so-directory #all-inclusive a[href]');
    if (!link) return;
    const target = new URL(link.href);
    target.search = location.search;
    location.replace(target.href);
  }
  resolveOffer();
  window.addEventListener('hashchange', resolveOffer);
})();
