const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./toast.HC2502xD.js","./es.iJPt2S-F.js","./resolve-elements.BqurfTi0.js","./animate-style.fRmUAMjm.js","./linear.Dj-FxXQr.js","./spring.D11BzKLv.js","./reduced-motion.C2u-BlND.js"])))=>i.map(i=>d[i]);
import { a as withProductSelectEvent, d as renderCartSections, l as postCart, r as withCartEvent, t as fetchAjaxCart } from "./standard-events.CZItH84p.js";
import { t as __vitePreload } from "./preload-helper.DDTdSCVL.js";
// frontend/scripts/product-card.js
/**
* <product-card>: selettore varianti della card (senza JS non compare). Al cambio la card si richiede con
* section_id=product-card all'URL della variante o del prodotto collegato (combined listing) e si sostituiscono le
* [data-card-part]. Risposte in cache per URL, richieste già all'hover o al focus.
* Aggiunta rapida: il form [data-quick-add-form] va in cart/add.js come il form della pagina prodotto.
* Importato da theme.js (e dalle section che inseriscono card) se una card ha campioni o aggiunta rapida.
*/
var ADDED_STATE_MS = 2e3;
var SECTION_ID = "product-card";
var cache = /* @__PURE__ */ new Map();
function load(url) {
	let request = cache.get(url);
	if (!request) {
		request = fetch(url).then((response) => {
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			return response.text();
		});
		request.catch(() => cache.delete(url));
		cache.set(url, request);
	}
	return request;
}
var ProductCard = class extends HTMLElement {
	connectedCallback() {
		this.abort = new AbortController();
		const { signal } = this.abort;
		this.addEventListener("change", this.onChange, { signal });
		this.addEventListener("pointerover", this.onIntent, { signal });
		this.addEventListener("focusin", this.onIntent, { signal });
		this.addEventListener("submit", this.onSubmit, { signal });
	}
	disconnectedCallback() {
		this.abort?.abort();
	}
	sourceUrl(input) {
		const { productUrl, variantId, optionValueId } = input.dataset;
		const url = new URL(productUrl || this.dataset.productUrl, window.location.origin);
		if (!productUrl) {
			if (variantId) url.searchParams.set("variant", variantId);
			else url.searchParams.set("option_values", optionValueId);
		}
		url.searchParams.set("section_id", SECTION_ID);
		return url.toString();
	}
	onIntent = (event) => {
		const input = event.target.closest("label")?.control ?? event.target.closest("input[data-option-value-id]");
		if (input?.matches("[data-option-value-id]") && !input.disabled) load(this.sourceUrl(input)).catch(() => {});
	};
	onChange = (event) => {
		const input = event.target.closest("input[data-option-value-id]");
		if (input) this.select(input);
	};
	async select(input) {
		const request = this.request = Symbol();
		this.setAttribute("aria-busy", "true");
		try {
			await withProductSelectEvent({
				target: this,
				product: {
					id: this.dataset.productGid,
					title: this.dataset.productTitle,
					handle: this.dataset.productHandle
				},
				selectedOptions: [{
					name: input.dataset.optionName,
					value: input.value
				}],
				resolveVariant: async () => {
					const html = new DOMParser().parseFromString(await load(this.sourceUrl(input)), "text/html");
					const next = html.querySelector("product-card");
					if (next && request === this.request) this.update(next);
					const payload = html.querySelector("s-view-event[view-event-payload]")?.getAttribute("view-event-payload");
					return payload ? JSON.parse(payload).product?.selectedVariant ?? null : null;
				}
			});
		} catch (error) {
			console.error("[product-card] aggiornamento della card non riuscito", error);
		} finally {
			if (request === this.request) this.removeAttribute("aria-busy");
		}
	}
	onSubmit = async (event) => {
		const form = event.target.closest("[data-quick-add-form]");
		if (!form) return;
		event.preventDefault();
		const button = form.querySelector("[data-quick-add]");
		if (button.getAttribute("aria-busy") === "true") return;
		const formData = new FormData(form);
		const label = button.getAttribute("aria-label");
		button.setAttribute("aria-busy", "true");
		try {
			const data = await withCartEvent({
				target: this,
				eventClass: "CartLinesUpdateEvent",
				payload: {
					action: "add",
					context: "product",
					lines: [{
						merchandiseId: String(formData.get("id")),
						quantity: 1
					}]
				},
				run: () => postCart("add", formData),
				getCart: fetchAjaxCart
			});
			renderCartSections(data.sections);
			button.removeAttribute("aria-busy");
			button.dataset.state = "added";
			button.setAttribute("aria-label", button.dataset.labelAdded);
			setTimeout(() => {
				delete button.dataset.state;
				button.setAttribute("aria-label", label);
			}, ADDED_STATE_MS);
			document.dispatchEvent(new CustomEvent("cart:item-added", { detail: data }));
			if (!customElements.get("cart-drawer")) {
				const { showCartAddedToast } = await __vitePreload(async () => {
					const { showCartAddedToast } = await import("./toast.HC2502xD.js").then((n) => n.r);
					return { showCartAddedToast };
				}, __vite__mapDeps([0,1,2,3,4,5,6]), import.meta.url);
				showCartAddedToast();
			}
		} catch (error) {
			button.removeAttribute("aria-busy");
			const { showToast } = await __vitePreload(async () => {
				const { showToast } = await import("./toast.HC2502xD.js").then((n) => n.r);
				return { showToast };
			}, __vite__mapDeps([0,1,2,3,4,5,6]), import.meta.url);
			showToast(error.data ? error.message : button.dataset.errorMessage, { tone: "error" });
		}
	};
	update(next) {
		this.querySelectorAll("[data-card-part]").forEach((part) => {
			const replacement = next.querySelector(`[data-card-part="${part.dataset.cardPart}"]`);
			if (!replacement) return;
			const current = part.querySelector("img[sizes]");
			if (current) replacement.querySelectorAll("img[sizes]").forEach((image) => {
				image.sizes = current.sizes;
				image.loading = "eager";
			});
			part.replaceChildren(...replacement.childNodes);
		});
		const href = next.querySelector("[data-card-link]")?.getAttribute("href");
		if (!href) return;
		this.querySelectorAll("[data-card-link]").forEach((link) => link.setAttribute("href", href));
		this.querySelectorAll("[data-quick-view-url]").forEach((trigger) => trigger.dataset.quickViewUrl = href);
	}
};
if (!customElements.get("product-card")) customElements.define("product-card", ProductCard);


