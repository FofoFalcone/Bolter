/**
 * Carrello: <cart-items> (pagina e cassetto), <cart-discount>, <cart-attributes>, <cart-drawer>,
 * <cart-recommendations> (consigli nel cassetto).
 * Markup: sections/main-cart.liquid, sections/cart-drawer.liquid, snippets/cart-*.liquid. Senza JS tutto
 * funziona con il form verso routes.cart_url. Le chiamate passano da scripts/cart-api.js.
 * Il cassetto è un <dialog> nativo; Shopify.actions.openCart è configurata in scripts/standard-events.js.
 */

import { animate } from 'motion/mini';
import { spring } from 'motion';
import {
  announceCartStatus as announce,
  postCart,
  refreshCartSections,
  renderCartSections,
} from '../scripts/cart-api.js';
import { prefersReducedMotion } from '../scripts/reduced-motion.js';
import { syncQuantitySteps } from '../scripts/quantity-steps.js';
import { fetchAjaxCart, withCartEvent } from '../scripts/standard-events.js';
import { showToast } from '../scripts/toast.js';

const QUANTITY_DEBOUNCE_MS = 400;
const NOTE_DEBOUNCE_MS = 600;
// Senza rimbalzo: a fine barra scoprirebbe un tratto vuoto a sinistra
const PROGRESS_SPRING = { type: spring, visualDuration: 0.6, bounce: 0 };

/** Annunciato insieme all'esito di una modifica. */
function freeShippingText() {
  return document.querySelector('[data-free-shipping-text]')?.textContent.trim().replace(/\s+/g, ' ') ?? '';
}

class CartItems extends HTMLElement {
  connectedCallback() {
    this.timers = new Map();
    this.onChange = this.onChange.bind(this);
    this.onClick = this.onClick.bind(this);
    this.onInput = this.onInput.bind(this);
    this.onSectionsRendered = this.onSectionsRendered.bind(this);
    this.addEventListener('change', this.onChange);
    this.addEventListener('click', this.onClick);
    this.addEventListener('input', this.onInput);
    document.addEventListener('cart:sections-rendered', this.onSectionsRendered);
    this.shippingProgress = this.currentShippingProgress();
  }

  disconnectedCallback() {
    this.removeEventListener('change', this.onChange);
    this.removeEventListener('click', this.onClick);
    this.removeEventListener('input', this.onInput);
    document.removeEventListener('cart:sections-rendered', this.onSectionsRendered);
    this.timers.forEach(clearTimeout);
  }

  currentShippingProgress() {
    const bar = this.querySelector('[data-free-shipping]');
    return bar ? Number(bar.dataset.progress) : 0;
  }

  /** La barra arriva già col valore nuovo: si anima dal precedente prima che il browser la disegni. */
  onSectionsRendered() {
    const from = this.shippingProgress;
    const to = this.currentShippingProgress();
    this.shippingProgress = to;

    const bar = this.querySelector('[data-free-shipping]');
    if (!bar || from === to || prefersReducedMotion()) return;

    animate(bar.querySelector('[data-free-shipping-fill]'), { translate: [`${from - 100}%`, `${to - 100}%`] }, PROGRESS_SPRING);
    if (to === 100) {
      animate(bar.querySelector('[data-free-shipping-icon]'), { scale: [0.5, 1], opacity: [0, 1] }, { duration: 0.3, delay: 0.3, ease: [0.22, 1, 0.36, 1] });
    }
  }

  onChange(event) {
    const input = event.target.closest('[data-quantity-input]');
    if (!input) return;
    const line = input.closest('[data-line]');
    clearTimeout(this.timers.get(line.dataset.key));
    this.timers.set(
      line.dataset.key,
      setTimeout(() => this.updateLine(line, Math.max(0, Number(input.value) || 0)), QUANTITY_DEBOUNCE_MS),
    );
  }

  onInput(event) {
    const quantity = event.target.closest('[data-quantity-input]');
    if (quantity) {
      syncQuantitySteps(quantity.closest('[data-quantity]'));
      return;
    }

    const note = event.target.closest('[data-cart-note]');
    if (!note) return;
    clearTimeout(this.timers.get('note'));
    this.timers.set(
      'note',
      setTimeout(
        () =>
          withCartEvent({
            target: this,
            eventClass: 'CartNoteUpdateEvent',
            payload: { context: this.eventContext, note: note.value },
            run: () => postCart('update', { note: note.value }),
          }).catch(() => showToast(note.dataset.errorMessage, { tone: 'error' })),
        NOTE_DEBOUNCE_MS,
      ),
    );
  }

