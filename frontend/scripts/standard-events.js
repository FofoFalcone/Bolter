/**
 * Standard storefront events and actions: https://shopify.dev/docs/api/storefront-events-and-actions
 * Il tema emette gli eventi shopify:* e configura Shopify.actions (updateCart, openCart). Libreria ufficiale dal CDN
 * con import dinamico: se non si carica, il tema funziona senza eventi. Regole in CLAUDE.md.
 * API: withCartEvent, withProductSelectEvent, withCollectionUpdateEvent, withSearchUpdateEvent,
 * configureStorefrontActions, initStandardEvents.
 */

import { announceCartStatus, refreshCartSections } from './cart-api.js';

const STANDARD_EVENTS_URL = 'https://cdn.shopify.com/storefront/standard-events.js';

let libraryPromise;

/** Una sola volta; null se non disponibile. */
export function loadStandardEvents() {
  libraryPromise ??= import(/* @vite-ignore */ STANDARD_EVENTS_URL).catch((error) => {
    console.warn('[standard-events] libreria non caricata: eventi standard disattivati', error);
    return null;
  });
  return libraryPromise;
}

async function defineViewEventElement() {
  const SE = await loadStandardEvents();
  if (SE?.createViewEventElement && !customElements.get('s-view-event')) {
    customElements.define('s-view-event', SE.createViewEventElement());
  }
}

async function dispatchPageView() {
  const SE = await loadStandardEvents();
  if (!SE?.PageViewEvent) return;
  const dispatch = () =>
    document.dispatchEvent(
      new SE.PageViewEvent({
        page: {
          template: document.documentElement.dataset.template ?? '',
          title: document.title,
          url: window.location.href,
        },
      }),
    );
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', dispatch, { once: true });
  else dispatch();
}

const errorCodeFor = (error) => (error?.data?.status === 422 ? 'INVALID' : 'SERVICE_UNAVAILABLE');

/** Un 4xx dell'Ajax Cart API è una modifica rifiutata (userErrors), non un guasto. */
const isDeclined = (error) => typeof error?.data?.status === 'number' && error.data.status < 500;

/**
 * Operazione sul carrello avvolta nel suo evento, emesso PRIMA della richiesta: la promise si risolve con il carrello
 * (o con userErrors), o si rifiuta con shopify:cart:error.
 * @param {'CartLinesUpdateEvent'|'CartNoteUpdateEvent'|'CartDiscountUpdateEvent'|'CartAttributesUpdateEvent'} options.eventClass
 * @param {() => Promise<object>} [options.getCart]  carrello Ajax, se `run` non lo restituisce
 */
export async function withCartEvent({ target, eventClass, payload, run, getCart }) {
  const SE = await loadStandardEvents();
  const EventClass = SE?.[eventClass];
  const deferred = EventClass?.createPromise();
  if (deferred) target.dispatchEvent(new EventClass({ ...payload, promise: deferred.promise }));

  try {
    const result = await run();
    if (deferred) {
      const ajaxCart = getCart ? await getCart() : result;
      deferred.resolve({ cart: EventClass.createCartFromAjaxResponse(ajaxCart), userErrors: [], warnings: [] });
    }
    return result;
  } catch (error) {
    if (deferred) {
      if (isDeclined(error)) {
        const ajaxCart = await fetchAjaxCart().catch(() => null);
        deferred.resolve({
          cart: ajaxCart ? EventClass.createCartFromAjaxResponse(ajaxCart) : null,
          userErrors: [{ code: errorCodeFor(error), field: [], message: error.message }],
          warnings: [],
        });
      } else {
        if (SE?.CartErrorEvent) {
          target.dispatchEvent(new SE.CartErrorEvent({ error: error.message, code: errorCodeFor(error) }));
        }
        deferred.reject(error);
      }
    }
    throw error;
  }
}

export async function fetchAjaxCart() {
  const response = await fetch(`${window.Shopify?.routes?.root ?? '/'}cart.js`, {
    headers: { Accept: 'application/json' },
  });
  return response.json();
}

