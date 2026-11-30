import { t as animateMini } from "./animate-style.fRmUAMjm.js";
import { a as withProductSelectEvent, c as getHeaderSection, d as renderCartSections, l as postCart, r as withCartEvent, t as fetchAjaxCart } from "./standard-events.BCyKApR1.js";
import { t as prefersReducedMotion } from "./reduced-motion.RMkcpHt6.js";
import { n as syncQuantitySteps, t as quantityBounds } from "./quantity-steps.DEoB8Es0.js";
import { t as showCartAddedToast } from "./toast.D229Vpk1.js";
import { t as __vitePreload } from "./preload-helper.DDTdSCVL.js";
// frontend/scripts/product-page.js
/**
* Prodotto — custom element <product-page>: pagina prodotto (sections/main-product.liquid) e anteprima
* rapida (sections/quick-view.liquid, dentro <quick-view>).
*
* Il markup funziona senza JS (selettore varianti nativo <select name="id">, form di aggiunta al
* carrello verso /cart/add). Qui i miglioramenti progressivi:
*
* 1. Varianti (metodo consigliato da Shopify): i radio delle opzioni portano l'id del
*    product_option_value; al cambio si richiede la section con `option_values` + `section_id`
*    (Section Rendering API) e si sostituiscono solo le parti [data-product-part]. Prezzi,
*    disponibilità e media restano renderizzati in Liquid: nessuna formattazione di prezzi in JS.
*    Combined listings: se il valore scelto appartiene a un altro prodotto (data-product-url) si carica
*    la section di quel prodotto e si sostituisce tutto il prodotto (swapProduct).
*    Opzioni di acquisto (radio name="selling_plan", snippets/product-selling-plans.liquid): stessa richiesta con il
*    parametro selling_plan, che aggiorna il prezzo; i valori già scritti (quantità, destinatario) restano.
* 2. Aggiunta al carrello senza ricaricare: POST a cart/add.js chiedendo anche la section dell'header
*    (bundled section rendering) per aggiornare il contatore del carrello.
* 3. Animazione "vola nel carrello" adattata dall'esempio Motion "Add to basket"
*    (https://motion.dev/examples/js-add-to-basket): traiettoria curva calcolata qui e animata con
*    motion/mini (WAAPI) invece di `arc` + spring del pacchetto completo (~20 KB in meno).
*    Con prefers-reduced-motion: solo il cambio di testo del pulsante.
*
* Attributi:
* - data-update-url="false": la variante scelta non va nell'URL (anteprima rapida e prodotto in evidenza: la pagina è un'altra);
* - data-product-swap="false": un valore di un altro prodotto (combined listing) apre la sua pagina invece di
*   sostituire il prodotto (prodotto in evidenza: la section rende sempre il prodotto scelto nelle impostazioni);
* - data-cart-context: contesto dello standard event shopify:cart:lines-update ('product' default,
*   'dialog' nell'anteprima rapida).
*/
var SUCCESS_LABEL_MS = 2e3;
/** Punti di una curva di Bézier quadratica da (0,0) a (dx,dy), con il vertice sollevato verso l'alto. */
function arcKeyframes(dx, dy, steps = 16) {
	const cx = dx * .5;
	const cy = Math.min(0, dy) - Math.max(80, Math.abs(dx) * .25);
	return Array.from({ length: steps + 1 }, (_, i) => {
		const t = i / steps;
		return `${2 * (1 - t) * t * cx + t * t * dx}px ${2 * (1 - t) * t * cy + t * t * dy}px`;
	});
}
var ProductPage = class extends HTMLElement {
	connectedCallback() {
		this.onChange = this.onChange.bind(this);
		this.onSubmit = this.onSubmit.bind(this);
		this.onClick = this.onClick.bind(this);
		this.onInput = this.onInput.bind(this);
		this.refreshCartLimit = this.refreshCartLimit.bind(this);
		this.addEventListener("change", this.onChange);
		this.addEventListener("submit", this.onSubmit);
		this.addEventListener("click", this.onClick);
		this.addEventListener("input", this.onInput);
		document.addEventListener("cart:sections-rendered", this.refreshCartLimit);
		this.syncRecipient();
		this.syncQuantity();
		if (this.querySelector("[data-product-part=\"pickup\"]")) __vitePreload(() => import("./pickup-availability.Dy_n1Ldj.js"), [], import.meta.url);
	}
	disconnectedCallback() {
		this.removeEventListener("change", this.onChange);
		this.removeEventListener("submit", this.onSubmit);
		this.removeEventListener("click", this.onClick);
		this.removeEventListener("input", this.onInput);
		document.removeEventListener("cart:sections-rendered", this.refreshCartLimit);
		this.variantRequest?.abort();
		this.limitRequest?.abort();
	}
	onChange(event) {
		if (event.target.matches("input[data-option-value-id]")) this.updateVariant(event.target);
		else if (event.target.matches("input[name=\"selling_plan\"]")) this.updateSellingPlan(event.target);
		else if (event.target.matches("[data-recipient-toggle]")) this.syncRecipient();
	}
	/** Opzione di acquisto: si aggiorna solo il prezzo, la variante non cambia (nessun shopify:product:select). */
	async updateSellingPlan(changedInput) {
		const checked = Array.from(this.querySelectorAll("input[data-option-value-id]:checked"));
		this.variantRequest?.abort();
		this.variantRequest = new AbortController();
		const { signal } = this.variantRequest;
		this.setAttribute("aria-busy", "true");
		try {
			await this.renderVariant(checked.map((input) => input.dataset.optionValueId), changedInput, signal);
		} catch (error) {
			if (error.name !== "AbortError") console.error("[product-page] aggiornamento opzione di acquisto non riuscito", error);
		} finally {
			if (!signal.aborted) this.removeAttribute("aria-busy");
		}
	}
	async updateVariant(changedInput) {
		const checked = Array.from(this.querySelectorAll("input[data-option-value-id]:checked"));
		const optionValueIds = checked.map((input) => input.dataset.optionValueId);
		this.variantRequest?.abort();
		this.variantRequest = new AbortController();
		const { signal } = this.variantRequest;
		this.setAttribute("aria-busy", "true");
		const productUrl = changedInput.dataset.productUrl;
		const pathOf = (url) => new URL(url, window.location.origin).pathname;
		if (productUrl && pathOf(productUrl) !== pathOf(this.dataset.productUrl)) {
			if (this.dataset.productSwap === "false") {
				window.location.assign(productUrl);
				return;
			}
			try {
				await this.swapProduct(productUrl, optionValueIds, changedInput, signal);
			} catch (error) {
				if (error.name !== "AbortError") window.location.assign(productUrl);
			} finally {
				if (!signal.aborted) this.removeAttribute("aria-busy");
			}
			return;
		}
		try {
			await withProductSelectEvent({
				target: this,
				product: {
					id: this.dataset.productGid,
					title: this.dataset.productTitle,
					handle: this.dataset.productHandle
				},
				selectedOptions: checked.map((input) => ({
					name: input.dataset.optionName,
					value: input.value
				})),
				resolveVariant: () => this.renderVariant(optionValueIds, changedInput, signal)
			});
		} catch (error) {
			if (error.name !== "AbortError") console.error("[product-page] aggiornamento variante non riuscito", error);
		} finally {
			if (!signal.aborted) this.removeAttribute("aria-busy");
		}
	}
	/**
	* URL a cui si richiede la section: quello del prodotto, o quello dentro la collezione se la section lo indica
	* (data-section-url, anteprima rapida aperta da una collezione). Il confronto dei combined listings resta su
	* data-product-url.
	*/
	get sectionUrl() {
		return this.dataset.sectionUrl ?? this.dataset.productUrl;
	}
	/** Section Rendering API: sostituisce le parti aggiornate e restituisce la variante (formato standard event). */
	async renderVariant(optionValueIds, changedInput, signal) {
		this.limitRequest?.abort();
		const sellingPlan = this.querySelector("input[name=\"selling_plan\"]:checked")?.value ?? "";
		const selection = optionValueIds.length ? `option_values=${optionValueIds.join(",")}` : `variant=${this.dataset.variantId}`;
		const planParam = sellingPlan ? `&selling_plan=${sellingPlan}` : "";
		const url = `${this.sectionUrl}?${selection}${planParam}&section_id=${this.dataset.sectionId}`;
		const response = await fetch(url, { signal });
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		const next = new DOMParser().parseFromString(await response.text(), "text/html").querySelector("product-page");
		if (!next) return null;
		const kept = Array.from(this.querySelectorAll("[data-preserve-field]")).map((field) => [field.id, field.type === "checkbox" ? field.checked : field.value]);
		this.querySelectorAll("[data-product-part]").forEach((part) => {
			const replacement = next.querySelector(`[data-product-part="${part.dataset.productPart}"]`);
			if (!replacement) return;
			if (part.dataset.productPart === "media" && part.dataset.featuredMediaId === replacement.dataset.featuredMediaId) return;
			part.replaceWith(replacement);
		});
		kept.forEach(([id, value]) => this.restoreField(document.getElementById(id), value));
		this.syncRecipient();
		this.syncQuantity();
		document.getElementById(changedInput.id)?.focus();
		this.announceVariant();
		const variantId = next.dataset.variantId;
		this.dataset.variantId = variantId;
		if (variantId && this.dataset.updateUrl !== "false") {
			const pageUrl = new URL(window.location.href);
			pageUrl.searchParams.set("variant", variantId);
			if (sellingPlan) pageUrl.searchParams.set("selling_plan", sellingPlan);
			else pageUrl.searchParams.delete("selling_plan");
			window.history.replaceState({}, "", pageUrl);
		}
		const eventData = next.querySelector("[data-product-event-data]")?.textContent;
		return eventData ? JSON.parse(eventData).product?.selectedVariant ?? null : null;
	}
	/**
	* Combined listings (metodo indicato da Shopify per i prodotti con molte varianti): la section si richiede
	* all'URL del prodotto collegato, con le stesse `option_values`, e si sostituisce tutto il prodotto
	* (<s-view-event> compreso: entrando in pagina emette shopify:product:view per il nuovo prodotto, quindi
	* niente shopify:product:select, che descriverebbe una variante del prodotto precedente).
	*/
	async swapProduct(productUrl, optionValueIds, changedInput, signal) {
		const url = new URL(productUrl, window.location.origin);
		url.search = "";
		url.searchParams.set("option_values", optionValueIds.join(","));
		url.searchParams.set("section_id", this.dataset.sectionId);
		const response = await fetch(url, { signal });
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		const nextPage = new DOMParser().parseFromString(await response.text(), "text/html").querySelector("product-page");
		if (!nextPage || signal.aborted) throw new Error("[product-page] prodotto collegato non trovato");
		const currentRoot = this.closest("s-view-event") ?? this;
		const nextRoot = nextPage.closest("s-view-event") ?? nextPage;
		const titleId = currentRoot.querySelector("[data-quick-view-title]")?.id;
		if (titleId) nextRoot.querySelector("[data-quick-view-title]")?.setAttribute("id", titleId);
		const oldTitle = this.dataset.productTitle;
		const updateUrl = this.dataset.updateUrl !== "false";
		const replacement = document.importNode(nextRoot, true);
		currentRoot.replaceWith(replacement);
		const page = replacement.matches("product-page") ? replacement : replacement.querySelector("product-page");
		document.getElementById(changedInput.id)?.focus();
		page?.announceVariant?.();
		if (updateUrl && page) {
			const pageUrl = new URL(productUrl, window.location.origin);
			pageUrl.search = "";
			if (page.dataset.variantId) pageUrl.searchParams.set("variant", page.dataset.variantId);
			window.history.replaceState({}, "", pageUrl);
			if (oldTitle && page.dataset.productTitle) document.title = document.title.replace(oldTitle, page.dataset.productTitle);
			const crumb = document.querySelector("[data-breadcrumb-current]");
			if (crumb && page.dataset.productTitle) crumb.textContent = page.dataset.productTitle;
		}
	}
	/**
	* Annuncio per i lettori di schermo dopo il cambio variante: prezzo (con le etichette nascoste dello snippet
	* price, es. "Prezzo scontato") e stato del pulsante (es. "Esaurito"). Le parti aggiornate vengono sostituite,
	* quindi le loro regioni live non annuncerebbero nulla: si usa [data-product-status], che resta in pagina.
	*/
	announceVariant() {
		const status = this.querySelector("[data-product-status]");
		if (!status) return;
		const text = (selector) => this.querySelector(selector)?.textContent.replace(/\s+/g, " ").trim() ?? "";
		status.textContent = [text("[data-product-part=\"price\"]"), text("[data-add-label]")].filter(Boolean).join(". ");
	}
	/** Rimette un valore nel campo rinnovato; la quantità si adatta alla regola della nuova variante. */
	restoreField(field, value) {
		if (!field) return;
		if (field.type === "checkbox") {
			field.checked = value;
			return;
		}
		if (field.type !== "number") {
			field.value = value;
			return;
		}
		const { min, step, top } = quantityBounds(field);
		const snapped = min + Math.round((Math.max(Number(value) || min, min) - min) / step) * step;
		field.value = Math.max(min, Math.min(snapped, top));
	}
	/**
	* Con JS decide la casella: il campo nascosto "if_present" serve solo senza JS. I campi sono attivi solo con la
	* casella accesa, così a casella spenta il buono non parte per nessuno (snippets/gift-card-recipient-form.liquid).
	*/
	syncRecipient() {
		this.querySelectorAll("[data-gift-recipient]").forEach((recipient) => {
			const toggle = recipient.querySelector("[data-recipient-toggle]");
			const offset = recipient.querySelector("[data-recipient-offset]");
			toggle.disabled = false;
			recipient.querySelector("[data-recipient-control]").disabled = true;
			recipient.toggleAttribute("data-open", toggle.checked);
			recipient.querySelectorAll("[data-recipient-fields] :is(input, textarea)").forEach((field) => {
				field.disabled = !toggle.checked;
			});
			offset.disabled = !toggle.checked;
			offset.value = String((/* @__PURE__ */ new Date()).getTimezoneOffset());
		});
	}
	/** Errori restituiti da Shopify per campo (email, name, message, send_on): segnati sul campo, il primo prende il focus. */
	markRecipientErrors(form, errors) {
		form.querySelectorAll("[data-recipient-fields] [aria-invalid]").forEach((field) => field.removeAttribute("aria-invalid"));
		if (!errors || typeof errors !== "object") return;
		const fields = Object.keys(errors).map((key) => form.querySelector(`[id^="Recipient-${key}-"]`)).filter(Boolean);
		fields.forEach((field) => field.setAttribute("aria-invalid", "true"));
		fields[0]?.focus();
	}
	/** Dopo l'aggiunta al carrello il prossimo buono non deve ripartire con gli stessi dati. */
	resetRecipient(form) {
		const toggle = form.querySelector("[data-recipient-toggle]");
		if (!toggle) return;
		form.querySelectorAll("[data-recipient-fields] :is(input, textarea)").forEach((field) => {
			field.value = "";
		});
		toggle.checked = false;
		this.syncRecipient();
	}
	onClick(event) {
		const stepButton = event.target.closest("button[data-quantity-step]");
		if (!stepButton || stepButton.getAttribute("aria-disabled") === "true") return;
		const input = stepButton.closest("[data-quantity]")?.querySelector("input[name=\"quantity\"]");
		if (!input) return;
		if (stepButton.dataset.quantityStep === "up") input.stepUp();
		else input.stepDown();
		input.dispatchEvent(new Event("change", { bubbles: true }));
		this.syncQuantity();
	}
	onInput(event) {
		if (event.target.matches("input[name=\"quantity\"]")) this.syncQuantity();
	}
	syncQuantity() {
		syncQuantitySteps(this.querySelector("[data-quantity]"));
	}
	/**
	* Il carrello è cambiato: quante unità si possono ancora aggiungere dipende da quante ce ne sono già
	* (snippets/variant-quantity-limit.liquid), quindi si rilegge la section. Niente richiesta se la variante non ha limiti.
	* Il pulsante di aggiunta non si sostituisce: può avere il focus, e con il cassetto aperto il browser deve poterglielo
	* restituire. Per lo stesso motivo si spegne con aria-disabled, che lascia il focus dov'è.
	*/
	async refreshCartLimit() {
		const addButton = this.querySelector("button[name=\"add\"]");
		if (!addButton?.hasAttribute("data-limited") || !this.dataset.variantId) return;
		this.limitRequest?.abort();
		this.limitRequest = new AbortController();
		const { signal } = this.limitRequest;
		const sellingPlan = this.querySelector("input[name=\"selling_plan\"]:checked")?.value;
		const planParam = sellingPlan ? `&selling_plan=${sellingPlan}` : "";
		const url = `${this.sectionUrl}?variant=${this.dataset.variantId}${planParam}&section_id=${this.dataset.sectionId}`;
		try {
			const response = await fetch(url, { signal });
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const next = new DOMParser().parseFromString(await response.text(), "text/html").querySelector("product-page");
			if (!next) return;
			const part = this.querySelector("[data-product-part=\"quantity\"]");
			const replacement = next.querySelector("[data-product-part=\"quantity\"]");
			if (part && replacement) {
				const input = part.querySelector("input[name=\"quantity\"]");
				const hadFocus = part.contains(document.activeElement);
				const value = input?.value;
				part.replaceWith(replacement);
				const newInput = input && document.getElementById(input.id);
				this.restoreField(newInput, value);
				this.syncQuantity();
				if (hadFocus) (newInput?.disabled ? addButton : newInput)?.focus();
			}
			const nextButton = next.querySelector("button[name=\"add\"]");
			if (!nextButton) return;
			addButton.dataset.labelIdle = nextButton.dataset.labelIdle;
			addButton.toggleAttribute("data-limited", nextButton.hasAttribute("data-limited"));
			addButton.disabled = false;
			addButton.setAttribute("aria-disabled", String(nextButton.disabled));
			if (!["adding", "added"].includes(addButton.dataset.state)) this.setButtonState(addButton, "idle");
		} catch (error) {
			if (error.name !== "AbortError") console.error("[product-page] aggiornamento del limite di quantità non riuscito", error);
		}
	}
	get headerSection() {
		return getHeaderSection();
	}
	async onSubmit(event) {
		const form = event.target;
		if (!form.matches("form[action*=\"/cart/add\"]")) return;
		event.preventDefault();
		const button = form.querySelector("button[name=\"add\"]");
		if (!button || button.disabled || button.getAttribute("aria-busy") === "true") return;
		if (button.getAttribute("aria-disabled") === "true") return;
		const errorBox = form.querySelector("[data-product-form-error]");
		errorBox.hidden = true;
		this.markRecipientErrors(form);
		this.setButtonState(button, "adding");
		try {
			const formData = new FormData(form);
			const data = await withCartEvent({
				target: this,
				eventClass: "CartLinesUpdateEvent",
				payload: {
					action: "add",
					context: this.dataset.cartContext || "product",
					lines: [{
						merchandiseId: String(formData.get("id")),
						quantity: Number(formData.get("quantity") || 1)
					}]
				},
				run: () => postCart("add", formData),
				getCart: fetchAjaxCart
			});
			const quickView = this.closest("quick-view");
			if (!quickView) await this.flyToCart();
			renderCartSections(data.sections);
			this.resetRecipient(form);
			this.setButtonState(button, "added");
			setTimeout(() => this.setButtonState(button, "idle"), SUCCESS_LABEL_MS);
			await quickView?.afterAddToCart?.();
			document.dispatchEvent(new CustomEvent("cart:item-added", { detail: data }));
			if (!customElements.get("cart-drawer")) showCartAddedToast();
		} catch (error) {
			errorBox.textContent = error.data ? error.message : errorBox.dataset.genericError;
			errorBox.hidden = false;
			this.markRecipientErrors(form, error.data?.errors);
			this.setButtonState(button, "idle");
		}
	}
	setButtonState(button, state) {
		const label = button.querySelector("[data-add-label]");
		label.textContent = {
			idle: button.dataset.labelIdle,
			adding: button.dataset.labelAdding,
			added: button.dataset.labelAdded
		}[state];
		button.dataset.state = state;
		button.setAttribute("aria-busy", String(state === "adding"));
	}
	/** L'immagine del prodotto "vola" nel carrello dell'header, che poi sobbalza (esempio "Add to basket"). */
	async flyToCart() {
		const target = this.headerSection?.querySelector("[data-header-cart]");
		const sourceImage = this.querySelector("[data-product-part=\"media\"] img");
		if (!target || !sourceImage || prefersReducedMotion()) return;
		this.headerSection.removeAttribute("data-header-hidden");
		const from = sourceImage.getBoundingClientRect();
		const to = target.getBoundingClientRect();
		if (from.width === 0 || from.bottom < 0 || from.top > window.innerHeight) return;
		const size = Math.min(140, from.width);
		const startX = from.left + from.width / 2 - size / 2;
		const startY = from.top + from.height / 2 - size / 2;
		const dx = to.left + to.width / 2 - (startX + size / 2);
		const dy = to.top + to.height / 2 - (startY + size / 2);
		const flyer = document.createElement("div");
		flyer.setAttribute("aria-hidden", "true");
		Object.assign(flyer.style, {
			position: "fixed",
			left: `${startX}px`,
			top: `${startY}px`,
			width: `${size}px`,
			height: `${size}px`,
			zIndex: "60",
			pointerEvents: "none",
			borderRadius: "var(--radius-lg)",
			overflow: "hidden",
			boxShadow: "var(--shadow-400)",
			background: `center / cover no-repeat url("${sourceImage.currentSrc || sourceImage.src}")`
		});
		document.body.append(flyer);
		await animateMini(flyer, {
			translate: arcKeyframes(dx, dy),
			scale: [1, .25],
			opacity: [
				1,
				1,
				1,
				0
			]
		}, {
			duration: .6,
			ease: [
				.55,
				0,
				.75,
				.5
			]
		});
		flyer.remove();
		animateMini(target, { scale: [
			1,
			1.15,
			.95,
			1
		] }, {
			duration: .4,
			ease: "easeOut"
		});
	}
};
if (!customElements.get("product-page")) customElements.define("product-page", ProductPage);


