import { t as animateMini } from "./animate-style.fRmUAMjm.js";
import { t as spring } from "./spring.D11BzKLv.js";
import { d as renderCartSections, l as postCart, r as withCartEvent, s as announceCartStatus, u as refreshCartSections } from "./standard-events.BCyKApR1.js";
import { t as prefersReducedMotion } from "./reduced-motion.RMkcpHt6.js";
import { n as syncQuantitySteps } from "./quantity-steps.DEoB8Es0.js";
import { n as showToast } from "./toast.D229Vpk1.js";
// frontend/entrypoints/cart.js
/**
* Carrello — custom element <cart-items> (pagina carrello e cassetto) e <cart-drawer>.
* Markup: sections/main-cart.liquid, sections/cart-drawer.liquid, snippets/cart-line-items.liquid,
* snippets/cart-summary.liquid. Senza JS tutto funziona con il form verso routes.cart_url.
*
* <cart-items>
* - quantità (input + pulsanti −/+) aggiornate con cart/change.js dopo una breve pausa (debounce);
* - rimozione: il link url_to_remove viene intercettato; la riga si chiude con un'animazione
*   (esempio Motion "Layout animation", con motion/mini) mentre la richiesta è in corso;
* - nota per l'ordine salvata con cart/update.js;
* - codici sconto: <cart-discount> (cart/update.js con `discount`, standard event shopify:cart:discount-update);
* - attributi: <cart-attributes> (cart/update.js con `attributes`, standard event shopify:cart:attributes-update);
* - dopo ogni modifica Shopify restituisce l'HTML aggiornato di header e carrelli (cart-api.js);
* - barra della spedizione gratuita (snippets/cart-free-shipping.liquid): arriva già con il valore nuovo e qui si anima
*   dal valore precedente, anche per le modifiche di app e prodotto che passano da renderCartSections.
*
* <cart-drawer>
* - si apre dopo l'aggiunta al carrello (evento cart:item-added da product.js), cliccando il carrello
*   dell'header e con l'azione standard Shopify.actions.openCart (app e agenti);
* - <dialog> nativo: focus, Esc e sfondo inerte gestiti dal browser; animazioni in cart.css.
*/
var QUANTITY_DEBOUNCE_MS = 400;
var NOTE_DEBOUNCE_MS = 600;
var PROGRESS_SPRING = {
	type: spring,
	visualDuration: .6,
	bounce: 0
};
/** Testo della barra della spedizione gratuita, da annunciare insieme all'esito di una modifica. */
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
	/** La barra è appena stata sostituita con il valore nuovo: parte dal precedente, prima che il browser la disegni. */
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
	/** Contesto per gli standard events: 'dialog' nel cassetto, 'cart' nella pagina carrello. */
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
	/** Chiude la riga in altezza e opacità (esempio Motion "Layout animation"). */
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
* Codici sconto (snippets/cart-discount.liquid): cart/update.js con `discount` = elenco completo dei codici
* (sostituisce quelli presenti). shopify:cart:discount-update parte all'invio con lo stesso elenco; la promise si
* risolve col carrello, dove un codice non applicabile ha applicable: false (non è un errore della richiesta).
* Un codice non valido o non applicabile viene tolto subito dal carrello (senza evento: non è una scelta del
* cliente) e spiegato sotto il campo. Il contenuto di <cart-items> viene ri-renderizzato a ogni modifica: il
* messaggio e il focus si applicano al nuovo componente, ritrovato con l'id del campo.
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
	/** Applica l'elenco `codes`. `added`: codice appena inserito (da controllare); `announce`: messaggio di esito. */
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
* Attributi del carrello (snippets/cart-attributes.liquid): si salvano da soli con cart/update.js, senza ricaricare le
* section per non perdere il cursore. La richiesta manda solo i campi del tema (Shopify unisce gli altri), mentre
* shopify:cart:attributes-update vuole l'elenco completo finale, attributi delle app compresi.
* Se un'altra modifica ri-renderizza <cart-items> mentre si scrive, il messaggio in sospeso viene salvato comunque.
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
	/** Valori correnti dei campi. Senza confezione spuntata il messaggio non vale, anche se il testo resta nel campo. */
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
	/** Una richiesta alla volta: due modifiche ravvicinate non possono arrivare a Shopify in ordine inverso. */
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

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY2FydC5Da1FiU182cS5qcyIsIm5hbWVzIjpbImFuaW1hdGUiXSwic291cmNlcyI6WyIuLi9mcm9udGVuZC9lbnRyeXBvaW50cy9jYXJ0LmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxyXG4gKiBDYXJyZWxsbyDigJQgY3VzdG9tIGVsZW1lbnQgPGNhcnQtaXRlbXM+IChwYWdpbmEgY2FycmVsbG8gZSBjYXNzZXR0bykgZSA8Y2FydC1kcmF3ZXI+LlxyXG4gKiBNYXJrdXA6IHNlY3Rpb25zL21haW4tY2FydC5saXF1aWQsIHNlY3Rpb25zL2NhcnQtZHJhd2VyLmxpcXVpZCwgc25pcHBldHMvY2FydC1saW5lLWl0ZW1zLmxpcXVpZCxcclxuICogc25pcHBldHMvY2FydC1zdW1tYXJ5LmxpcXVpZC4gU2VuemEgSlMgdHV0dG8gZnVuemlvbmEgY29uIGlsIGZvcm0gdmVyc28gcm91dGVzLmNhcnRfdXJsLlxyXG4gKlxyXG4gKiA8Y2FydC1pdGVtcz5cclxuICogLSBxdWFudGl0w6AgKGlucHV0ICsgcHVsc2FudGkg4oiSLyspIGFnZ2lvcm5hdGUgY29uIGNhcnQvY2hhbmdlLmpzIGRvcG8gdW5hIGJyZXZlIHBhdXNhIChkZWJvdW5jZSk7XHJcbiAqIC0gcmltb3ppb25lOiBpbCBsaW5rIHVybF90b19yZW1vdmUgdmllbmUgaW50ZXJjZXR0YXRvOyBsYSByaWdhIHNpIGNoaXVkZSBjb24gdW4nYW5pbWF6aW9uZVxyXG4gKiAgIChlc2VtcGlvIE1vdGlvbiBcIkxheW91dCBhbmltYXRpb25cIiwgY29uIG1vdGlvbi9taW5pKSBtZW50cmUgbGEgcmljaGllc3RhIMOoIGluIGNvcnNvO1xyXG4gKiAtIG5vdGEgcGVyIGwnb3JkaW5lIHNhbHZhdGEgY29uIGNhcnQvdXBkYXRlLmpzO1xyXG4gKiAtIGNvZGljaSBzY29udG86IDxjYXJ0LWRpc2NvdW50PiAoY2FydC91cGRhdGUuanMgY29uIGBkaXNjb3VudGAsIHN0YW5kYXJkIGV2ZW50IHNob3BpZnk6Y2FydDpkaXNjb3VudC11cGRhdGUpO1xyXG4gKiAtIGF0dHJpYnV0aTogPGNhcnQtYXR0cmlidXRlcz4gKGNhcnQvdXBkYXRlLmpzIGNvbiBgYXR0cmlidXRlc2AsIHN0YW5kYXJkIGV2ZW50IHNob3BpZnk6Y2FydDphdHRyaWJ1dGVzLXVwZGF0ZSk7XHJcbiAqIC0gZG9wbyBvZ25pIG1vZGlmaWNhIFNob3BpZnkgcmVzdGl0dWlzY2UgbCdIVE1MIGFnZ2lvcm5hdG8gZGkgaGVhZGVyIGUgY2FycmVsbGkgKGNhcnQtYXBpLmpzKTtcclxuICogLSBiYXJyYSBkZWxsYSBzcGVkaXppb25lIGdyYXR1aXRhIChzbmlwcGV0cy9jYXJ0LWZyZWUtc2hpcHBpbmcubGlxdWlkKTogYXJyaXZhIGdpw6AgY29uIGlsIHZhbG9yZSBudW92byBlIHF1aSBzaSBhbmltYVxyXG4gKiAgIGRhbCB2YWxvcmUgcHJlY2VkZW50ZSwgYW5jaGUgcGVyIGxlIG1vZGlmaWNoZSBkaSBhcHAgZSBwcm9kb3R0byBjaGUgcGFzc2FubyBkYSByZW5kZXJDYXJ0U2VjdGlvbnMuXHJcbiAqXHJcbiAqIDxjYXJ0LWRyYXdlcj5cclxuICogLSBzaSBhcHJlIGRvcG8gbCdhZ2dpdW50YSBhbCBjYXJyZWxsbyAoZXZlbnRvIGNhcnQ6aXRlbS1hZGRlZCBkYSBwcm9kdWN0LmpzKSwgY2xpY2NhbmRvIGlsIGNhcnJlbGxvXHJcbiAqICAgZGVsbCdoZWFkZXIgZSBjb24gbCdhemlvbmUgc3RhbmRhcmQgU2hvcGlmeS5hY3Rpb25zLm9wZW5DYXJ0IChhcHAgZSBhZ2VudGkpO1xyXG4gKiAtIDxkaWFsb2c+IG5hdGl2bzogZm9jdXMsIEVzYyBlIHNmb25kbyBpbmVydGUgZ2VzdGl0aSBkYWwgYnJvd3NlcjsgYW5pbWF6aW9uaSBpbiBjYXJ0LmNzcy5cclxuICovXHJcblxyXG5pbXBvcnQgeyBhbmltYXRlIH0gZnJvbSAnbW90aW9uL21pbmknO1xyXG5pbXBvcnQgeyBzcHJpbmcgfSBmcm9tICdtb3Rpb24nO1xyXG5pbXBvcnQge1xyXG4gIGFubm91bmNlQ2FydFN0YXR1cyBhcyBhbm5vdW5jZSxcclxuICBwb3N0Q2FydCxcclxuICByZWZyZXNoQ2FydFNlY3Rpb25zLFxyXG4gIHJlbmRlckNhcnRTZWN0aW9ucyxcclxufSBmcm9tICcuLi9zY3JpcHRzL2NhcnQtYXBpLmpzJztcclxuaW1wb3J0IHsgcHJlZmVyc1JlZHVjZWRNb3Rpb24gfSBmcm9tICcuLi9zY3JpcHRzL3JlZHVjZWQtbW90aW9uLmpzJztcclxuaW1wb3J0IHsgc3luY1F1YW50aXR5U3RlcHMgfSBmcm9tICcuLi9zY3JpcHRzL3F1YW50aXR5LXN0ZXBzLmpzJztcclxuaW1wb3J0IHsgd2l0aENhcnRFdmVudCB9IGZyb20gJy4uL3NjcmlwdHMvc3RhbmRhcmQtZXZlbnRzLmpzJztcclxuaW1wb3J0IHsgc2hvd1RvYXN0IH0gZnJvbSAnLi4vc2NyaXB0cy90b2FzdC5qcyc7XHJcblxyXG5jb25zdCBRVUFOVElUWV9ERUJPVU5DRV9NUyA9IDQwMDtcclxuY29uc3QgTk9URV9ERUJPVU5DRV9NUyA9IDYwMDtcclxuLy8gU2VuemEgcmltYmFsem86IGEgZmluZSBiYXJyYSBzY29wcmlyZWJiZSB1biB0cmF0dG8gdnVvdG8gYSBzaW5pc3RyYVxyXG5jb25zdCBQUk9HUkVTU19TUFJJTkcgPSB7IHR5cGU6IHNwcmluZywgdmlzdWFsRHVyYXRpb246IDAuNiwgYm91bmNlOiAwIH07XHJcblxyXG4vKiogVGVzdG8gZGVsbGEgYmFycmEgZGVsbGEgc3BlZGl6aW9uZSBncmF0dWl0YSwgZGEgYW5udW5jaWFyZSBpbnNpZW1lIGFsbCdlc2l0byBkaSB1bmEgbW9kaWZpY2EuICovXHJcbmZ1bmN0aW9uIGZyZWVTaGlwcGluZ1RleHQoKSB7XHJcbiAgcmV0dXJuIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZyZWUtc2hpcHBpbmctdGV4dF0nKT8udGV4dENvbnRlbnQudHJpbSgpLnJlcGxhY2UoL1xccysvZywgJyAnKSA/PyAnJztcclxufVxyXG5cclxuY2xhc3MgQ2FydEl0ZW1zIGV4dGVuZHMgSFRNTEVsZW1lbnQge1xyXG4gIGNvbm5lY3RlZENhbGxiYWNrKCkge1xyXG4gICAgdGhpcy50aW1lcnMgPSBuZXcgTWFwKCk7XHJcbiAgICB0aGlzLm9uQ2hhbmdlID0gdGhpcy5vbkNoYW5nZS5iaW5kKHRoaXMpO1xyXG4gICAgdGhpcy5vbkNsaWNrID0gdGhpcy5vbkNsaWNrLmJpbmQodGhpcyk7XHJcbiAgICB0aGlzLm9uSW5wdXQgPSB0aGlzLm9uSW5wdXQuYmluZCh0aGlzKTtcclxuICAgIHRoaXMub25TZWN0aW9uc1JlbmRlcmVkID0gdGhpcy5vblNlY3Rpb25zUmVuZGVyZWQuYmluZCh0aGlzKTtcclxuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgdGhpcy5vbkNoYW5nZSk7XHJcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5vbkNsaWNrKTtcclxuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCB0aGlzLm9uSW5wdXQpO1xyXG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignY2FydDpzZWN0aW9ucy1yZW5kZXJlZCcsIHRoaXMub25TZWN0aW9uc1JlbmRlcmVkKTtcclxuICAgIHRoaXMuc2hpcHBpbmdQcm9ncmVzcyA9IHRoaXMuY3VycmVudFNoaXBwaW5nUHJvZ3Jlc3MoKTtcclxuICB9XHJcblxyXG4gIGRpc2Nvbm5lY3RlZENhbGxiYWNrKCkge1xyXG4gICAgdGhpcy5yZW1vdmVFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCB0aGlzLm9uQ2hhbmdlKTtcclxuICAgIHRoaXMucmVtb3ZlRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0aGlzLm9uQ2xpY2spO1xyXG4gICAgdGhpcy5yZW1vdmVFdmVudExpc3RlbmVyKCdpbnB1dCcsIHRoaXMub25JbnB1dCk7XHJcbiAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCdjYXJ0OnNlY3Rpb25zLXJlbmRlcmVkJywgdGhpcy5vblNlY3Rpb25zUmVuZGVyZWQpO1xyXG4gICAgdGhpcy50aW1lcnMuZm9yRWFjaChjbGVhclRpbWVvdXQpO1xyXG4gIH1cclxuXHJcbiAgY3VycmVudFNoaXBwaW5nUHJvZ3Jlc3MoKSB7XHJcbiAgICBjb25zdCBiYXIgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZyZWUtc2hpcHBpbmddJyk7XHJcbiAgICByZXR1cm4gYmFyID8gTnVtYmVyKGJhci5kYXRhc2V0LnByb2dyZXNzKSA6IDA7XHJcbiAgfVxyXG5cclxuICAvKiogTGEgYmFycmEgw6ggYXBwZW5hIHN0YXRhIHNvc3RpdHVpdGEgY29uIGlsIHZhbG9yZSBudW92bzogcGFydGUgZGFsIHByZWNlZGVudGUsIHByaW1hIGNoZSBpbCBicm93c2VyIGxhIGRpc2VnbmkuICovXHJcbiAgb25TZWN0aW9uc1JlbmRlcmVkKCkge1xyXG4gICAgY29uc3QgZnJvbSA9IHRoaXMuc2hpcHBpbmdQcm9ncmVzcztcclxuICAgIGNvbnN0IHRvID0gdGhpcy5jdXJyZW50U2hpcHBpbmdQcm9ncmVzcygpO1xyXG4gICAgdGhpcy5zaGlwcGluZ1Byb2dyZXNzID0gdG87XHJcblxyXG4gICAgY29uc3QgYmFyID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1mcmVlLXNoaXBwaW5nXScpO1xyXG4gICAgaWYgKCFiYXIgfHwgZnJvbSA9PT0gdG8gfHwgcHJlZmVyc1JlZHVjZWRNb3Rpb24oKSkgcmV0dXJuO1xyXG5cclxuICAgIGFuaW1hdGUoYmFyLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZyZWUtc2hpcHBpbmctZmlsbF0nKSwgeyB0cmFuc2xhdGU6IFtgJHtmcm9tIC0gMTAwfSVgLCBgJHt0byAtIDEwMH0lYF0gfSwgUFJPR1JFU1NfU1BSSU5HKTtcclxuICAgIGlmICh0byA9PT0gMTAwKSB7XHJcbiAgICAgIGFuaW1hdGUoYmFyLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZyZWUtc2hpcHBpbmctaWNvbl0nKSwgeyBzY2FsZTogWzAuNSwgMV0sIG9wYWNpdHk6IFswLCAxXSB9LCB7IGR1cmF0aW9uOiAwLjMsIGRlbGF5OiAwLjMsIGVhc2U6IFswLjIyLCAxLCAwLjM2LCAxXSB9KTtcclxuICAgIH1cclxuICB9XHJcblxyXG4gIG9uQ2hhbmdlKGV2ZW50KSB7XHJcbiAgICBjb25zdCBpbnB1dCA9IGV2ZW50LnRhcmdldC5jbG9zZXN0KCdbZGF0YS1xdWFudGl0eS1pbnB1dF0nKTtcclxuICAgIGlmICghaW5wdXQpIHJldHVybjtcclxuICAgIGNvbnN0IGxpbmUgPSBpbnB1dC5jbG9zZXN0KCdbZGF0YS1saW5lXScpO1xyXG4gICAgY2xlYXJUaW1lb3V0KHRoaXMudGltZXJzLmdldChsaW5lLmRhdGFzZXQua2V5KSk7XHJcbiAgICB0aGlzLnRpbWVycy5zZXQoXHJcbiAgICAgIGxpbmUuZGF0YXNldC5rZXksXHJcbiAgICAgIHNldFRpbWVvdXQoKCkgPT4gdGhpcy51cGRhdGVMaW5lKGxpbmUsIE1hdGgubWF4KDAsIE51bWJlcihpbnB1dC52YWx1ZSkgfHwgMCkpLCBRVUFOVElUWV9ERUJPVU5DRV9NUyksXHJcbiAgICApO1xyXG4gIH1cclxuXHJcbiAgb25JbnB1dChldmVudCkge1xyXG4gICAgY29uc3QgcXVhbnRpdHkgPSBldmVudC50YXJnZXQuY2xvc2VzdCgnW2RhdGEtcXVhbnRpdHktaW5wdXRdJyk7XHJcbiAgICBpZiAocXVhbnRpdHkpIHtcclxuICAgICAgc3luY1F1YW50aXR5U3RlcHMocXVhbnRpdHkuY2xvc2VzdCgnW2RhdGEtcXVhbnRpdHldJykpO1xyXG4gICAgICByZXR1cm47XHJcbiAgICB9XHJcblxyXG4gICAgY29uc3Qgbm90ZSA9IGV2ZW50LnRhcmdldC5jbG9zZXN0KCdbZGF0YS1jYXJ0LW5vdGVdJyk7XHJcbiAgICBpZiAoIW5vdGUpIHJldHVybjtcclxuICAgIGNsZWFyVGltZW91dCh0aGlzLnRpbWVycy5nZXQoJ25vdGUnKSk7XHJcbiAgICB0aGlzLnRpbWVycy5zZXQoXHJcbiAgICAgICdub3RlJyxcclxuICAgICAgc2V0VGltZW91dChcclxuICAgICAgICAoKSA9PlxyXG4gICAgICAgICAgLy8gc2hvcGlmeTpjYXJ0Om5vdGUtdXBkYXRlIChzdGFuZGFyZCBldmVudClcclxuICAgICAgICAgIHdpdGhDYXJ0RXZlbnQoe1xyXG4gICAgICAgICAgICB0YXJnZXQ6IHRoaXMsXHJcbiAgICAgICAgICAgIGV2ZW50Q2xhc3M6ICdDYXJ0Tm90ZVVwZGF0ZUV2ZW50JyxcclxuICAgICAgICAgICAgcGF5bG9hZDogeyBjb250ZXh0OiB0aGlzLmV2ZW50Q29udGV4dCwgbm90ZTogbm90ZS52YWx1ZSB9LFxyXG4gICAgICAgICAgICBydW46ICgpID0+IHBvc3RDYXJ0KCd1cGRhdGUnLCB7IG5vdGU6IG5vdGUudmFsdWUgfSksXHJcbiAgICAgICAgICB9KS5jYXRjaCgoKSA9PiBzaG93VG9hc3Qobm90ZS5kYXRhc2V0LmVycm9yTWVzc2FnZSwgeyB0b25lOiAnZXJyb3InIH0pKSxcclxuICAgICAgICBOT1RFX0RFQk9VTkNFX01TLFxyXG4gICAgICApLFxyXG4gICAgKTtcclxuICB9XHJcblxyXG4gIC8qKiBDb250ZXN0byBwZXIgZ2xpIHN0YW5kYXJkIGV2ZW50czogJ2RpYWxvZycgbmVsIGNhc3NldHRvLCAnY2FydCcgbmVsbGEgcGFnaW5hIGNhcnJlbGxvLiAqL1xyXG4gIGdldCBldmVudENvbnRleHQoKSB7XHJcbiAgICByZXR1cm4gdGhpcy5jbG9zZXN0KCdkaWFsb2cnKSA/ICdkaWFsb2cnIDogJ2NhcnQnO1xyXG4gIH1cclxuXHJcbiAgb25DbGljayhldmVudCkge1xyXG4gICAgY29uc3QgcmVtb3ZlID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWNhcnQtcmVtb3ZlXScpO1xyXG4gICAgaWYgKHJlbW92ZSkge1xyXG4gICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xyXG4gICAgICB0aGlzLnVwZGF0ZUxpbmUocmVtb3ZlLmNsb3Nlc3QoJ1tkYXRhLWxpbmVdJyksIDApO1xyXG4gICAgICByZXR1cm47XHJcbiAgICB9XHJcblxyXG4gICAgY29uc3Qgc3RlcCA9IGV2ZW50LnRhcmdldC5jbG9zZXN0KCdidXR0b25bZGF0YS1xdWFudGl0eS1zdGVwXScpO1xyXG4gICAgaWYgKHN0ZXAgJiYgc3RlcC5nZXRBdHRyaWJ1dGUoJ2FyaWEtZGlzYWJsZWQnKSAhPT0gJ3RydWUnKSB7XHJcbiAgICAgIGNvbnN0IGJveCA9IHN0ZXAuY2xvc2VzdCgnW2RhdGEtcXVhbnRpdHldJyk7XHJcbiAgICAgIGNvbnN0IGlucHV0ID0gYm94LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXF1YW50aXR5LWlucHV0XScpO1xyXG4gICAgICBpZiAoc3RlcC5kYXRhc2V0LnF1YW50aXR5U3RlcCA9PT0gJ3VwJykgaW5wdXQuc3RlcFVwKCk7XHJcbiAgICAgIGVsc2UgaW5wdXQuc3RlcERvd24oKTtcclxuICAgICAgaW5wdXQuZGlzcGF0Y2hFdmVudChuZXcgRXZlbnQoJ2NoYW5nZScsIHsgYnViYmxlczogdHJ1ZSB9KSk7XHJcbiAgICAgIC8vIFN1Yml0bywgc2VuemEgYXNwZXR0YXJlIGxhIHJpc3Bvc3RhIGRlbCBzZXJ2ZXI6IGlsIGRlYm91bmNlIGxhc2NlcmViYmUgaWwgcHVsc2FudGUgYXR0aXZvIG9sdHJlIGlsIGxpbWl0ZVxyXG4gICAgICBzeW5jUXVhbnRpdHlTdGVwcyhib3gpO1xyXG4gICAgfVxyXG4gIH1cclxuXHJcbiAgYXN5bmMgdXBkYXRlTGluZShsaW5lLCBxdWFudGl0eSkge1xyXG4gICAgY29uc3QgZXJyb3JCb3ggPSBsaW5lLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWxpbmUtZXJyb3JdJyk7XHJcbiAgICBlcnJvckJveC5oaWRkZW4gPSB0cnVlO1xyXG4gICAgbGluZS5zZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScsICd0cnVlJyk7XHJcbiAgICBsaW5lLmNsYXNzTGlzdC5hZGQoJ29wYWNpdHktNTAnLCAncG9pbnRlci1ldmVudHMtbm9uZScpO1xyXG5cclxuICAgIGNvbnN0IGNvbGxhcHNpbmcgPSBxdWFudGl0eSA9PT0gMCA/IHRoaXMuY29sbGFwc2UobGluZSkgOiBudWxsO1xyXG5cclxuICAgIHRyeSB7XHJcbiAgICAgIC8vIHNob3BpZnk6Y2FydDpsaW5lcy11cGRhdGUgKHN0YW5kYXJkIGV2ZW50KTsgY2FydC9jaGFuZ2UuanMgcmVzdGl0dWlzY2UgaWwgY2FycmVsbG8gY29tcGxldG9cclxuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IHdpdGhDYXJ0RXZlbnQoe1xyXG4gICAgICAgIHRhcmdldDogdGhpcyxcclxuICAgICAgICBldmVudENsYXNzOiAnQ2FydExpbmVzVXBkYXRlRXZlbnQnLFxyXG4gICAgICAgIHBheWxvYWQ6IHtcclxuICAgICAgICAgIGFjdGlvbjogcXVhbnRpdHkgPT09IDAgPyAncmVtb3ZlJyA6ICd1cGRhdGUnLFxyXG4gICAgICAgICAgY29udGV4dDogdGhpcy5ldmVudENvbnRleHQsXHJcbiAgICAgICAgICBsaW5lczogW3sgaWQ6IGxpbmUuZGF0YXNldC5rZXksIHF1YW50aXR5IH1dLFxyXG4gICAgICAgIH0sXHJcbiAgICAgICAgcnVuOiAoKSA9PiBwb3N0Q2FydCgnY2hhbmdlJywgeyBpZDogbGluZS5kYXRhc2V0LmtleSwgcXVhbnRpdHkgfSksXHJcbiAgICAgIH0pO1xyXG4gICAgICBhd2FpdCBjb2xsYXBzaW5nO1xyXG4gICAgICByZW5kZXJDYXJ0U2VjdGlvbnMoZGF0YS5zZWN0aW9ucyk7XHJcbiAgICAgIGFubm91bmNlKGAke2RvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWNhcnQtc3RhdHVzXScpPy5kYXRhc2V0LnVwZGF0ZWQgPz8gJyd9ICR7ZnJlZVNoaXBwaW5nVGV4dCgpfWAudHJpbSgpKTtcclxuICAgICAgZG9jdW1lbnQuZGlzcGF0Y2hFdmVudChuZXcgQ3VzdG9tRXZlbnQoJ2NhcnQ6dXBkYXRlZCcsIHsgZGV0YWlsOiBkYXRhIH0pKTtcclxuICAgIH0gY2F0Y2ggKGVycm9yKSB7XHJcbiAgICAgIGF3YWl0IGNvbGxhcHNpbmc7XHJcbiAgICAgIC8vIFJpcHJpc3RpbmEgbG8gc3RhdG8gcmVhbGUgZGVsIGNhcnJlbGxvLCBwb2kgbW9zdHJhIGwnZXJyb3JlIHN1bGxhIHJpZ2EgKHNlIGVzaXN0ZSBhbmNvcmEpXHJcbiAgICAgIGF3YWl0IHJlZnJlc2hDYXJ0U2VjdGlvbnMoKS5jYXRjaCgoKSA9PiB7fSk7XHJcbiAgICAgIGNvbnN0IHJlc3RvcmVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQobGluZS5pZCkgPz8gbGluZTtcclxuICAgICAgY29uc3QgYm94ID0gcmVzdG9yZWQucXVlcnlTZWxlY3RvcignW2RhdGEtbGluZS1lcnJvcl0nKTtcclxuICAgICAgaWYgKGJveCkge1xyXG4gICAgICAgIGJveC50ZXh0Q29udGVudCA9IGVycm9yLm1lc3NhZ2U7XHJcbiAgICAgICAgYm94LmhpZGRlbiA9IGZhbHNlO1xyXG4gICAgICB9XHJcbiAgICB9IGZpbmFsbHkge1xyXG4gICAgICBsaW5lLnJlbW92ZUF0dHJpYnV0ZSgnYXJpYS1idXN5Jyk7XHJcbiAgICAgIGxpbmUuY2xhc3NMaXN0LnJlbW92ZSgnb3BhY2l0eS01MCcsICdwb2ludGVyLWV2ZW50cy1ub25lJyk7XHJcbiAgICB9XHJcbiAgfVxyXG5cclxuICAvKiogQ2hpdWRlIGxhIHJpZ2EgaW4gYWx0ZXp6YSBlIG9wYWNpdMOgIChlc2VtcGlvIE1vdGlvbiBcIkxheW91dCBhbmltYXRpb25cIikuICovXHJcbiAgY29sbGFwc2UobGluZSkge1xyXG4gICAgaWYgKHByZWZlcnNSZWR1Y2VkTW90aW9uKCkpIHJldHVybiBQcm9taXNlLnJlc29sdmUoKTtcclxuICAgIGNvbnN0IGhlaWdodCA9IGxpbmUuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkuaGVpZ2h0O1xyXG4gICAgbGluZS5zdHlsZS5vdmVyZmxvdyA9ICdoaWRkZW4nO1xyXG4gICAgcmV0dXJuIGFuaW1hdGUoXHJcbiAgICAgIGxpbmUsXHJcbiAgICAgIHsgaGVpZ2h0OiBbYCR7aGVpZ2h0fXB4YCwgJzBweCddLCBvcGFjaXR5OiBbMSwgMF0sIHBhZGRpbmdUb3A6ICcwcHgnLCBwYWRkaW5nQm90dG9tOiAnMHB4JyB9LFxyXG4gICAgICB7IGR1cmF0aW9uOiAwLjMsIGVhc2U6IFswLjQsIDAsIDAuMiwgMV0gfSxcclxuICAgICk7XHJcbiAgfVxyXG59XHJcblxyXG4vKipcclxuICogQ29kaWNpIHNjb250byAoc25pcHBldHMvY2FydC1kaXNjb3VudC5saXF1aWQpOiBjYXJ0L3VwZGF0ZS5qcyBjb24gYGRpc2NvdW50YCA9IGVsZW5jbyBjb21wbGV0byBkZWkgY29kaWNpXHJcbiAqIChzb3N0aXR1aXNjZSBxdWVsbGkgcHJlc2VudGkpLiBzaG9waWZ5OmNhcnQ6ZGlzY291bnQtdXBkYXRlIHBhcnRlIGFsbCdpbnZpbyBjb24gbG8gc3Rlc3NvIGVsZW5jbzsgbGEgcHJvbWlzZSBzaVxyXG4gKiByaXNvbHZlIGNvbCBjYXJyZWxsbywgZG92ZSB1biBjb2RpY2Ugbm9uIGFwcGxpY2FiaWxlIGhhIGFwcGxpY2FibGU6IGZhbHNlIChub24gw6ggdW4gZXJyb3JlIGRlbGxhIHJpY2hpZXN0YSkuXHJcbiAqIFVuIGNvZGljZSBub24gdmFsaWRvIG8gbm9uIGFwcGxpY2FiaWxlIHZpZW5lIHRvbHRvIHN1Yml0byBkYWwgY2FycmVsbG8gKHNlbnphIGV2ZW50bzogbm9uIMOoIHVuYSBzY2VsdGEgZGVsXHJcbiAqIGNsaWVudGUpIGUgc3BpZWdhdG8gc290dG8gaWwgY2FtcG8uIElsIGNvbnRlbnV0byBkaSA8Y2FydC1pdGVtcz4gdmllbmUgcmktcmVuZGVyaXp6YXRvIGEgb2duaSBtb2RpZmljYTogaWxcclxuICogbWVzc2FnZ2lvIGUgaWwgZm9jdXMgc2kgYXBwbGljYW5vIGFsIG51b3ZvIGNvbXBvbmVudGUsIHJpdHJvdmF0byBjb24gbCdpZCBkZWwgY2FtcG8uXHJcbiAqL1xyXG5jbGFzcyBDYXJ0RGlzY291bnQgZXh0ZW5kcyBIVE1MRWxlbWVudCB7XHJcbiAgY29ubmVjdGVkQ2FsbGJhY2soKSB7XHJcbiAgICB0aGlzLm9uQ2xpY2sgPSB0aGlzLm9uQ2xpY2suYmluZCh0aGlzKTtcclxuICAgIHRoaXMub25LZXlEb3duID0gdGhpcy5vbktleURvd24uYmluZCh0aGlzKTtcclxuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0aGlzLm9uQ2xpY2spO1xyXG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5vbktleURvd24pO1xyXG4gIH1cclxuXHJcbiAgZGlzY29ubmVjdGVkQ2FsbGJhY2soKSB7XHJcbiAgICB0aGlzLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5vbkNsaWNrKTtcclxuICAgIHRoaXMucmVtb3ZlRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHRoaXMub25LZXlEb3duKTtcclxuICB9XHJcblxyXG4gIGdldCBjb2RlcygpIHtcclxuICAgIHRyeSB7XHJcbiAgICAgIHJldHVybiBKU09OLnBhcnNlKHRoaXMuZGF0YXNldC5jb2RlcyB8fCAnW10nKTtcclxuICAgIH0gY2F0Y2gge1xyXG4gICAgICByZXR1cm4gW107XHJcbiAgICB9XHJcbiAgfVxyXG5cclxuICBnZXQgaW5wdXQoKSB7XHJcbiAgICByZXR1cm4gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1kaXNjb3VudC1pbnB1dF0nKTtcclxuICB9XHJcblxyXG4gIG1lc3NhZ2UobmFtZSwgY29kZSA9ICcnKSB7XHJcbiAgICByZXR1cm4gKHRoaXMuZGF0YXNldFtgbWVzc2FnZSR7bmFtZX1gXSA/PyAnJykucmVwbGFjZSgnW2NvZGVdJywgY29kZSk7XHJcbiAgfVxyXG5cclxuICBvbktleURvd24oZXZlbnQpIHtcclxuICAgIGlmIChldmVudC5rZXkgPT09ICdFbnRlcicgJiYgZXZlbnQudGFyZ2V0Lm1hdGNoZXMoJ1tkYXRhLWRpc2NvdW50LWlucHV0XScpKSB7XHJcbiAgICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XHJcbiAgICAgIHRoaXMuYXBwbHkoKTtcclxuICAgIH1cclxuICB9XHJcblxyXG4gIG9uQ2xpY2soZXZlbnQpIHtcclxuICAgIGlmIChldmVudC50YXJnZXQuY2xvc2VzdCgnW2RhdGEtZGlzY291bnQtYXBwbHldJykpIHtcclxuICAgICAgdGhpcy5hcHBseSgpO1xyXG4gICAgICByZXR1cm47XHJcbiAgICB9XHJcbiAgICBjb25zdCByZW1vdmUgPSBldmVudC50YXJnZXQuY2xvc2VzdCgnW2RhdGEtZGlzY291bnQtcmVtb3ZlXScpO1xyXG4gICAgaWYgKHJlbW92ZSkge1xyXG4gICAgICBjb25zdCBjb2RlID0gcmVtb3ZlLmRhdGFzZXQuZGlzY291bnRSZW1vdmU7XHJcbiAgICAgIHRoaXMudXBkYXRlKFxyXG4gICAgICAgIHRoaXMuY29kZXMuZmlsdGVyKChleGlzdGluZykgPT4gZXhpc3RpbmcgIT09IGNvZGUpLFxyXG4gICAgICAgIHsgYW5ub3VuY2U6IHRoaXMubWVzc2FnZSgnUmVtb3ZlZCcsIGNvZGUpIH0sXHJcbiAgICAgICk7XHJcbiAgICB9XHJcbiAgfVxyXG5cclxuICBhcHBseSgpIHtcclxuICAgIGNvbnN0IGNvZGUgPSB0aGlzLmlucHV0Py52YWx1ZS50cmltKCkgPz8gJyc7XHJcbiAgICBpZiAoIWNvZGUpIHtcclxuICAgICAgdGhpcy5zaG93RXJyb3IodGhpcy5tZXNzYWdlKCdFbXB0eScpKTtcclxuICAgICAgcmV0dXJuO1xyXG4gICAgfVxyXG4gICAgaWYgKHRoaXMuY29kZXMuc29tZSgoZXhpc3RpbmcpID0+IGV4aXN0aW5nLnRvTG93ZXJDYXNlKCkgPT09IGNvZGUudG9Mb3dlckNhc2UoKSkpIHtcclxuICAgICAgdGhpcy5zaG93RXJyb3IodGhpcy5tZXNzYWdlKCdEdXBsaWNhdGUnLCBjb2RlKSk7XHJcbiAgICAgIHJldHVybjtcclxuICAgIH1cclxuICAgIHRoaXMudXBkYXRlKFsuLi50aGlzLmNvZGVzLCBjb2RlXSwgeyBhZGRlZDogY29kZSB9KTtcclxuICB9XHJcblxyXG4gIC8qKiBBcHBsaWNhIGwnZWxlbmNvIGBjb2Rlc2AuIGBhZGRlZGA6IGNvZGljZSBhcHBlbmEgaW5zZXJpdG8gKGRhIGNvbnRyb2xsYXJlKTsgYGFubm91bmNlYDogbWVzc2FnZ2lvIGRpIGVzaXRvLiAqL1xyXG4gIGFzeW5jIHVwZGF0ZShjb2RlcywgeyBhZGRlZCA9IG51bGwsIGFubm91bmNlOiBtZXNzYWdlID0gJycgfSA9IHt9KSB7XHJcbiAgICBpZiAodGhpcy5nZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScpID09PSAndHJ1ZScpIHJldHVybjtcclxuICAgIGNvbnN0IGlucHV0SWQgPSB0aGlzLmlucHV0Py5pZDtcclxuICAgIHRoaXMuc2V0QnVzeSh0cnVlKTtcclxuICAgIHRoaXMuc2hvd0Vycm9yKCcnKTtcclxuXHJcbiAgICBsZXQgZXJyb3IgPSAnJztcclxuICAgIHRyeSB7XHJcbiAgICAgIGxldCBkYXRhID0gYXdhaXQgd2l0aENhcnRFdmVudCh7XHJcbiAgICAgICAgdGFyZ2V0OiB0aGlzLFxyXG4gICAgICAgIGV2ZW50Q2xhc3M6ICdDYXJ0RGlzY291bnRVcGRhdGVFdmVudCcsXHJcbiAgICAgICAgcGF5bG9hZDogeyBkaXNjb3VudENvZGVzOiBjb2Rlcy5tYXAoKGNvZGUpID0+ICh7IGNvZGUgfSkpIH0sXHJcbiAgICAgICAgcnVuOiAoKSA9PiBwb3N0Q2FydCgndXBkYXRlJywgeyBkaXNjb3VudDogY29kZXMuam9pbignLCcpIH0pLFxyXG4gICAgICB9KTtcclxuXHJcbiAgICAgIGlmIChhZGRlZCkge1xyXG4gICAgICAgIGNvbnN0IGVudHJ5ID0gZGF0YS5kaXNjb3VudF9jb2Rlcz8uZmluZCgoaXRlbSkgPT4gaXRlbS5jb2RlLnRvTG93ZXJDYXNlKCkgPT09IGFkZGVkLnRvTG93ZXJDYXNlKCkpO1xyXG4gICAgICAgIGlmICghZW50cnk/LmFwcGxpY2FibGUpIHtcclxuICAgICAgICAgIGVycm9yID0gdGhpcy5tZXNzYWdlKCdJbnZhbGlkJywgYWRkZWQpO1xyXG4gICAgICAgICAgZGF0YSA9IGF3YWl0IHBvc3RDYXJ0KCd1cGRhdGUnLCB7IGRpc2NvdW50OiBjb2Rlcy5maWx0ZXIoKGNvZGUpID0+IGNvZGUgIT09IGFkZGVkKS5qb2luKCcsJykgfSk7XHJcbiAgICAgICAgfSBlbHNlIHtcclxuICAgICAgICAgIG1lc3NhZ2UgPSB0aGlzLm1lc3NhZ2UoJ0FwcGxpZWQnLCBlbnRyeS5jb2RlKTtcclxuICAgICAgICB9XHJcbiAgICAgIH1cclxuXHJcbiAgICAgIHJlbmRlckNhcnRTZWN0aW9ucyhkYXRhLnNlY3Rpb25zKTtcclxuICAgICAgZG9jdW1lbnQuZGlzcGF0Y2hFdmVudChuZXcgQ3VzdG9tRXZlbnQoJ2NhcnQ6dXBkYXRlZCcsIHsgZGV0YWlsOiBkYXRhIH0pKTtcclxuICAgIH0gY2F0Y2gge1xyXG4gICAgICBlcnJvciA9IHRoaXMubWVzc2FnZSgnRXJyb3InKTtcclxuICAgICAgdGhpcy5zZXRCdXN5KGZhbHNlKTtcclxuICAgIH1cclxuXHJcbiAgICAvLyBDb21wb25lbnRlIG51b3ZvIChyaS1yZW5kZXJpenphdG8pIG8gbG8gc3Rlc3NvIHNlIGxhIHJpY2hpZXN0YSDDqCBmYWxsaXRhXHJcbiAgICBjb25zdCBjdXJyZW50ID0gKGlucHV0SWQgJiYgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaW5wdXRJZCk/LmNsb3Nlc3QoJ2NhcnQtZGlzY291bnQnKSkgfHwgdGhpcztcclxuICAgIGlmIChlcnJvcikge1xyXG4gICAgICBpZiAoYWRkZWQgJiYgY3VycmVudC5pbnB1dCkgY3VycmVudC5pbnB1dC52YWx1ZSA9IGFkZGVkO1xyXG4gICAgICBjdXJyZW50LnNob3dFcnJvcihlcnJvcik7XHJcbiAgICAgIGN1cnJlbnQuaW5wdXQ/LmZvY3VzKCk7XHJcbiAgICB9IGVsc2UgaWYgKG1lc3NhZ2UpIHtcclxuICAgICAgc2hvd1RvYXN0KG1lc3NhZ2UpO1xyXG4gICAgICBhbm5vdW5jZShmcmVlU2hpcHBpbmdUZXh0KCkpO1xyXG4gICAgICBjdXJyZW50LmlucHV0Py5mb2N1cygpO1xyXG4gICAgfVxyXG4gIH1cclxuXHJcbiAgc2V0QnVzeShidXN5KSB7XHJcbiAgICBjb25zdCBidXR0b24gPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWRpc2NvdW50LWFwcGx5XScpO1xyXG4gICAgY29uc3QgbGFiZWwgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWRpc2NvdW50LWxhYmVsXScpO1xyXG4gICAgdGhpcy5zZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScsIFN0cmluZyhidXN5KSk7XHJcbiAgICBpZiAoIWJ1dHRvbiB8fCAhbGFiZWwpIHJldHVybjtcclxuICAgIGJ1dHRvbi5zZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScsIFN0cmluZyhidXN5KSk7XHJcbiAgICBidXR0b24uZGlzYWJsZWQgPSBidXN5O1xyXG4gICAgdGhpcy5pZGxlTGFiZWwgPz89IGxhYmVsLnRleHRDb250ZW50O1xyXG4gICAgbGFiZWwudGV4dENvbnRlbnQgPSBidXN5ID8gdGhpcy5kYXRhc2V0LmxhYmVsQnVzeSA6IHRoaXMuaWRsZUxhYmVsO1xyXG4gIH1cclxuXHJcbiAgc2hvd0Vycm9yKHRleHQpIHtcclxuICAgIGNvbnN0IGJveCA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZGlzY291bnQtZXJyb3JdJyk7XHJcbiAgICBpZiAoYm94KSBib3gudGV4dENvbnRlbnQgPSB0ZXh0O1xyXG4gICAgaWYgKHRleHQpIHRoaXMuaW5wdXQ/LnNldEF0dHJpYnV0ZSgnYXJpYS1pbnZhbGlkJywgJ3RydWUnKTtcclxuICAgIGVsc2UgdGhpcy5pbnB1dD8ucmVtb3ZlQXR0cmlidXRlKCdhcmlhLWludmFsaWQnKTtcclxuICAgIC8vIE5lbCBjYXNzZXR0byBpbCBjYW1wbyDDqCBpbiB1biA8ZGV0YWlscz46IGNvbiB1biBlcnJvcmUgZGV2ZSBlc3NlcmUgdmlzaWJpbGVcclxuICAgIGNvbnN0IGRldGFpbHMgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ2RldGFpbHMnKTtcclxuICAgIGlmICh0ZXh0ICYmIGRldGFpbHMpIGRldGFpbHMub3BlbiA9IHRydWU7XHJcbiAgfVxyXG59XHJcblxyXG4vKipcclxuICogQXR0cmlidXRpIGRlbCBjYXJyZWxsbyAoc25pcHBldHMvY2FydC1hdHRyaWJ1dGVzLmxpcXVpZCk6IHNpIHNhbHZhbm8gZGEgc29saSBjb24gY2FydC91cGRhdGUuanMsIHNlbnphIHJpY2FyaWNhcmUgbGVcclxuICogc2VjdGlvbiBwZXIgbm9uIHBlcmRlcmUgaWwgY3Vyc29yZS4gTGEgcmljaGllc3RhIG1hbmRhIHNvbG8gaSBjYW1waSBkZWwgdGVtYSAoU2hvcGlmeSB1bmlzY2UgZ2xpIGFsdHJpKSwgbWVudHJlXHJcbiAqIHNob3BpZnk6Y2FydDphdHRyaWJ1dGVzLXVwZGF0ZSB2dW9sZSBsJ2VsZW5jbyBjb21wbGV0byBmaW5hbGUsIGF0dHJpYnV0aSBkZWxsZSBhcHAgY29tcHJlc2kuXHJcbiAqIFNlIHVuJ2FsdHJhIG1vZGlmaWNhIHJpLXJlbmRlcml6emEgPGNhcnQtaXRlbXM+IG1lbnRyZSBzaSBzY3JpdmUsIGlsIG1lc3NhZ2dpbyBpbiBzb3NwZXNvIHZpZW5lIHNhbHZhdG8gY29tdW5xdWUuXHJcbiAqL1xyXG5jbGFzcyBDYXJ0QXR0cmlidXRlcyBleHRlbmRzIEhUTUxFbGVtZW50IHtcclxuICBjb25uZWN0ZWRDYWxsYmFjaygpIHtcclxuICAgIHRoaXMub25DaGFuZ2UgPSB0aGlzLm9uQ2hhbmdlLmJpbmQodGhpcyk7XHJcbiAgICB0aGlzLm9uSW5wdXQgPSB0aGlzLm9uSW5wdXQuYmluZCh0aGlzKTtcclxuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgdGhpcy5vbkNoYW5nZSk7XHJcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgdGhpcy5vbklucHV0KTtcclxuICB9XHJcblxyXG4gIGRpc2Nvbm5lY3RlZENhbGxiYWNrKCkge1xyXG4gICAgdGhpcy5yZW1vdmVFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCB0aGlzLm9uQ2hhbmdlKTtcclxuICAgIHRoaXMucmVtb3ZlRXZlbnRMaXN0ZW5lcignaW5wdXQnLCB0aGlzLm9uSW5wdXQpO1xyXG4gICAgaWYgKHRoaXMudGltZXIpIHRoaXMuZW5xdWV1ZVNhdmUoKTtcclxuICB9XHJcblxyXG4gIGdldCBzYXZlZFZhbHVlcygpIHtcclxuICAgIHRyeSB7XHJcbiAgICAgIHJldHVybiBKU09OLnBhcnNlKHRoaXMuZGF0YXNldC5hdHRyaWJ1dGVzIHx8ICd7fScpO1xyXG4gICAgfSBjYXRjaCB7XHJcbiAgICAgIHJldHVybiB7fTtcclxuICAgIH1cclxuICB9XHJcblxyXG4gIGdldCBmaWVsZHMoKSB7XHJcbiAgICByZXR1cm4gdGhpcy5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1hdHRyaWJ1dGVdJyk7XHJcbiAgfVxyXG5cclxuICAvKiogVmFsb3JpIGNvcnJlbnRpIGRlaSBjYW1waS4gU2VuemEgY29uZmV6aW9uZSBzcHVudGF0YSBpbCBtZXNzYWdnaW8gbm9uIHZhbGUsIGFuY2hlIHNlIGlsIHRlc3RvIHJlc3RhIG5lbCBjYW1wby4gKi9cclxuICBjb2xsZWN0KCkge1xyXG4gICAgY29uc3QgdmFsdWVzID0ge307XHJcbiAgICB0aGlzLmZpZWxkcy5mb3JFYWNoKChmaWVsZCkgPT4ge1xyXG4gICAgICBpZiAoZmllbGQudHlwZSA9PT0gJ2NoZWNrYm94JykgdmFsdWVzW2ZpZWxkLmRhdGFzZXQuYXR0cmlidXRlXSA9IGZpZWxkLmNoZWNrZWQgPyBmaWVsZC52YWx1ZSA6ICcnO1xyXG4gICAgICBlbHNlIHZhbHVlc1tmaWVsZC5kYXRhc2V0LmF0dHJpYnV0ZV0gPSBmaWVsZC52YWx1ZS50cmltKCk7XHJcbiAgICB9KTtcclxuICAgIGNvbnN0IHdyYXAgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWF0dHJpYnV0ZS13cmFwXScpO1xyXG4gICAgY29uc3QgbWVzc2FnZSA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtYXR0cmlidXRlLW1lc3NhZ2VdJyk7XHJcbiAgICBpZiAod3JhcCAmJiAhd3JhcC5jaGVja2VkICYmIG1lc3NhZ2UpIHZhbHVlc1ttZXNzYWdlLmRhdGFzZXQuYXR0cmlidXRlXSA9ICcnO1xyXG4gICAgcmV0dXJuIHZhbHVlcztcclxuICB9XHJcblxyXG4gIG9uSW5wdXQoZXZlbnQpIHtcclxuICAgIGlmICghZXZlbnQudGFyZ2V0Lm1hdGNoZXMoJ1tkYXRhLWF0dHJpYnV0ZS1tZXNzYWdlXScpKSByZXR1cm47XHJcbiAgICB0aGlzLnNldFN0YXR1cygnJyk7XHJcbiAgICBjbGVhclRpbWVvdXQodGhpcy50aW1lcik7XHJcbiAgICB0aGlzLnRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB0aGlzLmVucXVldWVTYXZlKCksIE5PVEVfREVCT1VOQ0VfTVMpO1xyXG4gIH1cclxuXHJcbiAgb25DaGFuZ2UoZXZlbnQpIHtcclxuICAgIGlmIChldmVudC50YXJnZXQubWF0Y2hlcygnW2RhdGEtYXR0cmlidXRlXScpKSB0aGlzLmVucXVldWVTYXZlKCk7XHJcbiAgfVxyXG5cclxuICAvKiogVW5hIHJpY2hpZXN0YSBhbGxhIHZvbHRhOiBkdWUgbW9kaWZpY2hlIHJhdnZpY2luYXRlIG5vbiBwb3Nzb25vIGFycml2YXJlIGEgU2hvcGlmeSBpbiBvcmRpbmUgaW52ZXJzby4gKi9cclxuICBlbnF1ZXVlU2F2ZSgpIHtcclxuICAgIGNsZWFyVGltZW91dCh0aGlzLnRpbWVyKTtcclxuICAgIHRoaXMudGltZXIgPSBudWxsO1xyXG4gICAgdGhpcy5xdWV1ZSA9ICh0aGlzLnF1ZXVlID8/IFByb21pc2UucmVzb2x2ZSgpKS50aGVuKCgpID0+IHRoaXMuc2F2ZSgpKTtcclxuICB9XHJcblxyXG4gIGFzeW5jIHNhdmUoKSB7XHJcbiAgICBjb25zdCBkYXRlRmllbGQgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWF0dHJpYnV0ZS1kYXRlXScpO1xyXG4gICAgY29uc3QgZGF0ZUlzSW52YWxpZCA9IGRhdGVGaWVsZCAmJiAhZGF0ZUZpZWxkLnZhbGlkaXR5LnZhbGlkO1xyXG4gICAgaWYgKGRhdGVJc0ludmFsaWQpIGRhdGVGaWVsZC5zZXRBdHRyaWJ1dGUoJ2FyaWEtaW52YWxpZCcsICd0cnVlJyk7XHJcbiAgICBlbHNlIGRhdGVGaWVsZD8ucmVtb3ZlQXR0cmlidXRlKCdhcmlhLWludmFsaWQnKTtcclxuICAgIGlmIChkYXRlSXNJbnZhbGlkKSB7XHJcbiAgICAgIHRoaXMuc2V0U3RhdHVzKCcnKTtcclxuICAgICAgdGhpcy5zaG93RXJyb3IodGhpcy5kYXRhc2V0LmRhdGVFcnJvcik7XHJcbiAgICAgIHJldHVybjtcclxuICAgIH1cclxuXHJcbiAgICBjb25zdCB2YWx1ZXMgPSB0aGlzLmNvbGxlY3QoKTtcclxuICAgIGNvbnN0IHNhdmVkID0gdGhpcy5zYXZlZFZhbHVlcztcclxuICAgIHRoaXMuc2hvd0Vycm9yKCcnKTtcclxuICAgIGlmIChPYmplY3QuZW50cmllcyh2YWx1ZXMpLmV2ZXJ5KChba2V5LCB2YWx1ZV0pID0+IChzYXZlZFtrZXldID8/ICcnKSA9PT0gdmFsdWUpKSByZXR1cm47XHJcblxyXG4gICAgY29uc3QgbmV4dCA9IE9iamVjdC5mcm9tRW50cmllcyhPYmplY3QuZW50cmllcyh7IC4uLnNhdmVkLCAuLi52YWx1ZXMgfSkuZmlsdGVyKChbLCB2YWx1ZV0pID0+IHZhbHVlICE9PSAnJykpO1xyXG4gICAgdGhpcy5zZXRTdGF0dXModGhpcy5kYXRhc2V0LnNhdmluZyk7XHJcblxyXG4gICAgdHJ5IHtcclxuICAgICAgYXdhaXQgd2l0aENhcnRFdmVudCh7XHJcbiAgICAgICAgLy8gRWxlbWVudG8gZ2nDoCBzb3N0aXR1aXRvIGRhIHVuIHJpLXJlbmRlcmluZzogbCdldmVudG8gbm9uIGFycml2ZXJlYmJlIGEgZG9jdW1lbnRcclxuICAgICAgICB0YXJnZXQ6IHRoaXMuaXNDb25uZWN0ZWQgPyB0aGlzIDogZG9jdW1lbnQsXHJcbiAgICAgICAgZXZlbnRDbGFzczogJ0NhcnRBdHRyaWJ1dGVzVXBkYXRlRXZlbnQnLFxyXG4gICAgICAgIHBheWxvYWQ6IHtcclxuICAgICAgICAgIGNvbnRleHQ6IHRoaXMuY2xvc2VzdCgnZGlhbG9nJykgPyAnZGlhbG9nJyA6ICdjYXJ0JyxcclxuICAgICAgICAgIGF0dHJpYnV0ZXM6IE9iamVjdC5lbnRyaWVzKG5leHQpLm1hcCgoW2tleSwgdmFsdWVdKSA9PiAoeyBrZXksIHZhbHVlIH0pKSxcclxuICAgICAgICB9LFxyXG4gICAgICAgIHJ1bjogKCkgPT4gcG9zdENhcnQoJ3VwZGF0ZScsIHsgYXR0cmlidXRlczogdmFsdWVzIH0pLFxyXG4gICAgICB9KTtcclxuICAgICAgdGhpcy5kYXRhc2V0LmF0dHJpYnV0ZXMgPSBKU09OLnN0cmluZ2lmeShuZXh0KTtcclxuICAgICAgdGhpcy5zZXRTdGF0dXModGhpcy5kYXRhc2V0LnNhdmVkKTtcclxuICAgICAgLy8gRG9wbyB1biByaS1yZW5kZXJpbmcgZGkgPGNhcnQtaXRlbXM+IGlsIGNvbXBvbmVudGUgaW4gcGFnaW5hIMOoIHVuIGFsdHJvLCBjb24gaSB2YWxvcmkgZGkgcHJpbWFcclxuICAgICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnY2FydC1hdHRyaWJ1dGVzJykuZm9yRWFjaCgob3RoZXIpID0+IHtcclxuICAgICAgICBpZiAob3RoZXIgIT09IHRoaXMpIG90aGVyLmFwcGx5VmFsdWVzKG5leHQpO1xyXG4gICAgICB9KTtcclxuICAgIH0gY2F0Y2gge1xyXG4gICAgICAvLyBTdGF0byBwcmVjZWRlbnRlIHBlciBjYXNlbGxhIGUgZGF0YTsgaWwgbWVzc2FnZ2lvIHJlc3RhIG5lbCBjYW1wbywgcGVyIG5vbiBmYXIgcmlzY3JpdmVyZSBpbCBjbGllbnRlXHJcbiAgICAgIHRoaXMuYXBwbHlWYWx1ZXMoc2F2ZWQsIHsga2VlcFRleHQ6IHRydWUgfSk7XHJcbiAgICAgIHRoaXMuc2V0U3RhdHVzKCcnKTtcclxuICAgICAgdGhpcy5zaG93RXJyb3IodGhpcy5kYXRhc2V0LmVycm9yKTtcclxuICAgIH1cclxuICB9XHJcblxyXG4gIGFwcGx5VmFsdWVzKHZhbHVlcywgeyBrZWVwVGV4dCA9IGZhbHNlIH0gPSB7fSkge1xyXG4gICAgaWYgKCFrZWVwVGV4dCkgdGhpcy5kYXRhc2V0LmF0dHJpYnV0ZXMgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZXMpO1xyXG4gICAgdGhpcy5maWVsZHMuZm9yRWFjaCgoZmllbGQpID0+IHtcclxuICAgICAgY29uc3QgdmFsdWUgPSB2YWx1ZXNbZmllbGQuZGF0YXNldC5hdHRyaWJ1dGVdID8/ICcnO1xyXG4gICAgICBpZiAoZmllbGQudHlwZSA9PT0gJ2NoZWNrYm94JykgZmllbGQuY2hlY2tlZCA9IHZhbHVlICE9PSAnJztcclxuICAgICAgZWxzZSBpZiAoIWtlZXBUZXh0IHx8IGZpZWxkLnR5cGUgIT09ICd0ZXh0YXJlYScpIGZpZWxkLnZhbHVlID0gdmFsdWU7XHJcbiAgICB9KTtcclxuICB9XHJcblxyXG4gIHNldFN0YXR1cyh0ZXh0KSB7XHJcbiAgICBjb25zdCBzdGF0dXMgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWF0dHJpYnV0ZXMtc3RhdHVzXScpO1xyXG4gICAgaWYgKHN0YXR1cykgc3RhdHVzLnRleHRDb250ZW50ID0gdGV4dDtcclxuICB9XHJcblxyXG4gIHNob3dFcnJvcih0ZXh0KSB7XHJcbiAgICBjb25zdCBib3ggPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWF0dHJpYnV0ZXMtZXJyb3JdJyk7XHJcbiAgICBpZiAoYm94KSBib3gudGV4dENvbnRlbnQgPSB0ZXh0O1xyXG4gIH1cclxufVxyXG5cclxuY2xhc3MgQ2FydERyYXdlciBleHRlbmRzIEhUTUxFbGVtZW50IHtcclxuICBjb25uZWN0ZWRDYWxsYmFjaygpIHtcclxuICAgIHRoaXMuZGlhbG9nID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdkaWFsb2cnKTtcclxuICAgIHRoaXMub25Eb2N1bWVudENsaWNrID0gdGhpcy5vbkRvY3VtZW50Q2xpY2suYmluZCh0aGlzKTtcclxuICAgIHRoaXMub3BlbiA9IHRoaXMub3Blbi5iaW5kKHRoaXMpO1xyXG5cclxuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5vbkRvY3VtZW50Q2xpY2spO1xyXG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignY2FydDppdGVtLWFkZGVkJywgdGhpcy5vcGVuKTtcclxuICAgIC8vIFNob3BpZnkuYWN0aW9ucy5vcGVuQ2FydCDDqCBjb25maWd1cmF0YSBjZW50cmFsbWVudGUgKGZyb250ZW5kL3NjcmlwdHMvc3RhbmRhcmQtZXZlbnRzLmpzKVxyXG5cclxuICAgIC8vIFVzY2VuZG8gZGFsbGEgcGFnaW5hIChlcy4gXCJWYWkgYWwgY2FycmVsbG9cIikgaWwgY2Fzc2V0dG8gc2kgY2hpdWRlOiB0b3JuYW5kbyBpbmRpZXRybywgbGEgcGFnaW5hXHJcbiAgICAvLyByaXByaXN0aW5hdGEgZGFsbGEgYmFjay9mb3J3YXJkIGNhY2hlIG5vbiBkZXZlIHJpYXBwYXJpcmUgY29uIGlsIGNhc3NldHRvIGFwZXJ0by5cclxuICAgIHRoaXMub25QYWdlSGlkZSA9ICgpID0+IHRoaXMuY2xvc2UoKTtcclxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsIHRoaXMub25QYWdlSGlkZSk7XHJcbiAgfVxyXG5cclxuICBkaXNjb25uZWN0ZWRDYWxsYmFjaygpIHtcclxuICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5vbkRvY3VtZW50Q2xpY2spO1xyXG4gICAgZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcignY2FydDppdGVtLWFkZGVkJywgdGhpcy5vcGVuKTtcclxuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsIHRoaXMub25QYWdlSGlkZSk7XHJcbiAgfVxyXG5cclxuICBvcGVuKCkge1xyXG4gICAgaWYgKCF0aGlzLmRpYWxvZy5vcGVuKSB0aGlzLmRpYWxvZy5zaG93TW9kYWwoKTtcclxuICB9XHJcblxyXG4gIGNsb3NlKCkge1xyXG4gICAgdGhpcy5kaWFsb2cuY2xvc2UoKTtcclxuICB9XHJcblxyXG4gIG9uRG9jdW1lbnRDbGljayhldmVudCkge1xyXG4gICAgaWYgKGV2ZW50LnRhcmdldC5jbG9zZXN0KCdbZGF0YS1jYXJ0LWRyYXdlci1jbG9zZV0nKSkge1xyXG4gICAgICB0aGlzLmNsb3NlKCk7XHJcbiAgICAgIHJldHVybjtcclxuICAgIH1cclxuICAgIC8vIElsIGxpbmsgYWwgY2FycmVsbG8gZGVsbCdoZWFkZXIgYXByZSBpbCBjYXNzZXR0byAoQ3RybC9DbWQrY2xpYyBhcHJlIGNvbXVucXVlIGxhIHBhZ2luYSlcclxuICAgIGNvbnN0IHRyaWdnZXIgPSBldmVudC50YXJnZXQuY2xvc2VzdCgnW2RhdGEtaGVhZGVyLWNhcnRdJyk7XHJcbiAgICBpZiAodHJpZ2dlciAmJiAhZXZlbnQubWV0YUtleSAmJiAhZXZlbnQuY3RybEtleSAmJiAhZXZlbnQuc2hpZnRLZXkpIHtcclxuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcclxuICAgICAgdGhpcy5vcGVuKCk7XHJcbiAgICB9XHJcbiAgfVxyXG59XHJcblxyXG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgnY2FydC1pdGVtcycpKSBjdXN0b21FbGVtZW50cy5kZWZpbmUoJ2NhcnQtaXRlbXMnLCBDYXJ0SXRlbXMpO1xyXG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgnY2FydC1kcmF3ZXInKSkgY3VzdG9tRWxlbWVudHMuZGVmaW5lKCdjYXJ0LWRyYXdlcicsIENhcnREcmF3ZXIpO1xyXG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgnY2FydC1kaXNjb3VudCcpKSBjdXN0b21FbGVtZW50cy5kZWZpbmUoJ2NhcnQtZGlzY291bnQnLCBDYXJ0RGlzY291bnQpO1xyXG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgnY2FydC1hdHRyaWJ1dGVzJykpIGN1c3RvbUVsZW1lbnRzLmRlZmluZSgnY2FydC1hdHRyaWJ1dGVzJywgQ2FydEF0dHJpYnV0ZXMpO1xyXG4iXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFtQ0EsSUFBTSx1QkFBdUI7QUFDN0IsSUFBTSxtQkFBbUI7QUFFekIsSUFBTSxrQkFBa0I7Q0FBRSxNQUFNO0NBQVEsZ0JBQWdCO0NBQUssUUFBUTtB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