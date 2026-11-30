import { c as clamp, d as track, t as DEG } from "./gallery-arrangements.BKY-yqzq.js";
// frontend/entrypoints/gallery-list.js
/**
* Galleria animata, disposizione "Lista": elementi su una retta inclinabile, con curvatura, onda e profondità.
* Importata da frontend/entrypoints/gallery.js; base comune in frontend/scripts/gallery-arrangements.js.
*/
var listAngle = (ctx) => (ctx.options.angle + (ctx.options.axis === "y" ? 90 : 0)) / DEG;
var listSize = (ctx) => ctx.options.axis === "y" ? ctx.height : ctx.width;
var gallery_list_default = track({
	direction(ctx) {
		const angle = listAngle(ctx);
		return {
			x: Math.cos(angle),
			y: Math.sin(angle)
		};
	},
	spacing: (ctx) => listSize(ctx) + ctx.gap,
	/** Passi dal centro entro cui un elemento può essere visibile (+1 per curvatura, onda e profondità). */
	reach(ctx) {
		const angle = listAngle(ctx);
		const cos = Math.abs(Math.cos(angle));
		const sin = Math.abs(Math.sin(angle));
		const limits = [];
		if (cos > .01) limits.push((ctx.stageWidth / 2 + ctx.width) / cos);
		if (sin > .01) limits.push((ctx.stageHeight / 2 + ctx.height) / sin);
		return Math.ceil(Math.min(...limits) / (listSize(ctx) + ctx.gap)) + 1;
	},
	place(d, ctx, open) {
		const o = ctx.options;
		const angle = listAngle(ctx);
		const size = listSize(ctx);
		let along = d * (size + ctx.gap);
		if (open) {
			const push = Math.max(0, size * (open.scale - 1) / 2 + ctx.room - ctx.gap);
			along += Math.sign(d - open.d) * push * open.progress;
		}
		const wave = o.wave * Math.sin(d * Math.PI / 2);
		const curl = clamp(o.curl * d, -90, 90);
		const vertical = o.axis === "y";
		return {
			x: Math.cos(angle) * along - Math.sin(angle) * wave,
			y: Math.sin(angle) * along + Math.cos(angle) * wave,
			z: -o.depth * Math.abs(d) - o.recede * d,
			rx: vertical ? curl : 0,
			ry: vertical ? o.turn : o.turn - curl
		};
	}
});
export { gallery_list_default as default };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZ2FsbGVyeS1saXN0LkI5WUtTdkFELmpzIiwibmFtZXMiOltdLCJzb3VyY2VzIjpbIi4uL2Zyb250ZW5kL2VudHJ5cG9pbnRzL2dhbGxlcnktbGlzdC5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyIvKipcclxuICogR2FsbGVyaWEgYW5pbWF0YSwgZGlzcG9zaXppb25lIFwiTGlzdGFcIjogZWxlbWVudGkgc3UgdW5hIHJldHRhIGluY2xpbmFiaWxlLCBjb24gY3VydmF0dXJhLCBvbmRhIGUgcHJvZm9uZGl0w6AuXHJcbiAqIEltcG9ydGF0YSBkYSBmcm9udGVuZC9lbnRyeXBvaW50cy9nYWxsZXJ5LmpzOyBiYXNlIGNvbXVuZSBpbiBmcm9udGVuZC9zY3JpcHRzL2dhbGxlcnktYXJyYW5nZW1lbnRzLmpzLlxyXG4gKi9cclxuXHJcbmltcG9ydCB7IERFRywgY2xhbXAsIHRyYWNrIH0gZnJvbSAnQC9zY3JpcHRzL2dhbGxlcnktYXJyYW5nZW1lbnRzLmpzJztcclxuXHJcbmNvbnN0IGxpc3RBbmdsZSA9IChjdHgpID0+IChjdHgub3B0aW9ucy5hbmdsZSArIChjdHgub3B0aW9ucy5heGlzID09PSAneScgPyA5MCA6IDApKSAvIERFRztcclxuY29uc3QgbGlzdFNpemUgPSAoY3R4KSA9PiAoY3R4Lm9wdGlvbnMuYXhpcyA9PT0gJ3knID8gY3R4LmhlaWdodCA6IGN0eC53aWR0aCk7XHJcblxyXG5leHBvcnQgZGVmYXVsdCB0cmFjayh7XHJcbiAgZGlyZWN0aW9uKGN0eCkge1xyXG4gICAgY29uc3QgYW5nbGUgPSBsaXN0QW5nbGUoY3R4KTtcclxuICAgIHJldHVybiB7IHg6IE1hdGguY29zKGFuZ2xlKSwgeTogTWF0aC5zaW4oYW5nbGUpIH07XHJcbiAgfSxcclxuICBzcGFjaW5nOiAoY3R4KSA9PiBsaXN0U2l6ZShjdHgpICsgY3R4LmdhcCxcclxuICAvKiogUGFzc2kgZGFsIGNlbnRybyBlbnRybyBjdWkgdW4gZWxlbWVudG8gcHXDsiBlc3NlcmUgdmlzaWJpbGUgKCsxIHBlciBjdXJ2YXR1cmEsIG9uZGEgZSBwcm9mb25kaXTDoCkuICovXHJcbiAgcmVhY2goY3R4KSB7XHJcbiAgICBjb25zdCBhbmdsZSA9IGxpc3RBbmdsZShjdHgpO1xyXG4gICAgY29uc3QgY29zID0gTWF0aC5hYnMoTWF0aC5jb3MoYW5nbGUpKTtcclxuICAgIGNvbnN0IHNpbiA9IE1hdGguYWJzKE1hdGguc2luKGFuZ2xlKSk7XHJcbiAgICAvLyBEaXN0YW56YSBsdW5nbyBpbCBwZXJjb3JzbyBvbHRyZSBsYSBxdWFsZSBsJ2VsZW1lbnRvIMOoIHVzY2l0byBkYWxsYSBzY2VuYSAoY2hlIHRhZ2xpYSBpIGJvcmRpKVxyXG4gICAgY29uc3QgbGltaXRzID0gW107XHJcbiAgICBpZiAoY29zID4gMC4wMSkgbGltaXRzLnB1c2goKGN0eC5zdGFnZVdpZHRoIC8gMiArIGN0eC53aWR0aCkgLyBjb3MpO1xyXG4gICAgaWYgKHNpbiA+IDAuMDEpIGxpbWl0cy5wdXNoKChjdHguc3RhZ2VIZWlnaHQgLyAyICsgY3R4LmhlaWdodCkgLyBzaW4pO1xyXG4gICAgcmV0dXJuIE1hdGguY2VpbChNYXRoLm1pbiguLi5saW1pdHMpIC8gKGxpc3RTaXplKGN0eCkgKyBjdHguZ2FwKSkgKyAxO1xyXG4gIH0sXHJcbiAgcGxhY2UoZCwgY3R4LCBvcGVuKSB7XHJcbiAgICBjb25zdCBvID0gY3R4Lm9wdGlvbnM7XHJcbiAgICBjb25zdCBhbmdsZSA9IGxpc3RBbmdsZShjdHgpO1xyXG4gICAgY29uc3Qgc2l6ZSA9IGxpc3RTaXplKGN0eCk7XHJcbiAgICBsZXQgYWxvbmcgPSBkICogKHNpemUgKyBjdHguZ2FwKTtcclxuICAgIC8vIEVsZW1lbnRvIGFwZXJ0bzogaSB2aWNpbmkgc2kgc3Bvc3Rhbm8gcGVyIGxhc2NpYXJnbGkgc3BhemlvIChwacO5IGlsIG1hcmdpbmUgXCJyb29tXCIpXHJcbiAgICBpZiAob3Blbikge1xyXG4gICAgICBjb25zdCBwdXNoID0gTWF0aC5tYXgoMCwgKHNpemUgKiAob3Blbi5zY2FsZSAtIDEpKSAvIDIgKyBjdHgucm9vbSAtIGN0eC5nYXApO1xyXG4gICAgICBhbG9uZyArPSBNYXRoLnNpZ24oZCAtIG9wZW4uZCkgKiBwdXNoICogb3Blbi5wcm9ncmVzcztcclxuICAgIH1cclxuICAgIGNvbnN0IHdhdmUgPSBvLndhdmUgKiBNYXRoLnNpbigoZCAqIE1hdGguUEkpIC8gMik7XHJcbiAgICBjb25zdCBjdXJsID0gY2xhbXAoby5jdXJsICogZCwgLTkwLCA5MCk7XHJcbiAgICBjb25zdCB2ZXJ0aWNhbCA9IG8uYXhpcyA9PT0gJ3knO1xyXG4gICAgcmV0dXJuIHtcclxuICAgICAgeDogTWF0aC5jb3MoYW5nbGUpICogYWxvbmcgLSBNYXRoLnNpbihhbmdsZSkgKiB3YXZlLFxyXG4gICAgICB5OiBNYXRoLnNpbihhbmdsZSkgKiBhbG9uZyArIE1hdGguY29zKGFuZ2xlKSAqIHdhdmUsXHJcbiAgICAgIHo6IC1vLmRlcHRoICogTWF0aC5hYnMoZCkgLSBvLnJlY2VkZSAqIGQsXHJcbiAgICAgIHJ4OiB2ZXJ0aWNhbCA/IGN1cmwgOiAwLFxyXG4gICAgICByeTogdmVydGljYWwgPyBvLnR1cm4gOiBvLnR1cm4gLSBjdXJsLFxyXG4gICAgfTtcclxuICB9LFxyXG59KTtcclxuIl0sIm1hcHBpbmdzIjoiOzs7Ozs7QUFPQSxJQUFNLGFBQWEsU0FBUyxJQUFJLFFBQVEsU0FBUyxJQUFJLFFBQVEsU0FBUyxNQUFNLEtBQUssTUFBTTtBQUN2RixJQUFNLFlBQVksUUFBUyxJQUFJLFFBQVEsU0FBUyxNQUFNLElBQUksU0FBUyxJQUFJO0FBRXZFLElBQUEsdUJBQWUsTUFBTTtDQUNuQixVQUFVLEtBQUs7RUFDYixNQUFNLFFBQVEsVUFBVSxHQUFHO0VBQzNCLE9BQU87R0FBRSxHQUFHLEtBQUssSUFBSSxLQUFLO0dBQUcsR0FBRyxLQUFLLElBQUksS0FBSztFQUFFO0NBQ2xEO0NBQ0EsVUFBVSxRQUFRLFNBQVMsR0FBRyxJQUFJLElBQUk7O0NBRXRDLE1BQU0sS0FBSztFQUNULE1BQU0sUUFBUSxVQUFVLEdBQUc7RUFDM0IsTUFBTSxNQUFNLEtBQUssSUFBSSxLQUFLLElBQUksS0FBSyxDQUFDO0VBQ3BDLE1BQU0sTUFBTSxLQUFLLElBQUksS0FBSyxJQUFJLEtBQUssQ0FBQztFQUVwQyxNQUFNLFNBQVMsQ0FBQztFQUNoQixJQUFJLE1BQU0sS0FBTSxPQUFPLE1BQU0sSUFBSSxhQUFhLElBQUksSUFBSSxTQUFTLEdBQUc7RUFDbEUsSUFBSSxNQUFNLEtBQU0sT0FBTyxNQUFNLElBQUksY0FBYyxJQUFJLElBQUksVUFBVSxHQUFHO0VBQ3BFLE9BQU8sS0FBSyxLQUFLLEtBQUssSUFBSSxHQUFHLE1BQU0sS0FBSyxTQUFTLEdBQUcsSUFBSSxJQUFJLElBQUksSUFBSTtDQUN0RTtDQUNBLE1BQU0sR0FBRyxLQUFLLE1BQU07RUFDbEIsTUFBTSxJQUFJLElBQUk7RUFDZCxNQUFNLFFBQVEsVUFBVSxHQUFHO0VBQzNCLE1BQU0sT0FBTyxTQUFTLEdBQUc7RUFDekIsSUFBSSxRQUFRLEtBQUssT0FBTyxJQUFJO0VBRTVCLElBQUksTUFBTTtHQUNSLE1BQU0sT0FBTyxLQUFLLElBQUksR0FBSSxRQUFRLEtBQUssUUFBUSxLQUFNLElBQUksSUFBSSxPQUFPLElBQUksR0FBRztHQUMzRSxTQUFTLEtBQUssS0FBSyxJQUFJLEtBQUssQ0FBQyxJQUFJLE9BQU8sS0FBSztFQUMvQztFQUNBLE1BQU0sT0FBTyxFQUFFLE9BQU8sS0FBSyxJQUFLLElBQUksS0FBSyxLQUFNLENBQUM7RUFDaEQsTUFBTSxPQUFPLE1BQU0sRUFBRSxPQUFPLEdBQUcsS0FBSyxFQUFFO0VBQ3RDLE1BQU0sV0FBVyxFQUFFLFNBQVM7RUFDNUIsT0FBTztHQUNMLEdBQUcsS0FBSyxJQUFJLEtBQUssSUFBSSxRQUFRLEtBQUssSUFBSSxLQUFLLElBQUk7R0FDL0MsR0FBRyxLQUFLLElBQUksS0FBSyxJQUFJLFFBQVEsS0FBSyxJQUFJLEtBQUssSUFBSTtHQUMvQyxHQUFHLENBQUMsRUFBRSxRQUFRLEtBQUssSUFBSSxDQUFDLElBQUksRUFBRSxTQUFTO0dBQ3ZDLElBQUksV0FBVyxPQUFPO0dBQ3RCLElBQUksV0FBVyxFQUFFLE9BQU8sRUFBRSxPQUFPO0VBQ25DO0NBQ0Y7QUFDRixDQUFDIn0=