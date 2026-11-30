/**
 * Tab che gira dentro popover e <details> a tutto schermo: non trattengono il focus, che finirebbe sotto il velo
 * (WCAG 2.4.11). I <dialog> con showModal() lo fanno da soli.
 */

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

function tabbables(container) {
  return Array.from(container.querySelectorAll(FOCUSABLE)).filter(
    (element) => element.getClientRects().length > 0 && !element.closest('[inert]'),
  );
}

/** Su keydown, a pannello aperto. */
export function wrapFocus(event, container) {
  if (event.key !== 'Tab' || !container) return;
  const items = tabbables(container);
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;

  if (!container.contains(active)) {
    event.preventDefault();
    first.focus();
  } else if (event.shiftKey && active === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}
