// frontend/scripts/gallery-arrangements.js
/**
* Base delle disposizioni della galleria (entrypoints gallery-<nome>.js, importati da gallery.js). Codice originale:
* solo le idee della Gallery di Motion+. Funzioni pure: posa 3D di ogni elemento dallo stato di scorrimento.
* ctx: count, width, height, gap, room, loop, stageWidth, stageHeight, options, layout (da prepare()), open.
* Stato { u, v }: lineari u = elementi dal centro; griglia px del piano; sfera radianti su y e x.
* Posa: x, y, z (px), rx, ry, rz (gradi), scale, opacity. Interfaccia: loops, prepare?, plane?, touchAction, keys,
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
/** In [-period/2, period/2]. */
var wrapCentered = (value, period) => value - period * Math.round(value / period);
var rubberBand = (value, min, max) => {
	if (value < min) return min + (value - min) * RUBBER_BAND;
	if (value > max) return max + (value - max) * RUBBER_BAND;
	return value;
};
/** Le impostazioni "0 = automatico" usano il valore calcolato. */
var autoOr = (value, fallback) => value > 0 ? value : fallback;
function normalizeIndex(index, count, loops) {
	return loops ? mod(index, count) : clamp(index, 0, count - 1);
}
/**
* Disposizione lineare: `place(d)` riceve la distanza (in elementi) da quello in primo piano.
* Ciclo: se il punto di salto cadesse nella scena si vedrebbe. Con `reach(ctx)` gli elementi si ripetono (cloni,
* layout.cells; elemento = copia × count + indice) finché cade fuori. L'originale prende sempre la posizione più
* vicina al centro, così focus, video e colori restano sulla card in primo piano.
*/
var MAX_COPIES = 8;
function track(def) {
	const loops = (ctx) => def.loops ? def.loops(ctx) : Boolean(ctx.loop);
	/** Nel ciclo: in [start, start + count). */
	const offset = (index, u, ctx) => {
		const d = index - u;
		if (!loops(ctx)) return d;
		const start = def.wrapStart?.(ctx) ?? -ctx.count / 2;
		return start + mod(d - start, ctx.count);
	};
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

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZ2FsbGVyeS1hcnJhbmdlbWVudHMuQkYyeThfTDguanMiLCJuYW1lcyI6W10sInNvdXJjZXMiOlsiLi4vZnJvbnRlbmQvc2NyaXB0cy9nYWxsZXJ5LWFycmFuZ2VtZW50cy5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyIvKipcbiAqIEJhc2UgZGVsbGUgZGlzcG9zaXppb25pIGRlbGxhIGdhbGxlcmlhIChlbnRyeXBvaW50cyBnYWxsZXJ5LTxub21lPi5qcywgaW1wb3J0YXRpIGRhIGdhbGxlcnkuanMpLiBDb2RpY2Ugb3JpZ2luYWxlOlxuICogc29sbyBsZSBpZGVlIGRlbGxhIEdhbGxlcnkgZGkgTW90aW9uKy4gRnVuemlvbmkgcHVyZTogcG9zYSAzRCBkaSBvZ25pIGVsZW1lbnRvIGRhbGxvIHN0YXRvIGRpIHNjb3JyaW1lbnRvLlxuICogY3R4OiBjb3VudCwgd2lkdGgsIGhlaWdodCwgZ2FwLCByb29tLCBsb29wLCBzdGFnZVdpZHRoLCBzdGFnZUhlaWdodCwgb3B0aW9ucywgbGF5b3V0IChkYSBwcmVwYXJlKCkpLCBvcGVuLlxuICogU3RhdG8geyB1LCB2IH06IGxpbmVhcmkgdSA9IGVsZW1lbnRpIGRhbCBjZW50cm87IGdyaWdsaWEgcHggZGVsIHBpYW5vOyBzZmVyYSByYWRpYW50aSBzdSB5IGUgeC5cbiAqIFBvc2E6IHgsIHksIHogKHB4KSwgcngsIHJ5LCByeiAoZ3JhZGkpLCBzY2FsZSwgb3BhY2l0eS4gSW50ZXJmYWNjaWE6IGxvb3BzLCBwcmVwYXJlPywgcGxhbmU/LCB0b3VjaEFjdGlvbiwga2V5cyxcbiAqIGluaXRpYWwsIGl0ZW1PZiwgcGxhY2UsIGZvY3VzT2YsIHN0YXRlRm9yLCBuZWFyZXN0RWxlbWVudCwgZHJhZywgcmVsZWFzZS5cbiAqL1xuXG5leHBvcnQgY29uc3QgVEFVID0gTWF0aC5QSSAqIDI7XG5leHBvcnQgY29uc3QgREVHID0gMTgwIC8gTWF0aC5QSTtcbmV4cG9ydCBjb25zdCBQUk9KRUNUSU9OID0gMC4xODsgLy8gczogYWwgcmlsYXNjaW8gbG8gc3RhdG8gcHJvc2VndWUgcGVyIHZlbG9jaXTDoCDDlyBQUk9KRUNUSU9OXG5jb25zdCBSVUJCRVJfQkFORCA9IDAuMztcbmV4cG9ydCBjb25zdCBYX0FYSVMgPSB7IHg6IDEsIHk6IDAgfTtcbmV4cG9ydCBjb25zdCBZX0FYSVMgPSB7IHg6IDAsIHk6IDEgfTtcbmV4cG9ydCBjb25zdCBIT1JJWk9OVEFMX0tFWVMgPSB7IEFycm93UmlnaHQ6IDEsIEFycm93TGVmdDogLTEgfTtcbmNvbnN0IEFMTF9LRVlTID0geyBBcnJvd1JpZ2h0OiAxLCBBcnJvd0xlZnQ6IC0xLCBBcnJvd0Rvd246IDEsIEFycm93VXA6IC0xIH07XG5cbmV4cG9ydCBjb25zdCBjbGFtcCA9ICh2YWx1ZSwgbWluLCBtYXgpID0+IE1hdGgubWluKG1heCwgTWF0aC5tYXgobWluLCB2YWx1ZSkpO1xuY29uc3QgbW9kID0gKHZhbHVlLCBuKSA9PiAoKHZhbHVlICUgbikgKyBuKSAlIG47XG4vKiogSW4gWy1wZXJpb2QvMiwgcGVyaW9kLzJdLiAqL1xuZXhwb3J0IGNvbnN0IHdyYXBDZW50ZXJlZCA9ICh2YWx1ZSwgcGVyaW9kKSA9PiB2YWx1ZSAtIHBlcmlvZCAqIE1hdGgucm91bmQodmFsdWUgLyBwZXJpb2QpO1xuZXhwb3J0IGNvbnN0IHJ1YmJlckJhbmQgPSAodmFsdWUsIG1pbiwgbWF4KSA9PiB7XG4gIGlmICh2YWx1ZSA8IG1pbikgcmV0dXJuIG1pbiArICh2YWx1ZSAtIG1pbikgKiBSVUJCRVJfQkFORDtcbiAgaWYgKHZhbHVlID4gbWF4KSByZXR1cm4gbWF4ICsgKHZhbHVlIC0gbWF4KSAqIFJVQkJFUl9CQU5EO1xuICByZXR1cm4gdmFsdWU7XG59O1xuLyoqIExlIGltcG9zdGF6aW9uaSBcIjAgPSBhdXRvbWF0aWNvXCIgdXNhbm8gaWwgdmFsb3JlIGNhbGNvbGF0by4gKi9cbmV4cG9ydCBjb25zdCBhdXRvT3IgPSAodmFsdWUsIGZhbGxiYWNrKSA9PiAodmFsdWUgPiAwID8gdmFsdWUgOiBmYWxsYmFjayk7XG5cbmV4cG9ydCBmdW5jdGlvbiBub3JtYWxpemVJbmRleChpbmRleCwgY291bnQsIGxvb3BzKSB7XG4gIHJldHVybiBsb29wcyA/IG1vZChpbmRleCwgY291bnQpIDogY2xhbXAoaW5kZXgsIDAsIGNvdW50IC0gMSk7XG59XG5cbi8qKlxuICogRGlzcG9zaXppb25lIGxpbmVhcmU6IGBwbGFjZShkKWAgcmljZXZlIGxhIGRpc3RhbnphIChpbiBlbGVtZW50aSkgZGEgcXVlbGxvIGluIHByaW1vIHBpYW5vLlxuICogQ2ljbG86IHNlIGlsIHB1bnRvIGRpIHNhbHRvIGNhZGVzc2UgbmVsbGEgc2NlbmEgc2kgdmVkcmViYmUuIENvbiBgcmVhY2goY3R4KWAgZ2xpIGVsZW1lbnRpIHNpIHJpcGV0b25vIChjbG9uaSxcbiAqIGxheW91dC5jZWxsczsgZWxlbWVudG8gPSBjb3BpYSDDlyBjb3VudCArIGluZGljZSkgZmluY2jDqSBjYWRlIGZ1b3JpLiBMJ29yaWdpbmFsZSBwcmVuZGUgc2VtcHJlIGxhIHBvc2l6aW9uZSBwacO5XG4gKiB2aWNpbmEgYWwgY2VudHJvLCBjb3PDrCBmb2N1cywgdmlkZW8gZSBjb2xvcmkgcmVzdGFubyBzdWxsYSBjYXJkIGluIHByaW1vIHBpYW5vLlxuICovXG5jb25zdCBNQVhfQ09QSUVTID0gODtcblxuZXhwb3J0IGZ1bmN0aW9uIHRyYWNrKGRlZikge1xuICBjb25zdCBsb29wcyA9IChjdHgpID0+IChkZWYubG9vcHMgPyBkZWYubG9vcHMoY3R4KSA6IEJvb2xlYW4oY3R4Lmxvb3ApKTtcblxuICAvKiogTmVsIGNpY2xvOiBpbiBbc3RhcnQsIHN0YXJ0ICsgY291bnQpLiAqL1xuICBjb25zdCBvZmZzZXQgPSAoaW5kZXgsIHUsIGN0eCkgPT4ge1xuICAgIGNvbnN0IGQgPSBpbmRleCAtIHU7XG4gICAgaWYgKCFsb29wcyhjdHgpKSByZXR1cm4gZDtcbiAgICBjb25zdCBzdGFydCA9IGRlZi53cmFwU3RhcnQ/LihjdHgpID8/IC1jdHguY291bnQgLyAyO1xuICAgIHJldHVybiBzdGFydCArIG1vZChkIC0gc3RhcnQsIGN0eC5jb3VudCk7XG4gIH07XG5cbiAgY29uc3QgcG9zaXRpb24gPSAoZWxlbWVudCwgdSwgY3R4KSA9PiB7XG4gICAgY29uc3QgeyBjb3VudCB9ID0gY3R4O1xuICAgIGNvbnN0IGQgPSBvZmZzZXQoZWxlbWVudCAlIGNvdW50LCB1LCBjdHgpO1xuICAgIGNvbnN0IGNvcHkgPSBNYXRoLmZsb29yKGVsZW1lbnQgLyBjb3VudCk7XG4gICAgaWYgKGNvcHkgPT09IDApIHJldHVybiBkO1xuICAgIC8vIExhIGNvcGlhIGMgcHJlbmRlIGQgKyBtIMOXIGNvdW50IGNvbiBtIOKJoSBjIChtb2QgY29waWUpOiBjYW1iaWEgcG9zdG8gc29sbyB2aWNpbm8gYWwgcHVudG8gZGkgc2FsdG9cbiAgICBjb25zdCBjb3BpZXMgPSBjdHgubGF5b3V0LmNvcGllcztcbiAgICBjb25zdCBmaXJzdCA9IE1hdGguY2VpbCgoLShjb3BpZXMgKiBjb3VudCkgLyAyIC0gZCkgLyBjb3VudCk7XG4gICAgcmV0dXJuIGQgKyAoZmlyc3QgKyBtb2QoY29weSAtIGZpcnN0LCBjb3BpZXMpKSAqIGNvdW50O1xuICB9O1xuXG4gIHJldHVybiB7XG4gICAgbG9vcHMsXG4gICAgcHJlcGFyZShjdHgpIHtcbiAgICAgIGNvbnN0IGxheW91dCA9IGRlZi5wcmVwYXJlPy4oY3R4KSA/PyB7fTtcbiAgICAgIGlmICghZGVmLnJlYWNoIHx8ICFsb29wcyhjdHgpIHx8IGN0eC5jb3VudCA8IDIpIHJldHVybiBsYXlvdXQ7XG4gICAgICAvLyBTYWx0byBhIMKxKGNvdW50IMOXIGNvcGllKS8yLCBvbHRyZSBsJ3VsdGltbyBwYXNzbyB2aXNpYmlsZVxuICAgICAgY29uc3QgcmVhY2ggPSBkZWYucmVhY2goeyAuLi5jdHgsIGxheW91dCB9KTtcbiAgICAgIGNvbnN0IGNvcGllcyA9IGNsYW1wKE1hdGguY2VpbCgoMiAqIHJlYWNoICsgMikgLyBjdHguY291bnQpLCAxLCBNQVhfQ09QSUVTKTtcbiAgICAgIGlmIChjb3BpZXMgPT09IDEpIHJldHVybiBsYXlvdXQ7XG4gICAgICBjb25zdCB0b3RhbCA9IGN0eC5jb3VudCAqIGNvcGllcztcbiAgICAgIHJldHVybiB7IC4uLmxheW91dCwgY29waWVzLCBjZWxsczogQXJyYXkuZnJvbSh7IGxlbmd0aDogdG90YWwgfSwgKF8sIGVsZW1lbnQpID0+ICh7IGl0ZW06IGVsZW1lbnQgJSBjdHguY291bnQgfSkpIH07XG4gICAgfSxcbiAgICBwbGFuZTogZGVmLnBsYW5lLFxuICAgIHRvdWNoQWN0aW9uKGN0eCkge1xuICAgICAgY29uc3QgZGlyID0gZGVmLmRpcmVjdGlvbihjdHgpO1xuICAgICAgcmV0dXJuIE1hdGguYWJzKGRpci54KSA+PSBNYXRoLmFicyhkaXIueSkgPyAncGFuLXknIDogJ3Bhbi14JztcbiAgICB9LFxuICAgIGtleXM6IChjdHgpID0+IChNYXRoLmFicyhkZWYuZGlyZWN0aW9uKGN0eCkueSkgPiBNYXRoLmFicyhkZWYuZGlyZWN0aW9uKGN0eCkueCkgPyBBTExfS0VZUyA6IEhPUklaT05UQUxfS0VZUyksXG4gICAgaW5pdGlhbDogKCkgPT4gKHsgdTogMCwgdjogMCB9KSxcbiAgICBpdGVtT2Y6IChlbGVtZW50LCBjdHgpID0+IGVsZW1lbnQgJSBjdHguY291bnQsXG4gICAgcGxhY2UoZWxlbWVudCwgc3RhdGUsIGN0eCkge1xuICAgICAgY29uc3Qgb3BlbiA9IGN0eC5vcGVuICYmIHsgLi4uY3R4Lm9wZW4sIGQ6IHBvc2l0aW9uKGN0eC5vcGVuLmVsZW1lbnQsIHN0YXRlLnUsIGN0eCkgfTtcbiAgICAgIHJldHVybiBkZWYucGxhY2UocG9zaXRpb24oZWxlbWVudCwgc3RhdGUudSwgY3R4KSwgY3R4LCBvcGVuKTtcbiAgICB9LFxuICAgIGZvY3VzT2Y6IChzdGF0ZSwgY3R4KSA9PiBub3JtYWxpemVJbmRleChNYXRoLnJvdW5kKHN0YXRlLnUpLCBjdHguY291bnQsIGxvb3BzKGN0eCkpLFxuICAgIHN0YXRlRm9yKGluZGV4LCBzdGF0ZSwgY3R4LCBlbGVtZW50KSB7XG4gICAgICBpZiAoIWxvb3BzKGN0eCkpIHJldHVybiB7IHU6IGNsYW1wKGluZGV4LCAwLCBjdHguY291bnQgLSAxKSB9O1xuICAgICAgLy8gQ2xpYyBzdSB1bmEgY29waWEgbG9udGFuYTogcG9ydGEgYXZhbnRpIHByb3ByaW8gcXVlbGxhLCBuZWxsYSBzdWEgZGlyZXppb25lXG4gICAgICBpZiAoZWxlbWVudCAhPSBudWxsICYmIGVsZW1lbnQgJSBjdHguY291bnQgPT09IGluZGV4KSByZXR1cm4geyB1OiBzdGF0ZS51ICsgcG9zaXRpb24oZWxlbWVudCwgc3RhdGUudSwgY3R4KSB9O1xuICAgICAgcmV0dXJuIHsgdTogc3RhdGUudSArIG9mZnNldChpbmRleCwgc3RhdGUudSwgY3R4KSB9O1xuICAgIH0sXG4gICAgbmVhcmVzdEVsZW1lbnQ6IChpbmRleCkgPT4gaW5kZXgsXG4gICAgZHJhZyhzdGFydCwgZHgsIGR5LCBjdHgpIHtcbiAgICAgIGNvbnN0IGRpciA9IGRlZi5kaXJlY3Rpb24oY3R4KTtcbiAgICAgIGNvbnN0IHUgPSBzdGFydC51IC0gKGR4ICogZGlyLnggKyBkeSAqIGRpci55KSAvIGRlZi5zcGFjaW5nKGN0eCk7XG4gICAgICByZXR1cm4geyB1OiBsb29wcyhjdHgpID8gdSA6IHJ1YmJlckJhbmQodSwgMCwgY3R4LmNvdW50IC0gMSkgfTtcbiAgICB9LFxuICAgIHJlbGVhc2Uoc3RhdGUsIHZlbG9jaXR5LCBjdHgpIHtcbiAgICAgIGNvbnN0IHUgPSBNYXRoLnJvdW5kKHN0YXRlLnUgKyB2ZWxvY2l0eS51ICogUFJPSkVDVElPTik7XG4gICAgICByZXR1cm4geyB1OiBsb29wcyhjdHgpID8gdSA6IGNsYW1wKHUsIDAsIGN0eC5jb3VudCAtIDEpIH07XG4gICAgfSxcbiAgfTtcbn1cbiJdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7O0FBU0EsSUFBYSxNQUFNLEtBQUssS0FBSztBQUM3QixJQUFhLE1BQU0sTUFBTSxLQUFLO0FBQzlCLElBQWEsYUFBYTtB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