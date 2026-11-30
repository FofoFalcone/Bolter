import { o as __exportAll } from "./es.iJPt2S-F.js";
import { t as animateMini } from "./animate-style.fRmUAMjm.js";
import { t as spring } from "./spring.D11BzKLv.js";
import { t as prefersReducedMotion } from "./reduced-motion.RMkcpHt6.js";
// frontend/scripts/toast.js
/**
* Toast: riscontro breve di un'azione che non ha un punto proprio dove mostrarlo. Markup in snippets/toast.liquid.
* Gli errori di un campo o di una riga restano accanto al campo o alla riga: qui solo ciò che non ha un posto vicino.
*
* - Uno alla volta: uno nuovo sostituisce il precedente.
* - popover="manual" (top layer, nessuna chiusura con un clic fuori). Dentro un <dialog> modale va inserito nel dialog:
*   fuori sarebbe inerte, quindi non cliccabile e non annunciato. Lì sta in alto, per non coprire i pulsanti d'azione.
* - Conferme: spariscono dopo 5 s, con il timer fermo sotto il puntatore o col focus dentro. Errori: restano finché non
*   vengono chiusi (WCAG 2.2.1).
* - Lettori di schermo: regione sr-only riempita dopo l'inserimento (una regione live nata già piena spesso non viene
*   letta); il testo visibile è aria-hidden e non viene letto due volte.
*/
var toast_exports = /* @__PURE__ */ __exportAll({ showCartUpdatedToast: () => showCartUpdatedToast });
var AUTO_HIDE_MS = 5e3;
var ANNOUNCE_DELAY_MS = 100;
var ENTER_SPRING = {
	type: spring,
	visualDuration: .35,
	bounce: .15
};
var getTemplate = () => document.getElementById("ToastTemplate");
var active = null;
function hide(toast) {
	clearTimeout(toast.hideTimer);
	if (active === toast) active = null;
	if (prefersReducedMotion()) {
		toast.remove();
		return;
	}
	animateMini(toast, { opacity: [1, 0] }, {
		duration: .15,
		ease: "easeOut"
	}).then(() => toast.remove());
}
/**
* @param {string} message
* @param {{ tone?: 'success' | 'error', action?: { label: string, href: string, onSelect?: () => void } }} [options]
*   `action.onSelect`: al posto della navigazione (es. aprire il cassetto). Ctrl/Cmd/Maiusc+clic seguono comunque il link.
*/
function showToast(message, { tone = "success", action = null } = {}) {
	const template = getTemplate();
	if (!template || !message) return;
	if (active) {
		clearTimeout(active.hideTimer);
		active.remove();
	}
	const toast = template.content.firstElementChild.cloneNode(true);
	const host = [...document.querySelectorAll("dialog:modal")].pop() ?? document.body;
	const fromTop = host !== document.body;
	toast.dataset.tone = tone;
	toast.dataset.placement = fromTop ? "top" : "bottom";
	toast.querySelector("[data-toast-message]").textContent = message;
	if (action) {
		const link = toast.querySelector("[data-toast-action]");
		link.href = action.href;
		link.textContent = action.label;
		if (action.onSelect) link.addEventListener("click", (event) => {
			if (event.metaKey || event.ctrlKey || event.shiftKey) return;
			event.preventDefault();
			hide(toast);
			action.onSelect();
		});
	}
	toast.querySelector("[data-toast-close]").addEventListener("click", () => hide(toast));
	if (tone !== "error") {
		const startTimer = () => {
			clearTimeout(toast.hideTimer);
			toast.hideTimer = setTimeout(() => hide(toast), AUTO_HIDE_MS);
		};
		const stopTimer = () => clearTimeout(toast.hideTimer);
		toast.addEventListener("pointerenter", stopTimer);
		toast.addEventListener("pointerleave", startTimer);
		toast.addEventListener("focusin", stopTimer);
		toast.addEventListener("focusout", startTimer);
		startTimer();
	}
	host.append(toast);
	toast.showPopover();
	active = toast;
	const status = toast.querySelector("[data-toast-status]");
	status.setAttribute("role", tone === "error" ? "alert" : "status");
	setTimeout(() => status.textContent = message, ANNOUNCE_DELAY_MS);
	animateMini(toast, { opacity: [0, 1] }, { duration: .2 });
	if (!prefersReducedMotion()) animateMini(toast, { translate: [fromTop ? "0 -1.5rem" : "0 1.5rem", "0 0"] }, ENTER_SPRING);
}
/** Prodotto aggiunto quando non c'è un cassetto che lo mostri (carrello "Pagina"): conferma con il link al carrello. */
function showCartAddedToast() {
	const data = getTemplate()?.dataset;
	if (!data) return;
	showToast(data.cartAdded, { action: {
		label: data.cartView,
		href: data.cartUrl
	} });
}
/**
* Carrello cambiato da un agente o da un'app (Shopify.actions.updateCart) mentre il carrello non è in vista: il
* cliente vede cosa è successo nella sua scheda. "Vai al carrello" apre il cassetto se c'è, altrimenti la pagina.
* @param {{ open: () => void } | null} [drawer] il <cart-drawer>, se il carrello è a cassetto
*/
function showCartUpdatedToast(drawer = null) {
	const data = getTemplate()?.dataset;
	if (!data) return;
	const onSelect = drawer ? () => drawer.open() : void 0;
	showToast(data.cartUpdated, { action: {
		label: data.cartView,
		href: data.cartUrl,
		onSelect
	} });
}
export { showToast as n, toast_exports as r, showCartAddedToast as t };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidG9hc3QuRDIyOVZwazEuanMiLCJuYW1lcyI6W10sInNvdXJjZXMiOlsiLi4vZnJvbnRlbmQvc2NyaXB0cy90b2FzdC5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyIvKipcclxuICogVG9hc3Q6IHJpc2NvbnRybyBicmV2ZSBkaSB1bidhemlvbmUgY2hlIG5vbiBoYSB1biBwdW50byBwcm9wcmlvIGRvdmUgbW9zdHJhcmxvLiBNYXJrdXAgaW4gc25pcHBldHMvdG9hc3QubGlxdWlkLlxyXG4gKiBHbGkgZXJyb3JpIGRpIHVuIGNhbXBvIG8gZGkgdW5hIHJpZ2EgcmVzdGFubyBhY2NhbnRvIGFsIGNhbXBvIG8gYWxsYSByaWdhOiBxdWkgc29sbyBjacOyIGNoZSBub24gaGEgdW4gcG9zdG8gdmljaW5vLlxyXG4gKlxyXG4gKiAtIFVubyBhbGxhIHZvbHRhOiB1bm8gbnVvdm8gc29zdGl0dWlzY2UgaWwgcHJlY2VkZW50ZS5cclxuICogLSBwb3BvdmVyPVwibWFudWFsXCIgKHRvcCBsYXllciwgbmVzc3VuYSBjaGl1c3VyYSBjb24gdW4gY2xpYyBmdW9yaSkuIERlbnRybyB1biA8ZGlhbG9nPiBtb2RhbGUgdmEgaW5zZXJpdG8gbmVsIGRpYWxvZzpcclxuICogICBmdW9yaSBzYXJlYmJlIGluZXJ0ZSwgcXVpbmRpIG5vbiBjbGljY2FiaWxlIGUgbm9uIGFubnVuY2lhdG8uIEzDrCBzdGEgaW4gYWx0bywgcGVyIG5vbiBjb3ByaXJlIGkgcHVsc2FudGkgZCdhemlvbmUuXHJcbiAqIC0gQ29uZmVybWU6IHNwYXJpc2Nvbm8gZG9wbyA1IHMsIGNvbiBpbCB0aW1lciBmZXJtbyBzb3R0byBpbCBwdW50YXRvcmUgbyBjb2wgZm9jdXMgZGVudHJvLiBFcnJvcmk6IHJlc3Rhbm8gZmluY2jDqSBub25cclxuICogICB2ZW5nb25vIGNoaXVzaSAoV0NBRyAyLjIuMSkuXHJcbiAqIC0gTGV0dG9yaSBkaSBzY2hlcm1vOiByZWdpb25lIHNyLW9ubHkgcmllbXBpdGEgZG9wbyBsJ2luc2VyaW1lbnRvICh1bmEgcmVnaW9uZSBsaXZlIG5hdGEgZ2nDoCBwaWVuYSBzcGVzc28gbm9uIHZpZW5lXHJcbiAqICAgbGV0dGEpOyBpbCB0ZXN0byB2aXNpYmlsZSDDqCBhcmlhLWhpZGRlbiBlIG5vbiB2aWVuZSBsZXR0byBkdWUgdm9sdGUuXHJcbiAqL1xyXG5cclxuaW1wb3J0IHsgYW5pbWF0ZSB9IGZyb20gJ21vdGlvbi9taW5pJztcclxuaW1wb3J0IHsgc3ByaW5nIH0gZnJvbSAnbW90aW9uJztcclxuaW1wb3J0IHsgcHJlZmVyc1JlZHVjZWRNb3Rpb24gfSBmcm9tICcuL3JlZHVjZWQtbW90aW9uLmpzJztcclxuXHJcbmNvbnN0IEFVVE9fSElERV9NUyA9IDUwMDA7XHJcbmNvbnN0IEFOTk9VTkNFX0RFTEFZX01TID0gMTAwO1xyXG5jb25zdCBFTlRFUl9TUFJJTkcgPSB7IHR5cGU6IHNwcmluZywgdmlzdWFsRHVyYXRpb246IDAuMzUsIGJvdW5jZTogMC4xNSB9O1xyXG5cclxuY29uc3QgZ2V0VGVtcGxhdGUgPSAoKSA9PiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnVG9hc3RUZW1wbGF0ZScpO1xyXG5cclxubGV0IGFjdGl2ZSA9IG51bGw7XHJcblxyXG5mdW5jdGlvbiBoaWRlKHRvYXN0KSB7XHJcbiAgY2xlYXJUaW1lb3V0KHRvYXN0LmhpZGVUaW1lcik7XHJcbiAgaWYgKGFjdGl2ZSA9PT0gdG9hc3QpIGFjdGl2ZSA9IG51bGw7XHJcbiAgaWYgKHByZWZlcnNSZWR1Y2VkTW90aW9uKCkpIHtcclxuICAgIHRvYXN0LnJlbW92ZSgpO1xyXG4gICAgcmV0dXJuO1xyXG4gIH1cclxuICBhbmltYXRlKHRvYXN0LCB7IG9wYWNpdHk6IFsxLCAwXSB9LCB7IGR1cmF0aW9uOiAwLjE1LCBlYXNlOiAnZWFzZU91dCcgfSkudGhlbigoKSA9PiB0b2FzdC5yZW1vdmUoKSk7XHJcbn1cclxuXHJcbi8qKlxyXG4gKiBAcGFyYW0ge3N0cmluZ30gbWVzc2FnZVxyXG4gKiBAcGFyYW0ge3sgdG9uZT86ICdzdWNjZXNzJyB8ICdlcnJvcicsIGFjdGlvbj86IHsgbGFiZWw6IHN0cmluZywgaHJlZjogc3RyaW5nLCBvblNlbGVjdD86ICgpID0+IHZvaWQgfSB9fSBbb3B0aW9uc11cclxuICogICBgYWN0aW9uLm9uU2VsZWN0YDogYWwgcG9zdG8gZGVsbGEgbmF2aWdhemlvbmUgKGVzLiBhcHJpcmUgaWwgY2Fzc2V0dG8pLiBDdHJsL0NtZC9NYWl1c2MrY2xpYyBzZWd1b25vIGNvbXVucXVlIGlsIGxpbmsuXHJcbiAqL1xyXG5leHBvcnQgZnVuY3Rpb24gc2hvd1RvYXN0KG1lc3NhZ2UsIHsgdG9uZSA9ICdzdWNjZXNzJywgYWN0aW9uID0gbnVsbCB9ID0ge30pIHtcclxuICBjb25zdCB0ZW1wbGF0ZSA9IGdldFRlbXBsYXRlKCk7XHJcbiAgaWYgKCF0ZW1wbGF0ZSB8fCAhbWVzc2FnZSkgcmV0dXJuO1xyXG5cclxuICBpZiAoYWN0aXZlKSB7XHJcbiAgICBjbGVhclRpbWVvdXQoYWN0aXZlLmhpZGVUaW1lcik7XHJcbiAgICBhY3RpdmUucmVtb3ZlKCk7XHJcbiAgfVxyXG5cclxuICBjb25zdCB0b2FzdCA9IHRlbXBsYXRlLmNvbnRlbnQuZmlyc3RFbGVtZW50Q2hpbGQuY2xvbmVOb2RlKHRydWUpO1xyXG4gIGNvbnN0IGhvc3QgPSBbLi4uZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnZGlhbG9nOm1vZGFsJyldLnBvcCgpID8/IGRvY3VtZW50LmJvZHk7XHJcbiAgY29uc3QgZnJvbVRvcCA9IGhvc3QgIT09IGRvY3VtZW50LmJvZHk7XHJcbiAgdG9hc3QuZGF0YXNldC50b25lID0gdG9uZTtcclxuICB0b2FzdC5kYXRhc2V0LnBsYWNlbWVudCA9IGZyb21Ub3AgPyAndG9wJyA6ICdib3R0b20nO1xyXG4gIHRvYXN0LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXRvYXN0LW1lc3NhZ2VdJykudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xyXG5cclxuICBpZiAoYWN0aW9uKSB7XHJcbiAgICBjb25zdCBsaW5rID0gdG9hc3QucXVlcnlTZWxlY3RvcignW2RhdGEtdG9hc3QtYWN0aW9uXScpO1xyXG4gICAgbGluay5ocmVmID0gYWN0aW9uLmhyZWY7XHJcbiAgICBsaW5rLnRleHRDb250ZW50ID0gYWN0aW9uLmxhYmVsO1xyXG4gICAgaWYgKGFjdGlvbi5vblNlbGVjdCkge1xyXG4gICAgICBsaW5rLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGV2ZW50KSA9PiB7XHJcbiAgICAgICAgaWYgKGV2ZW50Lm1ldGFLZXkgfHwgZXZlbnQuY3RybEtleSB8fCBldmVudC5zaGlmdEtleSkgcmV0dXJuO1xyXG4gICAgICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XHJcbiAgICAgICAgaGlkZSh0b2FzdCk7XHJcbiAgICAgICAgYWN0aW9uLm9uU2VsZWN0KCk7XHJcbiAgICAgIH0pO1xyXG4gICAgfVxyXG4gIH1cclxuXHJcbiAgdG9hc3QucXVlcnlTZWxlY3RvcignW2RhdGEtdG9hc3QtY2xvc2VdJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBoaWRlKHRvYXN0KSk7XHJcblxyXG4gIGlmICh0b25lICE9PSAnZXJyb3InKSB7XHJcbiAgICBjb25zdCBzdGFydFRpbWVyID0gKCkgPT4ge1xyXG4gICAgICBjbGVhclRpbWVvdXQodG9hc3QuaGlkZVRpbWVyKTtcclxuICAgICAgdG9hc3QuaGlkZVRpbWVyID0gc2V0VGltZW91dCgoKSA9PiBoaWRlKHRvYXN0KSwgQVVUT19ISURFX01TKTtcclxuICAgIH07XHJcbiAgICBjb25zdCBzdG9wVGltZXIgPSAoKSA9PiBjbGVhclRpbWVvdXQodG9hc3QuaGlkZVRpbWVyKTtcclxuICAgIHRvYXN0LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJlbnRlcicsIHN0b3BUaW1lcik7XHJcbiAgICB0b2FzdC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCBzdGFydFRpbWVyKTtcclxuICAgIHRvYXN0LmFkZEV2ZW50TGlzdGVuZXIoJ2ZvY3VzaW4nLCBzdG9wVGltZXIpO1xyXG4gICAgdG9hc3QuYWRkRXZlbnRMaXN0ZW5lcignZm9jdXNvdXQnLCBzdGFydFRpbWVyKTtcclxuICAgIHN0YXJ0VGltZXIoKTtcclxuICB9XHJcblxyXG4gIGhvc3QuYXBwZW5kKHRvYXN0KTtcclxuICB0b2FzdC5zaG93UG9wb3ZlcigpO1xyXG4gIGFjdGl2ZSA9IHRvYXN0O1xyXG5cclxuICBjb25zdCBzdGF0dXMgPSB0b2FzdC5xdWVyeVNlbGVjdG9yKCdbZGF0YS10b2FzdC1zdGF0dXNdJyk7XHJcbiAgc3RhdHVzLnNldEF0dHJpYnV0ZSgncm9sZScsIHRvbmUgPT09ICdlcnJvcicgPyAnYWxlcnQnIDogJ3N0YXR1cycpO1xyXG4gIHNldFRpbWVvdXQoKCkgPT4gKHN0YXR1cy50ZXh0Q29udGVudCA9IG1lc3NhZ2UpLCBBTk5PVU5DRV9ERUxBWV9NUyk7XHJcblxyXG4gIGFuaW1hdGUodG9hc3QsIHsgb3BhY2l0eTogWzAsIDFdIH0sIHsgZHVyYXRpb246IDAuMiB9KTtcclxuICBpZiAoIXByZWZlcnNSZWR1Y2VkTW90aW9uKCkpIHtcclxuICAgIGFuaW1hdGUodG9hc3QsIHsgdHJhbnNsYXRlOiBbZnJvbVRvcCA/ICcwIC0xLjVyZW0nIDogJzAgMS41cmVtJywgJzAgMCddIH0sIEVOVEVSX1NQUklORyk7XHJcbiAgfVxyXG59XHJcblxyXG4vKiogUHJvZG90dG8gYWdnaXVudG8gcXVhbmRvIG5vbiBjJ8OoIHVuIGNhc3NldHRvIGNoZSBsbyBtb3N0cmkgKGNhcnJlbGxvIFwiUGFnaW5hXCIpOiBjb25mZXJtYSBjb24gaWwgbGluayBhbCBjYXJyZWxsby4gKi9cclxuZXhwb3J0IGZ1bmN0aW9uIHNob3dDYXJ0QWRkZWRUb2FzdCgpIHtcclxuICBjb25zdCBkYXRhID0gZ2V0VGVtcGxhdGUoKT8uZGF0YXNldDtcclxuICBpZiAoIWRhdGEpIHJldHVybjtcclxuICBzaG93VG9hc3QoZGF0YS5jYXJ0QWRkZWQsIHsgYWN0aW9uOiB7IGxhYmVsOiBkYXRhLmNhcnRWaWV3LCBocmVmOiBkYXRhLmNhcnRVcmwgfSB9KTtcclxufVxyXG5cclxuLyoqXHJcbiAqIENhcnJlbGxvIGNhbWJpYXRvIGRhIHVuIGFnZW50ZSBvIGRhIHVuJ2FwcCAoU2hvcGlmeS5hY3Rpb25zLnVwZGF0ZUNhcnQpIG1lbnRyZSBpbCBjYXJyZWxsbyBub24gw6ggaW4gdmlzdGE6IGlsXHJcbiAqIGNsaWVudGUgdmVkZSBjb3NhIMOoIHN1Y2Nlc3NvIG5lbGxhIHN1YSBzY2hlZGEuIFwiVmFpIGFsIGNhcnJlbGxvXCIgYXByZSBpbCBjYXNzZXR0byBzZSBjJ8OoLCBhbHRyaW1lbnRpIGxhIHBhZ2luYS5cclxuICogQHBhcmFtIHt7IG9wZW46ICgpID0+IHZvaWQgfSB8IG51bGx9IFtkcmF3ZXJdIGlsIDxjYXJ0LWRyYXdlcj4sIHNlIGlsIGNhcnJlbGxvIMOoIGEgY2Fzc2V0dG9cclxuICovXHJcbmV4cG9ydCBmdW5jdGlvbiBzaG93Q2FydFVwZGF0ZWRUb2FzdChkcmF3ZXIgPSBudWxsKSB7XHJcbiAgY29uc3QgZGF0YSA9IGdldFRlbXBsYXRlKCk/LmRhdGFzZXQ7XHJcbiAgaWYgKCFkYXRhKSByZXR1cm47XHJcbiAgY29uc3Qgb25TZWxlY3QgPSBkcmF3ZXIgPyAoKSA9PiBkcmF3ZXIub3BlbigpIDogdW5kZWZpbmVkO1xyXG4gIHNob3dUb2FzdChkYXRhLmNhcnRVcGRhdGVkLCB7IGFjdGlvbjogeyBsYWJlbDogZGF0YS5jYXJ0VmlldywgaHJlZjogZGF0YS5jYXJ0VXJsLCBvblNlbGVjdCB9IH0pO1xyXG59XHJcbiJdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBaUJBLElBQU0sZUFBZTtBQUNyQixJQUFNLG9CQUFvQjtBQUMxQixJQUFNLGVBQWU7Q0FBRSxNQUFNO0NBQVEsZ0JBQWdCO0NBQU0sUUFBUTtBQUFLO0FBRXhFLElBQU0sb0JBQW9CLFNBQVMsZUFBZSxlQUFlO0FBRWpFLElBQUksU0FBUztBQUViLFNBQVMsS0FBSyxPQUFPO0NBQ25CLGFBQWEsTUFBTSxTQUFTO0NBQzVCLElBQUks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