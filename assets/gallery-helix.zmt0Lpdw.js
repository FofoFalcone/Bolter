import { a as X_AXIS, c as clamp, d as track, i as TAU, s as autoOr, t as DEG } from "./gallery-arrangements.BKY-yqzq.js";
// frontend/entrypoints/gallery-helix.js
/**
* Galleria animata, disposizione "Spirale": elementi su un'elica che avanza di un passo a ogni giro.
* Importata da frontend/entrypoints/gallery.js; base comune in frontend/scripts/gallery-arrangements.js.
*/
var gallery_helix_default = track({
	loops: () => false,
	direction: () => X_AXIS,
	prepare(ctx) {
		const o = ctx.options;
		const vertical = o.axis !== "x";
		const around = (vertical ? ctx.width : ctx.height) + ctx.gap;
		const along = (vertical ? ctx.height : ctx.width) + ctx.gap;
		return {
			step: TAU / o.perTurn,
			radius: autoOr(o.radius, o.perTurn * around / TAU),
			pitch: autoOr(o.pitch, along / o.perTurn)
		};
	},
	spacing: (ctx) => ctx.layout.radius * ctx.layout.step,
	place(d, ctx) {
		const { radius, step, pitch } = ctx.layout;
		const angle = d * step;
		const around = radius * Math.sin(angle);
		const z = radius * Math.cos(angle) - radius;
		const opacity = clamp(1.5 - Math.abs(d) / ctx.options.perTurn, 0, 1);
		return ctx.options.axis === "x" ? {
			x: d * pitch,
			y: around,
			z,
			rx: -angle * DEG,
			opacity
		} : {
			x: around,
			y: d * pitch,
			z,
			ry: angle * DEG,
			opacity
		};
	}
});
export { gallery_helix_default as default };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZ2FsbGVyeS1oZWxpeC56bXQwTHBkdy5qcyIsIm5hbWVzIjpbXSwic291cmNlcyI6WyIuLi9mcm9udGVuZC9lbnRyeXBvaW50cy9nYWxsZXJ5LWhlbGl4LmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxyXG4gKiBHYWxsZXJpYSBhbmltYXRhLCBkaXNwb3NpemlvbmUgXCJTcGlyYWxlXCI6IGVsZW1lbnRpIHN1IHVuJ2VsaWNhIGNoZSBhdmFuemEgZGkgdW4gcGFzc28gYSBvZ25pIGdpcm8uXHJcbiAqIEltcG9ydGF0YSBkYSBmcm9udGVuZC9lbnRyeXBvaW50cy9nYWxsZXJ5LmpzOyBiYXNlIGNvbXVuZSBpbiBmcm9udGVuZC9zY3JpcHRzL2dhbGxlcnktYXJyYW5nZW1lbnRzLmpzLlxyXG4gKi9cclxuXHJcbmltcG9ydCB7IERFRywgVEFVLCBYX0FYSVMsIGF1dG9PciwgY2xhbXAsIHRyYWNrIH0gZnJvbSAnQC9zY3JpcHRzL2dhbGxlcnktYXJyYW5nZW1lbnRzLmpzJztcclxuXHJcbmV4cG9ydCBkZWZhdWx0IHRyYWNrKHtcclxuICBsb29wczogKCkgPT4gZmFsc2UsXHJcbiAgZGlyZWN0aW9uOiAoKSA9PiBYX0FYSVMsXHJcbiAgcHJlcGFyZShjdHgpIHtcclxuICAgIGNvbnN0IG8gPSBjdHgub3B0aW9ucztcclxuICAgIGNvbnN0IHZlcnRpY2FsID0gby5heGlzICE9PSAneCc7XHJcbiAgICBjb25zdCBhcm91bmQgPSAodmVydGljYWwgPyBjdHgud2lkdGggOiBjdHguaGVpZ2h0KSArIGN0eC5nYXA7XHJcbiAgICBjb25zdCBhbG9uZyA9ICh2ZXJ0aWNhbCA/IGN0eC5oZWlnaHQgOiBjdHgud2lkdGgpICsgY3R4LmdhcDtcclxuICAgIHJldHVybiB7XHJcbiAgICAgIHN0ZXA6IFRBVSAvIG8ucGVyVHVybixcclxuICAgICAgcmFkaXVzOiBhdXRvT3Ioby5yYWRpdXMsIChvLnBlclR1cm4gKiBhcm91bmQpIC8gVEFVKSxcclxuICAgICAgLy8gQXV0b21hdGljbzogaW4gdW4gZ2lybyBsYSBzcGlyYWxlIGF2YW56YSBkaSB1biBlbGVtZW50bywgY29zw6wgaSBnaXJpIG5vbiBzaSBzb3ZyYXBwb25nb25vXHJcbiAgICAgIHBpdGNoOiBhdXRvT3Ioby5waXRjaCwgYWxvbmcgLyBvLnBlclR1cm4pLFxyXG4gICAgfTtcclxuICB9LFxyXG4gIHNwYWNpbmc6IChjdHgpID0+IGN0eC5sYXlvdXQucmFkaXVzICogY3R4LmxheW91dC5zdGVwLFxyXG4gIHBsYWNlKGQsIGN0eCkge1xyXG4gICAgY29uc3QgeyByYWRpdXMsIHN0ZXAsIHBpdGNoIH0gPSBjdHgubGF5b3V0O1xyXG4gICAgY29uc3QgYW5nbGUgPSBkICogc3RlcDtcclxuICAgIGNvbnN0IGFyb3VuZCA9IHJhZGl1cyAqIE1hdGguc2luKGFuZ2xlKTtcclxuICAgIGNvbnN0IHogPSByYWRpdXMgKiBNYXRoLmNvcyhhbmdsZSkgLSByYWRpdXM7XHJcbiAgICAvLyBPbHRyZSB1biBnaXJvIGUgbWV6em8gZGFsbCdlbGVtZW50byBpbiBwcmltbyBwaWFubyBnbGkgZWxlbWVudGkgc3ZhbmlzY29ub1xyXG4gICAgY29uc3Qgb3BhY2l0eSA9IGNsYW1wKDEuNSAtIE1hdGguYWJzKGQpIC8gY3R4Lm9wdGlvbnMucGVyVHVybiwgMCwgMSk7XHJcbiAgICByZXR1cm4gY3R4Lm9wdGlvbnMuYXhpcyA9PT0gJ3gnXHJcbiAgICAgID8geyB4OiBkICogcGl0Y2gsIHk6IGFyb3VuZCwgeiwgcng6IC1hbmdsZSAqIERFRywgb3BhY2l0eSB9XHJcbiAgICAgIDogeyB4OiBhcm91bmQsIHk6IGQgKiBwaXRjaCwgeiwgcnk6IGFuZ2xlICogREVHLCBvcGFjaXR5IH07XHJcbiAgfSxcclxufSk7XHJcbiJdLCJtYXBwaW5ncyI6Ijs7Ozs7O0FBT0EsSUFBQSx3QkFBZSxNQUFNO0NBQ25CLGFBQWE7Q0FDYixpQkFBaUI7Q0FDakIsUUFBUSxLQUFLO0VBQ1gsTUFBTSxJQUFJLElBQUk7RUFDZCxNQUFNLFdBQVcsRUFBRSxTQUFTO0VBQzVCLE1BQU0sVUFBVSxXQUFXLElBQUksUUFBUSxJQUFJLFVBQVUsSUFBSTtFQUN6RCxNQUFNLFNBQVMsV0FBVyxJQUFJLFNBQVMsSUFBSSxTQUFTLElBQUk7RUFDeEQsT0FBTztHQUNMLE1BQU0sTUFBTSxFQUFFO0dBQ2QsUUFBUSxPQUFPLEVBQUUsUUFBUyxFQUFFLFVBQVUsU0FBVSxHQUFHO0dBRW5ELE9BQU8sT0FBTyxFQUFFLE9BQU8sUUFBUSxFQUFFLE9BQU87RUFDMUM7Q0FDRjtDQUNBLFVBQVUsUUFBUSxJQUFJLE9BQU8sU0FBUyxJQUFJLE9BQU87Q0FDakQsTUFBTSxHQUFHLEtBQUs7RUFDWixNQUFNLEVBQUUsUUFBUSxNQUFNLFVBQVUsSUFBSTtFQUNwQyxNQUFNLFFBQVEsSUFBSTtFQUNsQixNQUFNLFNBQVMsU0FBUyxLQUFLLElBQUksS0FBSztFQUN0QyxNQUFNLElBQUksU0FBUyxLQUFLLElBQUksS0FBSyxJQUFJO0VBRXJDLE1BQU0sVUFBVSxNQUFNLE1BQU0sS0FBSyxJQUFJLENBQUMsSUFBSSxJQUFJLFFBQVEsU0FBUyxHQUFHLENBQUM7RUFDbkUsT0FBTyxJQUFJLFFBQVEsU0FBUyxNQUN4QjtHQUFFLEdBQUcsSUFBSTtHQUFPLEdBQUc7R0FBUTtHQUFHLElBQUksQ0FBQyxRQUFRO0dBQUs7RUFBUSxJQUN4RDtHQUFFLEdBQUc7R0FBUSxHQUFHLElBQUk7R0FBTztHQUFHLElBQUksUUFBUTtHQUFLO0VBQVE7Q0FDN0Q7QUFDRixDQUFDIn0=