/** shopify:product:select: la promise si risolve con la variante del server, o null se la combinazione non esiste. */
export async function withProductSelectEvent({ target, product, selectedOptions, resolveVariant }) {
  const SE = await loadStandardEvents();
  const deferred = SE?.ProductSelectEvent?.createPromise();
  if (deferred) target.dispatchEvent(new SE.ProductSelectEvent({ product, selectedOptions, promise: deferred.promise }));
  try {
    const variant = await resolveVariant();
    deferred?.resolve({ variant: variant ?? null });
    return variant;
  } catch (error) {
    deferred?.reject(error);
    throw error;
  }
}

/**
 * shopify:collection:update: `run` restituisce i prodotti trovati; si rifiuta anche se superato da una modifica.
 * @param {object} options.payload  { collection, productFilters?, sortKey? }
 */
export async function withCollectionUpdateEvent({ target, payload, run }) {
  const SE = await loadStandardEvents();
  const deferred = SE?.CollectionUpdateEvent?.createPromise();
  if (deferred) target.dispatchEvent(new SE.CollectionUpdateEvent({ ...payload, promise: deferred.promise }));
  try {
    const productsCount = await run();
    deferred?.resolve({ productsCount });
    return productsCount;
  } catch (error) {
    deferred?.reject(error);
    throw error;
  }
}

/**
 * shopify:search:update: `run` restituisce `totalCount`; si rifiuta anche se superata da una modifica.
 * @param {object} options.payload  { search: { query, productFilters?, sortKey } }
 */
export async function withSearchUpdateEvent({ target, payload, run }) {
  const SE = await loadStandardEvents();
  const deferred = SE?.SearchUpdateEvent?.createPromise();
  if (deferred) target.dispatchEvent(new SE.SearchUpdateEvent({ ...payload, promise: deferred.promise }));
  try {
    const totalCount = await run();
    deferred?.resolve({ totalCount });
    return totalCount;
  } catch (error) {
    deferred?.reject(error);
    throw error;
  }
}

/**
 * Modifica da Shopify.actions.updateCart: con il carrello in vista basta l'annuncio live, altrimenti un toast.
 * toast.js (e Motion) si caricano solo qui, fuori dal bundle globale.
 */
function notifyExternalCartUpdate() {
  const element = document.querySelector('cart-drawer');
  // Cassetto non ancora definito: il toast porta alla pagina carrello
  const drawer = typeof element?.open === 'function' ? element : null;
  const message = document.querySelector('[data-cart-status]')?.dataset.updated;
  if (element?.querySelector('dialog')?.open || document.documentElement.dataset.template === 'cart') {
    if (message) announceCartStatus(message);
    return;
  }
  import('./toast.js')
    .then(({ showCartUpdatedToast }) => showCartUpdatedToast(drawer))
    .catch(() => {});
}

/**
 * Chiamata dal listener registrato nel layout prima di content_for_header, così precede le app: solo la prima
 * configure() di ogni azione ha effetto.
 */
export function configureStorefrontActions() {
  const actions = window.Shopify?.actions;
  if (!actions) return;

  // Shopify emette già gli eventi cart:*: qui solo il rendering, senza eventi doppi, e il riscontro al cliente
  actions.updateCart?.configure?.({
    eventTarget: () => document.querySelector('cart-items'),
    async handler(defaultHandler) {
      const result = await defaultHandler();
      await refreshCartSections();
      notifyExternalCartUpdate();
      return { ...result, detail: { ...result?.detail, handledBy: 'theme' } };
    },
  });

  actions.openCart?.configure?.({
    handler() {
      const drawer = document.querySelector('cart-drawer');
      if (drawer?.open) drawer.open();
      else window.location.href = `${window.Shopify?.routes?.root ?? '/'}cart`;
    },
  });
}

/** Chiamata da theme.js su ogni pagina. */
export function initStandardEvents() {
  window.bolterTheme = { ...window.bolterTheme, configureStorefrontActions };
  loadStandardEvents();
  defineViewEventElement();
  dispatchPageView();

  // Dal bfcache il carrello può essere cambiato nel frattempo
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) refreshCartSections().catch(() => {});
  });
}
