import { o as __exportAll } from "./es.iJPt2S-F.js";
import { t as animateMini } from "./animate-style.fRmUAMjm.js";
import { t as spring } from "./spring.D11BzKLv.js";
import { t as prefersReducedMotion } from "./reduced-motion.C2u-BlND.js";
// frontend/scripts/toast.js
/**
* Toast (snippets/toast.liquid) per esiti senza un posto vicino; uno alla volta, popover="manual". Con un <dialog>
* modale aperto va dentro il dialog (fuori sarebbe inerte), in alto per non coprirne i pulsanti. Gli errori restano
* finché non vengono chiusi (WCAG 2.2.1). La regione sr-only si riempie dopo l'inserimento: nata piena spesso non
* viene letta. API: showToast, showCartAddedToast, showCartUpdatedToast.
*/
var toast_exports = /* @__PURE__ */ __exportAll({
	showCartAddedToast: () => showCartAddedToast,
	showCartUpdatedToast: () => showCartUpdatedToast,
	showToast: () => showToast
});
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
* @param {{ tone?: 'success' | 'error', action?: { label: string, href: string, onSelect?: () => void } }} [options]
*   `action.onSelect` sostituisce la navigazione (Ctrl/Cmd/Maiusc+clic seguono comunque il link).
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
/** Prodotto aggiunto senza un cassetto che lo mostri. */
function showCartAddedToast() {
	const data = getTemplate()?.dataset;
	if (!data) return;
	showToast(data.cartAdded, { action: {
		label: data.cartView,
		href: data.cartUrl
	} });
}
/**
* Carrello cambiato da Shopify.actions.updateCart fuori vista.
* @param {{ open: () => void } | null} [drawer] <cart-drawer> da aprire al posto della pagina carrello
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

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidG9hc3QuSEMyNTAyeEQuanMiLCJuYW1lcyI6W10sInNvdXJjZXMiOlsiLi4vZnJvbnRlbmQvc2NyaXB0cy90b2FzdC5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyIvKipcbiAqIFRvYXN0IChzbmlwcGV0cy90b2FzdC5saXF1aWQpIHBlciBlc2l0aSBzZW56YSB1biBwb3N0byB2aWNpbm87IHVubyBhbGxhIHZvbHRhLCBwb3BvdmVyPVwibWFudWFsXCIuIENvbiB1biA8ZGlhbG9nPlxuICogbW9kYWxlIGFwZXJ0byB2YSBkZW50cm8gaWwgZGlhbG9nIChmdW9yaSBzYXJlYmJlIGluZXJ0ZSksIGluIGFsdG8gcGVyIG5vbiBjb3ByaXJuZSBpIHB1bHNhbnRpLiBHbGkgZXJyb3JpIHJlc3Rhbm9cbiAqIGZpbmNow6kgbm9uIHZlbmdvbm8gY2hpdXNpIChXQ0FHIDIuMi4xKS4gTGEgcmVnaW9uZSBzci1vbmx5IHNpIHJpZW1waWUgZG9wbyBsJ2luc2VyaW1lbnRvOiBuYXRhIHBpZW5hIHNwZXNzbyBub25cbiAqIHZpZW5lIGxldHRhLiBBUEk6IHNob3dUb2FzdCwgc2hvd0NhcnRBZGRlZFRvYXN0LCBzaG93Q2FydFVwZGF0ZWRUb2FzdC5cbiAqL1xuXG5pbXBvcnQgeyBhbmltYXRlIH0gZnJvbSAnbW90aW9uL21pbmknO1xuaW1wb3J0IHsgc3ByaW5nIH0gZnJvbSAnbW90aW9uJztcbmltcG9ydCB7IHByZWZlcnNSZWR1Y2VkTW90aW9uIH0gZnJvbSAnLi9yZWR1Y2VkLW1vdGlvbi5qcyc7XG5cbmNvbnN0IEFVVE9fSElERV9NUyA9IDUwMDA7XG5jb25zdCBBTk5PVU5DRV9ERUxBWV9NUyA9IDEwMDtcbmNvbnN0IEVOVEVSX1NQUklORyA9IHsgdHlwZTogc3ByaW5nLCB2aXN1YWxEdXJhdGlvbjogMC4zNSwgYm91bmNlOiAwLjE1IH07XG5cbmNvbnN0IGdldFRlbXBsYXRlID0gKCkgPT4gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ1RvYXN0VGVtcGxhdGUnKTtcblxubGV0IGFjdGl2ZSA9IG51bGw7XG5cbmZ1bmN0aW9uIGhpZGUodG9hc3QpIHtcbiAgY2xlYXJUaW1lb3V0KHRvYXN0LmhpZGVUaW1lcik7XG4gIGlmIChhY3RpdmUgPT09IHRvYXN0KSBhY3RpdmUgPSBudWxsO1xuICBpZiAocHJlZmVyc1JlZHVjZWRNb3Rpb24oKSkge1xuICAgIHRvYXN0LnJlbW92ZSgpO1xuICAgIHJldHVybjtcbiAgfVxuICBhbmltYXRlKHRvYXN0LCB7IG9wYWNpdHk6IFsxLCAwXSB9LCB7IGR1cmF0aW9uOiAwLjE1LCBlYXNlOiAnZWFzZU91dCcgfSkudGhlbigoKSA9PiB0b2FzdC5yZW1vdmUoKSk7XG59XG5cbi8qKlxuICogQHBhcmFtIHt7IHRvbmU/OiAnc3VjY2VzcycgfCAnZXJyb3InLCBhY3Rpb24/OiB7IGxhYmVsOiBzdHJpbmcsIGhyZWY6IHN0cmluZywgb25TZWxlY3Q/OiAoKSA9PiB2b2lkIH0gfX0gW29wdGlvbnNdXG4gKiAgIGBhY3Rpb24ub25TZWxlY3RgIHNvc3RpdHVpc2NlIGxhIG5hdmlnYXppb25lIChDdHJsL0NtZC9NYWl1c2MrY2xpYyBzZWd1b25vIGNvbXVucXVlIGlsIGxpbmspLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2hvd1RvYXN0KG1lc3NhZ2UsIHsgdG9uZSA9ICdzdWNjZXNzJywgYWN0aW9uID0gbnVsbCB9ID0ge30pIHtcbiAgY29uc3QgdGVtcGxhdGUgPSBnZXRUZW1wbGF0ZSgpO1xuICBpZiAoIXRlbXBsYXRlIHx8ICFtZXNzYWdlKSByZXR1cm47XG5cbiAgaWYgKGFjdGl2ZSkge1xuICAgIGNsZWFyVGltZW91dChhY3RpdmUuaGlkZVRpbWVyKTtcbiAgICBhY3RpdmUucmVtb3ZlKCk7XG4gIH1cblxuICBjb25zdCB0b2FzdCA9IHRlbXBsYXRlLmNvbnRlbnQuZmlyc3RFbGVtZW50Q2hpbGQuY2xvbmVOb2RlKHRydWUpO1xuICBjb25zdCBob3N0ID0gWy4uLmRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJ2RpYWxvZzptb2RhbCcpXS5wb3AoKSA/PyBkb2N1bWVudC5ib2R5O1xuICBjb25zdCBmcm9tVG9wID0gaG9zdCAhPT0gZG9jdW1lbnQuYm9keTtcbiAgdG9hc3QuZGF0YXNldC50b25lID0gdG9uZTtcbiAgdG9hc3QuZGF0YXNldC5wbGFjZW1lbnQgPSBmcm9tVG9wID8gJ3RvcCcgOiAnYm90dG9tJztcbiAgdG9hc3QucXVlcnlTZWxlY3RvcignW2RhdGEtdG9hc3QtbWVzc2FnZV0nKS50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG5cbiAgaWYgKGFjdGlvbikge1xuICAgIGNvbnN0IGxpbmsgPSB0b2FzdC5xdWVyeVNlbGVjdG9yKCdbZGF0YS10b2FzdC1hY3Rpb25dJyk7XG4gICAgbGluay5ocmVmID0gYWN0aW9uLmhyZWY7XG4gICAgbGluay50ZXh0Q29udGVudCA9IGFjdGlvbi5sYWJlbDtcbiAgICBpZiAoYWN0aW9uLm9uU2VsZWN0KSB7XG4gICAgICBsaW5rLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGV2ZW50KSA9PiB7XG4gICAgICAgIGlmIChldmVudC5tZXRhS2V5IHx8IGV2ZW50LmN0cmxLZXkgfHwgZXZlbnQuc2hpZnRLZXkpIHJldHVybjtcbiAgICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgaGlkZSh0b2FzdCk7XG4gICAgICAgIGFjdGlvbi5vblNlbGVjdCgpO1xuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgdG9hc3QucXVlcnlTZWxlY3RvcignW2RhdGEtdG9hc3QtY2xvc2VdJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBoaWRlKHRvYXN0KSk7XG5cbiAgaWYgKHRvbmUgIT09ICdlcnJvcicpIHtcbiAgICBjb25zdCBzdGFydFRpbWVyID0gKCkgPT4ge1xuICAgICAgY2xlYXJUaW1lb3V0KHRvYXN0LmhpZGVUaW1lcik7XG4gICAgICB0b2FzdC5oaWRlVGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IGhpZGUodG9hc3QpLCBBVVRPX0hJREVfTVMpO1xuICAgIH07XG4gICAgY29uc3Qgc3RvcFRpbWVyID0gKCkgPT4gY2xlYXJUaW1lb3V0KHRvYXN0LmhpZGVUaW1lcik7XG4gICAgdG9hc3QuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmVudGVyJywgc3RvcFRpbWVyKTtcbiAgICB0b2FzdC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCBzdGFydFRpbWVyKTtcbiAgICB0b2FzdC5hZGRFdmVudExpc3RlbmVyKCdmb2N1c2luJywgc3RvcFRpbWVyKTtcbiAgICB0b2FzdC5hZGRFdmVudExpc3RlbmVyKCdmb2N1c291dCcsIHN0YXJ0VGltZXIpO1xuICAgIHN0YXJ0VGltZXIoKTtcbiAgfVxuXG4gIGhvc3QuYXBwZW5kKHRvYXN0KTtcbiAgdG9hc3Quc2hvd1BvcG92ZXIoKTtcbiAgYWN0aXZlID0gdG9hc3Q7XG5cbiAgY29uc3Qgc3RhdHVzID0gdG9hc3QucXVlcnlTZWxlY3RvcignW2RhdGEtdG9hc3Qtc3RhdHVzXScpO1xuICBzdGF0dXMuc2V0QXR0cmlidXRlKCdyb2xlJywgdG9uZSA9PT0gJ2Vycm9yJyA/ICdhbGVydCcgOiAnc3RhdHVzJyk7XG4gIHNldFRpbWVvdXQoKCkgPT4gKHN0YXR1cy50ZXh0Q29udGVudCA9IG1lc3NhZ2UpLCBBTk5PVU5DRV9ERUxBWV9NUyk7XG5cbiAgYW5pbWF0ZSh0b2FzdCwgeyBvcGFjaXR5OiBbMCwgMV0gfSwgeyBkdXJhdGlvbjogMC4yIH0pO1xuICBpZiAoIXByZWZlcnNSZWR1Y2VkTW90aW9uKCkpIHtcbiAgICBhbmltYXRlKHRvYXN0LCB7IHRyYW5zbGF0ZTogW2Zyb21Ub3AgPyAnMCAtMS41cmVtJyA6ICcwIDEuNXJlbScsICcwIDAnXSB9LCBFTlRFUl9TUFJJTkcpO1xuICB9XG59XG5cbi8qKiBQcm9kb3R0byBhZ2dpdW50byBzZW56YSB1biBjYXNzZXR0byBjaGUgbG8gbW9zdHJpLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNob3dDYXJ0QWRkZWRUb2FzdCgpIHtcbiAgY29uc3QgZGF0YSA9IGdldFRlbXBsYXRlKCk/LmRhdGFzZXQ7XG4gIGlmICghZGF0YSkgcmV0dXJuO1xuICBzaG93VG9hc3QoZGF0YS5jYXJ0QWRkZWQsIHsgYWN0aW9uOiB7IGxhYmVsOiBkYXRhLmNhcnRWaWV3LCBocmVmOiBkYXRhLmNhcnRVcmwgfSB9KTtcbn1cblxuLyoqXG4gKiBDYXJyZWxsbyBjYW1iaWF0byBkYSBTaG9waWZ5LmFjdGlvbnMudXBkYXRlQ2FydCBmdW9yaSB2aXN0YS5cbiAqIEBwYXJhbSB7eyBvcGVuOiAoKSA9PiB2b2lkIH0gfCBudWxsfSBbZHJhd2VyXSA8Y2FydC1kcmF3ZXI+IGRhIGFwcmlyZSBhbCBwb3N0byBkZWxsYSBwYWdpbmEgY2FycmVsbG9cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNob3dDYXJ0VXBkYXRlZFRvYXN0KGRyYXdlciA9IG51bGwpIHtcbiAgY29uc3QgZGF0YSA9IGdldFRlbXBsYXRlKCk/LmRhdGFzZXQ7XG4gIGlmICghZGF0YSkgcmV0dXJuO1xuICBjb25zdCBvblNlbGVjdCA9IGRyYXdlciA/ICgpID0+IGRyYXdlci5vcGVuKCkgOiB1bmRlZmluZWQ7XG4gIHNob3dUb2FzdChkYXRhLmNhcnRVcGRhdGVkLCB7IGFjdGlvbjogeyBsYWJlbDogZGF0YS5jYXJ0VmlldywgaHJlZjogZGF0YS5jYXJ0VXJsLCBvblNlbGVjdCB9IH0pO1xufVxuIl0sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7O0FBV0EsSUFBTSxlQUFlO0FBQ3JCLElBQU0sb0JBQW9CO0FBQzFCLElBQU0sZUFBZTtDQUFFLE1BQU07Q0FBUSxnQkFBZ0I7Q0FBTSxRQUFRO0FBQUs7QUFFeEUsSUFBTSxvQkFBb0IsU0FBUyxlQUFlLGVBQWU7QUFFakUsSUFBSSxTQUFTO0FBRWIsU0FBUyxLQUFLLE9BQU87Q0FDbkIsYUFBYSxNQUFNLFNBQVM7Q0FDNUIsSUFBSSxXQUFXLE9BQU8sU0FBUztDQUMvQixJQUFJLHFCQUFxQixHQUFHO0VBQzFCLE1BQU0sT0FBTztFQUNiO0NBQ0Y7Q0FDQSxZQUFRLE9BQU8sRUFBRSxTQUFTLENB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