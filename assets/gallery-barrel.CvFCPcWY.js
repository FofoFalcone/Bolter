import { a as X_AXIS, d as track, i as TAU, o as Y_AXIS, s as autoOr, t as DEG } from "./gallery-arrangements.BF2y8_L8.js";
// frontend/entrypoints/gallery-barrel.js
/** Disposizione "Cilindro" di gallery.js: elementi su un cilindro orizzontale o verticale. */
var gallery_barrel_default = track({
	loops: () => true,
	direction: (ctx) => ctx.options.axis === "y" ? Y_AXIS : X_AXIS,
	prepare(ctx) {
		const size = (ctx.options.axis === "y" ? ctx.height : ctx.width) + ctx.gap;
		return {
			radius: autoOr(ctx.options.radius, ctx.count * size / TAU),
			step: TAU / ctx.count
		};
	},
	spacing: (ctx) => ctx.layout.radius * ctx.layout.step,
	plane: (ctx) => ctx.options.axis === "y" ? {
		ry: ctx.options.tilt,
		pivot: ctx.layout.radius
	} : {
		rx: ctx.options.tilt,
		pivot: ctx.layout.radius
	},
	place(d, ctx) {
		const { radius, step } = ctx.layout;
		const angle = d * step;
		const along = radius * Math.sin(angle);
		const z = radius * Math.cos(angle) - radius;
		return ctx.options.axis === "y" ? {
			y: along,
			z,
			rx: -angle * DEG
		} : {
			x: along,
			z,
			ry: angle * DEG
		};
	}
});
export { gallery_barrel_default as default };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZ2FsbGVyeS1iYXJyZWwuQ3ZGQ1BjV1kuanMiLCJuYW1lcyI6W10sInNvdXJjZXMiOlsiLi4vZnJvbnRlbmQvZW50cnlwb2ludHMvZ2FsbGVyeS1iYXJyZWwuanMiXSwic291cmNlc0NvbnRlbnQiOlsiLyoqIERpc3Bvc2l6aW9uZSBcIkNpbGluZHJvXCIgZGkgZ2FsbGVyeS5qczogZWxlbWVudGkgc3UgdW4gY2lsaW5kcm8gb3JpenpvbnRhbGUgbyB2ZXJ0aWNhbGUuICovXG5cbmltcG9ydCB7IERFRywgVEFVLCBYX0FYSVMsIFlfQVhJUywgYXV0b09yLCB0cmFjayB9IGZyb20gJ0Avc2NyaXB0cy9nYWxsZXJ5LWFycmFuZ2VtZW50cy5qcyc7XG5cbmV4cG9ydCBkZWZhdWx0IHRyYWNrKHtcbiAgbG9vcHM6ICgpID0+IHRydWUsXG4gIGRpcmVjdGlvbjogKGN0eCkgPT4gKGN0eC5vcHRpb25zLmF4aXMgPT09ICd5JyA/IFlfQVhJUyA6IFhfQVhJUyksXG4gIHByZXBhcmUoY3R4KSB7XG4gICAgY29uc3Qgc2l6ZSA9IChjdHgub3B0aW9ucy5heGlzID09PSAneScgPyBjdHguaGVpZ2h0IDogY3R4LndpZHRoKSArIGN0eC5nYXA7XG4gICAgcmV0dXJuIHsgcmFkaXVzOiBhdXRvT3IoY3R4Lm9wdGlvbnMucmFkaXVzLCAoY3R4LmNvdW50ICogc2l6ZSkgLyBUQVUpLCBzdGVwOiBUQVUgLyBjdHguY291bnQgfTtcbiAgfSxcbiAgc3BhY2luZzogKGN0eCkgPT4gY3R4LmxheW91dC5yYWRpdXMgKiBjdHgubGF5b3V0LnN0ZXAsXG4gIC8vIEluY2xpbmF6aW9uZSBkZWxsYSBjYW1lcmEgYXR0b3JubyBhbGwnYXNzZSBkZWwgY2lsaW5kcm8gKHBpdm90ID0gcmFnZ2lvKVxuICBwbGFuZTogKGN0eCkgPT5cbiAgICBjdHgub3B0aW9ucy5heGlzID09PSAneSdcbiAgICAgID8geyByeTogY3R4Lm9wdGlvbnMudGlsdCwgcGl2b3Q6IGN0eC5sYXlvdXQucmFkaXVzIH1cbiAgICAgIDogeyByeDogY3R4Lm9wdGlvbnMudGlsdCwgcGl2b3Q6IGN0eC5sYXlvdXQucmFkaXVzIH0sXG4gIHBsYWNlKGQsIGN0eCkge1xuICAgIGNvbnN0IHsgcmFkaXVzLCBzdGVwIH0gPSBjdHgubGF5b3V0O1xuICAgIGNvbnN0IGFuZ2xlID0gZCAqIHN0ZXA7XG4gICAgY29uc3QgYWxvbmcgPSByYWRpdXMgKiBNYXRoLnNpbihhbmdsZSk7XG4gICAgY29uc3QgeiA9IHJhZGl1cyAqIE1hdGguY29zKGFuZ2xlKSAtIHJhZGl1cztcbiAgICByZXR1cm4gY3R4Lm9wdGlvbnMuYXhpcyA9PT0gJ3knID8geyB5OiBhbG9uZywgeiwgcng6IC1hbmdsZSAqIERFRyB9IDogeyB4OiBhbG9uZywgeiwgcnk6IGFuZ2xlICogREVHIH07XG4gIH0sXG59KTtcbiJdLCJtYXBwaW5ncyI6Ijs7O0FBSUEsSUFBQSx5QkFBZSxNQUFNO0NBQ25CLGFBQWE7Q0FDYixZQUFZLFFBQVMsSUFBSSxRQUFRLFNBQVMsTUFBTSxTQUFTO0NBQ3pELFFBQVEsS0FBSztFQUNYLE1BQU0sUUFBUSxJQUFJLFFBQVEsU0FBUyxNQUFNLElBQUksU0FBUyxJQUFJLFNBQVMsSUFBSTtFQUN2RSxPQUFPO0dBQUUsUUFBUSxPQUFPLElBQUksUUFBUSxRQUFTLElBQUksUUFBUSxPQUFRLEdBQUc7R0FBRyxNQUFNLE1BQU0sSUFBSTtFQUFNO0NBQy9GO0NBQ0EsVUFBVSxRQUFRLElBQUksT0FBTyxTQUFTLElBQUksT0FBTztDQUVqRCxRQUFRLFFBQ04sSUFBSSxRQUFRLFNBQVMsTUFDakI7RUFBRSxJQUFJLElBQUksUUFBUTtFQUFNLE9BQU8sSUFBSSxPQUFPO0NBQU8sSUFDakQ7RUFBRSxJQUFJLElBQUksUUFBUTtFQUFNLE9BQU8sSUFBSSxPQUFPO0NBQU87Q0FDdkQsTUFBTSxHQUFHLEtBQUs7RUFDWixNQUFNLEVBQUUsUUFBUSxTQUFTLElBQUk7RUFDN0IsTUFBTSxRQUFRLElBQUk7RUFDbEIsTUFBTSxRQUFRLFNBQVMsS0FBSyxJQUFJLEtBQUs7RUFDckMsTUFBTSxJQUFJLFNBQVMsS0FBSyxJQUFJLEtBQUssSUFBSTtFQUNyQyxPQUFPLElBQUksUUFBUSxTQUFTLE1BQU07R0FBRSxHQUFHO0dBQU87R0FBRyxJQUFJLENBQUMsUUFBUTtFQUFJLElBQUk7R0FBRSxHQUFHO0dBQU87R0FBRyxJQUFJLFFBQVE7RUFBSTtDQUN2RztBQUNGLENBQUMifQ==