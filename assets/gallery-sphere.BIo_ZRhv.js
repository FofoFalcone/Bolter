import { c as clamp, i as TAU, n as HORIZONTAL_KEYS, r as PROJECTION, s as autoOr, t as DEG } from "./gallery-arrangements.BKY-yqzq.js";
// frontend/entrypoints/gallery-sphere.js
/**
* Galleria animata, disposizione "Sfera": elementi distribuiti uniformemente su una sfera ruotabile in due direzioni.
* Importata da frontend/entrypoints/gallery.js; base comune in frontend/scripts/gallery-arrangements.js.
*/
var MAX_PITCH = Math.PI / 2;
/** Rotazione attorno a y (u) e poi a x (v), con le stesse convenzioni di rotateY()/rotateX() in CSS. */
function rotatePoint(point, state) {
	const cosY = Math.cos(state.u);
	const sinY = Math.sin(state.u);
	const cosX = Math.cos(state.v);
	const sinX = Math.sin(state.v);
	const x = point.x * cosY + point.z * sinY;
	const z = -point.x * sinY + point.z * cosY;
	return {
		x,
		y: point.y * cosX - z * sinX,
		z: point.y * sinX + z * cosX
	};
}
function frontmost(state, ctx) {
	let best = 0;
	let bestZ = -Infinity;
	ctx.layout.points.forEach((point, k) => {
		const { z } = rotatePoint(point, state);
		if (z > bestZ) {
			bestZ = z;
			best = k;
		}
	});
	return best;
}
var sphere = {
	loops: () => true,
	touchAction: () => "none",
	keys: () => HORIZONTAL_KEYS,
	initial: (ctx) => sphere.stateFor(0, {
		u: 0,
		v: 0
	}, ctx),
	prepare(ctx) {
		const { count, width, height, options: o } = ctx;
		const area = count * (width + o.gap) * (height + o.gap);
		const golden = Math.PI * (3 - Math.sqrt(5));
		return {
			points: Array.from({ length: count }, (_, k) => {
				const y = count === 1 ? 0 : 1 - 2 * (k + .5) / count;
				const radius = Math.sqrt(1 - y * y);
				return {
					x: radius * Math.sin(k * golden),
					y,
					z: radius * Math.cos(k * golden)
				};
			}),
			radius: autoOr(o.radius, 1.15 * Math.sqrt(area / (4 * Math.PI)))
		};
	},
	itemOf: (element) => element,
	place(element, state, ctx) {
		const { radius, points } = ctx.layout;
		const p = rotatePoint(points[element], state);
		const pose = {
			x: radius * p.x,
			y: radius * p.y,
			z: radius * p.z - radius
		};
		if (ctx.options.face === "outward") {
			pose.ry = Math.atan2(p.x, p.z) * DEG;
			pose.rx = -Math.asin(clamp(p.y, -1, 1)) * DEG;
		} else pose.opacity = .25 + .75 * ((p.z + 1) / 2);
		return pose;
	},
	focusOf: frontmost,
	nearestElement: (index) => index,
	/** Rotazione che porta l'elemento `index` davanti, scegliendo il giro più vicino allo stato attuale. */
	stateFor(index, state, ctx) {
		const p = ctx.layout.points[index];
		let u = Math.atan2(-p.x, p.z);
		u += TAU * Math.round((state.u - u) / TAU);
		return {
			u,
			v: Math.atan2(p.y, Math.hypot(p.x, p.z))
		};
	},
	drag(start, dx, dy, ctx) {
		const { radius } = ctx.layout;
		return {
			u: start.u + dx / radius,
			v: clamp(start.v - dy / radius, -MAX_PITCH, MAX_PITCH)
		};
	},
	release(state, velocity, ctx) {
		const projected = {
			u: state.u + velocity.u * PROJECTION,
			v: clamp(state.v + velocity.v * PROJECTION, -MAX_PITCH, MAX_PITCH)
		};
		return sphere.stateFor(frontmost(projected, ctx), projected, ctx);
	}
};
export { sphere as default };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZ2FsbGVyeS1zcGhlcmUuQklvX1pSaHYuanMiLCJuYW1lcyI6W10sInNvdXJjZXMiOlsiLi4vZnJvbnRlbmQvZW50cnlwb2ludHMvZ2FsbGVyeS1zcGhlcmUuanMiXSwic291cmNlc0NvbnRlbnQiOlsiLyoqXHJcbiAqIEdhbGxlcmlhIGFuaW1hdGEsIGRpc3Bvc2l6aW9uZSBcIlNmZXJhXCI6IGVsZW1lbnRpIGRpc3RyaWJ1aXRpIHVuaWZvcm1lbWVudGUgc3UgdW5hIHNmZXJhIHJ1b3RhYmlsZSBpbiBkdWUgZGlyZXppb25pLlxyXG4gKiBJbXBvcnRhdGEgZGEgZnJvbnRlbmQvZW50cnlwb2ludHMvZ2FsbGVyeS5qczsgYmFzZSBjb211bmUgaW4gZnJvbnRlbmQvc2NyaXB0cy9nYWxsZXJ5LWFycmFuZ2VtZW50cy5qcy5cclxuICovXHJcblxyXG5pbXBvcnQgeyBERUcsIEhPUklaT05UQUxfS0VZUywgUFJPSkVDVElPTiwgVEFVLCBhdXRvT3IsIGNsYW1wIH0gZnJvbSAnQC9zY3JpcHRzL2dhbGxlcnktYXJyYW5nZW1lbnRzLmpzJztcclxuXHJcbmNvbnN0IE1BWF9QSVRDSCA9IE1hdGguUEkgLyAyO1xyXG5cclxuLyoqIFJvdGF6aW9uZSBhdHRvcm5vIGEgeSAodSkgZSBwb2kgYSB4ICh2KSwgY29uIGxlIHN0ZXNzZSBjb252ZW56aW9uaSBkaSByb3RhdGVZKCkvcm90YXRlWCgpIGluIENTUy4gKi9cclxuZnVuY3Rpb24gcm90YXRlUG9pbnQocG9pbnQsIHN0YXRlKSB7XHJcbiAgY29uc3QgY29zWSA9IE1hdGguY29zKHN0YXRlLnUpO1xyXG4gIGNvbnN0IHNpblkgPSBNYXRoLnNpbihzdGF0ZS51KTtcclxuICBjb25zdCBjb3NYID0gTWF0aC5jb3Moc3RhdGUudik7XHJcbiAgY29uc3Qgc2luWCA9IE1hdGguc2luKHN0YXRlLnYpO1xyXG4gIGNvbnN0IHggPSBwb2ludC54ICogY29zWSArIHBvaW50LnogKiBzaW5ZO1xyXG4gIGNvbnN0IHogPSAtcG9pbnQueCAqIHNpblkgKyBwb2ludC56ICogY29zWTtcclxuICByZXR1cm4geyB4LCB5OiBwb2ludC55ICogY29zWCAtIHogKiBzaW5YLCB6OiBwb2ludC55ICogc2luWCArIHogKiBjb3NYIH07XHJcbn1cclxuXHJcbmZ1bmN0aW9uIGZyb250bW9zdChzdGF0ZSwgY3R4KSB7XHJcbiAgbGV0IGJlc3QgPSAwO1xyXG4gIGxldCBiZXN0WiA9IC1JbmZpbml0eTtcclxuICBjdHgubGF5b3V0LnBvaW50cy5mb3JFYWNoKChwb2ludCwgaykgPT4ge1xyXG4gICAgY29uc3QgeyB6IH0gPSByb3RhdGVQb2ludChwb2ludCwgc3RhdGUpO1xyXG4gICAgaWYgKHogPiBiZXN0Wikge1xyXG4gICAgICBiZXN0WiA9IHo7XHJcbiAgICAgIGJlc3QgPSBrO1xyXG4gICAgfVxyXG4gIH0pO1xyXG4gIHJldHVybiBiZXN0O1xyXG59XHJcblxyXG5jb25zdCBzcGhlcmUgPSB7XHJcbiAgbG9vcHM6ICgpID0+IHRydWUsXHJcbiAgdG91Y2hBY3Rpb246ICgpID0+ICdub25lJyxcclxuICBrZXlzOiAoKSA9PiBIT1JJWk9OVEFMX0tFWVMsXHJcbiAgaW5pdGlhbDogKGN0eCkgPT4gc3BoZXJlLnN0YXRlRm9yKDAsIHsgdTogMCwgdjogMCB9LCBjdHgpLFxyXG5cclxuICBwcmVwYXJlKGN0eCkge1xyXG4gICAgY29uc3QgeyBjb3VudCwgd2lkdGgsIGhlaWdodCwgb3B0aW9uczogbyB9ID0gY3R4O1xyXG4gICAgY29uc3QgYXJlYSA9IGNvdW50ICogKHdpZHRoICsgby5nYXApICogKGhlaWdodCArIG8uZ2FwKTtcclxuICAgIC8vIERpc3RyaWJ1emlvbmUgdW5pZm9ybWUgc3VsbGEgc3VwZXJmaWNpZSAoc3BpcmFsZSBkaSBGaWJvbmFjY2kpXHJcbiAgICBjb25zdCBnb2xkZW4gPSBNYXRoLlBJICogKDMgLSBNYXRoLnNxcnQoNSkpO1xyXG4gICAgY29uc3QgcG9pbnRzID0gQXJyYXkuZnJvbSh7IGxlbmd0aDogY291bnQgfSwgKF8sIGspID0+IHtcclxuICAgICAgY29uc3QgeSA9IGNvdW50ID09PSAxID8gMCA6IDEgLSAoMiAqIChrICsgMC41KSkgLyBjb3VudDtcclxuICAgICAgY29uc3QgcmFkaXVzID0gTWF0aC5zcXJ0KDEgLSB5ICogeSk7XHJcbiAgICAgIHJldHVybiB7IHg6IHJhZGl1cyAqIE1hdGguc2luKGsgKiBnb2xkZW4pLCB5LCB6OiByYWRpdXMgKiBNYXRoLmNvcyhrICogZ29sZGVuKSB9O1xyXG4gICAgfSk7XHJcbiAgICByZXR1cm4geyBwb2ludHMsIHJhZGl1czogYXV0b09yKG8ucmFkaXVzLCAxLjE1ICogTWF0aC5zcXJ0KGFyZWEgLyAoNCAqIE1hdGguUEkpKSkgfTtcclxuICB9LFxyXG5cclxuICBpdGVtT2Y6IChlbGVtZW50KSA9PiBlbGVtZW50LFxyXG5cclxuICBwbGFjZShlbGVtZW50LCBzdGF0ZSwgY3R4KSB7XHJcbiAgICBjb25zdCB7IHJhZGl1cywgcG9pbnRzIH0gPSBjdHgubGF5b3V0O1xyXG4gICAgY29uc3QgcCA9IHJvdGF0ZVBvaW50KHBvaW50c1tlbGVtZW50XSwgc3RhdGUpO1xyXG4gICAgY29uc3QgcG9zZSA9IHsgeDogcmFkaXVzICogcC54LCB5OiByYWRpdXMgKiBwLnksIHo6IHJhZGl1cyAqIHAueiAtIHJhZGl1cyB9O1xyXG4gICAgaWYgKGN0eC5vcHRpb25zLmZhY2UgPT09ICdvdXR3YXJkJykge1xyXG4gICAgICBwb3NlLnJ5ID0gTWF0aC5hdGFuMihwLngsIHAueikgKiBERUc7XHJcbiAgICAgIHBvc2UucnggPSAtTWF0aC5hc2luKGNsYW1wKHAueSwgLTEsIDEpKSAqIERFRztcclxuICAgIH0gZWxzZSB7XHJcbiAgICAgIC8vIFJpdm9sdGkgdmVyc28gY2hpIGd1YXJkYTogcXVlbGxpIHN1bCByZXRybyBzaSBhdHRlbnVhbm8gcGVyIG5vbiBjb3ByaXJlIGlsIGZyb250ZVxyXG4gICAgICBwb3NlLm9wYWNpdHkgPSAwLjI1ICsgMC43NSAqICgocC56ICsgMSkgLyAyKTtcclxuICAgIH1cclxuICAgIHJldHVybiBwb3NlO1xyXG4gIH0sXHJcblxyXG4gIGZvY3VzT2Y6IGZyb250bW9zdCxcclxuICBuZWFyZXN0RWxlbWVudDogKGluZGV4KSA9PiBpbmRleCxcclxuXHJcbiAgLyoqIFJvdGF6aW9uZSBjaGUgcG9ydGEgbCdlbGVtZW50byBgaW5kZXhgIGRhdmFudGksIHNjZWdsaWVuZG8gaWwgZ2lybyBwacO5IHZpY2lubyBhbGxvIHN0YXRvIGF0dHVhbGUuICovXHJcbiAgc3RhdGVGb3IoaW5kZXgsIHN0YXRlLCBjdHgpIHtcclxuICAgIGNvbnN0IHAgPSBjdHgubGF5b3V0LnBvaW50c1tpbmRleF07XHJcbiAgICBsZXQgdSA9IE1hdGguYXRhbjIoLXAueCwgcC56KTtcclxuICAgIHUgKz0gVEFVICogTWF0aC5yb3VuZCgoc3RhdGUudSAtIHUpIC8gVEFVKTtcclxuICAgIHJldHVybiB7IHUsIHY6IE1hdGguYXRhbjIocC55LCBNYXRoLmh5cG90KHAueCwgcC56KSkgfTtcclxuICB9LFxyXG5cclxuICBkcmFnKHN0YXJ0LCBkeCwgZHksIGN0eCkge1xyXG4gICAgY29uc3QgeyByYWRpdXMgfSA9IGN0eC5sYXlvdXQ7XHJcbiAgICByZXR1cm4geyB1OiBzdGFydC51ICsgZHggLyByYWRpdXMsIHY6IGNsYW1wKHN0YXJ0LnYgLSBkeSAvIHJhZGl1cywgLU1BWF9QSVRDSCwgTUFYX1BJVENIKSB9O1xyXG4gIH0sXHJcblxyXG4gIHJlbGVhc2Uoc3RhdGUsIHZlbG9jaXR5LCBjdHgpIHtcclxuICAgIGNvbnN0IHByb2plY3RlZCA9IHtcclxuICAgICAgdTogc3RhdGUudSArIHZlbG9jaXR5LnUgKiBQUk9KRUNUSU9OLFxyXG4gICAgICB2OiBjbGFtcChzdGF0ZS52ICsgdmVsb2NpdHkudiAqIFBST0pFQ1RJT04sIC1NQVhfUElUQ0gsIE1BWF9QSVRDSCksXHJcbiAgICB9O1xyXG4gICAgcmV0dXJuIHNwaGVyZS5zdGF0ZUZvcihmcm9udG1vc3QocHJvamVjdGVkLCBjdHgpLCBwcm9qZWN0ZWQsIGN0eCk7XHJcbiAgfSxcclxufTtcclxuXHJcbmV4cG9ydCBkZWZhdWx0IHNwaGVyZTtcclxuIl0sIm1hcHBpbmdzIjoiOzs7Ozs7QUFPQSxJQUFNLFlBQVksS0FBSyxLQUFLOztBQUc1QixTQUFTLFlBQVksT0FBTyxPQUFPO0NBQ2pDLE1BQU0sT0FBTyxLQUFLLElBQUksTUFBTSxDQUFDO0NBQzdCLE1BQU0sT0FBTyxLQUFLLElBQUksTUFBTSxDQUFDO0NBQzdCLE1BQU0sT0FBTyxLQUFLLElBQUksTUFBTSxDQUFDO0NBQzdCLE1BQU0sT0FBTyxLQUFLLElBQUksTUFBTSxDQUFDO0NBQzdCLE1BQU0sSUFBSSxNQUFNLElBQUksT0FBTyxNQUFNLElBQUk7Q0FDckMsTUFBTSxJQUFJLENBQUMsTUFBTSxJQUFJLE9BQU8sTUFBTSxJQUFJO0NBQ3RDLE9BQU87RUFBRTtFQUFHLEdBQUcsTUFBTSxJQUFJLE9BQU8sSUFBSTtFQUFNLEdBQUcsTUFBTSxJQUFJLE9BQU8sSUFBSTtDQUFLO0FBQ3pFO0FBRUEsU0FBUyxVQUFVLE9BQU8sS0FBSztDQUM3QixJQUFJLE9BQU87Q0FDWCxJQUFJLFFBQVE7Q0FDWixJQUFJLE9BQU8sT0FBTyxTQUFTLE9BQU8sTUFBTTtFQUN0QyxNQUFNLEVBQUUsTUFBTSxZQUFZLE9BQU8sS0FBSztFQUN0QyxJQUFJLElBQUksT0FBTztHQUNiLFFBQVE7R0FDUixPQUFPO0VBQ1Q7Q0FDRixDQUFDO0NBQ0QsT0FBTztBQUNUO0FBRUEsSUFBTSxTQUFTO0NBQ2IsYUFBYTtDQUNiLG1CQUFtQjtDQUNuQixZQUFZO0NBQ1osVUFBVSxRQUFRLE9BQU8sU0FBUyxHQUFHO0VBQUUsR0FBRztFQUFHLEdBQUc7Q0FBRSxHQUFHLEdBQUc7Q0FFeEQsUUFBUSxLQUFLO0VBQ1gsTUFBTSxFQUFFLE9BQU8sT0FBTyxRQUFRLFNBQVMsTUFBTTtFQUM3QyxNQUFNLE9BQU8sU0FBUyxRQUFRLEVBQUUsUUFBUSxTQUFTLEVBQUU7RUFFbkQsTUFBTSxTQUFTLEtBQUssTUFBTSxJQUFJLEtBQUssS0FBSyxDQUFDO0VBTXpDLE9BQU87R0FBRSxRQUxNLE1BQU0sS0FBSyxFQUFFLFFBQVEsTUFBTSxJQUFJLEdBQUcsTUFBTTtJQUNyRCxNQUFNLElBQUksVUFBVSxJQUFJLElBQUksSUFBSyxLQUFLLElBQUksTUFBUTtJQUNsRCxNQUFNLFNBQVMsS0FBSyxLQUFLLElBQUksSUFBSSxDQUFDO0lBQ2xDLE9BQU87S0FBRSxHQUFHLFNBQVMsS0FBSyxJQUFJLElBQUksTUFBTTtLQUFHO0tBQUcsR0FBRyxTQUFTLEtBQUssSUFBSSxJQUFJLE1BQU07SUFBRTtHQUNqRixDQUNjO0dBQUcsUUFBUSxPQUFPLEVBQUUsUUFBUSxPQUFPLEtBQUssS0FBSyxRQUFRLElBQUksS0FBSyxHQUFHLENBQUM7RUFBRTtDQUNwRjtDQUVBLFNBQVMsWUFBWTtDQUVyQixNQUFNLFNBQVMsT0FBTyxLQUFLO0VBQ3pCLE1BQU0sRUFBRSxRQUFRLFdBQVcsSUFBSTtFQUMvQixNQUFNLElBQUksWUFBWSxPQUFPLFVBQVUsS0FBSztFQUM1QyxNQUFNLE9BQU87R0FBRSxHQUFHLFNBQVMsRUFBRTtHQUFHLEdBQUcsU0FBUyxFQUFFO0dBQUcsR0FBRyxTQUFTLEVBQUUsSUFBSTtFQUFPO0VBQzFFLElBQUksSUFBSSxRQUFRLFNBQVMsV0FBVztHQUNsQyxLQUFLLEtBQUssS0FBSyxNQUFNLEVBQUUsR0FBRyxFQUFFLENBQUMsSUFBSTtHQUNqQyxLQUFLLEtBQUssQ0FBQyxLQUFLLEtBQUssTUFBTSxFQUFFLEdBQUcsSUFBSSxDQUFDLENBQUMsSUFBSTtFQUM1QyxPQUVFLEtBQUssVUFBVSxNQUFPLFFBQVMsRUFBRSxJQUFJLEtBQUs7RUFFNUMsT0FBTztDQUNUO0NBRUEsU0FBUztDQUNULGlCQUFpQixVQUFVOztDQUczQixTQUFTLE9BQU8sT0FBTyxLQUFLO0VBQzFCLE1BQU0sSUFBSSxJQUFJLE9BQU8sT0FBTztFQUM1QixJQUFJLElBQUksS0FBSyxNQUFNLENBQUMsRUFBRSxHQUFHLEVBQUUsQ0FBQztFQUM1QixLQUFLLE1BQU0sS0FBSyxPQUFPLE1BQU0sSUFBSSxLQUFLLEdBQUc7RUFDekMsT0FBTztHQUFFO0dBQUcsR0FBRyxLQUFLLE1BQU0sRUFBRSxHQUFHLEtBQUssTUFBTSxFQUFFLEdBQUcsRUFBRSxDQUFDLENBQUM7RUFBRTtDQUN2RDtDQUVBLEtBQUssT0FBTyxJQUFJLElBQUksS0FBSztFQUN2QixNQUFNLEVBQUUsV0FBVyxJQUFJO0VBQ3ZCLE9BQU87R0FBRSxHQUFHLE1BQU0sSUFBSSxLQUFLO0dBQVEsR0FBRyxNQUFNLE1BQU0sSUFBSSxLQUFLLFFBQVEsQ0FBQyxXQUFXLFNBQVM7RUFBRTtDQUM1RjtDQUVBLFFBQVEsT0FBTyxVQUFVLEtBQUs7RUFDNUIsTUFBTSxZQUFZO0dBQ2hCLEdBQUcsTUFBTSxJQUFJLFNBQVMsSUFBSTtHQUMxQixHQUFHLE1BQU0sTUFBTSxJQUFJLFNBQVMsSUFBSSxZQUFZLENBQUMsV0FBVyxTQUFTO0VBQ25FO0VBQ0EsT0FBTyxPQUFPLFNBQVMsVUFBVSxXQUFXLEdBQUcsR0FBRyxXQUFXLEdBQUc7Q0FDbEU7QUFDRiJ9