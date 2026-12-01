/**
 * <product-page>: pagina prodotto, anteprima rapida e prodotto in evidenza. Senza JS funzionano <select name="id">
 * e il form verso /cart/add. Varianti via Section Rendering con `option_values` (sostituisce le [data-product-part]:
 * prezzi sempre dal Liquid), combined listings (swapProduct), aggiunta con cart/add.js, volo nel carrello (idea
 * dall'esempio Motion "Add to basket", https://motion.dev/examples/js-add-to-basket, con motion/mini).
 * Attributi: data-update-url="false" (variante non nell'URL), data-product-swap="false" (un combined listing apre
 * la sua pagina), data-cart-context (contesto di shopify:cart:lines-update, default 'product').
 */

import { animate } from 'motion/mini';
import { getHeaderSection, postCart, renderCartSections } from './cart-api.js';
import { prefersReducedMotion } from './reduced-motion.js';
import { quantityBounds, syncQuantitySteps } from './quantity-steps.js';
import { fetchAjaxCart, withCartEvent, withProductSelectEvent } from './standard-events.js';
import { showCartAddedToast } from './toast.js';

const SUCCESS_LABEL_MS = 2000;

/** Punti di una curva di Bézier quadratica da (0,0) a (dx,dy), con il vertice sollevato verso l'alto. */
function arcKeyframes(dx, dy, steps = 16) {
  const cx = dx * 0.5;
  const cy = Math.min(0, dy) - Math.max(80, Math.abs(dx) * 0.25); // punto di controllo sopra la traiettoria
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const x = 2 * (1 - t) * t * cx + t * t * dx;
    const y = 2 * (1 - t) * t * cy + t * t * dy;
    return `${x}px ${y}px`;
  });
}

class ProductPage extends HTMLElement {
  connectedCallback() {
    this.onChange = this.onChange.bind(this);
    this.onSubmit = this.onSubmit.bind(this);
    this.onClick = this.onClick.bind(this);
    this.onInput = this.onInput.bind(this);
    this.refreshCartLimit = this.refreshCartLimit.bind(this);

    this.addEventListener('change', this.onChange);
    this.addEventListener('submit', this.onSubmit);
    this.addEventListener('click', this.onClick);
    this.addEventListener('input', this.onInput);
    document.addEventListener('cart:sections-rendered', this.refreshCartLimit);

    this.syncRecipient();
    this.syncQuantity();
    this.observeBuyBar();
    // La parte, non il componente: con la variante iniziale esaurita il componente arriva solo al cambio variante
    if (this.querySelector('[data-product-part="pickup"]')) import('./pickup-availability.js');
    if (this.querySelector('product-addons')) import('./product-addons.js');
  }

  disconnectedCallback() {
    this.removeEventListener('change', this.onChange);
    this.removeEventListener('submit', this.onSubmit);
    this.removeEventListener('click', this.onClick);
    this.removeEventListener('input', this.onInput);
    document.removeEventListener('cart:sections-rendered', this.refreshCartLimit);
    this.variantRequest?.abort();
    this.limitRequest?.abort();
    this.buyBarObserver?.disconnect();
  }

  /* ---------- Barra d'acquisto fissa (snippets/product-buy-bar.liquid) ---------- */

  get mainAddButton() {
    return this.querySelector('[data-product-part="buy-buttons"] button[name="add"]');
  }

  /** Visibile solo quando il pulsante del form è sopra lo schermo; si osserva di nuovo dopo il cambio variante. */
  observeBuyBar() {
    if (!this.querySelector('[data-product-part="buy-bar"]')) return;
    const target = this.mainAddButton;
    if (!target) return;
    this.buyBarObserver?.disconnect();
    this.buyBarObserver = new IntersectionObserver(([entry]) => {
      this.toggleAttribute('data-buy-bar', !entry.isIntersecting && entry.boundingClientRect.bottom < 0);
    });
    this.buyBarObserver.observe(target);
    this.syncBuyBar();
  }

