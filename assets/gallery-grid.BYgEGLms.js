import { c as clamp, f as wrapCentered, n as HORIZONTAL_KEYS, r as PROJECTION, s as autoOr, u as rubberBand } from "./gallery-arrangements.BF2y8_L8.js";
// frontend/entrypoints/gallery-grid.js
/** Disposizione "Griglia" di gallery.js: piano trascinabile in due direzioni, limitato o ripetuto. */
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
	* "none": solo gli elementi, con spostamento limitato. "sequence"/"offset": blocco ripetuto finché
	* copre la scena (piano infinito); le celle oltre la prima copia diventano cloni in gallery.js.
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

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZ2FsbGVyeS1ncmlkLkJZZ0VHTG1zLmpzIiwibmFtZXMiOltdLCJzb3VyY2VzIjpbIi4uL2Zyb250ZW5kL2VudHJ5cG9pbnRzL2dhbGxlcnktZ3JpZC5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyIvKiogRGlzcG9zaXppb25lIFwiR3JpZ2xpYVwiIGRpIGdhbGxlcnkuanM6IHBpYW5vIHRyYXNjaW5hYmlsZSBpbiBkdWUgZGlyZXppb25pLCBsaW1pdGF0byBvIHJpcGV0dXRvLiAqL1xuXG5pbXBvcnQge1xuICBIT1JJWk9OVEFMX0tFWVMsXG4gIFBST0pFQ1RJT04sXG4gIGF1dG9PcixcbiAgY2xhbXAsXG4gIHJ1YmJlckJhbmQsXG4gIHdyYXBDZW50ZXJlZCxcbn0gZnJvbSAnQC9zY3JpcHRzL2dhbGxlcnktYXJyYW5nZW1lbnRzLmpzJztcblxuZnVuY3Rpb24gY2VsbFBvc2l0aW9uKGVsZW1lbnQsIHN0YXRlLCBsYXlvdXQpIHtcbiAgY29uc3QgY2VsbCA9IGxheW91dC5jZWxsc1tlbGVtZW50XTtcbiAgbGV0IHggPSBjZWxsLnggLSBzdGF0ZS51O1xuICBsZXQgeSA9IGNlbGwueSAtIHN0YXRlLnY7XG4gIGlmIChsYXlvdXQucGVyaW9kWCkge1xuICAgIHggPSB3cmFwQ2VudGVyZWQoeCwgbGF5b3V0LnBlcmlvZFgpO1xuICAgIHkgPSB3cmFwQ2VudGVyZWQoeSwgbGF5b3V0LnBlcmlvZFkpO1xuICB9XG4gIHJldHVybiB7IHgsIHkgfTtcbn1cblxuZnVuY3Rpb24gbmVhcmVzdENlbGwoc3RhdGUsIGxheW91dCwgaXRlbSA9IG51bGwpIHtcbiAgbGV0IGJlc3QgPSAwO1xuICBsZXQgYmVzdERpc3RhbmNlID0gSW5maW5pdHk7XG4gIGxheW91dC5jZWxscy5mb3JFYWNoKChjZWxsLCBlbGVtZW50KSA9PiB7XG4gICAgaWYgKGl0ZW0gIT09IG51bGwgJiYgY2VsbC5pdGVtICE9PSBpdGVtKSByZXR1cm47XG4gICAgY29uc3QgeyB4LCB5IH0gPSBjZWxsUG9zaXRpb24oZWxlbWVudCwgc3RhdGUsIGxheW91dCk7XG4gICAgY29uc3QgZGlzdGFuY2UgPSB4ICogeCArIHkgKiB5O1xuICAgIGlmIChkaXN0YW5jZSA8IGJlc3REaXN0YW5jZSkge1xuICAgICAgYmVzdERpc3RhbmNlID0gZGlzdGFuY2U7XG4gICAgICBiZXN0ID0gZWxlbWVudDtcbiAgICB9XG4gIH0pO1xuICByZXR1cm4gYmVzdDtcbn1cblxuZnVuY3Rpb24gY2xhbXBQbGFuZShzdGF0ZSwgbGF5b3V0KSB7XG4gIGlmIChsYXlvdXQucGVyaW9kWCkgcmV0dXJuIHN0YXRlO1xuICByZXR1cm4geyB1OiBjbGFtcChzdGF0ZS51LCAtbGF5b3V0LmxpbWl0WCwgbGF5b3V0LmxpbWl0WCksIHY6IGNsYW1wKHN0YXRlLnYsIC1sYXlvdXQubGltaXRZLCBsYXlvdXQubGltaXRZKSB9O1xufVxuXG5jb25zdCBncmlkID0ge1xuICBsb29wczogKGN0eCkgPT4gY3R4Lm9wdGlvbnMuZmlsbCAhPT0gJ25vbmUnLFxuICB0b3VjaEFjdGlvbjogKCkgPT4gJ25vbmUnLFxuICBrZXlzOiAoY3R4KSA9PiAoeyAuLi5IT1JJWk9OVEFMX0tFWVMsIEFycm93RG93bjogY3R4LmxheW91dC5jb2x1bW5zLCBBcnJvd1VwOiAtY3R4LmxheW91dC5jb2x1bW5zIH0pLFxuICBpbml0aWFsOiAoKSA9PiAoeyB1OiAwLCB2OiAwIH0pLFxuICBwbGFuZTogKGN0eCkgPT4gKHsgcng6IGN0eC5vcHRpb25zLnJvdGF0ZVgsIHJ5OiBjdHgub3B0aW9ucy5yb3RhdGVZLCByejogY3R4Lm9wdGlvbnMucm90YXRlWiB9KSxcblxuICAvKipcbiAgICogXCJub25lXCI6IHNvbG8gZ2xpIGVsZW1lbnRpLCBjb24gc3Bvc3RhbWVudG8gbGltaXRhdG8uIFwic2VxdWVuY2VcIi9cIm9mZnNldFwiOiBibG9jY28gcmlwZXR1dG8gZmluY2jDqVxuICAgKiBjb3ByZSBsYSBzY2VuYSAocGlhbm8gaW5maW5pdG8pOyBsZSBjZWxsZSBvbHRyZSBsYSBwcmltYSBjb3BpYSBkaXZlbnRhbm8gY2xvbmkgaW4gZ2FsbGVyeS5qcy5cbiAgICovXG4gIHByZXBhcmUoY3R4KSB7XG4gICAgY29uc3QgeyBjb3VudCwgd2lkdGgsIGhlaWdodCwgZ2FwLCBzdGFnZVdpZHRoLCBzdGFnZUhlaWdodCwgb3B0aW9uczogbyB9ID0gY3R4O1xuICAgIGNvbnN0IGNlbGxXID0gd2lkdGggKyBnYXA7XG4gICAgY29uc3QgY2VsbEggPSBoZWlnaHQgKyBnYXA7XG4gICAgY29uc3QgcmVwZWF0ID0gby5maWxsICE9PSAnbm9uZSc7XG4gICAgY29uc3QgYXV0b0NvbHVtbnMgPSByZXBlYXQgPyBNYXRoLmNlaWwoTWF0aC5zcXJ0KGNvdW50KSkgOiBNYXRoLmZsb29yKChzdGFnZVdpZHRoICsgZ2FwKSAvIGNlbGxXKTtcbiAgICBjb25zdCBjb2x1bW5zID0gY2xhbXAoYXV0b09yKG8uY29sdW1ucywgYXV0b0NvbHVtbnMpLCAxLCByZXBlYXQgPyA4IDogY291bnQpO1xuICAgIGxldCByb3dzID0gTWF0aC5jZWlsKGNvdW50IC8gY29sdW1ucyk7XG5cbiAgICBpZiAoIXJlcGVhdCkge1xuICAgICAgY29uc3QgY2VsbHMgPSBBcnJheS5mcm9tKHsgbGVuZ3RoOiBjb3VudCB9LCAoXywgaykgPT4gKHtcbiAgICAgICAgaXRlbTogayxcbiAgICAgICAgeDogKGsgJSBjb2x1bW5zKSAqIGNlbGxXIC0gKChjb2x1bW5zIC0gMSkgKiBjZWxsVykgLyAyLFxuICAgICAgICB5OiBNYXRoLmZsb29yKGsgLyBjb2x1bW5zKSAqIGNlbGxIIC0gKChyb3dzIC0gMSkgKiBjZWxsSCkgLyAyLFxuICAgICAgfSkpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgY2VsbHMsXG4gICAgICAgIGNvbHVtbnMsXG4gICAgICAgIGxpbWl0WDogTWF0aC5tYXgoMCwgKGNvbHVtbnMgKiBjZWxsVyAtIHN0YWdlV2lkdGgpIC8gMiksXG4gICAgICAgIGxpbWl0WTogTWF0aC5tYXgoMCwgKHJvd3MgKiBjZWxsSCAtIHN0YWdlSGVpZ2h0KSAvIDIpLFxuICAgICAgfTtcbiAgICB9XG5cbiAgICAvLyBMbyBzZmFsc2FtZW50byBzaSByaXBldGUgY29ycmV0dGFtZW50ZSBzb2xvIGNvbiB1biBudW1lcm8gcGFyaSBkaSByaWdoZSBuZWwgYmxvY2NvXG4gICAgaWYgKG8uZmlsbCA9PT0gJ29mZnNldCcgJiYgcm93cyAlIDIpIHJvd3MgKj0gMjtcbiAgICBjb25zdCBibG9ja1cgPSBjb2x1bW5zICogY2VsbFc7XG4gICAgY29uc3QgYmxvY2tIID0gcm93cyAqIGNlbGxIO1xuICAgIGNvbnN0IGNvcGllc1ggPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoKHN0YWdlV2lkdGggKyAyICogY2VsbFcpIC8gYmxvY2tXKSk7XG4gICAgY29uc3QgY29waWVzWSA9IE1hdGgubWF4KDEsIE1hdGguY2VpbCgoc3RhZ2VIZWlnaHQgKyAyICogY2VsbEgpIC8gYmxvY2tIKSk7XG4gICAgY29uc3QgY2VsbHMgPSBbXTtcbiAgICBmb3IgKGxldCBjeSA9IDA7IGN5IDwgY29waWVzWTsgY3krKykge1xuICAgICAgZm9yIChsZXQgY3ggPSAwOyBjeCA8IGNvcGllc1g7IGN4KyspIHtcbiAgICAgICAgZm9yIChsZXQgaiA9IDA7IGogPCBjb2x1bW5zICogcm93czsgaisrKSB7XG4gICAgICAgICAgY29uc3Qgcm93ID0gTWF0aC5mbG9vcihqIC8gY29sdW1ucyk7XG4gICAgICAgICAgY29uc3Qgc2hpZnQgPSBvLmZpbGwgPT09ICdvZmZzZXQnICYmIHJvdyAlIDIgPyBjZWxsVyAvIDIgOiAwO1xuICAgICAgICAgIGNlbGxzLnB1c2goeyBpdGVtOiBqICUgY291bnQsIHg6IGN4ICogYmxvY2tXICsgKGogJSBjb2x1bW5zKSAqIGNlbGxXICsgc2hpZnQsIHk6IGN5ICogYmxvY2tIICsgcm93ICogY2VsbEggfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIHsgY2VsbHMsIGNvbHVtbnMsIHBlcmlvZFg6IGNvcGllc1ggKiBibG9ja1csIHBlcmlvZFk6IGNvcGllc1kgKiBibG9ja0ggfTtcbiAgfSxcblxuICBpdGVtT2Y6IChlbGVtZW50LCBjdHgpID0+IGN0eC5sYXlvdXQuY2VsbHNbZWxlbWVudF0uaXRlbSxcblxuICBwbGFjZShlbGVtZW50LCBzdGF0ZSwgY3R4KSB7XG4gICAgY29uc3QgeyB4LCB5IH0gPSBjZWxsUG9zaXRpb24oZWxlbWVudCwgc3RhdGUsIGN0eC5sYXlvdXQpO1xuICAgIGxldCB6ID0gMDtcbiAgICBpZiAoY3R4Lm9wdGlvbnMuYnVsZ2UpIHtcbiAgICAgIGNvbnN0IHJlYWNoID0gTWF0aC5tYXgoY3R4LnN0YWdlV2lkdGgsIGN0eC5zdGFnZUhlaWdodCkgKiAwLjY7XG4gICAgICBjb25zdCBmYWxsb2ZmID0gMSAtICh4ICogeCArIHkgKiB5KSAvIChyZWFjaCAqIHJlYWNoKTtcbiAgICAgIGlmIChmYWxsb2ZmID4gMCkgeiA9IGN0eC5vcHRpb25zLmJ1bGdlICogZmFsbG9mZiAqIGZhbGxvZmY7XG4gICAgfVxuICAgIHJldHVybiB7IHgsIHksIHogfTtcbiAgfSxcblxuICBmb2N1c09mOiAoc3RhdGUsIGN0eCkgPT4gY3R4LmxheW91dC5jZWxsc1tuZWFyZXN0Q2VsbChzdGF0ZSwgY3R4LmxheW91dCldLml0ZW0sXG4gIG5lYXJlc3RFbGVtZW50OiAoaW5kZXgsIHN0YXRlLCBjdHgpID0+IG5lYXJlc3RDZWxsKHN0YXRlLCBjdHgubGF5b3V0LCBpbmRleCksXG5cbiAgc3RhdGVGb3IoaW5kZXgsIHN0YXRlLCBjdHgsIGVsZW1lbnQpIHtcbiAgICBjb25zdCBsYXlvdXQgPSBjdHgubGF5b3V0O1xuICAgIGNvbnN0IHRhcmdldCA9IGVsZW1lbnQgIT0gbnVsbCAmJiBsYXlvdXQuY2VsbHNbZWxlbWVudF0/Lml0ZW0gPT09IGluZGV4ID8gZWxlbWVudCA6IG5lYXJlc3RDZWxsKHN0YXRlLCBsYXlvdXQsIGluZGV4KTtcbiAgICBjb25zdCB7IHgsIHkgfSA9IGNlbGxQb3NpdGlvbih0YXJnZXQsIHN0YXRlLCBsYXlvdXQpO1xuICAgIHJldHVybiBjbGFtcFBsYW5lKHsgdTogc3RhdGUudSArIHgsIHY6IHN0YXRlLnYgKyB5IH0sIGxheW91dCk7XG4gIH0sXG5cbiAgZHJhZyhzdGFydCwgZHgsIGR5LCBjdHgpIHtcbiAgICBjb25zdCB7IGxheW91dCB9ID0gY3R4O1xuICAgIGNvbnN0IHUgPSBzdGFydC51IC0gZHg7XG4gICAgY29uc3QgdiA9IHN0YXJ0LnYgLSBkeTtcbiAgICBpZiAobGF5b3V0LnBlcmlvZFgpIHJldHVybiB7IHUsIHYgfTtcbiAgICByZXR1cm4geyB1OiBydWJiZXJCYW5kKHUsIC1sYXlvdXQubGltaXRYLCBsYXlvdXQubGltaXRYKSwgdjogcnViYmVyQmFuZCh2LCAtbGF5b3V0LmxpbWl0WSwgbGF5b3V0LmxpbWl0WSkgfTtcbiAgfSxcblxuICByZWxlYXNlKHN0YXRlLCB2ZWxvY2l0eSwgY3R4KSB7XG4gICAgY29uc3QgcHJvamVjdGVkID0gY2xhbXBQbGFuZShcbiAgICAgIHsgdTogc3RhdGUudSArIHZlbG9jaXR5LnUgKiBQUk9KRUNUSU9OLCB2OiBzdGF0ZS52ICsgdmVsb2NpdHkudiAqIFBST0pFQ1RJT04gfSxcbiAgICAgIGN0eC5sYXlvdXQsXG4gICAgKTtcbiAgICByZXR1cm4gZ3JpZC5zdGF0ZUZvcihncmlkLmZvY3VzT2YocHJvamVjdGVkLCBjdHgpLCBwcm9qZWN0ZWQsIGN0eCk7XG4gIH0sXG59O1xuXG5leHBvcnQgZGVmYXVsdCBncmlkO1xuIl0sIm1hcHBpbmdzIjoiOzs7QUFXQSxTQUFTLGFBQWEsU0FBUyxPQUFPLFFBQVE7Q0FDNUMsTUFBTSxPQUFPLE9BQU8sTUFBTTtDQUMxQixJQUFJLElBQUksS0FBSyxJQUFJLE1BQU07Q0FDdkIsSUFBSSxJQUFJLEtBQUssSUFBSSxNQUFNO0NBQ3ZCLElBQUksT0FBTyxTQUFTO0VBQ2xCLElBQUksYUFBYSxHQUFHLE9BQU8sT0FBTztFQUNsQyxJQUFJLGFBQWEsR0FBRyxPQUFPLE9BQU87Q0FDcEM7Q0FDQSxPQUFPO0VBQUU7RUFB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