//# sourceMappingURL=data:application/json;base64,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LENBQUM7Q0FDbkY7QUFDRjtBQUVBLElBQUksQ0FBQyxlQUFlLElBQUksY0FBYyxHQUNwQyxlQUFlLE9BQU8sZ0JBQWdCLFdBQVciLCJuYW1lcyI6WyJhbmltYXRlIl0sImlnbm9yZUxpc3QiOltdLCJzb3VyY2VzIjpbIi4uL2Zyb250ZW5kL3NjcmlwdHMvcHJvZHVjdC1wYWdlLmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxyXG4gKiBQcm9kb3R0byDigJQgY3VzdG9tIGVsZW1lbnQgPHByb2R1Y3QtcGFnZT46IHBhZ2luYSBwcm9kb3R0byAoc2VjdGlvbnMvbWFpbi1wcm9kdWN0LmxpcXVpZCkgZSBhbnRlcHJpbWFcclxuICogcmFwaWRhIChzZWN0aW9ucy9xdWljay12aWV3LmxpcXVpZCwgZGVudHJvIDxxdWljay12aWV3PikuXHJcbiAqXHJcbiAqIElsIG1hcmt1cCBmdW56aW9uYSBzZW56YSBKUyAoc2VsZXR0b3JlIHZhcmlhbnRpIG5hdGl2byA8c2VsZWN0IG5hbWU9XCJpZFwiPiwgZm9ybSBkaSBhZ2dpdW50YSBhbFxyXG4gKiBjYXJyZWxsbyB2ZXJzbyAvY2FydC9hZGQpLiBRdWkgaSBtaWdsaW9yYW1lbnRpIHByb2dyZXNzaXZpOlxyXG4gKlxyXG4gKiAxLiBWYXJpYW50aSAobWV0b2RvIGNvbnNpZ2xpYXRvIGRhIFNob3BpZnkpOiBpIHJhZGlvIGRlbGxlIG9wemlvbmkgcG9ydGFubyBsJ2lkIGRlbFxyXG4gKiAgICBwcm9kdWN0X29wdGlvbl92YWx1ZTsgYWwgY2FtYmlvIHNpIHJpY2hpZWRlIGxhIHNlY3Rpb24gY29uIGBvcHRpb25fdmFsdWVzYCArIGBzZWN0aW9uX2lkYFxyXG4gKiAgICAoU2VjdGlvbiBSZW5kZXJpbmcgQVBJKSBlIHNpIHNvc3RpdHVpc2Nvbm8gc29sbyBsZSBwYXJ0aSBbZGF0YS1wcm9kdWN0LXBhcnRdLiBQcmV6emksXHJcbiAqICAgIGRpc3BvbmliaWxpdMOgIGUgbWVkaWEgcmVzdGFubyByZW5kZXJpenphdGkgaW4gTGlxdWlkOiBuZXNzdW5hIGZvcm1hdHRhemlvbmUgZGkgcHJlenppIGluIEpTLlxyXG4gKiAgICBDb21iaW5lZCBsaXN0aW5nczogc2UgaWwgdmFsb3JlIHNjZWx0byBhcHBhcnRpZW5lIGEgdW4gYWx0cm8gcHJvZG90dG8gKGRhdGEtcHJvZHVjdC11cmwpIHNpIGNhcmljYVxyXG4gKiAgICBsYSBzZWN0aW9uIGRpIHF1ZWwgcHJvZG90dG8gZSBzaSBzb3N0aXR1aXNjZSB0dXR0byBpbCBwcm9kb3R0byAoc3dhcFByb2R1Y3QpLlxyXG4gKiAgICBPcHppb25pIGRpIGFjcXVpc3RvIChyYWRpbyBuYW1lPVwic2VsbGluZ19wbGFuXCIsIHNuaXBwZXRzL3Byb2R1Y3Qtc2VsbGluZy1wbGFucy5saXF1aWQpOiBzdGVzc2EgcmljaGllc3RhIGNvbiBpbFxyXG4gKiAgICBwYXJhbWV0cm8gc2VsbGluZ19wbGFuLCBjaGUgYWdnaW9ybmEgaWwgcHJlenpvOyBpIHZhbG9yaSBnacOgIHNjcml0dGkgKHF1YW50aXTDoCwgZGVzdGluYXRhcmlvKSByZXN0YW5vLlxyXG4gKiAyLiBBZ2dpdW50YSBhbCBjYXJyZWxsbyBzZW56YSByaWNhcmljYXJlOiBQT1NUIGEgY2FydC9hZGQuanMgY2hpZWRlbmRvIGFuY2hlIGxhIHNlY3Rpb24gZGVsbCdoZWFkZXJcclxuICogICAgKGJ1bmRsZWQgc2VjdGlvbiByZW5kZXJpbmcpIHBlciBhZ2dpb3JuYXJlIGlsIGNvbnRhdG9yZSBkZWwgY2FycmVsbG8uXHJcbiAqIDMuIEFuaW1hemlvbmUgXCJ2b2xhIG5lbCBjYXJyZWxsb1wiIGFkYXR0YXRhIGRhbGwnZXNlbXBpbyBNb3Rpb24gXCJBZGQgdG8gYmFza2V0XCJcclxuICogICAgKGh0dHBzOi8vbW90aW9uLmRldi9leGFtcGxlcy9qcy1hZGQtdG8tYmFza2V0KTogdHJhaWV0dG9yaWEgY3VydmEgY2FsY29sYXRhIHF1aSBlIGFuaW1hdGEgY29uXHJcbiAqICAgIG1vdGlvbi9taW5pIChXQUFQSSkgaW52ZWNlIGRpIGBhcmNgICsgc3ByaW5nIGRlbCBwYWNjaGV0dG8gY29tcGxldG8gKH4yMCBLQiBpbiBtZW5vKS5cclxuICogICAgQ29uIHByZWZlcnMtcmVkdWNlZC1tb3Rpb246IHNvbG8gaWwgY2FtYmlvIGRpIHRlc3RvIGRlbCBwdWxzYW50ZS5cclxuICpcclxuICogQXR0cmlidXRpOlxyXG4gKiAtIGRhdGEtdXBkYXRlLXVybD1cImZhbHNlXCI6IGxhIHZhcmlhbnRlIHNjZWx0YSBub24gdmEgbmVsbCdVUkwgKGFudGVwcmltYSByYXBpZGEgZSBwcm9kb3R0byBpbiBldmlkZW56YTogbGEgcGFnaW5hIMOoIHVuJ2FsdHJhKTtcclxuICogLSBkYXRhLXByb2R1Y3Qtc3dhcD1cImZhbHNlXCI6IHVuIHZhbG9yZSBkaSB1biBhbHRybyBwcm9kb3R0byAoY29tYmluZWQgbGlzdGluZykgYXByZSBsYSBzdWEgcGFnaW5hIGludmVjZSBkaVxyXG4gKiAgIHNvc3RpdHVpcmUgaWwgcHJvZG90dG8gKHByb2RvdHRvIGluIGV2aWRlbnphOiBsYSBzZWN0aW9uIHJlbmRlIHNlbXByZSBpbCBwcm9kb3R0byBzY2VsdG8gbmVsbGUgaW1wb3N0YXppb25pKTtcclxuICogLSBkYXRhLWNhcnQtY29udGV4dDogY29udGVzdG8gZGVsbG8gc3RhbmRhcmQgZXZlbnQgc2hvcGlmeTpjYXJ0OmxpbmVzLXVwZGF0ZSAoJ3Byb2R1Y3QnIGRlZmF1bHQsXHJcbiAqICAgJ2RpYWxvZycgbmVsbCdhbnRlcHJpbWEgcmFwaWRhKS5cclxuICovXHJcblxyXG5pbXBvcnQgeyBhbmltYXRlIH0gZnJvbSAnbW90aW9uL21pbmknO1xyXG5pbXBvcnQgeyBnZXRIZWFkZXJTZWN0aW9uLCBwb3N0Q2FydCwgcmVuZGVyQ2FydFNlY3Rpb25zIH0gZnJvbSAnLi9jYXJ0LWFwaS5qcyc7XHJcbmltcG9ydCB7IHByZWZlcnNSZWR1Y2VkTW90aW9uIH0gZnJvbSAnLi9yZWR1Y2VkLW1vdGlvbi5qcyc7XHJcbmltcG9ydCB7IHF1YW50aXR5Qm91bmRzLCBzeW5jUXVhbnRpdHlTdGVwcyB9IGZyb20gJy4vcXVhbnRpdHktc3RlcHMuanMnO1xyXG5pbXBvcnQgeyBmZXRjaEFqYXhDYXJ0LCB3aXRoQ2FydEV2ZW50LCB3aXRoUHJvZHVjdFNlbGVjdEV2ZW50IH0gZnJvbSAnLi9zdGFuZGFyZC1ldmVudHMuanMnO1xyXG5pbXBvcnQgeyBzaG93Q2FydEFkZGVkVG9hc3QgfSBmcm9tICcuL3RvYXN0LmpzJztcclxuXHJcbmNvbnN0IFNVQ0NFU1NfTEFCRUxfTVMgPSAyMDAwO1xyXG5cclxuLyoqIFB1bnRpIGRpIHVuYSBjdXJ2YSBkaSBCw6l6aWVyIHF1YWRyYXRpY2EgZGEgKDAsMCkgYSAoZHgsZHkpLCBjb24gaWwgdmVydGljZSBzb2xsZXZhdG8gdmVyc28gbCdhbHRvLiAqL1xyXG5mdW5jdGlvbiBhcmNLZXlmcmFtZXMoZHgsIGR5LCBzdGVwcyA9IDE2KSB7XHJcbiAgY29uc3QgY3ggPSBkeCAqIDAuNTtcclxuICBjb25zdCBjeSA9IE1hdGgubWluKDAsIGR5KSAtIE1hdGgubWF4KDgwLCBNYXRoLmFicyhkeCkgKiAwLjI1KTsgLy8gcHVudG8gZGkgY29udHJvbGxvIHNvcHJhIGxhIHRyYWlldHRvcmlhXHJcbiAgcmV0dXJuIEFycmF5LmZyb20oeyBsZW5ndGg6IHN0ZXBzICsgMSB9LCAoXywgaSkgPT4ge1xyXG4gICAgY29uc3QgdCA9IGkgLyBzdGVwcztcclxuICAgIGNvbnN0IHggPSAyICogKDEgLSB0KSAqIHQgKiBjeCArIHQgKiB0ICogZHg7XHJcbiAgICBjb25zdCB5ID0gMiAqICgxIC0gdCkgKiB0ICogY3kgKyB0ICogdCAqIGR5O1xyXG4gICAgcmV0dXJuIGAke3h9cHggJHt5fXB4YDtcclxuICB9KTtcclxufVxyXG5cclxuY2xhc3MgUHJvZHVjdFBhZ2UgZXh0ZW5kcyBIVE1MRWxlbWVudCB7XHJcbiAgY29ubmVjdGVkQ2FsbGJhY2soKSB7XHJcbiAgICB0aGlzLm9uQ2hhbmdlID0gdGhpcy5vbkNoYW5nZS5iaW5kKHRoaXMpO1xyXG4gICAgdGhpcy5vblN1Ym1pdCA9IHRoaXMub25TdWJtaXQuYmluZCh0aGlzKTtcclxuICAgIHRoaXMub25DbGljayA9IHRoaXMub25DbGljay5iaW5kKHRoaXMpO1xyXG4gICAgdGhpcy5vbklucHV0ID0gdGhpcy5vbklucHV0LmJpbmQodGhpcyk7XHJcbiAgICB0aGlzLnJlZnJlc2hDYXJ0TGltaXQgPSB0aGlzLnJlZnJlc2hDYXJ0TGltaXQuYmluZCh0aGlzKTtcclxuXHJcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsIHRoaXMub25DaGFuZ2UpO1xyXG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdzdWJtaXQnLCB0aGlzLm9uU3VibWl0KTtcclxuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0aGlzLm9uQ2xpY2spO1xyXG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsIHRoaXMub25JbnB1dCk7XHJcbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdjYXJ0OnNlY3Rpb25zLXJlbmRlcmVkJywgdGhpcy5yZWZyZXNoQ2FydExpbWl0KTtcclxuXHJcbiAgICB0aGlzLnN5bmNSZWNpcGllbnQoKTtcclxuICAgIHRoaXMuc3luY1F1YW50aXR5KCk7XHJcbiAgICAvLyBSaXRpcm8gaW4gbmVnb3ppbzogSlMgc2NhcmljYXRvIHNvbG8gc2UgaWwgYmxvY2NvIMOoIGluIHBhZ2luYS4gU2kgY29udHJvbGxhIGxhIHBhcnRlIGUgbm9uIGlsIGNvbXBvbmVudGU6XHJcbiAgICAvLyBjb24gbGEgdmFyaWFudGUgaW5pemlhbGUgZXNhdXJpdGEgaWwgY29tcG9uZW50ZSBhcnJpdmEgc29sbyBhbCBjYW1iaW8gdmFyaWFudGVcclxuICAgIGlmICh0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXByb2R1Y3QtcGFydD1cInBpY2t1cFwiXScpKSBpbXBvcnQoJy4vcGlja3VwLWF2YWlsYWJpbGl0eS5qcycpO1xyXG4gIH1cclxuXHJcbiAgZGlzY29ubmVjdGVkQ2FsbGJhY2soKSB7XHJcbiAgICB0aGlzLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsIHRoaXMub25DaGFuZ2UpO1xyXG4gICAgdGhpcy5yZW1vdmVFdmVudExpc3RlbmVyKCdzdWJtaXQnLCB0aGlzLm9uU3VibWl0KTtcclxuICAgIHRoaXMucmVtb3ZlRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0aGlzLm9uQ2xpY2spO1xyXG4gICAgdGhpcy5yZW1vdmVFdmVudExpc3RlbmVyKCdpbnB1dCcsIHRoaXMub25JbnB1dCk7XHJcbiAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCdjYXJ0OnNlY3Rpb25zLXJlbmRlcmVkJywgdGhpcy5yZWZyZXNoQ2FydExpbWl0KTtcclxuICAgIHRoaXMudmFyaWFudFJlcXVlc3Q/LmFib3J0KCk7XHJcbiAgICB0aGlzLmxpbWl0UmVxdWVzdD8uYWJvcnQoKTtcclxuICB9XHJcblxyXG4gIC8qIC0tLS0tLS0tLS0gVmFyaWFudGkgLS0tLS0tLS0tLSAqL1xyXG5cclxuICBvbkNoYW5nZShldmVudCkge1xyXG4gICAgaWYgKGV2ZW50LnRhcmdldC5tYXRjaGVzKCdpbnB1dFtkYXRhLW9wdGlvbi12YWx1ZS1pZF0nKSkgdGhpcy51cGRhdGVWYXJpYW50KGV2ZW50LnRhcmdldCk7XHJcbiAgICBlbHNlIGlmIChldmVudC50YXJnZXQubWF0Y2hlcygnaW5wdXRbbmFtZT1cInNlbGxpbmdfcGxhblwiXScpKSB0aGlzLnVwZGF0ZVNlbGxpbmdQbGFuKGV2ZW50LnRhcmdldCk7XHJcbiAgICBlbHNlIGlmIChldmVudC50YXJnZXQubWF0Y2hlcygnW2RhdGEtcmVjaXBpZW50LXRvZ2dsZV0nKSkgdGhpcy5zeW5jUmVjaXBpZW50KCk7XHJcbiAgfVxyXG5cclxuICAvKiogT3B6aW9uZSBkaSBhY3F1aXN0bzogc2kgYWdnaW9ybmEgc29sbyBpbCBwcmV6em8sIGxhIHZhcmlhbnRlIG5vbiBjYW1iaWEgKG5lc3N1biBzaG9waWZ5OnByb2R1Y3Q6c2VsZWN0KS4gKi9cclxuICBhc3luYyB1cGRhdGVTZWxsaW5nUGxhbihjaGFuZ2VkSW5wdXQpIHtcclxuICAgIGNvbnN0IGNoZWNrZWQgPSBBcnJheS5mcm9tKHRoaXMucXVlcnlTZWxlY3RvckFsbCgnaW5wdXRbZGF0YS1vcHRpb24tdmFsdWUtaWRdOmNoZWNrZWQnKSk7XHJcbiAgICB0aGlzLnZhcmlhbnRSZXF1ZXN0Py5hYm9ydCgpO1xyXG4gICAgdGhpcy52YXJpYW50UmVxdWVzdCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcclxuICAgIGNvbnN0IHsgc2lnbmFsIH0gPSB0aGlzLnZhcmlhbnRSZXF1ZXN0O1xyXG4gICAgdGhpcy5zZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScsICd0cnVlJyk7XHJcbiAgICB0cnkge1xyXG4gICAgICBhd2FpdCB0aGlzLnJlbmRlclZhcmlhbnQoY2hlY2tlZC5tYXAoKGlucHV0KSA9PiBpbnB1dC5kYXRhc2V0Lm9wdGlvblZhbHVlSWQpLCBjaGFuZ2VkSW5wdXQsIHNpZ25hbCk7XHJcbiAgICB9IGNhdGNoIChlcnJvcikge1xyXG4gICAgICBpZiAoZXJyb3IubmFtZSAhPT0gJ0Fib3J0RXJyb3InKSBjb25zb2xlLmVycm9yKCdbcHJvZHVjdC1wYWdlXSBhZ2dpb3JuYW1lbnRvIG9wemlvbmUgZGkgYWNxdWlzdG8gbm9uIHJpdXNjaXRvJywgZXJyb3IpO1xyXG4gICAgfSBmaW5hbGx5IHtcclxuICAgICAgaWYgKCFzaWduYWwuYWJvcnRlZCkgdGhpcy5yZW1vdmVBdHRyaWJ1dGUoJ2FyaWEtYnVzeScpO1xyXG4gICAgfVxyXG4gIH1cclxuXHJcbiAgYXN5bmMgdXBkYXRlVmFyaWFudChjaGFuZ2VkSW5wdXQpIHtcclxuICAgIGNvbnN0IGNoZWNrZWQgPSBBcnJheS5mcm9tKHRoaXMucXVlcnlTZWxlY3RvckFsbCgnaW5wdXRbZGF0YS1vcHRpb24tdmFsdWUtaWRdOmNoZWNrZWQnKSk7XHJcbiAgICBjb25zdCBvcHRpb25WYWx1ZUlkcyA9IGNoZWNrZWQubWFwKChpbnB1dCkgPT4gaW5wdXQuZGF0YXNldC5vcHRpb25WYWx1ZUlkKTtcclxuXHJcbiAgICB0aGlzLnZhcmlhbnRSZXF1ZXN0Py5hYm9ydCgpO1xyXG4gICAgdGhpcy52YXJpYW50UmVxdWVzdCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcclxuICAgIGNvbnN0IHsgc2lnbmFsIH0gPSB0aGlzLnZhcmlhbnRSZXF1ZXN0O1xyXG4gICAgdGhpcy5zZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScsICd0cnVlJyk7XHJcblxyXG4gICAgLy8gQ29tYmluZWQgbGlzdGluZzogaWwgdmFsb3JlIGFwcGFydGllbmUgYSB1biBhbHRybyBwcm9kb3R0byDihpIgc2kgY2FyaWNhIHF1ZWwgcHJvZG90dG9cclxuICAgIGNvbnN0IHByb2R1Y3RVcmwgPSBjaGFuZ2VkSW5wdXQuZGF0YXNldC5wcm9kdWN0VXJsO1xyXG4gICAgY29uc3QgcGF0aE9mID0gKHVybCkgPT4gbmV3IFVSTCh1cmwsIHdpbmRvdy5sb2NhdGlvbi5vcmlnaW4pLnBhdGhuYW1lO1xyXG4gICAgaWYgKHByb2R1Y3RVcmwgJiYgcGF0aE9mKHByb2R1Y3RVcmwpICE9PSBwYXRoT2YodGhpcy5kYXRhc2V0LnByb2R1Y3RVcmwpKSB7XHJcbiAgICAgIC8vIFByb2RvdHRvIGluIGV2aWRlbnphOiBsYSBzZWN0aW9uIG1vc3RyYSBpbCBwcm9kb3R0byBkZWxsZSBzdWUgaW1wb3N0YXppb25pLCBub24gcXVlbGxvIGRlbGwnVVJMIHJpY2hpZXN0b1xyXG4gICAgICBpZiAodGhpcy5kYXRhc2V0LnByb2R1Y3RTd2FwID09PSAnZmFsc2UnKSB7XHJcbiAgICAgICAgd2luZG93LmxvY2F0aW9uLmFzc2lnbihwcm9kdWN0VXJsKTtcclxuICAgICAgICByZXR1cm47XHJcbiAgICAgIH1cclxuICAgICAgdHJ5IHtcclxuICAgICAgICBhd2FpdCB0aGlzLnN3YXBQcm9kdWN0KHByb2R1Y3RVcmwsIG9wdGlvblZhbHVlSWRzLCBjaGFuZ2VkSW5wdXQsIHNpZ25hbCk7XHJcbiAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XHJcbiAgICAgICAgLy8gSWwgcHJvZG90dG8gY29sbGVnYXRvIHVzYSB1biBhbHRybyB0ZW1wbGF0ZSAoc2VjdGlvbiBkaXZlcnNhKSBvIGxhIHJpY2hpZXN0YSDDqCBmYWxsaXRhOiBwYWdpbmEgbm9ybWFsZVxyXG4gICAgICAgIGlmIChlcnJvci5uYW1lICE9PSAnQWJvcnRFcnJvcicpIHdpbmRvdy5sb2NhdGlvbi5hc3NpZ24ocHJvZHVjdFVybCk7XHJcbiAgICAgIH0gZmluYWxseSB7XHJcbiAgICAgICAgaWYgKCFzaWduYWwuYWJvcnRlZCkgdGhpcy5yZW1vdmVBdHRyaWJ1dGUoJ2FyaWEtYnVzeScpO1xyXG4gICAgICB9XHJcbiAgICAgIHJldHVybjtcclxuICAgIH1cclxuXHJcbiAgICB0cnkge1xyXG4gICAgICAvLyBzaG9waWZ5OnByb2R1Y3Q6c2VsZWN0IChzdGFuZGFyZCBldmVudCk6IHBhcnRlIHN1Yml0bywgc2kgcmlzb2x2ZSBjb24gbGEgdmFyaWFudGUgY2FsY29sYXRhIGRhbCBzZXJ2ZXJcclxuICAgICAgYXdhaXQgd2l0aFByb2R1Y3RTZWxlY3RFdmVudCh7XHJcbiAgICAgICAgdGFyZ2V0OiB0aGlzLFxyXG4gICAgICAgIHByb2R1Y3Q6IHsgaWQ6IHRoaXMuZGF0YXNldC5wcm9kdWN0R2lkLCB0aXRsZTogdGhpcy5kYXRhc2V0LnByb2R1Y3RUaXRsZSwgaGFuZGxlOiB0aGlzLmRhdGFzZXQucHJvZHVjdEhhbmRsZSB9LFxyXG4gICAgICAgIHNlbGVjdGVkT3B0aW9uczogY2hlY2tlZC5tYXAoKGlucHV0KSA9PiAoeyBuYW1lOiBpbnB1dC5kYXRhc2V0Lm9wdGlvbk5hbWUsIHZhbHVlOiBpbnB1dC52YWx1ZSB9KSksXHJcbiAgICAgICAgcmVzb2x2ZVZhcmlhbnQ6ICgpID0+IHRoaXMucmVuZGVyVmFyaWFudChvcHRpb25WYWx1ZUlkcywgY2hhbmdlZElucHV0LCBzaWduYWwpLFxyXG4gICAgICB9KTtcclxuICAgIH0gY2F0Y2ggKGVycm9yKSB7XHJcbiAgICAgIGlmIChlcnJvci5uYW1lICE9PSAnQWJvcnRFcnJvcicpIGNvbnNvbGUuZXJyb3IoJ1twcm9kdWN0LXBhZ2VdIGFnZ2lvcm5hbWVudG8gdmFyaWFudGUgbm9uIHJpdXNjaXRvJywgZXJyb3IpO1xyXG4gICAgfSBmaW5hbGx5IHtcclxuICAgICAgaWYgKCFzaWduYWwuYWJvcnRlZCkgdGhpcy5yZW1vdmVBdHRyaWJ1dGUoJ2FyaWEtYnVzeScpO1xyXG4gICAgfVxyXG4gIH1cclxuXHJcbiAgLyoqXHJcbiAgICogVVJMIGEgY3VpIHNpIHJpY2hpZWRlIGxhIHNlY3Rpb246IHF1ZWxsbyBkZWwgcHJvZG90dG8sIG8gcXVlbGxvIGRlbnRybyBsYSBjb2xsZXppb25lIHNlIGxhIHNlY3Rpb24gbG8gaW5kaWNhXHJcbiAgICogKGRhdGEtc2VjdGlvbi11cmwsIGFudGVwcmltYSByYXBpZGEgYXBlcnRhIGRhIHVuYSBjb2xsZXppb25lKS4gSWwgY29uZnJvbnRvIGRlaSBjb21iaW5lZCBsaXN0aW5ncyByZXN0YSBzdVxyXG4gICAqIGRhdGEtcHJvZHVjdC11cmwuXHJcbiAgICovXHJcbiAgZ2V0IHNlY3Rpb25VcmwoKSB7XHJcbiAgICByZXR1cm4gdGhpcy5kYXRhc2V0LnNlY3Rpb25VcmwgPz8gdGhpcy5kYXRhc2V0LnByb2R1Y3RVcmw7XHJcbiAgfVxyXG5cclxuICAvKiogU2VjdGlvbiBSZW5kZXJpbmcgQVBJOiBzb3N0aXR1aXNjZSBsZSBwYXJ0aSBhZ2dpb3JuYXRlIGUgcmVzdGl0dWlzY2UgbGEgdmFyaWFudGUgKGZvcm1hdG8gc3RhbmRhcmQgZXZlbnQpLiAqL1xyXG4gIGFzeW5jIHJlbmRlclZhcmlhbnQob3B0aW9uVmFsdWVJZHMsIGNoYW5nZWRJbnB1dCwgc2lnbmFsKSB7XHJcbiAgICB0aGlzLmxpbWl0UmVxdWVzdD8uYWJvcnQoKTsgLy8gTGEgcmlzcG9zdGEgZGVzY3JpdmVyZWJiZSBsYSB2YXJpYW50ZSBwcmVjZWRlbnRlXHJcbiAgICBjb25zdCBzZWxsaW5nUGxhbiA9IHRoaXMucXVlcnlTZWxlY3RvcignaW5wdXRbbmFtZT1cInNlbGxpbmdfcGxhblwiXTpjaGVja2VkJyk/LnZhbHVlID8/ICcnO1xyXG4gICAgLy8gUHJvZG90dG8gc2VuemEgb3B6aW9uaSAobmVzc3VuIHJhZGlvIGRlbGxlIHZhcmlhbnRpKTogbGEgdmFyaWFudGUgc2kgaW5kaWNhIGRpcmV0dGFtZW50ZVxyXG4gICAgY29uc3Qgc2VsZWN0aW9uID0gb3B0aW9uVmFsdWVJZHMubGVuZ3RoID8gYG9wdGlvbl92YWx1ZXM9JHtvcHRpb25WYWx1ZUlkcy5qb2luKCcsJyl9YCA6IGB2YXJpYW50PSR7dGhpcy5kYXRhc2V0LnZhcmlhbnRJZH1gO1xyXG4gICAgY29uc3QgcGxhblBhcmFtID0gc2VsbGluZ1BsYW4gPyBgJnNlbGxpbmdfcGxhbj0ke3NlbGxpbmdQbGFufWAgOiAnJztcclxuICAgIGNvbnN0IHVybCA9IGAke3RoaXMuc2VjdGlvblVybH0/JHtzZWxlY3Rpb259JHtwbGFuUGFyYW19JnNlY3Rpb25faWQ9JHt0aGlzLmRhdGFzZXQuc2VjdGlvbklkfWA7XHJcbiAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IGZldGNoKHVybCwgeyBzaWduYWwgfSk7XHJcbiAgICBpZiAoIXJlc3BvbnNlLm9rKSB0aHJvdyBuZXcgRXJyb3IoYEhUVFAgJHtyZXNwb25zZS5zdGF0dXN9YCk7XHJcbiAgICBjb25zdCBodG1sID0gbmV3IERPTVBhcnNlcigpLnBhcnNlRnJvbVN0cmluZyhhd2FpdCByZXNwb25zZS50ZXh0KCksICd0ZXh0L2h0bWwnKTtcclxuICAgIGNvbnN0IG5leHQgPSBodG1sLnF1ZXJ5U2VsZWN0b3IoJ3Byb2R1Y3QtcGFnZScpO1xyXG4gICAgaWYgKCFuZXh0KSByZXR1cm4gbnVsbDtcclxuXHJcbiAgICAvLyBMZSBwYXJ0aSBzb3N0aXR1aXRlIHBlcmRlcmViYmVybyBxdWFudG8gc2NyaXR0byBkYWwgY2xpZW50ZSAocXVhbnRpdMOgLCBkYXRpIGRlbCBkZXN0aW5hdGFyaW8gZGVsIGJ1b25vIHJlZ2FsbylcclxuICAgIGNvbnN0IGtlcHQgPSBBcnJheS5mcm9tKHRoaXMucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtcHJlc2VydmUtZmllbGRdJykpLm1hcCgoZmllbGQpID0+IFtcclxuICAgICAgZmllbGQuaWQsXHJcbiAgICAgIGZpZWxkLnR5cGUgPT09ICdjaGVja2JveCcgPyBmaWVsZC5jaGVja2VkIDogZmllbGQudmFsdWUsXHJcbiAgICBdKTtcclxuXHJcbiAgICB0aGlzLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLXByb2R1Y3QtcGFydF0nKS5mb3JFYWNoKChwYXJ0KSA9PiB7XHJcbiAgICAgIGNvbnN0IHJlcGxhY2VtZW50ID0gbmV4dC5xdWVyeVNlbGVjdG9yKGBbZGF0YS1wcm9kdWN0LXBhcnQ9XCIke3BhcnQuZGF0YXNldC5wcm9kdWN0UGFydH1cIl1gKTtcclxuICAgICAgaWYgKCFyZXBsYWNlbWVudCkgcmV0dXJuO1xyXG4gICAgICAvLyBMYSBnYWxsZXJpYSBzaSBzb3N0aXR1aXNjZSBzb2xvIHNlIGNhbWJpYSBsJ2ltbWFnaW5lIGRlbGxhIHZhcmlhbnRlIChldml0YSBmbGFzaCBpbnV0aWxpKVxyXG4gICAgICBpZiAocGFydC5kYXRhc2V0LnByb2R1Y3RQYXJ0ID09PSAnbWVkaWEnICYmIHBhcnQuZGF0YXNldC5mZWF0dXJlZE1lZGlhSWQgPT09IHJlcGxhY2VtZW50LmRhdGFzZXQuZmVhdHVyZWRNZWRpYUlkKSB7XHJcbiAgICAgICAgcmV0dXJuO1xyXG4gICAgICB9XHJcbiAgICAgIHBhcnQucmVwbGFjZVdpdGgocmVwbGFjZW1lbnQpO1xyXG4gICAgfSk7XHJcblxyXG4gICAga2VwdC5mb3JFYWNoKChbaWQsIHZhbHVlXSkgPT4gdGhpcy5yZXN0b3JlRmllbGQoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpLCB2YWx1ZSkpO1xyXG4gICAgdGhpcy5zeW5jUmVjaXBpZW50KCk7XHJcbiAgICB0aGlzLnN5bmNRdWFudGl0eSgpO1xyXG5cclxuICAgIC8vIElsIGZvY3VzIHJlc3RhIHN1bGwnb3B6aW9uZSBhcHBlbmEgc2NlbHRhIChpbCByYWRpbyDDqCBzdGF0byBzb3N0aXR1aXRvKVxyXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoY2hhbmdlZElucHV0LmlkKT8uZm9jdXMoKTtcclxuICAgIHRoaXMuYW5ub3VuY2VWYXJpYW50KCk7XHJcblxyXG4gICAgY29uc3QgdmFyaWFudElkID0gbmV4dC5kYXRhc2V0LnZhcmlhbnRJZDtcclxuICAgIHRoaXMuZGF0YXNldC52YXJpYW50SWQgPSB2YXJpYW50SWQ7XHJcbiAgICBpZiAodmFyaWFudElkICYmIHRoaXMuZGF0YXNldC51cGRhdGVVcmwgIT09ICdmYWxzZScpIHtcclxuICAgICAgY29uc3QgcGFnZVVybCA9IG5ldyBVUkwod2luZG93LmxvY2F0aW9uLmhyZWYpO1xyXG4gICAgICBwYWdlVXJsLnNlYXJjaFBhcmFtcy5zZXQoJ3ZhcmlhbnQnLCB2YXJpYW50SWQpO1xyXG4gICAgICBpZiAoc2VsbGluZ1BsYW4pIHBhZ2VVcmwuc2VhcmNoUGFyYW1zLnNldCgnc2VsbGluZ19wbGFuJywgc2VsbGluZ1BsYW4pO1xyXG4gICAgICBlbHNlIHBhZ2VVcmwuc2VhcmNoUGFyYW1zLmRlbGV0ZSgnc2VsbGluZ19wbGFuJyk7XHJcbiAgICAgIHdpbmRvdy5oaXN0b3J5LnJlcGxhY2VTdGF0ZSh7fSwgJycsIHBhZ2VVcmwpO1xyXG4gICAgfVxyXG5cclxuICAgIC8vIERhdGkgZGVsbGEgdmFyaWFudGUgbmVsIGZvcm1hdG8gZGVnbGkgc3RhbmRhcmQgZXZlbnRzIChmaWx0cm8gTGlxdWlkIHN0YW5kYXJkX2V2ZW50X2RhdGEpXHJcbiAgICBjb25zdCBldmVudERhdGEgPSBuZXh0LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXByb2R1Y3QtZXZlbnQtZGF0YV0nKT8udGV4dENvbnRlbnQ7XHJcbiAgICByZXR1cm4gZXZlbnREYXRhID8gSlNPTi5wYXJzZShldmVudERhdGEpLnByb2R1Y3Q/LnNlbGVjdGVkVmFyaWFudCA/PyBudWxsIDogbnVsbDtcclxuICB9XHJcblxyXG4gIC8qKlxyXG4gICAqIENvbWJpbmVkIGxpc3RpbmdzIChtZXRvZG8gaW5kaWNhdG8gZGEgU2hvcGlmeSBwZXIgaSBwcm9kb3R0aSBjb24gbW9sdGUgdmFyaWFudGkpOiBsYSBzZWN0aW9uIHNpIHJpY2hpZWRlXHJcbiAgICogYWxsJ1VSTCBkZWwgcHJvZG90dG8gY29sbGVnYXRvLCBjb24gbGUgc3Rlc3NlIGBvcHRpb25fdmFsdWVzYCwgZSBzaSBzb3N0aXR1aXNjZSB0dXR0byBpbCBwcm9kb3R0b1xyXG4gICAqICg8cy12aWV3LWV2ZW50PiBjb21wcmVzbzogZW50cmFuZG8gaW4gcGFnaW5hIGVtZXR0ZSBzaG9waWZ5OnByb2R1Y3Q6dmlldyBwZXIgaWwgbnVvdm8gcHJvZG90dG8sIHF1aW5kaVxyXG4gICAqIG5pZW50ZSBzaG9waWZ5OnByb2R1Y3Q6c2VsZWN0LCBjaGUgZGVzY3JpdmVyZWJiZSB1bmEgdmFyaWFudGUgZGVsIHByb2RvdHRvIHByZWNlZGVudGUpLlxyXG4gICAqL1xyXG4gIGFzeW5jIHN3YXBQcm9kdWN0KHByb2R1Y3RVcmwsIG9wdGlvblZhbHVlSWRzLCBjaGFuZ2VkSW5wdXQsIHNpZ25hbCkge1xyXG4gICAgY29uc3QgdXJsID0gbmV3IFVSTChwcm9kdWN0VXJsLCB3aW5kb3cubG9jYXRpb24ub3JpZ2luKTtcclxuICAgIHVybC5zZWFyY2ggPSAnJztcclxuICAgIHVybC5zZWFyY2hQYXJhbXMuc2V0KCdvcHRpb25fdmFsdWVzJywgb3B0aW9uVmFsdWVJZHMuam9pbignLCcpKTtcclxuICAgIHVybC5zZWFyY2hQYXJhbXMuc2V0KCdzZWN0aW9uX2lkJywgdGhpcy5kYXRhc2V0LnNlY3Rpb25JZCk7XHJcbiAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IGZldGNoKHVybCwgeyBzaWduYWwgfSk7XHJcbiAgICBpZiAoIXJlc3BvbnNlLm9rKSB0aHJvdyBuZXcgRXJyb3IoYEhUVFAgJHtyZXNwb25zZS5zdGF0dXN9YCk7XHJcbiAgICBjb25zdCBodG1sID0gbmV3IERPTVBhcnNlcigpLnBhcnNlRnJvbVN0cmluZyhhd2FpdCByZXNwb25zZS50ZXh0KCksICd0ZXh0L2h0bWwnKTtcclxuICAgIGNvbnN0IG5leHRQYWdlID0gaHRtbC5xdWVyeVNlbGVjdG9yKCdwcm9kdWN0LXBhZ2UnKTtcclxuICAgIGlmICghbmV4dFBhZ2UgfHwgc2lnbmFsLmFib3J0ZWQpIHRocm93IG5ldyBFcnJvcignW3Byb2R1Y3QtcGFnZV0gcHJvZG90dG8gY29sbGVnYXRvIG5vbiB0cm92YXRvJyk7XHJcblxyXG4gICAgY29uc3QgY3VycmVudFJvb3QgPSB0aGlzLmNsb3Nlc3QoJ3Mtdmlldy1ldmVudCcpID8/IHRoaXM7XHJcbiAgICBjb25zdCBuZXh0Um9vdCA9IG5leHRQYWdlLmNsb3Nlc3QoJ3Mtdmlldy1ldmVudCcpID8/IG5leHRQYWdlO1xyXG4gICAgLy8gQW50ZXByaW1hIHJhcGlkYTogaWwgdGl0b2xvIGTDoCBpbCBub21lIGFsIGRpYWxvZyAoYXJpYS1sYWJlbGxlZGJ5KSwgbCdpZCBkZXZlIHJlc3RhcmUgbG8gc3Rlc3NvXHJcbiAgICBjb25zdCB0aXRsZUlkID0gY3VycmVudFJvb3QucXVlcnlTZWxlY3RvcignW2RhdGEtcXVpY2stdmlldy10aXRsZV0nKT8uaWQ7XHJcbiAgICBpZiAodGl0bGVJZCkgbmV4dFJvb3QucXVlcnlTZWxlY3RvcignW2RhdGEtcXVpY2stdmlldy10aXRsZV0nKT8uc2V0QXR0cmlidXRlKCdpZCcsIHRpdGxlSWQpO1xyXG5cclxuICAgIGNvbnN0IG9sZFRpdGxlID0gdGhpcy5kYXRhc2V0LnByb2R1Y3RUaXRsZTtcclxuICAgIGNvbnN0IHVwZGF0ZVVybCA9IHRoaXMuZGF0YXNldC51cGRhdGVVcmwgIT09ICdmYWxzZSc7XHJcbiAgICBjb25zdCByZXBsYWNlbWVudCA9IGRvY3VtZW50LmltcG9ydE5vZGUobmV4dFJvb3QsIHRydWUpO1xyXG4gICAgY3VycmVudFJvb3QucmVwbGFjZVdpdGgocmVwbGFjZW1lbnQpO1xyXG5cclxuICAgIGNvbnN0IHBhZ2UgPSByZXBsYWNlbWVudC5tYXRjaGVzKCdwcm9kdWN0LXBhZ2UnKSA/IHJlcGxhY2VtZW50IDogcmVwbGFjZW1lbnQucXVlcnlTZWxlY3RvcigncHJvZHVjdC1wYWdlJyk7XHJcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChjaGFuZ2VkSW5wdXQuaWQpPy5mb2N1cygpO1xyXG4gICAgcGFnZT8uYW5ub3VuY2VWYXJpYW50Py4oKTtcclxuXHJcbiAgICBpZiAodXBkYXRlVXJsICYmIHBhZ2UpIHtcclxuICAgICAgY29uc3QgcGFnZVVybCA9IG5ldyBVUkwocHJvZHVjdFVybCwgd2luZG93LmxvY2F0aW9uLm9yaWdpbik7XHJcbiAgICAgIHBhZ2VVcmwuc2VhcmNoID0gJyc7XHJcbiAgICAgIGlmIChwYWdlLmRhdGFzZXQudmFyaWFudElkKSBwYWdlVXJsLnNlYXJjaFBhcmFtcy5zZXQoJ3ZhcmlhbnQnLCBwYWdlLmRhdGFzZXQudmFyaWFudElkKTtcclxuICAgICAgd2luZG93Lmhpc3RvcnkucmVwbGFjZVN0YXRlKHt9LCAnJywgcGFnZVVybCk7XHJcbiAgICAgIGlmIChvbGRUaXRsZSAmJiBwYWdlLmRhdGFzZXQucHJvZHVjdFRpdGxlKSBkb2N1bWVudC50aXRsZSA9IGRvY3VtZW50LnRpdGxlLnJlcGxhY2Uob2xkVGl0bGUsIHBhZ2UuZGF0YXNldC5wcm9kdWN0VGl0bGUpO1xyXG4gICAgICAvLyBQZXJjb3JzbyBkaSBuYXZpZ2F6aW9uZSAoZnVvcmkgZGFsbGEgcGFydGUgc29zdGl0dWl0YSwgcGVyIHRlbmVyZSBsYSBjb2xsZXppb25lIGRpIHByb3ZlbmllbnphKTogc29sbyBpbCBub21lXHJcbiAgICAgIGNvbnN0IGNydW1iID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcignW2RhdGEtYnJlYWRjcnVtYi1jdXJyZW50XScpO1xyXG4gICAgICBpZiAoY3J1bWIgJiYgcGFnZS5kYXRhc2V0LnByb2R1Y3RUaXRsZSkgY3J1bWIudGV4dENvbnRlbnQgPSBwYWdlLmRhdGFzZXQucHJvZHVjdFRpdGxlO1xyXG4gICAgfVxyXG4gIH1cclxuXHJcbiAgLyoqXHJcbiAgICogQW5udW5jaW8gcGVyIGkgbGV0dG9yaSBkaSBzY2hlcm1vIGRvcG8gaWwgY2FtYmlvIHZhcmlhbnRlOiBwcmV6em8gKGNvbiBsZSBldGljaGV0dGUgbmFzY29zdGUgZGVsbG8gc25pcHBldFxyXG4gICAqIHByaWNlLCBlcy4gXCJQcmV6em8gc2NvbnRhdG9cIikgZSBzdGF0byBkZWwgcHVsc2FudGUgKGVzLiBcIkVzYXVyaXRvXCIpLiBMZSBwYXJ0aSBhZ2dpb3JuYXRlIHZlbmdvbm8gc29zdGl0dWl0ZSxcclxuICAgKiBxdWluZGkgbGUgbG9ybyByZWdpb25pIGxpdmUgbm9uIGFubnVuY2VyZWJiZXJvIG51bGxhOiBzaSB1c2EgW2RhdGEtcHJvZHVjdC1zdGF0dXNdLCBjaGUgcmVzdGEgaW4gcGFnaW5hLlxyXG4gICAqL1xyXG4gIGFubm91bmNlVmFyaWFudCgpIHtcclxuICAgIGNvbnN0IHN0YXR1cyA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtcHJvZHVjdC1zdGF0dXNdJyk7XHJcbiAgICBpZiAoIXN0YXR1cykgcmV0dXJuO1xyXG4gICAgY29uc3QgdGV4dCA9IChzZWxlY3RvcikgPT4gdGhpcy5xdWVyeVNlbGVjdG9yKHNlbGVjdG9yKT8udGV4dENvbnRlbnQucmVwbGFjZSgvXFxzKy9nLCAnICcpLnRyaW0oKSA/PyAnJztcclxuICAgIHN0YXR1cy50ZXh0Q29udGVudCA9IFt0ZXh0KCdbZGF0YS1wcm9kdWN0LXBhcnQ9XCJwcmljZVwiXScpLCB0ZXh0KCdbZGF0YS1hZGQtbGFiZWxdJyldLmZpbHRlcihCb29sZWFuKS5qb2luKCcuICcpO1xyXG4gIH1cclxuXHJcbiAgLyoqIFJpbWV0dGUgdW4gdmFsb3JlIG5lbCBjYW1wbyByaW5ub3ZhdG87IGxhIHF1YW50aXTDoCBzaSBhZGF0dGEgYWxsYSByZWdvbGEgZGVsbGEgbnVvdmEgdmFyaWFudGUuICovXHJcbiAgcmVzdG9yZUZpZWxkKGZpZWxkLCB2YWx1ZSkge1xyXG4gICAgaWYgKCFmaWVsZCkgcmV0dXJuO1xyXG4gICAgaWYgKGZpZWxkLnR5cGUgPT09ICdjaGVja2JveCcpIHtcclxuICAgICAgZmllbGQuY2hlY2tlZCA9IHZhbHVlO1xyXG4gICAgICByZXR1cm47XHJcbiAgICB9XHJcbiAgICBpZiAoZmllbGQudHlwZSAhPT0gJ251bWJlcicpIHtcclxuICAgICAgZmllbGQudmFsdWUgPSB2YWx1ZTtcclxuICAgICAgcmV0dXJuO1xyXG4gICAgfVxyXG4gICAgY29uc3QgeyBtaW4sIHN0ZXAsIHRvcCB9ID0gcXVhbnRpdHlCb3VuZHMoZmllbGQpO1xyXG4gICAgY29uc3Qgc25hcHBlZCA9IG1pbiArIE1hdGgucm91bmQoKE1hdGgubWF4KE51bWJlcih2YWx1ZSkgfHwgbWluLCBtaW4pIC0gbWluKSAvIHN0ZXApICogc3RlcDtcclxuICAgIC8vIE1heCBzb3R0byBpbCBtaW5pbW8gKG5vbiBzaSBwdcOyIGFnZ2l1bmdlcmUgbnVsbGEpOiBpbCBjYW1wbyDDqCBkaXNhYmlsaXRhdG8gZSBtb3N0cmEgaWwgbWluaW1vXHJcbiAgICBmaWVsZC52YWx1ZSA9IE1hdGgubWF4KG1pbiwgTWF0aC5taW4oc25hcHBlZCwgdG9wKSk7XHJcbiAgfVxyXG5cclxuICAvKiAtLS0tLS0tLS0tIERlc3RpbmF0YXJpbyBkZWwgYnVvbm8gcmVnYWxvIC0tLS0tLS0tLS0gKi9cclxuXHJcbiAgLyoqXHJcbiAgICogQ29uIEpTIGRlY2lkZSBsYSBjYXNlbGxhOiBpbCBjYW1wbyBuYXNjb3N0byBcImlmX3ByZXNlbnRcIiBzZXJ2ZSBzb2xvIHNlbnphIEpTLiBJIGNhbXBpIHNvbm8gYXR0aXZpIHNvbG8gY29uIGxhXHJcbiAgICogY2FzZWxsYSBhY2Nlc2EsIGNvc8OsIGEgY2FzZWxsYSBzcGVudGEgaWwgYnVvbm8gbm9uIHBhcnRlIHBlciBuZXNzdW5vIChzbmlwcGV0cy9naWZ0LWNhcmQtcmVjaXBpZW50LWZvcm0ubGlxdWlkKS5cclxuICAgKi9cclxuICBzeW5jUmVjaXBpZW50KCkge1xyXG4gICAgdGhpcy5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1naWZ0LXJlY2lwaWVudF0nKS5mb3JFYWNoKChyZWNpcGllbnQpID0+IHtcclxuICAgICAgY29uc3QgdG9nZ2xlID0gcmVjaXBpZW50LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXJlY2lwaWVudC10b2dnbGVdJyk7XHJcbiAgICAgIGNvbnN0IG9mZnNldCA9IHJlY2lwaWVudC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1yZWNpcGllbnQtb2Zmc2V0XScpO1xyXG4gICAgICB0b2dnbGUuZGlzYWJsZWQgPSBmYWxzZTtcclxuICAgICAgcmVjaXBpZW50LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXJlY2lwaWVudC1jb250cm9sXScpLmRpc2FibGVkID0gdHJ1ZTtcclxuICAgICAgcmVjaXBpZW50LnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS1vcGVuJywgdG9nZ2xlLmNoZWNrZWQpO1xyXG4gICAgICByZWNpcGllbnQucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtcmVjaXBpZW50LWZpZWxkc10gOmlzKGlucHV0LCB0ZXh0YXJlYSknKS5mb3JFYWNoKChmaWVsZCkgPT4ge1xyXG4gICAgICAgIGZpZWxkLmRpc2FibGVkID0gIXRvZ2dsZS5jaGVja2VkO1xyXG4gICAgICB9KTtcclxuICAgICAgb2Zmc2V0LmRpc2FibGVkID0gIXRvZ2dsZS5jaGVja2VkO1xyXG4gICAgICBvZmZzZXQudmFsdWUgPSBTdHJpbmcobmV3IERhdGUoKS5nZXRUaW1lem9uZU9mZnNldCgpKTtcclxuICAgIH0pO1xyXG4gIH1cclxuXHJcbiAgLyoqIEVycm9yaSByZXN0aXR1aXRpIGRhIFNob3BpZnkgcGVyIGNhbXBvIChlbWFpbCwgbmFtZSwgbWVzc2FnZSwgc2VuZF9vbik6IHNlZ25hdGkgc3VsIGNhbXBvLCBpbCBwcmltbyBwcmVuZGUgaWwgZm9jdXMuICovXHJcbiAgbWFya1JlY2lwaWVudEVycm9ycyhmb3JtLCBlcnJvcnMpIHtcclxuICAgIGZvcm0ucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtcmVjaXBpZW50LWZpZWxkc10gW2FyaWEtaW52YWxpZF0nKS5mb3JFYWNoKChmaWVsZCkgPT4gZmllbGQucmVtb3ZlQXR0cmlidXRlKCdhcmlhLWludmFsaWQnKSk7XHJcbiAgICBpZiAoIWVycm9ycyB8fCB0eXBlb2YgZXJyb3JzICE9PSAnb2JqZWN0JykgcmV0dXJuO1xyXG4gICAgY29uc3QgZmllbGRzID0gT2JqZWN0LmtleXMoZXJyb3JzKVxyXG4gICAgICAubWFwKChrZXkpID0+IGZvcm0ucXVlcnlTZWxlY3RvcihgW2lkXj1cIlJlY2lwaWVudC0ke2tleX0tXCJdYCkpXHJcbiAgICAgIC5maWx0ZXIoQm9vbGVhbik7XHJcbiAgICBmaWVsZHMuZm9yRWFjaCgoZmllbGQpID0+IGZpZWxkLnNldEF0dHJpYnV0ZSgnYXJpYS1pbnZhbGlkJywgJ3RydWUnKSk7XHJcbiAgICBmaWVsZHNbMF0/LmZvY3VzKCk7XHJcbiAgfVxyXG5cclxuICAvKiogRG9wbyBsJ2FnZ2l1bnRhIGFsIGNhcnJlbGxvIGlsIHByb3NzaW1vIGJ1b25vIG5vbiBkZXZlIHJpcGFydGlyZSBjb24gZ2xpIHN0ZXNzaSBkYXRpLiAqL1xyXG4gIHJlc2V0UmVjaXBpZW50KGZvcm0pIHtcclxuICAgIGNvbnN0IHRvZ2dsZSA9IGZvcm0ucXVlcnlTZWxlY3RvcignW2RhdGEtcmVjaXBpZW50LXRvZ2dsZV0nKTtcclxuICAgIGlmICghdG9nZ2xlKSByZXR1cm47XHJcbiAgICBmb3JtLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLXJlY2lwaWVudC1maWVsZHNdIDppcyhpbnB1dCwgdGV4dGFyZWEpJykuZm9yRWFjaCgoZmllbGQpID0+IHtcclxuICAgICAgZmllbGQudmFsdWUgPSAnJztcclxuICAgIH0pO1xyXG4gICAgdG9nZ2xlLmNoZWNrZWQgPSBmYWxzZTtcclxuICAgIHRoaXMuc3luY1JlY2lwaWVudCgpO1xyXG4gIH1cclxuXHJcbiAgLyogLS0tLS0tLS0tLSBRdWFudGl0w6AgLS0tLS0tLS0tLSAqL1xyXG5cclxuICBvbkNsaWNrKGV2ZW50KSB7XHJcbiAgICBjb25zdCBzdGVwQnV0dG9uID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ2J1dHRvbltkYXRhLXF1YW50aXR5LXN0ZXBdJyk7XHJcbiAgICAvLyBhcmlhLWRpc2FibGVkIG5vbiBibG9jY2EgSW52aW8gZSBTcGF6aW86IGlsIGxpbWl0ZSBzaSBjb250cm9sbGEgYW5jaGUgcXVpXHJcbiAgICBpZiAoIXN0ZXBCdXR0b24gfHwgc3RlcEJ1dHRvbi5nZXRBdHRyaWJ1dGUoJ2FyaWEtZGlzYWJsZWQnKSA9PT0gJ3RydWUnKSByZXR1cm47XHJcbiAgICBjb25zdCBpbnB1dCA9IHN0ZXBCdXR0b24uY2xvc2VzdCgnW2RhdGEtcXVhbnRpdHldJyk/LnF1ZXJ5U2VsZWN0b3IoJ2lucHV0W25hbWU9XCJxdWFudGl0eVwiXScpO1xyXG4gICAgaWYgKCFpbnB1dCkgcmV0dXJuO1xyXG4gICAgaWYgKHN0ZXBCdXR0b24uZGF0YXNldC5xdWFudGl0eVN0ZXAgPT09ICd1cCcpIGlucHV0LnN0ZXBVcCgpO1xyXG4gICAgZWxzZSBpbnB1dC5zdGVwRG93bigpO1xyXG4gICAgaW5wdXQuZGlzcGF0Y2hFdmVudChuZXcgRXZlbnQoJ2NoYW5nZScsIHsgYnViYmxlczogdHJ1ZSB9KSk7XHJcbiAgICB0aGlzLnN5bmNRdWFudGl0eSgpO1xyXG4gIH1cclxuXHJcbiAgb25JbnB1dChldmVudCkge1xyXG4gICAgaWYgKGV2ZW50LnRhcmdldC5tYXRjaGVzKCdpbnB1dFtuYW1lPVwicXVhbnRpdHlcIl0nKSkgdGhpcy5zeW5jUXVhbnRpdHkoKTtcclxuICB9XHJcblxyXG4gIHN5bmNRdWFudGl0eSgpIHtcclxuICAgIHN5bmNRdWFudGl0eVN0ZXBzKHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtcXVhbnRpdHldJykpO1xyXG4gIH1cclxuXHJcbiAgLyoqXHJcbiAgICogSWwgY2FycmVsbG8gw6ggY2FtYmlhdG86IHF1YW50ZSB1bml0w6Agc2kgcG9zc29ubyBhbmNvcmEgYWdnaXVuZ2VyZSBkaXBlbmRlIGRhIHF1YW50ZSBjZSBuZSBzb25vIGdpw6BcclxuICAgKiAoc25pcHBldHMvdmFyaWFudC1xdWFudGl0eS1saW1pdC5saXF1aWQpLCBxdWluZGkgc2kgcmlsZWdnZSBsYSBzZWN0aW9uLiBOaWVudGUgcmljaGllc3RhIHNlIGxhIHZhcmlhbnRlIG5vbiBoYSBsaW1pdGkuXHJcbiAgICogSWwgcHVsc2FudGUgZGkgYWdnaXVudGEgbm9uIHNpIHNvc3RpdHVpc2NlOiBwdcOyIGF2ZXJlIGlsIGZvY3VzLCBlIGNvbiBpbCBjYXNzZXR0byBhcGVydG8gaWwgYnJvd3NlciBkZXZlIHBvdGVyZ2xpZWxvXHJcbiAgICogcmVzdGl0dWlyZS4gUGVyIGxvIHN0ZXNzbyBtb3Rpdm8gc2kgc3BlZ25lIGNvbiBhcmlhLWRpc2FibGVkLCBjaGUgbGFzY2lhIGlsIGZvY3VzIGRvdifDqC5cclxuICAgKi9cclxuICBhc3luYyByZWZyZXNoQ2FydExpbWl0KCkge1xyXG4gICAgY29uc3QgYWRkQnV0dG9uID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdidXR0b25bbmFtZT1cImFkZFwiXScpO1xyXG4gICAgaWYgKCFhZGRCdXR0b24/Lmhhc0F0dHJpYnV0ZSgnZGF0YS1saW1pdGVkJykgfHwgIXRoaXMuZGF0YXNldC52YXJpYW50SWQpIHJldHVybjtcclxuXHJcbiAgICB0aGlzLmxpbWl0UmVxdWVzdD8uYWJvcnQoKTtcclxuICAgIHRoaXMubGltaXRSZXF1ZXN0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xyXG4gICAgY29uc3QgeyBzaWduYWwgfSA9IHRoaXMubGltaXRSZXF1ZXN0O1xyXG4gICAgY29uc3Qgc2VsbGluZ1BsYW4gPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ2lucHV0W25hbWU9XCJzZWxsaW5nX3BsYW5cIl06Y2hlY2tlZCcpPy52YWx1ZTtcclxuICAgIGNvbnN0IHBsYW5QYXJhbSA9IHNlbGxpbmdQbGFuID8gYCZzZWxsaW5nX3BsYW49JHtzZWxsaW5nUGxhbn1gIDogJyc7XHJcbiAgICBjb25zdCB1cmwgPSBgJHt0aGlzLnNlY3Rpb25Vcmx9P3ZhcmlhbnQ9JHt0aGlzLmRhdGFzZXQudmFyaWFudElkfSR7cGxhblBhcmFtfSZzZWN0aW9uX2lkPSR7dGhpcy5kYXRhc2V0LnNlY3Rpb25JZH1gO1xyXG5cclxuICAgIHRyeSB7XHJcbiAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2godXJsLCB7IHNpZ25hbCB9KTtcclxuICAgICAgaWYgKCFyZXNwb25zZS5vaykgdGhyb3cgbmV3IEVycm9yKGBIVFRQICR7cmVzcG9uc2Uuc3RhdHVzfWApO1xyXG4gICAgICBjb25zdCBuZXh0ID0gbmV3IERPTVBhcnNlcigpLnBhcnNlRnJvbVN0cmluZyhhd2FpdCByZXNwb25zZS50ZXh0KCksICd0ZXh0L2h0bWwnKS5xdWVyeVNlbGVjdG9yKCdwcm9kdWN0LXBhZ2UnKTtcclxuICAgICAgaWYgKCFuZXh0KSByZXR1cm47XHJcblxyXG4gICAgICBjb25zdCBwYXJ0ID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1wcm9kdWN0LXBhcnQ9XCJxdWFudGl0eVwiXScpO1xyXG4gICAgICBjb25zdCByZXBsYWNlbWVudCA9IG5leHQucXVlcnlTZWxlY3RvcignW2RhdGEtcHJvZHVjdC1wYXJ0PVwicXVhbnRpdHlcIl0nKTtcclxuICAgICAgaWYgKHBhcnQgJiYgcmVwbGFjZW1lbnQpIHtcclxuICAgICAgICBjb25zdCBpbnB1dCA9IHBhcnQucXVlcnlTZWxlY3RvcignaW5wdXRbbmFtZT1cInF1YW50aXR5XCJdJyk7XHJcbiAgICAgICAgY29uc3QgaGFkRm9jdXMgPSBwYXJ0LmNvbnRhaW5zKGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQpO1xyXG4gICAgICAgIGNvbnN0IHZhbHVlID0gaW5wdXQ/LnZhbHVlO1xyXG4gICAgICAgIHBhcnQucmVwbGFjZVdpdGgocmVwbGFjZW1lbnQpO1xyXG4gICAgICAgIGNvbnN0IG5ld0lucHV0ID0gaW5wdXQgJiYgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaW5wdXQuaWQpO1xyXG4gICAgICAgIHRoaXMucmVzdG9yZUZpZWxkKG5ld0lucHV0LCB2YWx1ZSk7XHJcbiAgICAgICAgdGhpcy5zeW5jUXVhbnRpdHkoKTtcclxuICAgICAgICBpZiAoaGFkRm9jdXMpIChuZXdJbnB1dD8uZGlzYWJsZWQgPyBhZGRCdXR0b24gOiBuZXdJbnB1dCk/LmZvY3VzKCk7XHJcbiAgICAgIH1cclxuXHJcbiAgICAgIGNvbnN0IG5leHRCdXR0b24gPSBuZXh0LnF1ZXJ5U2VsZWN0b3IoJ2J1dHRvbltuYW1lPVwiYWRkXCJdJyk7XHJcbiAgICAgIGlmICghbmV4dEJ1dHRvbikgcmV0dXJuO1xyXG4gICAgICBhZGRCdXR0b24uZGF0YXNldC5sYWJlbElkbGUgPSBuZXh0QnV0dG9uLmRhdGFzZXQubGFiZWxJZGxlO1xyXG4gICAgICBhZGRCdXR0b24udG9nZ2xlQXR0cmlidXRlKCdkYXRhLWxpbWl0ZWQnLCBuZXh0QnV0dG9uLmhhc0F0dHJpYnV0ZSgnZGF0YS1saW1pdGVkJykpO1xyXG4gICAgICBhZGRCdXR0b24uZGlzYWJsZWQgPSBmYWxzZTtcclxuICAgICAgYWRkQnV0dG9uLnNldEF0dHJpYnV0ZSgnYXJpYS1kaXNhYmxlZCcsIFN0cmluZyhuZXh0QnV0dG9uLmRpc2FibGVkKSk7XHJcbiAgICAgIC8vIER1cmFudGUgXCJBZ2dpdW50b1wiIGwnZXRpY2hldHRhIHJlc3RhOiBsYSBudW92YSBhcnJpdmEgZGEgc29sYSBhbGxvIHNjYWRlcmUgZGVsIG1lc3NhZ2dpbyAob25TdWJtaXQpXHJcbiAgICAgIGlmICghWydhZGRpbmcnLCAnYWRkZWQnXS5pbmNsdWRlcyhhZGRCdXR0b24uZGF0YXNldC5zdGF0ZSkpIHRoaXMuc2V0QnV0dG9uU3RhdGUoYWRkQnV0dG9uLCAnaWRsZScpO1xyXG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcclxuICAgICAgaWYgKGVycm9yLm5hbWUgIT09ICdBYm9ydEVycm9yJykgY29uc29sZS5lcnJvcignW3Byb2R1Y3QtcGFnZV0gYWdnaW9ybmFtZW50byBkZWwgbGltaXRlIGRpIHF1YW50aXTDoCBub24gcml1c2NpdG8nLCBlcnJvcik7XHJcbiAgICB9XHJcbiAgfVxyXG5cclxuICAvKiAtLS0tLS0tLS0tIEFnZ2l1bnRhIGFsIGNhcnJlbGxvIC0tLS0tLS0tLS0gKi9cclxuXHJcbiAgZ2V0IGhlYWRlclNlY3Rpb24oKSB7XHJcbiAgICByZXR1cm4gZ2V0SGVhZGVyU2VjdGlvbigpO1xyXG4gIH1cclxuXHJcbiAgYXN5bmMgb25TdWJtaXQoZXZlbnQpIHtcclxuICAgIGNvbnN0IGZvcm0gPSBldmVudC50YXJnZXQ7XHJcbiAgICBpZiAoIWZvcm0ubWF0Y2hlcygnZm9ybVthY3Rpb24qPVwiL2NhcnQvYWRkXCJdJykpIHJldHVybjtcclxuICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XHJcblxyXG4gICAgY29uc3QgYnV0dG9uID0gZm9ybS5xdWVyeVNlbGVjdG9yKCdidXR0b25bbmFtZT1cImFkZFwiXScpO1xyXG4gICAgaWYgKCFidXR0b24gfHwgYnV0dG9uLmRpc2FibGVkIHx8IGJ1dHRvbi5nZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScpID09PSAndHJ1ZScpIHJldHVybjtcclxuICAgIGlmIChidXR0b24uZ2V0QXR0cmlidXRlKCdhcmlhLWRpc2FibGVkJykgPT09ICd0cnVlJykgcmV0dXJuO1xyXG5cclxuICAgIGNvbnN0IGVycm9yQm94ID0gZm9ybS5xdWVyeVNlbGVjdG9yKCdbZGF0YS1wcm9kdWN0LWZvcm0tZXJyb3JdJyk7XHJcbiAgICBlcnJvckJveC5oaWRkZW4gPSB0cnVlO1xyXG4gICAgdGhpcy5tYXJrUmVjaXBpZW50RXJyb3JzKGZvcm0pO1xyXG4gICAgdGhpcy5zZXRCdXR0b25TdGF0ZShidXR0b24sICdhZGRpbmcnKTtcclxuXHJcbiAgICB0cnkge1xyXG4gICAgICBjb25zdCBmb3JtRGF0YSA9IG5ldyBGb3JtRGF0YShmb3JtKTtcclxuICAgICAgLy8gc2hvcGlmeTpjYXJ0OmxpbmVzLXVwZGF0ZSAoc3RhbmRhcmQgZXZlbnQpIGF2dm9sZ2UgbGEgcmljaGllc3RhOyBwb3N0Q2FydCBjaGllZGUgYW5jaGVcclxuICAgICAgLy8gbCdIVE1MIGFnZ2lvcm5hdG8gZGkgaGVhZGVyIGUgY2FycmVsbGkgKGNhc3NldHRvLCBzZSBwcmVzZW50ZSlcclxuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IHdpdGhDYXJ0RXZlbnQoe1xyXG4gICAgICAgIHRhcmdldDogdGhpcyxcclxuICAgICAgICBldmVudENsYXNzOiAnQ2FydExpbmVzVXBkYXRlRXZlbnQnLFxyXG4gICAgICAgIHBheWxvYWQ6IHtcclxuICAgICAgICAgIGFjdGlvbjogJ2FkZCcsXHJcbiAgICAgICAgICBjb250ZXh0OiB0aGlzLmRhdGFzZXQuY2FydENvbnRleHQgfHwgJ3Byb2R1Y3QnLFxyXG4gICAgICAgICAgbGluZXM6IFt7IG1lcmNoYW5kaXNlSWQ6IFN0cmluZyhmb3JtRGF0YS5nZXQoJ2lkJykpLCBxdWFudGl0eTogTnVtYmVyKGZvcm1EYXRhLmdldCgncXVhbnRpdHknKSB8fCAxKSB9XSxcclxuICAgICAgICB9LFxyXG4gICAgICAgIHJ1bjogKCkgPT4gcG9zdENhcnQoJ2FkZCcsIGZvcm1EYXRhKSxcclxuICAgICAgICBnZXRDYXJ0OiBmZXRjaEFqYXhDYXJ0LCAvLyBjYXJ0L2FkZC5qcyByZXN0aXR1aXNjZSBnbGkgYXJ0aWNvbGkgYWdnaXVudGksIG5vbiBpbCBjYXJyZWxsb1xyXG4gICAgICB9KTtcclxuXHJcbiAgICAgIC8vIE5lbGwnYW50ZXByaW1hIHJhcGlkYSAoPGRpYWxvZz4gbmVsIHRvcCBsYXllcikgbCdpbW1hZ2luZSBpbiB2b2xvIHJlc3RlcmViYmUgc290dG8gaWwgcGFubmVsbG9cclxuICAgICAgY29uc3QgcXVpY2tWaWV3ID0gdGhpcy5jbG9zZXN0KCdxdWljay12aWV3Jyk7XHJcbiAgICAgIGlmICghcXVpY2tWaWV3KSBhd2FpdCB0aGlzLmZseVRvQ2FydCgpO1xyXG4gICAgICByZW5kZXJDYXJ0U2VjdGlvbnMoZGF0YS5zZWN0aW9ucyk7XHJcbiAgICAgIHRoaXMucmVzZXRSZWNpcGllbnQoZm9ybSk7XHJcbiAgICAgIHRoaXMuc2V0QnV0dG9uU3RhdGUoYnV0dG9uLCAnYWRkZWQnKTtcclxuICAgICAgc2V0VGltZW91dCgoKSA9PiB0aGlzLnNldEJ1dHRvblN0YXRlKGJ1dHRvbiwgJ2lkbGUnKSwgU1VDQ0VTU19MQUJFTF9NUyk7XHJcblxyXG4gICAgICAvLyBMJ2FudGVwcmltYSByYXBpZGEgc2kgY2hpdWRlIHByaW1hIGNoZSBzaSBhcHJhIGlsIGNhcnJlbGxvIGEgY2Fzc2V0dG8gKGNhcnQuanMpLCBzZSBhdHRpdm9cclxuICAgICAgYXdhaXQgcXVpY2tWaWV3Py5hZnRlckFkZFRvQ2FydD8uKCk7XHJcbiAgICAgIGRvY3VtZW50LmRpc3BhdGNoRXZlbnQobmV3IEN1c3RvbUV2ZW50KCdjYXJ0Oml0ZW0tYWRkZWQnLCB7IGRldGFpbDogZGF0YSB9KSk7XHJcbiAgICAgIC8vIFNlbnphIGNhc3NldHRvIG51bGxhIG1vc3RyZXJlYmJlIGwnYWdnaXVudGE6IGRvcG8gbGEgY2hpdXN1cmEgZGVsbCdhbnRlcHJpbWEgcmFwaWRhIGlsIHB1bHNhbnRlIG5vbiBzaSB2ZWRlIHBpw7kuXHJcbiAgICAgIC8vIFZhbGUgYW5jaGUgcGVyIGlsIGNhc3NldHRvIG5vbiBhbmNvcmEgZGVmaW5pdG8gKGNhcnQuanMgYXJyaXZhIGEgcGFnaW5hIGNhcmljYXRhLCB2aXRlLXRhZy1kZWZlcnJlZClcclxuICAgICAgaWYgKCFjdXN0b21FbGVtZW50cy5nZXQoJ2NhcnQtZHJhd2VyJykpIHNob3dDYXJ0QWRkZWRUb2FzdCgpO1xyXG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcclxuICAgICAgZXJyb3JCb3gudGV4dENvbnRlbnQgPSBlcnJvci5kYXRhID8gZXJyb3IubWVzc2FnZSA6IGVycm9yQm94LmRhdGFzZXQuZ2VuZXJpY0Vycm9yO1xyXG4gICAgICBlcnJvckJveC5oaWRkZW4gPSBmYWxzZTtcclxuICAgICAgdGhpcy5tYXJrUmVjaXBpZW50RXJyb3JzKGZvcm0sIGVycm9yLmRhdGE/LmVycm9ycyk7XHJcbiAgICAgIHRoaXMuc2V0QnV0dG9uU3RhdGUoYnV0dG9uLCAnaWRsZScpO1xyXG4gICAgfVxyXG4gIH1cclxuXHJcbiAgc2V0QnV0dG9uU3RhdGUoYnV0dG9uLCBzdGF0ZSkge1xyXG4gICAgY29uc3QgbGFiZWwgPSBidXR0b24ucXVlcnlTZWxlY3RvcignW2RhdGEtYWRkLWxhYmVsXScpO1xyXG4gICAgY29uc3QgbGFiZWxzID0geyBpZGxlOiBidXR0b24uZGF0YXNldC5sYWJlbElkbGUsIGFkZGluZzogYnV0dG9uLmRhdGFzZXQubGFiZWxBZGRpbmcsIGFkZGVkOiBidXR0b24uZGF0YXNldC5sYWJlbEFkZGVkIH07XHJcbiAgICBsYWJlbC50ZXh0Q29udGVudCA9IGxhYmVsc1tzdGF0ZV07XHJcbiAgICBidXR0b24uZGF0YXNldC5zdGF0ZSA9IHN0YXRlO1xyXG4gICAgYnV0dG9uLnNldEF0dHJpYnV0ZSgnYXJpYS1idXN5JywgU3RyaW5nKHN0YXRlID09PSAnYWRkaW5nJykpO1xyXG4gIH1cclxuXHJcbiAgLyoqIEwnaW1tYWdpbmUgZGVsIHByb2RvdHRvIFwidm9sYVwiIG5lbCBjYXJyZWxsbyBkZWxsJ2hlYWRlciwgY2hlIHBvaSBzb2JiYWx6YSAoZXNlbXBpbyBcIkFkZCB0byBiYXNrZXRcIikuICovXHJcbiAgYXN5bmMgZmx5VG9DYXJ0KCkge1xyXG4gICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5oZWFkZXJTZWN0aW9uPy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1oZWFkZXItY2FydF0nKTtcclxuICAgIGNvbnN0IHNvdXJjZUltYWdlID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1wcm9kdWN0LXBhcnQ9XCJtZWRpYVwiXSBpbWcnKTtcclxuICAgIGlmICghdGFyZ2V0IHx8ICFzb3VyY2VJbWFnZSB8fCBwcmVmZXJzUmVkdWNlZE1vdGlvbigpKSByZXR1cm47XHJcblxyXG4gICAgLy8gTCdoZWFkZXIgXCJhIHNjb21wYXJzYVwiIGRldmUgZXNzZXJlIHZpc2liaWxlIHBlciBmYXIgYXR0ZXJyYXJlIGwnYW5pbWF6aW9uZVxyXG4gICAgdGhpcy5oZWFkZXJTZWN0aW9uLnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS1oZWFkZXItaGlkZGVuJyk7XHJcblxyXG4gICAgY29uc3QgZnJvbSA9IHNvdXJjZUltYWdlLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xyXG4gICAgY29uc3QgdG8gPSB0YXJnZXQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XHJcbiAgICBpZiAoZnJvbS53aWR0aCA9PT0gMCB8fCBmcm9tLmJvdHRvbSA8IDAgfHwgZnJvbS50b3AgPiB3aW5kb3cuaW5uZXJIZWlnaHQpIHJldHVybjsgLy8gaW1tYWdpbmUgZnVvcmkgc2NoZXJtb1xyXG5cclxuICAgIGNvbnN0IHNpemUgPSBNYXRoLm1pbigxNDAsIGZyb20ud2lkdGgpO1xyXG4gICAgY29uc3Qgc3RhcnRYID0gZnJvbS5sZWZ0ICsgZnJvbS53aWR0aCAvIDIgLSBzaXplIC8gMjtcclxuICAgIGNvbnN0IHN0YXJ0WSA9IGZyb20udG9wICsgZnJvbS5oZWlnaHQgLyAyIC0gc2l6ZSAvIDI7XHJcbiAgICBjb25zdCBkeCA9IHRvLmxlZnQgKyB0by53aWR0aCAvIDIgLSAoc3RhcnRYICsgc2l6ZSAvIDIpO1xyXG4gICAgY29uc3QgZHkgPSB0by50b3AgKyB0by5oZWlnaHQgLyAyIC0gKHN0YXJ0WSArIHNpemUgLyAyKTtcclxuXHJcbiAgICBjb25zdCBmbHllciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xyXG4gICAgZmx5ZXIuc2V0QXR0cmlidXRlKCdhcmlhLWhpZGRlbicsICd0cnVlJyk7XHJcbiAgICBPYmplY3QuYXNzaWduKGZseWVyLnN0eWxlLCB7XHJcbiAgICAgIHBvc2l0aW9uOiAnZml4ZWQnLFxyXG4gICAgICBsZWZ0OiBgJHtzdGFydFh9cHhgLFxyXG4gICAgICB0b3A6IGAke3N0YXJ0WX1weGAsXHJcbiAgICAgIHdpZHRoOiBgJHtzaXplfXB4YCxcclxuICAgICAgaGVpZ2h0OiBgJHtzaXplfXB4YCxcclxuICAgICAgekluZGV4OiAnNjAnLFxyXG4gICAgICBwb2ludGVyRXZlbnRzOiAnbm9uZScsXHJcbiAgICAgIGJvcmRlclJhZGl1czogJ3ZhcigtLXJhZGl1cy1sZyknLFxyXG4gICAgICBvdmVyZmxvdzogJ2hpZGRlbicsXHJcbiAgICAgIGJveFNoYWRvdzogJ3ZhcigtLXNoYWRvdy00MDApJyxcclxuICAgICAgYmFja2dyb3VuZDogYGNlbnRlciAvIGNvdmVyIG5vLXJlcGVhdCB1cmwoXCIke3NvdXJjZUltYWdlLmN1cnJlbnRTcmMgfHwgc291cmNlSW1hZ2Uuc3JjfVwiKWAsXHJcbiAgICB9KTtcclxuICAgIGRvY3VtZW50LmJvZHkuYXBwZW5kKGZseWVyKTtcclxuXHJcbiAgICBjb25zdCBkdXJhdGlvbiA9IDAuNjtcclxuICAgIGF3YWl0IGFuaW1hdGUoXHJcbiAgICAgIGZseWVyLFxyXG4gICAgICB7XHJcbiAgICAgICAgdHJhbnNsYXRlOiBhcmNLZXlmcmFtZXMoZHgsIGR5KSxcclxuICAgICAgICBzY2FsZTogWzEsIDAuMjVdLFxyXG4gICAgICAgIG9wYWNpdHk6IFsxLCAxLCAxLCAwXSxcclxuICAgICAgfSxcclxuICAgICAgeyBkdXJhdGlvbiwgZWFzZTogWzAuNTUsIDAsIDAuNzUsIDAuNV0gfSxcclxuICAgICk7XHJcbiAgICBmbHllci5yZW1vdmUoKTtcclxuXHJcbiAgICAvLyBJbCBjYXJyZWxsbyBcImluY2Fzc2FcIiBpbCBjb2xwb1xyXG4gICAgYW5pbWF0ZSh0YXJnZXQsIHsgc2NhbGU6IFsxLCAxLjE1LCAwLjk1LCAxXSB9LCB7IGR1cmF0aW9uOiAwLjQsIGVhc2U6ICdlYXNlT3V0JyB9KTtcclxuICB9XHJcbn1cclxuXHJcbmlmICghY3VzdG9tRWxlbWVudHMuZ2V0KCdwcm9kdWN0LXBhZ2UnKSkge1xyXG4gIGN1c3RvbUVsZW1lbnRzLmRlZmluZSgncHJvZHVjdC1wYWdlJywgUHJvZHVjdFBhZ2UpO1xyXG59XHJcbiJdLCJmaWxlIjoicHJvZHVjdC1wYWdlLkM2dmpERVRYLmpzIn0=