  /** Etichetta e stato come il pulsante del form (limite nel carrello, aggiunta in corso, aggiunto). */
  syncBuyBar() {
    const bar = this.querySelector('[data-buy-bar-button]');
    const main = this.mainAddButton;
    if (!bar || !main) return;
    bar.disabled = main.disabled;
    if (main.hasAttribute('aria-disabled')) bar.setAttribute('aria-disabled', main.getAttribute('aria-disabled'));
    bar.setAttribute('aria-busy', main.getAttribute('aria-busy') ?? 'false');
    const label = bar.querySelector('[data-buy-bar-label]');
    const mainLabel = main.querySelector('[data-add-label]');
    if (label && mainLabel) label.textContent = mainLabel.textContent;
  }

  /* ---------- Varianti ---------- */

  onChange(event) {
    if (event.target.matches('input[data-option-value-id]')) this.updateVariant(event.target);
    else if (event.target.matches('input[name="selling_plan"]')) this.updateSellingPlan(event.target);
    else if (event.target.matches('[data-recipient-toggle]')) this.syncRecipient();
  }

  /** Opzione di acquisto: si aggiorna solo il prezzo, la variante non cambia (nessun shopify:product:select). */
  async updateSellingPlan(changedInput) {
    const checked = Array.from(this.querySelectorAll('input[data-option-value-id]:checked'));
    this.variantRequest?.abort();
    this.variantRequest = new AbortController();
    const { signal } = this.variantRequest;
    this.setAttribute('aria-busy', 'true');
    try {
      await this.renderVariant(checked.map((input) => input.dataset.optionValueId), changedInput, signal);
    } catch (error) {
      if (error.name !== 'AbortError') console.error('[product-page] aggiornamento opzione di acquisto non riuscito', error);
    } finally {
      if (!signal.aborted) this.removeAttribute('aria-busy');
    }
  }

  async updateVariant(changedInput) {
    const checked = Array.from(this.querySelectorAll('input[data-option-value-id]:checked'));
    const optionValueIds = checked.map((input) => input.dataset.optionValueId);

    this.variantRequest?.abort();
    this.variantRequest = new AbortController();
    const { signal } = this.variantRequest;
    this.setAttribute('aria-busy', 'true');

    const productUrl = changedInput.dataset.productUrl;
    const pathOf = (url) => new URL(url, window.location.origin).pathname;
    if (productUrl && pathOf(productUrl) !== pathOf(this.dataset.productUrl)) {
      // Prodotto in evidenza: la section renderebbe il prodotto delle sue impostazioni, non quello richiesto
      if (this.dataset.productSwap === 'false') {
        window.location.assign(productUrl);
        return;
      }
      try {
        await this.swapProduct(productUrl, optionValueIds, changedInput, signal);
      } catch (error) {
        // Es. il prodotto collegato usa un altro template: navigazione normale
        if (error.name !== 'AbortError') window.location.assign(productUrl);
      } finally {
        if (!signal.aborted) this.removeAttribute('aria-busy');
      }
      return;
    }

    try {
      await withProductSelectEvent({
        target: this,
        product: { id: this.dataset.productGid, title: this.dataset.productTitle, handle: this.dataset.productHandle },
        selectedOptions: checked.map((input) => ({ name: input.dataset.optionName, value: input.value })),
        resolveVariant: () => this.renderVariant(optionValueIds, changedInput, signal),
      });
    } catch (error) {
      if (error.name !== 'AbortError') console.error('[product-page] aggiornamento variante non riuscito', error);
    } finally {
      if (!signal.aborted) this.removeAttribute('aria-busy');
    }
  }

  /** data-section-url: anteprima rapida aperta da una collezione. I combined listings confrontano data-product-url. */
  get sectionUrl() {
    return this.dataset.sectionUrl ?? this.dataset.productUrl;
  }

