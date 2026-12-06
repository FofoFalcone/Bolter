/**
 * Prodotti consigliati: <product-recommendations> (sections/product-recommendations.liquid). Poco prima che la
 * section entri nello schermo richiede data-url (Product Recommendations API) e sostituisce lo scheletro.
 * Senza consigli o con un errore la section sparisce (fuori dal theme editor).
 */

import { initScrollRegions } from '@/scripts/scroll-regions.js';

class ProductRecommendations extends HTMLElement {
  connectedCallback() {
    if (!this.dataset.url || this.dataset.loaded) return;
    this.observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        this.observer.disconnect();
        this.load();
      },
      { rootMargin: '0px 0px 400px 0px' },
    );
    this.observer.observe(this);
  }

  disconnectedCallback() {
    this.observer?.disconnect();
    this.request?.abort();
  }

  async load() {
    this.request = new AbortController();
    // Import dinamico in parallelo alla richiesta: statico finirebbe nei file di questo entrypoint. Si inserisce
    // a modulo pronto, così le card da animare non compaiono per un fotogramma prima di essere nascoste.
    const animations = import('@/scripts/animations.js').catch(() => null);
    try {
      const response = await fetch(this.dataset.url, { signal: this.request.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const html = new DOMParser().parseFromString(await response.text(), 'text/html');
      const next = html.querySelector('product-recommendations [data-recommendations-content]');
      const current = this.querySelector('[data-recommendations-content]');
      if (!next || !current || !next.children.length) {
        this.hide();
        return;
      }
      const { initAnimations } = (await animations) ?? {};
      this.dataset.loaded = 'true';
      current.replaceWith(document.importNode(next, true));
      initScrollRegions(this);

      initAnimations?.(this, { animateInView: true });
      if (this.querySelector('product-card :is([data-card-swatches], [data-quick-add-form])')) import('@/scripts/product-card.js');
    } catch (error) {
      if (error.name !== 'AbortError') this.hide();
    }
  }

  /** Nel theme editor resta l'avviso renderizzato dal server. */
  hide() {
    if (window.Shopify?.designMode) return;
    this.closest('.shopify-section')?.setAttribute('hidden', '');
  }
}

if (!customElements.get('product-recommendations')) {
  customElements.define('product-recommendations', ProductRecommendations);
}
