/**
 * <product-card>: selettore varianti della card (senza JS non compare). Al cambio la card si richiede con
 * section_id=product-card all'URL della variante o del prodotto collegato (combined listing) e si sostituiscono le
 * [data-card-part]. Risposte in cache per URL, richieste già all'hover o al focus. Importato da theme.js se serve.
 */

import { withProductSelectEvent } from './standard-events.js';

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