  get eventContext() {
    return this.closest('dialog') ? 'dialog' : 'cart';
  }

  onClick(event) {
    const remove = event.target.closest('[data-cart-remove]');
    if (remove) {
      event.preventDefault();
      this.updateLine(remove.closest('[data-line]'), 0);
      return;
    }

    const step = event.target.closest('button[data-quantity-step]');
    if (step && step.getAttribute('aria-disabled') !== 'true') {
      const box = step.closest('[data-quantity]');
      const input = box.querySelector('[data-quantity-input]');
      if (step.dataset.quantityStep === 'up') input.stepUp();
      else input.stepDown();
      input.dispatchEvent(new Event('change', { bubbles: true }));
      // Subito: il debounce lascerebbe il pulsante attivo oltre il limite
      syncQuantitySteps(box);
    }
  }

  async updateLine(line, quantity) {
    const errorBox = line.querySelector('[data-line-error]');
    errorBox.hidden = true;
    line.setAttribute('aria-busy', 'true');
    line.classList.add('opacity-50', 'pointer-events-none');

    const collapsing = quantity === 0 ? this.collapse(line) : null;

    try {
      const data = await withCartEvent({
        target: this,
        eventClass: 'CartLinesUpdateEvent',
        payload: {
          action: quantity === 0 ? 'remove' : 'update',
          context: this.eventContext,
          lines: [{ id: line.dataset.key, quantity }],
        },
        run: () => postCart('change', { id: line.dataset.key, quantity }),
      });
      await collapsing;
      renderCartSections(data.sections);
      announce(`${document.querySelector('[data-cart-status]')?.dataset.updated ?? ''} ${freeShippingText()}`.trim());
      document.dispatchEvent(new CustomEvent('cart:updated', { detail: data }));
    } catch (error) {
      await collapsing;
      // Stato reale del carrello prima dell'errore: la riga può essere stata chiusa
      await refreshCartSections().catch(() => {});
      const restored = document.getElementById(line.id) ?? line;
      const box = restored.querySelector('[data-line-error]');
      if (box) {
        box.textContent = error.message;
        box.hidden = false;
      }
    } finally {
      line.removeAttribute('aria-busy');
      line.classList.remove('opacity-50', 'pointer-events-none');
    }
  }

  collapse(line) {
    if (prefersReducedMotion()) return Promise.resolve();
    const height = line.getBoundingClientRect().height;
    line.style.overflow = 'hidden';
    return animate(
      line,
      { height: [`${height}px`, '0px'], opacity: [1, 0], paddingTop: '0px', paddingBottom: '0px' },
      { duration: 0.3, ease: [0.4, 0, 0.2, 1] },
    );
  }
}

/**
 * Codici sconto: `discount` è l'elenco completo (sostituisce i presenti). Un codice non applicabile non è un errore
 * della richiesta (applicable: false): si toglie subito, senza evento (non è una scelta del cliente).
 * <cart-items> viene ri-renderizzato: messaggio e focus vanno al nuovo componente, ritrovato con l'id del campo.
 */
class CartDiscount extends HTMLElement {
  connectedCallback() {
    this.onClick = this.onClick.bind(this);
    this.onKeyDown = this.onKeyDown.bind(this);
    this.addEventListener('click', this.onClick);
    this.addEventListener('keydown', this.onKeyDown);
  }

  disconnectedCallback() {
    this.removeEventListener('click', this.onClick);
    this.removeEventListener('keydown', this.onKeyDown);
  }

  get codes() {
    try {
      return JSON.parse(this.dataset.codes || '[]');
    } catch {
      return [];
    }
  }

  get input() {
    return this.querySelector('[data-discount-input]');
  }

  message(name, code = '') {
    return (this.dataset[`message${name}`] ?? '').replace('[code]', code);
  }

  onKeyDown(event) {
    if (event.key === 'Enter' && event.target.matches('[data-discount-input]')) {
      event.preventDefault();
      this.apply();
    }
  }

