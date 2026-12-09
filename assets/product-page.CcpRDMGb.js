import { t as animateMini } from "./animate-style.fRmUAMjm.js";
import { a as withProductSelectEvent, c as getHeaderSection, d as renderCartSections, l as postCart, r as withCartEvent, t as fetchAjaxCart } from "./standard-events.CZItH84p.js";
import { t as prefersReducedMotion } from "./reduced-motion.C2u-BlND.js";
import { n as syncQuantitySteps, t as quantityBounds } from "./quantity-steps.CtOdopJy.js";
import { t as showCartAddedToast } from "./toast.HC2502xD.js";
import { t as __vitePreload } from "./preload-helper.DDTdSCVL.js";
// frontend/scripts/product-page.js
/**
* <product-page>: pagina prodotto, anteprima rapida e prodotto in evidenza. Senza JS funzionano <select name="id">
* e il form verso /cart/add. Varianti via Section Rendering con `option_values` (sostituisce le [data-product-part]:
* prezzi sempre dal Liquid), combined listings (swapProduct), aggiunta con cart/add.js, volo nel carrello (idea
* dall'esempio Motion "Add to basket", https://motion.dev/examples/js-add-to-basket, con motion/mini).
* Attributi: data-update-url="false" (variante non nell'URL), data-product-swap="false" (un combined listing apre
* la sua pagina), data-cart-context (contesto di shopify:cart:lines-update, default 'product').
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
		this.observeBuyBar();
		if (this.querySelector("[data-product-part=\"pickup\"]")) __vitePreload(() => import("./pickup-availability.B-9mvC4s.js"), [], import.meta.url);
		if (this.querySelector("product-addons")) __vitePreload(() => import("./product-addons.BMG7yhvo.js"), [], import.meta.url);
	}
	disconnectedCallback() {
		this.removeEventListener("change", this.onChange);
		this.removeEventListener("submit", this.onSubmit);
		this.removeEventListener("click", this.onClick);
		this.removeEventListener("input", this.onInput);
		document.removeEventListener("cart:sections-rendered", this.refreshCartLimit);
		this.variantRequest?.abort();
		this.limitRequest?.abort();
		this.buyBarObserver?.disconnect();
	}
	get mainAddButton() {
		return this.querySelector("[data-product-part=\"buy-buttons\"] button[name=\"add\"]");
	}
	/** Visibile solo quando il pulsante del form è sopra lo schermo; si osserva di nuovo dopo il cambio variante. */
	observeBuyBar() {
		if (!this.querySelector("[data-product-part=\"buy-bar\"]")) return;
		const target = this.mainAddButton;
		if (!target) return;
		this.buyBarObserver?.disconnect();
		this.buyBarObserver = new IntersectionObserver(([entry]) => {
			this.toggleAttribute("data-buy-bar", !entry.isIntersecting && entry.boundingClientRect.bottom < 0);
		});
		this.buyBarObserver.observe(target);
		this.syncBuyBar();
	}
	/** Etichetta e stato come il pulsante del form (limite nel carrello, aggiunta in corso, aggiunto). */
	syncBuyBar() {
		const bar = this.querySelector("[data-buy-bar-button]");
		const main = this.mainAddButton;
		if (!bar || !main) return;
		bar.disabled = main.disabled;
		if (main.hasAttribute("aria-disabled")) bar.setAttribute("aria-disabled", main.getAttribute("aria-disabled"));
		bar.setAttribute("aria-busy", main.getAttribute("aria-busy") ?? "false");
		const label = bar.querySelector("[data-buy-bar-label]");
		const mainLabel = main.querySelector("[data-add-label]");
		if (label && mainLabel) label.textContent = mainLabel.textContent;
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
	/** data-section-url: anteprima rapida aperta da una collezione. I combined listings confrontano data-product-url. */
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
		this.observeBuyBar();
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
	* Combined listings: si sostituisce tutto il prodotto, <s-view-event> compreso (emette shopify:product:view del
	* nuovo prodotto), quindi niente shopify:product:select, che descriverebbe il prodotto precedente.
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
	* Annuncia prezzo e stato del pulsante. Le regioni live delle parti sostituite non annuncerebbero nulla: si usa
	* [data-product-status], che resta in pagina.
	*/
	announceVariant() {
		const status = this.querySelector("[data-product-status]");
		if (!status) return;
		const text = (selector) => this.querySelector(selector)?.textContent.replace(/\s+/g, " ").trim() ?? "";
		status.textContent = [text("[data-product-part=\"price\"]"), text("[data-add-label]")].filter(Boolean).join(". ");
	}
	/** La quantità si adatta alla regola della nuova variante. */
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
	/** Il campo "if_present" serve solo senza JS. Campi attivi solo a casella accesa: spenta, il buono non parte. */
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
	markRecipientErrors(form, errors) {
		form.querySelectorAll("[data-recipient-fields] [aria-invalid]").forEach((field) => field.removeAttribute("aria-invalid"));
		if (!errors || typeof errors !== "object") return;
		const fields = Object.keys(errors).map((key) => form.querySelector(`[id^="Recipient-${key}-"]`)).filter(Boolean);
		fields.forEach((field) => field.setAttribute("aria-invalid", "true"));
		fields[0]?.focus();
	}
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
	* Il limite aggiungibile dipende dal carrello: si rilegge la section. Il pulsante non si sostituisce e si spegne con
	* aria-disabled: può avere il focus, che il cassetto alla chiusura gli restituisce.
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
			this.syncBuyBar();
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
			const addonsBlock = this.querySelector("product-addons");
			const addons = addonsBlock?.selectedItems?.() ?? [];
			const lines = [{
				merchandiseId: String(formData.get("id")),
				quantity: Number(formData.get("quantity") || 1)
			}];
			addons.forEach((item) => lines.push({
				merchandiseId: String(item.id),
				quantity: item.quantity
			}));
			const body = addons.length ? { items: [this.itemFromForm(formData), ...addons] } : formData;
			const data = await withCartEvent({
				target: this,
				eventClass: "CartLinesUpdateEvent",
				payload: {
					action: "add",
					context: this.dataset.cartContext || "product",
					lines
				},
				run: () => postCart("add", body),
				getCart: fetchAjaxCart
			});
			addonsBlock?.reset?.();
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
			if (event.submitter?.matches("[data-buy-bar-button]")) errorBox.scrollIntoView({
				block: "center",
				behavior: prefersReducedMotion() ? "auto" : "smooth"
			});
			this.markRecipientErrors(form, error.data?.errors);
			this.setButtonState(button, "idle");
		}
	}
	/** Il prodotto del form nel formato `items` di cart/add.js (serve quando si aggiungono anche gli accessori). */
	itemFromForm(formData) {
		const item = {
			id: Number(formData.get("id")),
			quantity: Number(formData.get("quantity") || 1)
		};
		const plan = formData.get("selling_plan");
		if (plan) item.selling_plan = Number(plan);
		const properties = {};
		for (const [key, value] of formData) {
			const match = key.match(/^properties\[(.+)\]$/);
			if (match && typeof value === "string") properties[match[1]] = value;
		}
		if (Object.keys(properties).length) item.properties = properties;
		return item;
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
		this.syncBuyBar();
	}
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