  /** Section Rendering API: sostituisce le parti aggiornate e restituisce la variante (formato standard event). */
  async renderVariant(optionValueIds, changedInput, signal) {
    this.limitRequest?.abort(); // descriverebbe la variante precedente
    const sellingPlan = this.querySelector('input[name="selling_plan"]:checked')?.value ?? '';
    const selection = optionValueIds.length ? `option_values=${optionValueIds.join(',')}` : `variant=${this.dataset.variantId}`;
    const planParam = sellingPlan ? `&selling_plan=${sellingPlan}` : '';
    const url = `${this.sectionUrl}?${selection}${planParam}&section_id=${this.dataset.sectionId}`;
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const html = new DOMParser().parseFromString(await response.text(), 'text/html');
    const next = html.querySelector('product-page');
    if (!next) return null;

    // Le parti sostituite perderebbero quanto scritto dal cliente
    const kept = Array.from(this.querySelectorAll('[data-preserve-field]')).map((field) => [
      field.id,
      field.type === 'checkbox' ? field.checked : field.value,
    ]);

    this.querySelectorAll('[data-product-part]').forEach((part) => {
      const replacement = next.querySelector(`[data-product-part="${part.dataset.productPart}"]`);
      if (!replacement) return;
      // Galleria solo se cambia l'immagine della variante (evita flash)
      if (part.dataset.productPart === 'media' && part.dataset.featuredMediaId === replacement.dataset.featuredMediaId) {
        return;
      }
      part.replaceWith(replacement);
    });

    kept.forEach(([id, value]) => this.restoreField(document.getElementById(id), value));
    this.syncRecipient();
    this.syncQuantity();
    this.observeBuyBar();

    // Il radio è stato sostituito: il focus torna sul nuovo
    document.getElementById(changedInput.id)?.focus();
    this.announceVariant();

    const variantId = next.dataset.variantId;
    this.dataset.variantId = variantId;
    if (variantId && this.dataset.updateUrl !== 'false') {
      const pageUrl = new URL(window.location.href);
      pageUrl.searchParams.set('variant', variantId);
      if (sellingPlan) pageUrl.searchParams.set('selling_plan', sellingPlan);
      else pageUrl.searchParams.delete('selling_plan');
      window.history.replaceState({}, '', pageUrl);
    }

    const eventData = next.querySelector('[data-product-event-data]')?.textContent;
    return eventData ? JSON.parse(eventData).product?.selectedVariant ?? null : null;
  }

  /**
   * Combined listings: si sostituisce tutto il prodotto, <s-view-event> compreso (emette shopify:product:view del
   * nuovo prodotto), quindi niente shopify:product:select, che descriverebbe il prodotto precedente.
   */
  async swapProduct(productUrl, optionValueIds, changedInput, signal) {
    const url = new URL(productUrl, window.location.origin);
    url.search = '';
    url.searchParams.set('option_values', optionValueIds.join(','));
    url.searchParams.set('section_id', this.dataset.sectionId);
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const html = new DOMParser().parseFromString(await response.text(), 'text/html');
    const nextPage = html.querySelector('product-page');
    if (!nextPage || signal.aborted) throw new Error('[product-page] prodotto collegato non trovato');

    const currentRoot = this.closest('s-view-event') ?? this;
    const nextRoot = nextPage.closest('s-view-event') ?? nextPage;
    // Anteprima rapida: il titolo è l'aria-labelledby del dialog, l'id deve restare lo stesso
    const titleId = currentRoot.querySelector('[data-quick-view-title]')?.id;
    if (titleId) nextRoot.querySelector('[data-quick-view-title]')?.setAttribute('id', titleId);

    const oldTitle = this.dataset.productTitle;
    const updateUrl = this.dataset.updateUrl !== 'false';
    const replacement = document.importNode(nextRoot, true);
    currentRoot.replaceWith(replacement);

    const page = replacement.matches('product-page') ? replacement : replacement.querySelector('product-page');
    document.getElementById(changedInput.id)?.focus();
    page?.announceVariant?.();

    if (updateUrl && page) {
      const pageUrl = new URL(productUrl, window.location.origin);
      pageUrl.search = '';
      if (page.dataset.variantId) pageUrl.searchParams.set('variant', page.dataset.variantId);
      window.history.replaceState({}, '', pageUrl);
      if (oldTitle && page.dataset.productTitle) document.title = document.title.replace(oldTitle, page.dataset.productTitle);
      // Breadcrumb fuori dalla parte sostituita (tiene la collezione di provenienza): solo il nome
      const crumb = document.querySelector('[data-breadcrumb-current]');
      if (crumb && page.dataset.productTitle) crumb.textContent = page.dataset.productTitle;
    }
  }

