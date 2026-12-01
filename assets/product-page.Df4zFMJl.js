import { t as animateMini } from "./animate-style.fRmUAMjm.js";
import { a as withProductSelectEvent, c as getHeaderSection, d as renderCartSections, l as postCart, r as withCartEvent, t as fetchAjaxCart } from "./standard-events.CtLYOKGp.js";
import { t as prefersReducedMotion } from "./reduced-motion.C2u-BlND.js";
import { n as syncQuantitySteps, t as quantityBounds } from "./quantity-steps.CtOdopJy.js";
import { t as showCartAddedToast } from "./toast.D_C2ZvsI.js";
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
		if (this.querySelector("[data-product-part=\"pickup\"]")) __vitePreload(() => import("./pickup-availability.B-9mvC4s.js"), [], import.meta.url);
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


//# sourceMappingURL=data:application/json;base64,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LElBQUksY0FBYyxHQUNwQyxlQUFlLE9BQU8sZ0JBQWdCLFdBQVciLCJuYW1lcyI6WyJhbmltYXRlIl0sImlnbm9yZUxpc3QiOltdLCJzb3VyY2VzIjpbIi4uL2Zyb250ZW5kL3NjcmlwdHMvcHJvZHVjdC1wYWdlLmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxuICogPHByb2R1Y3QtcGFnZT46IHBhZ2luYSBwcm9kb3R0bywgYW50ZXByaW1hIHJhcGlkYSBlIHByb2RvdHRvIGluIGV2aWRlbnphLiBTZW56YSBKUyBmdW56aW9uYW5vIDxzZWxlY3QgbmFtZT1cImlkXCI+XG4gKiBlIGlsIGZvcm0gdmVyc28gL2NhcnQvYWRkLiBWYXJpYW50aSB2aWEgU2VjdGlvbiBSZW5kZXJpbmcgY29uIGBvcHRpb25fdmFsdWVzYCAoc29zdGl0dWlzY2UgbGUgW2RhdGEtcHJvZHVjdC1wYXJ0XTpcbiAqIHByZXp6aSBzZW1wcmUgZGFsIExpcXVpZCksIGNvbWJpbmVkIGxpc3RpbmdzIChzd2FwUHJvZHVjdCksIGFnZ2l1bnRhIGNvbiBjYXJ0L2FkZC5qcywgdm9sbyBuZWwgY2FycmVsbG8gKGlkZWFcbiAqIGRhbGwnZXNlbXBpbyBNb3Rpb24gXCJBZGQgdG8gYmFza2V0XCIsIGh0dHBzOi8vbW90aW9uLmRldi9leGFtcGxlcy9qcy1hZGQtdG8tYmFza2V0LCBjb24gbW90aW9uL21pbmkpLlxuICogQXR0cmlidXRpOiBkYXRhLXVwZGF0ZS11cmw9XCJmYWxzZVwiICh2YXJpYW50ZSBub24gbmVsbCdVUkwpLCBkYXRhLXByb2R1Y3Qtc3dhcD1cImZhbHNlXCIgKHVuIGNvbWJpbmVkIGxpc3RpbmcgYXByZVxuICogbGEgc3VhIHBhZ2luYSksIGRhdGEtY2FydC1jb250ZXh0IChjb250ZXN0byBkaSBzaG9waWZ5OmNhcnQ6bGluZXMtdXBkYXRlLCBkZWZhdWx0ICdwcm9kdWN0JykuXG4gKi9cblxuaW1wb3J0IHsgYW5pbWF0ZSB9IGZyb20gJ21vdGlvbi9taW5pJztcbmltcG9ydCB7IGdldEhlYWRlclNlY3Rpb24sIHBvc3RDYXJ0LCByZW5kZXJDYXJ0U2VjdGlvbnMgfSBmcm9tICcuL2NhcnQtYXBpLmpzJztcbmltcG9ydCB7IHByZWZlcnNSZWR1Y2VkTW90aW9uIH0gZnJvbSAnLi9yZWR1Y2VkLW1vdGlvbi5qcyc7XG5pbXBvcnQgeyBxdWFudGl0eUJvdW5kcywgc3luY1F1YW50aXR5U3RlcHMgfSBmcm9tICcuL3F1YW50aXR5LXN0ZXBzLmpzJztcbmltcG9ydCB7IGZldGNoQWpheENhcnQsIHdpdGhDYXJ0RXZlbnQsIHdpdGhQcm9kdWN0U2VsZWN0RXZlbnQgfSBmcm9tICcuL3N0YW5kYXJkLWV2ZW50cy5qcyc7XG5pbXBvcnQgeyBzaG93Q2FydEFkZGVkVG9hc3QgfSBmcm9tICcuL3RvYXN0LmpzJztcblxuY29uc3QgU1VDQ0VTU19MQUJFTF9NUyA9IDIwMDA7XG5cbi8qKiBQdW50aSBkaSB1bmEgY3VydmEgZGkgQsOpemllciBxdWFkcmF0aWNhIGRhICgwLDApIGEgKGR4LGR5KSwgY29uIGlsIHZlcnRpY2Ugc29sbGV2YXRvIHZlcnNvIGwnYWx0by4gKi9cbmZ1bmN0aW9uIGFyY0tleWZyYW1lcyhkeCwgZHksIHN0ZXBzID0gMTYpIHtcbiAgY29uc3QgY3ggPSBkeCAqIDAuNTtcbiAgY29uc3QgY3kgPSBNYXRoLm1pbigwLCBkeSkgLSBNYXRoLm1heCg4MCwgTWF0aC5hYnMoZHgpICogMC4yNSk7IC8vIHB1bnRvIGRpIGNvbnRyb2xsbyBzb3ByYSBsYSB0cmFpZXR0b3JpYVxuICByZXR1cm4gQXJyYXkuZnJvbSh7IGxlbmd0aDogc3RlcHMgKyAxIH0sIChfLCBpKSA9PiB7XG4gICAgY29uc3QgdCA9IGkgLyBzdGVwcztcbiAgICBjb25zdCB4ID0gMiAqICgxIC0gdCkgKiB0ICogY3ggKyB0ICogdCAqIGR4O1xuICAgIGNvbnN0IHkgPSAyICogKDEgLSB0KSAqIHQgKiBjeSArIHQgKiB0ICogZHk7XG4gICAgcmV0dXJuIGAke3h9cHggJHt5fXB4YDtcbiAgfSk7XG59XG5cbmNsYXNzIFByb2R1Y3RQYWdlIGV4dGVuZHMgSFRNTEVsZW1lbnQge1xuICBjb25uZWN0ZWRDYWxsYmFjaygpIHtcbiAgICB0aGlzLm9uQ2hhbmdlID0gdGhpcy5vbkNoYW5nZS5iaW5kKHRoaXMpO1xuICAgIHRoaXMub25TdWJtaXQgPSB0aGlzLm9uU3VibWl0LmJpbmQodGhpcyk7XG4gICAgdGhpcy5vbkNsaWNrID0gdGhpcy5vbkNsaWNrLmJpbmQodGhpcyk7XG4gICAgdGhpcy5vbklucHV0ID0gdGhpcy5vbklucHV0LmJpbmQodGhpcyk7XG4gICAgdGhpcy5yZWZyZXNoQ2FydExpbWl0ID0gdGhpcy5yZWZyZXNoQ2FydExpbWl0LmJpbmQodGhpcyk7XG5cbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsIHRoaXMub25DaGFuZ2UpO1xuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignc3VibWl0JywgdGhpcy5vblN1Ym1pdCk7XG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHRoaXMub25DbGljayk7XG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsIHRoaXMub25JbnB1dCk7XG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignY2FydDpzZWN0aW9ucy1yZW5kZXJlZCcsIHRoaXMucmVmcmVzaENhcnRMaW1pdCk7XG5cbiAgICB0aGlzLnN5bmNSZWNpcGllbnQoKTtcbiAgICB0aGlzLnN5bmNRdWFudGl0eSgpO1xuICAgIC8vIExhIHBhcnRlLCBub24gaWwgY29tcG9uZW50ZTogY29uIGxhIHZhcmlhbnRlIGluaXppYWxlIGVzYXVyaXRhIGlsIGNvbXBvbmVudGUgYXJyaXZhIHNvbG8gYWwgY2FtYmlvIHZhcmlhbnRlXG4gICAgaWYgKHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtcHJvZHVjdC1wYXJ0PVwicGlja3VwXCJdJykpIGltcG9ydCgnLi9waWNrdXAtYXZhaWxhYmlsaXR5LmpzJyk7XG4gIH1cblxuICBkaXNjb25uZWN0ZWRDYWxsYmFjaygpIHtcbiAgICB0aGlzLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsIHRoaXMub25DaGFuZ2UpO1xuICAgIHRoaXMucmVtb3ZlRXZlbnRMaXN0ZW5lcignc3VibWl0JywgdGhpcy5vblN1Ym1pdCk7XG4gICAgdGhpcy5yZW1vdmVFdmVudExpc3RlbmVyKCdjbGljaycsIHRoaXMub25DbGljayk7XG4gICAgdGhpcy5yZW1vdmVFdmVudExpc3RlbmVyKCdpbnB1dCcsIHRoaXMub25JbnB1dCk7XG4gICAgZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcignY2FydDpzZWN0aW9ucy1yZW5kZXJlZCcsIHRoaXMucmVmcmVzaENhcnRMaW1pdCk7XG4gICAgdGhpcy52YXJpYW50UmVxdWVzdD8uYWJvcnQoKTtcbiAgICB0aGlzLmxpbWl0UmVxdWVzdD8uYWJvcnQoKTtcbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0gVmFyaWFudGkgLS0tLS0tLS0tLSAqL1xuXG4gIG9uQ2hhbmdlKGV2ZW50KSB7XG4gICAgaWYgKGV2ZW50LnRhcmdldC5tYXRjaGVzKCdpbnB1dFtkYXRhLW9wdGlvbi12YWx1ZS1pZF0nKSkgdGhpcy51cGRhdGVWYXJpYW50KGV2ZW50LnRhcmdldCk7XG4gICAgZWxzZSBpZiAoZXZlbnQudGFyZ2V0Lm1hdGNoZXMoJ2lucHV0W25hbWU9XCJzZWxsaW5nX3BsYW5cIl0nKSkgdGhpcy51cGRhdGVTZWxsaW5nUGxhbihldmVudC50YXJnZXQpO1xuICAgIGVsc2UgaWYgKGV2ZW50LnRhcmdldC5tYXRjaGVzKCdbZGF0YS1yZWNpcGllbnQtdG9nZ2xlXScpKSB0aGlzLnN5bmNSZWNpcGllbnQoKTtcbiAgfVxuXG4gIC8qKiBPcHppb25lIGRpIGFjcXVpc3RvOiBzaSBhZ2dpb3JuYSBzb2xvIGlsIHByZXp6bywgbGEgdmFyaWFudGUgbm9uIGNhbWJpYSAobmVzc3VuIHNob3BpZnk6cHJvZHVjdDpzZWxlY3QpLiAqL1xuICBhc3luYyB1cGRhdGVTZWxsaW5nUGxhbihjaGFuZ2VkSW5wdXQpIHtcbiAgICBjb25zdCBjaGVja2VkID0gQXJyYXkuZnJvbSh0aGlzLnF1ZXJ5U2VsZWN0b3JBbGwoJ2lucHV0W2RhdGEtb3B0aW9uLXZhbHVlLWlkXTpjaGVja2VkJykpO1xuICAgIHRoaXMudmFyaWFudFJlcXVlc3Q/LmFib3J0KCk7XG4gICAgdGhpcy52YXJpYW50UmVxdWVzdCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgICBjb25zdCB7IHNpZ25hbCB9ID0gdGhpcy52YXJpYW50UmVxdWVzdDtcbiAgICB0aGlzLnNldEF0dHJpYnV0ZSgnYXJpYS1idXN5JywgJ3RydWUnKTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5yZW5kZXJWYXJpYW50KGNoZWNrZWQubWFwKChpbnB1dCkgPT4gaW5wdXQuZGF0YXNldC5vcHRpb25WYWx1ZUlkKSwgY2hhbmdlZElucHV0LCBzaWduYWwpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBpZiAoZXJyb3IubmFtZSAhPT0gJ0Fib3J0RXJyb3InKSBjb25zb2xlLmVycm9yKCdbcHJvZHVjdC1wYWdlXSBhZ2dpb3JuYW1lbnRvIG9wemlvbmUgZGkgYWNxdWlzdG8gbm9uIHJpdXNjaXRvJywgZXJyb3IpO1xuICAgIH0gZmluYWxseSB7XG4gICAgICBpZiAoIXNpZ25hbC5hYm9ydGVkKSB0aGlzLnJlbW92ZUF0dHJpYnV0ZSgnYXJpYS1idXN5Jyk7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgdXBkYXRlVmFyaWFudChjaGFuZ2VkSW5wdXQpIHtcbiAgICBjb25zdCBjaGVja2VkID0gQXJyYXkuZnJvbSh0aGlzLnF1ZXJ5U2VsZWN0b3JBbGwoJ2lucHV0W2RhdGEtb3B0aW9uLXZhbHVlLWlkXTpjaGVja2VkJykpO1xuICAgIGNvbnN0IG9wdGlvblZhbHVlSWRzID0gY2hlY2tlZC5tYXAoKGlucHV0KSA9PiBpbnB1dC5kYXRhc2V0Lm9wdGlvblZhbHVlSWQpO1xuXG4gICAgdGhpcy52YXJpYW50UmVxdWVzdD8uYWJvcnQoKTtcbiAgICB0aGlzLnZhcmlhbnRSZXF1ZXN0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICAgIGNvbnN0IHsgc2lnbmFsIH0gPSB0aGlzLnZhcmlhbnRSZXF1ZXN0O1xuICAgIHRoaXMuc2V0QXR0cmlidXRlKCdhcmlhLWJ1c3knLCAndHJ1ZScpO1xuXG4gICAgY29uc3QgcHJvZHVjdFVybCA9IGNoYW5nZWRJbnB1dC5kYXRhc2V0LnByb2R1Y3RVcmw7XG4gICAgY29uc3QgcGF0aE9mID0gKHVybCkgPT4gbmV3IFVSTCh1cmwsIHdpbmRvdy5sb2NhdGlvbi5vcmlnaW4pLnBhdGhuYW1lO1xuICAgIGlmIChwcm9kdWN0VXJsICYmIHBhdGhPZihwcm9kdWN0VXJsKSAhPT0gcGF0aE9mKHRoaXMuZGF0YXNldC5wcm9kdWN0VXJsKSkge1xuICAgICAgLy8gUHJvZG90dG8gaW4gZXZpZGVuemE6IGxhIHNlY3Rpb24gcmVuZGVyZWJiZSBpbCBwcm9kb3R0byBkZWxsZSBzdWUgaW1wb3N0YXppb25pLCBub24gcXVlbGxvIHJpY2hpZXN0b1xuICAgICAgaWYgKHRoaXMuZGF0YXNldC5wcm9kdWN0U3dhcCA9PT0gJ2ZhbHNlJykge1xuICAgICAgICB3aW5kb3cubG9jYXRpb24uYXNzaWduKHByb2R1Y3RVcmwpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCB0aGlzLnN3YXBQcm9kdWN0KHByb2R1Y3RVcmwsIG9wdGlvblZhbHVlSWRzLCBjaGFuZ2VkSW5wdXQsIHNpZ25hbCk7XG4gICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAvLyBFcy4gaWwgcHJvZG90dG8gY29sbGVnYXRvIHVzYSB1biBhbHRybyB0ZW1wbGF0ZTogbmF2aWdhemlvbmUgbm9ybWFsZVxuICAgICAgICBpZiAoZXJyb3IubmFtZSAhPT0gJ0Fib3J0RXJyb3InKSB3aW5kb3cubG9jYXRpb24uYXNzaWduKHByb2R1Y3RVcmwpO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgaWYgKCFzaWduYWwuYWJvcnRlZCkgdGhpcy5yZW1vdmVBdHRyaWJ1dGUoJ2FyaWEtYnVzeScpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRyeSB7XG4gICAgICBhd2FpdCB3aXRoUHJvZHVjdFNlbGVjdEV2ZW50KHtcbiAgICAgICAgdGFyZ2V0OiB0aGlzLFxuICAgICAgICBwcm9kdWN0OiB7IGlkOiB0aGlzLmRhdGFzZXQucHJvZHVjdEdpZCwgdGl0bGU6IHRoaXMuZGF0YXNldC5wcm9kdWN0VGl0bGUsIGhhbmRsZTogdGhpcy5kYXRhc2V0LnByb2R1Y3RIYW5kbGUgfSxcbiAgICAgICAgc2VsZWN0ZWRPcHRpb25zOiBjaGVja2VkLm1hcCgoaW5wdXQpID0+ICh7IG5hbWU6IGlucHV0LmRhdGFzZXQub3B0aW9uTmFtZSwgdmFsdWU6IGlucHV0LnZhbHVlIH0pKSxcbiAgICAgICAgcmVzb2x2ZVZhcmlhbnQ6ICgpID0+IHRoaXMucmVuZGVyVmFyaWFudChvcHRpb25WYWx1ZUlkcywgY2hhbmdlZElucHV0LCBzaWduYWwpLFxuICAgICAgfSk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGlmIChlcnJvci5uYW1lICE9PSAnQWJvcnRFcnJvcicpIGNvbnNvbGUuZXJyb3IoJ1twcm9kdWN0LXBhZ2VdIGFnZ2lvcm5hbWVudG8gdmFyaWFudGUgbm9uIHJpdXNjaXRvJywgZXJyb3IpO1xuICAgIH0gZmluYWxseSB7XG4gICAgICBpZiAoIXNpZ25hbC5hYm9ydGVkKSB0aGlzLnJlbW92ZUF0dHJpYnV0ZSgnYXJpYS1idXN5Jyk7XG4gICAgfVxuICB9XG5cbiAgLyoqIGRhdGEtc2VjdGlvbi11cmw6IGFudGVwcmltYSByYXBpZGEgYXBlcnRhIGRhIHVuYSBjb2xsZXppb25lLiBJIGNvbWJpbmVkIGxpc3RpbmdzIGNvbmZyb250YW5vIGRhdGEtcHJvZHVjdC11cmwuICovXG4gIGdldCBzZWN0aW9uVXJsKCkge1xuICAgIHJldHVybiB0aGlzLmRhdGFzZXQuc2VjdGlvblVybCA/PyB0aGlzLmRhdGFzZXQucHJvZHVjdFVybDtcbiAgfVxuXG4gIC8qKiBTZWN0aW9uIFJlbmRlcmluZyBBUEk6IHNvc3RpdHVpc2NlIGxlIHBhcnRpIGFnZ2lvcm5hdGUgZSByZXN0aXR1aXNjZSBsYSB2YXJpYW50ZSAoZm9ybWF0byBzdGFuZGFyZCBldmVudCkuICovXG4gIGFzeW5jIHJlbmRlclZhcmlhbnQob3B0aW9uVmFsdWVJZHMsIGNoYW5nZWRJbnB1dCwgc2lnbmFsKSB7XG4gICAgdGhpcy5saW1pdFJlcXVlc3Q/LmFib3J0KCk7IC8vIGRlc2NyaXZlcmViYmUgbGEgdmFyaWFudGUgcHJlY2VkZW50ZVxuICAgIGNvbnN0IHNlbGxpbmdQbGFuID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdpbnB1dFtuYW1lPVwic2VsbGluZ19wbGFuXCJdOmNoZWNrZWQnKT8udmFsdWUgPz8gJyc7XG4gICAgY29uc3Qgc2VsZWN0aW9uID0gb3B0aW9uVmFsdWVJZHMubGVuZ3RoID8gYG9wdGlvbl92YWx1ZXM9JHtvcHRpb25WYWx1ZUlkcy5qb2luKCcsJyl9YCA6IGB2YXJpYW50PSR7dGhpcy5kYXRhc2V0LnZhcmlhbnRJZH1gO1xuICAgIGNvbnN0IHBsYW5QYXJhbSA9IHNlbGxpbmdQbGFuID8gYCZzZWxsaW5nX3BsYW49JHtzZWxsaW5nUGxhbn1gIDogJyc7XG4gICAgY29uc3QgdXJsID0gYCR7dGhpcy5zZWN0aW9uVXJsfT8ke3NlbGVjdGlvbn0ke3BsYW5QYXJhbX0mc2VjdGlvbl9pZD0ke3RoaXMuZGF0YXNldC5zZWN0aW9uSWR9YDtcbiAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IGZldGNoKHVybCwgeyBzaWduYWwgfSk7XG4gICAgaWYgKCFyZXNwb25zZS5vaykgdGhyb3cgbmV3IEVycm9yKGBIVFRQICR7cmVzcG9uc2Uuc3RhdHVzfWApO1xuICAgIGNvbnN0IGh0bWwgPSBuZXcgRE9NUGFyc2VyKCkucGFyc2VGcm9tU3RyaW5nKGF3YWl0IHJlc3BvbnNlLnRleHQoKSwgJ3RleHQvaHRtbCcpO1xuICAgIGNvbnN0IG5leHQgPSBodG1sLnF1ZXJ5U2VsZWN0b3IoJ3Byb2R1Y3QtcGFnZScpO1xuICAgIGlmICghbmV4dCkgcmV0dXJuIG51bGw7XG5cbiAgICAvLyBMZSBwYXJ0aSBzb3N0aXR1aXRlIHBlcmRlcmViYmVybyBxdWFudG8gc2NyaXR0byBkYWwgY2xpZW50ZVxuICAgIGNvbnN0IGtlcHQgPSBBcnJheS5mcm9tKHRoaXMucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtcHJlc2VydmUtZmllbGRdJykpLm1hcCgoZmllbGQpID0+IFtcbiAgICAgIGZpZWxkLmlkLFxuICAgICAgZmllbGQudHlwZSA9PT0gJ2NoZWNrYm94JyA/IGZpZWxkLmNoZWNrZWQgOiBmaWVsZC52YWx1ZSxcbiAgICBdKTtcblxuICAgIHRoaXMucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtcHJvZHVjdC1wYXJ0XScpLmZvckVhY2goKHBhcnQpID0+IHtcbiAgICAgIGNvbnN0IHJlcGxhY2VtZW50ID0gbmV4dC5xdWVyeVNlbGVjdG9yKGBbZGF0YS1wcm9kdWN0LXBhcnQ9XCIke3BhcnQuZGF0YXNldC5wcm9kdWN0UGFydH1cIl1gKTtcbiAgICAgIGlmICghcmVwbGFjZW1lbnQpIHJldHVybjtcbiAgICAgIC8vIEdhbGxlcmlhIHNvbG8gc2UgY2FtYmlhIGwnaW1tYWdpbmUgZGVsbGEgdmFyaWFudGUgKGV2aXRhIGZsYXNoKVxuICAgICAgaWYgKHBhcnQuZGF0YXNldC5wcm9kdWN0UGFydCA9PT0gJ21lZGlhJyAmJiBwYXJ0LmRhdGFzZXQuZmVhdHVyZWRNZWRpYUlkID09PSByZXBsYWNlbWVudC5kYXRhc2V0LmZlYXR1cmVkTWVkaWFJZCkge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBwYXJ0LnJlcGxhY2VXaXRoKHJlcGxhY2VtZW50KTtcbiAgICB9KTtcblxuICAgIGtlcHQuZm9yRWFjaCgoW2lkLCB2YWx1ZV0pID0+IHRoaXMucmVzdG9yZUZpZWxkKGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKSwgdmFsdWUpKTtcbiAgICB0aGlzLnN5bmNSZWNpcGllbnQoKTtcbiAgICB0aGlzLnN5bmNRdWFudGl0eSgpO1xuXG4gICAgLy8gSWwgcmFkaW8gw6ggc3RhdG8gc29zdGl0dWl0bzogaWwgZm9jdXMgdG9ybmEgc3VsIG51b3ZvXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoY2hhbmdlZElucHV0LmlkKT8uZm9jdXMoKTtcbiAgICB0aGlzLmFubm91bmNlVmFyaWFudCgpO1xuXG4gICAgY29uc3QgdmFyaWFudElkID0gbmV4dC5kYXRhc2V0LnZhcmlhbnRJZDtcbiAgICB0aGlzLmRhdGFzZXQudmFyaWFudElkID0gdmFyaWFudElkO1xuICAgIGlmICh2YXJpYW50SWQgJiYgdGhpcy5kYXRhc2V0LnVwZGF0ZVVybCAhPT0gJ2ZhbHNlJykge1xuICAgICAgY29uc3QgcGFnZVVybCA9IG5ldyBVUkwod2luZG93LmxvY2F0aW9uLmhyZWYpO1xuICAgICAgcGFnZVVybC5zZWFyY2hQYXJhbXMuc2V0KCd2YXJpYW50JywgdmFyaWFudElkKTtcbiAgICAgIGlmIChzZWxsaW5nUGxhbikgcGFnZVVybC5zZWFyY2hQYXJhbXMuc2V0KCdzZWxsaW5nX3BsYW4nLCBzZWxsaW5nUGxhbik7XG4gICAgICBlbHNlIHBhZ2VVcmwuc2VhcmNoUGFyYW1zLmRlbGV0ZSgnc2VsbGluZ19wbGFuJyk7XG4gICAgICB3aW5kb3cuaGlzdG9yeS5yZXBsYWNlU3RhdGUoe30sICcnLCBwYWdlVXJsKTtcbiAgICB9XG5cbiAgICBjb25zdCBldmVudERhdGEgPSBuZXh0LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXByb2R1Y3QtZXZlbnQtZGF0YV0nKT8udGV4dENvbnRlbnQ7XG4gICAgcmV0dXJuIGV2ZW50RGF0YSA/IEpTT04ucGFyc2UoZXZlbnREYXRhKS5wcm9kdWN0Py5zZWxlY3RlZFZhcmlhbnQgPz8gbnVsbCA6IG51bGw7XG4gIH1cblxuICAvKipcbiAgICogQ29tYmluZWQgbGlzdGluZ3M6IHNpIHNvc3RpdHVpc2NlIHR1dHRvIGlsIHByb2RvdHRvLCA8cy12aWV3LWV2ZW50PiBjb21wcmVzbyAoZW1ldHRlIHNob3BpZnk6cHJvZHVjdDp2aWV3IGRlbFxuICAgKiBudW92byBwcm9kb3R0byksIHF1aW5kaSBuaWVudGUgc2hvcGlmeTpwcm9kdWN0OnNlbGVjdCwgY2hlIGRlc2NyaXZlcmViYmUgaWwgcHJvZG90dG8gcHJlY2VkZW50ZS5cbiAgICovXG4gIGFzeW5jIHN3YXBQcm9kdWN0KHByb2R1Y3RVcmwsIG9wdGlvblZhbHVlSWRzLCBjaGFuZ2VkSW5wdXQsIHNpZ25hbCkge1xuICAgIGNvbnN0IHVybCA9IG5ldyBVUkwocHJvZHVjdFVybCwgd2luZG93LmxvY2F0aW9uLm9yaWdpbik7XG4gICAgdXJsLnNlYXJjaCA9ICcnO1xuICAgIHVybC5zZWFyY2hQYXJhbXMuc2V0KCdvcHRpb25fdmFsdWVzJywgb3B0aW9uVmFsdWVJZHMuam9pbignLCcpKTtcbiAgICB1cmwuc2VhcmNoUGFyYW1zLnNldCgnc2VjdGlvbl9pZCcsIHRoaXMuZGF0YXNldC5zZWN0aW9uSWQpO1xuICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2godXJsLCB7IHNpZ25hbCB9KTtcbiAgICBpZiAoIXJlc3BvbnNlLm9rKSB0aHJvdyBuZXcgRXJyb3IoYEhUVFAgJHtyZXNwb25zZS5zdGF0dXN9YCk7XG4gICAgY29uc3QgaHRtbCA9IG5ldyBET01QYXJzZXIoKS5wYXJzZUZyb21TdHJpbmcoYXdhaXQgcmVzcG9uc2UudGV4dCgpLCAndGV4dC9odG1sJyk7XG4gICAgY29uc3QgbmV4dFBhZ2UgPSBodG1sLnF1ZXJ5U2VsZWN0b3IoJ3Byb2R1Y3QtcGFnZScpO1xuICAgIGlmICghbmV4dFBhZ2UgfHwgc2lnbmFsLmFib3J0ZWQpIHRocm93IG5ldyBFcnJvcignW3Byb2R1Y3QtcGFnZV0gcHJvZG90dG8gY29sbGVnYXRvIG5vbiB0cm92YXRvJyk7XG5cbiAgICBjb25zdCBjdXJyZW50Um9vdCA9IHRoaXMuY2xvc2VzdCgncy12aWV3LWV2ZW50JykgPz8gdGhpcztcbiAgICBjb25zdCBuZXh0Um9vdCA9IG5leHRQYWdlLmNsb3Nlc3QoJ3Mtdmlldy1ldmVudCcpID8/IG5leHRQYWdlO1xuICAgIC8vIEFudGVwcmltYSByYXBpZGE6IGlsIHRpdG9sbyDDqCBsJ2FyaWEtbGFiZWxsZWRieSBkZWwgZGlhbG9nLCBsJ2lkIGRldmUgcmVzdGFyZSBsbyBzdGVzc29cbiAgICBjb25zdCB0aXRsZUlkID0gY3VycmVudFJvb3QucXVlcnlTZWxlY3RvcignW2RhdGEtcXVpY2stdmlldy10aXRsZV0nKT8uaWQ7XG4gICAgaWYgKHRpdGxlSWQpIG5leHRSb290LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXF1aWNrLXZpZXctdGl0bGVdJyk/LnNldEF0dHJpYnV0ZSgnaWQnLCB0aXRsZUlkKTtcblxuICAgIGNvbnN0IG9sZFRpdGxlID0gdGhpcy5kYXRhc2V0LnByb2R1Y3RUaXRsZTtcbiAgICBjb25zdCB1cGRhdGVVcmwgPSB0aGlzLmRhdGFzZXQudXBkYXRlVXJsICE9PSAnZmFsc2UnO1xuICAgIGNvbnN0IHJlcGxhY2VtZW50ID0gZG9jdW1lbnQuaW1wb3J0Tm9kZShuZXh0Um9vdCwgdHJ1ZSk7XG4gICAgY3VycmVudFJvb3QucmVwbGFjZVdpdGgocmVwbGFjZW1lbnQpO1xuXG4gICAgY29uc3QgcGFnZSA9IHJlcGxhY2VtZW50Lm1hdGNoZXMoJ3Byb2R1Y3QtcGFnZScpID8gcmVwbGFjZW1lbnQgOiByZXBsYWNlbWVudC5xdWVyeVNlbGVjdG9yKCdwcm9kdWN0LXBhZ2UnKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChjaGFuZ2VkSW5wdXQuaWQpPy5mb2N1cygpO1xuICAgIHBhZ2U/LmFubm91bmNlVmFyaWFudD8uKCk7XG5cbiAgICBpZiAodXBkYXRlVXJsICYmIHBhZ2UpIHtcbiAgICAgIGNvbnN0IHBhZ2VVcmwgPSBuZXcgVVJMKHByb2R1Y3RVcmwsIHdpbmRvdy5sb2NhdGlvbi5vcmlnaW4pO1xuICAgICAgcGFnZVVybC5zZWFyY2ggPSAnJztcbiAgICAgIGlmIChwYWdlLmRhdGFzZXQudmFyaWFudElkKSBwYWdlVXJsLnNlYXJjaFBhcmFtcy5zZXQoJ3ZhcmlhbnQnLCBwYWdlLmRhdGFzZXQudmFyaWFudElkKTtcbiAgICAgIHdpbmRvdy5oaXN0b3J5LnJlcGxhY2VTdGF0ZSh7fSwgJycsIHBhZ2VVcmwpO1xuICAgICAgaWYgKG9sZFRpdGxlICYmIHBhZ2UuZGF0YXNldC5wcm9kdWN0VGl0bGUpIGRvY3VtZW50LnRpdGxlID0gZG9jdW1lbnQudGl0bGUucmVwbGFjZShvbGRUaXRsZSwgcGFnZS5kYXRhc2V0LnByb2R1Y3RUaXRsZSk7XG4gICAgICAvLyBCcmVhZGNydW1iIGZ1b3JpIGRhbGxhIHBhcnRlIHNvc3RpdHVpdGEgKHRpZW5lIGxhIGNvbGxlemlvbmUgZGkgcHJvdmVuaWVuemEpOiBzb2xvIGlsIG5vbWVcbiAgICAgIGNvbnN0IGNydW1iID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcignW2RhdGEtYnJlYWRjcnVtYi1jdXJyZW50XScpO1xuICAgICAgaWYgKGNydW1iICYmIHBhZ2UuZGF0YXNldC5wcm9kdWN0VGl0bGUpIGNydW1iLnRleHRDb250ZW50ID0gcGFnZS5kYXRhc2V0LnByb2R1Y3RUaXRsZTtcbiAgICB9XG4gIH1cblxuICAvKipcbiAgICogQW5udW5jaWEgcHJlenpvIGUgc3RhdG8gZGVsIHB1bHNhbnRlLiBMZSByZWdpb25pIGxpdmUgZGVsbGUgcGFydGkgc29zdGl0dWl0ZSBub24gYW5udW5jZXJlYmJlcm8gbnVsbGE6IHNpIHVzYVxuICAgKiBbZGF0YS1wcm9kdWN0LXN0YXR1c10sIGNoZSByZXN0YSBpbiBwYWdpbmEuXG4gICAqL1xuICBhbm5vdW5jZVZhcmlhbnQoKSB7XG4gICAgY29uc3Qgc3RhdHVzID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1wcm9kdWN0LXN0YXR1c10nKTtcbiAgICBpZiAoIXN0YXR1cykgcmV0dXJuO1xuICAgIGNvbnN0IHRleHQgPSAoc2VsZWN0b3IpID0+IHRoaXMucXVlcnlTZWxlY3RvcihzZWxlY3Rvcik/LnRleHRDb250ZW50LnJlcGxhY2UoL1xccysvZywgJyAnKS50cmltKCkgPz8gJyc7XG4gICAgc3RhdHVzLnRleHRDb250ZW50ID0gW3RleHQoJ1tkYXRhLXByb2R1Y3QtcGFydD1cInByaWNlXCJdJyksIHRleHQoJ1tkYXRhLWFkZC1sYWJlbF0nKV0uZmlsdGVyKEJvb2xlYW4pLmpvaW4oJy4gJyk7XG4gIH1cblxuICAvKiogTGEgcXVhbnRpdMOgIHNpIGFkYXR0YSBhbGxhIHJlZ29sYSBkZWxsYSBudW92YSB2YXJpYW50ZS4gKi9cbiAgcmVzdG9yZUZpZWxkKGZpZWxkLCB2YWx1ZSkge1xuICAgIGlmICghZmllbGQpIHJldHVybjtcbiAgICBpZiAoZmllbGQudHlwZSA9PT0gJ2NoZWNrYm94Jykge1xuICAgICAgZmllbGQuY2hlY2tlZCA9IHZhbHVlO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoZmllbGQudHlwZSAhPT0gJ251bWJlcicpIHtcbiAgICAgIGZpZWxkLnZhbHVlID0gdmFsdWU7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHsgbWluLCBzdGVwLCB0b3AgfSA9IHF1YW50aXR5Qm91bmRzKGZpZWxkKTtcbiAgICBjb25zdCBzbmFwcGVkID0gbWluICsgTWF0aC5yb3VuZCgoTWF0aC5tYXgoTnVtYmVyKHZhbHVlKSB8fCBtaW4sIG1pbikgLSBtaW4pIC8gc3RlcCkgKiBzdGVwO1xuICAgIC8vIE1heCBzb3R0byBpbCBtaW5pbW86IGlsIGNhbXBvIMOoIGRpc2FiaWxpdGF0byBlIG1vc3RyYSBpbCBtaW5pbW9cbiAgICBmaWVsZC52YWx1ZSA9IE1hdGgubWF4KG1pbiwgTWF0aC5taW4oc25hcHBlZCwgdG9wKSk7XG4gIH1cblxuICAvKiAtLS0tLS0tLS0tIERlc3RpbmF0YXJpbyBkZWwgYnVvbm8gcmVnYWxvIC0tLS0tLS0tLS0gKi9cblxuICAvKiogSWwgY2FtcG8gXCJpZl9wcmVzZW50XCIgc2VydmUgc29sbyBzZW56YSBKUy4gQ2FtcGkgYXR0aXZpIHNvbG8gYSBjYXNlbGxhIGFjY2VzYTogc3BlbnRhLCBpbCBidW9ubyBub24gcGFydGUuICovXG4gIHN5bmNSZWNpcGllbnQoKSB7XG4gICAgdGhpcy5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1naWZ0LXJlY2lwaWVudF0nKS5mb3JFYWNoKChyZWNpcGllbnQpID0+IHtcbiAgICAgIGNvbnN0IHRvZ2dsZSA9IHJlY2lwaWVudC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1yZWNpcGllbnQtdG9nZ2xlXScpO1xuICAgICAgY29uc3Qgb2Zmc2V0ID0gcmVjaXBpZW50LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXJlY2lwaWVudC1vZmZzZXRdJyk7XG4gICAgICB0b2dnbGUuZGlzYWJsZWQgPSBmYWxzZTtcbiAgICAgIHJlY2lwaWVudC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1yZWNpcGllbnQtY29udHJvbF0nKS5kaXNhYmxlZCA9IHRydWU7XG4gICAgICByZWNpcGllbnQudG9nZ2xlQXR0cmlidXRlKCdkYXRhLW9wZW4nLCB0b2dnbGUuY2hlY2tlZCk7XG4gICAgICByZWNpcGllbnQucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtcmVjaXBpZW50LWZpZWxkc10gOmlzKGlucHV0LCB0ZXh0YXJlYSknKS5mb3JFYWNoKChmaWVsZCkgPT4ge1xuICAgICAgICBmaWVsZC5kaXNhYmxlZCA9ICF0b2dnbGUuY2hlY2tlZDtcbiAgICAgIH0pO1xuICAgICAgb2Zmc2V0LmRpc2FibGVkID0gIXRvZ2dsZS5jaGVja2VkO1xuICAgICAgb2Zmc2V0LnZhbHVlID0gU3RyaW5nKG5ldyBEYXRlKCkuZ2V0VGltZXpvbmVPZmZzZXQoKSk7XG4gICAgfSk7XG4gIH1cblxuICBtYXJrUmVjaXBpZW50RXJyb3JzKGZvcm0sIGVycm9ycykge1xuICAgIGZvcm0ucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtcmVjaXBpZW50LWZpZWxkc10gW2FyaWEtaW52YWxpZF0nKS5mb3JFYWNoKChmaWVsZCkgPT4gZmllbGQucmVtb3ZlQXR0cmlidXRlKCdhcmlhLWludmFsaWQnKSk7XG4gICAgaWYgKCFlcnJvcnMgfHwgdHlwZW9mIGVycm9ycyAhPT0gJ29iamVjdCcpIHJldHVybjtcbiAgICBjb25zdCBmaWVsZHMgPSBPYmplY3Qua2V5cyhlcnJvcnMpXG4gICAgICAubWFwKChrZXkpID0+IGZvcm0ucXVlcnlTZWxlY3RvcihgW2lkXj1cIlJlY2lwaWVudC0ke2tleX0tXCJdYCkpXG4gICAgICAuZmlsdGVyKEJvb2xlYW4pO1xuICAgIGZpZWxkcy5mb3JFYWNoKChmaWVsZCkgPT4gZmllbGQuc2V0QXR0cmlidXRlKCdhcmlhLWludmFsaWQnLCAndHJ1ZScpKTtcbiAgICBmaWVsZHNbMF0/LmZvY3VzKCk7XG4gIH1cblxuICByZXNldFJlY2lwaWVudChmb3JtKSB7XG4gICAgY29uc3QgdG9nZ2xlID0gZm9ybS5xdWVyeVNlbGVjdG9yKCdbZGF0YS1yZWNpcGllbnQtdG9nZ2xlXScpO1xuICAgIGlmICghdG9nZ2xlKSByZXR1cm47XG4gICAgZm9ybS5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1yZWNpcGllbnQtZmllbGRzXSA6aXMoaW5wdXQsIHRleHRhcmVhKScpLmZvckVhY2goKGZpZWxkKSA9PiB7XG4gICAgICBmaWVsZC52YWx1ZSA9ICcnO1xuICAgIH0pO1xuICAgIHRvZ2dsZS5jaGVja2VkID0gZmFsc2U7XG4gICAgdGhpcy5zeW5jUmVjaXBpZW50KCk7XG4gIH1cblxuICAvKiAtLS0tLS0tLS0tIFF1YW50aXTDoCAtLS0tLS0tLS0tICovXG5cbiAgb25DbGljayhldmVudCkge1xuICAgIGNvbnN0IHN0ZXBCdXR0b24gPSBldmVudC50YXJnZXQuY2xvc2VzdCgnYnV0dG9uW2RhdGEtcXVhbnRpdHktc3RlcF0nKTtcbiAgICAvLyBhcmlhLWRpc2FibGVkIG5vbiBibG9jY2EgSW52aW8gZSBTcGF6aW86IGlsIGxpbWl0ZSBzaSBjb250cm9sbGEgYW5jaGUgcXVpXG4gICAgaWYgKCFzdGVwQnV0dG9uIHx8IHN0ZXBCdXR0b24uZ2V0QXR0cmlidXRlKCdhcmlhLWRpc2FibGVkJykgPT09ICd0cnVlJykgcmV0dXJuO1xuICAgIGNvbnN0IGlucHV0ID0gc3RlcEJ1dHRvbi5jbG9zZXN0KCdbZGF0YS1xdWFudGl0eV0nKT8ucXVlcnlTZWxlY3RvcignaW5wdXRbbmFtZT1cInF1YW50aXR5XCJdJyk7XG4gICAgaWYgKCFpbnB1dCkgcmV0dXJuO1xuICAgIGlmIChzdGVwQnV0dG9uLmRhdGFzZXQucXVhbnRpdHlTdGVwID09PSAndXAnKSBpbnB1dC5zdGVwVXAoKTtcbiAgICBlbHNlIGlucHV0LnN0ZXBEb3duKCk7XG4gICAgaW5wdXQuZGlzcGF0Y2hFdmVudChuZXcgRXZlbnQoJ2NoYW5nZScsIHsgYnViYmxlczogdHJ1ZSB9KSk7XG4gICAgdGhpcy5zeW5jUXVhbnRpdHkoKTtcbiAgfVxuXG4gIG9uSW5wdXQoZXZlbnQpIHtcbiAgICBpZiAoZXZlbnQudGFyZ2V0Lm1hdGNoZXMoJ2lucHV0W25hbWU9XCJxdWFudGl0eVwiXScpKSB0aGlzLnN5bmNRdWFudGl0eSgpO1xuICB9XG5cbiAgc3luY1F1YW50aXR5KCkge1xuICAgIHN5bmNRdWFudGl0eVN0ZXBzKHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtcXVhbnRpdHldJykpO1xuICB9XG5cbiAgLyoqXG4gICAqIElsIGxpbWl0ZSBhZ2dpdW5naWJpbGUgZGlwZW5kZSBkYWwgY2FycmVsbG86IHNpIHJpbGVnZ2UgbGEgc2VjdGlvbi4gSWwgcHVsc2FudGUgbm9uIHNpIHNvc3RpdHVpc2NlIGUgc2kgc3BlZ25lIGNvblxuICAgKiBhcmlhLWRpc2FibGVkOiBwdcOyIGF2ZXJlIGlsIGZvY3VzLCBjaGUgaWwgY2Fzc2V0dG8gYWxsYSBjaGl1c3VyYSBnbGkgcmVzdGl0dWlzY2UuXG4gICAqL1xuICBhc3luYyByZWZyZXNoQ2FydExpbWl0KCkge1xuICAgIGNvbnN0IGFkZEJ1dHRvbiA9IHRoaXMucXVlcnlTZWxlY3RvcignYnV0dG9uW25hbWU9XCJhZGRcIl0nKTtcbiAgICBpZiAoIWFkZEJ1dHRvbj8uaGFzQXR0cmlidXRlKCdkYXRhLWxpbWl0ZWQnKSB8fCAhdGhpcy5kYXRhc2V0LnZhcmlhbnRJZCkgcmV0dXJuO1xuXG4gICAgdGhpcy5saW1pdFJlcXVlc3Q/LmFib3J0KCk7XG4gICAgdGhpcy5saW1pdFJlcXVlc3QgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gICAgY29uc3QgeyBzaWduYWwgfSA9IHRoaXMubGltaXRSZXF1ZXN0O1xuICAgIGNvbnN0IHNlbGxpbmdQbGFuID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdpbnB1dFtuYW1lPVwic2VsbGluZ19wbGFuXCJdOmNoZWNrZWQnKT8udmFsdWU7XG4gICAgY29uc3QgcGxhblBhcmFtID0gc2VsbGluZ1BsYW4gPyBgJnNlbGxpbmdfcGxhbj0ke3NlbGxpbmdQbGFufWAgOiAnJztcbiAgICBjb25zdCB1cmwgPSBgJHt0aGlzLnNlY3Rpb25Vcmx9P3ZhcmlhbnQ9JHt0aGlzLmRhdGFzZXQudmFyaWFudElkfSR7cGxhblBhcmFtfSZzZWN0aW9uX2lkPSR7dGhpcy5kYXRhc2V0LnNlY3Rpb25JZH1gO1xuXG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2godXJsLCB7IHNpZ25hbCB9KTtcbiAgICAgIGlmICghcmVzcG9uc2Uub2spIHRocm93IG5ldyBFcnJvcihgSFRUUCAke3Jlc3BvbnNlLnN0YXR1c31gKTtcbiAgICAgIGNvbnN0IG5leHQgPSBuZXcgRE9NUGFyc2VyKCkucGFyc2VGcm9tU3RyaW5nKGF3YWl0IHJlc3BvbnNlLnRleHQoKSwgJ3RleHQvaHRtbCcpLnF1ZXJ5U2VsZWN0b3IoJ3Byb2R1Y3QtcGFnZScpO1xuICAgICAgaWYgKCFuZXh0KSByZXR1cm47XG5cbiAgICAgIGNvbnN0IHBhcnQgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXByb2R1Y3QtcGFydD1cInF1YW50aXR5XCJdJyk7XG4gICAgICBjb25zdCByZXBsYWNlbWVudCA9IG5leHQucXVlcnlTZWxlY3RvcignW2RhdGEtcHJvZHVjdC1wYXJ0PVwicXVhbnRpdHlcIl0nKTtcbiAgICAgIGlmIChwYXJ0ICYmIHJlcGxhY2VtZW50KSB7XG4gICAgICAgIGNvbnN0IGlucHV0ID0gcGFydC5xdWVyeVNlbGVjdG9yKCdpbnB1dFtuYW1lPVwicXVhbnRpdHlcIl0nKTtcbiAgICAgICAgY29uc3QgaGFkRm9jdXMgPSBwYXJ0LmNvbnRhaW5zKGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQpO1xuICAgICAgICBjb25zdCB2YWx1ZSA9IGlucHV0Py52YWx1ZTtcbiAgICAgICAgcGFydC5yZXBsYWNlV2l0aChyZXBsYWNlbWVudCk7XG4gICAgICAgIGNvbnN0IG5ld0lucHV0ID0gaW5wdXQgJiYgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaW5wdXQuaWQpO1xuICAgICAgICB0aGlzLnJlc3RvcmVGaWVsZChuZXdJbnB1dCwgdmFsdWUpO1xuICAgICAgICB0aGlzLnN5bmNRdWFudGl0eSgpO1xuICAgICAgICBpZiAoaGFkRm9jdXMpIChuZXdJbnB1dD8uZGlzYWJsZWQgPyBhZGRCdXR0b24gOiBuZXdJbnB1dCk/LmZvY3VzKCk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IG5leHRCdXR0b24gPSBuZXh0LnF1ZXJ5U2VsZWN0b3IoJ2J1dHRvbltuYW1lPVwiYWRkXCJdJyk7XG4gICAgICBpZiAoIW5leHRCdXR0b24pIHJldHVybjtcbiAgICAgIGFkZEJ1dHRvbi5kYXRhc2V0LmxhYmVsSWRsZSA9IG5leHRCdXR0b24uZGF0YXNldC5sYWJlbElkbGU7XG4gICAgICBhZGRCdXR0b24udG9nZ2xlQXR0cmlidXRlKCdkYXRhLWxpbWl0ZWQnLCBuZXh0QnV0dG9uLmhhc0F0dHJpYnV0ZSgnZGF0YS1saW1pdGVkJykpO1xuICAgICAgYWRkQnV0dG9uLmRpc2FibGVkID0gZmFsc2U7XG4gICAgICBhZGRCdXR0b24uc2V0QXR0cmlidXRlKCdhcmlhLWRpc2FibGVkJywgU3RyaW5nKG5leHRCdXR0b24uZGlzYWJsZWQpKTtcbiAgICAgIC8vIER1cmFudGUgXCJBZ2dpdW50b1wiIGwnZXRpY2hldHRhIHJlc3RhOiBsYSBudW92YSBhcnJpdmEgYWxsbyBzY2FkZXJlIGRlbCBtZXNzYWdnaW9cbiAgICAgIGlmICghWydhZGRpbmcnLCAnYWRkZWQnXS5pbmNsdWRlcyhhZGRCdXR0b24uZGF0YXNldC5zdGF0ZSkpIHRoaXMuc2V0QnV0dG9uU3RhdGUoYWRkQnV0dG9uLCAnaWRsZScpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBpZiAoZXJyb3IubmFtZSAhPT0gJ0Fib3J0RXJyb3InKSBjb25zb2xlLmVycm9yKCdbcHJvZHVjdC1wYWdlXSBhZ2dpb3JuYW1lbnRvIGRlbCBsaW1pdGUgZGkgcXVhbnRpdMOgIG5vbiByaXVzY2l0bycsIGVycm9yKTtcbiAgICB9XG4gIH1cblxuICAvKiAtLS0tLS0tLS0tIEFnZ2l1bnRhIGFsIGNhcnJlbGxvIC0tLS0tLS0tLS0gKi9cblxuICBnZXQgaGVhZGVyU2VjdGlvbigpIHtcbiAgICByZXR1cm4gZ2V0SGVhZGVyU2VjdGlvbigpO1xuICB9XG5cbiAgYXN5bmMgb25TdWJtaXQoZXZlbnQpIHtcbiAgICBjb25zdCBmb3JtID0gZXZlbnQudGFyZ2V0O1xuICAgIGlmICghZm9ybS5tYXRjaGVzKCdmb3JtW2FjdGlvbio9XCIvY2FydC9hZGRcIl0nKSkgcmV0dXJuO1xuICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG5cbiAgICBjb25zdCBidXR0b24gPSBmb3JtLnF1ZXJ5U2VsZWN0b3IoJ2J1dHRvbltuYW1lPVwiYWRkXCJdJyk7XG4gICAgaWYgKCFidXR0b24gfHwgYnV0dG9uLmRpc2FibGVkIHx8IGJ1dHRvbi5nZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScpID09PSAndHJ1ZScpIHJldHVybjtcbiAgICBpZiAoYnV0dG9uLmdldEF0dHJpYnV0ZSgnYXJpYS1kaXNhYmxlZCcpID09PSAndHJ1ZScpIHJldHVybjtcblxuICAgIGNvbnN0IGVycm9yQm94ID0gZm9ybS5xdWVyeVNlbGVjdG9yKCdbZGF0YS1wcm9kdWN0LWZvcm0tZXJyb3JdJyk7XG4gICAgZXJyb3JCb3guaGlkZGVuID0gdHJ1ZTtcbiAgICB0aGlzLm1hcmtSZWNpcGllbnRFcnJvcnMoZm9ybSk7XG4gICAgdGhpcy5zZXRCdXR0b25TdGF0ZShidXR0b24sICdhZGRpbmcnKTtcblxuICAgIHRyeSB7XG4gICAgICBjb25zdCBmb3JtRGF0YSA9IG5ldyBGb3JtRGF0YShmb3JtKTtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCB3aXRoQ2FydEV2ZW50KHtcbiAgICAgICAgdGFyZ2V0OiB0aGlzLFxuICAgICAgICBldmVudENsYXNzOiAnQ2FydExpbmVzVXBkYXRlRXZlbnQnLFxuICAgICAgICBwYXlsb2FkOiB7XG4gICAgICAgICAgYWN0aW9uOiAnYWRkJyxcbiAgICAgICAgICBjb250ZXh0OiB0aGlzLmRhdGFzZXQuY2FydENvbnRleHQgfHwgJ3Byb2R1Y3QnLFxuICAgICAgICAgIGxpbmVzOiBbeyBtZXJjaGFuZGlzZUlkOiBTdHJpbmcoZm9ybURhdGEuZ2V0KCdpZCcpKSwgcXVhbnRpdHk6IE51bWJlcihmb3JtRGF0YS5nZXQoJ3F1YW50aXR5JykgfHwgMSkgfV0sXG4gICAgICAgIH0sXG4gICAgICAgIHJ1bjogKCkgPT4gcG9zdENhcnQoJ2FkZCcsIGZvcm1EYXRhKSxcbiAgICAgICAgZ2V0Q2FydDogZmV0Y2hBamF4Q2FydCwgLy8gY2FydC9hZGQuanMgcmVzdGl0dWlzY2UgZ2xpIGFydGljb2xpIGFnZ2l1bnRpLCBub24gaWwgY2FycmVsbG9cbiAgICAgIH0pO1xuXG4gICAgICAvLyBOZWxsJ2FudGVwcmltYSByYXBpZGEgKDxkaWFsb2c+IG5lbCB0b3AgbGF5ZXIpIGwnaW1tYWdpbmUgaW4gdm9sbyByZXN0ZXJlYmJlIHNvdHRvIGlsIHBhbm5lbGxvXG4gICAgICBjb25zdCBxdWlja1ZpZXcgPSB0aGlzLmNsb3Nlc3QoJ3F1aWNrLXZpZXcnKTtcbiAgICAgIGlmICghcXVpY2tWaWV3KSBhd2FpdCB0aGlzLmZseVRvQ2FydCgpO1xuICAgICAgcmVuZGVyQ2FydFNlY3Rpb25zKGRhdGEuc2VjdGlvbnMpO1xuICAgICAgdGhpcy5yZXNldFJlY2lwaWVudChmb3JtKTtcbiAgICAgIHRoaXMuc2V0QnV0dG9uU3RhdGUoYnV0dG9uLCAnYWRkZWQnKTtcbiAgICAgIHNldFRpbWVvdXQoKCkgPT4gdGhpcy5zZXRCdXR0b25TdGF0ZShidXR0b24sICdpZGxlJyksIFNVQ0NFU1NfTEFCRUxfTVMpO1xuXG4gICAgICAvLyBMJ2FudGVwcmltYSByYXBpZGEgc2kgY2hpdWRlIHByaW1hIGNoZSBzaSBhcHJhIGlsIGNhc3NldHRvXG4gICAgICBhd2FpdCBxdWlja1ZpZXc/LmFmdGVyQWRkVG9DYXJ0Py4oKTtcbiAgICAgIGRvY3VtZW50LmRpc3BhdGNoRXZlbnQobmV3IEN1c3RvbUV2ZW50KCdjYXJ0Oml0ZW0tYWRkZWQnLCB7IGRldGFpbDogZGF0YSB9KSk7XG4gICAgICAvLyBDYXNzZXR0byBhc3NlbnRlIG8gbm9uIGFuY29yYSBkZWZpbml0byAoY2FydC5qcyDDqCBkaWZmZXJpdG8pOiBpbCB0b2FzdCDDqCBsJ3VuaWNvIHJpc2NvbnRyb1xuICAgICAgaWYgKCFjdXN0b21FbGVtZW50cy5nZXQoJ2NhcnQtZHJhd2VyJykpIHNob3dDYXJ0QWRkZWRUb2FzdCgpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBlcnJvckJveC50ZXh0Q29udGVudCA9IGVycm9yLmRhdGEgPyBlcnJvci5tZXNzYWdlIDogZXJyb3JCb3guZGF0YXNldC5nZW5lcmljRXJyb3I7XG4gICAgICBlcnJvckJveC5oaWRkZW4gPSBmYWxzZTtcbiAgICAgIHRoaXMubWFya1JlY2lwaWVudEVycm9ycyhmb3JtLCBlcnJvci5kYXRhPy5lcnJvcnMpO1xuICAgICAgdGhpcy5zZXRCdXR0b25TdGF0ZShidXR0b24sICdpZGxlJyk7XG4gICAgfVxuICB9XG5cbiAgc2V0QnV0dG9uU3RhdGUoYnV0dG9uLCBzdGF0ZSkge1xuICAgIGNvbnN0IGxhYmVsID0gYnV0dG9uLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWFkZC1sYWJlbF0nKTtcbiAgICBjb25zdCBsYWJlbHMgPSB7IGlkbGU6IGJ1dHRvbi5kYXRhc2V0LmxhYmVsSWRsZSwgYWRkaW5nOiBidXR0b24uZGF0YXNldC5sYWJlbEFkZGluZywgYWRkZWQ6IGJ1dHRvbi5kYXRhc2V0LmxhYmVsQWRkZWQgfTtcbiAgICBsYWJlbC50ZXh0Q29udGVudCA9IGxhYmVsc1tzdGF0ZV07XG4gICAgYnV0dG9uLmRhdGFzZXQuc3RhdGUgPSBzdGF0ZTtcbiAgICBidXR0b24uc2V0QXR0cmlidXRlKCdhcmlhLWJ1c3knLCBTdHJpbmcoc3RhdGUgPT09ICdhZGRpbmcnKSk7XG4gIH1cblxuICBhc3luYyBmbHlUb0NhcnQoKSB7XG4gICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5oZWFkZXJTZWN0aW9uPy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1oZWFkZXItY2FydF0nKTtcbiAgICBjb25zdCBzb3VyY2VJbWFnZSA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtcHJvZHVjdC1wYXJ0PVwibWVkaWFcIl0gaW1nJyk7XG4gICAgaWYgKCF0YXJnZXQgfHwgIXNvdXJjZUltYWdlIHx8IHByZWZlcnNSZWR1Y2VkTW90aW9uKCkpIHJldHVybjtcblxuICAgIHRoaXMuaGVhZGVyU2VjdGlvbi5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtaGVhZGVyLWhpZGRlbicpO1xuXG4gICAgY29uc3QgZnJvbSA9IHNvdXJjZUltYWdlLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHRvID0gdGFyZ2V0LmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGlmIChmcm9tLndpZHRoID09PSAwIHx8IGZyb20uYm90dG9tIDwgMCB8fCBmcm9tLnRvcCA+IHdpbmRvdy5pbm5lckhlaWdodCkgcmV0dXJuOyAvLyBpbW1hZ2luZSBmdW9yaSBzY2hlcm1vXG5cbiAgICBjb25zdCBzaXplID0gTWF0aC5taW4oMTQwLCBmcm9tLndpZHRoKTtcbiAgICBjb25zdCBzdGFydFggPSBmcm9tLmxlZnQgKyBmcm9tLndpZHRoIC8gMiAtIHNpemUgLyAyO1xuICAgIGNvbnN0IHN0YXJ0WSA9IGZyb20udG9wICsgZnJvbS5oZWlnaHQgLyAyIC0gc2l6ZSAvIDI7XG4gICAgY29uc3QgZHggPSB0by5sZWZ0ICsgdG8ud2lkdGggLyAyIC0gKHN0YXJ0WCArIHNpemUgLyAyKTtcbiAgICBjb25zdCBkeSA9IHRvLnRvcCArIHRvLmhlaWdodCAvIDIgLSAoc3RhcnRZICsgc2l6ZSAvIDIpO1xuXG4gICAgY29uc3QgZmx5ZXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBmbHllci5zZXRBdHRyaWJ1dGUoJ2FyaWEtaGlkZGVuJywgJ3RydWUnKTtcbiAgICBPYmplY3QuYXNzaWduKGZseWVyLnN0eWxlLCB7XG4gICAgICBwb3NpdGlvbjogJ2ZpeGVkJyxcbiAgICAgIGxlZnQ6IGAke3N0YXJ0WH1weGAsXG4gICAgICB0b3A6IGAke3N0YXJ0WX1weGAsXG4gICAgICB3aWR0aDogYCR7c2l6ZX1weGAsXG4gICAgICBoZWlnaHQ6IGAke3NpemV9cHhgLFxuICAgICAgekluZGV4OiAnNjAnLFxuICAgICAgcG9pbnRlckV2ZW50czogJ25vbmUnLFxuICAgICAgYm9yZGVyUmFkaXVzOiAndmFyKC0tcmFkaXVzLWxnKScsXG4gICAgICBvdmVyZmxvdzogJ2hpZGRlbicsXG4gICAgICBib3hTaGFkb3c6ICd2YXIoLS1zaGFkb3ctNDAwKScsXG4gICAgICBiYWNrZ3JvdW5kOiBgY2VudGVyIC8gY292ZXIgbm8tcmVwZWF0IHVybChcIiR7c291cmNlSW1hZ2UuY3VycmVudFNyYyB8fCBzb3VyY2VJbWFnZS5zcmN9XCIpYCxcbiAgICB9KTtcbiAgICBkb2N1bWVudC5ib2R5LmFwcGVuZChmbHllcik7XG5cbiAgICBjb25zdCBkdXJhdGlvbiA9IDAuNjtcbiAgICBhd2FpdCBhbmltYXRlKFxuICAgICAgZmx5ZXIsXG4gICAgICB7XG4gICAgICAgIHRyYW5zbGF0ZTogYXJjS2V5ZnJhbWVzKGR4LCBkeSksXG4gICAgICAgIHNjYWxlOiBbMSwgMC4yNV0sXG4gICAgICAgIG9wYWNpdHk6IFsxLCAxLCAxLCAwXSxcbiAgICAgIH0sXG4gICAgICB7IGR1cmF0aW9uLCBlYXNlOiBbMC41NSwgMCwgMC43NSwgMC41XSB9LFxuICAgICk7XG4gICAgZmx5ZXIucmVtb3ZlKCk7XG5cbiAgICBhbmltYXRlKHRhcmdldCwgeyBzY2FsZTogWzEsIDEuMTUsIDAuOTUsIDFdIH0sIHsgZHVyYXRpb246IDAuNCwgZWFzZTogJ2Vhc2VPdXQnIH0pO1xuICB9XG59XG5cbmlmICghY3VzdG9tRWxlbWVudHMuZ2V0KCdwcm9kdWN0LXBhZ2UnKSkge1xuICBjdXN0b21FbGVtZW50cy5kZWZpbmUoJ3Byb2R1Y3QtcGFnZScsIFByb2R1Y3RQYWdlKTtcbn1cbiJdLCJmaWxlIjoicHJvZHVjdC1wYWdlLkRmNHpGTUpsLmpzIn0=