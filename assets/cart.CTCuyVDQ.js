import { t as animateMini } from "./animate-style.fRmUAMjm.js";
import { t as spring } from "./spring.D11BzKLv.js";
import { d as renderCartSections, l as postCart, r as withCartEvent, s as announceCartStatus, t as fetchAjaxCart, u as refreshCartSections } from "./standard-events.CZItH84p.js";
import { t as prefersReducedMotion } from "./reduced-motion.C2u-BlND.js";
import { n as syncQuantitySteps } from "./quantity-steps.CtOdopJy.js";
import { n as showToast } from "./toast.HC2502xD.js";
// frontend/entrypoints/cart.js
/**
* Carrello: <cart-items> (pagina e cassetto), <cart-discount>, <cart-attributes>, <cart-drawer>,
* <cart-recommendations> (consigli nel cassetto).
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
/**
* Consigli nel cassetto: Product Recommendations API (sections/cart-recommendations.liquid) per il primo prodotto
* del carrello, richiesti alla prima apertura. <cart-items> si ri-renderizza a ogni modifica: le risposte restano in
* cache per URL e i prodotti già nel carrello (data-in-cart, sempre aggiornato) si tolgono qui.
* Intent 'auto': complementari (da impostare in Search & Discovery), se vuoti correlati.
*/
var recommendationsCache = /* @__PURE__ */ new Map();
function fetchRecommendations(url) {
	let request = recommendationsCache.get(url);
	if (!request) {
		request = fetch(url, { priority: "low" }).then((response) => {
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			return response.text();
		});
		request.catch(() => recommendationsCache.delete(url));
		recommendationsCache.set(url, request);
	}
	return request;
}
var CartRecommendations = class extends HTMLElement {
	connectedCallback() {
		this.abort = new AbortController();
		const { signal } = this.abort;
		this.addEventListener("submit", this.onSubmit, { signal });
		if (this.closest("dialog")?.open) this.load();
		else document.addEventListener("cart-drawer:open", () => this.load(), {
			signal,
			once: true
		});
	}
	disconnectedCallback() {
		this.abort?.abort();
	}
	async rowsFor(intent) {
		const url = new URL(this.dataset.url, window.location.origin);
		url.searchParams.set("intent", intent);
		const html = new DOMParser().parseFromString(await fetchRecommendations(url.toString()), "text/html");
		const inCart = new Set((this.dataset.inCart ?? "").split(","));
		return Array.from(html.querySelectorAll("[data-recommendations-list] > li[data-product-id]")).filter((row) => !inCart.has(row.dataset.productId));
	}
	async load() {
		if (this.loading) return;
		this.loading = true;
		const intent = this.dataset.intent || "auto";
		let rows = [];
		try {
			rows = await this.rowsFor(intent === "auto" ? "complementary" : intent);
			if (!rows.length && intent === "auto") rows = await this.rowsFor("related");
		} catch {
			rows = [];
		}
		if (!this.isConnected) return;
		const list = this.querySelector("[data-recommendations-list]");
		list.replaceChildren(...rows.slice(0, Number(this.dataset.limit) || 3).map((row) => document.importNode(row, true)));
		this.hidden = !list.children.length;
		this.removeAttribute("aria-busy");
	}
	onSubmit = async (event) => {
		const form = event.target.closest("[data-cart-recommendation-form]");
		if (!form) return;
		event.preventDefault();
		const button = form.querySelector("button[name=\"add\"]");
		if (button.getAttribute("aria-busy") === "true") return;
		const errorBox = form.querySelector("[data-recommendation-error]");
		errorBox.textContent = "";
		button.setAttribute("aria-busy", "true");
		const formData = new FormData(form);
		try {
			const data = await withCartEvent({
				target: this,
				eventClass: "CartLinesUpdateEvent",
				payload: {
					action: "add",
					context: "dialog",
					lines: [{
						merchandiseId: String(formData.get("id")),
						quantity: 1
					}]
				},
				run: () => postCart("add", formData),
				getCart: fetchAjaxCart
			});
			renderCartSections(data.sections);
			announceCartStatus(`${document.querySelector("[data-cart-status]")?.dataset.updated ?? ""} ${freeShippingText()}`.trim());
			document.dispatchEvent(new CustomEvent("cart:updated", { detail: data }));
		} catch (error) {
			button.removeAttribute("aria-busy");
			errorBox.textContent = error.data ? error.message : errorBox.dataset.genericError ?? error.message;
		}
	};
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
		if (this.dialog.open) return;
		this.dialog.showModal();
		document.dispatchEvent(new CustomEvent("cart-drawer:open"));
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
if (!customElements.get("cart-recommendations")) customElements.define("cart-recommendations", CartRecommendations);

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY2FydC5DVEN1eVZEUS5qcyIsIm5hbWVzIjpbImFuaW1hdGUiXSwic291cmNlcyI6WyIuLi9mcm9udGVuZC9lbnRyeXBvaW50cy9jYXJ0LmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxuICogQ2FycmVsbG86IDxjYXJ0LWl0ZW1zPiAocGFnaW5hIGUgY2Fzc2V0dG8pLCA8Y2FydC1kaXNjb3VudD4sIDxjYXJ0LWF0dHJpYnV0ZXM+LCA8Y2FydC1kcmF3ZXI+LFxuICogPGNhcnQtcmVjb21tZW5kYXRpb25zPiAoY29uc2lnbGkgbmVsIGNhc3NldHRvKS5cbiAqIE1hcmt1cDogc2VjdGlvbnMvbWFpbi1jYXJ0LmxpcXVpZCwgc2VjdGlvbnMvY2FydC1kcmF3ZXIubGlxdWlkLCBzbmlwcGV0cy9jYXJ0LSoubGlxdWlkLiBTZW56YSBKUyB0dXR0b1xuICogZnVuemlvbmEgY29uIGlsIGZvcm0gdmVyc28gcm91dGVzLmNhcnRfdXJsLiBMZSBjaGlhbWF0ZSBwYXNzYW5vIGRhIHNjcmlwdHMvY2FydC1hcGkuanMuXG4gKiBJbCBjYXNzZXR0byDDqCB1biA8ZGlhbG9nPiBuYXRpdm87IFNob3BpZnkuYWN0aW9ucy5vcGVuQ2FydCDDqCBjb25maWd1cmF0YSBpbiBzY3JpcHRzL3N0YW5kYXJkLWV2ZW50cy5qcy5cbiAqL1xuXG5pbXBvcnQgeyBhbmltYXRlIH0gZnJvbSAnbW90aW9uL21pbmknO1xuaW1wb3J0IHsgc3ByaW5nIH0gZnJvbSAnbW90aW9uJztcbmltcG9ydCB7XG4gIGFubm91bmNlQ2FydFN0YXR1cyBhcyBhbm5vdW5jZSxcbiAgcG9zdENhcnQsXG4gIHJlZnJlc2hDYXJ0U2VjdGlvbnMsXG4gIHJlbmRlckNhcnRTZWN0aW9ucyxcbn0gZnJvbSAnLi4vc2NyaXB0cy9jYXJ0LWFwaS5qcyc7XG5pbXBvcnQgeyBwcmVmZXJzUmVkdWNlZE1vdGlvbiB9IGZyb20gJy4uL3NjcmlwdHMvcmVkdWNlZC1tb3Rpb24uanMnO1xuaW1wb3J0IHsgc3luY1F1YW50aXR5U3RlcHMgfSBmcm9tICcuLi9zY3JpcHRzL3F1YW50aXR5LXN0ZXBzLmpzJztcbmltcG9ydCB7IGZldGNoQWpheENhcnQsIHdpdGhDYXJ0RXZlbnQgfSBmcm9tICcuLi9zY3JpcHRzL3N0YW5kYXJkLWV2ZW50cy5qcyc7XG5pbXBvcnQgeyBzaG93VG9hc3QgfSBmcm9tICcuLi9zY3JpcHRzL3RvYXN0LmpzJztcblxuY29uc3QgUVVBTlRJVFlfREVCT1VOQ0VfTVMgPSA0MDA7XG5jb25zdCBOT1RFX0RFQk9VTkNFX01TID0gNjAwO1xuLy8gU2VuemEgcmltYmFsem86IGEgZmluZSBiYXJyYSBzY29wcmlyZWJiZSB1biB0cmF0dG8gdnVvdG8gYSBzaW5pc3RyYVxuY29uc3QgUFJPR1JFU1NfU1BSSU5HID0geyB0eXBlOiBzcHJpbmcsIHZpc3VhbER1cmF0aW9uOiAwLjYsIGJvdW5jZTogMCB9O1xuXG4vKiogQW5udW5jaWF0byBpbnNpZW1lIGFsbCdlc2l0byBkaSB1bmEgbW9kaWZpY2EuICovXG5mdW5jdGlvbiBmcmVlU2hpcHBpbmdUZXh0KCkge1xuICByZXR1cm4gZG9jdW1lbnQucXVlcnlTZWxlY3RvcignW2RhdGEtZnJlZS1zaGlwcGluZy10ZXh0XScpPy50ZXh0Q29udGVudC50cmltKCkucmVwbGFjZSgvXFxzKy9nLCAnICcpID8/ICcnO1xufVxuXG5jbGFzcyBDYXJ0SXRlbXMgZXh0ZW5kcyBIVE1MRWxlbWVudCB7XG4gIGNvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMudGltZXJzID0gbmV3IE1hcCgpO1xuICAgIHRoaXMub25DaGFuZ2UgPSB0aGlzLm9uQ2hhbmdlLmJpbmQodGhpcyk7XG4gICAgdGhpcy5vbkNsaWNrID0gdGhpcy5vbkNsaWNrLmJpbmQodGhpcyk7XG4gICAgdGhpcy5vbklucHV0ID0gdGhpcy5vbklucHV0LmJpbmQodGhpcyk7XG4gICAgdGhpcy5vblNlY3Rpb25zUmVuZGVyZWQgPSB0aGlzLm9uU2VjdGlvbnNSZW5kZXJlZC5iaW5kKHRoaXMpO1xuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgdGhpcy5vbkNoYW5nZSk7XG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHRoaXMub25DbGljayk7XG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsIHRoaXMub25JbnB1dCk7XG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignY2FydDpzZWN0aW9ucy1yZW5kZXJlZCcsIHRoaXMub25TZWN0aW9uc1JlbmRlcmVkKTtcbiAgICB0aGlzLnNoaXBwaW5nUHJvZ3Jlc3MgPSB0aGlzLmN1cnJlbnRTaGlwcGluZ1Byb2dyZXNzKCk7XG4gIH1cblxuICBkaXNjb25uZWN0ZWRDYWxsYmFjaygpIHtcbiAgICB0aGlzLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsIHRoaXMub25DaGFuZ2UpO1xuICAgIHRoaXMucmVtb3ZlRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0aGlzLm9uQ2xpY2spO1xuICAgIHRoaXMucmVtb3ZlRXZlbnRMaXN0ZW5lcignaW5wdXQnLCB0aGlzLm9uSW5wdXQpO1xuICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2NhcnQ6c2VjdGlvbnMtcmVuZGVyZWQnLCB0aGlzLm9uU2VjdGlvbnNSZW5kZXJlZCk7XG4gICAgdGhpcy50aW1lcnMuZm9yRWFjaChjbGVhclRpbWVvdXQpO1xuICB9XG5cbiAgY3VycmVudFNoaXBwaW5nUHJvZ3Jlc3MoKSB7XG4gICAgY29uc3QgYmFyID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1mcmVlLXNoaXBwaW5nXScpO1xuICAgIHJldHVybiBiYXIgPyBOdW1iZXIoYmFyLmRhdGFzZXQucHJvZ3Jlc3MpIDogMDtcbiAgfVxuXG4gIC8qKiBMYSBiYXJyYSBhcnJpdmEgZ2nDoCBjb2wgdmFsb3JlIG51b3ZvOiBzaSBhbmltYSBkYWwgcHJlY2VkZW50ZSBwcmltYSBjaGUgaWwgYnJvd3NlciBsYSBkaXNlZ25pLiAqL1xuICBvblNlY3Rpb25zUmVuZGVyZWQoKSB7XG4gICAgY29uc3QgZnJvbSA9IHRoaXMuc2hpcHBpbmdQcm9ncmVzcztcbiAgICBjb25zdCB0byA9IHRoaXMuY3VycmVudFNoaXBwaW5nUHJvZ3Jlc3MoKTtcbiAgICB0aGlzLnNoaXBwaW5nUHJvZ3Jlc3MgPSB0bztcblxuICAgIGNvbnN0IGJhciA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZnJlZS1zaGlwcGluZ10nKTtcbiAgICBpZiAoIWJhciB8fCBmcm9tID09PSB0byB8fCBwcmVmZXJzUmVkdWNlZE1vdGlvbigpKSByZXR1cm47XG5cbiAgICBhbmltYXRlKGJhci5xdWVyeVNlbGVjdG9yKCdbZGF0YS1mcmVlLXNoaXBwaW5nLWZpbGxdJyksIHsgdHJhbnNsYXRlOiBbYCR7ZnJvbSAtIDEwMH0lYCwgYCR7dG8gLSAxMDB9JWBdIH0sIFBST0dSRVNTX1NQUklORyk7XG4gICAgaWYgKHRvID09PSAxMDApIHtcbiAgICAgIGFuaW1hdGUoYmFyLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZyZWUtc2hpcHBpbmctaWNvbl0nKSwgeyBzY2FsZTogWzAuNSwgMV0sIG9wYWNpdHk6IFswLCAxXSB9LCB7IGR1cmF0aW9uOiAwLjMsIGRlbGF5OiAwLjMsIGVhc2U6IFswLjIyLCAxLCAwLjM2LCAxXSB9KTtcbiAgICB9XG4gIH1cblxuICBvbkNoYW5nZShldmVudCkge1xuICAgIGNvbnN0IGlucHV0ID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLXF1YW50aXR5LWlucHV0XScpO1xuICAgIGlmICghaW5wdXQpIHJldHVybjtcbiAgICBjb25zdCBsaW5lID0gaW5wdXQuY2xvc2VzdCgnW2RhdGEtbGluZV0nKTtcbiAgICBjbGVhclRpbWVvdXQodGhpcy50aW1lcnMuZ2V0KGxpbmUuZGF0YXNldC5rZXkpKTtcbiAgICB0aGlzLnRpbWVycy5zZXQoXG4gICAgICBsaW5lLmRhdGFzZXQua2V5LFxuICAgICAgc2V0VGltZW91dCgoKSA9PiB0aGlzLnVwZGF0ZUxpbmUobGluZSwgTWF0aC5tYXgoMCwgTnVtYmVyKGlucHV0LnZhbHVlKSB8fCAwKSksIFFVQU5USVRZX0RFQk9VTkNFX01TKSxcbiAgICApO1xuICB9XG5cbiAgb25JbnB1dChldmVudCkge1xuICAgIGNvbnN0IHF1YW50aXR5ID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLXF1YW50aXR5LWlucHV0XScpO1xuICAgIGlmIChxdWFudGl0eSkge1xuICAgICAgc3luY1F1YW50aXR5U3RlcHMocXVhbnRpdHkuY2xvc2VzdCgnW2RhdGEtcXVhbnRpdHldJykpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IG5vdGUgPSBldmVudC50YXJnZXQuY2xvc2VzdCgnW2RhdGEtY2FydC1ub3RlXScpO1xuICAgIGlmICghbm90ZSkgcmV0dXJuO1xuICAgIGNsZWFyVGltZW91dCh0aGlzLnRpbWVycy5nZXQoJ25vdGUnKSk7XG4gICAgdGhpcy50aW1lcnMuc2V0KFxuICAgICAgJ25vdGUnLFxuICAgICAgc2V0VGltZW91dChcbiAgICAgICAgKCkgPT5cbiAgICAgICAgICB3aXRoQ2FydEV2ZW50KHtcbiAgICAgICAgICAgIHRhcmdldDogdGhpcyxcbiAgICAgICAgICAgIGV2ZW50Q2xhc3M6ICdDYXJ0Tm90ZVVwZGF0ZUV2ZW50JyxcbiAgICAgICAgICAgIHBheWxvYWQ6IHsgY29udGV4dDogdGhpcy5ldmVudENvbnRleHQsIG5vdGU6IG5vdGUudmFsdWUgfSxcbiAgICAgICAgICAgIHJ1bjogKCkgPT4gcG9zdENhcnQoJ3VwZGF0ZScsIHsgbm90ZTogbm90ZS52YWx1ZSB9KSxcbiAgICAgICAgICB9KS5jYXRjaCgoKSA9PiBzaG93VG9hc3Qobm90ZS5kYXRhc2V0LmVycm9yTWVzc2FnZSwgeyB0b25lOiAnZXJyb3InIH0pKSxcbiAgICAgICAgTk9URV9ERUJPVU5DRV9NUyxcbiAgICAgICksXG4gICAgKTtcbiAgfVxuXG4gIGdldCBldmVudENvbnRleHQoKSB7XG4gICAgcmV0dXJuIHRoaXMuY2xvc2VzdCgnZGlhbG9nJykgPyAnZGlhbG9nJyA6ICdjYXJ0JztcbiAgfVxuXG4gIG9uQ2xpY2soZXZlbnQpIHtcbiAgICBjb25zdCByZW1vdmUgPSBldmVudC50YXJnZXQuY2xvc2VzdCgnW2RhdGEtY2FydC1yZW1vdmVdJyk7XG4gICAgaWYgKHJlbW92ZSkge1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMudXBkYXRlTGluZShyZW1vdmUuY2xvc2VzdCgnW2RhdGEtbGluZV0nKSwgMCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgc3RlcCA9IGV2ZW50LnRhcmdldC5jbG9zZXN0KCdidXR0b25bZGF0YS1xdWFudGl0eS1zdGVwXScpO1xuICAgIGlmIChzdGVwICYmIHN0ZXAuZ2V0QXR0cmlidXRlKCdhcmlhLWRpc2FibGVkJykgIT09ICd0cnVlJykge1xuICAgICAgY29uc3QgYm94ID0gc3RlcC5jbG9zZXN0KCdbZGF0YS1xdWFudGl0eV0nKTtcbiAgICAgIGNvbnN0IGlucHV0ID0gYm94LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXF1YW50aXR5LWlucHV0XScpO1xuICAgICAgaWYgKHN0ZXAuZGF0YXNldC5xdWFudGl0eVN0ZXAgPT09ICd1cCcpIGlucHV0LnN0ZXBVcCgpO1xuICAgICAgZWxzZSBpbnB1dC5zdGVwRG93bigpO1xuICAgICAgaW5wdXQuZGlzcGF0Y2hFdmVudChuZXcgRXZlbnQoJ2NoYW5nZScsIHsgYnViYmxlczogdHJ1ZSB9KSk7XG4gICAgICAvLyBTdWJpdG86IGlsIGRlYm91bmNlIGxhc2NlcmViYmUgaWwgcHVsc2FudGUgYXR0aXZvIG9sdHJlIGlsIGxpbWl0ZVxuICAgICAgc3luY1F1YW50aXR5U3RlcHMoYm94KTtcbiAgICB9XG4gIH1cblxuICBhc3luYyB1cGRhdGVMaW5lKGxpbmUsIHF1YW50aXR5KSB7XG4gICAgY29uc3QgZXJyb3JCb3ggPSBsaW5lLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWxpbmUtZXJyb3JdJyk7XG4gICAgZXJyb3JCb3guaGlkZGVuID0gdHJ1ZTtcbiAgICBsaW5lLnNldEF0dHJpYnV0ZSgnYXJpYS1idXN5JywgJ3RydWUnKTtcbiAgICBsaW5lLmNsYXNzTGlzdC5hZGQoJ29wYWNpdHktNTAnLCAncG9pbnRlci1ldmVudHMtbm9uZScpO1xuXG4gICAgY29uc3QgY29sbGFwc2luZyA9IHF1YW50aXR5ID09PSAwID8gdGhpcy5jb2xsYXBzZShsaW5lKSA6IG51bGw7XG5cbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IHdpdGhDYXJ0RXZlbnQoe1xuICAgICAgICB0YXJnZXQ6IHRoaXMsXG4gICAgICAgIGV2ZW50Q2xhc3M6ICdDYXJ0TGluZXNVcGRhdGVFdmVudCcsXG4gICAgICAgIHBheWxvYWQ6IHtcbiAgICAgICAgICBhY3Rpb246IHF1YW50aXR5ID09PSAwID8gJ3JlbW92ZScgOiAndXBkYXRlJyxcbiAgICAgICAgICBjb250ZXh0OiB0aGlzLmV2ZW50Q29udGV4dCxcbiAgICAgICAgICBsaW5lczogW3sgaWQ6IGxpbmUuZGF0YXNldC5rZXksIHF1YW50aXR5IH1dLFxuICAgICAgICB9LFxuICAgICAgICBydW46ICgpID0+IHBvc3RDYXJ0KCdjaGFuZ2UnLCB7IGlkOiBsaW5lLmRhdGFzZXQua2V5LCBxdWFudGl0eSB9KSxcbiAgICAgIH0pO1xuICAgICAgYXdhaXQgY29sbGFwc2luZztcbiAgICAgIHJlbmRlckNhcnRTZWN0aW9ucyhkYXRhLnNlY3Rpb25zKTtcbiAgICAgIGFubm91bmNlKGAke2RvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWNhcnQtc3RhdHVzXScpPy5kYXRhc2V0LnVwZGF0ZWQgPz8gJyd9ICR7ZnJlZVNoaXBwaW5nVGV4dCgpfWAudHJpbSgpKTtcbiAgICAgIGRvY3VtZW50LmRpc3BhdGNoRXZlbnQobmV3IEN1c3RvbUV2ZW50KCdjYXJ0OnVwZGF0ZWQnLCB7IGRldGFpbDogZGF0YSB9KSk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGF3YWl0IGNvbGxhcHNpbmc7XG4gICAgICAvLyBTdGF0byByZWFsZSBkZWwgY2FycmVsbG8gcHJpbWEgZGVsbCdlcnJvcmU6IGxhIHJpZ2EgcHXDsiBlc3NlcmUgc3RhdGEgY2hpdXNhXG4gICAgICBhd2FpdCByZWZyZXNoQ2FydFNlY3Rpb25zKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgICAgY29uc3QgcmVzdG9yZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChsaW5lLmlkKSA/PyBsaW5lO1xuICAgICAgY29uc3QgYm94ID0gcmVzdG9yZWQucXVlcnlTZWxlY3RvcignW2RhdGEtbGluZS1lcnJvcl0nKTtcbiAgICAgIGlmIChib3gpIHtcbiAgICAgICAgYm94LnRleHRDb250ZW50ID0gZXJyb3IubWVzc2FnZTtcbiAgICAgICAgYm94LmhpZGRlbiA9IGZhbHNlO1xuICAgICAgfVxuICAgIH0gZmluYWxseSB7XG4gICAgICBsaW5lLnJlbW92ZUF0dHJpYnV0ZSgnYXJpYS1idXN5Jyk7XG4gICAgICBsaW5lLmNsYXNzTGlzdC5yZW1vdmUoJ29wYWNpdHktNTAnLCAncG9pbnRlci1ldmVudHMtbm9uZScpO1xuICAgIH1cbiAgfVxuXG4gIGNvbGxhcHNlKGxpbmUpIHtcbiAgICBpZiAocHJlZmVyc1JlZHVjZWRNb3Rpb24oKSkgcmV0dXJuIFByb21pc2UucmVzb2x2ZSgpO1xuICAgIGNvbnN0IGhlaWdodCA9IGxpbmUuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkuaGVpZ2h0O1xuICAgIGxpbmUuc3R5bGUub3ZlcmZsb3cgPSAnaGlkZGVuJztcbiAgICByZXR1cm4gYW5pbWF0ZShcbiAgICAgIGxpbmUsXG4gICAgICB7IGhlaWdodDogW2Ake2hlaWdodH1weGAsICcwcHgnXSwgb3BhY2l0eTogWzEsIDBdLCBwYWRkaW5nVG9wOiAnMHB4JywgcGFkZGluZ0JvdHRvbTogJzBweCcgfSxcbiAgICAgIHsgZHVyYXRpb246IDAuMywgZWFzZTogWzAuNCwgMCwgMC4yLCAxXSB9LFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBDb2RpY2kgc2NvbnRvOiBgZGlzY291bnRgIMOoIGwnZWxlbmNvIGNvbXBsZXRvIChzb3N0aXR1aXNjZSBpIHByZXNlbnRpKS4gVW4gY29kaWNlIG5vbiBhcHBsaWNhYmlsZSBub24gw6ggdW4gZXJyb3JlXG4gKiBkZWxsYSByaWNoaWVzdGEgKGFwcGxpY2FibGU6IGZhbHNlKTogc2kgdG9nbGllIHN1Yml0bywgc2VuemEgZXZlbnRvIChub24gw6ggdW5hIHNjZWx0YSBkZWwgY2xpZW50ZSkuXG4gKiA8Y2FydC1pdGVtcz4gdmllbmUgcmktcmVuZGVyaXp6YXRvOiBtZXNzYWdnaW8gZSBmb2N1cyB2YW5ubyBhbCBudW92byBjb21wb25lbnRlLCByaXRyb3ZhdG8gY29uIGwnaWQgZGVsIGNhbXBvLlxuICovXG5jbGFzcyBDYXJ0RGlzY291bnQgZXh0ZW5kcyBIVE1MRWxlbWVudCB7XG4gIGNvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMub25DbGljayA9IHRoaXMub25DbGljay5iaW5kKHRoaXMpO1xuICAgIHRoaXMub25LZXlEb3duID0gdGhpcy5vbktleURvd24uYmluZCh0aGlzKTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5vbkNsaWNrKTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLm9uS2V5RG93bik7XG4gIH1cblxuICBkaXNjb25uZWN0ZWRDYWxsYmFjaygpIHtcbiAgICB0aGlzLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5vbkNsaWNrKTtcbiAgICB0aGlzLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLm9uS2V5RG93bik7XG4gIH1cblxuICBnZXQgY29kZXMoKSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBKU09OLnBhcnNlKHRoaXMuZGF0YXNldC5jb2RlcyB8fCAnW10nKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBbXTtcbiAgICB9XG4gIH1cblxuICBnZXQgaW5wdXQoKSB7XG4gICAgcmV0dXJuIHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtZGlzY291bnQtaW5wdXRdJyk7XG4gIH1cblxuICBtZXNzYWdlKG5hbWUsIGNvZGUgPSAnJykge1xuICAgIHJldHVybiAodGhpcy5kYXRhc2V0W2BtZXNzYWdlJHtuYW1lfWBdID8/ICcnKS5yZXBsYWNlKCdbY29kZV0nLCBjb2RlKTtcbiAgfVxuXG4gIG9uS2V5RG93bihldmVudCkge1xuICAgIGlmIChldmVudC5rZXkgPT09ICdFbnRlcicgJiYgZXZlbnQudGFyZ2V0Lm1hdGNoZXMoJ1tkYXRhLWRpc2NvdW50LWlucHV0XScpKSB7XG4gICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5hcHBseSgpO1xuICAgIH1cbiAgfVxuXG4gIG9uQ2xpY2soZXZlbnQpIHtcbiAgICBpZiAoZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWRpc2NvdW50LWFwcGx5XScpKSB7XG4gICAgICB0aGlzLmFwcGx5KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHJlbW92ZSA9IGV2ZW50LnRhcmdldC5jbG9zZXN0KCdbZGF0YS1kaXNjb3VudC1yZW1vdmVdJyk7XG4gICAgaWYgKHJlbW92ZSkge1xuICAgICAgY29uc3QgY29kZSA9IHJlbW92ZS5kYXRhc2V0LmRpc2NvdW50UmVtb3ZlO1xuICAgICAgdGhpcy51cGRhdGUoXG4gICAgICAgIHRoaXMuY29kZXMuZmlsdGVyKChleGlzdGluZykgPT4gZXhpc3RpbmcgIT09IGNvZGUpLFxuICAgICAgICB7IGFubm91bmNlOiB0aGlzLm1lc3NhZ2UoJ1JlbW92ZWQnLCBjb2RlKSB9LFxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBhcHBseSgpIHtcbiAgICBjb25zdCBjb2RlID0gdGhpcy5pbnB1dD8udmFsdWUudHJpbSgpID8/ICcnO1xuICAgIGlmICghY29kZSkge1xuICAgICAgdGhpcy5zaG93RXJyb3IodGhpcy5tZXNzYWdlKCdFbXB0eScpKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuY29kZXMuc29tZSgoZXhpc3RpbmcpID0+IGV4aXN0aW5nLnRvTG93ZXJDYXNlKCkgPT09IGNvZGUudG9Mb3dlckNhc2UoKSkpIHtcbiAgICAgIHRoaXMuc2hvd0Vycm9yKHRoaXMubWVzc2FnZSgnRHVwbGljYXRlJywgY29kZSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZShbLi4udGhpcy5jb2RlcywgY29kZV0sIHsgYWRkZWQ6IGNvZGUgfSk7XG4gIH1cblxuICAvKiogYGFkZGVkYDogY29kaWNlIGFwcGVuYSBpbnNlcml0bywgZGEgY29udHJvbGxhcmUuICovXG4gIGFzeW5jIHVwZGF0ZShjb2RlcywgeyBhZGRlZCA9IG51bGwsIGFubm91bmNlOiBtZXNzYWdlID0gJycgfSA9IHt9KSB7XG4gICAgaWYgKHRoaXMuZ2V0QXR0cmlidXRlKCdhcmlhLWJ1c3knKSA9PT0gJ3RydWUnKSByZXR1cm47XG4gICAgY29uc3QgaW5wdXRJZCA9IHRoaXMuaW5wdXQ/LmlkO1xuICAgIHRoaXMuc2V0QnVzeSh0cnVlKTtcbiAgICB0aGlzLnNob3dFcnJvcignJyk7XG5cbiAgICBsZXQgZXJyb3IgPSAnJztcbiAgICB0cnkge1xuICAgICAgbGV0IGRhdGEgPSBhd2FpdCB3aXRoQ2FydEV2ZW50KHtcbiAgICAgICAgdGFyZ2V0OiB0aGlzLFxuICAgICAgICBldmVudENsYXNzOiAnQ2FydERpc2NvdW50VXBkYXRlRXZlbnQnLFxuICAgICAgICBwYXlsb2FkOiB7IGRpc2NvdW50Q29kZXM6IGNvZGVzLm1hcCgoY29kZSkgPT4gKHsgY29kZSB9KSkgfSxcbiAgICAgICAgcnVuOiAoKSA9PiBwb3N0Q2FydCgndXBkYXRlJywgeyBkaXNjb3VudDogY29kZXMuam9pbignLCcpIH0pLFxuICAgICAgfSk7XG5cbiAgICAgIGlmIChhZGRlZCkge1xuICAgICAgICBjb25zdCBlbnRyeSA9IGRhdGEuZGlzY291bnRfY29kZXM/LmZpbmQoKGl0ZW0pID0+IGl0ZW0uY29kZS50b0xvd2VyQ2FzZSgpID09PSBhZGRlZC50b0xvd2VyQ2FzZSgpKTtcbiAgICAgICAgaWYgKCFlbnRyeT8uYXBwbGljYWJsZSkge1xuICAgICAgICAgIGVycm9yID0gdGhpcy5tZXNzYWdlKCdJbnZhbGlkJywgYWRkZWQpO1xuICAgICAgICAgIGRhdGEgPSBhd2FpdCBwb3N0Q2FydCgndXBkYXRlJywgeyBkaXNjb3VudDogY29kZXMuZmlsdGVyKChjb2RlKSA9PiBjb2RlICE9PSBhZGRlZCkuam9pbignLCcpIH0pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIG1lc3NhZ2UgPSB0aGlzLm1lc3NhZ2UoJ0FwcGxpZWQnLCBlbnRyeS5jb2RlKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZW5kZXJDYXJ0U2VjdGlvbnMoZGF0YS5zZWN0aW9ucyk7XG4gICAgICBkb2N1bWVudC5kaXNwYXRjaEV2ZW50KG5ldyBDdXN0b21FdmVudCgnY2FydDp1cGRhdGVkJywgeyBkZXRhaWw6IGRhdGEgfSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgZXJyb3IgPSB0aGlzLm1lc3NhZ2UoJ0Vycm9yJyk7XG4gICAgICB0aGlzLnNldEJ1c3koZmFsc2UpO1xuICAgIH1cblxuICAgIGNvbnN0IGN1cnJlbnQgPSAoaW5wdXRJZCAmJiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpbnB1dElkKT8uY2xvc2VzdCgnY2FydC1kaXNjb3VudCcpKSB8fCB0aGlzO1xuICAgIGlmIChlcnJvcikge1xuICAgICAgaWYgKGFkZGVkICYmIGN1cnJlbnQuaW5wdXQpIGN1cnJlbnQuaW5wdXQudmFsdWUgPSBhZGRlZDtcbiAgICAgIGN1cnJlbnQuc2hvd0Vycm9yKGVycm9yKTtcbiAgICAgIGN1cnJlbnQuaW5wdXQ/LmZvY3VzKCk7XG4gICAgfSBlbHNlIGlmIChtZXNzYWdlKSB7XG4gICAgICBzaG93VG9hc3QobWVzc2FnZSk7XG4gICAgICBhbm5vdW5jZShmcmVlU2hpcHBpbmdUZXh0KCkpO1xuICAgICAgY3VycmVudC5pbnB1dD8uZm9jdXMoKTtcbiAgICB9XG4gIH1cblxuICBzZXRCdXN5KGJ1c3kpIHtcbiAgICBjb25zdCBidXR0b24gPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWRpc2NvdW50LWFwcGx5XScpO1xuICAgIGNvbnN0IGxhYmVsID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1kaXNjb3VudC1sYWJlbF0nKTtcbiAgICB0aGlzLnNldEF0dHJpYnV0ZSgnYXJpYS1idXN5JywgU3RyaW5nKGJ1c3kpKTtcbiAgICBpZiAoIWJ1dHRvbiB8fCAhbGFiZWwpIHJldHVybjtcbiAgICBidXR0b24uc2V0QXR0cmlidXRlKCdhcmlhLWJ1c3knLCBTdHJpbmcoYnVzeSkpO1xuICAgIGJ1dHRvbi5kaXNhYmxlZCA9IGJ1c3k7XG4gICAgdGhpcy5pZGxlTGFiZWwgPz89IGxhYmVsLnRleHRDb250ZW50O1xuICAgIGxhYmVsLnRleHRDb250ZW50ID0gYnVzeSA/IHRoaXMuZGF0YXNldC5sYWJlbEJ1c3kgOiB0aGlzLmlkbGVMYWJlbDtcbiAgfVxuXG4gIHNob3dFcnJvcih0ZXh0KSB7XG4gICAgY29uc3QgYm94ID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1kaXNjb3VudC1lcnJvcl0nKTtcbiAgICBpZiAoYm94KSBib3gudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgIGlmICh0ZXh0KSB0aGlzLmlucHV0Py5zZXRBdHRyaWJ1dGUoJ2FyaWEtaW52YWxpZCcsICd0cnVlJyk7XG4gICAgZWxzZSB0aGlzLmlucHV0Py5yZW1vdmVBdHRyaWJ1dGUoJ2FyaWEtaW52YWxpZCcpO1xuICAgIC8vIE5lbCBjYXNzZXR0byBpbCBjYW1wbyDDqCBpbiB1biA8ZGV0YWlscz46IGNvbiB1biBlcnJvcmUgZGV2ZSBlc3NlcmUgdmlzaWJpbGVcbiAgICBjb25zdCBkZXRhaWxzID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdkZXRhaWxzJyk7XG4gICAgaWYgKHRleHQgJiYgZGV0YWlscykgZGV0YWlscy5vcGVuID0gdHJ1ZTtcbiAgfVxufVxuXG4vKipcbiAqIEF0dHJpYnV0aTogc2FsdmF0aSBzZW56YSByaWNhcmljYXJlIGxlIHNlY3Rpb24sIHBlciBub24gcGVyZGVyZSBpbCBjdXJzb3JlLiBMYSByaWNoaWVzdGEgbWFuZGEgc29sbyBpIGNhbXBpIGRlbFxuICogdGVtYSAoU2hvcGlmeSB1bmlzY2UgZ2xpIGFsdHJpKSwgbCdldmVudG8gdnVvbGUgbCdlbGVuY28gY29tcGxldG8sIGF0dHJpYnV0aSBkZWxsZSBhcHAgY29tcHJlc2kuXG4gKi9cbmNsYXNzIENhcnRBdHRyaWJ1dGVzIGV4dGVuZHMgSFRNTEVsZW1lbnQge1xuICBjb25uZWN0ZWRDYWxsYmFjaygpIHtcbiAgICB0aGlzLm9uQ2hhbmdlID0gdGhpcy5vbkNoYW5nZS5iaW5kKHRoaXMpO1xuICAgIHRoaXMub25JbnB1dCA9IHRoaXMub25JbnB1dC5iaW5kKHRoaXMpO1xuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgdGhpcy5vbkNoYW5nZSk7XG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsIHRoaXMub25JbnB1dCk7XG4gIH1cblxuICBkaXNjb25uZWN0ZWRDYWxsYmFjaygpIHtcbiAgICB0aGlzLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsIHRoaXMub25DaGFuZ2UpO1xuICAgIHRoaXMucmVtb3ZlRXZlbnRMaXN0ZW5lcignaW5wdXQnLCB0aGlzLm9uSW5wdXQpO1xuICAgIC8vIFJpLXJlbmRlcmluZyBkdXJhbnRlIGxhIGRpZ2l0YXppb25lOiBpbCBtZXNzYWdnaW8gaW4gc29zcGVzbyBzaSBzYWx2YSBjb211bnF1ZVxuICAgIGlmICh0aGlzLnRpbWVyKSB0aGlzLmVucXVldWVTYXZlKCk7XG4gIH1cblxuICBnZXQgc2F2ZWRWYWx1ZXMoKSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBKU09OLnBhcnNlKHRoaXMuZGF0YXNldC5hdHRyaWJ1dGVzIHx8ICd7fScpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIHt9O1xuICAgIH1cbiAgfVxuXG4gIGdldCBmaWVsZHMoKSB7XG4gICAgcmV0dXJuIHRoaXMucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtYXR0cmlidXRlXScpO1xuICB9XG5cbiAgLyoqIFNlbnphIGNvbmZlemlvbmUgc3B1bnRhdGEgaWwgbWVzc2FnZ2lvIG5vbiB2YWxlLCBhbmNoZSBzZSBpbCB0ZXN0byByZXN0YSBuZWwgY2FtcG8uICovXG4gIGNvbGxlY3QoKSB7XG4gICAgY29uc3QgdmFsdWVzID0ge307XG4gICAgdGhpcy5maWVsZHMuZm9yRWFjaCgoZmllbGQpID0+IHtcbiAgICAgIGlmIChmaWVsZC50eXBlID09PSAnY2hlY2tib3gnKSB2YWx1ZXNbZmllbGQuZGF0YXNldC5hdHRyaWJ1dGVdID0gZmllbGQuY2hlY2tlZCA/IGZpZWxkLnZhbHVlIDogJyc7XG4gICAgICBlbHNlIHZhbHVlc1tmaWVsZC5kYXRhc2V0LmF0dHJpYnV0ZV0gPSBmaWVsZC52YWx1ZS50cmltKCk7XG4gICAgfSk7XG4gICAgY29uc3Qgd3JhcCA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtYXR0cmlidXRlLXdyYXBdJyk7XG4gICAgY29uc3QgbWVzc2FnZSA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtYXR0cmlidXRlLW1lc3NhZ2VdJyk7XG4gICAgaWYgKHdyYXAgJiYgIXdyYXAuY2hlY2tlZCAmJiBtZXNzYWdlKSB2YWx1ZXNbbWVzc2FnZS5kYXRhc2V0LmF0dHJpYnV0ZV0gPSAnJztcbiAgICByZXR1cm4gdmFsdWVzO1xuICB9XG5cbiAgb25JbnB1dChldmVudCkge1xuICAgIGlmICghZXZlbnQudGFyZ2V0Lm1hdGNoZXMoJ1tkYXRhLWF0dHJpYnV0ZS1tZXNzYWdlXScpKSByZXR1cm47XG4gICAgdGhpcy5zZXRTdGF0dXMoJycpO1xuICAgIGNsZWFyVGltZW91dCh0aGlzLnRpbWVyKTtcbiAgICB0aGlzLnRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB0aGlzLmVucXVldWVTYXZlKCksIE5PVEVfREVCT1VOQ0VfTVMpO1xuICB9XG5cbiAgb25DaGFuZ2UoZXZlbnQpIHtcbiAgICBpZiAoZXZlbnQudGFyZ2V0Lm1hdGNoZXMoJ1tkYXRhLWF0dHJpYnV0ZV0nKSkgdGhpcy5lbnF1ZXVlU2F2ZSgpO1xuICB9XG5cbiAgLyoqIFVuYSByaWNoaWVzdGEgYWxsYSB2b2x0YTogZHVlIG1vZGlmaWNoZSByYXZ2aWNpbmF0ZSBub24gYXJyaXZhbm8gaW4gb3JkaW5lIGludmVyc28uICovXG4gIGVucXVldWVTYXZlKCkge1xuICAgIGNsZWFyVGltZW91dCh0aGlzLnRpbWVyKTtcbiAgICB0aGlzLnRpbWVyID0gbnVsbDtcbiAgICB0aGlzLnF1ZXVlID0gKHRoaXMucXVldWUgPz8gUHJvbWlzZS5yZXNvbHZlKCkpLnRoZW4oKCkgPT4gdGhpcy5zYXZlKCkpO1xuICB9XG5cbiAgYXN5bmMgc2F2ZSgpIHtcbiAgICBjb25zdCBkYXRlRmllbGQgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWF0dHJpYnV0ZS1kYXRlXScpO1xuICAgIGNvbnN0IGRhdGVJc0ludmFsaWQgPSBkYXRlRmllbGQgJiYgIWRhdGVGaWVsZC52YWxpZGl0eS52YWxpZDtcbiAgICBpZiAoZGF0ZUlzSW52YWxpZCkgZGF0ZUZpZWxkLnNldEF0dHJpYnV0ZSgnYXJpYS1pbnZhbGlkJywgJ3RydWUnKTtcbiAgICBlbHNlIGRhdGVGaWVsZD8ucmVtb3ZlQXR0cmlidXRlKCdhcmlhLWludmFsaWQnKTtcbiAgICBpZiAoZGF0ZUlzSW52YWxpZCkge1xuICAgICAgdGhpcy5zZXRTdGF0dXMoJycpO1xuICAgICAgdGhpcy5zaG93RXJyb3IodGhpcy5kYXRhc2V0LmRhdGVFcnJvcik7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgdmFsdWVzID0gdGhpcy5jb2xsZWN0KCk7XG4gICAgY29uc3Qgc2F2ZWQgPSB0aGlzLnNhdmVkVmFsdWVzO1xuICAgIHRoaXMuc2hvd0Vycm9yKCcnKTtcbiAgICBpZiAoT2JqZWN0LmVudHJpZXModmFsdWVzKS5ldmVyeSgoW2tleSwgdmFsdWVdKSA9PiAoc2F2ZWRba2V5XSA/PyAnJykgPT09IHZhbHVlKSkgcmV0dXJuO1xuXG4gICAgY29uc3QgbmV4dCA9IE9iamVjdC5mcm9tRW50cmllcyhPYmplY3QuZW50cmllcyh7IC4uLnNhdmVkLCAuLi52YWx1ZXMgfSkuZmlsdGVyKChbLCB2YWx1ZV0pID0+IHZhbHVlICE9PSAnJykpO1xuICAgIHRoaXMuc2V0U3RhdHVzKHRoaXMuZGF0YXNldC5zYXZpbmcpO1xuXG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHdpdGhDYXJ0RXZlbnQoe1xuICAgICAgICAvLyBFbGVtZW50byBnacOgIHNvc3RpdHVpdG8gZGEgdW4gcmktcmVuZGVyaW5nOiBsJ2V2ZW50byBub24gYXJyaXZlcmViYmUgYSBkb2N1bWVudFxuICAgICAgICB0YXJnZXQ6IHRoaXMuaXNDb25uZWN0ZWQgPyB0aGlzIDogZG9jdW1lbnQsXG4gICAgICAgIGV2ZW50Q2xhc3M6ICdDYXJ0QXR0cmlidXRlc1VwZGF0ZUV2ZW50JyxcbiAgICAgICAgcGF5bG9hZDoge1xuICAgICAgICAgIGNvbnRleHQ6IHRoaXMuY2xvc2VzdCgnZGlhbG9nJykgPyAnZGlhbG9nJyA6ICdjYXJ0JyxcbiAgICAgICAgICBhdHRyaWJ1dGVzOiBPYmplY3QuZW50cmllcyhuZXh0KS5tYXAoKFtrZXksIHZhbHVlXSkgPT4gKHsga2V5LCB2YWx1ZSB9KSksXG4gICAgICAgIH0sXG4gICAgICAgIHJ1bjogKCkgPT4gcG9zdENhcnQoJ3VwZGF0ZScsIHsgYXR0cmlidXRlczogdmFsdWVzIH0pLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmRhdGFzZXQuYXR0cmlidXRlcyA9IEpTT04uc3RyaW5naWZ5KG5leHQpO1xuICAgICAgdGhpcy5zZXRTdGF0dXModGhpcy5kYXRhc2V0LnNhdmVkKTtcbiAgICAgIC8vIERvcG8gdW4gcmktcmVuZGVyaW5nIGRpIDxjYXJ0LWl0ZW1zPiBpbCBjb21wb25lbnRlIGluIHBhZ2luYSDDqCB1biBhbHRybywgY29uIGkgdmFsb3JpIGRpIHByaW1hXG4gICAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCdjYXJ0LWF0dHJpYnV0ZXMnKS5mb3JFYWNoKChvdGhlcikgPT4ge1xuICAgICAgICBpZiAob3RoZXIgIT09IHRoaXMpIG90aGVyLmFwcGx5VmFsdWVzKG5leHQpO1xuICAgICAgfSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJbCBtZXNzYWdnaW8gcmVzdGEgbmVsIGNhbXBvLCBwZXIgbm9uIGZhciByaXNjcml2ZXJlIGlsIGNsaWVudGVcbiAgICAgIHRoaXMuYXBwbHlWYWx1ZXMoc2F2ZWQsIHsga2VlcFRleHQ6IHRydWUgfSk7XG4gICAgICB0aGlzLnNldFN0YXR1cygnJyk7XG4gICAgICB0aGlzLnNob3dFcnJvcih0aGlzLmRhdGFzZXQuZXJyb3IpO1xuICAgIH1cbiAgfVxuXG4gIGFwcGx5VmFsdWVzKHZhbHVlcywgeyBrZWVwVGV4dCA9IGZhbHNlIH0gPSB7fSkge1xuICAgIGlmICgha2VlcFRleHQpIHRoaXMuZGF0YXNldC5hdHRyaWJ1dGVzID0gSlNPTi5zdHJpbmdpZnkodmFsdWVzKTtcbiAgICB0aGlzLmZpZWxkcy5mb3JFYWNoKChmaWVsZCkgPT4ge1xuICAgICAgY29uc3QgdmFsdWUgPSB2YWx1ZXNbZmllbGQuZGF0YXNldC5hdHRyaWJ1dGVdID8/ICcnO1xuICAgICAgaWYgKGZpZWxkLnR5cGUgPT09ICdjaGVja2JveCcpIGZpZWxkLmNoZWNrZWQgPSB2YWx1ZSAhPT0gJyc7XG4gICAgICBlbHNlIGlmICgha2VlcFRleHQgfHwgZmllbGQudHlwZSAhPT0gJ3RleHRhcmVhJykgZmllbGQudmFsdWUgPSB2YWx1ZTtcbiAgICB9KTtcbiAgfVxuXG4gIHNldFN0YXR1cyh0ZXh0KSB7XG4gICAgY29uc3Qgc3RhdHVzID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1hdHRyaWJ1dGVzLXN0YXR1c10nKTtcbiAgICBpZiAoc3RhdHVzKSBzdGF0dXMudGV4dENvbnRlbnQgPSB0ZXh0O1xuICB9XG5cbiAgc2hvd0Vycm9yKHRleHQpIHtcbiAgICBjb25zdCBib3ggPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWF0dHJpYnV0ZXMtZXJyb3JdJyk7XG4gICAgaWYgKGJveCkgYm94LnRleHRDb250ZW50ID0gdGV4dDtcbiAgfVxufVxuXG4vKipcbiAqIENvbnNpZ2xpIG5lbCBjYXNzZXR0bzogUHJvZHVjdCBSZWNvbW1lbmRhdGlvbnMgQVBJIChzZWN0aW9ucy9jYXJ0LXJlY29tbWVuZGF0aW9ucy5saXF1aWQpIHBlciBpbCBwcmltbyBwcm9kb3R0b1xuICogZGVsIGNhcnJlbGxvLCByaWNoaWVzdGkgYWxsYSBwcmltYSBhcGVydHVyYS4gPGNhcnQtaXRlbXM+IHNpIHJpLXJlbmRlcml6emEgYSBvZ25pIG1vZGlmaWNhOiBsZSByaXNwb3N0ZSByZXN0YW5vIGluXG4gKiBjYWNoZSBwZXIgVVJMIGUgaSBwcm9kb3R0aSBnacOgIG5lbCBjYXJyZWxsbyAoZGF0YS1pbi1jYXJ0LCBzZW1wcmUgYWdnaW9ybmF0bykgc2kgdG9sZ29ubyBxdWkuXG4gKiBJbnRlbnQgJ2F1dG8nOiBjb21wbGVtZW50YXJpIChkYSBpbXBvc3RhcmUgaW4gU2VhcmNoICYgRGlzY292ZXJ5KSwgc2UgdnVvdGkgY29ycmVsYXRpLlxuICovXG5jb25zdCByZWNvbW1lbmRhdGlvbnNDYWNoZSA9IG5ldyBNYXAoKTtcblxuZnVuY3Rpb24gZmV0Y2hSZWNvbW1lbmRhdGlvbnModXJsKSB7XG4gIGxldCByZXF1ZXN0ID0gcmVjb21tZW5kYXRpb25zQ2FjaGUuZ2V0KHVybCk7XG4gIGlmICghcmVxdWVzdCkge1xuICAgIHJlcXVlc3QgPSBmZXRjaCh1cmwsIHsgcHJpb3JpdHk6ICdsb3cnIH0pLnRoZW4oKHJlc3BvbnNlKSA9PiB7XG4gICAgICBpZiAoIXJlc3BvbnNlLm9rKSB0aHJvdyBuZXcgRXJyb3IoYEhUVFAgJHtyZXNwb25zZS5zdGF0dXN9YCk7XG4gICAgICByZXR1cm4gcmVzcG9uc2UudGV4dCgpO1xuICAgIH0pO1xuICAgIHJlcXVlc3QuY2F0Y2goKCkgPT4gcmVjb21tZW5kYXRpb25zQ2FjaGUuZGVsZXRlKHVybCkpO1xuICAgIHJlY29tbWVuZGF0aW9uc0NhY2hlLnNldCh1cmwsIHJlcXVlc3QpO1xuICB9XG4gIHJldHVybiByZXF1ZXN0O1xufVxuXG5jbGFzcyBDYXJ0UmVjb21tZW5kYXRpb25zIGV4dGVuZHMgSFRNTEVsZW1lbnQge1xuICBjb25uZWN0ZWRDYWxsYmFjaygpIHtcbiAgICB0aGlzLmFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICAgIGNvbnN0IHsgc2lnbmFsIH0gPSB0aGlzLmFib3J0O1xuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignc3VibWl0JywgdGhpcy5vblN1Ym1pdCwgeyBzaWduYWwgfSk7XG4gICAgaWYgKHRoaXMuY2xvc2VzdCgnZGlhbG9nJyk/Lm9wZW4pIHRoaXMubG9hZCgpO1xuICAgIGVsc2UgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignY2FydC1kcmF3ZXI6b3BlbicsICgpID0+IHRoaXMubG9hZCgpLCB7IHNpZ25hbCwgb25jZTogdHJ1ZSB9KTtcbiAgfVxuXG4gIGRpc2Nvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMuYWJvcnQ/LmFib3J0KCk7XG4gIH1cblxuICBhc3luYyByb3dzRm9yKGludGVudCkge1xuICAgIGNvbnN0IHVybCA9IG5ldyBVUkwodGhpcy5kYXRhc2V0LnVybCwgd2luZG93LmxvY2F0aW9uLm9yaWdpbik7XG4gICAgdXJsLnNlYXJjaFBhcmFtcy5zZXQoJ2ludGVudCcsIGludGVudCk7XG4gICAgY29uc3QgaHRtbCA9IG5ldyBET01QYXJzZXIoKS5wYXJzZUZyb21TdHJpbmcoYXdhaXQgZmV0Y2hSZWNvbW1lbmRhdGlvbnModXJsLnRvU3RyaW5nKCkpLCAndGV4dC9odG1sJyk7XG4gICAgY29uc3QgaW5DYXJ0ID0gbmV3IFNldCgodGhpcy5kYXRhc2V0LmluQ2FydCA/PyAnJykuc3BsaXQoJywnKSk7XG4gICAgcmV0dXJuIEFycmF5LmZyb20oaHRtbC5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1yZWNvbW1lbmRhdGlvbnMtbGlzdF0gPiBsaVtkYXRhLXByb2R1Y3QtaWRdJykpLmZpbHRlcihcbiAgICAgIChyb3cpID0+ICFpbkNhcnQuaGFzKHJvdy5kYXRhc2V0LnByb2R1Y3RJZCksXG4gICAgKTtcbiAgfVxuXG4gIGFzeW5jIGxvYWQoKSB7XG4gICAgaWYgKHRoaXMubG9hZGluZykgcmV0dXJuO1xuICAgIHRoaXMubG9hZGluZyA9IHRydWU7XG4gICAgY29uc3QgaW50ZW50ID0gdGhpcy5kYXRhc2V0LmludGVudCB8fCAnYXV0byc7XG4gICAgbGV0IHJvd3MgPSBbXTtcbiAgICB0cnkge1xuICAgICAgcm93cyA9IGF3YWl0IHRoaXMucm93c0ZvcihpbnRlbnQgPT09ICdhdXRvJyA/ICdjb21wbGVtZW50YXJ5JyA6IGludGVudCk7XG4gICAgICBpZiAoIXJvd3MubGVuZ3RoICYmIGludGVudCA9PT0gJ2F1dG8nKSByb3dzID0gYXdhaXQgdGhpcy5yb3dzRm9yKCdyZWxhdGVkJyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByb3dzID0gW107XG4gICAgfVxuICAgIGlmICghdGhpcy5pc0Nvbm5lY3RlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGxpc3QgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXJlY29tbWVuZGF0aW9ucy1saXN0XScpO1xuICAgIGxpc3QucmVwbGFjZUNoaWxkcmVuKC4uLnJvd3Muc2xpY2UoMCwgTnVtYmVyKHRoaXMuZGF0YXNldC5saW1pdCkgfHwgMykubWFwKChyb3cpID0+IGRvY3VtZW50LmltcG9ydE5vZGUocm93LCB0cnVlKSkpO1xuICAgIHRoaXMuaGlkZGVuID0gIWxpc3QuY2hpbGRyZW4ubGVuZ3RoO1xuICAgIHRoaXMucmVtb3ZlQXR0cmlidXRlKCdhcmlhLWJ1c3knKTtcbiAgfVxuXG4gIG9uU3VibWl0ID0gYXN5bmMgKGV2ZW50KSA9PiB7XG4gICAgY29uc3QgZm9ybSA9IGV2ZW50LnRhcmdldC5jbG9zZXN0KCdbZGF0YS1jYXJ0LXJlY29tbWVuZGF0aW9uLWZvcm1dJyk7XG4gICAgaWYgKCFmb3JtKSByZXR1cm47XG4gICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICBjb25zdCBidXR0b24gPSBmb3JtLnF1ZXJ5U2VsZWN0b3IoJ2J1dHRvbltuYW1lPVwiYWRkXCJdJyk7XG4gICAgaWYgKGJ1dHRvbi5nZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScpID09PSAndHJ1ZScpIHJldHVybjtcbiAgICBjb25zdCBlcnJvckJveCA9IGZvcm0ucXVlcnlTZWxlY3RvcignW2RhdGEtcmVjb21tZW5kYXRpb24tZXJyb3JdJyk7XG4gICAgZXJyb3JCb3gudGV4dENvbnRlbnQgPSAnJztcbiAgICBidXR0b24uc2V0QXR0cmlidXRlKCdhcmlhLWJ1c3knLCAndHJ1ZScpO1xuXG4gICAgY29uc3QgZm9ybURhdGEgPSBuZXcgRm9ybURhdGEoZm9ybSk7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCB3aXRoQ2FydEV2ZW50KHtcbiAgICAgICAgdGFyZ2V0OiB0aGlzLFxuICAgICAgICBldmVudENsYXNzOiAnQ2FydExpbmVzVXBkYXRlRXZlbnQnLFxuICAgICAgICBwYXlsb2FkOiB7IGFjdGlvbjogJ2FkZCcsIGNvbnRleHQ6ICdkaWFsb2cnLCBsaW5lczogW3sgbWVyY2hhbmRpc2VJZDogU3RyaW5nKGZvcm1EYXRhLmdldCgnaWQnKSksIHF1YW50aXR5OiAxIH1dIH0sXG4gICAgICAgIHJ1bjogKCkgPT4gcG9zdENhcnQoJ2FkZCcsIGZvcm1EYXRhKSxcbiAgICAgICAgZ2V0Q2FydDogZmV0Y2hBamF4Q2FydCxcbiAgICAgIH0pO1xuICAgICAgLy8gSWwgY2Fzc2V0dG8gc2kgcmktcmVuZGVyaXp6YTogcXVlc3RhIHJpZ2Egc3BhcmlzY2UgZSBpbCBmb2N1cyB2YSBhbCB0aXRvbG9cbiAgICAgIHJlbmRlckNhcnRTZWN0aW9ucyhkYXRhLnNlY3Rpb25zKTtcbiAgICAgIGFubm91bmNlKGAke2RvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWNhcnQtc3RhdHVzXScpPy5kYXRhc2V0LnVwZGF0ZWQgPz8gJyd9ICR7ZnJlZVNoaXBwaW5nVGV4dCgpfWAudHJpbSgpKTtcbiAgICAgIGRvY3VtZW50LmRpc3BhdGNoRXZlbnQobmV3IEN1c3RvbUV2ZW50KCdjYXJ0OnVwZGF0ZWQnLCB7IGRldGFpbDogZGF0YSB9KSk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGJ1dHRvbi5yZW1vdmVBdHRyaWJ1dGUoJ2FyaWEtYnVzeScpO1xuICAgICAgZXJyb3JCb3gudGV4dENvbnRlbnQgPSBlcnJvci5kYXRhID8gZXJyb3IubWVzc2FnZSA6IChlcnJvckJveC5kYXRhc2V0LmdlbmVyaWNFcnJvciA/PyBlcnJvci5tZXNzYWdlKTtcbiAgICB9XG4gIH07XG59XG5cbmNsYXNzIENhcnREcmF3ZXIgZXh0ZW5kcyBIVE1MRWxlbWVudCB7XG4gIGNvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMuZGlhbG9nID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdkaWFsb2cnKTtcbiAgICB0aGlzLm9uRG9jdW1lbnRDbGljayA9IHRoaXMub25Eb2N1bWVudENsaWNrLmJpbmQodGhpcyk7XG4gICAgdGhpcy5vcGVuID0gdGhpcy5vcGVuLmJpbmQodGhpcyk7XG5cbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHRoaXMub25Eb2N1bWVudENsaWNrKTtcbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdjYXJ0Oml0ZW0tYWRkZWQnLCB0aGlzLm9wZW4pO1xuXG4gICAgLy8gTGEgcGFnaW5hIHJpcHJpc3RpbmF0YSBkYWwgYmZjYWNoZSBub24gZGV2ZSByaWFwcGFyaXJlIGNvbiBpbCBjYXNzZXR0byBhcGVydG9cbiAgICB0aGlzLm9uUGFnZUhpZGUgPSAoKSA9PiB0aGlzLmNsb3NlKCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgdGhpcy5vblBhZ2VIaWRlKTtcbiAgfVxuXG4gIGRpc2Nvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5vbkRvY3VtZW50Q2xpY2spO1xuICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2NhcnQ6aXRlbS1hZGRlZCcsIHRoaXMub3Blbik7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgdGhpcy5vblBhZ2VIaWRlKTtcbiAgfVxuXG4gIG9wZW4oKSB7XG4gICAgaWYgKHRoaXMuZGlhbG9nLm9wZW4pIHJldHVybjtcbiAgICB0aGlzLmRpYWxvZy5zaG93TW9kYWwoKTtcbiAgICBkb2N1bWVudC5kaXNwYXRjaEV2ZW50KG5ldyBDdXN0b21FdmVudCgnY2FydC1kcmF3ZXI6b3BlbicpKTtcbiAgfVxuXG4gIGNsb3NlKCkge1xuICAgIHRoaXMuZGlhbG9nLmNsb3NlKCk7XG4gIH1cblxuICBvbkRvY3VtZW50Q2xpY2soZXZlbnQpIHtcbiAgICBpZiAoZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWNhcnQtZHJhd2VyLWNsb3NlXScpKSB7XG4gICAgICB0aGlzLmNsb3NlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIC8vIEN0cmwvQ21kK2NsaWMgYXByZSBjb211bnF1ZSBsYSBwYWdpbmFcbiAgICBjb25zdCB0cmlnZ2VyID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWhlYWRlci1jYXJ0XScpO1xuICAgIGlmICh0cmlnZ2VyICYmICFldmVudC5tZXRhS2V5ICYmICFldmVudC5jdHJsS2V5ICYmICFldmVudC5zaGlmdEtleSkge1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMub3BlbigpO1xuICAgIH1cbiAgfVxufVxuXG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgnY2FydC1pdGVtcycpKSBjdXN0b21FbGVtZW50cy5kZWZpbmUoJ2NhcnQtaXRlbXMnLCBDYXJ0SXRlbXMpO1xuaWYgKCFjdXN0b21FbGVtZW50cy5nZXQoJ2NhcnQtZHJhd2VyJykpIGN1c3RvbUVsZW1lbnRzLmRlZmluZSgnY2FydC1kcmF3ZXInLCBDYXJ0RHJhd2VyKTtcbmlmICghY3VzdG9tRWxlbWVudHMuZ2V0KCdjYXJ0LWRpc2NvdW50JykpIGN1c3RvbUVsZW1lbnRzLmRlZmluZSgnY2FydC1kaXNjb3VudCcsIENhcnREaXNjb3VudCk7XG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgnY2FydC1hdHRyaWJ1dGVzJykpIGN1c3RvbUVsZW1lbnRzLmRlZmluZSgnY2FydC1hdHRyaWJ1dGVzJywgQ2FydEF0dHJpYnV0ZXMpO1xuaWYgKCFjdXN0b21FbGVtZW50cy5nZXQoJ2NhcnQtcmVjb21tZW5kYXRpb25zJykpIGN1c3RvbUVsZW1lbnRzLmRlZmluZSgnY2FydC1yZWNvbW1lbmRhdGlvbnMnLCBDYXJ0UmVjb21tZW5kYXRpb25zKTtcbiJdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7QUFxQkEsSUFBTSx1QkFBdUI7QUFDN0IsSUFBTSxtQkFBbUI7QUFFekIsSUFBTSxrQkFBa0I7Q0FBRSxNQUFNO0NBQVEsZ0JBQWdCO0NBQUssUUFBUTtBQUFFOztBQUd2RSxTQUFTLG1CQUFtQjtDQUMxQixPQUFPLFNBQVMsY0FBYywyQkFBMkIsQ0FBQyxFQUFFLFlBQVksS0FBSyxDQUFDLENBQUMsUUFBUSxRQUFRLEdBQUcsS0FBSztBQUN6RztBQUVBLElBQU0sWUFBTixjQUF3QixZQUFZO0NBQ2xDLG9CQUFvQjtFQUNsQixLQUFLLHlCQUFTLElBQUksSUFBSTtFQUN0QixLQUFLLFdBQVcsS0FBSyxTQUFTLEtBQUssSUFBSTtFQUN2QyxLQUFLLFVBQVUsS0FBSyxRQUFRLEtBQUssSUFBSTtFQUNyQyxLQUFLLFVBQVUsS0FBSyxRQUFRLEtBQUssSUFBSTtFQUNyQyxLQUFLLHFCQUFxQixLQUFLLG1CQUFtQixLQUFLLElBQUk7RUFDM0QsS0FBSyxpQkFBaUIsVUFBVSxLQUFLLFFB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