  /**
   * Annuncia prezzo e stato del pulsante. Le regioni live delle parti sostituite non annuncerebbero nulla: si usa
   * [data-product-status], che resta in pagina.
   */
  announceVariant() {
    const status = this.querySelector('[data-product-status]');
    if (!status) return;
    const text = (selector) => this.querySelector(selector)?.textContent.replace(/\s+/g, ' ').trim() ?? '';
    status.textContent = [text('[data-product-part="price"]'), text('[data-add-label]')].filter(Boolean).join('. ');
  }

  /** La quantità si adatta alla regola della nuova variante. */
  restoreField(field, value) {
    if (!field) return;
    if (field.type === 'checkbox') {
      field.checked = value;
      return;
    }
    if (field.type !== 'number') {
      field.value = value;
      return;
    }
    const { min, step, top } = quantityBounds(field);
    const snapped = min + Math.round((Math.max(Number(value) || min, min) - min) / step) * step;
    // Max sotto il minimo: il campo è disabilitato e mostra il minimo
    field.value = Math.max(min, Math.min(snapped, top));
  }

  /* ---------- Destinatario del buono regalo ---------- */

  /** Il campo "if_present" serve solo senza JS. Campi attivi solo a casella accesa: spenta, il buono non parte. */
  syncRecipient() {
    this.querySelectorAll('[data-gift-recipient]').forEach((recipient) => {
      const toggle = recipient.querySelector('[data-recipient-toggle]');
      const offset = recipient.querySelector('[data-recipient-offset]');
      toggle.disabled = false;
      recipient.querySelector('[data-recipient-control]').disabled = true;
      recipient.toggleAttribute('data-open', toggle.checked);
      recipient.querySelectorAll('[data-recipient-fields] :is(input, textarea)').forEach((field) => {
        field.disabled = !toggle.checked;
      });
      offset.disabled = !toggle.checked;
      offset.value = String(new Date().getTimezoneOffset());
    });
  }

  markRecipientErrors(form, errors) {
    form.querySelectorAll('[data-recipient-fields] [aria-invalid]').forEach((field) => field.removeAttribute('aria-invalid'));
    if (!errors || typeof errors !== 'object') return;
    const fields = Object.keys(errors)
      .map((key) => form.querySelector(`[id^="Recipient-${key}-"]`))
      .filter(Boolean);
    fields.forEach((field) => field.setAttribute('aria-invalid', 'true'));
    fields[0]?.focus();
  }

  resetRecipient(form) {
    const toggle = form.querySelector('[data-recipient-toggle]');
    if (!toggle) return;
    form.querySelectorAll('[data-recipient-fields] :is(input, textarea)').forEach((field) => {
      field.value = '';
    });
    toggle.checked = false;
    this.syncRecipient();
  }

  /* ---------- Quantità ---------- */

  onClick(event) {
    const stepButton = event.target.closest('button[data-quantity-step]');
    // aria-disabled non blocca Invio e Spazio: il limite si controlla anche qui
    if (!stepButton || stepButton.getAttribute('aria-disabled') === 'true') return;
    const input = stepButton.closest('[data-quantity]')?.querySelector('input[name="quantity"]');
    if (!input) return;
    if (stepButton.dataset.quantityStep === 'up') input.stepUp();
    else input.stepDown();
    input.dispatchEvent(new Event('change', { bubbles: true }));
    this.syncQuantity();
  }

  onInput(event) {
    if (event.target.matches('input[name="quantity"]')) this.syncQuantity();
  }

