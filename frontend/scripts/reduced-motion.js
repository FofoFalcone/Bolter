/** Letta a ogni chiamata: l'utente può cambiarla con la pagina aperta. */
export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
