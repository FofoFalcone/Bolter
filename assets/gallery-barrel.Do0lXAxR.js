import { a as X_AXIS, d as track, i as TAU, o as Y_AXIS, s as autoOr, t as DEG } from "./gallery-arrangements.BKY-yqzq.js";
// frontend/entrypoints/gallery-barrel.js
/**
* Galleria animata, disposizione "Cilindro": elementi sulla superficie di un cilindro orizzontale o verticale.
* Importata da frontend/entrypoints/gallery.js; base comune in frontend/scripts/gallery-arrangements.js.
*/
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

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZ2FsbGVyeS1iYXJyZWwuRG8wbFhBeFIuanMiLCJuYW1lcyI6W10sInNvdXJjZXMiOlsiLi4vZnJvbnRlbmQvZW50cnlwb2ludHMvZ2FsbGVyeS1iYXJyZWwuanMiXSwic291cmNlc0NvbnRlbnQiOlsiLyoqXHJcbiAqIEdhbGxlcmlhIGFuaW1hdGEsIGRpc3Bvc2l6aW9uZSBcIkNpbGluZHJvXCI6IGVsZW1lbnRpIHN1bGxhIHN1cGVyZmljaWUgZGkgdW4gY2lsaW5kcm8gb3JpenpvbnRhbGUgbyB2ZXJ0aWNhbGUuXHJcbiAqIEltcG9ydGF0YSBkYSBmcm9udGVuZC9lbnRyeXBvaW50cy9nYWxsZXJ5LmpzOyBiYXNlIGNvbXVuZSBpbiBmcm9udGVuZC9zY3JpcHRzL2dhbGxlcnktYXJyYW5nZW1lbnRzLmpzLlxyXG4gKi9cclxuXHJcbmltcG9ydCB7IERFRywgVEFVLCBYX0FYSVMsIFlfQVhJUywgYXV0b09yLCB0cmFjayB9IGZyb20gJ0Avc2NyaXB0cy9nYWxsZXJ5LWFycmFuZ2VtZW50cy5qcyc7XHJcblxyXG5leHBvcnQgZGVmYXVsdCB0cmFjayh7XHJcbiAgbG9vcHM6ICgpID0+IHRydWUsXHJcbiAgZGlyZWN0aW9uOiAoY3R4KSA9PiAoY3R4Lm9wdGlvbnMuYXhpcyA9PT0gJ3knID8gWV9BWElTIDogWF9BWElTKSxcclxuICBwcmVwYXJlKGN0eCkge1xyXG4gICAgY29uc3Qgc2l6ZSA9IChjdHgub3B0aW9ucy5heGlzID09PSAneScgPyBjdHguaGVpZ2h0IDogY3R4LndpZHRoKSArIGN0eC5nYXA7XHJcbiAgICByZXR1cm4geyByYWRpdXM6IGF1dG9PcihjdHgub3B0aW9ucy5yYWRpdXMsIChjdHguY291bnQgKiBzaXplKSAvIFRBVSksIHN0ZXA6IFRBVSAvIGN0eC5jb3VudCB9O1xyXG4gIH0sXHJcbiAgc3BhY2luZzogKGN0eCkgPT4gY3R4LmxheW91dC5yYWRpdXMgKiBjdHgubGF5b3V0LnN0ZXAsXHJcbiAgLy8gSW5jbGluYXppb25lIGRlbGxhIGNhbWVyYSBhdHRvcm5vIGFsbCdhc3NlIGRlbCBjaWxpbmRybyAocGl2b3QgPSByYWdnaW8pXHJcbiAgcGxhbmU6IChjdHgpID0+XHJcbiAgICBjdHgub3B0aW9ucy5heGlzID09PSAneSdcclxuICAgICAgPyB7IHJ5OiBjdHgub3B0aW9ucy50aWx0LCBwaXZvdDogY3R4LmxheW91dC5yYWRpdXMgfVxyXG4gICAgICA6IHsgcng6IGN0eC5vcHRpb25zLnRpbHQsIHBpdm90OiBjdHgubGF5b3V0LnJhZGl1cyB9LFxyXG4gIHBsYWNlKGQsIGN0eCkge1xyXG4gICAgY29uc3QgeyByYWRpdXMsIHN0ZXAgfSA9IGN0eC5sYXlvdXQ7XHJcbiAgICBjb25zdCBhbmdsZSA9IGQgKiBzdGVwO1xyXG4gICAgY29uc3QgYWxvbmcgPSByYWRpdXMgKiBNYXRoLnNpbihhbmdsZSk7XHJcbiAgICBjb25zdCB6ID0gcmFkaXVzICogTWF0aC5jb3MoYW5nbGUpIC0gcmFkaXVzO1xyXG4gICAgcmV0dXJuIGN0eC5vcHRpb25zLmF4aXMgPT09ICd5JyA/IHsgeTogYWxvbmcsIHosIHJ4OiAtYW5nbGUgKiBERUcgfSA6IHsgeDogYWxvbmcsIHosIHJ5OiBhbmdsZSAqIERFRyB9O1xyXG4gIH0sXHJcbn0pO1xyXG4iXSwibWFwcGluZ3MiOiI7Ozs7OztBQU9BLElBQUEseUJBQWUsTUFBTTtDQUNuQixhQUFhO0NBQ2IsWUFBWSxRQUFTLElBQUksUUFBUSxTQUFTLE1BQU0sU0FBUztDQUN6RCxRQUFRLEtBQUs7RUFDWCxNQUFNLFFBQVEsSUFBSSxRQUFRLFNBQVMsTUFBTSxJQUFJLFNBQVMsSUFBSSxTQUFTLElBQUk7RUFDdkUsT0FBTztHQUFFLFFBQVEsT0FBTyxJQUFJLFFBQVEsUUFBUyxJQUFJLFFBQVEsT0FBUSxHQUFHO0dBQUcsTUFBTSxNQUFNLElBQUk7RUFBTTtDQUMvRjtDQUNBLFVBQVUsUUFBUSxJQUFJLE9BQU8sU0FBUyxJQUFJLE9BQU87Q0FFakQsUUFBUSxRQUNOLElBQUksUUFBUSxTQUFTLE1BQ2pCO0VBQUUsSUFBSSxJQUFJLFFBQVE7RUFBTSxPQUFPLElBQUksT0FBTztDQUFPLElBQ2pEO0VBQUUsSUFBSSxJQUFJLFFBQVE7RUFBTSxPQUFPLElBQUksT0FBTztDQUFPO0NBQ3ZELE1BQU0sR0FBRyxLQUFLO0VBQ1osTUFBTSxFQUFFLFFBQVEsU0FBUyxJQUFJO0VBQzdCLE1BQU0sUUFBUSxJQUFJO0VBQ2xCLE1BQU0sUUFBUSxTQUFTLEtBQUssSUFBSSxLQUFLO0VBQ3JDLE1BQU0sSUFBSSxTQUFTLEtBQUssSUFBSSxLQUFLLElBQUk7RUFDckMsT0FBTyxJQUFJLFFBQVEsU0FBUyxNQUFNO0dBQUUsR0FBRztHQUFPO0dBQUcsSUFBSSxDQUFDLFFBQVE7RUFBSSxJQUFJO0dBQUUsR0FBRztHQUFPO0dBQUcsSUFBSSxRQUFRO0VBQUk7Q0FDdkc7QUFDRixDQUFDIn0=