  onClick(event) {
    if (event.target.closest('[data-discount-apply]')) {
      this.apply();
      return;
    }
    const remove = event.target.closest('[data-discount-remove]');
    if (remove) {
      const code = remove.dataset.discountRemove;
      this.update(
        this.codes.filter((existing) => existing !== code),
        { announce: this.message('Removed', code) },
      );
    }
  }

  apply() {
    const code = this.input?.value.trim() ?? '';
    if (!code) {
      this.showError(this.message('Empty'));
      return;
    }
    if (this.codes.some((existing) => existing.toLowerCase() === code.toLowerCase())) {
      this.showError(this.message('Duplicate', code));
      return;
    }
    this.update([...this.codes, code], { added: code });
  }

  /** `added`: codice appena inserito, da controllare. */
  async update(codes, { added = null, announce: message = '' } = {}) {
    if (this.getAttribute('aria-busy') === 'true') return;
    const inputId = this.input?.id;
    this.setBusy(true);
    this.showError('');

    let error = '';
    try {
      let data = await withCartEvent({
        target: this,
        eventClass: 'CartDiscountUpdateEvent',
        payload: { discountCodes: codes.map((code) => ({ code })) },
        run: () => postCart('update', { discount: codes.join(',') }),
      });

      if (added) {
        const entry = data.discount_codes?.find((item) => item.code.toLowerCase() === added.toLowerCase());
        if (!entry?.applicable) {
          error = this.message('Invalid', added);
          data = await postCart('update', { discount: codes.filter((code) => code !== added).join(',') });
        } else {
          message = this.message('Applied', entry.code);
        }
      }

      renderCartSections(data.sections);
      document.dispatchEvent(new CustomEvent('cart:updated', { detail: data }));
    } catch {
      error = this.message('Error');
      this.setBusy(false);
    }

    const current = (inputId && document.getElementById(inputId)?.closest('cart-discount')) || this;
    if (error) {
      if (added && current.input) current.input.value = added;
      current.showError(error);
      current.input?.focus();
    } else if (message) {
      showToast(message);
      announce(freeShippingText());
      current.input?.focus();
    }
  }

  setBusy(busy) {
    const button = this.querySelector('[data-discount-apply]');
    const label = this.querySelector('[data-discount-label]');
    this.setAttribute('aria-busy', String(busy));
    if (!button || !label) return;
    button.setAttribute('aria-busy', String(busy));
    button.disabled = busy;
    this.idleLabel ??= label.textContent;
    label.textContent = busy ? this.dataset.labelBusy : this.idleLabel;
  }

  showError(text) {
    const box = this.querySelector('[data-discount-error]');
    if (box) box.textContent = text;
    if (text) this.input?.setAttribute('aria-invalid', 'true');
    else this.input?.removeAttribute('aria-invalid');
    // Nel cassetto il campo è in un <details>: con un errore deve essere visibile
    const details = this.querySelector('details');
    if (text && details) details.open = true;
  }
}

/**
 * Attributi: salvati senza ricaricare le section, per non perdere il cursore. La richiesta manda solo i campi del
 * tema (Shopify unisce gli altri), l'evento vuole l'elenco completo, attributi delle app compresi.
 */
class CartAttributes extends HTMLElement {
  connectedCallback() {
    this.onChange = this.onChange.bind(this);
    this.onInput = this.onInput.bind(this);
    this.addEventListener('change', this.onChange);
    this.addEventListener('input', this.onInput);
  }

  disconnectedCallback() {
    this.removeEventListener('change', this.onChange);
    this.removeEventListener('input', this.onInput);
    // Ri-rendering durante la digitazione: il messaggio in sospeso si salva comunque
    if (this.timer) this.enqueueSave();
  }

  get savedValues() {
    try {
      return JSON.parse(this.dataset.attributes || '{}');
    } catch {
      return {};
    }
  }

  get fields() {
    return this.querySelectorAll('[data-attribute]');
  }

  /** Senza confezione spuntata il messaggio non vale, anche se il testo resta nel campo. */
  collect() {
    const values = {};
    this.fields.forEach((field) => {
      if (field.type === 'checkbox') values[field.dataset.attribute] = field.checked ? field.value : '';
      else values[field.dataset.attribute] = field.value.trim();
    });
    const wrap = this.querySelector('[data-attribute-wrap]');
    const message = this.querySelector('[data-attribute-message]');
    if (wrap && !wrap.checked && message) values[message.dataset.attribute] = '';
    return values;
  }

