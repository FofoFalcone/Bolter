import { c as clamp, f as wrapCentered, n as HORIZONTAL_KEYS, r as PROJECTION, s as autoOr, u as rubberBand } from "./gallery-arrangements.BKY-yqzq.js";
// frontend/entrypoints/gallery-grid.js
/**
* Galleria animata, disposizione "Griglia": piano trascinabile in due direzioni, limitato o ripetuto all'infinito.
* Importata da frontend/entrypoints/gallery.js; base comune in frontend/scripts/gallery-arrangements.js.
*/
/** Posizione della cella `element` rispetto al centro della scena. */
function cellPosition(element, state, layout) {
	const cell = layout.cells[element];
	let x = cell.x - state.u;
	let y = cell.y - state.v;
	if (layout.periodX) {
		x = wrapCentered(x, layout.periodX);
		y = wrapCentered(y, layout.periodY);
	}
	return {
		x,
		y
	};
}
function nearestCell(state, layout, item = null) {
	let best = 0;
	let bestDistance = Infinity;
	layout.cells.forEach((cell, element) => {
		if (item !== null && cell.item !== item) return;
		const { x, y } = cellPosition(element, state, layout);
		const distance = x * x + y * y;
		if (distance < bestDistance) {
			bestDistance = distance;
			best = element;
		}
	});
	return best;
}
function clampPlane(state, layout) {
	if (layout.periodX) return state;
	return {
		u: clamp(state.u, -layout.limitX, layout.limitX),
		v: clamp(state.v, -layout.limitY, layout.limitY)
	};
}
var grid = {
	loops: (ctx) => ctx.options.fill !== "none",
	touchAction: () => "none",
	keys: (ctx) => ({
		...HORIZONTAL_KEYS,
		ArrowDown: ctx.layout.columns,
		ArrowUp: -ctx.layout.columns
	}),
	initial: () => ({
		u: 0,
		v: 0
	}),
	plane: (ctx) => ({
		rx: ctx.options.rotateX,
		ry: ctx.options.rotateY,
		rz: ctx.options.rotateZ
	}),
	/**
	* Celle della griglia. "none": solo gli elementi, centrati, con spostamento limitato.
	* "sequence"/"offset": un blocco di `columns` colonne (le celle vuote dell'ultima riga riprendono
	* la sequenza dall'inizio) ripetuto finché copre la scena: il piano è infinito e ogni cella
	* oltre la prima copia diventa un clone in gallery.js.
	*/
	prepare(ctx) {
		const { count, width, height, gap, stageWidth, stageHeight, options: o } = ctx;
		const cellW = width + gap;
		const cellH = height + gap;
		const repeat = o.fill !== "none";
		const autoColumns = repeat ? Math.ceil(Math.sqrt(count)) : Math.floor((stageWidth + gap) / cellW);
		const columns = clamp(autoOr(o.columns, autoColumns), 1, repeat ? 8 : count);
		let rows = Math.ceil(count / columns);
		if (!repeat) return {
			cells: Array.from({ length: count }, (_, k) => ({
				item: k,
				x: k % columns * cellW - (columns - 1) * cellW / 2,
				y: Math.floor(k / columns) * cellH - (rows - 1) * cellH / 2
			})),
			columns,
			limitX: Math.max(0, (columns * cellW - stageWidth) / 2),
			limitY: Math.max(0, (rows * cellH - stageHeight) / 2)
		};
		if (o.fill === "offset" && rows % 2) rows *= 2;
		const blockW = columns * cellW;
		const blockH = rows * cellH;
		const copiesX = Math.max(1, Math.ceil((stageWidth + 2 * cellW) / blockW));
		const copiesY = Math.max(1, Math.ceil((stageHeight + 2 * cellH) / blockH));
		const cells = [];
		for (let cy = 0; cy < copiesY; cy++) for (let cx = 0; cx < copiesX; cx++) for (let j = 0; j < columns * rows; j++) {
			const row = Math.floor(j / columns);
			const shift = o.fill === "offset" && row % 2 ? cellW / 2 : 0;
			cells.push({
				item: j % count,
				x: cx * blockW + j % columns * cellW + shift,
				y: cy * blockH + row * cellH
			});
		}
		return {
			cells,
			columns,
			periodX: copiesX * blockW,
			periodY: copiesY * blockH
		};
	},
	itemOf: (element, ctx) => ctx.layout.cells[element].item,
	place(element, state, ctx) {
		const { x, y } = cellPosition(element, state, ctx.layout);
		let z = 0;
		if (ctx.options.bulge) {
			const reach = Math.max(ctx.stageWidth, ctx.stageHeight) * .6;
			const falloff = 1 - (x * x + y * y) / (reach * reach);
			if (falloff > 0) z = ctx.options.bulge * falloff * falloff;
		}
		return {
			x,
			y,
			z
		};
	},
	focusOf: (state, ctx) => ctx.layout.cells[nearestCell(state, ctx.layout)].item,
	nearestElement: (index, state, ctx) => nearestCell(state, ctx.layout, index),
	stateFor(index, state, ctx, element) {
		const layout = ctx.layout;
		const { x, y } = cellPosition(element != null && layout.cells[element]?.item === index ? element : nearestCell(state, layout, index), state, layout);
		return clampPlane({
			u: state.u + x,
			v: state.v + y
		}, layout);
	},
	drag(start, dx, dy, ctx) {
		const { layout } = ctx;
		const u = start.u - dx;
		const v = start.v - dy;
		if (layout.periodX) return {
			u,
			v
		};
		return {
			u: rubberBand(u, -layout.limitX, layout.limitX),
			v: rubberBand(v, -layout.limitY, layout.limitY)
		};
	},
	release(state, velocity, ctx) {
		const projected = clampPlane({
			u: state.u + velocity.u * PROJECTION,
			v: state.v + velocity.v * PROJECTION
		}, ctx.layout);
		return grid.stateFor(grid.focusOf(projected, ctx), projected, ctx);
	}
};
export { grid as default };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZ2FsbGVyeS1ncmlkLkM2Q1dBXzc3LmpzIiwibmFtZXMiOltdLCJzb3VyY2VzIjpbIi4uL2Zyb250ZW5kL2VudHJ5cG9pbnRzL2dhbGxlcnktZ3JpZC5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyIvKipcclxuICogR2FsbGVyaWEgYW5pbWF0YSwgZGlzcG9zaXppb25lIFwiR3JpZ2xpYVwiOiBwaWFubyB0cmFzY2luYWJpbGUgaW4gZHVlIGRpcmV6aW9uaSwgbGltaXRhdG8gbyByaXBldHV0byBhbGwnaW5maW5pdG8uXHJcbiAqIEltcG9ydGF0YSBkYSBmcm9udGVuZC9lbnRyeXBvaW50cy9nYWxsZXJ5LmpzOyBiYXNlIGNvbXVuZSBpbiBmcm9udGVuZC9zY3JpcHRzL2dhbGxlcnktYXJyYW5nZW1lbnRzLmpzLlxyXG4gKi9cclxuXHJcbmltcG9ydCB7XHJcbiAgSE9SSVpPTlRBTF9LRVlTLFxyXG4gIFBST0pFQ1RJT04sXHJcbiAgYXV0b09yLFxyXG4gIGNsYW1wLFxyXG4gIHJ1YmJlckJhbmQsXHJcbiAgd3JhcENlbnRlcmVkLFxyXG59IGZyb20gJ0Avc2NyaXB0cy9nYWxsZXJ5LWFycmFuZ2VtZW50cy5qcyc7XHJcblxyXG4vKiogUG9zaXppb25lIGRlbGxhIGNlbGxhIGBlbGVtZW50YCByaXNwZXR0byBhbCBjZW50cm8gZGVsbGEgc2NlbmEuICovXHJcbmZ1bmN0aW9uIGNlbGxQb3NpdGlvbihlbGVtZW50LCBzdGF0ZSwgbGF5b3V0KSB7XHJcbiAgY29uc3QgY2VsbCA9IGxheW91dC5jZWxsc1tlbGVtZW50XTtcclxuICBsZXQgeCA9IGNlbGwueCAtIHN0YXRlLnU7XHJcbiAgbGV0IHkgPSBjZWxsLnkgLSBzdGF0ZS52O1xyXG4gIGlmIChsYXlvdXQucGVyaW9kWCkge1xyXG4gICAgeCA9IHdyYXBDZW50ZXJlZCh4LCBsYXlvdXQucGVyaW9kWCk7XHJcbiAgICB5ID0gd3JhcENlbnRlcmVkKHksIGxheW91dC5wZXJpb2RZKTtcclxuICB9XHJcbiAgcmV0dXJuIHsgeCwgeSB9O1xyXG59XHJcblxyXG5mdW5jdGlvbiBuZWFyZXN0Q2VsbChzdGF0ZSwgbGF5b3V0LCBpdGVtID0gbnVsbCkge1xyXG4gIGxldCBiZXN0ID0gMDtcclxuICBsZXQgYmVzdERpc3RhbmNlID0gSW5maW5pdHk7XHJcbiAgbGF5b3V0LmNlbGxzLmZvckVhY2goKGNlbGwsIGVsZW1lbnQpID0+IHtcclxuICAgIGlmIChpdGVtICE9PSBudWxsICYmIGNlbGwuaXRlbSAhPT0gaXRlbSkgcmV0dXJuO1xyXG4gICAgY29uc3QgeyB4LCB5IH0gPSBjZWxsUG9zaXRpb24oZWxlbWVudCwgc3RhdGUsIGxheW91dCk7XHJcbiAgICBjb25zdCBkaXN0YW5jZSA9IHggKiB4ICsgeSAqIHk7XHJcbiAgICBpZiAoZGlzdGFuY2UgPCBiZXN0RGlzdGFuY2UpIHtcclxuICAgICAgYmVzdERpc3RhbmNlID0gZGlzdGFuY2U7XHJcbiAgICAgIGJlc3QgPSBlbGVtZW50O1xyXG4gICAgfVxyXG4gIH0pO1xyXG4gIHJldHVybiBiZXN0O1xyXG59XHJcblxyXG5mdW5jdGlvbiBjbGFtcFBsYW5lKHN0YXRlLCBsYXlvdXQpIHtcclxuICBpZiAobGF5b3V0LnBlcmlvZFgpIHJldHVybiBzdGF0ZTtcclxuICByZXR1cm4geyB1OiBjbGFtcChzdGF0ZS51LCAtbGF5b3V0LmxpbWl0WCwgbGF5b3V0LmxpbWl0WCksIHY6IGNsYW1wKHN0YXRlLnYsIC1sYXlvdXQubGltaXRZLCBsYXlvdXQubGltaXRZKSB9O1xyXG59XHJcblxyXG5jb25zdCBncmlkID0ge1xyXG4gIGxvb3BzOiAoY3R4KSA9PiBjdHgub3B0aW9ucy5maWxsICE9PSAnbm9uZScsXHJcbiAgdG91Y2hBY3Rpb246ICgpID0+ICdub25lJyxcclxuICBrZXlzOiAoY3R4KSA9PiAoeyAuLi5IT1JJWk9OVEFMX0tFWVMsIEFycm93RG93bjogY3R4LmxheW91dC5jb2x1bW5zLCBBcnJvd1VwOiAtY3R4LmxheW91dC5jb2x1bW5zIH0pLFxyXG4gIGluaXRpYWw6ICgpID0+ICh7IHU6IDAsIHY6IDAgfSksXHJcbiAgcGxhbmU6IChjdHgpID0+ICh7IHJ4OiBjdHgub3B0aW9ucy5yb3RhdGVYLCByeTogY3R4Lm9wdGlvbnMucm90YXRlWSwgcno6IGN0eC5vcHRpb25zLnJvdGF0ZVogfSksXHJcblxyXG4gIC8qKlxyXG4gICAqIENlbGxlIGRlbGxhIGdyaWdsaWEuIFwibm9uZVwiOiBzb2xvIGdsaSBlbGVtZW50aSwgY2VudHJhdGksIGNvbiBzcG9zdGFtZW50byBsaW1pdGF0by5cclxuICAgKiBcInNlcXVlbmNlXCIvXCJvZmZzZXRcIjogdW4gYmxvY2NvIGRpIGBjb2x1bW5zYCBjb2xvbm5lIChsZSBjZWxsZSB2dW90ZSBkZWxsJ3VsdGltYSByaWdhIHJpcHJlbmRvbm9cclxuICAgKiBsYSBzZXF1ZW56YSBkYWxsJ2luaXppbykgcmlwZXR1dG8gZmluY2jDqSBjb3ByZSBsYSBzY2VuYTogaWwgcGlhbm8gw6ggaW5maW5pdG8gZSBvZ25pIGNlbGxhXHJcbiAgICogb2x0cmUgbGEgcHJpbWEgY29waWEgZGl2ZW50YSB1biBjbG9uZSBpbiBnYWxsZXJ5LmpzLlxyXG4gICAqL1xyXG4gIHByZXBhcmUoY3R4KSB7XHJcbiAgICBjb25zdCB7IGNvdW50LCB3aWR0aCwgaGVpZ2h0LCBnYXAsIHN0YWdlV2lkdGgsIHN0YWdlSGVpZ2h0LCBvcHRpb25zOiBvIH0gPSBjdHg7XHJcbiAgICBjb25zdCBjZWxsVyA9IHdpZHRoICsgZ2FwO1xyXG4gICAgY29uc3QgY2VsbEggPSBoZWlnaHQgKyBnYXA7XHJcbiAgICBjb25zdCByZXBlYXQgPSBvLmZpbGwgIT09ICdub25lJztcclxuICAgIGNvbnN0IGF1dG9Db2x1bW5zID0gcmVwZWF0ID8gTWF0aC5jZWlsKE1hdGguc3FydChjb3VudCkpIDogTWF0aC5mbG9vcigoc3RhZ2VXaWR0aCArIGdhcCkgLyBjZWxsVyk7XHJcbiAgICBjb25zdCBjb2x1bW5zID0gY2xhbXAoYXV0b09yKG8uY29sdW1ucywgYXV0b0NvbHVtbnMpLCAxLCByZXBlYXQgPyA4IDogY291bnQpO1xyXG4gICAgbGV0IHJvd3MgPSBNYXRoLmNlaWwoY291bnQgLyBjb2x1bW5zKTtcclxuXHJcbiAgICBpZiAoIXJlcGVhdCkge1xyXG4gICAgICBjb25zdCBjZWxscyA9IEFycmF5LmZyb20oeyBsZW5ndGg6IGNvdW50IH0sIChfLCBrKSA9PiAoe1xyXG4gICAgICAgIGl0ZW06IGssXHJcbiAgICAgICAgeDogKGsgJSBjb2x1bW5zKSAqIGNlbGxXIC0gKChjb2x1bW5zIC0gMSkgKiBjZWxsVykgLyAyLFxyXG4gICAgICAgIHk6IE1hdGguZmxvb3IoayAvIGNvbHVtbnMpICogY2VsbEggLSAoKHJvd3MgLSAxKSAqIGNlbGxIKSAvIDIsXHJcbiAgICAgIH0pKTtcclxuICAgICAgcmV0dXJuIHtcclxuICAgICAgICBjZWxscyxcclxuICAgICAgICBjb2x1bW5zLFxyXG4gICAgICAgIGxpbWl0WDogTWF0aC5tYXgoMCwgKGNvbHVtbnMgKiBjZWxsVyAtIHN0YWdlV2lkdGgpIC8gMiksXHJcbiAgICAgICAgbGltaXRZOiBNYXRoLm1heCgwLCAocm93cyAqIGNlbGxIIC0gc3RhZ2VIZWlnaHQpIC8gMiksXHJcbiAgICAgIH07XHJcbiAgICB9XHJcblxyXG4gICAgLy8gTG8gc2ZhbHNhbWVudG8gc2kgcmlwZXRlIGNvcnJldHRhbWVudGUgc29sbyBjb24gdW4gbnVtZXJvIHBhcmkgZGkgcmlnaGUgbmVsIGJsb2Njb1xyXG4gICAgaWYgKG8uZmlsbCA9PT0gJ29mZnNldCcgJiYgcm93cyAlIDIpIHJvd3MgKj0gMjtcclxuICAgIGNvbnN0IGJsb2NrVyA9IGNvbHVtbnMgKiBjZWxsVztcclxuICAgIGNvbnN0IGJsb2NrSCA9IHJvd3MgKiBjZWxsSDtcclxuICAgIGNvbnN0IGNvcGllc1ggPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoKHN0YWdlV2lkdGggKyAyICogY2VsbFcpIC8gYmxvY2tXKSk7XHJcbiAgICBjb25zdCBjb3BpZXNZID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKChzdGFnZUhlaWdodCArIDIgKiBjZWxsSCkgLyBibG9ja0gpKTtcclxuICAgIGNvbnN0IGNlbGxzID0gW107XHJcbiAgICBmb3IgKGxldCBjeSA9IDA7IGN5IDwgY29waWVzWTsgY3krKykge1xyXG4gICAgICBmb3IgKGxldCBjeCA9IDA7IGN4IDwgY29waWVzWDsgY3grKykge1xyXG4gICAgICAgIGZvciAobGV0IGogPSAwOyBqIDwgY29sdW1ucyAqIHJvd3M7IGorKykge1xyXG4gICAgICAgICAgY29uc3Qgcm93ID0gTWF0aC5mbG9vcihqIC8gY29sdW1ucyk7XHJcbiAgICAgICAgICBjb25zdCBzaGlmdCA9IG8uZmlsbCA9PT0gJ29mZnNldCcgJiYgcm93ICUgMiA/IGNlbGxXIC8gMiA6IDA7XHJcbiAgICAgICAgICBjZWxscy5wdXNoKHsgaXRlbTogaiAlIGNvdW50LCB4OiBjeCAqIGJsb2NrVyArIChqICUgY29sdW1ucykgKiBjZWxsVyArIHNoaWZ0LCB5OiBjeSAqIGJsb2NrSCArIHJvdyAqIGNlbGxIIH0pO1xyXG4gICAgICAgIH1cclxuICAgICAgfVxyXG4gICAgfVxyXG4gICAgcmV0dXJuIHsgY2VsbHMsIGNvbHVtbnMsIHBlcmlvZFg6IGNvcGllc1ggKiBibG9ja1csIHBlcmlvZFk6IGNvcGllc1kgKiBibG9ja0ggfTtcclxuICB9LFxyXG5cclxuICBpdGVtT2Y6IChlbGVtZW50LCBjdHgpID0+IGN0eC5sYXlvdXQuY2VsbHNbZWxlbWVudF0uaXRlbSxcclxuXHJcbiAgcGxhY2UoZWxlbWVudCwgc3RhdGUsIGN0eCkge1xyXG4gICAgY29uc3QgeyB4LCB5IH0gPSBjZWxsUG9zaXRpb24oZWxlbWVudCwgc3RhdGUsIGN0eC5sYXlvdXQpO1xyXG4gICAgbGV0IHogPSAwO1xyXG4gICAgaWYgKGN0eC5vcHRpb25zLmJ1bGdlKSB7XHJcbiAgICAgIC8vIFJpZ29uZmlhbWVudG86IGdsaSBlbGVtZW50aSB2aWNpbmkgYWwgY2VudHJvIGRlbGxhIHNjZW5hIHNpIGF2dmljaW5hbm8gYSBjaGkgZ3VhcmRhXHJcbiAgICAgIGNvbnN0IHJlYWNoID0gTWF0aC5tYXgoY3R4LnN0YWdlV2lkdGgsIGN0eC5zdGFnZUhlaWdodCkgKiAwLjY7XHJcbiAgICAgIGNvbnN0IGZhbGxvZmYgPSAxIC0gKHggKiB4ICsgeSAqIHkpIC8gKHJlYWNoICogcmVhY2gpO1xyXG4gICAgICBpZiAoZmFsbG9mZiA+IDApIHogPSBjdHgub3B0aW9ucy5idWxnZSAqIGZhbGxvZmYgKiBmYWxsb2ZmO1xyXG4gICAgfVxyXG4gICAgcmV0dXJuIHsgeCwgeSwgeiB9O1xyXG4gIH0sXHJcblxyXG4gIGZvY3VzT2Y6IChzdGF0ZSwgY3R4KSA9PiBjdHgubGF5b3V0LmNlbGxzW25lYXJlc3RDZWxsKHN0YXRlLCBjdHgubGF5b3V0KV0uaXRlbSxcclxuICBuZWFyZXN0RWxlbWVudDogKGluZGV4LCBzdGF0ZSwgY3R4KSA9PiBuZWFyZXN0Q2VsbChzdGF0ZSwgY3R4LmxheW91dCwgaW5kZXgpLFxyXG5cclxuICBzdGF0ZUZvcihpbmRleCwgc3RhdGUsIGN0eCwgZWxlbWVudCkge1xyXG4gICAgY29uc3QgbGF5b3V0ID0gY3R4LmxheW91dDtcclxuICAgIGNvbnN0IHRhcmdldCA9IGVsZW1lbnQgIT0gbnVsbCAmJiBsYXlvdXQuY2VsbHNbZWxlbWVudF0/Lml0ZW0gPT09IGluZGV4ID8gZWxlbWVudCA6IG5lYXJlc3RDZWxsKHN0YXRlLCBsYXlvdXQsIGluZGV4KTtcclxuICAgIGNvbnN0IHsgeCwgeSB9ID0gY2VsbFBvc2l0aW9uKHRhcmdldCwgc3RhdGUsIGxheW91dCk7XHJcbiAgICByZXR1cm4gY2xhbXBQbGFuZSh7IHU6IHN0YXRlLnUgKyB4LCB2OiBzdGF0ZS52ICsgeSB9LCBsYXlvdXQpO1xyXG4gIH0sXHJcblxyXG4gIGRyYWcoc3RhcnQsIGR4LCBkeSwgY3R4KSB7XHJcbiAgICBjb25zdCB7IGxheW91dCB9ID0gY3R4O1xyXG4gICAgY29uc3QgdSA9IHN0YXJ0LnUgLSBkeDtcclxuICAgIGNvbnN0IHYgPSBzdGFydC52IC0gZHk7XHJcbiAgICBpZiAobGF5b3V0LnBlcmlvZFgpIHJldHVybiB7IHUsIHYgfTtcclxuICAgIHJldHVybiB7IHU6IHJ1YmJlckJhbmQodSwgLWxheW91dC5saW1pdFgsIGxheW91dC5saW1pdFgpLCB2OiBydWJiZXJCYW5kKHYsIC1sYXlvdXQubGltaXRZLCBsYXlvdXQubGltaXRZKSB9O1xyXG4gIH0sXHJcblxyXG4gIHJlbGVhc2Uoc3RhdGUsIHZlbG9jaXR5LCBjdHgpIHtcclxuICAgIGNvbnN0IHByb2plY3RlZCA9IGNsYW1wUGxhbmUoXHJcbiAgICAgIHsgdTogc3RhdGUudSArIHZlbG9jaXR5LnUgKiBQUk9KRUNUSU9OLCB2OiBzdGF0ZS52ICsgdmVsb2NpdHkudiAqIFBST0pFQ1RJT04gfSxcclxuICAgICAgY3R4LmxheW91dCxcclxuICAgICk7XHJcbiAgICByZXR1cm4gZ3JpZC5zdGF0ZUZvcihncmlkLmZvY3VzT2YocHJvamVjdGVkLCBjdHgpLCBwcm9qZWN0ZWQsIGN0eCk7XHJcbiAgfSxcclxufTtcclxuXHJcbmV4cG9ydCBkZWZhdWx0IGdyaWQ7XHJcbiJdLCJtYXBwaW5ncyI6Ijs7Ozs7OztBQWVBLFNBQVMsYUFBYSxTQUFTLE9BQU8sUUFBUTtDQUM1QyxNQUFNLE9BQU8sT0FBTyxNQUFNO0NBQzFCLElBQUksSUFBSSxLQUFLLElBQUksTUFBTTtDQUN2QixJQUFJLElBQUksS0FBSyxJQUFJLE1BQU07Q0FDdkIsSUFBSSxPQUFPLFNBQVM7RUFDbEIsSUFBSSxhQUFhLEdBQUcsT0FBTyxPQUFPO0VBQ2xDLElBQUksYUFBYSxHQUFHLE9BQU8sT0FBTztDQUNwQztDQUNBLE9BQU87RUFBRTtFQUFHO0NBQUU7QUFDaEI7QUFFQSxTQUFTLFlBQVksT0FBTyxRQUFRLE9BQU8sTUFBTTtDQUMvQyxJQUFJLE9BQU87Q0FDWCxJQUFJLGVBQWU7Q0FDbkIsT0FBTyxNQUFNLFNBQVMsTUFBTSxZQUFZO0VBQ3RDLElBQUksU0FBUyxRQUFRLEtBQUssU0FBUyxNQUFNO0VBQ3pDLE1BQU0sRUFBRSxHQUFHLE1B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