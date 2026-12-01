/**
 * Figlio al centro di un elenco orizzontale: osserva una striscia a metà, niente gestori di scroll.
 * @returns {IntersectionObserver} da scollegare con disconnect()
 */
export function watchCenteredItem(list, onChange) {
  const items = Array.from(list.children);
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) onChange(items.indexOf(entry.target));
      }
    },
    { root: list, rootMargin: '0px -49% 0px -49%' },
  );
  items.forEach((item) => observer.observe(item));
  return observer;
}
