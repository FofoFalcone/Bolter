/**
 * Stato di invio dei form: custom element <contact-form> (sections/contact-form.liquid, newsletter.liquid,
 * blocco Newsletter del footer). Il form resta nativo, con ricaricamento: serve a hCaptcha, che può reindirizzare
 * a /challenge.
 */

class ContactForm extends HTMLElement {
  connectedCallback() {
    this.form = this.querySelector('form');
    this.button = this.querySelector('[data-contact-submit]');
    this.label = this.querySelector('[data-contact-label]');
    if (!this.form || !this.button || !this.label) return;

    this.idleLabel = this.label.textContent;
    this.abort = new AbortController();
    const { signal } = this.abort;
    this.form.addEventListener('submit', this.onSubmit, { signal });
    // Ritorno con "indietro" (bfcache): il pulsante torna utilizzabile
    window.addEventListener('pageshow', this.reset, { signal });
  }

  disconnectedCallback() {
    this.abort?.abort();
  }

  onSubmit = (event) => {
    if (this.button.getAttribute('aria-busy') === 'true') {
      event.preventDefault();
      return;
    }
    this.button.setAttribute('aria-busy', 'true');
    this.label.textContent = this.dataset.sendingLabel || this.idleLabel;
  };

  reset = () => {
    this.button.removeAttribute('aria-busy');
    this.label.textContent = this.idleLabel;
  };
}

if (!customElements.get('contact-form')) {
  customElements.define('contact-form', ContactForm);
}