  onInput(event) {
    if (!event.target.matches('[data-attribute-message]')) return;
    this.setStatus('');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.enqueueSave(), NOTE_DEBOUNCE_MS);
  }

  onChange(event) {
    if (event.target.matches('[data-attribute]')) this.enqueueSave();
  }

  /** Una richiesta alla volta: due modifiche ravvicinate non arrivano in ordine inverso. */
  enqueueSave() {
    clearTimeout(this.timer);
    this.timer = null;
    this.queue = (this.queue ?? Promise.resolve()).then(() => this.save());
  }

  async save() {
    const dateField = this.querySelector('[data-attribute-date]');
    const dateIsInvalid = dateField && !dateField.validity.valid;
    if (dateIsInvalid) dateField.setAttribute('aria-invalid', 'true');
    else dateField?.removeAttribute('aria-invalid');
    if (dateIsInvalid) {
      this.setStatus('');
      this.showError(this.dataset.dateError);
      return;
    }

    const values = this.collect();
    const saved = this.savedValues;
    this.showError('');
    if (Object.entries(values).every(([key, value]) => (saved[key] ?? '') === value)) return;

    const next = Object.fromEntries(Object.entries({ ...saved, ...values }).filter(([, value]) => value !== ''));
    this.setStatus(this.dataset.saving);

    try {
      await withCartEvent({
        // Elemento già sostituito da un ri-rendering: l'evento non arriverebbe a document
        target: this.isConnected ? this : document,
        eventClass: 'CartAttributesUpdateEvent',
        payload: {
          context: this.closest('dialog') ? 'dialog' : 'cart',
          attributes: Object.entries(next).map(([key, value]) => ({ key, value })),
        },
        run: () => postCart('update', { attributes: values }),
      });
      this.dataset.attributes = JSON.stringify(next);
      this.setStatus(this.dataset.saved);
      // Dopo un ri-rendering di <cart-items> il componente in pagina è un altro, con i valori di prima
      document.querySelectorAll('cart-attributes').forEach((other) => {
        if (other !== this) other.applyValues(next);
      });
    } catch {
      // Il messaggio resta nel campo, per non far riscrivere il cliente
      this.applyValues(saved, { keepText: true });
      this.setStatus('');
      this.showError(this.dataset.error);
    }
  }

  applyValues(values, { keepText = false } = {}) {
    if (!keepText) this.dataset.attributes = JSON.stringify(values);
    this.fields.forEach((field) => {
      const value = values[field.dataset.attribute] ?? '';
      if (field.type === 'checkbox') field.checked = value !== '';
      else if (!keepText || field.type !== 'textarea') field.value = value;
    });
  }

  setStatus(text) {
    const status = this.querySelector('[data-attributes-status]');
    if (status) status.textContent = text;
  }

  showError(text) {
    const box = this.querySelector('[data-attributes-error]');
    if (box) box.textContent = text;
  }
}

/**
 * Consigli nel cassetto: Product Recommendations API (sections/cart-recommendations.liquid) per il primo prodotto
 * del carrello, richiesti alla prima apertura. <cart-items> si ri-renderizza a ogni modifica: le risposte restano in
 * cache per URL e i prodotti già nel carrello (data-in-cart, sempre aggiornato) si tolgono qui.
 * Intent 'auto': complementari (da impostare in Search & Discovery), se vuoti correlati.
 */
const recommendationsCache = new Map();

function fetchRecommendations(url) {
  let request = recommendationsCache.get(url);
  if (!request) {
    request = fetch(url, { priority: 'low' }).then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.text();
    });
    request.catch(() => recommendationsCache.delete(url));
    recommendationsCache.set(url, request);
  }
  return request;
}

class CartRecommendations extends HTMLElement {
  connectedCallback() {
    this.abort = new AbortController();
    const { signal } = this.abort;
    this.addEventListener('submit', this.onSubmit, { signal });
    if (this.closest('dialog')?.open) this.load();
    else document.addEventListener('cart-drawer:open', () => this.load(), { signal, once: true });
  }

