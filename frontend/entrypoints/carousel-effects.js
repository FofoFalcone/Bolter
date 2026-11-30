/**
 * Effetti di scorrimento di carousel.js, scaricati solo se servono. Con le timeline native animazioni WAAPI
 * fuori dal main thread (senza le letture di clientWidth di scroll()); altrimenti le guida Motion.
 * Il costruttore di ViewTimeline aggiorna stile e layout del soggetto: linkEffect va chiamata con il layout
 * pulito e crea tutte le timeline prima di tutte le animazioni.
 */

import { animate } from 'motion/mini';
import { scroll } from 'motion';

// La slide attraversa la traccia: entra da destra (0), al centro (0.5), esce a sinistra (1)
const CROSSING = ['start end', 'end start'];
const CROSSING_RANGE = { rangeStart: 'entry-crossing 0%', rangeEnd: 'exit-crossing 100%' };
const PERSPECTIVE = 'perspective(1200px)';

const supportsViewTimeline = () => typeof window.ViewTimeline === 'function';
const supportsScrollTimeline = () => typeof window.ScrollTimeline === 'function';

const EFFECTS = {
  parallax: (slide) => [
    {
      // Contenitore, non l'<img>: con deferred-media l'immagine arriva dopo il collegamento
      element: slide.querySelector('[data-carousel-parallax]'),
      keyframes: { translate: ['-7% 0', '7% 0'] },
    },
  ],
  coverflow: (slide) => [
    {
      element: slide,
      keyframes: {
        transform: [
          `${PERSPECTIVE} rotateY(42deg) scale(0.82)`,
          `${PERSPECTIVE} rotateY(0deg) scale(1)`,
          `${PERSPECTIVE} rotateY(-42deg) scale(0.82)`,
        ],
        opacity: [0.55, 1, 0.55],
      },
    },
  ],
};

/** Solo scritture, nessuna misura. */
function linkNative(element, keyframes, options) {
  const animation = element.animate(keyframes, { easing: 'linear', fill: 'both', ...options });
  return () => animation.cancel();
}

function linkWithMotion(element, keyframes, scrollOptions) {
  const animation = animate(element, keyframes, { ease: 'linear' });
  const stop = scroll(animation, scrollOptions);
  return () => {
    stop();
    animation.cancel();
  };
}

export function linkEffect(name, track, slides) {
  const describe = EFFECTS[name];
  if (!describe) return () => {};

  const native = supportsViewTimeline();
  const targets = slides
    .map((slide) => ({ slide, parts: describe(slide).filter(({ element }) => element) }))
    .filter(({ parts }) => parts.length > 0);

  // Prima tutte le timeline (una per slide), con il layout ancora pulito
  if (native) {
    for (const target of targets) target.timeline = new window.ViewTimeline({ subject: target.slide, axis: 'x' });
  }

  // Poi le animazioni: nessun costruttore dopo di loro
  const stops = targets.flatMap(({ slide, parts, timeline }) =>
    parts.map(({ element, keyframes }) =>
      native
        ? linkNative(element, keyframes, { timeline, ...CROSSING_RANGE })
        : linkWithMotion(element, keyframes, { container: track, target: slide, axis: 'x', offset: CROSSING }),
    ),
  );

  return () => {
    for (const stop of stops) stop();
  };
}

/** `start` è la quota già visibile: la barra non parte mai vuota. */
export function linkProgress(bar, track, start) {
  const keyframes = { scale: [`${start} 1`, '1 1'] };
  if (supportsScrollTimeline()) {
    return linkNative(bar, keyframes, { timeline: new window.ScrollTimeline({ source: track, axis: 'x' }) });
  }
  return linkWithMotion(bar, keyframes, { container: track, axis: 'x' });
}
