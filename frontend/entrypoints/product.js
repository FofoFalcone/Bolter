/**
 * Pagina prodotto (sections/main-product.liquid). product-page.js è condiviso con l'anteprima rapida; la galleria
 * è solo di questa pagina (l'anteprima mostra un'immagine sola).
 */

import '@/scripts/product-page.js';
import '@/scripts/product-media.js';
import '@/scripts/delivery-estimate.js';

// Guida alle taglie: command/commandfor (snippets/product-size-chart.liquid) dove il browser non li supporta ancora
if (!('command' in HTMLButtonElement.prototype)) {
  document.addEventListener('click', (event) => {
    const button = event.target.closest('button[commandfor][command]');
    const dialog = button && document.getElementById(button.getAttribute('commandfor'));
    if (!(dialog instanceof HTMLDialogElement)) return;
    if (button.getAttribute('command') === 'show-modal') dialog.showModal();
    else if (button.getAttribute('command') === 'close') dialog.close();
  });
}
