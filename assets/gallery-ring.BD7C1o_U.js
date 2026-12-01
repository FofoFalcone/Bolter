import { a as X_AXIS, d as track, s as autoOr, t as DEG } from "./gallery-arrangements.BF2y8_L8.js";
// frontend/entrypoints/gallery-ring.js
/** Disposizione "Anello" di gallery.js: arco (fino al cerchio) nel piano della pagina. */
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

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZ2FsbGVyeS1yaW5nLkJEN0Mxb19VLmpzIiwibmFtZXMiOltdLCJzb3VyY2VzIjpbIi4uL2Zyb250ZW5kL2VudHJ5cG9pbnRzL2dhbGxlcnktcmluZy5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyIvKiogRGlzcG9zaXppb25lIFwiQW5lbGxvXCIgZGkgZ2FsbGVyeS5qczogYXJjbyAoZmlubyBhbCBjZXJjaGlvKSBuZWwgcGlhbm8gZGVsbGEgcGFnaW5hLiAqL1xuXG5pbXBvcnQgeyBERUcsIFhfQVhJUywgYXV0b09yLCB0cmFjayB9IGZyb20gJ0Avc2NyaXB0cy9nYWxsZXJ5LWFycmFuZ2VtZW50cy5qcyc7XG5cbmV4cG9ydCBkZWZhdWx0IHRyYWNrKHtcbiAgbG9vcHM6IChjdHgpID0+IGN0eC5vcHRpb25zLmFyYyA+PSAzNjAsXG4gIGRpcmVjdGlvbjogKCkgPT4gWF9BWElTLFxuICBwcmVwYXJlKGN0eCkge1xuICAgIGNvbnN0IG8gPSBjdHgub3B0aW9ucztcbiAgICBjb25zdCBhcmMgPSBvLmFyYyAvIERFRztcbiAgICBjb25zdCBzdGVwID0gYXJjIC8gKG8uYXJjID49IDM2MCA/IGN0eC5jb3VudCA6IE1hdGgubWF4KGN0eC5jb3VudCAtIDEsIDEpKTtcbiAgICByZXR1cm4geyBzdGVwLCByYWRpdXM6IGF1dG9PcihvLnJhZGl1cywgKGN0eC53aWR0aCArIGN0eC5nYXApIC8gc3RlcCkgfTtcbiAgfSxcbiAgc3BhY2luZzogKGN0eCkgPT4gY3R4LmxheW91dC5yYWRpdXMgKiBjdHgubGF5b3V0LnN0ZXAsXG4gIHBsYW5lOiAoY3R4KSA9PiAoeyByeDogY3R4Lm9wdGlvbnMudGlsdCB9KSxcbiAgcGxhY2UoZCwgY3R4KSB7XG4gICAgY29uc3QgeyByYWRpdXMsIHN0ZXAgfSA9IGN0eC5sYXlvdXQ7XG4gICAgY29uc3QgYW5nbGUgPSBkICogc3RlcDtcbiAgICBjb25zdCBzaWRlID0gY3R4Lm9wdGlvbnMuZmxpcCA/IDEgOiAtMTtcbiAgICByZXR1cm4ge1xuICAgICAgeDogcmFkaXVzICogTWF0aC5zaW4oYW5nbGUpLFxuICAgICAgeTogc2lkZSAqIHJhZGl1cyAqICgxIC0gTWF0aC5jb3MoYW5nbGUpKSxcbiAgICAgIHJ6OiBjdHgub3B0aW9ucy51cHJpZ2h0ID8gMCA6IHNpZGUgKiBhbmdsZSAqIERFRyxcbiAgICB9O1xuICB9LFxufSk7XG4iXSwibWFwcGluZ3MiOiI7OztBQUlBLElBQUEsdUJBQWUsTUFBTTtDQUNuQixRQUFRLFFBQVEsSUFBSSxRQUFRLE9BQU87Q0FDbkMsaUJBQWlCO0NBQ2pCLFFBQVEsS0FBSztFQUNYLE1BQU0sSUFBSSxJQUFJO0VBRWQsTUFBTSxPQURNLEVBQUUsTUFBTSxPQUNBLEVBQUUsT0FBTyxNQUFNLElBQUksUUFBUSxLQUFLLElBQUksSUFBSSxRQUFRLEdBQUcsQ0FBQztFQUN4RSxPQUFPO0dBQUU7R0FBTSxRQUFRLE9BQU8sRUFBRSxTQUFTLElBQUksUUFBUSxJQUFJLE9BQU8sSUFBSTtFQUFFO0NBQ3hFO0NBQ0EsVUFBVSxRQUFRLElBQUksT0FBTyxTQUFTLElBQUksT0FBTztDQUNqRCxRQUFRLFNBQVMsRUFBRSxJQUFJLElBQUksUUFBUSxLQUFLO0NBQ3hDLE1BQU0sR0FBRyxLQUFLO0VBQ1osTUFBTSxFQUFFLFFBQVEsU0FBUyxJQUFJO0VBQzdCLE1BQU0sUUFBUSxJQUFJO0VBQ2xCLE1BQU0sT0FBTyxJQUFJLFFBQVEsT0FBTyxJQUFJO0VBQ3BDLE9BQU87R0FDTCxHQUFHLFNBQVMsS0FBSyxJQUFJLEtBQUs7R0FDMUIsR0FBRyxPQUFPLFVBQVUsSUFBSSxLQUFLLElBQUksS0FBSztHQUN0QyxJQUFJLElBQUksUUFBUSxVQUFVLElBQUksT0FBTyxRQUFRO0VBQy9DO0NBQ0Y7QUFDRixDQUFDIn0=