/**
 * <shopify-account> montato all'intenzione per i clienti non connessi (data-account-template dell'header): appena
 * nella pagina prepara il login con Shop (iframe di shop.app, decine di script), che pesava sul TBT.
 * Shopify non documenta un metodo per aprire il foglio: con il mouse il componente sostituisce il link prima del
 * clic; al clic senza montaggio (tocco, tastiera) si monta e si preme il part signed-out-avatar, e se l'evento open
 * non arriva si va alla pagina di accesso. Link e pulsante hanno lo stesso aspetto.
 */

// Nei temi lo carica già content_for_header; si aggiunge se manca (non documentato con il componente in un <template>)
const ACCOUNT_SCRIPT = 'https://cdn.shopify.com/storefront/web-components/account.js';
const READY_TIMEOUT = 5000; // ms: definizione e primo disegno del pulsante, anche su rete lenta
const OPEN_TIMEOUT = 1500; // ms: dal clic all'evento open

function loadAccountScript() {
  if (customElements.get('shopify-account')) return;
  if (document.querySelector(`script[src^="${ACCOUNT_SCRIPT}"]`)) return;
  const script = document.createElement('script');
  script.type = 'module';
  script.src = ACCOUNT_SCRIPT;
  document.head.append(script);
}

/** Atteso fotogramma per fotogramma: il componente disegna dopo l'upgrade. */
function waitForButton(account, deadline) {
  return new Promise((resolve, reject) => {
    const check = () => {
      const button = account.shadowRoot?.querySelector('[part~="signed-out-avatar"]');
      if (button) resolve(button);
      else if (performance.now() > deadline || !account.isConnected) reject(new Error('account button not ready'));
      else requestAnimationFrame(check);
    };
    check();
  });
}

function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);
}

async function openAccount(account, fallbackUrl) {
  account.setAttribute('aria-busy', 'true');
  try {
    const deadline = performance.now() + READY_TIMEOUT;
    await withTimeout(customElements.whenDefined('shopify-account'), READY_TIMEOUT);
    const button = await waitForButton(account, deadline);
    const opened = new Promise((resolve) => account.addEventListener('open', resolve, { once: true }));
    // Focus prima del clic: alla chiusura torna qui, non su <body> (il link non c'è più)
    button.focus({ preventScroll: true });
    button.click();
    await withTimeout(opened, OPEN_TIMEOUT);
  } catch {
    window.location.href = fallbackUrl;
  } finally {
    account.removeAttribute('aria-busy');
  }
}

/**
 * @param {HTMLElement} root header
 * @param {AbortSignal} signal
 * @param {() => void} [onMount] chiamato dopo l'inserimento del componente
 */
export function setupDeferredAccount(root, signal, onMount) {
  const template = root.querySelector('template[data-account-template]');
  const link = root.querySelector('a[data-account-fallback]');
  if (!template || !link) return;

  link.setAttribute('aria-haspopup', 'dialog');
  let account = null;

  const mount = () => {
    if (account) return account;
    account = template.content.querySelector('shopify-account')?.cloneNode(true) ?? null;
    if (!account) return null;
    link.replaceWith(account);
    template.remove();
    loadAccountScript();
    onMount?.();
    return account;
  };

  // Il pacchetto da solo non avvia il login con Shop: si può scaricare già alla pressione
  link.addEventListener('pointerdown', loadAccountScript, { signal, once: true });
  link.addEventListener(
    'pointerenter',
    (event) => {
      if (event.pointerType === 'mouse') mount();
    },
    { signal },
  );
  link.addEventListener(
    'click',
    (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      const mounted = mount();
      if (mounted) openAccount(mounted, link.href);
      else window.location.href = link.href;
    },
    { signal },
  );
}
