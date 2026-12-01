/**
 * API del carrello condivise: ogni modifica passa da qui (Ajax Cart API con bundled section rendering di header e
 * di ogni <cart-items data-section-id>), così il markup resta tutto in Liquid.
 * API: postCart, refreshCartSections, renderCartSections, announceCartStatus, cartSectionIds, getHeaderSection.
 */

const cartRoot = () => `${window.Shopify?.routes?.root ?? '/'}cart/`;

export function getHeaderSection() {
  return document.querySelector('.section-header');
}

const sectionIdOf = (element) => element?.closest('.shopify-section')?.id.replace('shopify-section-', '');

/** Svuotato e reimpostato dopo un attimo: i lettori di schermo non rileggono un testo identico al precedente. */
let announceTimer;
export function announceCartStatus(message) {
  const regions = document.querySelectorAll('[data-cart-status]');
  regions.forEach((el) => (el.textContent = ''));
  clearTimeout(announceTimer);
  announceTimer = setTimeout(() => regions.forEach((el) => (el.textContent = message)), 100);
}

export function cartSectionIds() {
  const ids = [sectionIdOf(getHeaderSection())];
  document.querySelectorAll('cart-items[data-section-id]').forEach((el) => ids.push(el.dataset.sectionId));
  return [...new Set(ids.filter(Boolean))];
}

/** POST a cart/<endpoint>.js con FormData o oggetto; l'Error lanciato ha il messaggio di Shopify e `data`. */
export async function postCart(endpoint, body = {}) {
  const sections = cartSectionIds();
  const isForm = body instanceof FormData;

  if (isForm) {
    body.append('sections', sections.join(','));
    body.append('sections_url', window.location.pathname);
  } else {
    body = { ...body, sections, sections_url: window.location.pathname };
  }

  const response = await fetch(`${cartRoot()}${endpoint}.js`, {
    method: 'POST',
    headers: isForm
      ? { Accept: 'application/json' }
      : { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: isForm ? body : JSON.stringify(body),
  });
  const data = await response.json();

  if (!response.ok || data.status) {
    const error = new Error(data.description || data.message || 'Cart error');
    error.data = data;
    throw error;
  }
  return data;
}

/** Senza modifiche (es. dopo un errore). */
export async function refreshCartSections() {
  const root = window.Shopify?.routes?.root ?? '/';
  const response = await fetch(`${root}?sections=${cartSectionIds().join(',')}`);
  renderCartSections(await response.json());
}

const parse = (html) => new DOMParser().parseFromString(html, 'text/html');

export function renderCartSections(sections) {
  if (!sections) return;

  const header = getHeaderSection();
  const headerHtml = sections[sectionIdOf(header)];
  if (headerHtml) {
    const next = parse(headerHtml).querySelector('[data-header-cart]');
    const current = header.querySelector('[data-header-cart]');
    // Solo il contenuto: il cassetto, aperto dal link, deve poterci riportare il focus
    if (next && current) current.innerHTML = next.innerHTML;
  }

  document.querySelectorAll('cart-items[data-section-id]').forEach((cartItems) => {
    const html = sections[cartItems.dataset.sectionId];
    if (!html) return;
    const next = parse(html).querySelector('cart-items');
    if (!next) return;
    // Il contenuto, non l'elemento (restano i listener). Il focus torna sullo stesso id (per posizione: dopo una
    // rimozione è la riga successiva), altrimenti su [data-cart-focus].
    const active = document.activeElement;
    const hadFocus = cartItems.contains(active);
    const activeId = hadFocus ? active.id : '';
    cartItems.innerHTML = next.innerHTML;
    if (!hadFocus) return;
    const target = (activeId && document.getElementById(activeId)) || cartItems.querySelector('[data-cart-focus]');
    target?.focus({ preventScroll: true });
  });

  // Da qui passano tutte le modifiche: tema, Shopify.actions.updateCart, bfcache
  document.dispatchEvent(new CustomEvent('cart:sections-rendered'));
}
