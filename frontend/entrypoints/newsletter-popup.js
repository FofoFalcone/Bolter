/**
 * <newsletter-popup> (sections/newsletter-popup.liquid): apertura dopo un ritardo, a metà pagina o all'uscita del
 * mouse dalla finestra; mai sopra un altro dialog modale. Da 750px showModal() con data-scroll-lock, sotto show()
 * (riquadro che lascia usare la pagina). Chiusura e iscrizione si ricordano in localStorage, o solo per la sessione
 * se il cliente ha negato le preferenze (Customer Privacy API). Dopo l'invio la pagina si ricarica: il pop-up si
 * riapre per mostrare l'esito solo se l'invio è partito da qui (flag di sessione).
 */

const DAY_MS = 86_400_000;
const RETRY_MS = 5_000;
const SUBMITTED_FLAG = 'bolter:newsletter-popup:submitted';

function storage() {
  const privacy = window.Shopify?.customerPrivacy;
  const allowed = privacy?.preferencesProcessingAllowed?.() ?? true;
  return allowed ? window.localStorage : window.sessionStorage;
}

function readState(key) {
  try {
    return JSON.parse(storage().getItem(key) ?? '{}');
  } catch {
    return {};
  }
}

function writeState(key, state) {
  try {
    storage().setItem(key, JSON.stringify(state));
  } catch {
    // Archiviazione non disponibile (navigazione privata): il pop-up ricomparirà
  }
}

class NewsletterPopup extends HTMLElement {
  connectedCallback() {
    this.dialog = this.querySelector('dialog');
    if (!this.dialog) return;
    this.abort = new AbortController();
    const { signal } = this.abort;
    const { key } = this.dataset;

    this.dialog.addEventListener('close', this.onClose, { signal });
    this.dialog.addEventListener('keydown', this.onKeyDown, { signal });
    this.addEventListener('click', this.onClick, { signal });
    this.querySelector('form')?.addEventListener('submit', () => sessionStorage.setItem(SUBMITTED_FLAG, key), { signal });

    if (window.Shopify?.designMode) {
      document.addEventListener('shopify:section:select', this.onSectionSelect, { signal });
      // Un'impostazione cambiata ricarica la section ancora selezionata: si riapre
      document.addEventListener('shopify:section:load', this.onSectionSelect, { signal });
      document.addEventListener('shopify:section:deselect', this.onSectionDeselect, { signal });
      return;
    }

    // Esito di un invio partito da questo pop-up
    if (sessionStorage.getItem(SUBMITTED_FLAG) === key && this.dataset.formState) {
      sessionStorage.removeItem(SUBMITTED_FLAG);
      if (this.dataset.formState === 'success') writeState(key, { subscribed: true });
      this.open();
      return;
    }

    const state = readState(key);
    if (state.subscribed) return;
    const frequency = (Number(this.dataset.frequency) || 14) * DAY_MS;
    if (state.dismissedAt && Date.now() - state.dismissedAt < frequency) return;

    this.arm(signal);
  }

  disconnectedCallback() {
    this.abort?.abort();
    clearTimeout(this.timer);
    this.dialog?.close();
  }

  arm(signal) {
    const delay = (Number(this.dataset.delay) || 10) * 1000;
    const trigger = this.dataset.trigger;
    const finePointer = window.matchMedia('(pointer: fine)').matches;

    if (trigger === 'exit' && finePointer) {
      document.documentElement.addEventListener(
        'mouseleave',
        (event) => {
          if (event.clientY <= 0) this.openWhenFree();
        },
        { signal },
      );
    } else if (trigger === 'scroll') {
      const onScroll = () => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        if (scrollable <= 0 || window.scrollY / scrollable >= 0.5) {
          window.removeEventListener('scroll', onScroll);
          this.openWhenFree();
        }
      };
      window.addEventListener('scroll', onScroll, { passive: true, signal });
    } else {
      this.timer = setTimeout(() => this.openWhenFree(), delay);
    }
  }

  /** Mai sopra il carrello, l'anteprima rapida o un menu aperto: si riprova dopo qualche secondo. */
  openWhenFree = () => {
    if (this.shown || !this.isConnected) return;
    if (document.querySelector('dialog:modal, [popover]:popover-open')) {
      this.timer = setTimeout(this.openWhenFree, RETRY_MS);
      return;
    }
    this.open();
  };

  open() {
    if (this.dialog.open) return;
    this.shown = true;
    if (window.matchMedia('(min-width: 750px)').matches) {
      this.dialog.setAttribute('data-scroll-lock', '');
      this.dialog.showModal();
    } else {
      this.dialog.removeAttribute('data-scroll-lock');
      this.dialog.show();
    }
  }

  onClick = (event) => {
    if (event.target.closest('[data-popup-close]')) this.dialog.close();
  };

  /** Esc chiude anche il riquadro non modale. */
  onKeyDown = (event) => {
    if (event.key === 'Escape' && !this.dialog.matches(':modal')) this.dialog.close();
  };

  onClose = () => {
    this.dialog.removeAttribute('data-scroll-lock');
    if (window.Shopify?.designMode) return;
    const state = readState(this.dataset.key);
    if (!state.subscribed) writeState(this.dataset.key, { ...state, dismissedAt: Date.now() });
  };

  onSectionSelect = (event) => {
    if (this.closest('.shopify-section')?.contains(event.target) || event.target.contains(this)) this.open();
  };

  onSectionDeselect = (event) => {
    if (event.target.contains(this)) this.dialog.close();
  };
}

if (!customElements.get('newsletter-popup')) {
  customElements.define('newsletter-popup', NewsletterPopup);
}
