/**
 * --scrollbar-width su <html>, per compensare la barra quando un pannello blocca lo scroll (scroll-lock.css). A pagina
 * bloccata resta l'ultima misura. Letture prima, una scrittura solo se cambia; observer creato prima di quello di
 * scroll-regions.js (ordine in theme.js).
 * Proprietà registrata non ereditata con @property in scroll-lock.css, così la scrittura ricalcola solo <html>: va
 * letta solo lì. Niente CSS.registerProperty da JS: a pagina già stilizzata ricalcola lo stile di tutti gli elementi.
 */

export function initScrollbarWidth() {
  const root = document.documentElement;
  new ResizeObserver(() => {
    if (getComputedStyle(root).overflowY === 'hidden') return;
    const width = `${window.innerWidth - root.clientWidth}px`;
    const current = root.style.getPropertyValue('--scrollbar-width') || '0px';
    if (current !== width) root.style.setProperty('--scrollbar-width', width);
  }).observe(root);
}
