/**
 * [data-scroll-region] diventa focusabile (WCAG 2.1.1) solo se scorre davvero e non contiene già elementi focusabili:
 * niente passaggi di Tab inutili dove è una griglia. initScrollRegions(root) da theme.js, anche dopo section:load.
 * Prima le letture di tutti gli elenchi, poi le scritture. L'observer nasce dopo quello di scrollbar-width.js: le
 * callback girano in ordine di creazione, e la sua scrittura sulla radice renderebbe forzate queste letture.
 */

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

function isScrollable(region) {
  return region.scrollWidth > region.clientWidth + 1 || region.scrollHeight > region.clientHeight + 1;
}

let observer = null;

function onResize(entries) {
  const states = entries.map(({ target }) => [target, isScrollable(target) && !target.querySelector(FOCUSABLE)]);
  for (const [region, focusable] of states) {
    if (focusable) {
      if (region.getAttribute('tabindex') !== '0') region.tabIndex = 0;
    } else if (region.hasAttribute('tabindex')) {
      region.removeAttribute('tabindex');
    }
  }
}

export function initScrollRegions(root = document) {
  observer ??= new ResizeObserver(onResize);
  root.querySelectorAll('[data-scroll-region]').forEach((region) => observer.observe(region));
}
