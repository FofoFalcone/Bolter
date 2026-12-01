// frontend/scripts/quantity-steps.js
/** Pulsanti −/+ dei campi quantità (product-page.js, cart.js): [data-quantity] con input e [data-quantity-step]. */
/** `top` è l'ultimo valore raggiungibile (min 2, passo 3, max 10 → 8). Nel carrello min può valere 0. */
function quantityBounds(input) {
	const min = input.min ? Number(input.min) : 1;
	const step = Number(input.step) || 1;
	return {
		min,
		step,
		top: input.max ? min + Math.floor((Number(input.max) - min) / step) * step : Infinity
	};
}
/**
* aria-disabled, non disabled: al limite il focus resta sul pulsante. Chi gestisce il clic deve controllarlo (non
* blocca Invio e Spazio). Un campo `disabled` dal Liquid non si tocca.
*/
function syncQuantitySteps(box) {
	const input = box?.querySelector("input[type=\"number\"]");
	if (!input || input.disabled) return;
	const { min, top } = quantityBounds(input);
	const value = Number(input.value);
	box.querySelector("[data-quantity-step=\"down\"]").setAttribute("aria-disabled", String(value <= min));
	box.querySelector("[data-quantity-step=\"up\"]").setAttribute("aria-disabled", String(value >= top));
}
export { syncQuantitySteps as n, quantityBounds as t };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicXVhbnRpdHktc3RlcHMuQ3RPZG9wSnkuanMiLCJuYW1lcyI6W10sInNvdXJjZXMiOlsiLi4vZnJvbnRlbmQvc2NyaXB0cy9xdWFudGl0eS1zdGVwcy5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyIvKiogUHVsc2FudGkg4oiSLysgZGVpIGNhbXBpIHF1YW50aXTDoCAocHJvZHVjdC1wYWdlLmpzLCBjYXJ0LmpzKTogW2RhdGEtcXVhbnRpdHldIGNvbiBpbnB1dCBlIFtkYXRhLXF1YW50aXR5LXN0ZXBdLiAqL1xuXG4vKiogYHRvcGAgw6ggbCd1bHRpbW8gdmFsb3JlIHJhZ2dpdW5naWJpbGUgKG1pbiAyLCBwYXNzbyAzLCBtYXggMTAg4oaSIDgpLiBOZWwgY2FycmVsbG8gbWluIHB1w7IgdmFsZXJlIDAuICovXG5leHBvcnQgZnVuY3Rpb24gcXVhbnRpdHlCb3VuZHMoaW5wdXQpIHtcbiAgY29uc3QgbWluID0gaW5wdXQubWluID8gTnVtYmVyKGlucHV0Lm1pbikgOiAxO1xuICBjb25zdCBzdGVwID0gTnVtYmVyKGlucHV0LnN0ZXApIHx8IDE7XG4gIGNvbnN0IHRvcCA9IGlucHV0Lm1heCA/IG1pbiArIE1hdGguZmxvb3IoKE51bWJlcihpbnB1dC5tYXgpIC0gbWluKSAvIHN0ZXApICogc3RlcCA6IEluZmluaXR5O1xuICByZXR1cm4geyBtaW4sIHN0ZXAsIHRvcCB9O1xufVxuXG4vKipcbiAqIGFyaWEtZGlzYWJsZWQsIG5vbiBkaXNhYmxlZDogYWwgbGltaXRlIGlsIGZvY3VzIHJlc3RhIHN1bCBwdWxzYW50ZS4gQ2hpIGdlc3Rpc2NlIGlsIGNsaWMgZGV2ZSBjb250cm9sbGFybG8gKG5vblxuICogYmxvY2NhIEludmlvIGUgU3BhemlvKS4gVW4gY2FtcG8gYGRpc2FibGVkYCBkYWwgTGlxdWlkIG5vbiBzaSB0b2NjYS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHN5bmNRdWFudGl0eVN0ZXBzKGJveCkge1xuICBjb25zdCBpbnB1dCA9IGJveD8ucXVlcnlTZWxlY3RvcignaW5wdXRbdHlwZT1cIm51bWJlclwiXScpO1xuICBpZiAoIWlucHV0IHx8IGlucHV0LmRpc2FibGVkKSByZXR1cm47XG4gIGNvbnN0IHsgbWluLCB0b3AgfSA9IHF1YW50aXR5Qm91bmRzKGlucHV0KTtcbiAgY29uc3QgdmFsdWUgPSBOdW1iZXIoaW5wdXQudmFsdWUpO1xuICBib3gucXVlcnlTZWxlY3RvcignW2RhdGEtcXVhbnRpdHktc3RlcD1cImRvd25cIl0nKS5zZXRBdHRyaWJ1dGUoJ2FyaWEtZGlzYWJsZWQnLCBTdHJpbmcodmFsdWUgPD0gbWluKSk7XG4gIGJveC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1xdWFudGl0eS1zdGVwPVwidXBcIl0nKS5zZXRBdHRyaWJ1dGUoJ2FyaWEtZGlzYWJsZWQnLCBTdHJpbmcodmFsdWUgPj0gdG9wKSk7XG59XG4iXSwibWFwcGluZ3MiOiI7OztBQUdBLFNBQWdCLGVBQWUsT0FBTztDQUNwQyxNQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sTUFBTSxHQUFHLElBQUk7Q0FDNUMsTUFBTSxPQUFPLE9BQU8sTUFBTSxJQUFJLEtBQUs7Q0FFbkMsT0FBTztFQUFFO0VBQUs7RUFBTSxLQURSLE1BQU0sTUFBTSxNQUFNLEtBQUssT0FBTyxPQUFPLE1BQU0sR0FBRyxJQUFJLE9BQU8sSUFBSSxJQUFJLE9BQU87Q0FDNUQ7QUFDMUI7Ozs7O0FBTUEsU0FBZ0Isa0JBQWtCLEtBQUs7Q0FDckMsTUFBTSxRQUFRLEtBQUssY0FBYyx3QkFBc0I7Q0FDdkQsSUFBSSxDQUFDLFNBQVMsTUFBTSxVQUFVO0NBQzlCLE1BQU0sRUFBRSxLQUFLLFFBQVEsZUFBZSxLQUFLO0NBQ3pDLE1BQU0sUUFBUSxPQUFPLE1BQU0sS0FBSztDQUNoQyxJQUFJLGNBQWMsK0JBQTZCLENBQUMsQ0FBQyxhQUFhLGlCQUFpQixPQUFPLFNBQVMsR0FBRyxDQUFDO0NBQ25HLElBQUksY0FBYyw2QkFBMkIsQ0FBQyxDQUFDLGFBQWEsaUJBQWlCLE9BQU8sU0FBUyxHQUFHLENBQUM7QUFDbkcifQ==