import { a as X_AXIS, d as track, s as autoOr, t as DEG } from "./gallery-arrangements.BKY-yqzq.js";
// frontend/entrypoints/gallery-ring.js
/**
* Galleria animata, disposizione "Anello": elementi lungo un arco (fino al cerchio completo) nel piano della pagina.
* Importata da frontend/entrypoints/gallery.js; base comune in frontend/scripts/gallery-arrangements.js.
*/
var gallery_ring_default = track({
	loops: (ctx) => ctx.options.arc >= 360,
	direction: () => X_AXIS,
	prepare(ctx) {
		const o = ctx.options;
		const step = o.arc / DEG / (o.arc >= 360 ? ctx.count : Math.max(ctx.count - 1, 1));
		return {
			step,
			radius: autoOr(o.radius, (ctx.width + ctx.gap) / step)
		};
	},
	spacing: (ctx) => ctx.layout.radius * ctx.layout.step,
	plane: (ctx) => ({ rx: ctx.options.tilt }),
	place(d, ctx) {
		const { radius, step } = ctx.layout;
		const angle = d * step;
		const side = ctx.options.flip ? 1 : -1;
		return {
			x: radius * Math.sin(angle),
			y: side * radius * (1 - Math.cos(angle)),
			rz: ctx.options.upright ? 0 : side * angle * DEG
		};
	}
});
export { gallery_ring_default as default };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZ2FsbGVyeS1yaW5nLkIxV2g3dFZlLmpzIiwibmFtZXMiOltdLCJzb3VyY2VzIjpbIi4uL2Zyb250ZW5kL2VudHJ5cG9pbnRzL2dhbGxlcnktcmluZy5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyIvKipcclxuICogR2FsbGVyaWEgYW5pbWF0YSwgZGlzcG9zaXppb25lIFwiQW5lbGxvXCI6IGVsZW1lbnRpIGx1bmdvIHVuIGFyY28gKGZpbm8gYWwgY2VyY2hpbyBjb21wbGV0bykgbmVsIHBpYW5vIGRlbGxhIHBhZ2luYS5cclxuICogSW1wb3J0YXRhIGRhIGZyb250ZW5kL2VudHJ5cG9pbnRzL2dhbGxlcnkuanM7IGJhc2UgY29tdW5lIGluIGZyb250ZW5kL3NjcmlwdHMvZ2FsbGVyeS1hcnJhbmdlbWVudHMuanMuXHJcbiAqL1xyXG5cclxuaW1wb3J0IHsgREVHLCBYX0FYSVMsIGF1dG9PciwgdHJhY2sgfSBmcm9tICdAL3NjcmlwdHMvZ2FsbGVyeS1hcnJhbmdlbWVudHMuanMnO1xyXG5cclxuZXhwb3J0IGRlZmF1bHQgdHJhY2soe1xyXG4gIGxvb3BzOiAoY3R4KSA9PiBjdHgub3B0aW9ucy5hcmMgPj0gMzYwLFxyXG4gIGRpcmVjdGlvbjogKCkgPT4gWF9BWElTLFxyXG4gIHByZXBhcmUoY3R4KSB7XHJcbiAgICBjb25zdCBvID0gY3R4Lm9wdGlvbnM7XHJcbiAgICBjb25zdCBhcmMgPSBvLmFyYyAvIERFRztcclxuICAgIGNvbnN0IHN0ZXAgPSBhcmMgLyAoby5hcmMgPj0gMzYwID8gY3R4LmNvdW50IDogTWF0aC5tYXgoY3R4LmNvdW50IC0gMSwgMSkpO1xyXG4gICAgcmV0dXJuIHsgc3RlcCwgcmFkaXVzOiBhdXRvT3Ioby5yYWRpdXMsIChjdHgud2lkdGggKyBjdHguZ2FwKSAvIHN0ZXApIH07XHJcbiAgfSxcclxuICBzcGFjaW5nOiAoY3R4KSA9PiBjdHgubGF5b3V0LnJhZGl1cyAqIGN0eC5sYXlvdXQuc3RlcCxcclxuICBwbGFuZTogKGN0eCkgPT4gKHsgcng6IGN0eC5vcHRpb25zLnRpbHQgfSksXHJcbiAgcGxhY2UoZCwgY3R4KSB7XHJcbiAgICBjb25zdCB7IHJhZGl1cywgc3RlcCB9ID0gY3R4LmxheW91dDtcclxuICAgIGNvbnN0IGFuZ2xlID0gZCAqIHN0ZXA7XHJcbiAgICAvLyBDZW50cm8gZGVsbCdhbmVsbG8gc29wcmEgbCdlbGVtZW50byBpbiBwcmltbyBwaWFubyAoY3VydmEgdmVyc28gbCdhbHRvKSBvIHNvdHRvIChmbGlwKVxyXG4gICAgY29uc3Qgc2lkZSA9IGN0eC5vcHRpb25zLmZsaXAgPyAxIDogLTE7XHJcbiAgICByZXR1cm4ge1xyXG4gICAgICB4OiByYWRpdXMgKiBNYXRoLnNpbihhbmdsZSksXHJcbiAgICAgIHk6IHNpZGUgKiByYWRpdXMgKiAoMSAtIE1hdGguY29zKGFuZ2xlKSksXHJcbiAgICAgIHJ6OiBjdHgub3B0aW9ucy51cHJpZ2h0ID8gMCA6IHNpZGUgKiBhbmdsZSAqIERFRyxcclxuICAgIH07XHJcbiAgfSxcclxufSk7XHJcbiJdLCJtYXBwaW5ncyI6Ijs7Ozs7O0FBT0EsSUFBQSx1QkFBZSxNQUFNO0NBQ25CLFFBQVEsUUFBUSxJQUFJLFFBQVEsT0FBTztDQUNuQyxpQkFBaUI7Q0FDakIsUUFBUSxLQUFLO0VBQ1gsTUFBTSxJQUFJLElBQUk7RUFFZCxNQUFNLE9BRE0sRUFBRSxNQUFNLE9BQ0EsRUFBRSxPQUFPLE1BQU0sSUFBSSxRQUFRLEtBQUssSUFBSSxJQUFJLFFBQVEsR0FBRyxDQUFDO0VBQ3hFLE9BQU87R0FBRTtHQUFNLFFBQVEsT0FBTyxFQUFFLFNBQVMsSUFBSSxRQUFRLElBQUksT0FBTyxJQUFJO0VBQUU7Q0FDeEU7Q0FDQSxVQUFVLFFBQVEsSUFBSSxPQUFPLFNBQVMsSUFBSSxPQUFPO0NBQ2pELFFBQVEsU0FBUyxFQUFFLElBQUksSUFBSSxRQUFRLEtBQUs7Q0FDeEMsTUFBTSxHQUFHLEtBQUs7RUFDWixNQUFNLEVBQUUsUUFBUSxTQUFTLElBQUk7RUFDN0IsTUFBTSxRQUFRLElBQUk7RUFFbEIsTUFBTSxPQUFPLElBQUksUUFBUSxPQUFPLElBQUk7RUFDcEMsT0FBTztHQUNMLEdBQUcsU0FBUyxLQUFLLElBQUksS0FBSztHQUMxQixHQUFHLE9BQU8sVUFBVSxJQUFJLEtBQUssSUFBSSxLQUFLO0dBQ3RDLElBQUksSUFBSSxRQUFRLFVBQVUsSUFBSSxPQUFPLFFBQVE7RUFDL0M7Q0FDRjtBQUNGLENBQUMifQ==