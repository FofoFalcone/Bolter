/**
 * <product-card>: selettore varianti della card (senza JS non compare). Al cambio la card si richiede con
 * section_id=product-card all'URL della variante o del prodotto collegato (combined listing) e si sostituiscono le
 * [data-card-part]. Risposte in cache per URL, richieste già all'hover o al focus.
 * Aggiunta rapida: il form [data-quick-add-form] va in cart/add.js come il form della pagina prodotto.
 * Importato da theme.js (e dalle section che inseriscono card) se una card ha campioni o aggiunta rapida.
 */

import { postCart, renderCartSections } from './cart-api.js';
import { fetchAjaxCart, withCartEvent, withProductSelectEvent } from './standard-events.js';

const ADDED_STATE_MS = 2000;

const SECTION_ID = 'product-card';
const cache = new Map();

function load(url) {
  let request = cache.get(url);
  if (!request) {
    request = fetch(url).then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.text();
    });
    request.catch(() => cache.delete(url));
    cache.set(url, request);
  }
  return request;
}

class ProductCard extends HTMLElement {
  connectedCallback() {
    this.abort = new AbortController();
    const { signal } = this.abort;
    this.addEventListener('change', this.onChange, { signal });
    this.addEventListener('pointerover', this.onIntent, { signal });
    this.addEventListener('focusin', this.onIntent, { signal });
    this.addEventListener('submit', this.onSubmit, { signal });
  }

  disconnectedCallback() {
    this.abort?.abort();
  }

  sourceUrl(input) {
    const { productUrl, variantId, optionValueId } = input.dataset;
    const url = new URL(productUrl || this.dataset.productUrl, window.location.origin);
    if (!productUrl) {
      if (variantId) url.searchParams.set('variant', variantId);
      else url.searchParams.set('option_values', optionValueId);
    }
    url.searchParams.set('section_id', SECTION_ID);
    return url.toString();
  }

  onIntent = (event) => {
    const input = event.target.closest('label')?.control ?? event.target.closest('input[data-option-value-id]');
    if (input?.matches('[data-option-value-id]') && !input.disabled) load(this.sourceUrl(input)).catch(() => {});
  };

  onChange = (event) => {
    const input = event.target.closest('input[data-option-value-id]');
    if (input) this.select(input);
  };

  async select(input) {
    const request = (this.request = Symbol());
    this.setAttribute('aria-busy', 'true');
    try {
      await withProductSelectEvent({
        target: this,
        product: { id: this.dataset.productGid, title: this.dataset.productTitle, handle: this.dataset.productHandle },
        selectedOptions: [{ name: input.dataset.optionName, value: input.value }],
        resolveVariant: async () => {
          const html = new DOMParser().parseFromString(await load(this.sourceUrl(input)), 'text/html');
          const next = html.querySelector('product-card');
          // Una scelta più recente vince: l'evento si risolve comunque, la card non cambia
          if (next && request === this.request) this.update(next);
          const payload = html.querySelector('s-view-event[view-event-payload]')?.getAttribute('view-event-payload');
          return payload ? JSON.parse(payload).product?.selectedVariant ?? null : null;
        },
      });
    } catch (error) {
      console.error('[product-card] aggiornamento della card non riuscito', error);
    } finally {
      if (request === this.request) this.removeAttribute('aria-busy');
    }
  }

  onSubmit = async (event) => {
    const form = event.target.closest('[data-quick-add-form]');
    if (!form) return;
    event.preventDefault();
    const button = form.querySelector('[data-quick-add]');
    if (button.getAttribute('aria-busy') === 'true') return;

    const formData = new FormData(form);
    const label = button.getAttribute('aria-label');
    button.setAttribute('aria-busy', 'true');
    try {
      const data = await withCartEvent({
        target: this,
        eventClass: 'CartLinesUpdateEvent',
        // Contesti ammessi: product | cart | dialog; l'aggiunta dalla card è una scelta sul prodotto
        payload: { action: 'add', context: 'product', lines: [{ merchandiseId: String(formData.get('id')), quantity: 1 }] },
        run: () => postCart('add', formData),
        getCart: fetchAjaxCart,
      });
      renderCartSections(data.sections);
      button.removeAttribute('aria-busy');
      button.dataset.state = 'added';
      button.setAttribute('aria-label', button.dataset.labelAdded);
      setTimeout(() => {
        delete button.dataset.state;
        button.setAttribute('aria-label', label);
      }, ADDED_STATE_MS);

      document.dispatchEvent(new CustomEvent('cart:item-added', { detail: data }));
      // Cassetto assente o non ancora definito (cart.js è differito): il toast è l'unico riscontro
      if (!customElements.get('cart-drawer')) {
        const { showCartAddedToast } = await import('./toast.js');
        showCartAddedToast();
      }
    } catch (error) {
      button.removeAttribute('aria-busy');
      const { showToast } = await import('./toast.js');
      showToast(error.data ? error.message : button.dataset.errorMessage, { tone: 'error' });
    }
  };

  update(next) {
    this.querySelectorAll('[data-card-part]').forEach((part) => {
      const replacement = next.querySelector(`[data-card-part="${part.dataset.cardPart}"]`);
      if (!replacement) return;
      // `sizes` del contesto (griglia, galleria): il server non lo conosce
      const current = part.querySelector('img[sizes]');
      if (current) {
        replacement.querySelectorAll('img[sizes]').forEach((image) => {
          image.sizes = current.sizes;
          image.loading = 'eager';
        });
      }
      // Il contenuto, non l'elemento: restano le classi del contesto (es. layout 'fill')
      part.replaceChildren(...replacement.childNodes);
    });

    const href = next.querySelector('[data-card-link]')?.getAttribute('href');
    if (!href) return;
    this.querySelectorAll('[data-card-link]').forEach((link) => link.setAttribute('href', href));
    this.querySelectorAll('[data-quick-view-url]').forEach((trigger) => (trigger.dataset.quickViewUrl = href));
  }
}

if (!customElements.get('product-card')) {
  customElements.define('product-card', ProductCard);
}
