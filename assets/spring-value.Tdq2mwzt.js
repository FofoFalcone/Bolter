import { i as frame, o as __exportAll, r as cancelFrame } from "./es.iJPt2S-F.js";
import { t as spring } from "./spring.D11BzKLv.js";
// frontend/scripts/spring-value.js
/**
* Valore con la molla di Motion e la velocità sempre disponibile: dal trascinamento all'inerzia senza scatti, molla
* interrompibile afferrando. Usato da gallery.js al posto di motionValue + animate, che porterebbero tutto il motore
* di animazione del DOM nel bundle.
*/
var spring_value_exports = /* @__PURE__ */ __exportAll({ SpringValue: () => SpringValue });
var VELOCITY_WINDOW = 100;
var SpringValue = class {
	/** @param {number} value  @param {() => void} onChange chiamata a ogni variazione */
	constructor(value, onChange) {
		this.value = value;
		this.onChange = onChange;
		this.samples = [];
	}
	get() {
		return this.value;
	}
	getTarget() {
		return this.target ?? this.value;
	}
	/** Movimento continuo (trascinamento): conta per la velocità. */
	set(value, time = performance.now()) {
		this.value = value;
		this.samples.push({
			value,
			time
		});
		while (this.samples.length > 2 && time - this.samples[0].time > VELOCITY_WINDOW) this.samples.shift();
		this.onChange();
	}
	/** Ferma la molla e azzera la velocità. */
	jump(value) {
		this.stop();
		this.samples = [];
		this.value = value;
		this.onChange();
	}
	/** Unità al secondo; 0 se l'ultimo movimento è troppo vecchio (dito fermo). */
	getVelocity() {
		const first = this.samples[0];
		const last = this.samples.at(-1);
		if (!first || first === last || performance.now() - last.time > VELOCITY_WINDOW / 2) return 0;
		return (last.value - first.value) / (last.time - first.time) * 1e3;
	}
	/** Parte dalla velocità attuale; la promise si risolve a fine corsa o se interrotta. */
	animateTo(target, options) {
		const velocity = this.getVelocity();
		this.stop();
		if (this.value === target && velocity === 0) return Promise.resolve();
		const generator = spring({
			...options,
			keyframes: [this.value, target],
			velocity
		});
		this.target = target;
		let start = null;
		return new Promise((resolve) => {
			this.resolve = resolve;
			this.step = ({ timestamp }) => {
				start ??= timestamp;
				const { value, done } = generator.next(timestamp - start);
				this.set(done ? target : value, timestamp);
				if (done) this.stop();
			};
			frame.update(this.step, true);
		});
	}
	stop() {
		if (this.step) cancelFrame(this.step);
		this.step = null;
		this.target = null;
		this.resolve?.();
		this.resolve = null;
	}
};
export { spring_value_exports as n, SpringValue as t };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic3ByaW5nLXZhbHVlLlRkcTJtd3p0LmpzIiwibmFtZXMiOltdLCJzb3VyY2VzIjpbIi4uL2Zyb250ZW5kL3NjcmlwdHMvc3ByaW5nLXZhbHVlLmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxuICogVmFsb3JlIGNvbiBsYSBtb2xsYSBkaSBNb3Rpb24gZSBsYSB2ZWxvY2l0w6Agc2VtcHJlIGRpc3BvbmliaWxlOiBkYWwgdHJhc2NpbmFtZW50byBhbGwnaW5lcnppYSBzZW56YSBzY2F0dGksIG1vbGxhXG4gKiBpbnRlcnJvbXBpYmlsZSBhZmZlcnJhbmRvLiBVc2F0byBkYSBnYWxsZXJ5LmpzIGFsIHBvc3RvIGRpIG1vdGlvblZhbHVlICsgYW5pbWF0ZSwgY2hlIHBvcnRlcmViYmVybyB0dXR0byBpbCBtb3RvcmVcbiAqIGRpIGFuaW1hemlvbmUgZGVsIERPTSBuZWwgYnVuZGxlLlxuICovXG5cbmltcG9ydCB7IGNhbmNlbEZyYW1lLCBmcmFtZSwgc3ByaW5nIH0gZnJvbSAnbW90aW9uJztcblxuY29uc3QgVkVMT0NJVFlfV0lORE9XID0gMTAwOyAvLyBtcyBkaSBjYW1waW9uaSBwZXIgc3RpbWFyZSBsYSB2ZWxvY2l0w6BcblxuZXhwb3J0IGNsYXNzIFNwcmluZ1ZhbHVlIHtcbiAgLyoqIEBwYXJhbSB7bnVtYmVyfSB2YWx1ZSAgQHBhcmFtIHsoKSA9PiB2b2lkfSBvbkNoYW5nZSBjaGlhbWF0YSBhIG9nbmkgdmFyaWF6aW9uZSAqL1xuICBjb25zdHJ1Y3Rvcih2YWx1ZSwgb25DaGFuZ2UpIHtcbiAgICB0aGlzLnZhbHVlID0gdmFsdWU7XG4gICAgdGhpcy5vbkNoYW5nZSA9IG9uQ2hhbmdlO1xuICAgIHRoaXMuc2FtcGxlcyA9IFtdO1xuICB9XG5cbiAgZ2V0KCkge1xuICAgIHJldHVybiB0aGlzLnZhbHVlO1xuICB9XG5cbiAgZ2V0VGFyZ2V0KCkge1xuICAgIHJldHVybiB0aGlzLnRhcmdldCA/PyB0aGlzLnZhbHVlO1xuICB9XG5cbiAgLyoqIE1vdmltZW50byBjb250aW51byAodHJhc2NpbmFtZW50byk6IGNvbnRhIHBlciBsYSB2ZWxvY2l0w6AuICovXG4gIHNldCh2YWx1ZSwgdGltZSA9IHBlcmZvcm1hbmNlLm5vdygpKSB7XG4gICAgdGhpcy52YWx1ZSA9IHZhbHVlO1xuICAgIHRoaXMuc2FtcGxlcy5wdXNoKHsgdmFsdWUsIHRpbWUgfSk7XG4gICAgd2hpbGUgKHRoaXMuc2FtcGxlcy5sZW5ndGggPiAyICYmIHRpbWUgLSB0aGlzLnNhbXBsZXNbMF0udGltZSA+IFZFTE9DSVRZX1dJTkRPVykgdGhpcy5zYW1wbGVzLnNoaWZ0KCk7XG4gICAgdGhpcy5vbkNoYW5nZSgpO1xuICB9XG5cbiAgLyoqIEZlcm1hIGxhIG1vbGxhIGUgYXp6ZXJhIGxhIHZlbG9jaXTDoC4gKi9cbiAganVtcCh2YWx1ZSkge1xuICAgIHRoaXMuc3RvcCgpO1xuICAgIHRoaXMuc2FtcGxlcyA9IFtdO1xuICAgIHRoaXMudmFsdWUgPSB2YWx1ZTtcbiAgICB0aGlzLm9uQ2hhbmdlKCk7XG4gIH1cblxuICAvKiogVW5pdMOgIGFsIHNlY29uZG87IDAgc2UgbCd1bHRpbW8gbW92aW1lbnRvIMOoIHRyb3BwbyB2ZWNjaGlvIChkaXRvIGZlcm1vKS4gKi9cbiAgZ2V0VmVsb2NpdHkoKSB7XG4gICAgY29uc3QgZmlyc3QgPSB0aGlzLnNhbXBsZXNbMF07XG4gICAgY29uc3QgbGFzdCA9IHRoaXMuc2FtcGxlcy5hdCgtMSk7XG4gICAgaWYgKCFmaXJzdCB8fCBmaXJzdCA9PT0gbGFzdCB8fCBwZXJmb3JtYW5jZS5ub3coKSAtIGxhc3QudGltZSA+IFZFTE9DSVRZX1dJTkRPVyAvIDIpIHJldHVybiAwO1xuICAgIHJldHVybiAoKGxhc3QudmFsdWUgLSBmaXJzdC52YWx1ZSkgLyAobGFzdC50aW1lIC0gZmlyc3QudGltZSkpICogMTAwMDtcbiAgfVxuXG4gIC8qKiBQYXJ0ZSBkYWxsYSB2ZWxvY2l0w6AgYXR0dWFsZTsgbGEgcHJvbWlzZSBzaSByaXNvbHZlIGEgZmluZSBjb3JzYSBvIHNlIGludGVycm90dGEuICovXG4gIGFuaW1hdGVUbyh0YXJnZXQsIG9wdGlvbnMpIHtcbiAgICBjb25zdCB2ZWxvY2l0eSA9IHRoaXMuZ2V0VmVsb2NpdHkoKTtcbiAgICB0aGlzLnN0b3AoKTtcbiAgICBpZiAodGhpcy52YWx1ZSA9PT0gdGFyZ2V0ICYmIHZlbG9jaXR5ID09PSAwKSByZXR1cm4gUHJvbWlzZS5yZXNvbHZlKCk7XG5cbiAgICBjb25zdCBnZW5lcmF0b3IgPSBzcHJpbmcoeyAuLi5vcHRpb25zLCBrZXlmcmFtZXM6IFt0aGlzLnZhbHVlLCB0YXJnZXRdLCB2ZWxvY2l0eSB9KTtcbiAgICB0aGlzLnRhcmdldCA9IHRhcmdldDtcbiAgICBsZXQgc3RhcnQgPSBudWxsO1xuICAgIHJldHVybiBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4ge1xuICAgICAgdGhpcy5yZXNvbHZlID0gcmVzb2x2ZTtcbiAgICAgIHRoaXMuc3RlcCA9ICh7IHRpbWVzdGFtcCB9KSA9PiB7XG4gICAgICAgIHN0YXJ0ID8/PSB0aW1lc3RhbXA7XG4gICAgICAgIGNvbnN0IHsgdmFsdWUsIGRvbmUgfSA9IGdlbmVyYXRvci5uZXh0KHRpbWVzdGFtcCAtIHN0YXJ0KTtcbiAgICAgICAgdGhpcy5zZXQoZG9uZSA/IHRhcmdldCA6IHZhbHVlLCB0aW1lc3RhbXApO1xuICAgICAgICBpZiAoZG9uZSkgdGhpcy5zdG9wKCk7XG4gICAgICB9O1xuICAgICAgZnJhbWUudXBkYXRlKHRoaXMuc3RlcCwgdHJ1ZSk7XG4gICAgfSk7XG4gIH1cblxuICBzdG9wKCkge1xuICAgIGlmICh0aGlzLnN0ZXApIGNhbmNlbEZyYW1lKHRoaXMuc3RlcCk7XG4gICAgdGhpcy5zdGVwID0gbnVsbDtcbiAgICB0aGlzLnRhcmdldCA9IG51bGw7XG4gICAgdGhpcy5yZXNvbHZlPy4oKTtcbiAgICB0aGlzLnJlc29sdmUgPSBudWxsO1xuICB9XG59XG4iXSwibWFwcGluZ3MiOiI7Ozs7Ozs7OztBQVFBLElBQU0sa0JBQWtCO0FBRXhCLElBQWEsY0FBYixNQUF5Qjs7Q0FFdkIsWUFBWSxPQUFPLFVBQVU7RUFDM0IsS0FBSyxRQUFRO0VBQ2IsS0FBSyxXQUFXO0VBQ2hCLEtBQUssVUFBVSxDQUFDO0NBQ2xCO0NBRUEsTUFBTTtFQUNKLE9BQU8sS0FBSztDQUNkO0NBRUEsWUFBWTtFQUNWLE9BQU8sS0FBSyxVQUFVLEtBQUs7Q0FDN0I7O0NBR0EsSUFBSSxPQUFPLE9BQU8sWUFBWSxJQUFJLEdBQUc7RUFDbkMsS0FBSyxRQUFRO0VBQ2IsS0FBSyxRQUFRLEtBQUs7R0FBRTtHQUFPO0VBQUssQ0FBQztFQUNqQyxPQUFPLEtBQUssUUFBUSxTQUFTLEtBQUssT0FBTyxLQUFLLFFBQVEsRUFBRSxDQUFDLE9BQU8saUJBQWlCLEtBQUssUUFBUSxNQUFNO0VBQ3BHLEtBQUssU0FBUztDQUNoQjs7Q0FHQSxLQUFLLE9BQU87RUFDVixLQUFLLEtBQUs7RUFDVixLQUFLLFVBQVUsQ0FBQztFQUNoQixLQUFLLFFBQVE7RUFDYixLQUFLLFNBQVM7Q0FDaEI7O0NBR0EsY0FBYztFQUNaLE1BQU0sUUFBUSxLQUFLLFFBQVE7RUFDM0IsTUFBTSxPQUFPLEtBQUssUUFBUSxHQUFHLEVBQUU7RUFDL0IsSUFBSSxDQUFDLFNBQVMsVUFBVSxRQUFRLFlBQVksSUFBSSxJQUFJLEtBQUssT0FBTyxrQkFBa0IsR0FBRyxPQUFPO0VBQzVGLFFBQVMsS0FBSyxRQUFRLE1BQU0sVUFBVSxLQUFLLE9BQU8sTUFBTSxRQUFTO0NBQ25FOztDQUdBLFVBQVUsUUFBUSxTQUFTO0VBQ3pCLE1BQU0sV0FBVyxLQUFLLFlBQVk7RUFDbEMsS0FBSyxLQUFLO0VBQ1YsSUFBSSxLQUFLLFVBQVUsVUFBVSxhQUFhLEdBQUcsT0FBTyxRQUFRLFFBQVE7RUFFcEUsTUFBTSxZQUFZLE9BQU87R0FBRSxHQUFHO0dBQVMsV0FBVyxDQUFDLEtBQUssT0FBTyxNQUFNO0dBQUc7RUFBUyxDQUFDO0VBQ2xGLEtBQUssU0FBUztFQUNkLElBQUksUUFBUTtFQUNaLE9BQU8sSUFBSSxTQUFTLFlBQVk7R0FDOUIsS0FBSyxVQUFVO0dBQ2YsS0FBSyxRQUFRLEVBQUUsZ0JBQWdCO0lBQzdCLFVBQVU7SUFDVixNQUFNLEVBQUUsT0FBTyxTQUFTLFVBQVUsS0FBSyxZQUFZLEtBQUs7SUFDeEQsS0FBSyxJQUFJLE9BQU8sU0FBUyxPQUFPLFNBQVM7SUFDekMsSUFBSSxNQUFNLEtBQUssS0FBSztHQUN0QjtHQUNBLE1BQU0sT0FBTyxLQUFLLE1BQU0sSUFBSTtFQUM5QixDQUFDO0NBQ0g7Q0FFQSxPQUFPO0VBQ0wsSUFBSSxLQUFLLE1BQU0sWUFBWSxLQUFLLElBQUk7RUFDcEMsS0FBSyxPQUFPO0VBQ1osS0FBSyxTQUFTO0VBQ2QsS0FBSyxVQUFVO0VBQ2YsS0FBSyxVQUFVO0NBQ2pCO0FBQ0YifQ==