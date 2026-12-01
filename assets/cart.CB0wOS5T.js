import { t as animateMini } from "./animate-style.fRmUAMjm.js";
import { t as spring } from "./spring.D11BzKLv.js";
import { d as renderCartSections, l as postCart, r as withCartEvent, s as announceCartStatus, u as refreshCartSections } from "./standard-events.CtLYOKGp.js";
import { t as prefersReducedMotion } from "./reduced-motion.C2u-BlND.js";
import { n as syncQuantitySteps } from "./quantity-steps.CtOdopJy.js";
import { n as showToast } from "./toast.D_C2ZvsI.js";
// frontend/entrypoints/cart.js
/**
* Carrello: <cart-items> (pagina e cassetto), <cart-discount>, <cart-attributes>, <cart-drawer>.
* Markup: sections/main-cart.liquid, sections/cart-drawer.liquid, snippets/cart-*.liquid. Senza JS tutto
* funziona con il form verso routes.cart_url. Le chiamate passano da scripts/cart-api.js.
* Il cassetto è un <dialog> nativo; Shopify.actions.openCart è configurata in scripts/standard-events.js.
*/
var QUANTITY_DEBOUNCE_MS = 400;
var NOTE_DEBOUNCE_MS = 600;
var PROGRESS_SPRING = {
	type: spring,
	visualDuration: .6,
	bounce: 0
};
/** Annunciato insieme all'esito di una modifica. */
function freeShippingText() {
	return document.querySelector("[data-free-shipping-text]")?.textContent.trim().replace(/\s+/g, " ") ?? "";
}
var CartItems = class extends HTMLElement {
	connectedCallback() {
		this.timers = /* @__PURE__ */ new Map();
		this.onChange = this.onChange.bind(this);
		this.onClick = this.onClick.bind(this);
		this.onInput = this.onInput.bind(this);
		this.onSectionsRendered = this.onSectionsRendered.bind(this);
		this.addEventListener("change", this.onChange);
		this.addEventListener("click", this.onClick);
		this.addEventListener("input", this.onInput);
		document.addEventListener("cart:sections-rendered", this.onSectionsRendered);
		this.shippingProgress = this.currentShippingProgress();
	}
	disconnectedCallback() {
		this.removeEventListener("change", this.onChange);
		this.removeEventListener("click", this.onClick);
		this.removeEventListener("input", this.onInput);
		document.removeEventListener("cart:sections-rendered", this.onSectionsRendered);
		this.timers.forEach(clearTimeout);
	}
	currentShippingProgress() {
		const bar = this.querySelector("[data-free-shipping]");
		return bar ? Number(bar.dataset.progress) : 0;
	}
	/** La barra arriva già col valore nuovo: si anima dal precedente prima che il browser la disegni. */
	onSectionsRendered() {
		const from = this.shippingProgress;
		const to = this.currentShippingProgress();
		this.shippingProgress = to;
		const bar = this.querySelector("[data-free-shipping]");
		if (!bar || from === to || prefersReducedMotion()) return;
		animateMini(bar.querySelector("[data-free-shipping-fill]"), { translate: [`${from - 100}%`, `${to - 100}%`] }, PROGRESS_SPRING);
		if (to === 100) animateMini(bar.querySelector("[data-free-shipping-icon]"), {
			scale: [.5, 1],
			opacity: [0, 1]
		}, {
			duration: .3,
			delay: .3,
			ease: [
				.22,
				1,
				.36,
				1
			]
		});
	}
	onChange(event) {
		const input = event.target.closest("[data-quantity-input]");
		if (!input) return;
		const line = input.closest("[data-line]");
		clearTimeout(this.timers.get(line.dataset.key));
		this.timers.set(line.dataset.key, setTimeout(() => this.updateLine(line, Math.max(0, Number(input.value) || 0)), QUANTITY_DEBOUNCE_MS));
	}
	onInput(event) {
		const quantity = event.target.closest("[data-quantity-input]");
		if (quantity) {
			syncQuantitySteps(quantity.closest("[data-quantity]"));
			return;
		}
		const note = event.target.closest("[data-cart-note]");
		if (!note) return;
		clearTimeout(this.timers.get("note"));
		this.timers.set("note", setTimeout(() => withCartEvent({
			target: this,
			eventClass: "CartNoteUpdateEvent",
			payload: {
				context: this.eventContext,
				note: note.value
			},
			run: () => postCart("update", { note: note.value })
		}).catch(() => showToast(note.dataset.errorMessage, { tone: "error" })), NOTE_DEBOUNCE_MS));
	}
	get eventContext() {
		return this.closest("dialog") ? "dialog" : "cart";
	}
	onClick(event) {
		const remove = event.target.closest("[data-cart-remove]");
		if (remove) {
			event.preventDefault();
			this.updateLine(remove.closest("[data-line]"), 0);
			return;
		}
		const step = event.target.closest("button[data-quantity-step]");
		if (step && step.getAttribute("aria-disabled") !== "true") {
			const box = step.closest("[data-quantity]");
			const input = box.querySelector("[data-quantity-input]");
			if (step.dataset.quantityStep === "up") input.stepUp();
			else input.stepDown();
			input.dispatchEvent(new Event("change", { bubbles: true }));
			syncQuantitySteps(box);
		}
	}
	async updateLine(line, quantity) {
		const errorBox = line.querySelector("[data-line-error]");
		errorBox.hidden = true;
		line.setAttribute("aria-busy", "true");
		line.classList.add("opacity-50", "pointer-events-none");
		const collapsing = quantity === 0 ? this.collapse(line) : null;
		try {
			const data = await withCartEvent({
				target: this,
				eventClass: "CartLinesUpdateEvent",
				payload: {
					action: quantity === 0 ? "remove" : "update",
					context: this.eventContext,
					lines: [{
						id: line.dataset.key,
						quantity
					}]
				},
				run: () => postCart("change", {
					id: line.dataset.key,
					quantity
				})
			});
			await collapsing;
			renderCartSections(data.sections);
			announceCartStatus(`${document.querySelector("[data-cart-status]")?.dataset.updated ?? ""} ${freeShippingText()}`.trim());
			document.dispatchEvent(new CustomEvent("cart:updated", { detail: data }));
		} catch (error) {
			await collapsing;
			await refreshCartSections().catch(() => {});
			const box = (document.getElementById(line.id) ?? line).querySelector("[data-line-error]");
			if (box) {
				box.textContent = error.message;
				box.hidden = false;
			}
		} finally {
			line.removeAttribute("aria-busy");
			line.classList.remove("opacity-50", "pointer-events-none");
		}
	}
	collapse(line) {
		if (prefersReducedMotion()) return Promise.resolve();
		const height = line.getBoundingClientRect().height;
		line.style.overflow = "hidden";
		return animateMini(line, {
			height: [`${height}px`, "0px"],
			opacity: [1, 0],
			paddingTop: "0px",
			paddingBottom: "0px"
		}, {
			duration: .3,
			ease: [
				.4,
				0,
				.2,
				1
			]
		});
	}
};
/**
* Codici sconto: `discount` è l'elenco completo (sostituisce i presenti). Un codice non applicabile non è un errore
* della richiesta (applicable: false): si toglie subito, senza evento (non è una scelta del cliente).
* <cart-items> viene ri-renderizzato: messaggio e focus vanno al nuovo componente, ritrovato con l'id del campo.
*/
var CartDiscount = class extends HTMLElement {
	connectedCallback() {
		this.onClick = this.onClick.bind(this);
		this.onKeyDown = this.onKeyDown.bind(this);
		this.addEventListener("click", this.onClick);
		this.addEventListener("keydown", this.onKeyDown);
	}
	disconnectedCallback() {
		this.removeEventListener("click", this.onClick);
		this.removeEventListener("keydown", this.onKeyDown);
	}
	get codes() {
		try {
			return JSON.parse(this.dataset.codes || "[]");
		} catch {
			return [];
		}
	}
	get input() {
		return this.querySelector("[data-discount-input]");
	}
	message(name, code = "") {
		return (this.dataset[`message${name}`] ?? "").replace("[code]", code);
	}
	onKeyDown(event) {
		if (event.key === "Enter" && event.target.matches("[data-discount-input]")) {
			event.preventDefault();
			this.apply();
		}
	}
	onClick(event) {
		if (event.target.closest("[data-discount-apply]")) {
			this.apply();
			return;
		}
		const remove = event.target.closest("[data-discount-remove]");
		if (remove) {
			const code = remove.dataset.discountRemove;
			this.update(this.codes.filter((existing) => existing !== code), { announce: this.message("Removed", code) });
		}
	}
	apply() {
		const code = this.input?.value.trim() ?? "";
		if (!code) {
			this.showError(this.message("Empty"));
			return;
		}
		if (this.codes.some((existing) => existing.toLowerCase() === code.toLowerCase())) {
			this.showError(this.message("Duplicate", code));
			return;
		}
		this.update([...this.codes, code], { added: code });
	}
	/** `added`: codice appena inserito, da controllare. */
	async update(codes, { added = null, announce: message = "" } = {}) {
		if (this.getAttribute("aria-busy") === "true") return;
		const inputId = this.input?.id;
		this.setBusy(true);
		this.showError("");
		let error = "";
		try {
			let data = await withCartEvent({
				target: this,
				eventClass: "CartDiscountUpdateEvent",
				payload: { discountCodes: codes.map((code) => ({ code })) },
				run: () => postCart("update", { discount: codes.join(",") })
			});
			if (added) {
				const entry = data.discount_codes?.find((item) => item.code.toLowerCase() === added.toLowerCase());
				if (!entry?.applicable) {
					error = this.message("Invalid", added);
					data = await postCart("update", { discount: codes.filter((code) => code !== added).join(",") });
				} else message = this.message("Applied", entry.code);
			}
			renderCartSections(data.sections);
			document.dispatchEvent(new CustomEvent("cart:updated", { detail: data }));
		} catch {
			error = this.message("Error");
			this.setBusy(false);
		}
		const current = inputId && document.getElementById(inputId)?.closest("cart-discount") || this;
		if (error) {
			if (added && current.input) current.input.value = added;
			current.showError(error);
			current.input?.focus();
		} else if (message) {
			showToast(message);
			announceCartStatus(freeShippingText());
			current.input?.focus();
		}
	}
	setBusy(busy) {
		const button = this.querySelector("[data-discount-apply]");
		const label = this.querySelector("[data-discount-label]");
		this.setAttribute("aria-busy", String(busy));
		if (!button || !label) return;
		button.setAttribute("aria-busy", String(busy));
		button.disabled = busy;
		this.idleLabel ??= label.textContent;
		label.textContent = busy ? this.dataset.labelBusy : this.idleLabel;
	}
	showError(text) {
		const box = this.querySelector("[data-discount-error]");
		if (box) box.textContent = text;
		if (text) this.input?.setAttribute("aria-invalid", "true");
		else this.input?.removeAttribute("aria-invalid");
		const details = this.querySelector("details");
		if (text && details) details.open = true;
	}
};
/**
* Attributi: salvati senza ricaricare le section, per non perdere il cursore. La richiesta manda solo i campi del
* tema (Shopify unisce gli altri), l'evento vuole l'elenco completo, attributi delle app compresi.
*/
var CartAttributes = class extends HTMLElement {
	connectedCallback() {
		this.onChange = this.onChange.bind(this);
		this.onInput = this.onInput.bind(this);
		this.addEventListener("change", this.onChange);
		this.addEventListener("input", this.onInput);
	}
	disconnectedCallback() {
		this.removeEventListener("change", this.onChange);
		this.removeEventListener("input", this.onInput);
		if (this.timer) this.enqueueSave();
	}
	get savedValues() {
		try {
			return JSON.parse(this.dataset.attributes || "{}");
		} catch {
			return {};
		}
	}
	get fields() {
		return this.querySelectorAll("[data-attribute]");
	}
	/** Senza confezione spuntata il messaggio non vale, anche se il testo resta nel campo. */
	collect() {
		const values = {};
		this.fields.forEach((field) => {
			if (field.type === "checkbox") values[field.dataset.attribute] = field.checked ? field.value : "";
			else values[field.dataset.attribute] = field.value.trim();
		});
		const wrap = this.querySelector("[data-attribute-wrap]");
		const message = this.querySelector("[data-attribute-message]");
		if (wrap && !wrap.checked && message) values[message.dataset.attribute] = "";
		return values;
	}
	onInput(event) {
		if (!event.target.matches("[data-attribute-message]")) return;
		this.setStatus("");
		clearTimeout(this.timer);
		this.timer = setTimeout(() => this.enqueueSave(), NOTE_DEBOUNCE_MS);
	}
	onChange(event) {
		if (event.target.matches("[data-attribute]")) this.enqueueSave();
	}
	/** Una richiesta alla volta: due modifiche ravvicinate non arrivano in ordine inverso. */
	enqueueSave() {
		clearTimeout(this.timer);
		this.timer = null;
		this.queue = (this.queue ?? Promise.resolve()).then(() => this.save());
	}
	async save() {
		const dateField = this.querySelector("[data-attribute-date]");
		const dateIsInvalid = dateField && !dateField.validity.valid;
		if (dateIsInvalid) dateField.setAttribute("aria-invalid", "true");
		else dateField?.removeAttribute("aria-invalid");
		if (dateIsInvalid) {
			this.setStatus("");
			this.showError(this.dataset.dateError);
			return;
		}
		const values = this.collect();
		const saved = this.savedValues;
		this.showError("");
		if (Object.entries(values).every(([key, value]) => (saved[key] ?? "") === value)) return;
		const next = Object.fromEntries(Object.entries({
			...saved,
			...values
		}).filter(([, value]) => value !== ""));
		this.setStatus(this.dataset.saving);
		try {
			await withCartEvent({
				target: this.isConnected ? this : document,
				eventClass: "CartAttributesUpdateEvent",
				payload: {
					context: this.closest("dialog") ? "dialog" : "cart",
					attributes: Object.entries(next).map(([key, value]) => ({
						key,
						value
					}))
				},
				run: () => postCart("update", { attributes: values })
			});
			this.dataset.attributes = JSON.stringify(next);
			this.setStatus(this.dataset.saved);
			document.querySelectorAll("cart-attributes").forEach((other) => {
				if (other !== this) other.applyValues(next);
			});
		} catch {
			this.applyValues(saved, { keepText: true });
			this.setStatus("");
			this.showError(this.dataset.error);
		}
	}
	applyValues(values, { keepText = false } = {}) {
		if (!keepText) this.dataset.attributes = JSON.stringify(values);
		this.fields.forEach((field) => {
			const value = values[field.dataset.attribute] ?? "";
			if (field.type === "checkbox") field.checked = value !== "";
			else if (!keepText || field.type !== "textarea") field.value = value;
		});
	}
	setStatus(text) {
		const status = this.querySelector("[data-attributes-status]");
		if (status) status.textContent = text;
	}
	showError(text) {
		const box = this.querySelector("[data-attributes-error]");
		if (box) box.textContent = text;
	}
};
var CartDrawer = class extends HTMLElement {
	connectedCallback() {
		this.dialog = this.querySelector("dialog");
		this.onDocumentClick = this.onDocumentClick.bind(this);
		this.open = this.open.bind(this);
		document.addEventListener("click", this.onDocumentClick);
		document.addEventListener("cart:item-added", this.open);
		this.onPageHide = () => this.close();
		window.addEventListener("pagehide", this.onPageHide);
	}
	disconnectedCallback() {
		document.removeEventListener("click", this.onDocumentClick);
		document.removeEventListener("cart:item-added", this.open);
		window.removeEventListener("pagehide", this.onPageHide);
	}
	open() {
		if (!this.dialog.open) this.dialog.showModal();
	}
	close() {
		this.dialog.close();
	}
	onDocumentClick(event) {
		if (event.target.closest("[data-cart-drawer-close]")) {
			this.close();
			return;
		}
		if (event.target.closest("[data-header-cart]") && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
			event.preventDefault();
			this.open();
		}
	}
};
if (!customElements.get("cart-items")) customElements.define("cart-items", CartItems);
if (!customElements.get("cart-drawer")) customElements.define("cart-drawer", CartDrawer);
if (!customElements.get("cart-discount")) customElements.define("cart-discount", CartDiscount);
if (!customElements.get("cart-attributes")) customElements.define("cart-attributes", CartAttributes);

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY2FydC5DQjB3T1M1VC5qcyIsIm5hbWVzIjpbImFuaW1hdGUiXSwic291cmNlcyI6WyIuLi9mcm9udGVuZC9lbnRyeXBvaW50cy9jYXJ0LmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxuICogQ2FycmVsbG86IDxjYXJ0LWl0ZW1zPiAocGFnaW5hIGUgY2Fzc2V0dG8pLCA8Y2FydC1kaXNjb3VudD4sIDxjYXJ0LWF0dHJpYnV0ZXM+LCA8Y2FydC1kcmF3ZXI+LlxuICogTWFya3VwOiBzZWN0aW9ucy9tYWluLWNhcnQubGlxdWlkLCBzZWN0aW9ucy9jYXJ0LWRyYXdlci5saXF1aWQsIHNuaXBwZXRzL2NhcnQtKi5saXF1aWQuIFNlbnphIEpTIHR1dHRvXG4gKiBmdW56aW9uYSBjb24gaWwgZm9ybSB2ZXJzbyByb3V0ZXMuY2FydF91cmwuIExlIGNoaWFtYXRlIHBhc3Nhbm8gZGEgc2NyaXB0cy9jYXJ0LWFwaS5qcy5cbiAqIElsIGNhc3NldHRvIMOoIHVuIDxkaWFsb2c+IG5hdGl2bzsgU2hvcGlmeS5hY3Rpb25zLm9wZW5DYXJ0IMOoIGNvbmZpZ3VyYXRhIGluIHNjcmlwdHMvc3RhbmRhcmQtZXZlbnRzLmpzLlxuICovXG5cbmltcG9ydCB7IGFuaW1hdGUgfSBmcm9tICdtb3Rpb24vbWluaSc7XG5pbXBvcnQgeyBzcHJpbmcgfSBmcm9tICdtb3Rpb24nO1xuaW1wb3J0IHtcbiAgYW5ub3VuY2VDYXJ0U3RhdHVzIGFzIGFubm91bmNlLFxuICBwb3N0Q2FydCxcbiAgcmVmcmVzaENhcnRTZWN0aW9ucyxcbiAgcmVuZGVyQ2FydFNlY3Rpb25zLFxufSBmcm9tICcuLi9zY3JpcHRzL2NhcnQtYXBpLmpzJztcbmltcG9ydCB7IHByZWZlcnNSZWR1Y2VkTW90aW9uIH0gZnJvbSAnLi4vc2NyaXB0cy9yZWR1Y2VkLW1vdGlvbi5qcyc7XG5pbXBvcnQgeyBzeW5jUXVhbnRpdHlTdGVwcyB9IGZyb20gJy4uL3NjcmlwdHMvcXVhbnRpdHktc3RlcHMuanMnO1xuaW1wb3J0IHsgd2l0aENhcnRFdmVudCB9IGZyb20gJy4uL3NjcmlwdHMvc3RhbmRhcmQtZXZlbnRzLmpzJztcbmltcG9ydCB7IHNob3dUb2FzdCB9IGZyb20gJy4uL3NjcmlwdHMvdG9hc3QuanMnO1xuXG5jb25zdCBRVUFOVElUWV9ERUJPVU5DRV9NUyA9IDQwMDtcbmNvbnN0IE5PVEVfREVCT1VOQ0VfTVMgPSA2MDA7XG4vLyBTZW56YSByaW1iYWx6bzogYSBmaW5lIGJhcnJhIHNjb3ByaXJlYmJlIHVuIHRyYXR0byB2dW90byBhIHNpbmlzdHJhXG5jb25zdCBQUk9HUkVTU19TUFJJTkcgPSB7IHR5cGU6IHNwcmluZywgdmlzdWFsRHVyYXRpb246IDAuNiwgYm91bmNlOiAwIH07XG5cbi8qKiBBbm51bmNpYXRvIGluc2llbWUgYWxsJ2VzaXRvIGRpIHVuYSBtb2RpZmljYS4gKi9cbmZ1bmN0aW9uIGZyZWVTaGlwcGluZ1RleHQoKSB7XG4gIHJldHVybiBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1mcmVlLXNoaXBwaW5nLXRleHRdJyk/LnRleHRDb250ZW50LnRyaW0oKS5yZXBsYWNlKC9cXHMrL2csICcgJykgPz8gJyc7XG59XG5cbmNsYXNzIENhcnRJdGVtcyBleHRlbmRzIEhUTUxFbGVtZW50IHtcbiAgY29ubmVjdGVkQ2FsbGJhY2soKSB7XG4gICAgdGhpcy50aW1lcnMgPSBuZXcgTWFwKCk7XG4gICAgdGhpcy5vbkNoYW5nZSA9IHRoaXMub25DaGFuZ2UuYmluZCh0aGlzKTtcbiAgICB0aGlzLm9uQ2xpY2sgPSB0aGlzLm9uQ2xpY2suYmluZCh0aGlzKTtcbiAgICB0aGlzLm9uSW5wdXQgPSB0aGlzLm9uSW5wdXQuYmluZCh0aGlzKTtcbiAgICB0aGlzLm9uU2VjdGlvbnNSZW5kZXJlZCA9IHRoaXMub25TZWN0aW9uc1JlbmRlcmVkLmJpbmQodGhpcyk7XG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCB0aGlzLm9uQ2hhbmdlKTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5vbkNsaWNrKTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgdGhpcy5vbklucHV0KTtcbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdjYXJ0OnNlY3Rpb25zLXJlbmRlcmVkJywgdGhpcy5vblNlY3Rpb25zUmVuZGVyZWQpO1xuICAgIHRoaXMuc2hpcHBpbmdQcm9ncmVzcyA9IHRoaXMuY3VycmVudFNoaXBwaW5nUHJvZ3Jlc3MoKTtcbiAgfVxuXG4gIGRpc2Nvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMucmVtb3ZlRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgdGhpcy5vbkNoYW5nZSk7XG4gICAgdGhpcy5yZW1vdmVFdmVudExpc3RlbmVyKCdjbGljaycsIHRoaXMub25DbGljayk7XG4gICAgdGhpcy5yZW1vdmVFdmVudExpc3RlbmVyKCdpbnB1dCcsIHRoaXMub25JbnB1dCk7XG4gICAgZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcignY2FydDpzZWN0aW9ucy1yZW5kZXJlZCcsIHRoaXMub25TZWN0aW9uc1JlbmRlcmVkKTtcbiAgICB0aGlzLnRpbWVycy5mb3JFYWNoKGNsZWFyVGltZW91dCk7XG4gIH1cblxuICBjdXJyZW50U2hpcHBpbmdQcm9ncmVzcygpIHtcbiAgICBjb25zdCBiYXIgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZyZWUtc2hpcHBpbmddJyk7XG4gICAgcmV0dXJuIGJhciA/IE51bWJlcihiYXIuZGF0YXNldC5wcm9ncmVzcykgOiAwO1xuICB9XG5cbiAgLyoqIExhIGJhcnJhIGFycml2YSBnacOgIGNvbCB2YWxvcmUgbnVvdm86IHNpIGFuaW1hIGRhbCBwcmVjZWRlbnRlIHByaW1hIGNoZSBpbCBicm93c2VyIGxhIGRpc2VnbmkuICovXG4gIG9uU2VjdGlvbnNSZW5kZXJlZCgpIHtcbiAgICBjb25zdCBmcm9tID0gdGhpcy5zaGlwcGluZ1Byb2dyZXNzO1xuICAgIGNvbnN0IHRvID0gdGhpcy5jdXJyZW50U2hpcHBpbmdQcm9ncmVzcygpO1xuICAgIHRoaXMuc2hpcHBpbmdQcm9ncmVzcyA9IHRvO1xuXG4gICAgY29uc3QgYmFyID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1mcmVlLXNoaXBwaW5nXScpO1xuICAgIGlmICghYmFyIHx8IGZyb20gPT09IHRvIHx8IHByZWZlcnNSZWR1Y2VkTW90aW9uKCkpIHJldHVybjtcblxuICAgIGFuaW1hdGUoYmFyLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZyZWUtc2hpcHBpbmctZmlsbF0nKSwgeyB0cmFuc2xhdGU6IFtgJHtmcm9tIC0gMTAwfSVgLCBgJHt0byAtIDEwMH0lYF0gfSwgUFJPR1JFU1NfU1BSSU5HKTtcbiAgICBpZiAodG8gPT09IDEwMCkge1xuICAgICAgYW5pbWF0ZShiYXIucXVlcnlTZWxlY3RvcignW2RhdGEtZnJlZS1zaGlwcGluZy1pY29uXScpLCB7IHNjYWxlOiBbMC41LCAxXSwgb3BhY2l0eTogWzAsIDFdIH0sIHsgZHVyYXRpb246IDAuMywgZGVsYXk6IDAuMywgZWFzZTogWzAuMjIsIDEsIDAuMzYsIDFdIH0pO1xuICAgIH1cbiAgfVxuXG4gIG9uQ2hhbmdlKGV2ZW50KSB7XG4gICAgY29uc3QgaW5wdXQgPSBldmVudC50YXJnZXQuY2xvc2VzdCgnW2RhdGEtcXVhbnRpdHktaW5wdXRdJyk7XG4gICAgaWYgKCFpbnB1dCkgcmV0dXJuO1xuICAgIGNvbnN0IGxpbmUgPSBpbnB1dC5jbG9zZXN0KCdbZGF0YS1saW5lXScpO1xuICAgIGNsZWFyVGltZW91dCh0aGlzLnRpbWVycy5nZXQobGluZS5kYXRhc2V0LmtleSkpO1xuICAgIHRoaXMudGltZXJzLnNldChcbiAgICAgIGxpbmUuZGF0YXNldC5rZXksXG4gICAgICBzZXRUaW1lb3V0KCgpID0+IHRoaXMudXBkYXRlTGluZShsaW5lLCBNYXRoLm1heCgwLCBOdW1iZXIoaW5wdXQudmFsdWUpIHx8IDApKSwgUVVBTlRJVFlfREVCT1VOQ0VfTVMpLFxuICAgICk7XG4gIH1cblxuICBvbklucHV0KGV2ZW50KSB7XG4gICAgY29uc3QgcXVhbnRpdHkgPSBldmVudC50YXJnZXQuY2xvc2VzdCgnW2RhdGEtcXVhbnRpdHktaW5wdXRdJyk7XG4gICAgaWYgKHF1YW50aXR5KSB7XG4gICAgICBzeW5jUXVhbnRpdHlTdGVwcyhxdWFudGl0eS5jbG9zZXN0KCdbZGF0YS1xdWFudGl0eV0nKSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgbm90ZSA9IGV2ZW50LnRhcmdldC5jbG9zZXN0KCdbZGF0YS1jYXJ0LW5vdGVdJyk7XG4gICAgaWYgKCFub3RlKSByZXR1cm47XG4gICAgY2xlYXJUaW1lb3V0KHRoaXMudGltZXJzLmdldCgnbm90ZScpKTtcbiAgICB0aGlzLnRpbWVycy5zZXQoXG4gICAgICAnbm90ZScsXG4gICAgICBzZXRUaW1lb3V0KFxuICAgICAgICAoKSA9PlxuICAgICAgICAgIHdpdGhDYXJ0RXZlbnQoe1xuICAgICAgICAgICAgdGFyZ2V0OiB0aGlzLFxuICAgICAgICAgICAgZXZlbnRDbGFzczogJ0NhcnROb3RlVXBkYXRlRXZlbnQnLFxuICAgICAgICAgICAgcGF5bG9hZDogeyBjb250ZXh0OiB0aGlzLmV2ZW50Q29udGV4dCwgbm90ZTogbm90ZS52YWx1ZSB9LFxuICAgICAgICAgICAgcnVuOiAoKSA9PiBwb3N0Q2FydCgndXBkYXRlJywgeyBub3RlOiBub3RlLnZhbHVlIH0pLFxuICAgICAgICAgIH0pLmNhdGNoKCgpID0+IHNob3dUb2FzdChub3RlLmRhdGFzZXQuZXJyb3JNZXNzYWdlLCB7IHRvbmU6ICdlcnJvcicgfSkpLFxuICAgICAgICBOT1RFX0RFQk9VTkNFX01TLFxuICAgICAgKSxcbiAgICApO1xuICB9XG5cbiAgZ2V0IGV2ZW50Q29udGV4dCgpIHtcbiAgICByZXR1cm4gdGhpcy5jbG9zZXN0KCdkaWFsb2cnKSA/ICdkaWFsb2cnIDogJ2NhcnQnO1xuICB9XG5cbiAgb25DbGljayhldmVudCkge1xuICAgIGNvbnN0IHJlbW92ZSA9IGV2ZW50LnRhcmdldC5jbG9zZXN0KCdbZGF0YS1jYXJ0LXJlbW92ZV0nKTtcbiAgICBpZiAocmVtb3ZlKSB7XG4gICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy51cGRhdGVMaW5lKHJlbW92ZS5jbG9zZXN0KCdbZGF0YS1saW5lXScpLCAwKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBzdGVwID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ2J1dHRvbltkYXRhLXF1YW50aXR5LXN0ZXBdJyk7XG4gICAgaWYgKHN0ZXAgJiYgc3RlcC5nZXRBdHRyaWJ1dGUoJ2FyaWEtZGlzYWJsZWQnKSAhPT0gJ3RydWUnKSB7XG4gICAgICBjb25zdCBib3ggPSBzdGVwLmNsb3Nlc3QoJ1tkYXRhLXF1YW50aXR5XScpO1xuICAgICAgY29uc3QgaW5wdXQgPSBib3gucXVlcnlTZWxlY3RvcignW2RhdGEtcXVhbnRpdHktaW5wdXRdJyk7XG4gICAgICBpZiAoc3RlcC5kYXRhc2V0LnF1YW50aXR5U3RlcCA9PT0gJ3VwJykgaW5wdXQuc3RlcFVwKCk7XG4gICAgICBlbHNlIGlucHV0LnN0ZXBEb3duKCk7XG4gICAgICBpbnB1dC5kaXNwYXRjaEV2ZW50KG5ldyBFdmVudCgnY2hhbmdlJywgeyBidWJibGVzOiB0cnVlIH0pKTtcbiAgICAgIC8vIFN1Yml0bzogaWwgZGVib3VuY2UgbGFzY2VyZWJiZSBpbCBwdWxzYW50ZSBhdHRpdm8gb2x0cmUgaWwgbGltaXRlXG4gICAgICBzeW5jUXVhbnRpdHlTdGVwcyhib3gpO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIHVwZGF0ZUxpbmUobGluZSwgcXVhbnRpdHkpIHtcbiAgICBjb25zdCBlcnJvckJveCA9IGxpbmUucXVlcnlTZWxlY3RvcignW2RhdGEtbGluZS1lcnJvcl0nKTtcbiAgICBlcnJvckJveC5oaWRkZW4gPSB0cnVlO1xuICAgIGxpbmUuc2V0QXR0cmlidXRlKCdhcmlhLWJ1c3knLCAndHJ1ZScpO1xuICAgIGxpbmUuY2xhc3NMaXN0LmFkZCgnb3BhY2l0eS01MCcsICdwb2ludGVyLWV2ZW50cy1ub25lJyk7XG5cbiAgICBjb25zdCBjb2xsYXBzaW5nID0gcXVhbnRpdHkgPT09IDAgPyB0aGlzLmNvbGxhcHNlKGxpbmUpIDogbnVsbDtcblxuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgd2l0aENhcnRFdmVudCh7XG4gICAgICAgIHRhcmdldDogdGhpcyxcbiAgICAgICAgZXZlbnRDbGFzczogJ0NhcnRMaW5lc1VwZGF0ZUV2ZW50JyxcbiAgICAgICAgcGF5bG9hZDoge1xuICAgICAgICAgIGFjdGlvbjogcXVhbnRpdHkgPT09IDAgPyAncmVtb3ZlJyA6ICd1cGRhdGUnLFxuICAgICAgICAgIGNvbnRleHQ6IHRoaXMuZXZlbnRDb250ZXh0LFxuICAgICAgICAgIGxpbmVzOiBbeyBpZDogbGluZS5kYXRhc2V0LmtleSwgcXVhbnRpdHkgfV0sXG4gICAgICAgIH0sXG4gICAgICAgIHJ1bjogKCkgPT4gcG9zdENhcnQoJ2NoYW5nZScsIHsgaWQ6IGxpbmUuZGF0YXNldC5rZXksIHF1YW50aXR5IH0pLFxuICAgICAgfSk7XG4gICAgICBhd2FpdCBjb2xsYXBzaW5nO1xuICAgICAgcmVuZGVyQ2FydFNlY3Rpb25zKGRhdGEuc2VjdGlvbnMpO1xuICAgICAgYW5ub3VuY2UoYCR7ZG9jdW1lbnQucXVlcnlTZWxlY3RvcignW2RhdGEtY2FydC1zdGF0dXNdJyk/LmRhdGFzZXQudXBkYXRlZCA/PyAnJ30gJHtmcmVlU2hpcHBpbmdUZXh0KCl9YC50cmltKCkpO1xuICAgICAgZG9jdW1lbnQuZGlzcGF0Y2hFdmVudChuZXcgQ3VzdG9tRXZlbnQoJ2NhcnQ6dXBkYXRlZCcsIHsgZGV0YWlsOiBkYXRhIH0pKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgYXdhaXQgY29sbGFwc2luZztcbiAgICAgIC8vIFN0YXRvIHJlYWxlIGRlbCBjYXJyZWxsbyBwcmltYSBkZWxsJ2Vycm9yZTogbGEgcmlnYSBwdcOyIGVzc2VyZSBzdGF0YSBjaGl1c2FcbiAgICAgIGF3YWl0IHJlZnJlc2hDYXJ0U2VjdGlvbnMoKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgICBjb25zdCByZXN0b3JlZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGxpbmUuaWQpID8/IGxpbmU7XG4gICAgICBjb25zdCBib3ggPSByZXN0b3JlZC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1saW5lLWVycm9yXScpO1xuICAgICAgaWYgKGJveCkge1xuICAgICAgICBib3gudGV4dENvbnRlbnQgPSBlcnJvci5tZXNzYWdlO1xuICAgICAgICBib3guaGlkZGVuID0gZmFsc2U7XG4gICAgICB9XG4gICAgfSBmaW5hbGx5IHtcbiAgICAgIGxpbmUucmVtb3ZlQXR0cmlidXRlKCdhcmlhLWJ1c3knKTtcbiAgICAgIGxpbmUuY2xhc3NMaXN0LnJlbW92ZSgnb3BhY2l0eS01MCcsICdwb2ludGVyLWV2ZW50cy1ub25lJyk7XG4gICAgfVxuICB9XG5cbiAgY29sbGFwc2UobGluZSkge1xuICAgIGlmIChwcmVmZXJzUmVkdWNlZE1vdGlvbigpKSByZXR1cm4gUHJvbWlzZS5yZXNvbHZlKCk7XG4gICAgY29uc3QgaGVpZ2h0ID0gbGluZS5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKS5oZWlnaHQ7XG4gICAgbGluZS5zdHlsZS5vdmVyZmxvdyA9ICdoaWRkZW4nO1xuICAgIHJldHVybiBhbmltYXRlKFxuICAgICAgbGluZSxcbiAgICAgIHsgaGVpZ2h0OiBbYCR7aGVpZ2h0fXB4YCwgJzBweCddLCBvcGFjaXR5OiBbMSwgMF0sIHBhZGRpbmdUb3A6ICcwcHgnLCBwYWRkaW5nQm90dG9tOiAnMHB4JyB9LFxuICAgICAgeyBkdXJhdGlvbjogMC4zLCBlYXNlOiBbMC40LCAwLCAwLjIsIDFdIH0sXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIENvZGljaSBzY29udG86IGBkaXNjb3VudGAgw6ggbCdlbGVuY28gY29tcGxldG8gKHNvc3RpdHVpc2NlIGkgcHJlc2VudGkpLiBVbiBjb2RpY2Ugbm9uIGFwcGxpY2FiaWxlIG5vbiDDqCB1biBlcnJvcmVcbiAqIGRlbGxhIHJpY2hpZXN0YSAoYXBwbGljYWJsZTogZmFsc2UpOiBzaSB0b2dsaWUgc3ViaXRvLCBzZW56YSBldmVudG8gKG5vbiDDqCB1bmEgc2NlbHRhIGRlbCBjbGllbnRlKS5cbiAqIDxjYXJ0LWl0ZW1zPiB2aWVuZSByaS1yZW5kZXJpenphdG86IG1lc3NhZ2dpbyBlIGZvY3VzIHZhbm5vIGFsIG51b3ZvIGNvbXBvbmVudGUsIHJpdHJvdmF0byBjb24gbCdpZCBkZWwgY2FtcG8uXG4gKi9cbmNsYXNzIENhcnREaXNjb3VudCBleHRlbmRzIEhUTUxFbGVtZW50IHtcbiAgY29ubmVjdGVkQ2FsbGJhY2soKSB7XG4gICAgdGhpcy5vbkNsaWNrID0gdGhpcy5vbkNsaWNrLmJpbmQodGhpcyk7XG4gICAgdGhpcy5vbktleURvd24gPSB0aGlzLm9uS2V5RG93bi5iaW5kKHRoaXMpO1xuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0aGlzLm9uQ2xpY2spO1xuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHRoaXMub25LZXlEb3duKTtcbiAgfVxuXG4gIGRpc2Nvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMucmVtb3ZlRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0aGlzLm9uQ2xpY2spO1xuICAgIHRoaXMucmVtb3ZlRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHRoaXMub25LZXlEb3duKTtcbiAgfVxuXG4gIGdldCBjb2RlcygpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIEpTT04ucGFyc2UodGhpcy5kYXRhc2V0LmNvZGVzIHx8ICdbXScpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIFtdO1xuICAgIH1cbiAgfVxuXG4gIGdldCBpbnB1dCgpIHtcbiAgICByZXR1cm4gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1kaXNjb3VudC1pbnB1dF0nKTtcbiAgfVxuXG4gIG1lc3NhZ2UobmFtZSwgY29kZSA9ICcnKSB7XG4gICAgcmV0dXJuICh0aGlzLmRhdGFzZXRbYG1lc3NhZ2Uke25hbWV9YF0gPz8gJycpLnJlcGxhY2UoJ1tjb2RlXScsIGNvZGUpO1xuICB9XG5cbiAgb25LZXlEb3duKGV2ZW50KSB7XG4gICAgaWYgKGV2ZW50LmtleSA9PT0gJ0VudGVyJyAmJiBldmVudC50YXJnZXQubWF0Y2hlcygnW2RhdGEtZGlzY291bnQtaW5wdXRdJykpIHtcbiAgICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLmFwcGx5KCk7XG4gICAgfVxuICB9XG5cbiAgb25DbGljayhldmVudCkge1xuICAgIGlmIChldmVudC50YXJnZXQuY2xvc2VzdCgnW2RhdGEtZGlzY291bnQtYXBwbHldJykpIHtcbiAgICAgIHRoaXMuYXBwbHkoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgcmVtb3ZlID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWRpc2NvdW50LXJlbW92ZV0nKTtcbiAgICBpZiAocmVtb3ZlKSB7XG4gICAgICBjb25zdCBjb2RlID0gcmVtb3ZlLmRhdGFzZXQuZGlzY291bnRSZW1vdmU7XG4gICAgICB0aGlzLnVwZGF0ZShcbiAgICAgICAgdGhpcy5jb2Rlcy5maWx0ZXIoKGV4aXN0aW5nKSA9PiBleGlzdGluZyAhPT0gY29kZSksXG4gICAgICAgIHsgYW5ub3VuY2U6IHRoaXMubWVzc2FnZSgnUmVtb3ZlZCcsIGNvZGUpIH0sXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIGFwcGx5KCkge1xuICAgIGNvbnN0IGNvZGUgPSB0aGlzLmlucHV0Py52YWx1ZS50cmltKCkgPz8gJyc7XG4gICAgaWYgKCFjb2RlKSB7XG4gICAgICB0aGlzLnNob3dFcnJvcih0aGlzLm1lc3NhZ2UoJ0VtcHR5JykpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5jb2Rlcy5zb21lKChleGlzdGluZykgPT4gZXhpc3RpbmcudG9Mb3dlckNhc2UoKSA9PT0gY29kZS50b0xvd2VyQ2FzZSgpKSkge1xuICAgICAgdGhpcy5zaG93RXJyb3IodGhpcy5tZXNzYWdlKCdEdXBsaWNhdGUnLCBjb2RlKSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMudXBkYXRlKFsuLi50aGlzLmNvZGVzLCBjb2RlXSwgeyBhZGRlZDogY29kZSB9KTtcbiAgfVxuXG4gIC8qKiBgYWRkZWRgOiBjb2RpY2UgYXBwZW5hIGluc2VyaXRvLCBkYSBjb250cm9sbGFyZS4gKi9cbiAgYXN5bmMgdXBkYXRlKGNvZGVzLCB7IGFkZGVkID0gbnVsbCwgYW5ub3VuY2U6IG1lc3NhZ2UgPSAnJyB9ID0ge30pIHtcbiAgICBpZiAodGhpcy5nZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScpID09PSAndHJ1ZScpIHJldHVybjtcbiAgICBjb25zdCBpbnB1dElkID0gdGhpcy5pbnB1dD8uaWQ7XG4gICAgdGhpcy5zZXRCdXN5KHRydWUpO1xuICAgIHRoaXMuc2hvd0Vycm9yKCcnKTtcblxuICAgIGxldCBlcnJvciA9ICcnO1xuICAgIHRyeSB7XG4gICAgICBsZXQgZGF0YSA9IGF3YWl0IHdpdGhDYXJ0RXZlbnQoe1xuICAgICAgICB0YXJnZXQ6IHRoaXMsXG4gICAgICAgIGV2ZW50Q2xhc3M6ICdDYXJ0RGlzY291bnRVcGRhdGVFdmVudCcsXG4gICAgICAgIHBheWxvYWQ6IHsgZGlzY291bnRDb2RlczogY29kZXMubWFwKChjb2RlKSA9PiAoeyBjb2RlIH0pKSB9LFxuICAgICAgICBydW46ICgpID0+IHBvc3RDYXJ0KCd1cGRhdGUnLCB7IGRpc2NvdW50OiBjb2Rlcy5qb2luKCcsJykgfSksXG4gICAgICB9KTtcblxuICAgICAgaWYgKGFkZGVkKSB7XG4gICAgICAgIGNvbnN0IGVudHJ5ID0gZGF0YS5kaXNjb3VudF9jb2Rlcz8uZmluZCgoaXRlbSkgPT4gaXRlbS5jb2RlLnRvTG93ZXJDYXNlKCkgPT09IGFkZGVkLnRvTG93ZXJDYXNlKCkpO1xuICAgICAgICBpZiAoIWVudHJ5Py5hcHBsaWNhYmxlKSB7XG4gICAgICAgICAgZXJyb3IgPSB0aGlzLm1lc3NhZ2UoJ0ludmFsaWQnLCBhZGRlZCk7XG4gICAgICAgICAgZGF0YSA9IGF3YWl0IHBvc3RDYXJ0KCd1cGRhdGUnLCB7IGRpc2NvdW50OiBjb2Rlcy5maWx0ZXIoKGNvZGUpID0+IGNvZGUgIT09IGFkZGVkKS5qb2luKCcsJykgfSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgbWVzc2FnZSA9IHRoaXMubWVzc2FnZSgnQXBwbGllZCcsIGVudHJ5LmNvZGUpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJlbmRlckNhcnRTZWN0aW9ucyhkYXRhLnNlY3Rpb25zKTtcbiAgICAgIGRvY3VtZW50LmRpc3BhdGNoRXZlbnQobmV3IEN1c3RvbUV2ZW50KCdjYXJ0OnVwZGF0ZWQnLCB7IGRldGFpbDogZGF0YSB9KSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICBlcnJvciA9IHRoaXMubWVzc2FnZSgnRXJyb3InKTtcbiAgICAgIHRoaXMuc2V0QnVzeShmYWxzZSk7XG4gICAgfVxuXG4gICAgY29uc3QgY3VycmVudCA9IChpbnB1dElkICYmIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlucHV0SWQpPy5jbG9zZXN0KCdjYXJ0LWRpc2NvdW50JykpIHx8IHRoaXM7XG4gICAgaWYgKGVycm9yKSB7XG4gICAgICBpZiAoYWRkZWQgJiYgY3VycmVudC5pbnB1dCkgY3VycmVudC5pbnB1dC52YWx1ZSA9IGFkZGVkO1xuICAgICAgY3VycmVudC5zaG93RXJyb3IoZXJyb3IpO1xuICAgICAgY3VycmVudC5pbnB1dD8uZm9jdXMoKTtcbiAgICB9IGVsc2UgaWYgKG1lc3NhZ2UpIHtcbiAgICAgIHNob3dUb2FzdChtZXNzYWdlKTtcbiAgICAgIGFubm91bmNlKGZyZWVTaGlwcGluZ1RleHQoKSk7XG4gICAgICBjdXJyZW50LmlucHV0Py5mb2N1cygpO1xuICAgIH1cbiAgfVxuXG4gIHNldEJ1c3koYnVzeSkge1xuICAgIGNvbnN0IGJ1dHRvbiA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZGlzY291bnQtYXBwbHldJyk7XG4gICAgY29uc3QgbGFiZWwgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWRpc2NvdW50LWxhYmVsXScpO1xuICAgIHRoaXMuc2V0QXR0cmlidXRlKCdhcmlhLWJ1c3knLCBTdHJpbmcoYnVzeSkpO1xuICAgIGlmICghYnV0dG9uIHx8ICFsYWJlbCkgcmV0dXJuO1xuICAgIGJ1dHRvbi5zZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScsIFN0cmluZyhidXN5KSk7XG4gICAgYnV0dG9uLmRpc2FibGVkID0gYnVzeTtcbiAgICB0aGlzLmlkbGVMYWJlbCA/Pz0gbGFiZWwudGV4dENvbnRlbnQ7XG4gICAgbGFiZWwudGV4dENvbnRlbnQgPSBidXN5ID8gdGhpcy5kYXRhc2V0LmxhYmVsQnVzeSA6IHRoaXMuaWRsZUxhYmVsO1xuICB9XG5cbiAgc2hvd0Vycm9yKHRleHQpIHtcbiAgICBjb25zdCBib3ggPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWRpc2NvdW50LWVycm9yXScpO1xuICAgIGlmIChib3gpIGJveC50ZXh0Q29udGVudCA9IHRleHQ7XG4gICAgaWYgKHRleHQpIHRoaXMuaW5wdXQ/LnNldEF0dHJpYnV0ZSgnYXJpYS1pbnZhbGlkJywgJ3RydWUnKTtcbiAgICBlbHNlIHRoaXMuaW5wdXQ/LnJlbW92ZUF0dHJpYnV0ZSgnYXJpYS1pbnZhbGlkJyk7XG4gICAgLy8gTmVsIGNhc3NldHRvIGlsIGNhbXBvIMOoIGluIHVuIDxkZXRhaWxzPjogY29uIHVuIGVycm9yZSBkZXZlIGVzc2VyZSB2aXNpYmlsZVxuICAgIGNvbnN0IGRldGFpbHMgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ2RldGFpbHMnKTtcbiAgICBpZiAodGV4dCAmJiBkZXRhaWxzKSBkZXRhaWxzLm9wZW4gPSB0cnVlO1xuICB9XG59XG5cbi8qKlxuICogQXR0cmlidXRpOiBzYWx2YXRpIHNlbnphIHJpY2FyaWNhcmUgbGUgc2VjdGlvbiwgcGVyIG5vbiBwZXJkZXJlIGlsIGN1cnNvcmUuIExhIHJpY2hpZXN0YSBtYW5kYSBzb2xvIGkgY2FtcGkgZGVsXG4gKiB0ZW1hIChTaG9waWZ5IHVuaXNjZSBnbGkgYWx0cmkpLCBsJ2V2ZW50byB2dW9sZSBsJ2VsZW5jbyBjb21wbGV0bywgYXR0cmlidXRpIGRlbGxlIGFwcCBjb21wcmVzaS5cbiAqL1xuY2xhc3MgQ2FydEF0dHJpYnV0ZXMgZXh0ZW5kcyBIVE1MRWxlbWVudCB7XG4gIGNvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMub25DaGFuZ2UgPSB0aGlzLm9uQ2hhbmdlLmJpbmQodGhpcyk7XG4gICAgdGhpcy5vbklucHV0ID0gdGhpcy5vbklucHV0LmJpbmQodGhpcyk7XG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCB0aGlzLm9uQ2hhbmdlKTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgdGhpcy5vbklucHV0KTtcbiAgfVxuXG4gIGRpc2Nvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMucmVtb3ZlRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgdGhpcy5vbkNoYW5nZSk7XG4gICAgdGhpcy5yZW1vdmVFdmVudExpc3RlbmVyKCdpbnB1dCcsIHRoaXMub25JbnB1dCk7XG4gICAgLy8gUmktcmVuZGVyaW5nIGR1cmFudGUgbGEgZGlnaXRhemlvbmU6IGlsIG1lc3NhZ2dpbyBpbiBzb3NwZXNvIHNpIHNhbHZhIGNvbXVucXVlXG4gICAgaWYgKHRoaXMudGltZXIpIHRoaXMuZW5xdWV1ZVNhdmUoKTtcbiAgfVxuXG4gIGdldCBzYXZlZFZhbHVlcygpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIEpTT04ucGFyc2UodGhpcy5kYXRhc2V0LmF0dHJpYnV0ZXMgfHwgJ3t9Jyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4ge307XG4gICAgfVxuICB9XG5cbiAgZ2V0IGZpZWxkcygpIHtcbiAgICByZXR1cm4gdGhpcy5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1hdHRyaWJ1dGVdJyk7XG4gIH1cblxuICAvKiogU2VuemEgY29uZmV6aW9uZSBzcHVudGF0YSBpbCBtZXNzYWdnaW8gbm9uIHZhbGUsIGFuY2hlIHNlIGlsIHRlc3RvIHJlc3RhIG5lbCBjYW1wby4gKi9cbiAgY29sbGVjdCgpIHtcbiAgICBjb25zdCB2YWx1ZXMgPSB7fTtcbiAgICB0aGlzLmZpZWxkcy5mb3JFYWNoKChmaWVsZCkgPT4ge1xuICAgICAgaWYgKGZpZWxkLnR5cGUgPT09ICdjaGVja2JveCcpIHZhbHVlc1tmaWVsZC5kYXRhc2V0LmF0dHJpYnV0ZV0gPSBmaWVsZC5jaGVja2VkID8gZmllbGQudmFsdWUgOiAnJztcbiAgICAgIGVsc2UgdmFsdWVzW2ZpZWxkLmRhdGFzZXQuYXR0cmlidXRlXSA9IGZpZWxkLnZhbHVlLnRyaW0oKTtcbiAgICB9KTtcbiAgICBjb25zdCB3cmFwID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1hdHRyaWJ1dGUtd3JhcF0nKTtcbiAgICBjb25zdCBtZXNzYWdlID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1hdHRyaWJ1dGUtbWVzc2FnZV0nKTtcbiAgICBpZiAod3JhcCAmJiAhd3JhcC5jaGVja2VkICYmIG1lc3NhZ2UpIHZhbHVlc1ttZXNzYWdlLmRhdGFzZXQuYXR0cmlidXRlXSA9ICcnO1xuICAgIHJldHVybiB2YWx1ZXM7XG4gIH1cblxuICBvbklucHV0KGV2ZW50KSB7XG4gICAgaWYgKCFldmVudC50YXJnZXQubWF0Y2hlcygnW2RhdGEtYXR0cmlidXRlLW1lc3NhZ2VdJykpIHJldHVybjtcbiAgICB0aGlzLnNldFN0YXR1cygnJyk7XG4gICAgY2xlYXJUaW1lb3V0KHRoaXMudGltZXIpO1xuICAgIHRoaXMudGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHRoaXMuZW5xdWV1ZVNhdmUoKSwgTk9URV9ERUJPVU5DRV9NUyk7XG4gIH1cblxuICBvbkNoYW5nZShldmVudCkge1xuICAgIGlmIChldmVudC50YXJnZXQubWF0Y2hlcygnW2RhdGEtYXR0cmlidXRlXScpKSB0aGlzLmVucXVldWVTYXZlKCk7XG4gIH1cblxuICAvKiogVW5hIHJpY2hpZXN0YSBhbGxhIHZvbHRhOiBkdWUgbW9kaWZpY2hlIHJhdnZpY2luYXRlIG5vbiBhcnJpdmFubyBpbiBvcmRpbmUgaW52ZXJzby4gKi9cbiAgZW5xdWV1ZVNhdmUoKSB7XG4gICAgY2xlYXJUaW1lb3V0KHRoaXMudGltZXIpO1xuICAgIHRoaXMudGltZXIgPSBudWxsO1xuICAgIHRoaXMucXVldWUgPSAodGhpcy5xdWV1ZSA/PyBQcm9taXNlLnJlc29sdmUoKSkudGhlbigoKSA9PiB0aGlzLnNhdmUoKSk7XG4gIH1cblxuICBhc3luYyBzYXZlKCkge1xuICAgIGNvbnN0IGRhdGVGaWVsZCA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtYXR0cmlidXRlLWRhdGVdJyk7XG4gICAgY29uc3QgZGF0ZUlzSW52YWxpZCA9IGRhdGVGaWVsZCAmJiAhZGF0ZUZpZWxkLnZhbGlkaXR5LnZhbGlkO1xuICAgIGlmIChkYXRlSXNJbnZhbGlkKSBkYXRlRmllbGQuc2V0QXR0cmlidXRlKCdhcmlhLWludmFsaWQnLCAndHJ1ZScpO1xuICAgIGVsc2UgZGF0ZUZpZWxkPy5yZW1vdmVBdHRyaWJ1dGUoJ2FyaWEtaW52YWxpZCcpO1xuICAgIGlmIChkYXRlSXNJbnZhbGlkKSB7XG4gICAgICB0aGlzLnNldFN0YXR1cygnJyk7XG4gICAgICB0aGlzLnNob3dFcnJvcih0aGlzLmRhdGFzZXQuZGF0ZUVycm9yKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCB2YWx1ZXMgPSB0aGlzLmNvbGxlY3QoKTtcbiAgICBjb25zdCBzYXZlZCA9IHRoaXMuc2F2ZWRWYWx1ZXM7XG4gICAgdGhpcy5zaG93RXJyb3IoJycpO1xuICAgIGlmIChPYmplY3QuZW50cmllcyh2YWx1ZXMpLmV2ZXJ5KChba2V5LCB2YWx1ZV0pID0+IChzYXZlZFtrZXldID8/ICcnKSA9PT0gdmFsdWUpKSByZXR1cm47XG5cbiAgICBjb25zdCBuZXh0ID0gT2JqZWN0LmZyb21FbnRyaWVzKE9iamVjdC5lbnRyaWVzKHsgLi4uc2F2ZWQsIC4uLnZhbHVlcyB9KS5maWx0ZXIoKFssIHZhbHVlXSkgPT4gdmFsdWUgIT09ICcnKSk7XG4gICAgdGhpcy5zZXRTdGF0dXModGhpcy5kYXRhc2V0LnNhdmluZyk7XG5cbiAgICB0cnkge1xuICAgICAgYXdhaXQgd2l0aENhcnRFdmVudCh7XG4gICAgICAgIC8vIEVsZW1lbnRvIGdpw6Agc29zdGl0dWl0byBkYSB1biByaS1yZW5kZXJpbmc6IGwnZXZlbnRvIG5vbiBhcnJpdmVyZWJiZSBhIGRvY3VtZW50XG4gICAgICAgIHRhcmdldDogdGhpcy5pc0Nvbm5lY3RlZCA/IHRoaXMgOiBkb2N1bWVudCxcbiAgICAgICAgZXZlbnRDbGFzczogJ0NhcnRBdHRyaWJ1dGVzVXBkYXRlRXZlbnQnLFxuICAgICAgICBwYXlsb2FkOiB7XG4gICAgICAgICAgY29udGV4dDogdGhpcy5jbG9zZXN0KCdkaWFsb2cnKSA/ICdkaWFsb2cnIDogJ2NhcnQnLFxuICAgICAgICAgIGF0dHJpYnV0ZXM6IE9iamVjdC5lbnRyaWVzKG5leHQpLm1hcCgoW2tleSwgdmFsdWVdKSA9PiAoeyBrZXksIHZhbHVlIH0pKSxcbiAgICAgICAgfSxcbiAgICAgICAgcnVuOiAoKSA9PiBwb3N0Q2FydCgndXBkYXRlJywgeyBhdHRyaWJ1dGVzOiB2YWx1ZXMgfSksXG4gICAgICB9KTtcbiAgICAgIHRoaXMuZGF0YXNldC5hdHRyaWJ1dGVzID0gSlNPTi5zdHJpbmdpZnkobmV4dCk7XG4gICAgICB0aGlzLnNldFN0YXR1cyh0aGlzLmRhdGFzZXQuc2F2ZWQpO1xuICAgICAgLy8gRG9wbyB1biByaS1yZW5kZXJpbmcgZGkgPGNhcnQtaXRlbXM+IGlsIGNvbXBvbmVudGUgaW4gcGFnaW5hIMOoIHVuIGFsdHJvLCBjb24gaSB2YWxvcmkgZGkgcHJpbWFcbiAgICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJ2NhcnQtYXR0cmlidXRlcycpLmZvckVhY2goKG90aGVyKSA9PiB7XG4gICAgICAgIGlmIChvdGhlciAhPT0gdGhpcykgb3RoZXIuYXBwbHlWYWx1ZXMobmV4dCk7XG4gICAgICB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElsIG1lc3NhZ2dpbyByZXN0YSBuZWwgY2FtcG8sIHBlciBub24gZmFyIHJpc2NyaXZlcmUgaWwgY2xpZW50ZVxuICAgICAgdGhpcy5hcHBseVZhbHVlcyhzYXZlZCwgeyBrZWVwVGV4dDogdHJ1ZSB9KTtcbiAgICAgIHRoaXMuc2V0U3RhdHVzKCcnKTtcbiAgICAgIHRoaXMuc2hvd0Vycm9yKHRoaXMuZGF0YXNldC5lcnJvcik7XG4gICAgfVxuICB9XG5cbiAgYXBwbHlWYWx1ZXModmFsdWVzLCB7IGtlZXBUZXh0ID0gZmFsc2UgfSA9IHt9KSB7XG4gICAgaWYgKCFrZWVwVGV4dCkgdGhpcy5kYXRhc2V0LmF0dHJpYnV0ZXMgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZXMpO1xuICAgIHRoaXMuZmllbGRzLmZvckVhY2goKGZpZWxkKSA9PiB7XG4gICAgICBjb25zdCB2YWx1ZSA9IHZhbHVlc1tmaWVsZC5kYXRhc2V0LmF0dHJpYnV0ZV0gPz8gJyc7XG4gICAgICBpZiAoZmllbGQudHlwZSA9PT0gJ2NoZWNrYm94JykgZmllbGQuY2hlY2tlZCA9IHZhbHVlICE9PSAnJztcbiAgICAgIGVsc2UgaWYgKCFrZWVwVGV4dCB8fCBmaWVsZC50eXBlICE9PSAndGV4dGFyZWEnKSBmaWVsZC52YWx1ZSA9IHZhbHVlO1xuICAgIH0pO1xuICB9XG5cbiAgc2V0U3RhdHVzKHRleHQpIHtcbiAgICBjb25zdCBzdGF0dXMgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWF0dHJpYnV0ZXMtc3RhdHVzXScpO1xuICAgIGlmIChzdGF0dXMpIHN0YXR1cy50ZXh0Q29udGVudCA9IHRleHQ7XG4gIH1cblxuICBzaG93RXJyb3IodGV4dCkge1xuICAgIGNvbnN0IGJveCA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtYXR0cmlidXRlcy1lcnJvcl0nKTtcbiAgICBpZiAoYm94KSBib3gudGV4dENvbnRlbnQgPSB0ZXh0O1xuICB9XG59XG5cbmNsYXNzIENhcnREcmF3ZXIgZXh0ZW5kcyBIVE1MRWxlbWVudCB7XG4gIGNvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMuZGlhbG9nID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdkaWFsb2cnKTtcbiAgICB0aGlzLm9uRG9jdW1lbnRDbGljayA9IHRoaXMub25Eb2N1bWVudENsaWNrLmJpbmQodGhpcyk7XG4gICAgdGhpcy5vcGVuID0gdGhpcy5vcGVuLmJpbmQodGhpcyk7XG5cbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHRoaXMub25Eb2N1bWVudENsaWNrKTtcbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdjYXJ0Oml0ZW0tYWRkZWQnLCB0aGlzLm9wZW4pO1xuXG4gICAgLy8gTGEgcGFnaW5hIHJpcHJpc3RpbmF0YSBkYWwgYmZjYWNoZSBub24gZGV2ZSByaWFwcGFyaXJlIGNvbiBpbCBjYXNzZXR0byBhcGVydG9cbiAgICB0aGlzLm9uUGFnZUhpZGUgPSAoKSA9PiB0aGlzLmNsb3NlKCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgdGhpcy5vblBhZ2VIaWRlKTtcbiAgfVxuXG4gIGRpc2Nvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5vbkRvY3VtZW50Q2xpY2spO1xuICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2NhcnQ6aXRlbS1hZGRlZCcsIHRoaXMub3Blbik7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgdGhpcy5vblBhZ2VIaWRlKTtcbiAgfVxuXG4gIG9wZW4oKSB7XG4gICAgaWYgKCF0aGlzLmRpYWxvZy5vcGVuKSB0aGlzLmRpYWxvZy5zaG93TW9kYWwoKTtcbiAgfVxuXG4gIGNsb3NlKCkge1xuICAgIHRoaXMuZGlhbG9nLmNsb3NlKCk7XG4gIH1cblxuICBvbkRvY3VtZW50Q2xpY2soZXZlbnQpIHtcbiAgICBpZiAoZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWNhcnQtZHJhd2VyLWNsb3NlXScpKSB7XG4gICAgICB0aGlzLmNsb3NlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIC8vIEN0cmwvQ21kK2NsaWMgYXByZSBjb211bnF1ZSBsYSBwYWdpbmFcbiAgICBjb25zdCB0cmlnZ2VyID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWhlYWRlci1jYXJ0XScpO1xuICAgIGlmICh0cmlnZ2VyICYmICFldmVudC5tZXRhS2V5ICYmICFldmVudC5jdHJsS2V5ICYmICFldmVudC5zaGlmdEtleSkge1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMub3BlbigpO1xuICAgIH1cbiAgfVxufVxuXG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgnY2FydC1pdGVtcycpKSBjdXN0b21FbGVtZW50cy5kZWZpbmUoJ2NhcnQtaXRlbXMnLCBDYXJ0SXRlbXMpO1xuaWYgKCFjdXN0b21FbGVtZW50cy5nZXQoJ2NhcnQtZHJhd2VyJykpIGN1c3RvbUVsZW1lbnRzLmRlZmluZSgnY2FydC1kcmF3ZXInLCBDYXJ0RHJhd2VyKTtcbmlmICghY3VzdG9tRWxlbWVudHMuZ2V0KCdjYXJ0LWRpc2NvdW50JykpIGN1c3RvbUVsZW1lbnRzLmRlZmluZSgnY2FydC1kaXNjb3VudCcsIENhcnREaXNjb3VudCk7XG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgnY2FydC1hdHRyaWJ1dGVzJykpIGN1c3RvbUVsZW1lbnRzLmRlZmluZSgnY2FydC1hdHRyaWJ1dGVzJywgQ2FydEF0dHJpYnV0ZXMpO1xuIl0sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7O0FBb0JBLElBQU0sdUJBQXVCO0FBQzdCLElBQU0sbUJBQW1CO0FBRXpCLElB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