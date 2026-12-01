/**
 * <product-specs> (sections/product-specs.liquid): "Mostra tutte" apre e chiude le righe oltre il limite
 * (data-expanded sul componente, le classi group-data-expanded/specs fanno il resto). Chiudendo, se il pulsante
 * finirebbe sopra lo schermo, la pagina lo riporta in vista.
 */

class ProductSpecs extends HTMLElement {
  connectedCallback() {
    this.toggle = this.querySelector('[data-specs-toggle]');
    this.toggle?.addEventListener('click', this.onToggle);
  }

  disconnectedCallback() {
    this.toggle?.removeEventListener('click', this.onToggle);
  }

  onToggle = () => {
    const expanded = !this.hasAttribute('data-expanded');
    this.toggleAttribute('data-expanded', expanded);
    this.toggle.setAttribute('aria-expanded', String(expanded));
    if (!expanded && this.toggle.getBoundingClientRect().top < 0) {
      this.toggle.scrollIntoView({ block: 'center' });
    }
  };
}

if (!customElements.get('product-specs')) {
  customElements.define('product-specs', ProductSpecs);
}
