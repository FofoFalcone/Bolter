/** Pulsanti −/+ dei campi quantità (product-page.js, cart.js): [data-quantity] con input e [data-quantity-step]. */

/** `top` è l'ultimo valore raggiungibile (min 2, passo 3, max 10 → 8). Nel carrello min può valere 0. */
export function quantityBounds(input) {
  const min = input.min ? Number(input.min) : 1;
  const step = Number(input.step) || 1;
  const top = input.max ? min + Math.floor((Number(input.max) - min) / step) * step : Infinity;
  return { min, step, top };
}

/**
 * aria-disabled, non disabled: al limite il focus resta sul pulsante. Chi gestisce il clic deve controllarlo (non
 * blocca Invio e Spazio). Un campo `disabled` dal Liquid non si tocca.
 */
export function syncQuantitySteps(box) {
  const input = box?.querySelector('input[type="number"]');
  if (!input || input.disabled) return;
  const { min, top } = quantityBounds(input);
  const value = Number(input.value);
  box.querySelector('[data-quantity-step="down"]').setAttribute('aria-disabled', String(value <= min));
  box.querySelector('[data-quantity-step="up"]').setAttribute('aria-disabled', String(value >= top));
}
