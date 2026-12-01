/**
 * Chrome Android: uno swipe veloce avvia un'inerzia nativa invisibile anche nella direzione bloccata da touch-action,
 * e il tocco successivo serve solo a fermarla (niente click). Si annullano i touchmove del trascinamento, solo:
 * - nella direzione che il browser non scorre (annullare l'inizio di uno scroll verticale bloccherebbe la pagina);
 * - a trascinamento iniziato (entro la soglia del tap cancellerebbe il tap).
 * @param {HTMLElement} element  area con touch-action (pan-x, pan-y o none)
 * @param {() => boolean} isDragging  true a soglia superata
 */
export function preventTouchFling(element, isDragging, signal) {
  let start = null;
  let blocked = null; // asse che il browser non scorre

  element.addEventListener(
    'touchstart',
    (event) => {
      const touch = event.touches.length === 1 ? event.touches[0] : null;
      start = touch && { x: touch.clientX, y: touch.clientY };
      const action = getComputedStyle(element).touchAction;
      if (action.includes('none')) blocked = 'both';
      else if (action.includes('pan-y') && !action.includes('pan-x')) blocked = 'x';
      else if (action.includes('pan-x') && !action.includes('pan-y')) blocked = 'y';
      else blocked = null;
    },
    { passive: true, signal },
  );

  element.addEventListener(
    'touchmove',
    (event) => {
      if (!start || !blocked || !event.cancelable || event.touches.length !== 1 || !isDragging()) return;
      const dx = Math.abs(event.touches[0].clientX - start.x);
      const dy = Math.abs(event.touches[0].clientY - start.y);
      if (blocked === 'both' || (blocked === 'x' ? dx > dy : dy > dx)) event.preventDefault();
    },
    { passive: false, signal },
  );
}
