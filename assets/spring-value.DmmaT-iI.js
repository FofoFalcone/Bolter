import { i as frame, o as __exportAll, r as cancelFrame } from "./es.iJPt2S-F.js";
import { t as spring } from "./spring.D11BzKLv.js";
// frontend/scripts/spring-value.js
/**
* Valore numerico animato con la molla di Motion (generatore `spring` + frame loop di Motion),
* con la velocità sempre disponibile: permette di passare dal trascinamento all'inerzia senza
* scatti e di interrompere una molla afferrando di nuovo.
*
* Usato da frontend/entrypoints/gallery.js al posto di motionValue + animate, che includono
* l'intero motore di animazione del DOM (circa 25 KB gzip in più nel bundle).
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
	/** Destinazione della molla in corso, altrimenti il valore attuale. */
	getTarget() {
		return this.target ?? this.value;
	}
	/** Nuovo valore che fa parte di un movimento continuo (trascinamento): conta per la velocità. */
	set(value, time = performance.now()) {
		this.value = value;
		this.samples.push({
			value,
			time
		});
		while (this.samples.length > 2 && time - this.samples[0].time > VELOCITY_WINDOW) this.samples.shift();
		this.onChange();
	}
	/** Salto immediato: ferma la molla e azzera la velocità. */
	jump(value) {
		this.stop();
		this.samples = [];
		this.value = value;
		this.onChange();
	}
	/** Velocità in unità al secondo; 0 se l'ultimo movimento è troppo vecchio (es. dito fermo). */
	getVelocity() {
		const first = this.samples[0];
		const last = this.samples.at(-1);
		if (!first || first === last || performance.now() - last.time > VELOCITY_WINDOW / 2) return 0;
		return (last.value - first.value) / (last.time - first.time) * 1e3;
	}
	/** Molla verso `target`, partendo dalla velocità attuale. La promise si risolve a fine corsa o se interrotta. */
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

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic3ByaW5nLXZhbHVlLkRtbWFULWlJLmpzIiwibmFtZXMiOltdLCJzb3VyY2VzIjpbIi4uL2Zyb250ZW5kL3NjcmlwdHMvc3ByaW5nLXZhbHVlLmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxyXG4gKiBWYWxvcmUgbnVtZXJpY28gYW5pbWF0byBjb24gbGEgbW9sbGEgZGkgTW90aW9uIChnZW5lcmF0b3JlIGBzcHJpbmdgICsgZnJhbWUgbG9vcCBkaSBNb3Rpb24pLFxyXG4gKiBjb24gbGEgdmVsb2NpdMOgIHNlbXByZSBkaXNwb25pYmlsZTogcGVybWV0dGUgZGkgcGFzc2FyZSBkYWwgdHJhc2NpbmFtZW50byBhbGwnaW5lcnppYSBzZW56YVxyXG4gKiBzY2F0dGkgZSBkaSBpbnRlcnJvbXBlcmUgdW5hIG1vbGxhIGFmZmVycmFuZG8gZGkgbnVvdm8uXHJcbiAqXHJcbiAqIFVzYXRvIGRhIGZyb250ZW5kL2VudHJ5cG9pbnRzL2dhbGxlcnkuanMgYWwgcG9zdG8gZGkgbW90aW9uVmFsdWUgKyBhbmltYXRlLCBjaGUgaW5jbHVkb25vXHJcbiAqIGwnaW50ZXJvIG1vdG9yZSBkaSBhbmltYXppb25lIGRlbCBET00gKGNpcmNhIDI1IEtCIGd6aXAgaW4gcGnDuSBuZWwgYnVuZGxlKS5cclxuICovXHJcblxyXG5pbXBvcnQgeyBjYW5jZWxGcmFtZSwgZnJhbWUsIHNwcmluZyB9IGZyb20gJ21vdGlvbic7XHJcblxyXG5jb25zdCBWRUxPQ0lUWV9XSU5ET1cgPSAxMDA7IC8vIG1zIGRpIGNhbXBpb25pIHVzYXRpIHBlciBzdGltYXJlIGxhIHZlbG9jaXTDoFxyXG5cclxuZXhwb3J0IGNsYXNzIFNwcmluZ1ZhbHVlIHtcclxuICAvKiogQHBhcmFtIHtudW1iZXJ9IHZhbHVlICBAcGFyYW0geygpID0+IHZvaWR9IG9uQ2hhbmdlIGNoaWFtYXRhIGEgb2duaSB2YXJpYXppb25lICovXHJcbiAgY29uc3RydWN0b3IodmFsdWUsIG9uQ2hhbmdlKSB7XHJcbiAgICB0aGlzLnZhbHVlID0gdmFsdWU7XHJcbiAgICB0aGlzLm9uQ2hhbmdlID0gb25DaGFuZ2U7XHJcbiAgICB0aGlzLnNhbXBsZXMgPSBbXTtcclxuICB9XHJcblxyXG4gIGdldCgpIHtcclxuICAgIHJldHVybiB0aGlzLnZhbHVlO1xyXG4gIH1cclxuXHJcbiAgLyoqIERlc3RpbmF6aW9uZSBkZWxsYSBtb2xsYSBpbiBjb3JzbywgYWx0cmltZW50aSBpbCB2YWxvcmUgYXR0dWFsZS4gKi9cclxuICBnZXRUYXJnZXQoKSB7XHJcbiAgICByZXR1cm4gdGhpcy50YXJnZXQgPz8gdGhpcy52YWx1ZTtcclxuICB9XHJcblxyXG4gIC8qKiBOdW92byB2YWxvcmUgY2hlIGZhIHBhcnRlIGRpIHVuIG1vdmltZW50byBjb250aW51byAodHJhc2NpbmFtZW50byk6IGNvbnRhIHBlciBsYSB2ZWxvY2l0w6AuICovXHJcbiAgc2V0KHZhbHVlLCB0aW1lID0gcGVyZm9ybWFuY2Uubm93KCkpIHtcclxuICAgIHRoaXMudmFsdWUgPSB2YWx1ZTtcclxuICAgIHRoaXMuc2FtcGxlcy5wdXNoKHsgdmFsdWUsIHRpbWUgfSk7XHJcbiAgICB3aGlsZSAodGhpcy5zYW1wbGVzLmxlbmd0aCA+IDIgJiYgdGltZSAtIHRoaXMuc2FtcGxlc1swXS50aW1lID4gVkVMT0NJVFlfV0lORE9XKSB0aGlzLnNhbXBsZXMuc2hpZnQoKTtcclxuICAgIHRoaXMub25DaGFuZ2UoKTtcclxuICB9XHJcblxyXG4gIC8qKiBTYWx0byBpbW1lZGlhdG86IGZlcm1hIGxhIG1vbGxhIGUgYXp6ZXJhIGxhIHZlbG9jaXTDoC4gKi9cclxuICBqdW1wKHZhbHVlKSB7XHJcbiAgICB0aGlzLnN0b3AoKTtcclxuICAgIHRoaXMuc2FtcGxlcyA9IFtdO1xyXG4gICAgdGhpcy52YWx1ZSA9IHZhbHVlO1xyXG4gICAgdGhpcy5vbkNoYW5nZSgpO1xyXG4gIH1cclxuXHJcbiAgLyoqIFZlbG9jaXTDoCBpbiB1bml0w6AgYWwgc2Vjb25kbzsgMCBzZSBsJ3VsdGltbyBtb3ZpbWVudG8gw6ggdHJvcHBvIHZlY2NoaW8gKGVzLiBkaXRvIGZlcm1vKS4gKi9cclxuICBnZXRWZWxvY2l0eSgpIHtcclxuICAgIGNvbnN0IGZpcnN0ID0gdGhpcy5zYW1wbGVzWzBdO1xyXG4gICAgY29uc3QgbGFzdCA9IHRoaXMuc2FtcGxlcy5hdCgtMSk7XHJcbiAgICBpZiAoIWZpcnN0IHx8IGZpcnN0ID09PSBsYXN0IHx8IHBlcmZvcm1hbmNlLm5vdygpIC0gbGFzdC50aW1lID4gVkVMT0NJVFlfV0lORE9XIC8gMikgcmV0dXJuIDA7XHJcbiAgICByZXR1cm4gKChsYXN0LnZhbHVlIC0gZmlyc3QudmFsdWUpIC8gKGxhc3QudGltZSAtIGZpcnN0LnRpbWUpKSAqIDEwMDA7XHJcbiAgfVxyXG5cclxuICAvKiogTW9sbGEgdmVyc28gYHRhcmdldGAsIHBhcnRlbmRvIGRhbGxhIHZlbG9jaXTDoCBhdHR1YWxlLiBMYSBwcm9taXNlIHNpIHJpc29sdmUgYSBmaW5lIGNvcnNhIG8gc2UgaW50ZXJyb3R0YS4gKi9cclxuICBhbmltYXRlVG8odGFyZ2V0LCBvcHRpb25zKSB7XHJcbiAgICBjb25zdCB2ZWxvY2l0eSA9IHRoaXMuZ2V0VmVsb2NpdHkoKTtcclxuICAgIHRoaXMuc3RvcCgpO1xyXG4gICAgaWYgKHRoaXMudmFsdWUgPT09IHRhcmdldCAmJiB2ZWxvY2l0eSA9PT0gMCkgcmV0dXJuIFByb21pc2UucmVzb2x2ZSgpO1xyXG5cclxuICAgIGNvbnN0IGdlbmVyYXRvciA9IHNwcmluZyh7IC4uLm9wdGlvbnMsIGtleWZyYW1lczogW3RoaXMudmFsdWUsIHRhcmdldF0sIHZlbG9jaXR5IH0pO1xyXG4gICAgdGhpcy50YXJnZXQgPSB0YXJnZXQ7XHJcbiAgICBsZXQgc3RhcnQgPSBudWxsO1xyXG4gICAgcmV0dXJuIG5ldyBQcm9taXNlKChyZXNvbHZlKSA9PiB7XHJcbiAgICAgIHRoaXMucmVzb2x2ZSA9IHJlc29sdmU7XHJcbiAgICAgIHRoaXMuc3RlcCA9ICh7IHRpbWVzdGFtcCB9KSA9PiB7XHJcbiAgICAgICAgc3RhcnQgPz89IHRpbWVzdGFtcDtcclxuICAgICAgICBjb25zdCB7IHZhbHVlLCBkb25lIH0gPSBnZW5lcmF0b3IubmV4dCh0aW1lc3RhbXAgLSBzdGFydCk7XHJcbiAgICAgICAgdGhpcy5zZXQoZG9uZSA/IHRhcmdldCA6IHZhbHVlLCB0aW1lc3RhbXApO1xyXG4gICAgICAgIGlmIChkb25lKSB0aGlzLnN0b3AoKTtcclxuICAgICAgfTtcclxuICAgICAgZnJhbWUudXBkYXRlKHRoaXMuc3RlcCwgdHJ1ZSk7XHJcbiAgICB9KTtcclxuICB9XHJcblxyXG4gIHN0b3AoKSB7XHJcbiAgICBpZiAodGhpcy5zdGVwKSBjYW5jZWxGcmFtZSh0aGlzLnN0ZXApO1xyXG4gICAgdGhpcy5zdGVwID0gbnVsbDtcclxuICAgIHRoaXMudGFyZ2V0ID0gbnVsbDtcclxuICAgIHRoaXMucmVzb2x2ZT8uKCk7XHJcbiAgICB0aGlzLnJlc29sdmUgPSBudWxsO1xyXG4gIH1cclxufVxyXG4iXSwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7OztBQVdBLElBQU0sa0JBQWtCO0FBRXhCLElBQWEsY0FBYixNQUF5Qjs7Q0FFdkIsWUFBWSxPQUFPLFVBQVU7RUFDM0IsS0FBSyxRQUFRO0VBQ2IsS0FBSyxXQUFXO0VBQ2hCLEtBQUssVUFBVSxDQUFDO0NBQ2xCO0NBRUEsTUFBTTtFQUNKLE9BQU8sS0FBSztDQUNkOztDQUdBLFlBQVk7RUFDVixPQUFPLEtBQUssVUFBVSxLQUFLO0NBQzdCOztDQUdBLElBQUksT0FBTyxPQUFPLFlBQVksSUFBSSxHQUFHO0VBQ25DLEtBQUssUUFBUTtFQUNiLEtBQUssUUFBUSxLQUFLO0dBQUU7R0FBTztFQUFLLENBQUM7RUFDakMsT0FBTyxLQUFLLFFBQVEsU0FBUyxLQUFLLE9BQU8sS0FBSyxRQUFRLEVBQUUsQ0FBQyxPQUFPLGlCQUFpQixLQUFLLFFBQVEsTUFBTTtFQUNwRyxLQUFLLFNBQVM7Q0FDaEI7O0NBR0EsS0FBSyxPQUFPO0VBQ1YsS0FBSyxLQUFLO0VBQ1YsS0FBSyxVQUFVLENBQUM7RUFDaEIsS0FBSyxRQUFRO0VBQ2IsS0FBSyxTQUFTO0NBQ2hCOztDQUdBLGNBQWM7RUFDWixNQUFNLFFBQVEsS0FBSyxRQUFRO0VBQzNCLE1BQU0sT0FBTyxLQUFLLFFBQVEsR0FBRyxFQUFFO0VBQy9CLElBQUksQ0FBQyxTQUFTLFVBQVUsUUFBUSxZQUFZLElBQUksSUFBSSxLQUFLLE9BQU8sa0JBQWtCLEdBQUcsT0FBTztFQUM1RixRQUFTLEtBQUssUUFBUSxNQUFNLFVBQVUsS0FBSyxPQUFPLE1BQU0sUUFBUztDQUNuRTs7Q0FHQSxVQUFVLFFBQVEsU0FBUztFQUN6QixNQUFNLFdBQVcsS0FBSyxZQUFZO0VBQ2xDLEtBQUssS0FBSztFQUNWLElBQUksS0FBSyxVQUFVLFVBQVUsYUFBYSxHQUFHLE9BQU8sUUFBUSxRQUFRO0VBRXBFLE1BQU0sWUFBWSxPQUFPO0dBQUUsR0FBRztHQUFTLFdBQVcsQ0FBQyxLQUFLLE9BQU8sTUFBTTtHQUFHO0VBQVMsQ0FBQztFQUNsRixLQUFLLFNBQVM7RUFDZCxJQUFJLFFBQVE7RUFDWixPQUFPLElBQUksU0FBUyxZQUFZO0dBQzlCLEtBQUssVUFBVTtHQUNmLEtBQUssUUFBUSxFQUFFLGdCQUFnQjtJQUM3QixVQUFVO0lBQ1YsTUFBTSxFQUFFLE9BQU8sU0FBUyxVQUFVLEtBQUssWUFBWSxLQUFLO0lBQ3hELEtBQUssSUFBSSxPQUFPLFNBQVMsT0FBTyxTQUFTO0lBQ3pDLElBQUksTUFBTSxLQUFLLEtBQUs7R0FDdEI7R0FDQSxNQUFNLE9BQU8sS0FBSyxNQUFNLElBQUk7RUFDOUIsQ0FBQztDQUNIO0NBRUEsT0FBTztFQUNMLElBQUksS0FBSyxNQUFNLFlBQVksS0FBSyxJQUFJO0VBQ3BDLEtBQUssT0FBTztFQUNaLEtBQUssU0FBUztFQUNkLEtBQUssVUFBVTtFQUNmLEtBQUssVUFBVTtDQUNqQjtBQUNGIn0=