  disconnectedCallback() {
    this.abort?.abort();
  }

  async rowsFor(intent) {
    const url = new URL(this.dataset.url, window.location.origin);
    url.searchParams.set('intent', intent);
    const html = new DOMParser().parseFromString(await fetchRecommendations(url.toString()), 'text/html');
    const inCart = new Set((this.dataset.inCart ?? '').split(','));
    return Array.from(html.querySelectorAll('[data-recommendations-list] > li[data-product-id]')).filter(
      (row) => !inCart.has(row.dataset.productId),
    );
  }

  async load() {
    if (this.loading) return;
    this.loading = true;
    const intent = this.dataset.intent || 'auto';
    let rows = [];
    try {
      rows = await this.rowsFor(intent === 'auto' ? 'complementary' : intent);
      if (!rows.length && intent === 'auto') rows = await this.rowsFor('related');
    } catch {
      rows = [];
    }
    if (!this.isConnected) return;
    const list = this.querySelector('[data-recommendations-list]');
    list.replaceChildren(...rows.slice(0, Number(this.dataset.limit) || 3).map((row) => document.importNode(row, true)));
    this.hidden = !list.children.length;
    this.removeAttribute('aria-busy');
  }

  onSubmit = async (event) => {
    const form = event.target.closest('[data-cart-recommendation-form]');
    if (!form) return;
    event.preventDefault();
    const button = form.querySelector('button[name="add"]');
    if (button.getAttribute('aria-busy') === 'true') return;
    const errorBox = form.querySelector('[data-recommendation-error]');
    errorBox.textContent = '';
    button.setAttribute('aria-busy', 'true');

    const formData = new FormData(form);
    try {
      const data = await withCartEvent({
        target: this,
        eventClass: 'CartLinesUpdateEvent',
        payload: { action: 'add', context: 'dialog', lines: [{ merchandiseId: String(formData.get('id')), quantity: 1 }] },
        run: () => postCart('add', formData),
        getCart: fetchAjaxCart,
      });
      // Il cassetto si ri-renderizza: questa riga sparisce e il focus va al titolo
      renderCartSections(data.sections);
      announce(`${document.querySelector('[data-cart-status]')?.dataset.updated ?? ''} ${freeShippingText()}`.trim());
      document.dispatchEvent(new CustomEvent('cart:updated', { detail: data }));
    } catch (error) {
      button.removeAttribute('aria-busy');
      errorBox.textContent = error.data ? error.message : (errorBox.dataset.genericError ?? error.message);
    }
  };
}

class CartDrawer extends HTMLElement {
  connectedCallback() {
    this.dialog = this.querySelector('dialog');
    this.onDocumentClick = this.onDocumentClick.bind(this);
    this.open = this.open.bind(this);

    document.addEventListener('click', this.onDocumentClick);
    document.addEventListener('cart:item-added', this.open);

    // La pagina ripristinata dal bfcache non deve riapparire con il cassetto aperto
    this.onPageHide = () => this.close();
    window.addEventListener('pagehide', this.onPageHide);
  }

  disconnectedCallback() {
    document.removeEventListener('click', this.onDocumentClick);
    document.removeEventListener('cart:item-added', this.open);
    window.removeEventListener('pagehide', this.onPageHide);
  }

  open() {
    if (this.dialog.open) return;
    this.dialog.showModal();
    document.dispatchEvent(new CustomEvent('cart-drawer:open'));
  }

  close() {
    this.dialog.close();
  }

  onDocumentClick(event) {
    if (event.target.closest('[data-cart-drawer-close]')) {
      this.close();
      return;
    }
    // Ctrl/Cmd+clic apre comunque la pagina
    const trigger = event.target.closest('[data-header-cart]');
    if (trigger && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
      event.preventDefault();
      this.open();
    }
  }
}

if (!customElements.get('cart-items')) customElements.define('cart-items', CartItems);
if (!customElements.get('cart-drawer')) customElements.define('cart-drawer', CartDrawer);
if (!customElements.get('cart-discount')) customElements.define('cart-discount', CartDiscount);
if (!customElements.get('cart-attributes')) customElements.define('cart-attributes', CartAttributes);
if (!customElements.get('cart-recommendations')) customElements.define('cart-recommendations', CartRecommendations);