  syncQuantity() {
    syncQuantitySteps(this.querySelector('[data-quantity]'));
  }

  /**
   * Il limite aggiungibile dipende dal carrello: si rilegge la section. Il pulsante non si sostituisce e si spegne con
   * aria-disabled: può avere il focus, che il cassetto alla chiusura gli restituisce.
   */
  async refreshCartLimit() {
    const addButton = this.querySelector('button[name="add"]');
    if (!addButton?.hasAttribute('data-limited') || !this.dataset.variantId) return;

    this.limitRequest?.abort();
    this.limitRequest = new AbortController();
    const { signal } = this.limitRequest;
    const sellingPlan = this.querySelector('input[name="selling_plan"]:checked')?.value;
    const planParam = sellingPlan ? `&selling_plan=${sellingPlan}` : '';
    const url = `${this.sectionUrl}?variant=${this.dataset.variantId}${planParam}&section_id=${this.dataset.sectionId}`;

    try {
      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const next = new DOMParser().parseFromString(await response.text(), 'text/html').querySelector('product-page');
      if (!next) return;

      const part = this.querySelector('[data-product-part="quantity"]');
      const replacement = next.querySelector('[data-product-part="quantity"]');
      if (part && replacement) {
        const input = part.querySelector('input[name="quantity"]');
        const hadFocus = part.contains(document.activeElement);
        const value = input?.value;
        part.replaceWith(replacement);
        const newInput = input && document.getElementById(input.id);
        this.restoreField(newInput, value);
        this.syncQuantity();
        if (hadFocus) (newInput?.disabled ? addButton : newInput)?.focus();
      }

      const nextButton = next.querySelector('button[name="add"]');
      if (!nextButton) return;
      addButton.dataset.labelIdle = nextButton.dataset.labelIdle;
      addButton.toggleAttribute('data-limited', nextButton.hasAttribute('data-limited'));
      addButton.disabled = false;
      addButton.setAttribute('aria-disabled', String(nextButton.disabled));
      // Durante "Aggiunto" l'etichetta resta: la nuova arriva allo scadere del messaggio
      if (!['adding', 'added'].includes(addButton.dataset.state)) this.setButtonState(addButton, 'idle');
      this.syncBuyBar();
    } catch (error) {
      if (error.name !== 'AbortError') console.error('[product-page] aggiornamento del limite di quantità non riuscito', error);
    }
  }

  /* ---------- Aggiunta al carrello ---------- */

  get headerSection() {
    return getHeaderSection();
  }

  async onSubmit(event) {
    const form = event.target;
    if (!form.matches('form[action*="/cart/add"]')) return;
    event.preventDefault();

    const button = form.querySelector('button[name="add"]');
    if (!button || button.disabled || button.getAttribute('aria-busy') === 'true') return;
    if (button.getAttribute('aria-disabled') === 'true') return;

    const errorBox = form.querySelector('[data-product-form-error]');
    errorBox.hidden = true;
    this.markRecipientErrors(form);
    this.setButtonState(button, 'adding');

    try {
      const formData = new FormData(form);
      // Accessori spuntati (snippets/product-addon.liquid): stessa chiamata e stesso evento del prodotto
      const addonsBlock = this.querySelector('product-addons');
      const addons = addonsBlock?.selectedItems?.() ?? [];
      const lines = [{ merchandiseId: String(formData.get('id')), quantity: Number(formData.get('quantity') || 1) }];
      addons.forEach((item) => lines.push({ merchandiseId: String(item.id), quantity: item.quantity }));
      const body = addons.length ? { items: [this.itemFromForm(formData), ...addons] } : formData;

      const data = await withCartEvent({
        target: this,
        eventClass: 'CartLinesUpdateEvent',
        payload: { action: 'add', context: this.dataset.cartContext || 'product', lines },
        run: () => postCart('add', body),
        getCart: fetchAjaxCart, // cart/add.js restituisce gli articoli aggiunti, non il carrello
      });
      addonsBlock?.reset?.();

      // Nell'anteprima rapida (<dialog> nel top layer) l'immagine in volo resterebbe sotto il pannello
      const quickView = this.closest('quick-view');
      if (!quickView) await this.flyToCart();
      renderCartSections(data.sections);
      this.resetRecipient(form);
      this.setButtonState(button, 'added');
      setTimeout(() => this.setButtonState(button, 'idle'), SUCCESS_LABEL_MS);

      // L'anteprima rapida si chiude prima che si apra il cassetto
      await quickView?.afterAddToCart?.();
      document.dispatchEvent(new CustomEvent('cart:item-added', { detail: data }));
      // Cassetto assente o non ancora definito (cart.js è differito): il toast è l'unico riscontro
      if (!customElements.get('cart-drawer')) showCartAddedToast();
    } catch (error) {
      errorBox.textContent = error.data ? error.message : errorBox.dataset.genericError;
      errorBox.hidden = false;
      // Dalla barra fissa il messaggio è fuori dallo schermo
      if (event.submitter?.matches('[data-buy-bar-button]')) {
        errorBox.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      }
      this.markRecipientErrors(form, error.data?.errors);
      this.setButtonState(button, 'idle');
    }
  }

