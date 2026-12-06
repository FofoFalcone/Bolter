/**
 * <delivery-estimate> (snippets/product-delivery-estimate.liquid): date di arrivo e tempo rimasto per la spedizione
 * in giornata, dalle regole del tema. Calcolo sul calendario del negozio: Date.now() spostato del fuso di
 * data-offset (±HHMM) e letto con i metodi UTC. Giorni di spedizione: lun-ven; consegna: lun-ven (+ sabato).
 * Le date di chiusura valgono per entrambi (AAAA-MM-GG, oppure MM-GG per ogni anno).
 */

const DAY_MS = 86_400_000;
const TICK_MS = 30_000;

function offsetMinutes(value) {
  const match = /^([+-])(\d{2}):?(\d{2})$/.exec(value ?? '');
  if (!match) return 0;
  const minutes = Number(match[2]) * 60 + Number(match[3]);
  return match[1] === '-' ? -minutes : minutes;
}

const isoDate = (date) => date.toISOString().slice(0, 10);

/** Inserisce i valori nel testo tradotto come <strong>, senza passare da innerHTML. */
function fill(element, template, values) {
  const nodes = template.split(/(\{\w+\})/).map((part) => {
    const key = /^\{(\w+)\}$/.exec(part)?.[1];
    if (!key || !(key in values)) return document.createTextNode(part);
    const strong = document.createElement('strong');
    strong.className = 'font-semibold';
    strong.textContent = values[key];
    return strong;
  });
  element.replaceChildren(...nodes);
}

class DeliveryEstimate extends HTMLElement {
  connectedCallback() {
    const data = this.dataset;
    this.offset = offsetMinutes(data.offset);
    this.cutoff = Number(data.cutoff) || 0;
    this.processing = Number(data.processing) || 0;
    this.transitMin = Number(data.transitMin) || 0;
    this.transitMax = Math.max(this.transitMin, Number(data.transitMax) || 0);
    this.saturday = data.saturday === 'true';
    this.closed = new Set((data.closed ?? '').split(',').filter(Boolean));
    this.format = new Intl.DateTimeFormat(data.locale || document.documentElement.lang, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });

    this.render();
    if (data.textCountdown) this.timer = setInterval(() => this.render(), TICK_MS);
  }

  disconnectedCallback() {
    clearInterval(this.timer);
  }

  /** Ora del negozio come Date "UTC": getUTCHours() = ora locale del negozio. */
  shopNow() {
    return new Date(Date.now() + this.offset * 60_000);
  }

  isClosed(date) {
    const iso = isoDate(date);
    return this.closed.has(iso) || this.closed.has(iso.slice(5));
  }

  isShippingDay(date) {
    const day = date.getUTCDay();
    return day >= 1 && day <= 5 && !this.isClosed(date);
  }

  isDeliveryDay(date) {
    const day = date.getUTCDay();
    return (day >= 1 && day <= 5) || (day === 6 && this.saturday) ? !this.isClosed(date) : false;
  }

  /** n giorni validi dopo `date` (al massimo un anno di ricerca, per regole impossibili). */
  advance(date, count, isValid) {
    let next = date;
    for (let added = 0, guard = 0; added < count && guard < 366; guard += 1) {
      next = new Date(next.getTime() + DAY_MS);
      if (isValid.call(this, next)) added += 1;
    }
    return next;
  }

  estimate() {
    const now = this.shopNow();
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 12));
    const shipsToday = this.isShippingDay(today) && now.getUTCHours() < this.cutoff;
    let shipDay = shipsToday ? today : this.advance(today, 1, this.isShippingDay);
    shipDay = this.advance(shipDay, this.processing, this.isShippingDay);

    const deadline = shipsToday && this.processing === 0
      ? Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), this.cutoff) - now.getTime()
      : null;

    return {
      from: this.advance(shipDay, this.transitMin, this.isDeliveryDay),
      to: this.advance(shipDay, this.transitMax, this.isDeliveryDay),
      deadline,
    };
  }

  render() {
    const data = this.dataset;
    const { from, to, deadline } = this.estimate();
    const arrival = this.querySelector('[data-delivery-arrival]');
    if (isoDate(from) === isoDate(to)) fill(arrival, data.textSingle, { date: this.format.format(from) });
    else fill(arrival, data.textRange, { from: this.format.format(from), to: this.format.format(to) });

    const row = this.querySelector('[data-delivery-countdown-row]');
    if (!row) return;
    const show = deadline !== null && deadline > 0;
    row.classList.toggle('hidden', !show);
    row.classList.toggle('flex', show);
    if (!show) return;

    const minutes = Math.max(1, Math.ceil(deadline / 60_000));
    const hours = Math.floor(minutes / 60);
    const time = hours > 0
      ? data.textHours.replace('{hours}', hours).replace('{minutes}', minutes % 60)
      : data.textMinutes.replace('{minutes}', minutes);
    fill(this.querySelector('[data-delivery-countdown]'), data.textCountdown, { time });
  }
}

if (!customElements.get('delivery-estimate')) {
  customElements.define('delivery-estimate', DeliveryEstimate);
}