//# sourceMappingURL=data:application/json;base64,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QUFHLE1BQU0sR0FBRyxTQUFTLEtBQUssU0FBUyxPQUFPO0VBRXJELE1BQU0sUUFBUSxTQUFTLGNBQWMsS0FBSztFQUMxQyxNQUFNLGFBQWEsZUFBZSxNQUFNO0VBQ3hDLE9BQU8sT0FBTyxNQUFNLE9BQU87R0FDekIsVUFBVTtHQUNWLE1BQU0sR0FBRyxPQUFPO0dBQ2hCLEtBQUssR0FBRyxPQUFPO0dBQ2YsT0FBTyxHQUFHLEtBQUs7R0FDZixRQUFRLEdBQUcsS0FBSztHQUNoQixRQUFRO0dBQ1IsZUFBZTtHQUNmLGNBQWM7R0FDZCxVQUFVO0dBQ1YsV0FBVztHQUNYLFlBQVksaUNBQWlDLFlBQVksY0FBYyxZQUFZLElBQUk7RUFDekYsQ0FBQztFQUNELFNBQVMsS0FBSyxPQUFPLEtBQUs7RUFHMUIsTUFBTUEsWUFDSixPQUNBO0dBQ0UsV0FBVyxhQUFhLElBQUksRUFBRTtHQUM5QixPQUFPLENBQUMsR0FBRyxHQUFJO0dBQ2YsU0FBUztJQUFDO0lBQUc7SUFBRztJQUFHO0dBQUM7RUFDdEIsR0FDQTtHQUFFO0dBQVUsTUFBTTtJQUFDO0lBQU07SUFBRztJQUFNO0dBQUc7RUFBRSxDQUN6QztFQUNBLE1BQU0sT0FBTztFQUViLFlBQVEsUUFBUSxFQUFFLE9BQU87R0FBQztHQUFHO0dBQU07R0FBTTtFQUFDLEVBQUUsR0FBRztHQUFFLFVBQVU7R0FBSyxNQUFNO0VBQVUsQ0FBQztDQUNuRjtBQUNGO0FBRUEsSUFBSSxDQUFDLGVBQWUsSUFBSSxjQUFjLEdBQ3BDLGVBQWUsT0FBTyxnQkFBZ0IsV0FBVyIsIm5hbWVzIjpbImFuaW1hdGUiXSwiaWdub3JlTGlzdCI6W10sInNvdXJjZXMiOlsiLi4vZnJvbnRlbmQvc2NyaXB0cy9wcm9kdWN0LXBhZ2UuanMiXSwic291cmNlc0NvbnRlbnQiOlsiLyoqXG4gKiA8cHJvZHVjdC1wYWdlPjogcGFnaW5hIHByb2RvdHRvLCBhbnRlcHJpbWEgcmFwaWRhIGUgcHJvZG90dG8gaW4gZXZpZGVuemEuIFNlbnphIEpTIGZ1bnppb25hbm8gPHNlbGVjdCBuYW1lPVwiaWRcIj5cbiAqIGUgaWwgZm9ybSB2ZXJzbyAvY2FydC9hZGQuIFZhcmlhbnRpIHZpYSBTZWN0aW9uIFJlbmRlcmluZyBjb24gYG9wdGlvbl92YWx1ZXNgIChzb3N0aXR1aXNjZSBsZSBbZGF0YS1wcm9kdWN0LXBhcnRdOlxuICogcHJlenppIHNlbXByZSBkYWwgTGlxdWlkKSwgY29tYmluZWQgbGlzdGluZ3MgKHN3YXBQcm9kdWN0KSwgYWdnaXVudGEgY29uIGNhcnQvYWRkLmpzLCB2b2xvIG5lbCBjYXJyZWxsbyAoaWRlYVxuICogZGFsbCdlc2VtcGlvIE1vdGlvbiBcIkFkZCB0byBiYXNrZXRcIiwgaHR0cHM6Ly9tb3Rpb24uZGV2L2V4YW1wbGVzL2pzLWFkZC10by1iYXNrZXQsIGNvbiBtb3Rpb24vbWluaSkuXG4gKiBBdHRyaWJ1dGk6IGRhdGEtdXBkYXRlLXVybD1cImZhbHNlXCIgKHZhcmlhbnRlIG5vbiBuZWxsJ1VSTCksIGRhdGEtcHJvZHVjdC1zd2FwPVwiZmFsc2VcIiAodW4gY29tYmluZWQgbGlzdGluZyBhcHJlXG4gKiBsYSBzdWEgcGFnaW5hKSwgZGF0YS1jYXJ0LWNvbnRleHQgKGNvbnRlc3RvIGRpIHNob3BpZnk6Y2FydDpsaW5lcy11cGRhdGUsIGRlZmF1bHQgJ3Byb2R1Y3QnKS5cbiAqL1xuXG5pbXBvcnQgeyBhbmltYXRlIH0gZnJvbSAnbW90aW9uL21pbmknO1xuaW1wb3J0IHsgZ2V0SGVhZGVyU2VjdGlvbiwgcG9zdENhcnQsIHJlbmRlckNhcnRTZWN0aW9ucyB9IGZyb20gJy4vY2FydC1hcGkuanMnO1xuaW1wb3J0IHsgcHJlZmVyc1JlZHVjZWRNb3Rpb24gfSBmcm9tICcuL3JlZHVjZWQtbW90aW9uLmpzJztcbmltcG9ydCB7IHF1YW50aXR5Qm91bmRzLCBzeW5jUXVhbnRpdHlTdGVwcyB9IGZyb20gJy4vcXVhbnRpdHktc3RlcHMuanMnO1xuaW1wb3J0IHsgZmV0Y2hBamF4Q2FydCwgd2l0aENhcnRFdmVudCwgd2l0aFByb2R1Y3RTZWxlY3RFdmVudCB9IGZyb20gJy4vc3RhbmRhcmQtZXZlbnRzLmpzJztcbmltcG9ydCB7IHNob3dDYXJ0QWRkZWRUb2FzdCB9IGZyb20gJy4vdG9hc3QuanMnO1xuXG5jb25zdCBTVUNDRVNTX0xBQkVMX01TID0gMjAwMDtcblxuLyoqIFB1bnRpIGRpIHVuYSBjdXJ2YSBkaSBCw6l6aWVyIHF1YWRyYXRpY2EgZGEgKDAsMCkgYSAoZHgsZHkpLCBjb24gaWwgdmVydGljZSBzb2xsZXZhdG8gdmVyc28gbCdhbHRvLiAqL1xuZnVuY3Rpb24gYXJjS2V5ZnJhbWVzKGR4LCBkeSwgc3RlcHMgPSAxNikge1xuICBjb25zdCBjeCA9IGR4ICogMC41O1xuICBjb25zdCBjeSA9IE1hdGgubWluKDAsIGR5KSAtIE1hdGgubWF4KDgwLCBNYXRoLmFicyhkeCkgKiAwLjI1KTsgLy8gcHVudG8gZGkgY29udHJvbGxvIHNvcHJhIGxhIHRyYWlldHRvcmlhXG4gIHJldHVybiBBcnJheS5mcm9tKHsgbGVuZ3RoOiBzdGVwcyArIDEgfSwgKF8sIGkpID0+IHtcbiAgICBjb25zdCB0ID0gaSAvIHN0ZXBzO1xuICAgIGNvbnN0IHggPSAyICogKDEgLSB0KSAqIHQgKiBjeCArIHQgKiB0ICogZHg7XG4gICAgY29uc3QgeSA9IDIgKiAoMSAtIHQpICogdCAqIGN5ICsgdCAqIHQgKiBkeTtcbiAgICByZXR1cm4gYCR7eH1weCAke3l9cHhgO1xuICB9KTtcbn1cblxuY2xhc3MgUHJvZHVjdFBhZ2UgZXh0ZW5kcyBIVE1MRWxlbWVudCB7XG4gIGNvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMub25DaGFuZ2UgPSB0aGlzLm9uQ2hhbmdlLmJpbmQodGhpcyk7XG4gICAgdGhpcy5vblN1Ym1pdCA9IHRoaXMub25TdWJtaXQuYmluZCh0aGlzKTtcbiAgICB0aGlzLm9uQ2xpY2sgPSB0aGlzLm9uQ2xpY2suYmluZCh0aGlzKTtcbiAgICB0aGlzLm9uSW5wdXQgPSB0aGlzLm9uSW5wdXQuYmluZCh0aGlzKTtcbiAgICB0aGlzLnJlZnJlc2hDYXJ0TGltaXQgPSB0aGlzLnJlZnJlc2hDYXJ0TGltaXQuYmluZCh0aGlzKTtcblxuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgdGhpcy5vbkNoYW5nZSk7XG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdzdWJtaXQnLCB0aGlzLm9uU3VibWl0KTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5vbkNsaWNrKTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgdGhpcy5vbklucHV0KTtcbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdjYXJ0OnNlY3Rpb25zLXJlbmRlcmVkJywgdGhpcy5yZWZyZXNoQ2FydExpbWl0KTtcblxuICAgIHRoaXMuc3luY1JlY2lwaWVudCgpO1xuICAgIHRoaXMuc3luY1F1YW50aXR5KCk7XG4gICAgdGhpcy5vYnNlcnZlQnV5QmFyKCk7XG4gICAgLy8gTGEgcGFydGUsIG5vbiBpbCBjb21wb25lbnRlOiBjb24gbGEgdmFyaWFudGUgaW5pemlhbGUgZXNhdXJpdGEgaWwgY29tcG9uZW50ZSBhcnJpdmEgc29sbyBhbCBjYW1iaW8gdmFyaWFudGVcbiAgICBpZiAodGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1wcm9kdWN0LXBhcnQ9XCJwaWNrdXBcIl0nKSkgaW1wb3J0KCcuL3BpY2t1cC1hdmFpbGFiaWxpdHkuanMnKTtcbiAgICBpZiAodGhpcy5xdWVyeVNlbGVjdG9yKCdwcm9kdWN0LWFkZG9ucycpKSBpbXBvcnQoJy4vcHJvZHVjdC1hZGRvbnMuanMnKTtcbiAgfVxuXG4gIGRpc2Nvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMucmVtb3ZlRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgdGhpcy5vbkNoYW5nZSk7XG4gICAgdGhpcy5yZW1vdmVFdmVudExpc3RlbmVyKCdzdWJtaXQnLCB0aGlzLm9uU3VibWl0KTtcbiAgICB0aGlzLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5vbkNsaWNrKTtcbiAgICB0aGlzLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2lucHV0JywgdGhpcy5vbklucHV0KTtcbiAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCdjYXJ0OnNlY3Rpb25zLXJlbmRlcmVkJywgdGhpcy5yZWZyZXNoQ2FydExpbWl0KTtcbiAgICB0aGlzLnZhcmlhbnRSZXF1ZXN0Py5hYm9ydCgpO1xuICAgIHRoaXMubGltaXRSZXF1ZXN0Py5hYm9ydCgpO1xuICAgIHRoaXMuYnV5QmFyT2JzZXJ2ZXI/LmRpc2Nvbm5lY3QoKTtcbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0gQmFycmEgZCdhY3F1aXN0byBmaXNzYSAoc25pcHBldHMvcHJvZHVjdC1idXktYmFyLmxpcXVpZCkgLS0tLS0tLS0tLSAqL1xuXG4gIGdldCBtYWluQWRkQnV0dG9uKCkge1xuICAgIHJldHVybiB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXByb2R1Y3QtcGFydD1cImJ1eS1idXR0b25zXCJdIGJ1dHRvbltuYW1lPVwiYWRkXCJdJyk7XG4gIH1cblxuICAvKiogVmlzaWJpbGUgc29sbyBxdWFuZG8gaWwgcHVsc2FudGUgZGVsIGZvcm0gw6ggc29wcmEgbG8gc2NoZXJtbzsgc2kgb3NzZXJ2YSBkaSBudW92byBkb3BvIGlsIGNhbWJpbyB2YXJpYW50ZS4gKi9cbiAgb2JzZXJ2ZUJ1eUJhcigpIHtcbiAgICBpZiAoIXRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtcHJvZHVjdC1wYXJ0PVwiYnV5LWJhclwiXScpKSByZXR1cm47XG4gICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5tYWluQWRkQnV0dG9uO1xuICAgIGlmICghdGFyZ2V0KSByZXR1cm47XG4gICAgdGhpcy5idXlCYXJPYnNlcnZlcj8uZGlzY29ubmVjdCgpO1xuICAgIHRoaXMuYnV5QmFyT2JzZXJ2ZXIgPSBuZXcgSW50ZXJzZWN0aW9uT2JzZXJ2ZXIoKFtlbnRyeV0pID0+IHtcbiAgICAgIHRoaXMudG9nZ2xlQXR0cmlidXRlKCdkYXRhLWJ1eS1iYXInLCAhZW50cnkuaXNJbnRlcnNlY3RpbmcgJiYgZW50cnkuYm91bmRpbmdDbGllbnRSZWN0LmJvdHRvbSA8IDApO1xuICAgIH0pO1xuICAgIHRoaXMuYnV5QmFyT2JzZXJ2ZXIub2JzZXJ2ZSh0YXJnZXQpO1xuICAgIHRoaXMuc3luY0J1eUJhcigpO1xuICB9XG5cbiAgLyoqIEV0aWNoZXR0YSBlIHN0YXRvIGNvbWUgaWwgcHVsc2FudGUgZGVsIGZvcm0gKGxpbWl0ZSBuZWwgY2FycmVsbG8sIGFnZ2l1bnRhIGluIGNvcnNvLCBhZ2dpdW50bykuICovXG4gIHN5bmNCdXlCYXIoKSB7XG4gICAgY29uc3QgYmFyID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1idXktYmFyLWJ1dHRvbl0nKTtcbiAgICBjb25zdCBtYWluID0gdGhpcy5tYWluQWRkQnV0dG9uO1xuICAgIGlmICghYmFyIHx8ICFtYWluKSByZXR1cm47XG4gICAgYmFyLmRpc2FibGVkID0gbWFpbi5kaXNhYmxlZDtcbiAgICBpZiAobWFpbi5oYXNBdHRyaWJ1dGUoJ2FyaWEtZGlzYWJsZWQnKSkgYmFyLnNldEF0dHJpYnV0ZSgnYXJpYS1kaXNhYmxlZCcsIG1haW4uZ2V0QXR0cmlidXRlKCdhcmlhLWRpc2FibGVkJykpO1xuICAgIGJhci5zZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScsIG1haW4uZ2V0QXR0cmlidXRlKCdhcmlhLWJ1c3knKSA/PyAnZmFsc2UnKTtcbiAgICBjb25zdCBsYWJlbCA9IGJhci5xdWVyeVNlbGVjdG9yKCdbZGF0YS1idXktYmFyLWxhYmVsXScpO1xuICAgIGNvbnN0IG1haW5MYWJlbCA9IG1haW4ucXVlcnlTZWxlY3RvcignW2RhdGEtYWRkLWxhYmVsXScpO1xuICAgIGlmIChsYWJlbCAmJiBtYWluTGFiZWwpIGxhYmVsLnRleHRDb250ZW50ID0gbWFpbkxhYmVsLnRleHRDb250ZW50O1xuICB9XG5cbiAgLyogLS0tLS0tLS0tLSBWYXJpYW50aSAtLS0tLS0tLS0tICovXG5cbiAgb25DaGFuZ2UoZXZlbnQpIHtcbiAgICBpZiAoZXZlbnQudGFyZ2V0Lm1hdGNoZXMoJ2lucHV0W2RhdGEtb3B0aW9uLXZhbHVlLWlkXScpKSB0aGlzLnVwZGF0ZVZhcmlhbnQoZXZlbnQudGFyZ2V0KTtcbiAgICBlbHNlIGlmIChldmVudC50YXJnZXQubWF0Y2hlcygnaW5wdXRbbmFtZT1cInNlbGxpbmdfcGxhblwiXScpKSB0aGlzLnVwZGF0ZVNlbGxpbmdQbGFuKGV2ZW50LnRhcmdldCk7XG4gICAgZWxzZSBpZiAoZXZlbnQudGFyZ2V0Lm1hdGNoZXMoJ1tkYXRhLXJlY2lwaWVudC10b2dnbGVdJykpIHRoaXMuc3luY1JlY2lwaWVudCgpO1xuICB9XG5cbiAgLyoqIE9wemlvbmUgZGkgYWNxdWlzdG86IHNpIGFnZ2lvcm5hIHNvbG8gaWwgcHJlenpvLCBsYSB2YXJpYW50ZSBub24gY2FtYmlhIChuZXNzdW4gc2hvcGlmeTpwcm9kdWN0OnNlbGVjdCkuICovXG4gIGFzeW5jIHVwZGF0ZVNlbGxpbmdQbGFuKGNoYW5nZWRJbnB1dCkge1xuICAgIGNvbnN0IGNoZWNrZWQgPSBBcnJheS5mcm9tKHRoaXMucXVlcnlTZWxlY3RvckFsbCgnaW5wdXRbZGF0YS1vcHRpb24tdmFsdWUtaWRdOmNoZWNrZWQnKSk7XG4gICAgdGhpcy52YXJpYW50UmVxdWVzdD8uYWJvcnQoKTtcbiAgICB0aGlzLnZhcmlhbnRSZXF1ZXN0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICAgIGNvbnN0IHsgc2lnbmFsIH0gPSB0aGlzLnZhcmlhbnRSZXF1ZXN0O1xuICAgIHRoaXMuc2V0QXR0cmlidXRlKCdhcmlhLWJ1c3knLCAndHJ1ZScpO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLnJlbmRlclZhcmlhbnQoY2hlY2tlZC5tYXAoKGlucHV0KSA9PiBpbnB1dC5kYXRhc2V0Lm9wdGlvblZhbHVlSWQpLCBjaGFuZ2VkSW5wdXQsIHNpZ25hbCk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGlmIChlcnJvci5uYW1lICE9PSAnQWJvcnRFcnJvcicpIGNvbnNvbGUuZXJyb3IoJ1twcm9kdWN0LXBhZ2VdIGFnZ2lvcm5hbWVudG8gb3B6aW9uZSBkaSBhY3F1aXN0byBub24gcml1c2NpdG8nLCBlcnJvcik7XG4gICAgfSBmaW5hbGx5IHtcbiAgICAgIGlmICghc2lnbmFsLmFib3J0ZWQpIHRoaXMucmVtb3ZlQXR0cmlidXRlKCdhcmlhLWJ1c3knKTtcbiAgICB9XG4gIH1cblxuICBhc3luYyB1cGRhdGVWYXJpYW50KGNoYW5nZWRJbnB1dCkge1xuICAgIGNvbnN0IGNoZWNrZWQgPSBBcnJheS5mcm9tKHRoaXMucXVlcnlTZWxlY3RvckFsbCgnaW5wdXRbZGF0YS1vcHRpb24tdmFsdWUtaWRdOmNoZWNrZWQnKSk7XG4gICAgY29uc3Qgb3B0aW9uVmFsdWVJZHMgPSBjaGVja2VkLm1hcCgoaW5wdXQpID0+IGlucHV0LmRhdGFzZXQub3B0aW9uVmFsdWVJZCk7XG5cbiAgICB0aGlzLnZhcmlhbnRSZXF1ZXN0Py5hYm9ydCgpO1xuICAgIHRoaXMudmFyaWFudFJlcXVlc3QgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gICAgY29uc3QgeyBzaWduYWwgfSA9IHRoaXMudmFyaWFudFJlcXVlc3Q7XG4gICAgdGhpcy5zZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScsICd0cnVlJyk7XG5cbiAgICBjb25zdCBwcm9kdWN0VXJsID0gY2hhbmdlZElucHV0LmRhdGFzZXQucHJvZHVjdFVybDtcbiAgICBjb25zdCBwYXRoT2YgPSAodXJsKSA9PiBuZXcgVVJMKHVybCwgd2luZG93LmxvY2F0aW9uLm9yaWdpbikucGF0aG5hbWU7XG4gICAgaWYgKHByb2R1Y3RVcmwgJiYgcGF0aE9mKHByb2R1Y3RVcmwpICE9PSBwYXRoT2YodGhpcy5kYXRhc2V0LnByb2R1Y3RVcmwpKSB7XG4gICAgICAvLyBQcm9kb3R0byBpbiBldmlkZW56YTogbGEgc2VjdGlvbiByZW5kZXJlYmJlIGlsIHByb2RvdHRvIGRlbGxlIHN1ZSBpbXBvc3RhemlvbmksIG5vbiBxdWVsbG8gcmljaGllc3RvXG4gICAgICBpZiAodGhpcy5kYXRhc2V0LnByb2R1Y3RTd2FwID09PSAnZmFsc2UnKSB7XG4gICAgICAgIHdpbmRvdy5sb2NhdGlvbi5hc3NpZ24ocHJvZHVjdFVybCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IHRoaXMuc3dhcFByb2R1Y3QocHJvZHVjdFVybCwgb3B0aW9uVmFsdWVJZHMsIGNoYW5nZWRJbnB1dCwgc2lnbmFsKTtcbiAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgIC8vIEVzLiBpbCBwcm9kb3R0byBjb2xsZWdhdG8gdXNhIHVuIGFsdHJvIHRlbXBsYXRlOiBuYXZpZ2F6aW9uZSBub3JtYWxlXG4gICAgICAgIGlmIChlcnJvci5uYW1lICE9PSAnQWJvcnRFcnJvcicpIHdpbmRvdy5sb2NhdGlvbi5hc3NpZ24ocHJvZHVjdFVybCk7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBpZiAoIXNpZ25hbC5hYm9ydGVkKSB0aGlzLnJlbW92ZUF0dHJpYnV0ZSgnYXJpYS1idXN5Jyk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHdpdGhQcm9kdWN0U2VsZWN0RXZlbnQoe1xuICAgICAgICB0YXJnZXQ6IHRoaXMsXG4gICAgICAgIHByb2R1Y3Q6IHsgaWQ6IHRoaXMuZGF0YXNldC5wcm9kdWN0R2lkLCB0aXRsZTogdGhpcy5kYXRhc2V0LnByb2R1Y3RUaXRsZSwgaGFuZGxlOiB0aGlzLmRhdGFzZXQucHJvZHVjdEhhbmRsZSB9LFxuICAgICAgICBzZWxlY3RlZE9wdGlvbnM6IGNoZWNrZWQubWFwKChpbnB1dCkgPT4gKHsgbmFtZTogaW5wdXQuZGF0YXNldC5vcHRpb25OYW1lLCB2YWx1ZTogaW5wdXQudmFsdWUgfSkpLFxuICAgICAgICByZXNvbHZlVmFyaWFudDogKCkgPT4gdGhpcy5yZW5kZXJWYXJpYW50KG9wdGlvblZhbHVlSWRzLCBjaGFuZ2VkSW5wdXQsIHNpZ25hbCksXG4gICAgICB9KTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgaWYgKGVycm9yLm5hbWUgIT09ICdBYm9ydEVycm9yJykgY29uc29sZS5lcnJvcignW3Byb2R1Y3QtcGFnZV0gYWdnaW9ybmFtZW50byB2YXJpYW50ZSBub24gcml1c2NpdG8nLCBlcnJvcik7XG4gICAgfSBmaW5hbGx5IHtcbiAgICAgIGlmICghc2lnbmFsLmFib3J0ZWQpIHRoaXMucmVtb3ZlQXR0cmlidXRlKCdhcmlhLWJ1c3knKTtcbiAgICB9XG4gIH1cblxuICAvKiogZGF0YS1zZWN0aW9uLXVybDogYW50ZXByaW1hIHJhcGlkYSBhcGVydGEgZGEgdW5hIGNvbGxlemlvbmUuIEkgY29tYmluZWQgbGlzdGluZ3MgY29uZnJvbnRhbm8gZGF0YS1wcm9kdWN0LXVybC4gKi9cbiAgZ2V0IHNlY3Rpb25VcmwoKSB7XG4gICAgcmV0dXJuIHRoaXMuZGF0YXNldC5zZWN0aW9uVXJsID8/IHRoaXMuZGF0YXNldC5wcm9kdWN0VXJsO1xuICB9XG5cbiAgLyoqIFNlY3Rpb24gUmVuZGVyaW5nIEFQSTogc29zdGl0dWlzY2UgbGUgcGFydGkgYWdnaW9ybmF0ZSBlIHJlc3RpdHVpc2NlIGxhIHZhcmlhbnRlIChmb3JtYXRvIHN0YW5kYXJkIGV2ZW50KS4gKi9cbiAgYXN5bmMgcmVuZGVyVmFyaWFudChvcHRpb25WYWx1ZUlkcywgY2hhbmdlZElucHV0LCBzaWduYWwpIHtcbiAgICB0aGlzLmxpbWl0UmVxdWVzdD8uYWJvcnQoKTsgLy8gZGVzY3JpdmVyZWJiZSBsYSB2YXJpYW50ZSBwcmVjZWRlbnRlXG4gICAgY29uc3Qgc2VsbGluZ1BsYW4gPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ2lucHV0W25hbWU9XCJzZWxsaW5nX3BsYW5cIl06Y2hlY2tlZCcpPy52YWx1ZSA/PyAnJztcbiAgICBjb25zdCBzZWxlY3Rpb24gPSBvcHRpb25WYWx1ZUlkcy5sZW5ndGggPyBgb3B0aW9uX3ZhbHVlcz0ke29wdGlvblZhbHVlSWRzLmpvaW4oJywnKX1gIDogYHZhcmlhbnQ9JHt0aGlzLmRhdGFzZXQudmFyaWFudElkfWA7XG4gICAgY29uc3QgcGxhblBhcmFtID0gc2VsbGluZ1BsYW4gPyBgJnNlbGxpbmdfcGxhbj0ke3NlbGxpbmdQbGFufWAgOiAnJztcbiAgICBjb25zdCB1cmwgPSBgJHt0aGlzLnNlY3Rpb25Vcmx9PyR7c2VsZWN0aW9ufSR7cGxhblBhcmFtfSZzZWN0aW9uX2lkPSR7dGhpcy5kYXRhc2V0LnNlY3Rpb25JZH1gO1xuICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2godXJsLCB7IHNpZ25hbCB9KTtcbiAgICBpZiAoIXJlc3BvbnNlLm9rKSB0aHJvdyBuZXcgRXJyb3IoYEhUVFAgJHtyZXNwb25zZS5zdGF0dXN9YCk7XG4gICAgY29uc3QgaHRtbCA9IG5ldyBET01QYXJzZXIoKS5wYXJzZUZyb21TdHJpbmcoYXdhaXQgcmVzcG9uc2UudGV4dCgpLCAndGV4dC9odG1sJyk7XG4gICAgY29uc3QgbmV4dCA9IGh0bWwucXVlcnlTZWxlY3RvcigncHJvZHVjdC1wYWdlJyk7XG4gICAgaWYgKCFuZXh0KSByZXR1cm4gbnVsbDtcblxuICAgIC8vIExlIHBhcnRpIHNvc3RpdHVpdGUgcGVyZGVyZWJiZXJvIHF1YW50byBzY3JpdHRvIGRhbCBjbGllbnRlXG4gICAgY29uc3Qga2VwdCA9IEFycmF5LmZyb20odGhpcy5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1wcmVzZXJ2ZS1maWVsZF0nKSkubWFwKChmaWVsZCkgPT4gW1xuICAgICAgZmllbGQuaWQsXG4gICAgICBmaWVsZC50eXBlID09PSAnY2hlY2tib3gnID8gZmllbGQuY2hlY2tlZCA6IGZpZWxkLnZhbHVlLFxuICAgIF0pO1xuXG4gICAgdGhpcy5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1wcm9kdWN0LXBhcnRdJykuZm9yRWFjaCgocGFydCkgPT4ge1xuICAgICAgY29uc3QgcmVwbGFjZW1lbnQgPSBuZXh0LnF1ZXJ5U2VsZWN0b3IoYFtkYXRhLXByb2R1Y3QtcGFydD1cIiR7cGFydC5kYXRhc2V0LnByb2R1Y3RQYXJ0fVwiXWApO1xuICAgICAgaWYgKCFyZXBsYWNlbWVudCkgcmV0dXJuO1xuICAgICAgLy8gR2FsbGVyaWEgc29sbyBzZSBjYW1iaWEgbCdpbW1hZ2luZSBkZWxsYSB2YXJpYW50ZSAoZXZpdGEgZmxhc2gpXG4gICAgICBpZiAocGFydC5kYXRhc2V0LnByb2R1Y3RQYXJ0ID09PSAnbWVkaWEnICYmIHBhcnQuZGF0YXNldC5mZWF0dXJlZE1lZGlhSWQgPT09IHJlcGxhY2VtZW50LmRhdGFzZXQuZmVhdHVyZWRNZWRpYUlkKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHBhcnQucmVwbGFjZVdpdGgocmVwbGFjZW1lbnQpO1xuICAgIH0pO1xuXG4gICAga2VwdC5mb3JFYWNoKChbaWQsIHZhbHVlXSkgPT4gdGhpcy5yZXN0b3JlRmllbGQoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpLCB2YWx1ZSkpO1xuICAgIHRoaXMuc3luY1JlY2lwaWVudCgpO1xuICAgIHRoaXMuc3luY1F1YW50aXR5KCk7XG4gICAgdGhpcy5vYnNlcnZlQnV5QmFyKCk7XG5cbiAgICAvLyBJbCByYWRpbyDDqCBzdGF0byBzb3N0aXR1aXRvOiBpbCBmb2N1cyB0b3JuYSBzdWwgbnVvdm9cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChjaGFuZ2VkSW5wdXQuaWQpPy5mb2N1cygpO1xuICAgIHRoaXMuYW5ub3VuY2VWYXJpYW50KCk7XG5cbiAgICBjb25zdCB2YXJpYW50SWQgPSBuZXh0LmRhdGFzZXQudmFyaWFudElkO1xuICAgIHRoaXMuZGF0YXNldC52YXJpYW50SWQgPSB2YXJpYW50SWQ7XG4gICAgaWYgKHZhcmlhbnRJZCAmJiB0aGlzLmRhdGFzZXQudXBkYXRlVXJsICE9PSAnZmFsc2UnKSB7XG4gICAgICBjb25zdCBwYWdlVXJsID0gbmV3IFVSTCh3aW5kb3cubG9jYXRpb24uaHJlZik7XG4gICAgICBwYWdlVXJsLnNlYXJjaFBhcmFtcy5zZXQoJ3ZhcmlhbnQnLCB2YXJpYW50SWQpO1xuICAgICAgaWYgKHNlbGxpbmdQbGFuKSBwYWdlVXJsLnNlYXJjaFBhcmFtcy5zZXQoJ3NlbGxpbmdfcGxhbicsIHNlbGxpbmdQbGFuKTtcbiAgICAgIGVsc2UgcGFnZVVybC5zZWFyY2hQYXJhbXMuZGVsZXRlKCdzZWxsaW5nX3BsYW4nKTtcbiAgICAgIHdpbmRvdy5oaXN0b3J5LnJlcGxhY2VTdGF0ZSh7fSwgJycsIHBhZ2VVcmwpO1xuICAgIH1cblxuICAgIGNvbnN0IGV2ZW50RGF0YSA9IG5leHQucXVlcnlTZWxlY3RvcignW2RhdGEtcHJvZHVjdC1ldmVudC1kYXRhXScpPy50ZXh0Q29udGVudDtcbiAgICByZXR1cm4gZXZlbnREYXRhID8gSlNPTi5wYXJzZShldmVudERhdGEpLnByb2R1Y3Q/LnNlbGVjdGVkVmFyaWFudCA/PyBudWxsIDogbnVsbDtcbiAgfVxuXG4gIC8qKlxuICAgKiBDb21iaW5lZCBsaXN0aW5nczogc2kgc29zdGl0dWlzY2UgdHV0dG8gaWwgcHJvZG90dG8sIDxzLXZpZXctZXZlbnQ+IGNvbXByZXNvIChlbWV0dGUgc2hvcGlmeTpwcm9kdWN0OnZpZXcgZGVsXG4gICAqIG51b3ZvIHByb2RvdHRvKSwgcXVpbmRpIG5pZW50ZSBzaG9waWZ5OnByb2R1Y3Q6c2VsZWN0LCBjaGUgZGVzY3JpdmVyZWJiZSBpbCBwcm9kb3R0byBwcmVjZWRlbnRlLlxuICAgKi9cbiAgYXN5bmMgc3dhcFByb2R1Y3QocHJvZHVjdFVybCwgb3B0aW9uVmFsdWVJZHMsIGNoYW5nZWRJbnB1dCwgc2lnbmFsKSB7XG4gICAgY29uc3QgdXJsID0gbmV3IFVSTChwcm9kdWN0VXJsLCB3aW5kb3cubG9jYXRpb24ub3JpZ2luKTtcbiAgICB1cmwuc2VhcmNoID0gJyc7XG4gICAgdXJsLnNlYXJjaFBhcmFtcy5zZXQoJ29wdGlvbl92YWx1ZXMnLCBvcHRpb25WYWx1ZUlkcy5qb2luKCcsJykpO1xuICAgIHVybC5zZWFyY2hQYXJhbXMuc2V0KCdzZWN0aW9uX2lkJywgdGhpcy5kYXRhc2V0LnNlY3Rpb25JZCk7XG4gICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCBmZXRjaCh1cmwsIHsgc2lnbmFsIH0pO1xuICAgIGlmICghcmVzcG9uc2Uub2spIHRocm93IG5ldyBFcnJvcihgSFRUUCAke3Jlc3BvbnNlLnN0YXR1c31gKTtcbiAgICBjb25zdCBodG1sID0gbmV3IERPTVBhcnNlcigpLnBhcnNlRnJvbVN0cmluZyhhd2FpdCByZXNwb25zZS50ZXh0KCksICd0ZXh0L2h0bWwnKTtcbiAgICBjb25zdCBuZXh0UGFnZSA9IGh0bWwucXVlcnlTZWxlY3RvcigncHJvZHVjdC1wYWdlJyk7XG4gICAgaWYgKCFuZXh0UGFnZSB8fCBzaWduYWwuYWJvcnRlZCkgdGhyb3cgbmV3IEVycm9yKCdbcHJvZHVjdC1wYWdlXSBwcm9kb3R0byBjb2xsZWdhdG8gbm9uIHRyb3ZhdG8nKTtcblxuICAgIGNvbnN0IGN1cnJlbnRSb290ID0gdGhpcy5jbG9zZXN0KCdzLXZpZXctZXZlbnQnKSA/PyB0aGlzO1xuICAgIGNvbnN0IG5leHRSb290ID0gbmV4dFBhZ2UuY2xvc2VzdCgncy12aWV3LWV2ZW50JykgPz8gbmV4dFBhZ2U7XG4gICAgLy8gQW50ZXByaW1hIHJhcGlkYTogaWwgdGl0b2xvIMOoIGwnYXJpYS1sYWJlbGxlZGJ5IGRlbCBkaWFsb2csIGwnaWQgZGV2ZSByZXN0YXJlIGxvIHN0ZXNzb1xuICAgIGNvbnN0IHRpdGxlSWQgPSBjdXJyZW50Um9vdC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1xdWljay12aWV3LXRpdGxlXScpPy5pZDtcbiAgICBpZiAodGl0bGVJZCkgbmV4dFJvb3QucXVlcnlTZWxlY3RvcignW2RhdGEtcXVpY2stdmlldy10aXRsZV0nKT8uc2V0QXR0cmlidXRlKCdpZCcsIHRpdGxlSWQpO1xuXG4gICAgY29uc3Qgb2xkVGl0bGUgPSB0aGlzLmRhdGFzZXQucHJvZHVjdFRpdGxlO1xuICAgIGNvbnN0IHVwZGF0ZVVybCA9IHRoaXMuZGF0YXNldC51cGRhdGVVcmwgIT09ICdmYWxzZSc7XG4gICAgY29uc3QgcmVwbGFjZW1lbnQgPSBkb2N1bWVudC5pbXBvcnROb2RlKG5leHRSb290LCB0cnVlKTtcbiAgICBjdXJyZW50Um9vdC5yZXBsYWNlV2l0aChyZXBsYWNlbWVudCk7XG5cbiAgICBjb25zdCBwYWdlID0gcmVwbGFjZW1lbnQubWF0Y2hlcygncHJvZHVjdC1wYWdlJykgPyByZXBsYWNlbWVudCA6IHJlcGxhY2VtZW50LnF1ZXJ5U2VsZWN0b3IoJ3Byb2R1Y3QtcGFnZScpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGNoYW5nZWRJbnB1dC5pZCk/LmZvY3VzKCk7XG4gICAgcGFnZT8uYW5ub3VuY2VWYXJpYW50Py4oKTtcblxuICAgIGlmICh1cGRhdGVVcmwgJiYgcGFnZSkge1xuICAgICAgY29uc3QgcGFnZVVybCA9IG5ldyBVUkwocHJvZHVjdFVybCwgd2luZG93LmxvY2F0aW9uLm9yaWdpbik7XG4gICAgICBwYWdlVXJsLnNlYXJjaCA9ICcnO1xuICAgICAgaWYgKHBhZ2UuZGF0YXNldC52YXJpYW50SWQpIHBhZ2VVcmwuc2VhcmNoUGFyYW1zLnNldCgndmFyaWFudCcsIHBhZ2UuZGF0YXNldC52YXJpYW50SWQpO1xuICAgICAgd2luZG93Lmhpc3RvcnkucmVwbGFjZVN0YXRlKHt9LCAnJywgcGFnZVVybCk7XG4gICAgICBpZiAob2xkVGl0bGUgJiYgcGFnZS5kYXRhc2V0LnByb2R1Y3RUaXRsZSkgZG9jdW1lbnQudGl0bGUgPSBkb2N1bWVudC50aXRsZS5yZXBsYWNlKG9sZFRpdGxlLCBwYWdlLmRhdGFzZXQucHJvZHVjdFRpdGxlKTtcbiAgICAgIC8vIEJyZWFkY3J1bWIgZnVvcmkgZGFsbGEgcGFydGUgc29zdGl0dWl0YSAodGllbmUgbGEgY29sbGV6aW9uZSBkaSBwcm92ZW5pZW56YSk6IHNvbG8gaWwgbm9tZVxuICAgICAgY29uc3QgY3J1bWIgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1icmVhZGNydW1iLWN1cnJlbnRdJyk7XG4gICAgICBpZiAoY3J1bWIgJiYgcGFnZS5kYXRhc2V0LnByb2R1Y3RUaXRsZSkgY3J1bWIudGV4dENvbnRlbnQgPSBwYWdlLmRhdGFzZXQucHJvZHVjdFRpdGxlO1xuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiBBbm51bmNpYSBwcmV6em8gZSBzdGF0byBkZWwgcHVsc2FudGUuIExlIHJlZ2lvbmkgbGl2ZSBkZWxsZSBwYXJ0aSBzb3N0aXR1aXRlIG5vbiBhbm51bmNlcmViYmVybyBudWxsYTogc2kgdXNhXG4gICAqIFtkYXRhLXByb2R1Y3Qtc3RhdHVzXSwgY2hlIHJlc3RhIGluIHBhZ2luYS5cbiAgICovXG4gIGFubm91bmNlVmFyaWFudCgpIHtcbiAgICBjb25zdCBzdGF0dXMgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXByb2R1Y3Qtc3RhdHVzXScpO1xuICAgIGlmICghc3RhdHVzKSByZXR1cm47XG4gICAgY29uc3QgdGV4dCA9IChzZWxlY3RvcikgPT4gdGhpcy5xdWVyeVNlbGVjdG9yKHNlbGVjdG9yKT8udGV4dENvbnRlbnQucmVwbGFjZSgvXFxzKy9nLCAnICcpLnRyaW0oKSA/PyAnJztcbiAgICBzdGF0dXMudGV4dENvbnRlbnQgPSBbdGV4dCgnW2RhdGEtcHJvZHVjdC1wYXJ0PVwicHJpY2VcIl0nKSwgdGV4dCgnW2RhdGEtYWRkLWxhYmVsXScpXS5maWx0ZXIoQm9vbGVhbikuam9pbignLiAnKTtcbiAgfVxuXG4gIC8qKiBMYSBxdWFudGl0w6Agc2kgYWRhdHRhIGFsbGEgcmVnb2xhIGRlbGxhIG51b3ZhIHZhcmlhbnRlLiAqL1xuICByZXN0b3JlRmllbGQoZmllbGQsIHZhbHVlKSB7XG4gICAgaWYgKCFmaWVsZCkgcmV0dXJuO1xuICAgIGlmIChmaWVsZC50eXBlID09PSAnY2hlY2tib3gnKSB7XG4gICAgICBmaWVsZC5jaGVja2VkID0gdmFsdWU7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChmaWVsZC50eXBlICE9PSAnbnVtYmVyJykge1xuICAgICAgZmllbGQudmFsdWUgPSB2YWx1ZTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgeyBtaW4sIHN0ZXAsIHRvcCB9ID0gcXVhbnRpdHlCb3VuZHMoZmllbGQpO1xuICAgIGNvbnN0IHNuYXBwZWQgPSBtaW4gKyBNYXRoLnJvdW5kKChNYXRoLm1heChOdW1iZXIodmFsdWUpIHx8IG1pbiwgbWluKSAtIG1pbikgLyBzdGVwKSAqIHN0ZXA7XG4gICAgLy8gTWF4IHNvdHRvIGlsIG1pbmltbzogaWwgY2FtcG8gw6ggZGlzYWJpbGl0YXRvIGUgbW9zdHJhIGlsIG1pbmltb1xuICAgIGZpZWxkLnZhbHVlID0gTWF0aC5tYXgobWluLCBNYXRoLm1pbihzbmFwcGVkLCB0b3ApKTtcbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0gRGVzdGluYXRhcmlvIGRlbCBidW9ubyByZWdhbG8gLS0tLS0tLS0tLSAqL1xuXG4gIC8qKiBJbCBjYW1wbyBcImlmX3ByZXNlbnRcIiBzZXJ2ZSBzb2xvIHNlbnphIEpTLiBDYW1waSBhdHRpdmkgc29sbyBhIGNhc2VsbGEgYWNjZXNhOiBzcGVudGEsIGlsIGJ1b25vIG5vbiBwYXJ0ZS4gKi9cbiAgc3luY1JlY2lwaWVudCgpIHtcbiAgICB0aGlzLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWdpZnQtcmVjaXBpZW50XScpLmZvckVhY2goKHJlY2lwaWVudCkgPT4ge1xuICAgICAgY29uc3QgdG9nZ2xlID0gcmVjaXBpZW50LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXJlY2lwaWVudC10b2dnbGVdJyk7XG4gICAgICBjb25zdCBvZmZzZXQgPSByZWNpcGllbnQucXVlcnlTZWxlY3RvcignW2RhdGEtcmVjaXBpZW50LW9mZnNldF0nKTtcbiAgICAgIHRvZ2dsZS5kaXNhYmxlZCA9IGZhbHNlO1xuICAgICAgcmVjaXBpZW50LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXJlY2lwaWVudC1jb250cm9sXScpLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgIHJlY2lwaWVudC50b2dnbGVBdHRyaWJ1dGUoJ2RhdGEtb3BlbicsIHRvZ2dsZS5jaGVja2VkKTtcbiAgICAgIHJlY2lwaWVudC5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1yZWNpcGllbnQtZmllbGRzXSA6aXMoaW5wdXQsIHRleHRhcmVhKScpLmZvckVhY2goKGZpZWxkKSA9PiB7XG4gICAgICAgIGZpZWxkLmRpc2FibGVkID0gIXRvZ2dsZS5jaGVja2VkO1xuICAgICAgfSk7XG4gICAgICBvZmZzZXQuZGlzYWJsZWQgPSAhdG9nZ2xlLmNoZWNrZWQ7XG4gICAgICBvZmZzZXQudmFsdWUgPSBTdHJpbmcobmV3IERhdGUoKS5nZXRUaW1lem9uZU9mZnNldCgpKTtcbiAgICB9KTtcbiAgfVxuXG4gIG1hcmtSZWNpcGllbnRFcnJvcnMoZm9ybSwgZXJyb3JzKSB7XG4gICAgZm9ybS5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1yZWNpcGllbnQtZmllbGRzXSBbYXJpYS1pbnZhbGlkXScpLmZvckVhY2goKGZpZWxkKSA9PiBmaWVsZC5yZW1vdmVBdHRyaWJ1dGUoJ2FyaWEtaW52YWxpZCcpKTtcbiAgICBpZiAoIWVycm9ycyB8fCB0eXBlb2YgZXJyb3JzICE9PSAnb2JqZWN0JykgcmV0dXJuO1xuICAgIGNvbnN0IGZpZWxkcyA9IE9iamVjdC5rZXlzKGVycm9ycylcbiAgICAgIC5tYXAoKGtleSkgPT4gZm9ybS5xdWVyeVNlbGVjdG9yKGBbaWRePVwiUmVjaXBpZW50LSR7a2V5fS1cIl1gKSlcbiAgICAgIC5maWx0ZXIoQm9vbGVhbik7XG4gICAgZmllbGRzLmZvckVhY2goKGZpZWxkKSA9PiBmaWVsZC5zZXRBdHRyaWJ1dGUoJ2FyaWEtaW52YWxpZCcsICd0cnVlJykpO1xuICAgIGZpZWxkc1swXT8uZm9jdXMoKTtcbiAgfVxuXG4gIHJlc2V0UmVjaXBpZW50KGZvcm0pIHtcbiAgICBjb25zdCB0b2dnbGUgPSBmb3JtLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXJlY2lwaWVudC10b2dnbGVdJyk7XG4gICAgaWYgKCF0b2dnbGUpIHJldHVybjtcbiAgICBmb3JtLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLXJlY2lwaWVudC1maWVsZHNdIDppcyhpbnB1dCwgdGV4dGFyZWEpJykuZm9yRWFjaCgoZmllbGQpID0+IHtcbiAgICAgIGZpZWxkLnZhbHVlID0gJyc7XG4gICAgfSk7XG4gICAgdG9nZ2xlLmNoZWNrZWQgPSBmYWxzZTtcbiAgICB0aGlzLnN5bmNSZWNpcGllbnQoKTtcbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0gUXVhbnRpdMOgIC0tLS0tLS0tLS0gKi9cblxuICBvbkNsaWNrKGV2ZW50KSB7XG4gICAgY29uc3Qgc3RlcEJ1dHRvbiA9IGV2ZW50LnRhcmdldC5jbG9zZXN0KCdidXR0b25bZGF0YS1xdWFudGl0eS1zdGVwXScpO1xuICAgIC8vIGFyaWEtZGlzYWJsZWQgbm9uIGJsb2NjYSBJbnZpbyBlIFNwYXppbzogaWwgbGltaXRlIHNpIGNvbnRyb2xsYSBhbmNoZSBxdWlcbiAgICBpZiAoIXN0ZXBCdXR0b24gfHwgc3RlcEJ1dHRvbi5nZXRBdHRyaWJ1dGUoJ2FyaWEtZGlzYWJsZWQnKSA9PT0gJ3RydWUnKSByZXR1cm47XG4gICAgY29uc3QgaW5wdXQgPSBzdGVwQnV0dG9uLmNsb3Nlc3QoJ1tkYXRhLXF1YW50aXR5XScpPy5xdWVyeVNlbGVjdG9yKCdpbnB1dFtuYW1lPVwicXVhbnRpdHlcIl0nKTtcbiAgICBpZiAoIWlucHV0KSByZXR1cm47XG4gICAgaWYgKHN0ZXBCdXR0b24uZGF0YXNldC5xdWFudGl0eVN0ZXAgPT09ICd1cCcpIGlucHV0LnN0ZXBVcCgpO1xuICAgIGVsc2UgaW5wdXQuc3RlcERvd24oKTtcbiAgICBpbnB1dC5kaXNwYXRjaEV2ZW50KG5ldyBFdmVudCgnY2hhbmdlJywgeyBidWJibGVzOiB0cnVlIH0pKTtcbiAgICB0aGlzLnN5bmNRdWFudGl0eSgpO1xuICB9XG5cbiAgb25JbnB1dChldmVudCkge1xuICAgIGlmIChldmVudC50YXJnZXQubWF0Y2hlcygnaW5wdXRbbmFtZT1cInF1YW50aXR5XCJdJykpIHRoaXMuc3luY1F1YW50aXR5KCk7XG4gIH1cblxuICBzeW5jUXVhbnRpdHkoKSB7XG4gICAgc3luY1F1YW50aXR5U3RlcHModGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1xdWFudGl0eV0nKSk7XG4gIH1cblxuICAvKipcbiAgICogSWwgbGltaXRlIGFnZ2l1bmdpYmlsZSBkaXBlbmRlIGRhbCBjYXJyZWxsbzogc2kgcmlsZWdnZSBsYSBzZWN0aW9uLiBJbCBwdWxzYW50ZSBub24gc2kgc29zdGl0dWlzY2UgZSBzaSBzcGVnbmUgY29uXG4gICAqIGFyaWEtZGlzYWJsZWQ6IHB1w7IgYXZlcmUgaWwgZm9jdXMsIGNoZSBpbCBjYXNzZXR0byBhbGxhIGNoaXVzdXJhIGdsaSByZXN0aXR1aXNjZS5cbiAgICovXG4gIGFzeW5jIHJlZnJlc2hDYXJ0TGltaXQoKSB7XG4gICAgY29uc3QgYWRkQnV0dG9uID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdidXR0b25bbmFtZT1cImFkZFwiXScpO1xuICAgIGlmICghYWRkQnV0dG9uPy5oYXNBdHRyaWJ1dGUoJ2RhdGEtbGltaXRlZCcpIHx8ICF0aGlzLmRhdGFzZXQudmFyaWFudElkKSByZXR1cm47XG5cbiAgICB0aGlzLmxpbWl0UmVxdWVzdD8uYWJvcnQoKTtcbiAgICB0aGlzLmxpbWl0UmVxdWVzdCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgICBjb25zdCB7IHNpZ25hbCB9ID0gdGhpcy5saW1pdFJlcXVlc3Q7XG4gICAgY29uc3Qgc2VsbGluZ1BsYW4gPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ2lucHV0W25hbWU9XCJzZWxsaW5nX3BsYW5cIl06Y2hlY2tlZCcpPy52YWx1ZTtcbiAgICBjb25zdCBwbGFuUGFyYW0gPSBzZWxsaW5nUGxhbiA/IGAmc2VsbGluZ19wbGFuPSR7c2VsbGluZ1BsYW59YCA6ICcnO1xuICAgIGNvbnN0IHVybCA9IGAke3RoaXMuc2VjdGlvblVybH0/dmFyaWFudD0ke3RoaXMuZGF0YXNldC52YXJpYW50SWR9JHtwbGFuUGFyYW19JnNlY3Rpb25faWQ9JHt0aGlzLmRhdGFzZXQuc2VjdGlvbklkfWA7XG5cbiAgICB0cnkge1xuICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCBmZXRjaCh1cmwsIHsgc2lnbmFsIH0pO1xuICAgICAgaWYgKCFyZXNwb25zZS5vaykgdGhyb3cgbmV3IEVycm9yKGBIVFRQICR7cmVzcG9uc2Uuc3RhdHVzfWApO1xuICAgICAgY29uc3QgbmV4dCA9IG5ldyBET01QYXJzZXIoKS5wYXJzZUZyb21TdHJpbmcoYXdhaXQgcmVzcG9uc2UudGV4dCgpLCAndGV4dC9odG1sJykucXVlcnlTZWxlY3RvcigncHJvZHVjdC1wYWdlJyk7XG4gICAgICBpZiAoIW5leHQpIHJldHVybjtcblxuICAgICAgY29uc3QgcGFydCA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtcHJvZHVjdC1wYXJ0PVwicXVhbnRpdHlcIl0nKTtcbiAgICAgIGNvbnN0IHJlcGxhY2VtZW50ID0gbmV4dC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1wcm9kdWN0LXBhcnQ9XCJxdWFudGl0eVwiXScpO1xuICAgICAgaWYgKHBhcnQgJiYgcmVwbGFjZW1lbnQpIHtcbiAgICAgICAgY29uc3QgaW5wdXQgPSBwYXJ0LnF1ZXJ5U2VsZWN0b3IoJ2lucHV0W25hbWU9XCJxdWFudGl0eVwiXScpO1xuICAgICAgICBjb25zdCBoYWRGb2N1cyA9IHBhcnQuY29udGFpbnMoZG9jdW1lbnQuYWN0aXZlRWxlbWVudCk7XG4gICAgICAgIGNvbnN0IHZhbHVlID0gaW5wdXQ/LnZhbHVlO1xuICAgICAgICBwYXJ0LnJlcGxhY2VXaXRoKHJlcGxhY2VtZW50KTtcbiAgICAgICAgY29uc3QgbmV3SW5wdXQgPSBpbnB1dCAmJiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpbnB1dC5pZCk7XG4gICAgICAgIHRoaXMucmVzdG9yZUZpZWxkKG5ld0lucHV0LCB2YWx1ZSk7XG4gICAgICAgIHRoaXMuc3luY1F1YW50aXR5KCk7XG4gICAgICAgIGlmIChoYWRGb2N1cykgKG5ld0lucHV0Py5kaXNhYmxlZCA/IGFkZEJ1dHRvbiA6IG5ld0lucHV0KT8uZm9jdXMoKTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgbmV4dEJ1dHRvbiA9IG5leHQucXVlcnlTZWxlY3RvcignYnV0dG9uW25hbWU9XCJhZGRcIl0nKTtcbiAgICAgIGlmICghbmV4dEJ1dHRvbikgcmV0dXJuO1xuICAgICAgYWRkQnV0dG9uLmRhdGFzZXQubGFiZWxJZGxlID0gbmV4dEJ1dHRvbi5kYXRhc2V0LmxhYmVsSWRsZTtcbiAgICAgIGFkZEJ1dHRvbi50b2dnbGVBdHRyaWJ1dGUoJ2RhdGEtbGltaXRlZCcsIG5leHRCdXR0b24uaGFzQXR0cmlidXRlKCdkYXRhLWxpbWl0ZWQnKSk7XG4gICAgICBhZGRCdXR0b24uZGlzYWJsZWQgPSBmYWxzZTtcbiAgICAgIGFkZEJ1dHRvbi5zZXRBdHRyaWJ1dGUoJ2FyaWEtZGlzYWJsZWQnLCBTdHJpbmcobmV4dEJ1dHRvbi5kaXNhYmxlZCkpO1xuICAgICAgLy8gRHVyYW50ZSBcIkFnZ2l1bnRvXCIgbCdldGljaGV0dGEgcmVzdGE6IGxhIG51b3ZhIGFycml2YSBhbGxvIHNjYWRlcmUgZGVsIG1lc3NhZ2dpb1xuICAgICAgaWYgKCFbJ2FkZGluZycsICdhZGRlZCddLmluY2x1ZGVzKGFkZEJ1dHRvbi5kYXRhc2V0LnN0YXRlKSkgdGhpcy5zZXRCdXR0b25TdGF0ZShhZGRCdXR0b24sICdpZGxlJyk7XG4gICAgICB0aGlzLnN5bmNCdXlCYXIoKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgaWYgKGVycm9yLm5hbWUgIT09ICdBYm9ydEVycm9yJykgY29uc29sZS5lcnJvcignW3Byb2R1Y3QtcGFnZV0gYWdnaW9ybmFtZW50byBkZWwgbGltaXRlIGRpIHF1YW50aXTDoCBub24gcml1c2NpdG8nLCBlcnJvcik7XG4gICAgfVxuICB9XG5cbiAgLyogLS0tLS0tLS0tLSBBZ2dpdW50YSBhbCBjYXJyZWxsbyAtLS0tLS0tLS0tICovXG5cbiAgZ2V0IGhlYWRlclNlY3Rpb24oKSB7XG4gICAgcmV0dXJuIGdldEhlYWRlclNlY3Rpb24oKTtcbiAgfVxuXG4gIGFzeW5jIG9uU3VibWl0KGV2ZW50KSB7XG4gICAgY29uc3QgZm9ybSA9IGV2ZW50LnRhcmdldDtcbiAgICBpZiAoIWZvcm0ubWF0Y2hlcygnZm9ybVthY3Rpb24qPVwiL2NhcnQvYWRkXCJdJykpIHJldHVybjtcbiAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuXG4gICAgY29uc3QgYnV0dG9uID0gZm9ybS5xdWVyeVNlbGVjdG9yKCdidXR0b25bbmFtZT1cImFkZFwiXScpO1xuICAgIGlmICghYnV0dG9uIHx8IGJ1dHRvbi5kaXNhYmxlZCB8fCBidXR0b24uZ2V0QXR0cmlidXRlKCdhcmlhLWJ1c3knKSA9PT0gJ3RydWUnKSByZXR1cm47XG4gICAgaWYgKGJ1dHRvbi5nZXRBdHRyaWJ1dGUoJ2FyaWEtZGlzYWJsZWQnKSA9PT0gJ3RydWUnKSByZXR1cm47XG5cbiAgICBjb25zdCBlcnJvckJveCA9IGZvcm0ucXVlcnlTZWxlY3RvcignW2RhdGEtcHJvZHVjdC1mb3JtLWVycm9yXScpO1xuICAgIGVycm9yQm94LmhpZGRlbiA9IHRydWU7XG4gICAgdGhpcy5tYXJrUmVjaXBpZW50RXJyb3JzKGZvcm0pO1xuICAgIHRoaXMuc2V0QnV0dG9uU3RhdGUoYnV0dG9uLCAnYWRkaW5nJyk7XG5cbiAgICB0cnkge1xuICAgICAgY29uc3QgZm9ybURhdGEgPSBuZXcgRm9ybURhdGEoZm9ybSk7XG4gICAgICAvLyBBY2Nlc3Nvcmkgc3B1bnRhdGkgKHNuaXBwZXRzL3Byb2R1Y3QtYWRkb24ubGlxdWlkKTogc3Rlc3NhIGNoaWFtYXRhIGUgc3Rlc3NvIGV2ZW50byBkZWwgcHJvZG90dG9cbiAgICAgIGNvbnN0IGFkZG9uc0Jsb2NrID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdwcm9kdWN0LWFkZG9ucycpO1xuICAgICAgY29uc3QgYWRkb25zID0gYWRkb25zQmxvY2s/LnNlbGVjdGVkSXRlbXM/LigpID8/IFtdO1xuICAgICAgY29uc3QgbGluZXMgPSBbeyBtZXJjaGFuZGlzZUlkOiBTdHJpbmcoZm9ybURhdGEuZ2V0KCdpZCcpKSwgcXVhbnRpdHk6IE51bWJlcihmb3JtRGF0YS5nZXQoJ3F1YW50aXR5JykgfHwgMSkgfV07XG4gICAgICBhZGRvbnMuZm9yRWFjaCgoaXRlbSkgPT4gbGluZXMucHVzaCh7IG1lcmNoYW5kaXNlSWQ6IFN0cmluZyhpdGVtLmlkKSwgcXVhbnRpdHk6IGl0ZW0ucXVhbnRpdHkgfSkpO1xuICAgICAgY29uc3QgYm9keSA9IGFkZG9ucy5sZW5ndGggPyB7IGl0ZW1zOiBbdGhpcy5pdGVtRnJvbUZvcm0oZm9ybURhdGEpLCAuLi5hZGRvbnNdIH0gOiBmb3JtRGF0YTtcblxuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IHdpdGhDYXJ0RXZlbnQoe1xuICAgICAgICB0YXJnZXQ6IHRoaXMsXG4gICAgICAgIGV2ZW50Q2xhc3M6ICdDYXJ0TGluZXNVcGRhdGVFdmVudCcsXG4gICAgICAgIHBheWxvYWQ6IHsgYWN0aW9uOiAnYWRkJywgY29udGV4dDogdGhpcy5kYXRhc2V0LmNhcnRDb250ZXh0IHx8ICdwcm9kdWN0JywgbGluZXMgfSxcbiAgICAgICAgcnVuOiAoKSA9PiBwb3N0Q2FydCgnYWRkJywgYm9keSksXG4gICAgICAgIGdldENhcnQ6IGZldGNoQWpheENhcnQsIC8vIGNhcnQvYWRkLmpzIHJlc3RpdHVpc2NlIGdsaSBhcnRpY29saSBhZ2dpdW50aSwgbm9uIGlsIGNhcnJlbGxvXG4gICAgICB9KTtcbiAgICAgIGFkZG9uc0Jsb2NrPy5yZXNldD8uKCk7XG5cbiAgICAgIC8vIE5lbGwnYW50ZXByaW1hIHJhcGlkYSAoPGRpYWxvZz4gbmVsIHRvcCBsYXllcikgbCdpbW1hZ2luZSBpbiB2b2xvIHJlc3RlcmViYmUgc290dG8gaWwgcGFubmVsbG9cbiAgICAgIGNvbnN0IHF1aWNrVmlldyA9IHRoaXMuY2xvc2VzdCgncXVpY2stdmlldycpO1xuICAgICAgaWYgKCFxdWlja1ZpZXcpIGF3YWl0IHRoaXMuZmx5VG9DYXJ0KCk7XG4gICAgICByZW5kZXJDYXJ0U2VjdGlvbnMoZGF0YS5zZWN0aW9ucyk7XG4gICAgICB0aGlzLnJlc2V0UmVjaXBpZW50KGZvcm0pO1xuICAgICAgdGhpcy5zZXRCdXR0b25TdGF0ZShidXR0b24sICdhZGRlZCcpO1xuICAgICAgc2V0VGltZW91dCgoKSA9PiB0aGlzLnNldEJ1dHRvblN0YXRlKGJ1dHRvbiwgJ2lkbGUnKSwgU1VDQ0VTU19MQUJFTF9NUyk7XG5cbiAgICAgIC8vIEwnYW50ZXByaW1hIHJhcGlkYSBzaSBjaGl1ZGUgcHJpbWEgY2hlIHNpIGFwcmEgaWwgY2Fzc2V0dG9cbiAgICAgIGF3YWl0IHF1aWNrVmlldz8uYWZ0ZXJBZGRUb0NhcnQ/LigpO1xuICAgICAgZG9jdW1lbnQuZGlzcGF0Y2hFdmVudChuZXcgQ3VzdG9tRXZlbnQoJ2NhcnQ6aXRlbS1hZGRlZCcsIHsgZGV0YWlsOiBkYXRhIH0pKTtcbiAgICAgIC8vIENhc3NldHRvIGFzc2VudGUgbyBub24gYW5jb3JhIGRlZmluaXRvIChjYXJ0LmpzIMOoIGRpZmZlcml0byk6IGlsIHRvYXN0IMOoIGwndW5pY28gcmlzY29udHJvXG4gICAgICBpZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgnY2FydC1kcmF3ZXInKSkgc2hvd0NhcnRBZGRlZFRvYXN0KCk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGVycm9yQm94LnRleHRDb250ZW50ID0gZXJyb3IuZGF0YSA/IGVycm9yLm1lc3NhZ2UgOiBlcnJvckJveC5kYXRhc2V0LmdlbmVyaWNFcnJvcjtcbiAgICAgIGVycm9yQm94LmhpZGRlbiA9IGZhbHNlO1xuICAgICAgLy8gRGFsbGEgYmFycmEgZmlzc2EgaWwgbWVzc2FnZ2lvIMOoIGZ1b3JpIGRhbGxvIHNjaGVybW9cbiAgICAgIGlmIChldmVudC5zdWJtaXR0ZXI/Lm1hdGNoZXMoJ1tkYXRhLWJ1eS1iYXItYnV0dG9uXScpKSB7XG4gICAgICAgIGVycm9yQm94LnNjcm9sbEludG9WaWV3KHsgYmxvY2s6ICdjZW50ZXInLCBiZWhhdmlvcjogcHJlZmVyc1JlZHVjZWRNb3Rpb24oKSA/ICdhdXRvJyA6ICdzbW9vdGgnIH0pO1xuICAgICAgfVxuICAgICAgdGhpcy5tYXJrUmVjaXBpZW50RXJyb3JzKGZvcm0sIGVycm9yLmRhdGE/LmVycm9ycyk7XG4gICAgICB0aGlzLnNldEJ1dHRvblN0YXRlKGJ1dHRvbiwgJ2lkbGUnKTtcbiAgICB9XG4gIH1cblxuICAvKiogSWwgcHJvZG90dG8gZGVsIGZvcm0gbmVsIGZvcm1hdG8gYGl0ZW1zYCBkaSBjYXJ0L2FkZC5qcyAoc2VydmUgcXVhbmRvIHNpIGFnZ2l1bmdvbm8gYW5jaGUgZ2xpIGFjY2Vzc29yaSkuICovXG4gIGl0ZW1Gcm9tRm9ybShmb3JtRGF0YSkge1xuICAgIGNvbnN0IGl0ZW0gPSB7IGlkOiBOdW1iZXIoZm9ybURhdGEuZ2V0KCdpZCcpKSwgcXVhbnRpdHk6IE51bWJlcihmb3JtRGF0YS5nZXQoJ3F1YW50aXR5JykgfHwgMSkgfTtcbiAgICBjb25zdCBwbGFuID0gZm9ybURhdGEuZ2V0KCdzZWxsaW5nX3BsYW4nKTtcbiAgICBpZiAocGxhbikgaXRlbS5zZWxsaW5nX3BsYW4gPSBOdW1iZXIocGxhbik7XG4gICAgY29uc3QgcHJvcGVydGllcyA9IHt9O1xuICAgIGZvciAoY29uc3QgW2tleSwgdmFsdWVdIG9mIGZvcm1EYXRhKSB7XG4gICAgICBjb25zdCBtYXRjaCA9IGtleS5tYXRjaCgvXnByb3BlcnRpZXNcXFsoLispXFxdJC8pO1xuICAgICAgaWYgKG1hdGNoICYmIHR5cGVvZiB2YWx1ZSA9PT0gJ3N0cmluZycpIHByb3BlcnRpZXNbbWF0Y2hbMV1dID0gdmFsdWU7XG4gICAgfVxuICAgIGlmIChPYmplY3Qua2V5cyhwcm9wZXJ0aWVzKS5sZW5ndGgpIGl0ZW0ucHJvcGVydGllcyA9IHByb3BlcnRpZXM7XG4gICAgcmV0dXJuIGl0ZW07XG4gIH1cblxuICBzZXRCdXR0b25TdGF0ZShidXR0b24sIHN0YXRlKSB7XG4gICAgY29uc3QgbGFiZWwgPSBidXR0b24ucXVlcnlTZWxlY3RvcignW2RhdGEtYWRkLWxhYmVsXScpO1xuICAgIGNvbnN0IGxhYmVscyA9IHsgaWRsZTogYnV0dG9uLmRhdGFzZXQubGFiZWxJZGxlLCBhZGRpbmc6IGJ1dHRvbi5kYXRhc2V0LmxhYmVsQWRkaW5nLCBhZGRlZDogYnV0dG9uLmRhdGFzZXQubGFiZWxBZGRlZCB9O1xuICAgIGxhYmVsLnRleHRDb250ZW50ID0gbGFiZWxzW3N0YXRlXTtcbiAgICBidXR0b24uZGF0YXNldC5zdGF0ZSA9IHN0YXRlO1xuICAgIGJ1dHRvbi5zZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScsIFN0cmluZyhzdGF0ZSA9PT0gJ2FkZGluZycpKTtcbiAgICB0aGlzLnN5bmNCdXlCYXIoKTtcbiAgfVxuXG4gIGFzeW5jIGZseVRvQ2FydCgpIHtcbiAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmhlYWRlclNlY3Rpb24/LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWhlYWRlci1jYXJ0XScpO1xuICAgIGNvbnN0IHNvdXJjZUltYWdlID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1wcm9kdWN0LXBhcnQ9XCJtZWRpYVwiXSBpbWcnKTtcbiAgICBpZiAoIXRhcmdldCB8fCAhc291cmNlSW1hZ2UgfHwgcHJlZmVyc1JlZHVjZWRNb3Rpb24oKSkgcmV0dXJuO1xuXG4gICAgdGhpcy5oZWFkZXJTZWN0aW9uLnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS1oZWFkZXItaGlkZGVuJyk7XG5cbiAgICBjb25zdCBmcm9tID0gc291cmNlSW1hZ2UuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgdG8gPSB0YXJnZXQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgaWYgKGZyb20ud2lkdGggPT09IDAgfHwgZnJvbS5ib3R0b20gPCAwIHx8IGZyb20udG9wID4gd2luZG93LmlubmVySGVpZ2h0KSByZXR1cm47IC8vIGltbWFnaW5lIGZ1b3JpIHNjaGVybW9cblxuICAgIGNvbnN0IHNpemUgPSBNYXRoLm1pbigxNDAsIGZyb20ud2lkdGgpO1xuICAgIGNvbnN0IHN0YXJ0WCA9IGZyb20ubGVmdCArIGZyb20ud2lkdGggLyAyIC0gc2l6ZSAvIDI7XG4gICAgY29uc3Qgc3RhcnRZID0gZnJvbS50b3AgKyBmcm9tLmhlaWdodCAvIDIgLSBzaXplIC8gMjtcbiAgICBjb25zdCBkeCA9IHRvLmxlZnQgKyB0by53aWR0aCAvIDIgLSAoc3RhcnRYICsgc2l6ZSAvIDIpO1xuICAgIGNvbnN0IGR5ID0gdG8udG9wICsgdG8uaGVpZ2h0IC8gMiAtIChzdGFydFkgKyBzaXplIC8gMik7XG5cbiAgICBjb25zdCBmbHllciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGZseWVyLnNldEF0dHJpYnV0ZSgnYXJpYS1oaWRkZW4nLCAndHJ1ZScpO1xuICAgIE9iamVjdC5hc3NpZ24oZmx5ZXIuc3R5bGUsIHtcbiAgICAgIHBvc2l0aW9uOiAnZml4ZWQnLFxuICAgICAgbGVmdDogYCR7c3RhcnRYfXB4YCxcbiAgICAgIHRvcDogYCR7c3RhcnRZfXB4YCxcbiAgICAgIHdpZHRoOiBgJHtzaXplfXB4YCxcbiAgICAgIGhlaWdodDogYCR7c2l6ZX1weGAsXG4gICAgICB6SW5kZXg6ICc2MCcsXG4gICAgICBwb2ludGVyRXZlbnRzOiAnbm9uZScsXG4gICAgICBib3JkZXJSYWRpdXM6ICd2YXIoLS1yYWRpdXMtbGcpJyxcbiAgICAgIG92ZXJmbG93OiAnaGlkZGVuJyxcbiAgICAgIGJveFNoYWRvdzogJ3ZhcigtLXNoYWRvdy00MDApJyxcbiAgICAgIGJhY2tncm91bmQ6IGBjZW50ZXIgLyBjb3ZlciBuby1yZXBlYXQgdXJsKFwiJHtzb3VyY2VJbWFnZS5jdXJyZW50U3JjIHx8IHNvdXJjZUltYWdlLnNyY31cIilgLFxuICAgIH0pO1xuICAgIGRvY3VtZW50LmJvZHkuYXBwZW5kKGZseWVyKTtcblxuICAgIGNvbnN0IGR1cmF0aW9uID0gMC42O1xuICAgIGF3YWl0IGFuaW1hdGUoXG4gICAgICBmbHllcixcbiAgICAgIHtcbiAgICAgICAgdHJhbnNsYXRlOiBhcmNLZXlmcmFtZXMoZHgsIGR5KSxcbiAgICAgICAgc2NhbGU6IFsxLCAwLjI1XSxcbiAgICAgICAgb3BhY2l0eTogWzEsIDEsIDEsIDBdLFxuICAgICAgfSxcbiAgICAgIHsgZHVyYXRpb24sIGVhc2U6IFswLjU1LCAwLCAwLjc1LCAwLjVdIH0sXG4gICAgKTtcbiAgICBmbHllci5yZW1vdmUoKTtcblxuICAgIGFuaW1hdGUodGFyZ2V0LCB7IHNjYWxlOiBbMSwgMS4xNSwgMC45NSwgMV0gfSwgeyBkdXJhdGlvbjogMC40LCBlYXNlOiAnZWFzZU91dCcgfSk7XG4gIH1cbn1cblxuaWYgKCFjdXN0b21FbGVtZW50cy5nZXQoJ3Byb2R1Y3QtcGFnZScpKSB7XG4gIGN1c3RvbUVsZW1lbnRzLmRlZmluZSgncHJvZHVjdC1wYWdlJywgUHJvZHVjdFBhZ2UpO1xufVxuIl0sImZpbGUiOiJwcm9kdWN0LXBhZ2UuQ2NwUkRNR2IuanMifQ==