  /** Il prodotto del form nel formato `items` di cart/add.js (serve quando si aggiungono anche gli accessori). */
  itemFromForm(formData) {
    const item = { id: Number(formData.get('id')), quantity: Number(formData.get('quantity') || 1) };
    const plan = formData.get('selling_plan');
    if (plan) item.selling_plan = Number(plan);
    const properties = {};
    for (const [key, value] of formData) {
      const match = key.match(/^properties\[(.+)\]$/);
      if (match && typeof value === 'string') properties[match[1]] = value;
    }
    if (Object.keys(properties).length) item.properties = properties;
    return item;
  }

  setButtonState(button, state) {
    const label = button.querySelector('[data-add-label]');
    const labels = { idle: button.dataset.labelIdle, adding: button.dataset.labelAdding, added: button.dataset.labelAdded };
    label.textContent = labels[state];
    button.dataset.state = state;
    button.setAttribute('aria-busy', String(state === 'adding'));
    this.syncBuyBar();
  }

  async flyToCart() {
    const target = this.headerSection?.querySelector('[data-header-cart]');
    const sourceImage = this.querySelector('[data-product-part="media"] img');
    if (!target || !sourceImage || prefersReducedMotion()) return;

    this.headerSection.removeAttribute('data-header-hidden');

    const from = sourceImage.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    if (from.width === 0 || from.bottom < 0 || from.top > window.innerHeight) return; // immagine fuori schermo

    const size = Math.min(140, from.width);
    const startX = from.left + from.width / 2 - size / 2;
    const startY = from.top + from.height / 2 - size / 2;
    const dx = to.left + to.width / 2 - (startX + size / 2);
    const dy = to.top + to.height / 2 - (startY + size / 2);

    const flyer = document.createElement('div');
    flyer.setAttribute('aria-hidden', 'true');
    Object.assign(flyer.style, {
      position: 'fixed',
      left: `${startX}px`,
      top: `${startY}px`,
      width: `${size}px`,
      height: `${size}px`,
      zIndex: '60',
      pointerEvents: 'none',
      borderRadius: 'var(--radius-lg)',
      overflow: 'hidden',
      boxShadow: 'var(--shadow-400)',
      background: `center / cover no-repeat url("${sourceImage.currentSrc || sourceImage.src}")`,
    });
    document.body.append(flyer);

    const duration = 0.6;
    await animate(
      flyer,
      {
        translate: arcKeyframes(dx, dy),
        scale: [1, 0.25],
        opacity: [1, 1, 1, 0],
      },
      { duration, ease: [0.55, 0, 0.75, 0.5] },
    );
    flyer.remove();

    animate(target, { scale: [1, 1.15, 0.95, 1] }, { duration: 0.4, ease: 'easeOut' });
  }
}

if (!customElements.get('product-page')) {
  customElements.define('product-page', ProductPage);
}
