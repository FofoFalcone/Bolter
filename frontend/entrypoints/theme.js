/**
 * JS globale, caricato dal layout su ogni pagina: da tenere minimo, il resto va in import dinamici.
 */

import '../scripts/header.js';
import { initStandardEvents } from '../scripts/standard-events.js';
import { initScrollRegions } from '../scripts/scroll-regions.js';
import { initLoadingStates } from '../scripts/loading-states.js';
import { initScrollbarWidth } from '../scripts/scrollbar-width.js';
import { initTooltips } from '../scripts/tooltips.js';
import { initDeferredScripts, initDeferredMedia, loadWhenNeeded } from '../scripts/deferred-scripts.js';

// Nessuna misura del layout all'avvio: forzerebbe il primo layout. Le misure arrivano dai ResizeObserver, che
// girano nell'ordine di creazione (header, barra di scorrimento, elenchi scorrevoli) e leggono prima di scrivere:
// non spostare initScrollbarWidth dopo initScrollRegions.
initStandardEvents();
initLoadingStates();
initScrollbarWidth();
initTooltips();

const ANIMATE_SELECTOR = '[data-animate], [data-animate-stagger]';

function onDOMReady(fn) {
  if (document.readyState !== 'loading') {
    fn();
  } else {
    document.addEventListener('DOMContentLoaded', fn);
  }
}

/**
 * Motion solo se ci sono elementi animati, e con loadWhenNeeded: non sono mai nella prima schermata, quindi non
 * serve scaricarlo insieme alla foto LCP. initAnimations salta gli elementi già pronti.
 */
function loadAnimations(root = document) {
  const elements = root.querySelectorAll(ANIMATE_SELECTOR);
  const reveals = root.querySelectorAll('[data-animate-scroll]');
  if (!elements.length && !reveals.length) return;
  // [data-animate-scroll] non è nascosto dal CSS: basta arrivare a pagina caricata, fino ad allora le card stanno ferme
  loadWhenNeeded(elements, () =>
    import('../scripts/animations.js').then(({ initAnimations }) => initAnimations(root)),
  );
}

// Selettore colore e aggiunta rapida delle card: prima del JS link alla pagina prodotto e form verso il carrello
function loadProductCards(root = document) {
  const cards = root.querySelectorAll('product-card:has([data-card-swatches], [data-quick-add-form])');
  if (cards.length) loadWhenNeeded(cards, () => import('../scripts/product-card.js'));
}

// Lenis: sul touch non interviene, inutile scaricarlo
function loadSmoothScroll() {
  const intensity = document.documentElement.dataset.smoothScroll;
  if (!intensity || !window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
  import('../scripts/smooth-scroll.js').then(({ initSmoothScroll }) => initSmoothScroll(intensity));
}

onDOMReady(() => {
  initDeferredScripts();
  initDeferredMedia();
  loadAnimations();
  loadProductCards();
  loadSmoothScroll();
  initScrollRegions();
});

document.addEventListener('shopify:section:load', (event) => {
  loadAnimations(event.target);
  loadProductCards(event.target);
  initScrollRegions(event.target);
});
