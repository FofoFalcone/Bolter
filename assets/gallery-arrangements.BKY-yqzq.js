// frontend/scripts/gallery-arrangements.js
/**
* Base comune delle disposizioni della galleria animata (sections/gallery.liquid, frontend/entrypoints/gallery.js).
*
* Ogni disposizione è un entrypoint a sé (frontend/entrypoints/gallery-<nome>.js, export default) che
* gallery.js importa in modo dinamico: la pagina scarica solo quella scelta nella section.
*
* Implementazione originale del tema: riprende le idee del componente Gallery di Motion+
* (lista, griglia, cilindro, coverflow, spirale, anello, sfera, pila) senza usarne il codice.
* Funzioni pure, senza accesso al DOM: ogni disposizione calcola la posa 3D di ogni elemento
* a partire dallo stato di scorrimento.
*
* Contesto `ctx` (misurato da gallery.js): count, width e height dell'elemento (px), gap, room,
* loop, stageWidth, stageHeight, options (impostazioni della disposizione), layout (da prepare()),
* open ({ element, progress, scale } mentre un elemento è aperto).
*
* Stato `{ u, v }`:
* - disposizioni lineari: u = posizione in elementi (0 = primo elemento al centro), v inutilizzato;
* - griglia: u, v = spostamento del piano in px;
* - sfera: u, v = rotazione in radianti attorno agli assi y e x.
*
* Posa: { x, y, z } in px, { rx, ry, rz } in gradi, scale, opacity.
*
* Interfaccia di una disposizione (usata da gallery.js): loops, prepare?, plane?, touchAction, keys,
* initial, itemOf, place, focusOf, stateFor, nearestElement, drag, release.
*/
var TAU = Math.PI * 2;
var DEG = 180 / Math.PI;
var PROJECTION = .18;
var RUBBER_BAND = .3;
var X_AXIS = {
	x: 1,
	y: 0
};
var Y_AXIS = {
	x: 0,
	y: 1
};
var HORIZONTAL_KEYS = {
	ArrowRight: 1,
	ArrowLeft: -1
};
var ALL_KEYS = {
	ArrowRight: 1,
	ArrowLeft: -1,
	ArrowDown: 1,
	ArrowUp: -1
};
var clamp = (value, min, max) => Math.min(max, Math.max(min, value));
var mod = (value, n) => (value % n + n) % n;
/** Riporta `value` nell'intervallo [-period/2, period/2]. */
var wrapCentered = (value, period) => value - period * Math.round(value / period);
var rubberBand = (value, min, max) => {
	if (value < min) return min + (value - min) * RUBBER_BAND;
	if (value > max) return max + (value - max) * RUBBER_BAND;
	return value;
};
/** Le impostazioni "0 = automatico" usano il valore calcolato. */
var autoOr = (value, fallback) => value > 0 ? value : fallback;
/** Indice valido dopo uno spostamento: circolare nelle disposizioni con ciclo, altrimenti limitato. */
function normalizeIndex(index, count, loops) {
	return loops ? mod(index, count) : clamp(index, 0, count - 1);
}
/**
* Disposizione lineare: gli elementi seguono un percorso e `place(d)` riceve la distanza `d`
* (in elementi, anche frazionaria) da quello in primo piano.
*
* Ciclo: un elemento che supera metà del percorso ricompare dal lato opposto. Se tutti gli elementi
* stanno nella scena, quel salto sarebbe visibile e la fila sbilanciata (con 6 elementi: 3 a sinistra,
* 2 a destra). Le disposizioni con `reach(ctx)` (quanti passi dal centro si vedono) ripetono quindi
* gli elementi finché il punto di salto cade fuori dalla scena: le copie diventano cloni in gallery.js
* (layout.cells, come nella griglia ripetuta). Elemento = copia × count + indice; lo stato `u` resta
* misurato sugli indici. A ogni fotogramma l'originale prende la posizione della sua card più vicina
* al centro e le copie le altre: lo scambio tra nodi identici non si vede, e focus da tastiera, video
* e colori della card prodotto restano sempre sulla card in primo piano.
*/
var MAX_COPIES = 8;
function track(def) {
	const loops = (ctx) => def.loops ? def.loops(ctx) : Boolean(ctx.loop);
	/** Distanza dell'indice `index` da quello in primo piano (nel ciclo: in [start, start + count)). */
	const offset = (index, u, ctx) => {
		const d = index - u;
		if (!loops(ctx)) return d;
		const start = def.wrapStart?.(ctx) ?? -ctx.count / 2;
		return start + mod(d - start, ctx.count);
	};
	/** Distanza di un elemento qualsiasi, copie comprese. */
	const position = (element, u, ctx) => {
		const { count } = ctx;
		const d = offset(element % count, u, ctx);
		const copy = Math.floor(element / count);
		if (copy === 0) return d;
		const copies = ctx.layout.copies;
		const first = Math.ceil((-(copies * count) / 2 - d) / count);
		return d + (first + mod(copy - first, copies)) * count;
	};
	return {
		loops,
		prepare(ctx) {
			const layout = def.prepare?.(ctx) ?? {};
			if (!def.reach || !loops(ctx) || ctx.count < 2) return layout;
			const reach = def.reach({
				...ctx,
				layout
			});
			const copies = clamp(Math.ceil((2 * reach + 2) / ctx.count), 1, MAX_COPIES);
			if (copies === 1) return layout;
			const total = ctx.count * copies;
			return {
				...layout,
				copies,
				cells: Array.from({ length: total }, (_, element) => ({ item: element % ctx.count }))
			};
		},
		plane: def.plane,
		touchAction(ctx) {
			const dir = def.direction(ctx);
			return Math.abs(dir.x) >= Math.abs(dir.y) ? "pan-y" : "pan-x";
		},
		keys: (ctx) => Math.abs(def.direction(ctx).y) > Math.abs(def.direction(ctx).x) ? ALL_KEYS : HORIZONTAL_KEYS,
		initial: () => ({
			u: 0,
			v: 0
		}),
		itemOf: (element, ctx) => element % ctx.count,
		place(element, state, ctx) {
			const open = ctx.open && {
				...ctx.open,
				d: position(ctx.open.element, state.u, ctx)
			};
			return def.place(position(element, state.u, ctx), ctx, open);
		},
		focusOf: (state, ctx) => normalizeIndex(Math.round(state.u), ctx.count, loops(ctx)),
		stateFor(index, state, ctx, element) {
			if (!loops(ctx)) return { u: clamp(index, 0, ctx.count - 1) };
			if (element != null && element % ctx.count === index) return { u: state.u + position(element, state.u, ctx) };
			return { u: state.u + offset(index, state.u, ctx) };
		},
		nearestElement: (index) => index,
		drag(start, dx, dy, ctx) {
			const dir = def.direction(ctx);
			const u = start.u - (dx * dir.x + dy * dir.y) / def.spacing(ctx);
			return { u: loops(ctx) ? u : rubberBand(u, 0, ctx.count - 1) };
		},
		release(state, velocity, ctx) {
			const u = Math.round(state.u + velocity.u * PROJECTION);
			return { u: loops(ctx) ? u : clamp(u, 0, ctx.count - 1) };
		}
	};
}
export { X_AXIS as a, clamp as c, track as d, wrapCentered as f, TAU as i, normalizeIndex as l, HORIZONTAL_KEYS as n, Y_AXIS as o, PROJECTION as r, autoOr as s, DEG as t, rubberBand as u };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZ2FsbGVyeS1hcnJhbmdlbWVudHMuQktZLXlxenEuanMiLCJuYW1lcyI6W10sInNvdXJjZXMiOlsiLi4vZnJvbnRlbmQvc2NyaXB0cy9nYWxsZXJ5LWFycmFuZ2VtZW50cy5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyIvKipcclxuICogQmFzZSBjb211bmUgZGVsbGUgZGlzcG9zaXppb25pIGRlbGxhIGdhbGxlcmlhIGFuaW1hdGEgKHNlY3Rpb25zL2dhbGxlcnkubGlxdWlkLCBmcm9udGVuZC9lbnRyeXBvaW50cy9nYWxsZXJ5LmpzKS5cclxuICpcclxuICogT2duaSBkaXNwb3NpemlvbmUgw6ggdW4gZW50cnlwb2ludCBhIHPDqSAoZnJvbnRlbmQvZW50cnlwb2ludHMvZ2FsbGVyeS08bm9tZT4uanMsIGV4cG9ydCBkZWZhdWx0KSBjaGVcclxuICogZ2FsbGVyeS5qcyBpbXBvcnRhIGluIG1vZG8gZGluYW1pY286IGxhIHBhZ2luYSBzY2FyaWNhIHNvbG8gcXVlbGxhIHNjZWx0YSBuZWxsYSBzZWN0aW9uLlxyXG4gKlxyXG4gKiBJbXBsZW1lbnRhemlvbmUgb3JpZ2luYWxlIGRlbCB0ZW1hOiByaXByZW5kZSBsZSBpZGVlIGRlbCBjb21wb25lbnRlIEdhbGxlcnkgZGkgTW90aW9uK1xyXG4gKiAobGlzdGEsIGdyaWdsaWEsIGNpbGluZHJvLCBjb3ZlcmZsb3csIHNwaXJhbGUsIGFuZWxsbywgc2ZlcmEsIHBpbGEpIHNlbnphIHVzYXJuZSBpbCBjb2RpY2UuXHJcbiAqIEZ1bnppb25pIHB1cmUsIHNlbnphIGFjY2Vzc28gYWwgRE9NOiBvZ25pIGRpc3Bvc2l6aW9uZSBjYWxjb2xhIGxhIHBvc2EgM0QgZGkgb2duaSBlbGVtZW50b1xyXG4gKiBhIHBhcnRpcmUgZGFsbG8gc3RhdG8gZGkgc2NvcnJpbWVudG8uXHJcbiAqXHJcbiAqIENvbnRlc3RvIGBjdHhgIChtaXN1cmF0byBkYSBnYWxsZXJ5LmpzKTogY291bnQsIHdpZHRoIGUgaGVpZ2h0IGRlbGwnZWxlbWVudG8gKHB4KSwgZ2FwLCByb29tLFxyXG4gKiBsb29wLCBzdGFnZVdpZHRoLCBzdGFnZUhlaWdodCwgb3B0aW9ucyAoaW1wb3N0YXppb25pIGRlbGxhIGRpc3Bvc2l6aW9uZSksIGxheW91dCAoZGEgcHJlcGFyZSgpKSxcclxuICogb3BlbiAoeyBlbGVtZW50LCBwcm9ncmVzcywgc2NhbGUgfSBtZW50cmUgdW4gZWxlbWVudG8gw6ggYXBlcnRvKS5cclxuICpcclxuICogU3RhdG8gYHsgdSwgdiB9YDpcclxuICogLSBkaXNwb3NpemlvbmkgbGluZWFyaTogdSA9IHBvc2l6aW9uZSBpbiBlbGVtZW50aSAoMCA9IHByaW1vIGVsZW1lbnRvIGFsIGNlbnRybyksIHYgaW51dGlsaXp6YXRvO1xyXG4gKiAtIGdyaWdsaWE6IHUsIHYgPSBzcG9zdGFtZW50byBkZWwgcGlhbm8gaW4gcHg7XHJcbiAqIC0gc2ZlcmE6IHUsIHYgPSByb3RhemlvbmUgaW4gcmFkaWFudGkgYXR0b3JubyBhZ2xpIGFzc2kgeSBlIHguXHJcbiAqXHJcbiAqIFBvc2E6IHsgeCwgeSwgeiB9IGluIHB4LCB7IHJ4LCByeSwgcnogfSBpbiBncmFkaSwgc2NhbGUsIG9wYWNpdHkuXHJcbiAqXHJcbiAqIEludGVyZmFjY2lhIGRpIHVuYSBkaXNwb3NpemlvbmUgKHVzYXRhIGRhIGdhbGxlcnkuanMpOiBsb29wcywgcHJlcGFyZT8sIHBsYW5lPywgdG91Y2hBY3Rpb24sIGtleXMsXHJcbiAqIGluaXRpYWwsIGl0ZW1PZiwgcGxhY2UsIGZvY3VzT2YsIHN0YXRlRm9yLCBuZWFyZXN0RWxlbWVudCwgZHJhZywgcmVsZWFzZS5cclxuICovXHJcblxyXG5leHBvcnQgY29uc3QgVEFVID0gTWF0aC5QSSAqIDI7XHJcbmV4cG9ydCBjb25zdCBERUcgPSAxODAgLyBNYXRoLlBJO1xyXG5leHBvcnQgY29uc3QgUFJPSkVDVElPTiA9IDAuMTg7IC8vIHNlY29uZGkgZGkgaW5lcnppYTogYWwgcmlsYXNjaW8gbG8gc3RhdG8gcHJvc2VndWUgcGVyIHZlbG9jaXTDoCDDlyBQUk9KRUNUSU9OXHJcbmNvbnN0IFJVQkJFUl9CQU5EID0gMC4zOyAvLyByZXNpc3RlbnphIG9sdHJlIGkgbGltaXRpIG5lbGxlIGRpc3Bvc2l6aW9uaSBzZW56YSBjaWNsb1xyXG5leHBvcnQgY29uc3QgWF9BWElTID0geyB4OiAxLCB5OiAwIH07XHJcbmV4cG9ydCBjb25zdCBZX0FYSVMgPSB7IHg6IDAsIHk6IDEgfTtcclxuZXhwb3J0IGNvbnN0IEhPUklaT05UQUxfS0VZUyA9IHsgQXJyb3dSaWdodDogMSwgQXJyb3dMZWZ0OiAtMSB9O1xyXG5jb25zdCBBTExfS0VZUyA9IHsgQXJyb3dSaWdodDogMSwgQXJyb3dMZWZ0OiAtMSwgQXJyb3dEb3duOiAxLCBBcnJvd1VwOiAtMSB9O1xyXG5cclxuZXhwb3J0IGNvbnN0IGNsYW1wID0gKHZhbHVlLCBtaW4sIG1heCkgPT4gTWF0aC5taW4obWF4LCBNYXRoLm1heChtaW4sIHZhbHVlKSk7XHJcbmNvbnN0IG1vZCA9ICh2YWx1ZSwgbikgPT4gKCh2YWx1ZSAlIG4pICsgbikgJSBuO1xyXG4vKiogUmlwb3J0YSBgdmFsdWVgIG5lbGwnaW50ZXJ2YWxsbyBbLXBlcmlvZC8yLCBwZXJpb2QvMl0uICovXHJcbmV4cG9ydCBjb25zdCB3cmFwQ2VudGVyZWQgPSAodmFsdWUsIHBlcmlvZCkgPT4gdmFsdWUgLSBwZXJpb2QgKiBNYXRoLnJvdW5kKHZhbHVlIC8gcGVyaW9kKTtcclxuZXhwb3J0IGNvbnN0IHJ1YmJlckJhbmQgPSAodmFsdWUsIG1pbiwgbWF4KSA9PiB7XHJcbiAgaWYgKHZhbHVlIDwgbWluKSByZXR1cm4gbWluICsgKHZhbHVlIC0gbWluKSAqIFJVQkJFUl9CQU5EO1xyXG4gIGlmICh2YWx1ZSA+IG1heCkgcmV0dXJuIG1heCArICh2YWx1ZSAtIG1heCkgKiBSVUJCRVJfQkFORDtcclxuICByZXR1cm4gdmFsdWU7XHJcbn07XHJcbi8qKiBMZSBpbXBvc3RhemlvbmkgXCIwID0gYXV0b21hdGljb1wiIHVzYW5vIGlsIHZhbG9yZSBjYWxjb2xhdG8uICovXHJcbmV4cG9ydCBjb25zdCBhdXRvT3IgPSAodmFsdWUsIGZhbGxiYWNrKSA9PiAodmFsdWUgPiAwID8gdmFsdWUgOiBmYWxsYmFjayk7XHJcblxyXG4vKiogSW5kaWNlIHZhbGlkbyBkb3BvIHVubyBzcG9zdGFtZW50bzogY2lyY29sYXJlIG5lbGxlIGRpc3Bvc2l6aW9uaSBjb24gY2ljbG8sIGFsdHJpbWVudGkgbGltaXRhdG8uICovXHJcbmV4cG9ydCBmdW5jdGlvbiBub3JtYWxpemVJbmRleChpbmRleCwgY291bnQsIGxvb3BzKSB7XHJcbiAgcmV0dXJuIGxvb3BzID8gbW9kKGluZGV4LCBjb3VudCkgOiBjbGFtcChpbmRleCwgMCwgY291bnQgLSAxKTtcclxufVxyXG5cclxuLyoqXHJcbiAqIERpc3Bvc2l6aW9uZSBsaW5lYXJlOiBnbGkgZWxlbWVudGkgc2VndW9ubyB1biBwZXJjb3JzbyBlIGBwbGFjZShkKWAgcmljZXZlIGxhIGRpc3RhbnphIGBkYFxyXG4gKiAoaW4gZWxlbWVudGksIGFuY2hlIGZyYXppb25hcmlhKSBkYSBxdWVsbG8gaW4gcHJpbW8gcGlhbm8uXHJcbiAqXHJcbiAqIENpY2xvOiB1biBlbGVtZW50byBjaGUgc3VwZXJhIG1ldMOgIGRlbCBwZXJjb3JzbyByaWNvbXBhcmUgZGFsIGxhdG8gb3Bwb3N0by4gU2UgdHV0dGkgZ2xpIGVsZW1lbnRpXHJcbiAqIHN0YW5ubyBuZWxsYSBzY2VuYSwgcXVlbCBzYWx0byBzYXJlYmJlIHZpc2liaWxlIGUgbGEgZmlsYSBzYmlsYW5jaWF0YSAoY29uIDYgZWxlbWVudGk6IDMgYSBzaW5pc3RyYSxcclxuICogMiBhIGRlc3RyYSkuIExlIGRpc3Bvc2l6aW9uaSBjb24gYHJlYWNoKGN0eClgIChxdWFudGkgcGFzc2kgZGFsIGNlbnRybyBzaSB2ZWRvbm8pIHJpcGV0b25vIHF1aW5kaVxyXG4gKiBnbGkgZWxlbWVudGkgZmluY2jDqSBpbCBwdW50byBkaSBzYWx0byBjYWRlIGZ1b3JpIGRhbGxhIHNjZW5hOiBsZSBjb3BpZSBkaXZlbnRhbm8gY2xvbmkgaW4gZ2FsbGVyeS5qc1xyXG4gKiAobGF5b3V0LmNlbGxzLCBjb21lIG5lbGxhIGdyaWdsaWEgcmlwZXR1dGEpLiBFbGVtZW50byA9IGNvcGlhIMOXIGNvdW50ICsgaW5kaWNlOyBsbyBzdGF0byBgdWAgcmVzdGFcclxuICogbWlzdXJhdG8gc3VnbGkgaW5kaWNpLiBBIG9nbmkgZm90b2dyYW1tYSBsJ29yaWdpbmFsZSBwcmVuZGUgbGEgcG9zaXppb25lIGRlbGxhIHN1YSBjYXJkIHBpw7kgdmljaW5hXHJcbiAqIGFsIGNlbnRybyBlIGxlIGNvcGllIGxlIGFsdHJlOiBsbyBzY2FtYmlvIHRyYSBub2RpIGlkZW50aWNpIG5vbiBzaSB2ZWRlLCBlIGZvY3VzIGRhIHRhc3RpZXJhLCB2aWRlb1xyXG4gKiBlIGNvbG9yaSBkZWxsYSBjYXJkIHByb2RvdHRvIHJlc3Rhbm8gc2VtcHJlIHN1bGxhIGNhcmQgaW4gcHJpbW8gcGlhbm8uXHJcbiAqL1xyXG5jb25zdCBNQVhfQ09QSUVTID0gODtcclxuXHJcbmV4cG9ydCBmdW5jdGlvbiB0cmFjayhkZWYpIHtcclxuICBjb25zdCBsb29wcyA9IChjdHgpID0+IChkZWYubG9vcHMgPyBkZWYubG9vcHMoY3R4KSA6IEJvb2xlYW4oY3R4Lmxvb3ApKTtcclxuXHJcbiAgLyoqIERpc3RhbnphIGRlbGwnaW5kaWNlIGBpbmRleGAgZGEgcXVlbGxvIGluIHByaW1vIHBpYW5vIChuZWwgY2ljbG86IGluIFtzdGFydCwgc3RhcnQgKyBjb3VudCkpLiAqL1xyXG4gIGNvbnN0IG9mZnNldCA9IChpbmRleCwgdSwgY3R4KSA9PiB7XHJcbiAgICBjb25zdCBkID0gaW5kZXggLSB1O1xyXG4gICAgaWYgKCFsb29wcyhjdHgpKSByZXR1cm4gZDtcclxuICAgIGNvbnN0IHN0YXJ0ID0gZGVmLndyYXBTdGFydD8uKGN0eCkgPz8gLWN0eC5jb3VudCAvIDI7XHJcbiAgICByZXR1cm4gc3RhcnQgKyBtb2QoZCAtIHN0YXJ0LCBjdHguY291bnQpO1xyXG4gIH07XHJcblxyXG4gIC8qKiBEaXN0YW56YSBkaSB1biBlbGVtZW50byBxdWFsc2lhc2ksIGNvcGllIGNvbXByZXNlLiAqL1xyXG4gIGNvbnN0IHBvc2l0aW9uID0gKGVsZW1lbnQsIHUsIGN0eCkgPT4ge1xyXG4gICAgY29uc3QgeyBjb3VudCB9ID0gY3R4O1xyXG4gICAgY29uc3QgZCA9IG9mZnNldChlbGVtZW50ICUgY291bnQsIHUsIGN0eCk7XHJcbiAgICBjb25zdCBjb3B5ID0gTWF0aC5mbG9vcihlbGVtZW50IC8gY291bnQpO1xyXG4gICAgaWYgKGNvcHkgPT09IDApIHJldHVybiBkO1xyXG4gICAgLy8gUG9zaXppb25pIGRlbGxhIHN0ZXNzYSBjYXJkOiBkICsgbSDDlyBjb3VudCBkZW50cm8gWy1tZXTDoCwgbWV0w6ApIGRlbCBwZXJjb3JzbywgY29uIG0gY29uc2VjdXRpdmlcclxuICAgIC8vICgwID0gb3JpZ2luYWxlKS4gTGEgY29waWEgYyBwcmVuZGUgbCdtIOKJoSBjIChtb2QgY29waWUpOiBjYW1iaWEgcG9zdG8gc29sbyBxdWFuZG8gdW4gbSBlc2NlIGRhbGxhXHJcbiAgICAvLyBmaW5lc3RyYSwgY2lvw6ggdmljaW5vIGFsIHB1bnRvIGRpIHNhbHRvLCBmdW9yaSBkYWxsYSBzY2VuYS5cclxuICAgIGNvbnN0IGNvcGllcyA9IGN0eC5sYXlvdXQuY29waWVzO1xyXG4gICAgY29uc3QgZmlyc3QgPSBNYXRoLmNlaWwoKC0oY29waWVzICogY291bnQpIC8gMiAtIGQpIC8gY291bnQpO1xyXG4gICAgcmV0dXJuIGQgKyAoZmlyc3QgKyBtb2QoY29weSAtIGZpcnN0LCBjb3BpZXMpKSAqIGNvdW50O1xyXG4gIH07XHJcblxyXG4gIHJldHVybiB7XHJcbiAgICBsb29wcyxcclxuICAgIHByZXBhcmUoY3R4KSB7XHJcbiAgICAgIGNvbnN0IGxheW91dCA9IGRlZi5wcmVwYXJlPy4oY3R4KSA/PyB7fTtcclxuICAgICAgaWYgKCFkZWYucmVhY2ggfHwgIWxvb3BzKGN0eCkgfHwgY3R4LmNvdW50IDwgMikgcmV0dXJuIGxheW91dDtcclxuICAgICAgLy8gSWwgc2FsdG8gYXZ2aWVuZSBhIMKxKGNvdW50IMOXIGNvcGllKS8yOiBkZXZlIHN0YXJlIG9sdHJlIGwndWx0aW1vIHBhc3NvIHZpc2liaWxlIHN1IGVudHJhbWJpIGkgbGF0aVxyXG4gICAgICBjb25zdCByZWFjaCA9IGRlZi5yZWFjaCh7IC4uLmN0eCwgbGF5b3V0IH0pO1xyXG4gICAgICBjb25zdCBjb3BpZXMgPSBjbGFtcChNYXRoLmNlaWwoKDIgKiByZWFjaCArIDIpIC8gY3R4LmNvdW50KSwgMSwgTUFYX0NPUElFUyk7XHJcbiAgICAgIGlmIChjb3BpZXMgPT09IDEpIHJldHVybiBsYXlvdXQ7XHJcbiAgICAgIGNvbnN0IHRvdGFsID0gY3R4LmNvdW50ICogY29waWVzO1xyXG4gICAgICByZXR1cm4geyAuLi5sYXlvdXQsIGNvcGllcywgY2VsbHM6IEFycmF5LmZyb20oeyBsZW5ndGg6IHRvdGFsIH0sIChfLCBlbGVtZW50KSA9PiAoeyBpdGVtOiBlbGVtZW50ICUgY3R4LmNvdW50IH0pKSB9O1xyXG4gICAgfSxcclxuICAgIHBsYW5lOiBkZWYucGxhbmUsXHJcbiAgICB0b3VjaEFjdGlvbihjdHgpIHtcclxuICAgICAgY29uc3QgZGlyID0gZGVmLmRpcmVjdGlvbihjdHgpO1xyXG4gICAgICByZXR1cm4gTWF0aC5hYnMoZGlyLngpID49IE1hdGguYWJzKGRpci55KSA/ICdwYW4teScgOiAncGFuLXgnO1xyXG4gICAgfSxcclxuICAgIGtleXM6IChjdHgpID0+IChNYXRoLmFicyhkZWYuZGlyZWN0aW9uKGN0eCkueSkgPiBNYXRoLmFicyhkZWYuZGlyZWN0aW9uKGN0eCkueCkgPyBBTExfS0VZUyA6IEhPUklaT05UQUxfS0VZUyksXHJcbiAgICBpbml0aWFsOiAoKSA9PiAoeyB1OiAwLCB2OiAwIH0pLFxyXG4gICAgaXRlbU9mOiAoZWxlbWVudCwgY3R4KSA9PiBlbGVtZW50ICUgY3R4LmNvdW50LFxyXG4gICAgcGxhY2UoZWxlbWVudCwgc3RhdGUsIGN0eCkge1xyXG4gICAgICBjb25zdCBvcGVuID0gY3R4Lm9wZW4gJiYgeyAuLi5jdHgub3BlbiwgZDogcG9zaXRpb24oY3R4Lm9wZW4uZWxlbWVudCwgc3RhdGUudSwgY3R4KSB9O1xyXG4gICAgICByZXR1cm4gZGVmLnBsYWNlKHBvc2l0aW9uKGVsZW1lbnQsIHN0YXRlLnUsIGN0eCksIGN0eCwgb3Blbik7XHJcbiAgICB9LFxyXG4gICAgZm9jdXNPZjogKHN0YXRlLCBjdHgpID0+IG5vcm1hbGl6ZUluZGV4KE1hdGgucm91bmQoc3RhdGUudSksIGN0eC5jb3VudCwgbG9vcHMoY3R4KSksXHJcbiAgICBzdGF0ZUZvcihpbmRleCwgc3RhdGUsIGN0eCwgZWxlbWVudCkge1xyXG4gICAgICBpZiAoIWxvb3BzKGN0eCkpIHJldHVybiB7IHU6IGNsYW1wKGluZGV4LCAwLCBjdHguY291bnQgLSAxKSB9O1xyXG4gICAgICAvLyBDbGljIHN1IHVuYSBjb3BpYSBsb250YW5hOiBwb3J0YSBpbiBwcmltbyBwaWFubyBwcm9wcmlvIHF1ZWxsYSBjYXJkLCBuZWxsYSBkaXJlemlvbmUgaW4gY3VpIHNpIHRyb3ZhXHJcbiAgICAgIGlmIChlbGVtZW50ICE9IG51bGwgJiYgZWxlbWVudCAlIGN0eC5jb3VudCA9PT0gaW5kZXgpIHJldHVybiB7IHU6IHN0YXRlLnUgKyBwb3NpdGlvbihlbGVtZW50LCBzdGF0ZS51LCBjdHgpIH07XHJcbiAgICAgIHJldHVybiB7IHU6IHN0YXRlLnUgKyBvZmZzZXQoaW5kZXgsIHN0YXRlLnUsIGN0eCkgfTtcclxuICAgIH0sXHJcbiAgICAvLyBMJ29yaWdpbmFsZSDDqCBzZW1wcmUgbGEgY2FyZCBwacO5IHZpY2luYSBhbCBjZW50cm9cclxuICAgIG5lYXJlc3RFbGVtZW50OiAoaW5kZXgpID0+IGluZGV4LFxyXG4gICAgZHJhZyhzdGFydCwgZHgsIGR5LCBjdHgpIHtcclxuICAgICAgY29uc3QgZGlyID0gZGVmLmRpcmVjdGlvbihjdHgpO1xyXG4gICAgICBjb25zdCB1ID0gc3RhcnQudSAtIChkeCAqIGRpci54ICsgZHkgKiBkaXIueSkgLyBkZWYuc3BhY2luZyhjdHgpO1xyXG4gICAgICByZXR1cm4geyB1OiBsb29wcyhjdHgpID8gdSA6IHJ1YmJlckJhbmQodSwgMCwgY3R4LmNvdW50IC0gMSkgfTtcclxuICAgIH0sXHJcbiAgICByZWxlYXNlKHN0YXRlLCB2ZWxvY2l0eSwgY3R4KSB7XHJcbiAgICAgIGNvbnN0IHUgPSBNYXRoLnJvdW5kKHN0YXRlLnUgKyB2ZWxvY2l0eS51ICogUFJPSkVDVElPTik7XHJcbiAgICAgIHJldHVybiB7IHU6IGxvb3BzKGN0eCkgPyB1IDogY2xhbXAodSwgMCwgY3R4LmNvdW50IC0gMSkgfTtcclxuICAgIH0sXHJcbiAgfTtcclxufVxyXG4iXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBMEJBLElBQWEsTUFBTSxLQUFLLEtBQUs7QUFDN0IsSUFBYSxNQUFNLE1BQU0sS0FBSztBQUM5QixJQUFhLGFBQWE7QUFDMUIsSUFBTSxjQUFjO0FBQ3BCLElBQWEsU0FBUztDQUFFLEdBQUc7Q0FBRyxHQUFHO0FBQUU7QUFDbkMsSUFBYSxTQUFTO0NBQUUsR0FBRztDQUFHLEdBQUc7QUFBRTtBQUNuQyxJQUFhLGtCQUFrQjtDQUFFLFlBQVk7Q0FBRyxXQUFXO0FBQUc7QUFDOUQsSUFBTSxXQUFXO0NBQUUsWUFBWTtDQUFHLFdBQVc7Q0FBSSxXQUFXO0NBQUcsU0FBUztBQUFHO0FBRTNFLElBQWEsU0FBUyxPQUFPLEtBQUssUUFBUSxLQUFLLElBQUksS0FBSyxLQUFLLElBQUksS0FBSyxLQUFLLENBQUM7QUFDNUUsSUFBTSxPQUFPLE9BQU8sT0FBUSxRQUFRLElBQUssS0FBSzs7QUFFOUMsSUFBYSxnQkFBZ0IsT0FBTyxXQUFXLFFBQVEsU0FBUyxLQUFLLE1BQU0sUUFBUSxNQUFNO0FBQ3pGLElBQWEsY0FBYyxPQUFPLEtBQUssUUFBUTtDQUM3QyxJQUFJLFFBQVEsS0FBSyxPQUFPLE9BQU8sUUFBUSxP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