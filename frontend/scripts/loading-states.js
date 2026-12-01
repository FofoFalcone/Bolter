/**
 * Stati di caricamento globali (loading.css): data-loaded sulle <img> arrivate (ferma il riflesso di `media-loading`)
 * e barra di navigazione con la Navigation API (dove manca, nulla). `load`/`error` non risalgono il DOM: catturati,
 * valgono anche per le immagini inserite dopo, senza osservare nulla.
 */

const NAVIGATION_DELAY = 200; // ms: sotto sarebbe solo uno sfarfallio
const NAVIGATION_LIMIT = 15000; // ms: risposta senza cambio pagina (es. 204) o navigazione annullata

function markImage(event) {
  if (event.target instanceof HTMLImageElement) event.target.setAttribute('data-loaded', '');
}

function initImages() {
  document.addEventListener('load', markImage, true);
  document.addEventListener('error', markImage, true);
  // Già arrivate prima del modulo
  for (const image of document.images) {
    if (image.complete) image.setAttribute('data-loaded', '');
  }
}

function initNavigationProgress() {
  if (!window.navigation || document.documentElement.dataset.navigationProgress === undefined) return;

  let bar = null;
  let showTimer = 0;
  let limitTimer = 0;

  const hide = () => {
    clearTimeout(showTimer);
    clearTimeout(limitTimer);
    if (bar?.matches(':popover-open')) bar.hidePopover();
  };
  const show = () => {
    if (!bar) {
      bar = document.createElement('div');
      bar.popover = 'manual';
      bar.setAttribute('aria-hidden', 'true');
      bar.className = 'navigation-progress';
      document.body.append(bar);
    }
    bar.showPopover();
    limitTimer = setTimeout(hide, NAVIGATION_LIMIT);
  };

  window.navigation.addEventListener('navigate', ({ destination, downloadRequest }) => {
    // Stesso documento, download, mailto: e tel: non caricano una pagina
    if (destination.sameDocument || downloadRequest !== null || !destination.url.startsWith('http')) return;
    hide();
    showTimer = setTimeout(show, NAVIGATION_DELAY);
  });

  // pageswap: la barra non deve finire nella "foto" della transizione
  window.addEventListener('pageswap', hide);
  window.addEventListener('pagehide', hide);
  window.navigation.addEventListener('navigateerror', hide);
}

export function initLoadingStates() {
  initImages();
  initNavigationProgress();
}
