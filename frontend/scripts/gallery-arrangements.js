/**
 * Base delle disposizioni della galleria (entrypoints gallery-<nome>.js, importati da gallery.js). Codice originale:
 * solo le idee della Gallery di Motion+. Funzioni pure: posa 3D di ogni elemento dallo stato di scorrimento.
 * ctx: count, width, height, gap, room, loop, stageWidth, stageHeight, options, layout (da prepare()), open.
 * Stato { u, v }: lineari u = elementi dal centro; griglia px del piano; sfera radianti su y e x.
 * Posa: x, y, z (px), rx, ry, rz (gradi), scale, opacity. Interfaccia: loops, prepare?, plane?, touchAction, keys,
 * initial, itemOf, place, focusOf, stateFor, nearestElement, drag, release.
 */

export const TAU = Math.PI * 2;
export const DEG = 180 / Math.PI;
export const PROJECTION = 0.18; // s: al rilascio lo stato prosegue per velocità × PROJECTION
const RUBBER_BAND = 0.3;
export const X_AXIS = { x: 1, y: 0 };
export const Y_AXIS = { x: 0, y: 1 };
export const HORIZONTAL_KEYS = { ArrowRight: 1, ArrowLeft: -1 };
const ALL_KEYS = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 };

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const mod = (value, n) => ((value % n) + n) % n;
/** In [-period/2, period/2]. */
export const wrapCentered = (value, period) => value - period * Math.round(value / period);
export const rubberBand = (value, min, max) => {
  if (value < min) return min + (value - min) * RUBBER_BAND;
  if (value > max) return max + (value - max) * RUBBER_BAND;
  return value;
};
/** Le impostazioni "0 = automatico" usano il valore calcolato. */
export const autoOr = (value, fallback) => (value > 0 ? value : fallback);

export function normalizeIndex(index, count, loops) {
  return loops ? mod(index, count) : clamp(index, 0, count - 1);
}

/**
 * Disposizione lineare: `place(d)` riceve la distanza (in elementi) da quello in primo piano.
 * Ciclo: se il punto di salto cadesse nella scena si vedrebbe. Con `reach(ctx)` gli elementi si ripetono (cloni,
 * layout.cells; elemento = copia × count + indice) finché cade fuori. L'originale prende sempre la posizione più
 * vicina al centro, così focus, video e colori restano sulla card in primo piano.
 */
const MAX_COPIES = 8;

export function track(def) {
  const loops = (ctx) => (def.loops ? def.loops(ctx) : Boolean(ctx.loop));

  /** Nel ciclo: in [start, start + count). */
  const offset = (index, u, ctx) => {
    const d = index - u;
    if (!loops(ctx)) return d;
    const start = def.wrapStart?.(ctx) ?? -ctx.count / 2;
    return start + mod(d - start, ctx.count);
  };

  const position = (element, u, ctx) => {
    const { count } = ctx;
    const d = offset(element % count, u, ctx);
    const copy = Math.floor(element / count);
    if (copy === 0) return d;
    // La copia c prende d + m × count con m ≡ c (mod copie): cambia posto solo vicino al punto di salto
    const copies = ctx.layout.copies;
    const first = Math.ceil((-(copies * count) / 2 - d) / count);
    return d + (first + mod(copy - first, copies)) * count;
  };

  return {
    loops,
    prepare(ctx) {
      const layout = def.prepare?.(ctx) ?? {};
      if (!def.reach || !loops(ctx) || ctx.count < 2) return layout;
      // Salto a ±(count × copie)/2, oltre l'ultimo passo visibile
      const reach = def.reach({ ...ctx, layout });
      const copies = clamp(Math.ceil((2 * reach + 2) / ctx.count), 1, MAX_COPIES);
      if (copies === 1) return layout;
      const total = ctx.count * copies;
      return { ...layout, copies, cells: Array.from({ length: total }, (_, element) => ({ item: element % ctx.count })) };
    },
    plane: def.plane,
    touchAction(ctx) {
      const dir = def.direction(ctx);
      return Math.abs(dir.x) >= Math.abs(dir.y) ? 'pan-y' : 'pan-x';
    },
    keys: (ctx) => (Math.abs(def.direction(ctx).y) > Math.abs(def.direction(ctx).x) ? ALL_KEYS : HORIZONTAL_KEYS),
    initial: () => ({ u: 0, v: 0 }),
    itemOf: (element, ctx) => element % ctx.count,
    place(element, state, ctx) {
      const open = ctx.open && { ...ctx.open, d: position(ctx.open.element, state.u, ctx) };
      return def.place(position(element, state.u, ctx), ctx, open);
    },
    focusOf: (state, ctx) => normalizeIndex(Math.round(state.u), ctx.count, loops(ctx)),
    stateFor(index, state, ctx, element) {
      if (!loops(ctx)) return { u: clamp(index, 0, ctx.count - 1) };
      // Clic su una copia lontana: porta avanti proprio quella, nella sua direzione
      if (element != null && element % ctx.count === index) return { u: state.u + position(element, state.u, ctx) };
      return { u: state.u + offset(index, state.u, ctx) };
    },
    nearestElement: (index) => index,
    drag(start, dx, dy, ctx) {
      const dir = def.direction(ctx);
      const u = start.u - (dx * dir.x + dy * dir.y) / def.spacing(ctx);
      return { u: loops(ctx) ? u : rubberBand(u, 0, ctx.count - 1) };
    },
    release(state, velocity, ctx) {
      const u = Math.round(state.u + velocity.u * PROJECTION);
      return { u: loops(ctx) ? u : clamp(u, 0, ctx.count - 1) };
    },
  };
}