//# sourceMappingURL=data:application/json;base64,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TyxzQkFBYTs7O0lBQ3pELG1CQUFtQjtHQUNyQjtFQUNGLFNBQVMsT0FBTztHQUNkLE9BQU8sZ0JBQWdCLFdBQVc7R0FDbEMsTUFBTSxFQUFFO0lBQUYsUUFBRSxjQUFjLE1BQU0sT0FBTyxzQkFBYTs7O0dBQ2hELFVBQVUsTUFBTSxPQUFPLE1BQU0sVUFBVSxPQUFPLFFBQVEsY0FBYyxFQUFFLE1BQU0sUUFBUSxDQUFDO0VBQ3ZGO0NBQ0Y7Q0FFQSxPQUFPLE1BQU07RUFDWCxLQUFLLGlCQUFpQixrQkFBa0IsQ0FBQyxDQUFDLFNBQVMsU0FBUztHQUMxRCxNQUFNLGNBQWMsS0FBSyxjQUFjLG9CQUFvQixLQUFLLFFBQVEsU0FBUyxHQUFHO0dBQ3BGLElBQUksQ0FBQyxhQUFhO0dBRWxCLE1BQU0sVUFBVSxLQUFLLGNBQWMsWUFBWTtHQUMvQyxJQUFJLFNBQ0YsWUFBWSxpQkFBaUIsWUFBWSxDQUFDLENBQUMsU0FBUyxVQUFVO0lBQzVELE1BQU0sUUFBUSxRQUFRO0lBQ3RCLE1BQU0sVUFBVTtHQUNsQixDQUFDO0dBR0gsS0FBSyxnQkFBZ0IsR0FBRyxZQUFZLFVBQVU7RUFDaEQsQ0FBQztFQUVELE1BQU0sT0FBTyxLQUFLLGNBQWMsa0JBQWtCLENBQUMsRUFBRSxhQUFhLE1BQU07RUFDeEUsSUFBSSxDQUFDLE1BQU07RUFDWCxLQUFLLGlCQUFpQixrQkFBa0IsQ0FBQyxDQUFDLFNBQVMsU0FBUyxLQUFLLGFBQWEsUUFBUSxJQUFJLENBQUM7RUFDM0YsS0FBSyxpQkFBaUIsdUJBQXVCLENBQUMsQ0FBQyxTQUFTLFlBQWEsUUFBUSxRQUFRLGVBQWUsSUFBSztDQUMzRztBQUNGO0FBRUEsSUFBSSxDQUFDLGVBQWUsSUFBSSxjQUFjLEdBQ3BDLGVBQWUsT0FBTyxnQkFBZ0IsV0FBVyIsIm5hbWVzIjpbXSwiaWdub3JlTGlzdCI6W10sInNvdXJjZXMiOlsiLi4vZnJvbnRlbmQvc2NyaXB0cy9wcm9kdWN0LWNhcmQuanMiXSwic291cmNlc0NvbnRlbnQiOlsiLyoqXG4gKiA8cHJvZHVjdC1jYXJkPjogc2VsZXR0b3JlIHZhcmlhbnRpIGRlbGxhIGNhcmQgKHNlbnphIEpTIG5vbiBjb21wYXJlKS4gQWwgY2FtYmlvIGxhIGNhcmQgc2kgcmljaGllZGUgY29uXG4gKiBzZWN0aW9uX2lkPXByb2R1Y3QtY2FyZCBhbGwnVVJMIGRlbGxhIHZhcmlhbnRlIG8gZGVsIHByb2RvdHRvIGNvbGxlZ2F0byAoY29tYmluZWQgbGlzdGluZykgZSBzaSBzb3N0aXR1aXNjb25vIGxlXG4gKiBbZGF0YS1jYXJkLXBhcnRdLiBSaXNwb3N0ZSBpbiBjYWNoZSBwZXIgVVJMLCByaWNoaWVzdGUgZ2nDoCBhbGwnaG92ZXIgbyBhbCBmb2N1cy5cbiAqIEFnZ2l1bnRhIHJhcGlkYTogaWwgZm9ybSBbZGF0YS1xdWljay1hZGQtZm9ybV0gdmEgaW4gY2FydC9hZGQuanMgY29tZSBpbCBmb3JtIGRlbGxhIHBhZ2luYSBwcm9kb3R0by5cbiAqIEltcG9ydGF0byBkYSB0aGVtZS5qcyAoZSBkYWxsZSBzZWN0aW9uIGNoZSBpbnNlcmlzY29ubyBjYXJkKSBzZSB1bmEgY2FyZCBoYSBjYW1waW9uaSBvIGFnZ2l1bnRhIHJhcGlkYS5cbiAqL1xuXG5pbXBvcnQgeyBwb3N0Q2FydCwgcmVuZGVyQ2FydFNlY3Rpb25zIH0gZnJvbSAnLi9jYXJ0LWFwaS5qcyc7XG5pbXBvcnQgeyBmZXRjaEFqYXhDYXJ0LCB3aXRoQ2FydEV2ZW50LCB3aXRoUHJvZHVjdFNlbGVjdEV2ZW50IH0gZnJvbSAnLi9zdGFuZGFyZC1ldmVudHMuanMnO1xuXG5jb25zdCBBRERFRF9TVEFURV9NUyA9IDIwMDA7XG5cbmNvbnN0IFNFQ1RJT05fSUQgPSAncHJvZHVjdC1jYXJkJztcbmNvbnN0IGNhY2hlID0gbmV3IE1hcCgpO1xuXG5mdW5jdGlvbiBsb2FkKHVybCkge1xuICBsZXQgcmVxdWVzdCA9IGNhY2hlLmdldCh1cmwpO1xuICBpZiAoIXJlcXVlc3QpIHtcbiAgICByZXF1ZXN0ID0gZmV0Y2godXJsKS50aGVuKChyZXNwb25zZSkgPT4ge1xuICAgICAgaWYgKCFyZXNwb25zZS5vaykgdGhyb3cgbmV3IEVycm9yKGBIVFRQICR7cmVzcG9uc2Uuc3RhdHVzfWApO1xuICAgICAgcmV0dXJuIHJlc3BvbnNlLnRleHQoKTtcbiAgICB9KTtcbiAgICByZXF1ZXN0LmNhdGNoKCgpID0+IGNhY2hlLmRlbGV0ZSh1cmwpKTtcbiAgICBjYWNoZS5zZXQodXJsLCByZXF1ZXN0KTtcbiAgfVxuICByZXR1cm4gcmVxdWVzdDtcbn1cblxuY2xhc3MgUHJvZHVjdENhcmQgZXh0ZW5kcyBIVE1MRWxlbWVudCB7XG4gIGNvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMuYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gICAgY29uc3QgeyBzaWduYWwgfSA9IHRoaXMuYWJvcnQ7XG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCB0aGlzLm9uQ2hhbmdlLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJvdmVyJywgdGhpcy5vbkludGVudCwgeyBzaWduYWwgfSk7XG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdmb2N1c2luJywgdGhpcy5vbkludGVudCwgeyBzaWduYWwgfSk7XG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdzdWJtaXQnLCB0aGlzLm9uU3VibWl0LCB7IHNpZ25hbCB9KTtcbiAgfVxuXG4gIGRpc2Nvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMuYWJvcnQ/LmFib3J0KCk7XG4gIH1cblxuICBzb3VyY2VVcmwoaW5wdXQpIHtcbiAgICBjb25zdCB7IHByb2R1Y3RVcmwsIHZhcmlhbnRJZCwgb3B0aW9uVmFsdWVJZCB9ID0gaW5wdXQuZGF0YXNldDtcbiAgICBjb25zdCB1cmwgPSBuZXcgVVJMKHByb2R1Y3RVcmwgfHwgdGhpcy5kYXRhc2V0LnByb2R1Y3RVcmwsIHdpbmRvdy5sb2NhdGlvbi5vcmlnaW4pO1xuICAgIGlmICghcHJvZHVjdFVybCkge1xuICAgICAgaWYgKHZhcmlhbnRJZCkgdXJsLnNlYXJjaFBhcmFtcy5zZXQoJ3ZhcmlhbnQnLCB2YXJpYW50SWQpO1xuICAgICAgZWxzZSB1cmwuc2VhcmNoUGFyYW1zLnNldCgnb3B0aW9uX3ZhbHVlcycsIG9wdGlvblZhbHVlSWQpO1xuICAgIH1cbiAgICB1cmwuc2VhcmNoUGFyYW1zLnNldCgnc2VjdGlvbl9pZCcsIFNFQ1RJT05fSUQpO1xuICAgIHJldHVybiB1cmwudG9TdHJpbmcoKTtcbiAgfVxuXG4gIG9uSW50ZW50ID0gKGV2ZW50KSA9PiB7XG4gICAgY29uc3QgaW5wdXQgPSBldmVudC50YXJnZXQuY2xvc2VzdCgnbGFiZWwnKT8uY29udHJvbCA/PyBldmVudC50YXJnZXQuY2xvc2VzdCgnaW5wdXRbZGF0YS1vcHRpb24tdmFsdWUtaWRdJyk7XG4gICAgaWYgKGlucHV0Py5tYXRjaGVzKCdbZGF0YS1vcHRpb24tdmFsdWUtaWRdJykgJiYgIWlucHV0LmRpc2FibGVkKSBsb2FkKHRoaXMuc291cmNlVXJsKGlucHV0KSkuY2F0Y2goKCkgPT4ge30pO1xuICB9O1xuXG4gIG9uQ2hhbmdlID0gKGV2ZW50KSA9PiB7XG4gICAgY29uc3QgaW5wdXQgPSBldmVudC50YXJnZXQuY2xvc2VzdCgnaW5wdXRbZGF0YS1vcHRpb24tdmFsdWUtaWRdJyk7XG4gICAgaWYgKGlucHV0KSB0aGlzLnNlbGVjdChpbnB1dCk7XG4gIH07XG5cbiAgYXN5bmMgc2VsZWN0KGlucHV0KSB7XG4gICAgY29uc3QgcmVxdWVzdCA9ICh0aGlzLnJlcXVlc3QgPSBTeW1ib2woKSk7XG4gICAgdGhpcy5zZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScsICd0cnVlJyk7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHdpdGhQcm9kdWN0U2VsZWN0RXZlbnQoe1xuICAgICAgICB0YXJnZXQ6IHRoaXMsXG4gICAgICAgIHByb2R1Y3Q6IHsgaWQ6IHRoaXMuZGF0YXNldC5wcm9kdWN0R2lkLCB0aXRsZTogdGhpcy5kYXRhc2V0LnByb2R1Y3RUaXRsZSwgaGFuZGxlOiB0aGlzLmRhdGFzZXQucHJvZHVjdEhhbmRsZSB9LFxuICAgICAgICBzZWxlY3RlZE9wdGlvbnM6IFt7IG5hbWU6IGlucHV0LmRhdGFzZXQub3B0aW9uTmFtZSwgdmFsdWU6IGlucHV0LnZhbHVlIH1dLFxuICAgICAgICByZXNvbHZlVmFyaWFudDogYXN5bmMgKCkgPT4ge1xuICAgICAgICAgIGNvbnN0IGh0bWwgPSBuZXcgRE9NUGFyc2VyKCkucGFyc2VGcm9tU3RyaW5nKGF3YWl0IGxvYWQodGhpcy5zb3VyY2VVcmwoaW5wdXQpKSwgJ3RleHQvaHRtbCcpO1xuICAgICAgICAgIGNvbnN0IG5leHQgPSBodG1sLnF1ZXJ5U2VsZWN0b3IoJ3Byb2R1Y3QtY2FyZCcpO1xuICAgICAgICAgIC8vIFVuYSBzY2VsdGEgcGnDuSByZWNlbnRlIHZpbmNlOiBsJ2V2ZW50byBzaSByaXNvbHZlIGNvbXVucXVlLCBsYSBjYXJkIG5vbiBjYW1iaWFcbiAgICAgICAgICBpZiAobmV4dCAmJiByZXF1ZXN0ID09PSB0aGlzLnJlcXVlc3QpIHRoaXMudXBkYXRlKG5leHQpO1xuICAgICAgICAgIGNvbnN0IHBheWxvYWQgPSBodG1sLnF1ZXJ5U2VsZWN0b3IoJ3Mtdmlldy1ldmVudFt2aWV3LWV2ZW50LXBheWxvYWRdJyk/LmdldEF0dHJpYnV0ZSgndmlldy1ldmVudC1wYXlsb2FkJyk7XG4gICAgICAgICAgcmV0dXJuIHBheWxvYWQgPyBKU09OLnBhcnNlKHBheWxvYWQpLnByb2R1Y3Q/LnNlbGVjdGVkVmFyaWFudCA/PyBudWxsIDogbnVsbDtcbiAgICAgICAgfSxcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbcHJvZHVjdC1jYXJkXSBhZ2dpb3JuYW1lbnRvIGRlbGxhIGNhcmQgbm9uIHJpdXNjaXRvJywgZXJyb3IpO1xuICAgIH0gZmluYWxseSB7XG4gICAgICBpZiAocmVxdWVzdCA9PT0gdGhpcy5yZXF1ZXN0KSB0aGlzLnJlbW92ZUF0dHJpYnV0ZSgnYXJpYS1idXN5Jyk7XG4gICAgfVxuICB9XG5cbiAgb25TdWJtaXQgPSBhc3luYyAoZXZlbnQpID0+IHtcbiAgICBjb25zdCBmb3JtID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLXF1aWNrLWFkZC1mb3JtXScpO1xuICAgIGlmICghZm9ybSkgcmV0dXJuO1xuICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gICAgY29uc3QgYnV0dG9uID0gZm9ybS5xdWVyeVNlbGVjdG9yKCdbZGF0YS1xdWljay1hZGRdJyk7XG4gICAgaWYgKGJ1dHRvbi5nZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScpID09PSAndHJ1ZScpIHJldHVybjtcblxuICAgIGNvbnN0IGZvcm1EYXRhID0gbmV3IEZvcm1EYXRhKGZvcm0pO1xuICAgIGNvbnN0IGxhYmVsID0gYnV0dG9uLmdldEF0dHJpYnV0ZSgnYXJpYS1sYWJlbCcpO1xuICAgIGJ1dHRvbi5zZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScsICd0cnVlJyk7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCB3aXRoQ2FydEV2ZW50KHtcbiAgICAgICAgdGFyZ2V0OiB0aGlzLFxuICAgICAgICBldmVudENsYXNzOiAnQ2FydExpbmVzVXBkYXRlRXZlbnQnLFxuICAgICAgICAvLyBDb250ZXN0aSBhbW1lc3NpOiBwcm9kdWN0IHwgY2FydCB8IGRpYWxvZzsgbCdhZ2dpdW50YSBkYWxsYSBjYXJkIMOoIHVuYSBzY2VsdGEgc3VsIHByb2RvdHRvXG4gICAgICAgIHBheWxvYWQ6IHsgYWN0aW9uOiAnYWRkJywgY29udGV4dDogJ3Byb2R1Y3QnLCBsaW5lczogW3sgbWVyY2hhbmRpc2VJZDogU3RyaW5nKGZvcm1EYXRhLmdldCgnaWQnKSksIHF1YW50aXR5OiAxIH1dIH0sXG4gICAgICAgIHJ1bjogKCkgPT4gcG9zdENhcnQoJ2FkZCcsIGZvcm1EYXRhKSxcbiAgICAgICAgZ2V0Q2FydDogZmV0Y2hBamF4Q2FydCxcbiAgICAgIH0pO1xuICAgICAgcmVuZGVyQ2FydFNlY3Rpb25zKGRhdGEuc2VjdGlvbnMpO1xuICAgICAgYnV0dG9uLnJlbW92ZUF0dHJpYnV0ZSgnYXJpYS1idXN5Jyk7XG4gICAgICBidXR0b24uZGF0YXNldC5zdGF0ZSA9ICdhZGRlZCc7XG4gICAgICBidXR0b24uc2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJywgYnV0dG9uLmRhdGFzZXQubGFiZWxBZGRlZCk7XG4gICAgICBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgZGVsZXRlIGJ1dHRvbi5kYXRhc2V0LnN0YXRlO1xuICAgICAgICBidXR0b24uc2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJywgbGFiZWwpO1xuICAgICAgfSwgQURERURfU1RBVEVfTVMpO1xuXG4gICAgICBkb2N1bWVudC5kaXNwYXRjaEV2ZW50KG5ldyBDdXN0b21FdmVudCgnY2FydDppdGVtLWFkZGVkJywgeyBkZXRhaWw6IGRhdGEgfSkpO1xuICAgICAgLy8gQ2Fzc2V0dG8gYXNzZW50ZSBvIG5vbiBhbmNvcmEgZGVmaW5pdG8gKGNhcnQuanMgw6ggZGlmZmVyaXRvKTogaWwgdG9hc3Qgw6ggbCd1bmljbyByaXNjb250cm9cbiAgICAgIGlmICghY3VzdG9tRWxlbWVudHMuZ2V0KCdjYXJ0LWRyYXdlcicpKSB7XG4gICAgICAgIGNvbnN0IHsgc2hvd0NhcnRBZGRlZFRvYXN0IH0gPSBhd2FpdCBpbXBvcnQoJy4vdG9hc3QuanMnKTtcbiAgICAgICAgc2hvd0NhcnRBZGRlZFRvYXN0KCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGJ1dHRvbi5yZW1vdmVBdHRyaWJ1dGUoJ2FyaWEtYnVzeScpO1xuICAgICAgY29uc3QgeyBzaG93VG9hc3QgfSA9IGF3YWl0IGltcG9ydCgnLi90b2FzdC5qcycpO1xuICAgICAgc2hvd1RvYXN0KGVycm9yLmRhdGEgPyBlcnJvci5tZXNzYWdlIDogYnV0dG9uLmRhdGFzZXQuZXJyb3JNZXNzYWdlLCB7IHRvbmU6ICdlcnJvcicgfSk7XG4gICAgfVxuICB9O1xuXG4gIHVwZGF0ZShuZXh0KSB7XG4gICAgdGhpcy5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1jYXJkLXBhcnRdJykuZm9yRWFjaCgocGFydCkgPT4ge1xuICAgICAgY29uc3QgcmVwbGFjZW1lbnQgPSBuZXh0LnF1ZXJ5U2VsZWN0b3IoYFtkYXRhLWNhcmQtcGFydD1cIiR7cGFydC5kYXRhc2V0LmNhcmRQYXJ0fVwiXWApO1xuICAgICAgaWYgKCFyZXBsYWNlbWVudCkgcmV0dXJuO1xuICAgICAgLy8gYHNpemVzYCBkZWwgY29udGVzdG8gKGdyaWdsaWEsIGdhbGxlcmlhKTogaWwgc2VydmVyIG5vbiBsbyBjb25vc2NlXG4gICAgICBjb25zdCBjdXJyZW50ID0gcGFydC5xdWVyeVNlbGVjdG9yKCdpbWdbc2l6ZXNdJyk7XG4gICAgICBpZiAoY3VycmVudCkge1xuICAgICAgICByZXBsYWNlbWVudC5xdWVyeVNlbGVjdG9yQWxsKCdpbWdbc2l6ZXNdJykuZm9yRWFjaCgoaW1hZ2UpID0+IHtcbiAgICAgICAgICBpbWFnZS5zaXplcyA9IGN1cnJlbnQuc2l6ZXM7XG4gICAgICAgICAgaW1hZ2UubG9hZGluZyA9ICdlYWdlcic7XG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgLy8gSWwgY29udGVudXRvLCBub24gbCdlbGVtZW50bzogcmVzdGFubyBsZSBjbGFzc2kgZGVsIGNvbnRlc3RvIChlcy4gbGF5b3V0ICdmaWxsJylcbiAgICAgIHBhcnQucmVwbGFjZUNoaWxkcmVuKC4uLnJlcGxhY2VtZW50LmNoaWxkTm9kZXMpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgaHJlZiA9IG5leHQucXVlcnlTZWxlY3RvcignW2RhdGEtY2FyZC1saW5rXScpPy5nZXRBdHRyaWJ1dGUoJ2hyZWYnKTtcbiAgICBpZiAoIWhyZWYpIHJldHVybjtcbiAgICB0aGlzLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWNhcmQtbGlua10nKS5mb3JFYWNoKChsaW5rKSA9PiBsaW5rLnNldEF0dHJpYnV0ZSgnaHJlZicsIGhyZWYpKTtcbiAgICB0aGlzLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLXF1aWNrLXZpZXctdXJsXScpLmZvckVhY2goKHRyaWdnZXIpID0+ICh0cmlnZ2VyLmRhdGFzZXQucXVpY2tWaWV3VXJsID0gaHJlZikpO1xuICB9XG59XG5cbmlmICghY3VzdG9tRWxlbWVudHMuZ2V0KCdwcm9kdWN0LWNhcmQnKSkge1xuICBjdXN0b21FbGVtZW50cy5kZWZpbmUoJ3Byb2R1Y3QtY2FyZCcsIFByb2R1Y3RDYXJkKTtcbn1cbiJdLCJmaWxlIjoicHJvZHVjdC1jYXJkLkNBN1MwMUZwLmpzIn0=