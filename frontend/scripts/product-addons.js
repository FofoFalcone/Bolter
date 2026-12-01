/**
 * <product-addons>: blocco "Accessori" di main-product. Con data-url richiede i prodotti complementari (Product
 * Recommendations API, sections/product-addons.liquid) al posto dello scheletro; senza righe sparisce (nell'editor
 * mostra l'avviso). Le caselle non sono campi del form: product-page.js chiede selectedItems() e aggiunge tutto
 * con una sola chiamata a cart/add.js.
 */

class ProductAddons extends HTMLElement {
  connectedCallback() {
    this.addEventListener('change', this.onChange);
    if (this.dataset.url) this.load();
    else this.toggleEmpty();
  }

  disconnectedCallback() {
    this.removeEventListener('change', this.onChange);
    this.request?.abort();
  }

  async load() {
    this.request = new AbortController();
    try {
      const response = await fetch(this.dataset.url, { signal: this.request.signal, priority: 'low' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const html = new DOMParser().parseFromString(await response.text(), 'text/html');
      const next = html.querySelector('[data-addons-list]');
      const current = this.querySelector('[data-addons-list]');
      if (next && current) current.replaceWith(document.importNode(next, true));
      else current?.replaceChildren();
    } catch (error) {
      if (error.name === 'AbortError') return;
      this.querySelector('[data-addons-list]')?.replaceChildren();
    }
    this.toggleEmpty();
  }

  /** Nessun accessorio: il blocco sparisce, nel theme editor resta l'avviso. */
  toggleEmpty() {
    const empty = !this.querySelector('[data-addon]');
    const notice = this.querySelector('[data-addons-empty]');
    if (notice) notice.hidden = !empty;
    this.hidden = empty && !notice;
  }

  onChange = (event) => {
    const select = event.target.closest('[data-addon-variant]');
    if (!select) return;
    const row = select.closest('[data-addon]');
    const input = row.querySelector('[data-addon-input]');
    input.value = select.value;
    const price = row.querySelector('[data-addon-price]');
    const html = select.selectedOptions[0]?.dataset.priceHtml;
    if (price && html) price.innerHTML = html;
  };

  /** Righe spuntate nel formato di cart/add.js. */
  selectedItems() {
    return Array.from(this.querySelectorAll('[data-addon-input]:checked')).map((input) => ({
      id: Number(input.value),
      quantity: 1,
    }));
  }

  reset() {
    this.querySelectorAll('[data-addon-input]:checked').forEach((input) => (input.checked = false));
  }
}

if (!customElements.get('product-addons')) {
  customElements.define('product-addons', ProductAddons);
}
