import { c as clamp, d as track, t as DEG } from "./gallery-arrangements.BF2y8_L8.js";
// frontend/entrypoints/gallery-list.js
/** Disposizione "Lista" di gallery.js: retta inclinabile con curvatura, onda e profondità. */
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
	/** +1 per curvatura, onda e profondità. */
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

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZ2FsbGVyeS1saXN0LkJ0SnE0UU1HLmpzIiwibmFtZXMiOltdLCJzb3VyY2VzIjpbIi4uL2Zyb250ZW5kL2VudHJ5cG9pbnRzL2dhbGxlcnktbGlzdC5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyIvKiogRGlzcG9zaXppb25lIFwiTGlzdGFcIiBkaSBnYWxsZXJ5LmpzOiByZXR0YSBpbmNsaW5hYmlsZSBjb24gY3VydmF0dXJhLCBvbmRhIGUgcHJvZm9uZGl0w6AuICovXG5cbmltcG9ydCB7IERFRywgY2xhbXAsIHRyYWNrIH0gZnJvbSAnQC9zY3JpcHRzL2dhbGxlcnktYXJyYW5nZW1lbnRzLmpzJztcblxuY29uc3QgbGlzdEFuZ2xlID0gKGN0eCkgPT4gKGN0eC5vcHRpb25zLmFuZ2xlICsgKGN0eC5vcHRpb25zLmF4aXMgPT09ICd5JyA/IDkwIDogMCkpIC8gREVHO1xuY29uc3QgbGlzdFNpemUgPSAoY3R4KSA9PiAoY3R4Lm9wdGlvbnMuYXhpcyA9PT0gJ3knID8gY3R4LmhlaWdodCA6IGN0eC53aWR0aCk7XG5cbmV4cG9ydCBkZWZhdWx0IHRyYWNrKHtcbiAgZGlyZWN0aW9uKGN0eCkge1xuICAgIGNvbnN0IGFuZ2xlID0gbGlzdEFuZ2xlKGN0eCk7XG4gICAgcmV0dXJuIHsgeDogTWF0aC5jb3MoYW5nbGUpLCB5OiBNYXRoLnNpbihhbmdsZSkgfTtcbiAgfSxcbiAgc3BhY2luZzogKGN0eCkgPT4gbGlzdFNpemUoY3R4KSArIGN0eC5nYXAsXG4gIC8qKiArMSBwZXIgY3VydmF0dXJhLCBvbmRhIGUgcHJvZm9uZGl0w6AuICovXG4gIHJlYWNoKGN0eCkge1xuICAgIGNvbnN0IGFuZ2xlID0gbGlzdEFuZ2xlKGN0eCk7XG4gICAgY29uc3QgY29zID0gTWF0aC5hYnMoTWF0aC5jb3MoYW5nbGUpKTtcbiAgICBjb25zdCBzaW4gPSBNYXRoLmFicyhNYXRoLnNpbihhbmdsZSkpO1xuICAgIGNvbnN0IGxpbWl0cyA9IFtdO1xuICAgIGlmIChjb3MgPiAwLjAxKSBsaW1pdHMucHVzaCgoY3R4LnN0YWdlV2lkdGggLyAyICsgY3R4LndpZHRoKSAvIGNvcyk7XG4gICAgaWYgKHNpbiA+IDAuMDEpIGxpbWl0cy5wdXNoKChjdHguc3RhZ2VIZWlnaHQgLyAyICsgY3R4LmhlaWdodCkgLyBzaW4pO1xuICAgIHJldHVybiBNYXRoLmNlaWwoTWF0aC5taW4oLi4ubGltaXRzKSAvIChsaXN0U2l6ZShjdHgpICsgY3R4LmdhcCkpICsgMTtcbiAgfSxcbiAgcGxhY2UoZCwgY3R4LCBvcGVuKSB7XG4gICAgY29uc3QgbyA9IGN0eC5vcHRpb25zO1xuICAgIGNvbnN0IGFuZ2xlID0gbGlzdEFuZ2xlKGN0eCk7XG4gICAgY29uc3Qgc2l6ZSA9IGxpc3RTaXplKGN0eCk7XG4gICAgbGV0IGFsb25nID0gZCAqIChzaXplICsgY3R4LmdhcCk7XG4gICAgLy8gSSB2aWNpbmkgbGFzY2lhbm8gc3BhemlvIGFsbCdlbGVtZW50byBhcGVydG9cbiAgICBpZiAob3Blbikge1xuICAgICAgY29uc3QgcHVzaCA9IE1hdGgubWF4KDAsIChzaXplICogKG9wZW4uc2NhbGUgLSAxKSkgLyAyICsgY3R4LnJvb20gLSBjdHguZ2FwKTtcbiAgICAgIGFsb25nICs9IE1hdGguc2lnbihkIC0gb3Blbi5kKSAqIHB1c2ggKiBvcGVuLnByb2dyZXNzO1xuICAgIH1cbiAgICBjb25zdCB3YXZlID0gby53YXZlICogTWF0aC5zaW4oKGQgKiBNYXRoLlBJKSAvIDIpO1xuICAgIGNvbnN0IGN1cmwgPSBjbGFtcChvLmN1cmwgKiBkLCAtOTAsIDkwKTtcbiAgICBjb25zdCB2ZXJ0aWNhbCA9IG8uYXhpcyA9PT0gJ3knO1xuICAgIHJldHVybiB7XG4gICAgICB4OiBNYXRoLmNvcyhhbmdsZSkgKiBhbG9uZyAtIE1hdGguc2luKGFuZ2xlKSAqIHdhdmUsXG4gICAgICB5OiBNYXRoLnNpbihhbmdsZSkgKiBhbG9uZyArIE1hdGguY29zKGFuZ2xlKSAqIHdhdmUsXG4gICAgICB6OiAtby5kZXB0aCAqIE1hdGguYWJzKGQpIC0gby5yZWNlZGUgKiBkLFxuICAgICAgcng6IHZlcnRpY2FsID8gY3VybCA6IDAsXG4gICAgICByeTogdmVydGljYWwgPyBvLnR1cm4gOiBvLnR1cm4gLSBjdXJsLFxuICAgIH07XG4gIH0sXG59KTtcbiJdLCJtYXBwaW5ncyI6Ijs7O0FBSUEsSUFBTSxhQUFhLFNBQVMsSUFBSSxRQUFRLFNBQVMsSUFBSSxRQUFRLFNBQVMsTUFBTSxLQUFLLE1BQU07QUFDdkYsSUFBTSxZQUFZLFFBQVMsSUFBSSxRQUFRLFNBQVMsTUFBTSxJQUFJLFNBQVMsSUFBSTtBQUV2RSxJQUFBLHVCQUFlLE1BQU07Q0FDbkIsVUFBVSxLQUFLO0VBQ2IsTUFBTSxRQUFRLFVBQVUsR0FBRztFQUMzQixPQUFPO0dBQUUsR0FBRyxLQUFLLElBQUksS0FBSztHQUFHLEdBQUcsS0FBSyxJQUFJLEtBQUs7RUFBRTtDQUNsRDtDQUNBLFVBQVUsUUFBUSxTQUFTLEdBQUcsSUFBSSxJQUFJOztDQUV0QyxNQUFNLEtBQUs7RUFDVCxNQUFNLFFBQVEsVUFBVSxHQUFHO0VBQzNCLE1BQU0sTUFBTSxLQUFLLElBQUksS0FBSyxJQUFJLEtBQUssQ0FBQztFQUNwQyxNQUFNLE1BQU0sS0FBSyxJQUFJLEtBQUssSUFBSSxLQUFLLENBQUM7RUFDcEMsTUFBTSxTQUFTLENBQUM7RUFDaEIsSUFBSSxNQUFNLEtBQU0sT0FBTyxNQUFNLElBQUksYUFBYSxJQUFJLElBQUksU0FBUyxHQUFHO0VBQ2xFLElBQUksTUFBTSxLQUFNLE9BQU8sTUFBTSxJQUFJLGNBQWMsSUFBSSxJQUFJLFVBQVUsR0FBRztFQUNwRSxPQUFPLEtBQUssS0FBSyxLQUFLLElBQUksR0FBRyxNQUFNLEtBQUssU0FBUyxHQUFHLElBQUksSUFBSSxJQUFJLElBQUk7Q0FDdEU7Q0FDQSxNQUFNLEdBQUcsS0FBSyxNQUFNO0VBQ2xCLE1BQU0sSUFBSSxJQUFJO0VBQ2QsTUFBTSxRQUFRLFVBQVUsR0FBRztFQUMzQixNQUFNLE9BQU8sU0FBUyxHQUFHO0VBQ3pCLElBQUksUUFBUSxLQUFLLE9BQU8sSUFBSTtFQUU1QixJQUFJLE1BQU07R0FDUixNQUFNLE9BQU8sS0FBSyxJQUFJLEdBQUksUUFBUSxLQUFLLFFBQVEsS0FBTSxJQUFJLElBQUksT0FBTyxJQUFJLEdBQUc7R0FDM0UsU0FBUyxLQUFLLEtBQUssSUFBSSxLQUFLLENBQUMsSUFBSSxPQUFPLEtBQUs7RUFDL0M7RUFDQSxNQUFNLE9BQU8sRUFBRSxPQUFPLEtBQUssSUFBSyxJQUFJLEtBQUssS0FBTSxDQUFDO0VBQ2hELE1BQU0sT0FBTyxNQUFNLEVBQUUsT0FBTyxHQUFHLEtBQUssRUFBRTtFQUN0QyxNQUFNLFdBQVcsRUFBRSxTQUFTO0VBQzVCLE9BQU87R0FDTCxHQUFHLEtBQUssSUFBSSxLQUFLLElBQUksUUFBUSxLQUFLLElBQUksS0FBSyxJQUFJO0dBQy9DLEdBQUcsS0FBSyxJQUFJLEtBQUssSUFBSSxRQUFRLEtBQUssSUFBSSxLQUFLLElBQUk7R0FDL0MsR0FBRyxDQUFDLEVBQUUsUUFBUSxLQUFLLElBQUksQ0FBQyxJQUFJLEVBQUUsU0FBUztHQUN2QyxJQUFJLFdBQVcsT0FBTztHQUN0QixJQUFJLFdBQVcsRUFBRSxPQUFPLEVBQUUsT0FBTztFQUNuQztDQUNGO0FBQ0YsQ0FBQyJ9