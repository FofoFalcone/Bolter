/**
 * Avatar da connesso di <shopify-account>: foglio adottato nello shadow root (nessun part né variabile per lo stato).
 * - Hover senza `scale` (a 33,6 px l'iniziale saltava): il riscontro è il colore.
 * - Moneta 3D del login con Shop resa piatta (sfocava l'iniziale), con un solo disco viola sotto quello interno: con
 *   tre sfondi sullo stesso bordo curvo l'antialiasing lo sgranava. La rotazione di benvenuto (.animated) resta.
 * Classi interne: se Shopify le cambia si torna all'aspetto predefinito, senza errori. `:host` alza la specificità.
 */

const CSS = `
  :host .account-button__avatar:hover {
    scale: none;
  }

  :host .account-button--shop-customer:not(.animated),
  :host .account-button--shop-customer:not(.animated) .account-button__coin-front {
    transform-style: flat;
    backface-visibility: visible;
  }

  :host .account-button--shop-customer:not(.animated)::after,
  :host .account-button--shop-customer:not(.animated) .account-button__coin-front::before,
  :host .account-button--shop-customer:not(.animated) .account-button__coin-back {
    display: none;
  }

  :host .account-button--shop-customer:not(.animated) {
    background-color: transparent;
  }

  :host .account-button--shop-customer:not(.animated) .account-button__coin-front:not(.account-button__coin-front--has-image) {
    isolation: isolate;
    background-color: var(--shop-brand-color);
  }

  :host .account-button--shop-customer:not(.animated) .account-button__coin-front:not(.account-button__coin-front--has-image)::before {
    display: block;
    inset: var(--ring-width);
    width: auto;
    height: auto;
    transform: none;
    background-color: var(--shopify-account-signed-in-avatar-color-background, var(--shopify-account-color-accent));
  }

  :host .account-button--shop-customer:not(.animated) .account-button__coin-front:not(.account-button__coin-front--has-image)::after {
    display: none;
  }

  @media (prefers-reduced-motion: no-preference) {
    :host .account-button--shop-customer:not(.animated) .account-button__coin-front::before {
      transition: background-color var(--timing-short) var(--easing-default);
    }
  }
`;

let sheet;

/** A ogni connessione dell'header: il theme editor ricrea il componente. */
export function refineAccountAvatar(root) {
  const accounts = root.querySelectorAll('shopify-account');
  if (!accounts.length) return;

  customElements.whenDefined('shopify-account').then(() => {
    if (!sheet) {
      sheet = new CSSStyleSheet();
      sheet.replaceSync(CSS);
    }
    accounts.forEach(({ shadowRoot }) => {
      if (shadowRoot && !shadowRoot.adoptedStyleSheets.includes(sheet)) {
        shadowRoot.adoptedStyleSheets = [...shadowRoot.adoptedStyleSheets, sheet];
      }
    });
  });
}
