/*! Bolter Theme (c) 2026 Alfonso Falcone. Tutti i diritti riservati. Licenze: snippets/license.liquid */
const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./animations.XaErM0OS.js","./animate-style.fRmUAMjm.js","./resolve-elements.BqurfTi0.js","./linear.Dj-FxXQr.js","./stagger.Cs6MVgXF.js","./product-card.BmIM4bs9.js","./standard-events.BCyKApR1.js","./preload-helper.DDTdSCVL.js","./smooth-scroll.Vb5XjFRY.js","./es.iJPt2S-F.js"])))=>i.map(i=>d[i]);
import { i as wrapFocus, n as initDeferredScripts, r as loadWhenNeeded, t as initDeferredMedia } from "./deferred-scripts.BNJD0Yc7.js";
import { t as __vitePreload } from "./preload-helper.DDTdSCVL.js";
import { n as initStandardEvents } from "./standard-events.BCyKApR1.js";
import { t as initScrollRegions } from "./scroll-regions.Dj18X8FG.js";
// frontend/scripts/account-avatar.js
/**
* Avatar da cliente connesso di <shopify-account>: due correzioni che Shopify non espone (nessun part né variabile
* per lo stato connesso), quindi un foglio adottato nello shadow root del componente.
* - Hover: `scale: 1.05` porta il cerchio da 32 a 33,6 px e fa saltare l'iniziale. Il riscontro è il cambio di colore
*   (variabile documentata, frontend/styles/header.css).
* - Login con Shop: l'anello è una moneta 3D (preserve-3d, disco viola dietro con translateZ) che sfoca l'iniziale.
*   Qui diventa piatta. Il bordo sgranato ha un'altra causa: sfondo dell'avatar, sfondo della moneta e anello finiscono
*   sullo stesso bordo curvo, e i pixel semitrasparenti mescolano il colore scuro con il viola. Un solo disco viola con
*   sopra quello interno, più piccolo, lascia sul bordo esterno solo il viola (scarto dal mix bianco/viola misurato il
*   2026-11-06: da 24 a 0,25). Con la foto profilo l'anello resta quello di Shopify, sopra l'immagine.
*   La rotazione di benvenuto (.animated) non si tocca.
*
* Sono classi interne e Shopify aggiorna il componente da solo: se cambiano, il foglio non ha più effetto e si torna
* all'aspetto predefinito, senza errori. `:host` alza la specificità: l'ordine dei fogli non conta.
*/
var CSS = `
  :host .account-button__avatar:hover {
    scale: none;
  }

  :host .account-button--shop-customer:not(.animated),
  :host .account-button--shop-customer:not(.animated) .account-button__coin-front {
    transform-style: flat;
    backface-visibility: visible;
  }

  :host .account-button--shop-customer:not(.animated)::after,
  :host .account-button--shop-customer:not(.animated) .account-button__coin-front::before,
  :host .account-button--shop-customer:not(.animated) .account-button__coin-back {
    display: none;
  }

  :host .account-button--shop-customer:not(.animated) {
    background-color: transparent;
  }

  :host .account-button--shop-customer:not(.animated) .account-button__coin-front:not(.account-button__coin-front--has-image) {
    isolation: isolate;
    background-color: var(--shop-brand-color);
  }

  :host .account-button--shop-customer:not(.animated) .account-button__coin-front:not(.account-button__coin-front--has-image)::before {
    display: block;
    inset: var(--ring-width);
    width: auto;
    height: auto;
    transform: none;
    background-color: var(--shopify-account-signed-in-avatar-color-background, var(--shopify-account-color-accent));
  }

  :host .account-button--shop-customer:not(.animated) .account-button__coin-front:not(.account-button__coin-front--has-image)::after {
    display: none;
  }

  @media (prefers-reduced-motion: no-preference) {
    :host .account-button--shop-customer:not(.animated) .account-button__coin-front::before {
      transition: background-color var(--timing-short) var(--easing-default);
    }
  }
`;
var sheet;
/** Da chiamare a ogni connessione dell'header: il theme editor ricrea il componente quando ricarica la section. */
function refineAccountAvatar(root) {
	const accounts = root.querySelectorAll("shopify-account");
	if (!accounts.length) return;
	customElements.whenDefined("shopify-account").then(() => {
		if (!sheet) {
			sheet = new CSSStyleSheet();
			sheet.replaceSync(CSS);
		}
		accounts.forEach(({ shadowRoot }) => {
			if (shadowRoot && !shadowRoot.adoptedStyleSheets.includes(sheet)) shadowRoot.adoptedStyleSheets = [...shadowRoot.adoptedStyleSheets, sheet];
		});
	});
}
// frontend/scripts/account-deferred.js
/**
* <shopify-account> montato all'intenzione, per i clienti non connessi (sections/header.liquid, data-account-template).
*
* Perché: appena è nella pagina, il componente prepara il login con Shop nel suo foglio chiuso (login-form, shop-login,
* iframe di shop.app con ~30 script e un font da 65 KB). Nel Lighthouse mobile del 2026-11-12 erano 4 task da ~60 ms
* all'avvio e quasi tutto il TBT (740 ms). Shopify non documenta un'opzione per rimandarlo né un metodo per aprire il
* foglio (shopify.dev, componente shopify-account: solo gli attributi menu e sign-in-url, gli eventi open/close, lo slot
* e il part signed-out-avatar), quindi:
* - mouse sopra il link: il componente prende il suo posto prima del clic, che arriva al componente vero;
* - clic senza montaggio (tocco, tastiera): si monta, si attende la definizione e si preme il pulsante del part
*   signed-out-avatar. Se il foglio non si apre (evento open) entro il limite, si va alla pagina di accesso, la stessa
*   destinazione del link senza JS.
* Il link e il pulsante del componente hanno lo stesso aspetto (stesse misure e icona): lo scambio non si vede.
*/
var ACCOUNT_SCRIPT = "https://cdn.shopify.com/storefront/web-components/account.js";
var READY_TIMEOUT = 5e3;
var OPEN_TIMEOUT = 1500;
function loadAccountScript() {
	if (customElements.get("shopify-account")) return;
	if (document.querySelector(`script[src^="${ACCOUNT_SCRIPT}"]`)) return;
	const script = document.createElement("script");
	script.type = "module";
	script.src = ACCOUNT_SCRIPT;
	document.head.append(script);
}
/** Pulsante del componente (part documentato), atteso fotogramma per fotogramma: il componente disegna dopo l'upgrade. */
function waitForButton(account, deadline) {
	return new Promise((resolve, reject) => {
		const check = () => {
			const button = account.shadowRoot?.querySelector("[part~=\"signed-out-avatar\"]");
			if (button) resolve(button);
			else if (performance.now() > deadline || !account.isConnected) reject(/* @__PURE__ */ new Error("account button not ready"));
			else requestAnimationFrame(check);
		};
		check();
	});
}
function withTimeout(promise, ms) {
	return Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(/* @__PURE__ */ new Error("timeout")), ms))]);
}
async function openAccount(account, fallbackUrl) {
	account.setAttribute("aria-busy", "true");
	try {
		const deadline = performance.now() + READY_TIMEOUT;
		await withTimeout(customElements.whenDefined("shopify-account"), READY_TIMEOUT);
		const button = await waitForButton(account, deadline);
		const opened = new Promise((resolve) => account.addEventListener("open", resolve, { once: true }));
		button.focus({ preventScroll: true });
		button.click();
		await withTimeout(opened, OPEN_TIMEOUT);
	} catch {
		window.location.href = fallbackUrl;
	} finally {
		account.removeAttribute("aria-busy");
	}
}
/**
* @param {HTMLElement} root header
* @param {AbortSignal} signal
* @param {() => void} [onMount] chiamato dopo l'inserimento del componente
*/
function setupDeferredAccount(root, signal, onMount) {
	const template = root.querySelector("template[data-account-template]");
	const link = root.querySelector("a[data-account-fallback]");
	if (!template || !link) return;
	link.setAttribute("aria-haspopup", "dialog");
	let account = null;
	const mount = () => {
		if (account) return account;
		account = template.content.querySelector("shopify-account")?.cloneNode(true) ?? null;
		if (!account) return null;
		link.replaceWith(account);
		template.remove();
		loadAccountScript();
		onMount?.();
		return account;
	};
	link.addEventListener("pointerdown", loadAccountScript, {
		signal,
		once: true
	});
	link.addEventListener("pointerenter", (event) => {
		if (event.pointerType === "mouse") mount();
	}, { signal });
	link.addEventListener("click", (event) => {
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
		event.preventDefault();
		const mounted = mount();
		if (mounted) openAccount(mounted, link.href);
		else window.location.href = link.href;
	}, { signal });
}
// frontend/scripts/header.js
/**
* Header del negozio — custom element <site-header> (sections/header.liquid).
* Importato staticamente da frontend/entrypoints/theme.js: l'header è su ogni pagina.
*
* Il markup funziona senza JS: menu mobile con <details>, pannelli delle voci come popover nativi
* (snippet header-panel). Qui solo i miglioramenti:
* - pannelli: apertura al passaggio del mouse con un breve ritardo (data-hover-open, solo mouse: sul touch
*   resta il tocco), posizione sotto l'header (--header-bottom) e sotto la voce (--panel-left, tendine
*   compatte), stato su <site-header data-menu-open="mega|compact"> per il velo sulla pagina;
* - evidenziazione del menu desktop che scorre tra le voci e resta su quella aperta;
* - menu mobile: blocco dello scroll della pagina, Esc chiude e riporta il focus, chiusura passando a desktop;
* - header "a scomparsa" (data-sticky="scroll-up"): nascosto scorrendo verso il basso, visibile risalendo;
* - header trasparente sopra la hero: data-solid quando deve tornare pieno (la trasparenza è decisa in CSS);
* - ricerca: il modulo della ricerca predittiva si scarica solo all'intenzione di cercare;
* - paese/lingua: filtro dell'elenco dei paesi;
* - theme editor: selezionando un blocco Mega menu (o una sua card) il pannello si apre;
* - altezza dell'header in --header-height su :root (default in frontend/styles/tokens.css);
* - avatar di <shopify-account> da cliente connesso (account-avatar.js);
* - <shopify-account> montato all'intenzione per i clienti non connessi (account-deferred.js).
* Animazioni solo CSS (frontend/styles/header.css e utility nel markup): nessuna libreria su ogni pagina.
*
* Layout: niente misure all'avvio (connectedCallback gira mentre la pagina fa il primo layout, e ogni lettura lo
* forzava). Altezze e posizione di scroll iniziale dal ResizeObserver (dalle entry, nella prima callback della
* pagina, quando il layout è appena stato calcolato), hero sotto l'header da un IntersectionObserver; negli eventi
* le letture vengono prima delle scritture, e gli attributi cambiano solo quando cambia lo stato.
*/
var DESKTOP_QUERY = "(min-width: 990px)";
var HEADER_HEIGHT_DEFAULT = {
	narrow: 4.5,
	wide: 5
};
var HEADER_HEIGHT_WIDE_QUERY = "(width >= 46.875rem)";
var SCROLL_THRESHOLD = 8;
var HOVER_OPEN_DELAY = 120;
var HOVER_CLOSE_DELAY = 250;
var COMPACT_WIDTH = 256;
var VIEWPORT_MARGIN = 16;
var SiteHeader = class extends HTMLElement {
	connectedCallback() {
		this.section = this.closest(".section-header") ?? this;
		this.drawer = this.querySelector("details.header-drawer");
		this.panels = Array.from(this.querySelectorAll("[data-header-panel]"));
		this.triggers = Array.from(this.querySelectorAll("[data-header-trigger]"));
		this.highlight = this.querySelector("[data-nav-highlight]");
		this.desktopQuery = window.matchMedia(DESKTOP_QUERY);
		this.abort = new AbortController();
		const signal = this.abort.signal;
		this.drawer?.addEventListener("toggle", () => this.onDrawerToggle(), { signal });
		document.addEventListener("keydown", (event) => this.onKeydown(event), { signal });
		this.desktopQuery.addEventListener("change", () => this.onBreakpointChange(), { signal });
		window.addEventListener("scroll", () => this.onScroll(), {
			passive: true,
			signal
		});
		this.panels.forEach((panel) => {
			panel.addEventListener("beforetoggle", (event) => event.newState === "open" && this.positionPanel(panel), { signal });
			panel.addEventListener("toggle", () => this.syncMenuState(), { signal });
		});
		this.setupHover(signal);
		this.setupHighlight(signal);
		this.setupOverlay(signal);
		this.setupLocalizationFilter(signal);
		this.setupSearch(signal);
		refineAccountAvatar(this);
		setupDeferredAccount(this, signal, () => refineAccountAvatar(this));
		document.addEventListener("shopify:block:select", (event) => this.onBlockSelect(event, true), { signal });
		document.addEventListener("shopify:block:deselect", (event) => this.onBlockSelect(event, false), { signal });
		this.resizeObserver = new ResizeObserver((entries) => this.onResize(entries));
		this.resizeObserver.observe(this.section);
		if (this.section !== this) this.resizeObserver.observe(this);
	}
	disconnectedCallback() {
		this.abort?.abort();
		this.resizeObserver?.disconnect();
		this.overlayObserver?.disconnect();
		this.overlayObserver = null;
		clearTimeout(this.openTimer);
		clearTimeout(this.closeTimer);
		this.section?.removeAttribute("data-header-hidden");
	}
	/**
	* Prima notifica subito dopo il primo layout: è il primo ResizeObserver della pagina (header.js è il primo modulo
	* di theme.js), quindi qui il layout è ancora pulito e window.scrollY non lo ricalcola. Prima tutte le letture,
	* poi le scritture: le callback degli altri observer (scrollbar-width.js, scroll-regions.js, section) vengono dopo.
	*/
	onResize(entries) {
		this.lastScrollY ??= window.scrollY;
		let sectionHeight = null;
		for (const entry of entries) {
			const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.target.offsetHeight;
			if (entry.target === this.section) sectionHeight = height;
			if (entry.target === this) this.ownHeight = Math.round(height);
		}
		const drawerBottom = this.drawer?.open ? this.measureHeaderBottom() : null;
		if (sectionHeight !== null) this.writeHeaderHeight(sectionHeight);
		if (drawerBottom !== null) this.writeHeaderBottom(drawerBottom);
		if (this.overlayTarget && this.ownHeight !== this.overlayHeight) this.observeOverlay();
	}
	/**
	* Scrive --header-height solo se diversa da quella già in vigore. Finché l'header ha l'altezza predefinita di
	* tokens.css (il caso normale) non scrive nulla: una variabile su :root ricalcola lo stile di tutta la pagina, e
	* all'avvio rendeva forzate le misure degli observer successivi.
	*/
	writeHeaderHeight(height) {
		const root = document.documentElement;
		const value = `${Math.round(height)}px`;
		const inline = root.style.getPropertyValue("--header-height");
		if (inline === value) return;
		if (!inline) {
			const rem = parseFloat(getComputedStyle(root).fontSize) || 16;
			const fallback = (window.matchMedia(HEADER_HEIGHT_WIDE_QUERY).matches ? HEADER_HEIGHT_DEFAULT.wide : HEADER_HEIGHT_DEFAULT.narrow) * rem + 1;
			if (Math.abs(height - fallback) < .5) return;
		}
		root.style.setProperty("--header-height", value);
	}
	get openPanel() {
		return this.panels.find((panel) => panel.matches(":popover-open"));
	}
	panelFor(trigger) {
		return document.getElementById(trigger.getAttribute("popovertarget"));
	}
	triggerFor(panel) {
		return this.triggers.find((trigger) => trigger.getAttribute("popovertarget") === panel.id);
	}
	/**
	* Pannello sotto il bordo inferiore dell'header (che può essere sticky, nascosto o già scrollato).
	* Tutte le misure prima delle scritture: scrivere --header-bottom e poi misurare la voce forzava il layout.
	*/
	positionPanel(panel) {
		const bottom = this.measureHeaderBottom();
		let left = null;
		if (panel.dataset.headerPanel === "compact") {
			const trigger = this.triggerFor(panel) ?? Array.from(this.querySelectorAll(`[popovertarget="${panel.id}"]:not([popovertargetaction="hide"])`)).find((button) => button.getClientRects().length > 0);
			if (trigger) {
				const width = Number(panel.dataset.panelWidth) || COMPACT_WIDTH;
				const maxLeft = document.documentElement.clientWidth - width - VIEWPORT_MARGIN;
				left = Math.round(Math.max(VIEWPORT_MARGIN, Math.min(trigger.getBoundingClientRect().left, maxLeft)));
			}
		}
		this.writeHeaderBottom(bottom);
		if (left !== null && left !== this.panelLeft) {
			this.panelLeft = left;
			this.style.setProperty("--panel-left", `${left}px`);
		}
	}
	/** Bordo inferiore dell'header nella viewport (sotto la barra annunci, se è in vista). */
	measureHeaderBottom() {
		return Math.max(0, Math.round(this.getBoundingClientRect().bottom));
	}
	/** --header-bottom per pannelli e cassetto mobile, scritta solo se cambia. */
	writeHeaderBottom(bottom) {
		if (bottom === this.headerBottom) return;
		this.headerBottom = bottom;
		this.style.setProperty("--header-bottom", `${bottom}px`);
	}
	/** Stato letto dal DOM (gli eventi toggle arrivano dopo, anche passando da un pannello all'altro). */
	syncMenuState() {
		const open = this.openPanel;
		if (!this.pointerInNav) this.moveHighlight(open && this.triggerFor(open));
		this.triggers.forEach((trigger) => trigger.toggleAttribute("data-open", this.panelFor(trigger) === open));
		if (open) {
			this.dataset.menuOpen = open.dataset.headerPanel === "compact" ? "compact" : "mega";
			this.show();
		} else {
			delete this.dataset.menuOpen;
			this.openedByHover = null;
		}
		this.updateSolid();
	}
	hidePanels() {
		this.openPanel?.hidePopover();
	}
	setupHover(signal) {
		if (!this.hasAttribute("data-hover-open")) return;
		const isMouse = (event) => event.pointerType === "mouse" && this.desktopQuery.matches;
		this.triggers.forEach((trigger) => {
			trigger.addEventListener("pointerenter", (event) => isMouse(event) && this.hoverOpen(trigger), { signal });
			trigger.addEventListener("pointerleave", (event) => isMouse(event) && this.scheduleClose(), { signal });
			trigger.addEventListener("click", (event) => this.onTriggerClick(event, trigger), { signal });
		});
		this.panels.forEach((panel) => {
			panel.addEventListener("pointerenter", (event) => isMouse(event) && clearTimeout(this.closeTimer), { signal });
			panel.addEventListener("pointerleave", (event) => isMouse(event) && this.scheduleClose(), { signal });
		});
		this.querySelectorAll("[data-header-nav] a").forEach((link) => {
			link.addEventListener("pointerenter", (event) => isMouse(event) && this.scheduleClose(80), { signal });
		});
	}
	hoverOpen(trigger) {
		clearTimeout(this.closeTimer);
		clearTimeout(this.openTimer);
		const panel = this.panelFor(trigger);
		if (!panel || panel.matches(":popover-open")) return;
		const delay = this.openPanel ? 0 : HOVER_OPEN_DELAY;
		this.openTimer = setTimeout(() => {
			if (panel.matches(":popover-open")) return;
			this.openedByHover = panel;
			panel.showPopover({ source: trigger });
		}, delay);
	}
	scheduleClose(delay = HOVER_CLOSE_DELAY) {
		clearTimeout(this.openTimer);
		clearTimeout(this.closeTimer);
		this.closeTimer = setTimeout(() => {
			const open = this.openPanel;
			if (open && open === this.openedByHover && !open.contains(document.activeElement)) open.hidePopover();
		}, delay);
	}
	/** Clic su una voce già aperta dal passaggio del mouse: resta aperta (senza, il clic la richiuderebbe). */
	onTriggerClick(event, trigger) {
		clearTimeout(this.openTimer);
		const panel = this.panelFor(trigger);
		if (panel && panel === this.openedByHover && panel.matches(":popover-open")) {
			event.preventDefault();
			this.openedByHover = null;
		}
	}
	setupHighlight(signal) {
		const list = this.highlight?.parentElement;
		if (!list) return;
		list.querySelectorAll(":scope > li > :is(a, button)").forEach((item) => {
			item.addEventListener("pointerenter", () => this.moveHighlight(item), { signal });
			item.addEventListener("focus", () => this.moveHighlight(item), { signal });
		});
		list.addEventListener("pointerenter", () => this.pointerInNav = true, { signal });
		list.addEventListener("pointerleave", () => {
			this.pointerInNav = false;
			const open = this.openPanel;
			this.moveHighlight(open && this.triggerFor(open));
		}, { signal });
		list.addEventListener("focusout", (event) => {
			if (!list.contains(event.relatedTarget) && !this.openPanel) this.moveHighlight(null);
		}, { signal });
	}
	moveHighlight(target) {
		const highlight = this.highlight;
		if (!highlight) return;
		if (!target) {
			highlight.removeAttribute("data-visible");
			return;
		}
		const list = highlight.parentElement.getBoundingClientRect();
		const rect = target.getBoundingClientRect();
		const appearing = !highlight.hasAttribute("data-visible");
		if (appearing) highlight.style.transitionProperty = "opacity";
		highlight.style.setProperty("--highlight-x", `${rect.left - list.left}px`);
		highlight.style.setProperty("--highlight-y", `${rect.top - list.top}px`);
		highlight.style.setProperty("--highlight-w", `${rect.width}px`);
		highlight.style.setProperty("--highlight-h", `${rect.height}px`);
		highlight.setAttribute("data-visible", "");
		if (appearing) requestAnimationFrame(() => highlight.style.removeProperty("transition-property"));
	}
	/**
	* Ricerca predittiva (frontend/scripts/predictive-search.js): il modulo si scarica all'intenzione di cercare
	* (puntatore, focus o pressione sull'icona) o all'apertura del pannello, non al caricamento della pagina.
	*/
	setupSearch(signal) {
		const panel = document.getElementById("HeaderSearch");
		if (!panel?.querySelector("predictive-search[data-url]")) return;
		const load = () => {
			this.searchModule ??= __vitePreload(() => import("./predictive-search.BllvZ_AN.js"), [], import.meta.url);
		};
		this.querySelectorAll("[data-search-trigger]").forEach((trigger) => {
			for (const type of [
				"pointerenter",
				"focus",
				"pointerdown"
			]) trigger.addEventListener(type, load, {
				signal,
				once: true
			});
		});
		panel.addEventListener("beforetoggle", load, {
			signal,
			once: true
		});
	}
	/** Elenco dei paesi lungo: filtro per nome o codice ISO (data-name), separatore dei più usati nascosto filtrando. */
	setupLocalizationFilter(signal) {
		const input = this.querySelector("[data-localization-filter]");
		const list = this.querySelector("[data-localization-list]");
		if (!input || !list) return;
		const items = Array.from(list.querySelectorAll("li[data-name]"));
		const separator = list.querySelector("[data-localization-separator]");
		const empty = this.querySelector("[data-localization-empty]");
		input.addEventListener("input", () => {
			const query = input.value.trim().toLowerCase();
			let visible = 0;
			items.forEach((item) => {
				const match = !query || item.dataset.name.includes(query);
				item.hidden = !match;
				if (match) visible++;
			});
			if (separator) separator.hidden = Boolean(query);
			empty?.classList.toggle("hidden", visible > 0);
		}, { signal });
		input.addEventListener("keydown", (event) => {
			if (event.key !== "Enter") return;
			event.preventDefault();
			items.find((item) => !item.hidden)?.querySelector("button")?.click();
		}, { signal });
	}
	/**
	* La trasparenza è decisa in CSS (varianti overlay: in theme.css): qui solo quando tornare pieno
	* (data-solid): hero già passata sotto l'header, menu o cassetto aperti, focus da tastiera nell'header.
	*/
	setupOverlay(signal) {
		if (!this.hasAttribute("data-transparent")) return;
		this.overlayTarget = null;
		this.findOverlayTarget();
		this.addEventListener("focusin", () => this.updateSolid(), { signal });
		this.addEventListener("focusout", () => requestAnimationFrame(() => this.updateSolid()), { signal });
		document.addEventListener("shopify:section:load", () => (this.findOverlayTarget(), this.updateSolid()), { signal });
		document.addEventListener("shopify:section:reorder", () => (this.findOverlayTarget(), this.updateSolid()), { signal });
		this.updateSolid();
	}
	findOverlayTarget() {
		const target = document.querySelector("main > .shopify-section:first-child [data-header-overlay]");
		if (target === this.overlayTarget) return;
		if (!target) this.overlayPassed = true;
		else if (!this.overlayTarget) this.overlayPassed = false;
		this.overlayTarget = target;
		this.observeOverlay();
	}
	/**
	* Hero passata sotto l'header = non interseca più l'area della finestra sotto l'header. IntersectionObserver
	* invece di getBoundingClientRect a ogni scroll e all'avvio (che forzava il primo layout della pagina). Margine
	* superiore negativo pari all'altezza di <site-header>, quindi l'observer si ricrea quando cambia (onResize);
	* prima della prima misura resta lo stato iniziale. `root: document`: dentro l'iframe del theme editor la radice
	* implicita sarebbe la finestra dell'editor, dove rootMargin non vale.
	*/
	observeOverlay() {
		this.overlayObserver?.disconnect();
		this.overlayObserver = null;
		const target = this.overlayTarget;
		if (!target || this.ownHeight === void 0) return;
		this.overlayHeight = this.ownHeight;
		this.overlayObserver = new IntersectionObserver((entries) => {
			this.overlayPassed = !entries[entries.length - 1].isIntersecting;
			this.updateSolid();
		}, {
			root: document,
			rootMargin: `-${this.overlayHeight}px 0px 0px 0px`
		});
		this.overlayObserver.observe(target);
	}
	updateSolid() {
		if (!this.hasAttribute("data-transparent")) return;
		const solid = (this.overlayTarget?.isConnected ? this.overlayPassed : true) || Boolean(this.openPanel) || Boolean(this.drawer?.open) || this.matches(":has(:focus-visible)");
		this.toggleAttribute("data-solid", solid);
	}
	onKeydown(event) {
		if (event.key === "Tab" && !this.desktopQuery.matches) {
			wrapFocus(event, this.openPanel ?? (this.drawer?.open ? this.drawer : null));
			return;
		}
		if (event.key !== "Escape" || !this.drawer?.open || this.openPanel) return;
		this.drawer.open = false;
		this.drawer.querySelector("summary")?.focus();
	}
	onDrawerToggle() {
		if (this.drawer.open) {
			this.writeHeaderBottom(this.measureHeaderBottom());
			this.show();
		} else this.hidePanels();
		this.updateSolid();
	}
	onBreakpointChange() {
		this.hidePanels();
		if (this.desktopQuery.matches && this.drawer?.open) this.drawer.open = false;
	}
	onScroll() {
		const open = this.openPanel;
		const scrollUp = this.dataset.sticky === "scroll-up";
		const y = scrollUp ? window.scrollY : 0;
		if (open) this.positionPanel(open);
		if (!scrollUp) return;
		if (this.lastScrollY === void 0) {
			this.lastScrollY = y;
			return;
		}
		const delta = y - this.lastScrollY;
		if (Math.abs(delta) < SCROLL_THRESHOLD) return;
		this.lastScrollY = y;
		const menuOpen = this.drawer?.open || open;
		if (delta > 0 && y > (this.ownHeight ?? this.offsetHeight) && !menuOpen) this.hide();
		else if (delta < 0) this.show();
	}
	hide() {
		if (!this.section.hasAttribute("data-header-hidden")) this.section.setAttribute("data-header-hidden", "");
	}
	show() {
		if (this.section.hasAttribute("data-header-hidden")) this.section.removeAttribute("data-header-hidden");
	}
	onBlockSelect(event, selected) {
		const panel = event.target.closest?.("[data-header-panel]");
		if (!panel || !this.contains(panel)) return;
		if (selected && !panel.matches(":popover-open")) panel.showPopover();
		else if (!selected && panel.matches(":popover-open")) panel.hidePopover();
	}
};
if (!customElements.get("site-header")) customElements.define("site-header", SiteHeader);
// frontend/scripts/loading-states.js
/**
* Stati di caricamento globali (CSS in frontend/styles/loading.css).
*
* - Immagini: data-loaded su ogni <img> arrivata (anche con errore), per fermare il riflesso di `media-loading`.
*   `load` ed `error` non risalgono il DOM ma si catturano: vale anche per le immagini inserite in seguito
*   (Section Rendering, cambio variante, theme editor) senza osservare nulla.
* - Navigazione: barra in alto se la pagina nuova tarda più di NAVIGATION_DELAY. Navigation API: dove manca (o se il
*   merchant la spegne, Impostazioni tema → Transizioni tra pagine) non si mostra nulla e la navigazione è quella normale.
*/
var NAVIGATION_DELAY = 200;
var NAVIGATION_LIMIT = 15e3;
function markImage(event) {
	if (event.target instanceof HTMLImageElement) event.target.setAttribute("data-loaded", "");
}
function initImages() {
	document.addEventListener("load", markImage, true);
	document.addEventListener("error", markImage, true);
	for (const image of document.images) if (image.complete) image.setAttribute("data-loaded", "");
}
function initNavigationProgress() {
	if (!window.navigation || document.documentElement.dataset.navigationProgress === void 0) return;
	let bar = null;
	let showTimer = 0;
	let limitTimer = 0;
	const hide = () => {
		clearTimeout(showTimer);
		clearTimeout(limitTimer);
		if (bar?.matches(":popover-open")) bar.hidePopover();
	};
	const show = () => {
		if (!bar) {
			bar = document.createElement("div");
			bar.popover = "manual";
			bar.setAttribute("aria-hidden", "true");
			bar.className = "navigation-progress";
			document.body.append(bar);
		}
		bar.showPopover();
		limitTimer = setTimeout(hide, NAVIGATION_LIMIT);
	};
	window.navigation.addEventListener("navigate", ({ destination, downloadRequest }) => {
		if (destination.sameDocument || downloadRequest !== null || !destination.url.startsWith("http")) return;
		hide();
		showTimer = setTimeout(show, NAVIGATION_DELAY);
	});
	window.addEventListener("pageswap", hide);
	window.addEventListener("pagehide", hide);
	window.navigation.addEventListener("navigateerror", hide);
}
function initLoadingStates() {
	initImages();
	initNavigationProgress();
}
// frontend/scripts/scrollbar-width.js
/**
* Larghezza della barra di scorrimento della pagina in --scrollbar-width su <html>, usata per compensarne la
* scomparsa quando un pannello blocca lo scroll (frontend/styles/scroll-lock.css). Vale 0 con le barre sovrapposte
* (touch, macOS) e nelle pagine che non scorrono.
*
* ResizeObserver: la misura arriva dopo il layout, senza forzarlo all'avvio, e si ripete quando cambiano finestra,
* zoom o altezza della pagina. A pagina bloccata la barra non c'è: resta valida l'ultima misura.
*
* Layout: nella callback prima tutte le letture, poi al più una scrittura, e solo se il valore cambia (con le barre
* sovrapposte, come sui telefoni, non si scrive mai: 0px è già il ripiego del CSS). L'observer va creato prima di
* quello di scroll-regions.js (ordine delle chiamate in theme.js).
*
* La proprietà è registrata non ereditata con @property in scroll-lock.css (letto prima del primo calcolo degli
* stili): la scrittura ricalcola il solo <html>. Ereditata, ricalcolava tutta la pagina (91 ms con CPU 4x nella
* traccia del 2026-11-16). Niente CSS.registerProperty da qui: registrare una proprietà a pagina già stilizzata
* segna per il ricalcolo lo stile di tutti gli elementi. Va letta solo su <html>: i figli vedono il valore iniziale.
*/
function initScrollbarWidth() {
	const root = document.documentElement;
	new ResizeObserver(() => {
		if (getComputedStyle(root).overflowY === "hidden") return;
		const width = `${window.innerWidth - root.clientWidth}px`;
		if ((root.style.getPropertyValue("--scrollbar-width") || "0px") !== width) root.style.setProperty("--scrollbar-width", width);
	}).observe(root);
}
// frontend/scripts/tooltips.js
/**
* Tooltip del tema (utility `tooltip`, frontend/styles/components.css): tutto CSS tranne Esc, che li nasconde finché il
* puntatore o il focus non si spostano altrove (WCAG 1.4.13). Esc non viene fermato: chiude anche dialog e popover.
*/
function initTooltips() {
	const root = document.documentElement;
	const restore = () => root.removeAttribute("data-tooltips-dismissed");
	document.addEventListener("keydown", (event) => {
		if (event.key !== "Escape") return;
		root.toggleAttribute("data-tooltips-dismissed", true);
		document.addEventListener("pointerover", restore, { once: true });
		document.addEventListener("focusin", restore, { once: true });
	});
}
// frontend/entrypoints/theme.js
initStandardEvents();
initLoadingStates();
initScrollbarWidth();
initTooltips();
var ANIMATE_SELECTOR = "[data-animate], [data-animate-stagger]";
function onDOMReady(fn) {
	if (document.readyState !== "loading") fn();
	else document.addEventListener("DOMContentLoaded", fn);
}
/**
* Motion viene caricato solo se la pagina (o la section) contiene elementi animati:
* Vite lo separa in un chunk dedicato, quindi le pagine senza animazioni non lo scaricano.
* Arriva quando una section animata si avvicina alla vista o a pagina caricata (loadWhenNeeded): gli elementi animati
* non sono mai nella prima schermata (CLAUDE.md), quindi non serve scaricarlo insieme alla foto LCP.
* initAnimations salta gli elementi già pronti: più chiamate sulla stessa section non li animano due volte.
*/
function loadAnimations(root = document) {
	const elements = root.querySelectorAll(ANIMATE_SELECTOR);
	const reveals = root.querySelectorAll("[data-animate-scroll]");
	if (!elements.length && !reveals.length) return;
	loadWhenNeeded(elements, () => __vitePreload(async () => {
		const { initAnimations } = await import("./animations.XaErM0OS.js");
		return { initAnimations };
	}, __vite__mapDeps([0,1,2,3,4]), import.meta.url).then(({ initAnimations }) => initAnimations(root)));
}
/**
* Selettore colore delle card prodotto: il JS si scarica solo se in pagina c'è una card che lo usa, quando la card si
* avvicina alla vista o a pagina caricata. Prima del JS la card resta un link alla pagina prodotto.
*/
function loadProductCards(root = document) {
	const cards = root.querySelectorAll("product-card:has([data-card-swatches])");
	if (cards.length) loadWhenNeeded(cards, () => __vitePreload(() => import("./product-card.BmIM4bs9.js"), __vite__mapDeps([5,6,7]), import.meta.url));
}
/**
* Scorrimento morbido (Lenis): solo se attivo nelle impostazioni del tema, con mouse/trackpad (sul touch
* Lenis non interviene, inutile scaricarlo) e senza riduzione del movimento.
*/
function loadSmoothScroll() {
	const intensity = document.documentElement.dataset.smoothScroll;
	if (!intensity || !window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
	__vitePreload(async () => {
		const { initSmoothScroll } = await import("./smooth-scroll.Vb5XjFRY.js");
		return { initSmoothScroll };
	}, __vite__mapDeps([8,9,2]), import.meta.url).then(({ initSmoothScroll }) => initSmoothScroll(intensity));
}
onDOMReady(() => {
	initDeferredScripts();
	initDeferredMedia();
	loadAnimations();
	loadProductCards();
	loadSmoothScroll();
	initScrollRegions();
});
document.addEventListener("shopify:section:load", (event) => {
	loadAnimations(event.target);
	loadProductCards(event.target);
	initScrollRegions(event.target);
});


//# sourceMappingURL=data:application/json;base64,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b0IsRUFBRTtBQUVwRDs7Ozs7Ozs7QUFTQSxTQUFTLGVBQWUsT0FBTyxVQUFVO0NBQ3ZDLE1BQU0sV0FBVyxLQUFLLGlCQUFpQixnQkFBZ0I7Q0FDdkQsTUFBTSxVQUFVLEtBQUssaUJBQWlCLHVCQUF1QjtDQUM3RCxJQUFJLENBQUMsU0FBUyxVQUFVLENBQUMsUUFBUSxRQUFRO0NBR3pDLGVBQWU7RUFDNEIsUUFBRSx5QkFBM0MsT0FBTzs7Q0FBNEIsd0RBQU0sRUFBRSxxQkFBcUIsZUFBZSxJQUFJLENBQUMsQ0FDdEY7QUFDRjs7Ozs7QUFNQSxTQUFTLGlCQUFpQixPQUFPLFVBQVU7Q0FDekMsTUFBTSxRQUFRLEtBQUssaUJBQWlCLHdDQUF3QztDQUM1RSxJQUFJLE1BQU0sUUFBUSxlQUFlLGlDQUFhLE9BQU8seUVBQTZCO0FBQ3BGOzs7OztBQU1BLFNBQVMsbUJBQW1CO0NBQzFCLE1BQU0sWUFBWSxTQUFTLGdCQUFnQixRQUFRO0NBQ25ELElBQUksQ0FBQyxhQUFhLENBQUMsT0FBTyxXQUFXLDZEQUE2RCxDQUFDLENBQUMsU0FBUztDQUM3RztFQUE0QyxRQUFFLDJCQUE5QyxPQUFPOztDQUErQixvREFBTSxFQUFFLHVCQUF1QixpQkFBaUIsU0FBUyxDQUFDO0FBQ2xHO0FBRUEsaUJBQWlCO0NBQ2Ysb0JBQW9CO0NBQ3BCLGtCQUFrQjtDQUNsQixlQUFlO0NBQ2YsaUJBQWlCO0NBQ2pCLGlCQUFpQjtDQUNqQixrQkFBa0I7QUFDcEIsQ0FBQztBQUdELFNBQVMsaUJBQWlCLHlCQUF5QixVQUFVO0NBQzNELGVBQWUsTUFBTSxNQUFNO0NBQzNCLGlCQUFpQixNQUFNLE1BQU07Q0FDN0Isa0JBQWtCLE1BQU0sTUFBTTtBQUNoQyxDQUFDIiwibmFtZXMiOltdLCJpZ25vcmVMaXN0IjpbXSwic291cmNlcyI6WyIuLi9mcm9udGVuZC9zY3JpcHRzL2FjY291bnQtYXZhdGFyLmpzIiwiLi4vZnJvbnRlbmQvc2NyaXB0cy9hY2NvdW50LWRlZmVycmVkLmpzIiwiLi4vZnJvbnRlbmQvc2NyaXB0cy9oZWFkZXIuanMiLCIuLi9mcm9udGVuZC9zY3JpcHRzL2xvYWRpbmctc3RhdGVzLmpzIiwiLi4vZnJvbnRlbmQvc2NyaXB0cy9zY3JvbGxiYXItd2lkdGguanMiLCIuLi9mcm9udGVuZC9zY3JpcHRzL3Rvb2x0aXBzLmpzIiwiLi4vZnJvbnRlbmQvZW50cnlwb2ludHMvdGhlbWUuanMiXSwic291cmNlc0NvbnRlbnQiOlsiLyoqXHJcbiAqIEF2YXRhciBkYSBjbGllbnRlIGNvbm5lc3NvIGRpIDxzaG9waWZ5LWFjY291bnQ+OiBkdWUgY29ycmV6aW9uaSBjaGUgU2hvcGlmeSBub24gZXNwb25lIChuZXNzdW4gcGFydCBuw6kgdmFyaWFiaWxlXHJcbiAqIHBlciBsbyBzdGF0byBjb25uZXNzbyksIHF1aW5kaSB1biBmb2dsaW8gYWRvdHRhdG8gbmVsbG8gc2hhZG93IHJvb3QgZGVsIGNvbXBvbmVudGUuXHJcbiAqIC0gSG92ZXI6IGBzY2FsZTogMS4wNWAgcG9ydGEgaWwgY2VyY2hpbyBkYSAzMiBhIDMzLDYgcHggZSBmYSBzYWx0YXJlIGwnaW5pemlhbGUuIElsIHJpc2NvbnRybyDDqCBpbCBjYW1iaW8gZGkgY29sb3JlXHJcbiAqICAgKHZhcmlhYmlsZSBkb2N1bWVudGF0YSwgZnJvbnRlbmQvc3R5bGVzL2hlYWRlci5jc3MpLlxyXG4gKiAtIExvZ2luIGNvbiBTaG9wOiBsJ2FuZWxsbyDDqCB1bmEgbW9uZXRhIDNEIChwcmVzZXJ2ZS0zZCwgZGlzY28gdmlvbGEgZGlldHJvIGNvbiB0cmFuc2xhdGVaKSBjaGUgc2ZvY2EgbCdpbml6aWFsZS5cclxuICogICBRdWkgZGl2ZW50YSBwaWF0dGEuIElsIGJvcmRvIHNncmFuYXRvIGhhIHVuJ2FsdHJhIGNhdXNhOiBzZm9uZG8gZGVsbCdhdmF0YXIsIHNmb25kbyBkZWxsYSBtb25ldGEgZSBhbmVsbG8gZmluaXNjb25vXHJcbiAqICAgc3VsbG8gc3Rlc3NvIGJvcmRvIGN1cnZvLCBlIGkgcGl4ZWwgc2VtaXRyYXNwYXJlbnRpIG1lc2NvbGFubyBpbCBjb2xvcmUgc2N1cm8gY29uIGlsIHZpb2xhLiBVbiBzb2xvIGRpc2NvIHZpb2xhIGNvblxyXG4gKiAgIHNvcHJhIHF1ZWxsbyBpbnRlcm5vLCBwacO5IHBpY2NvbG8sIGxhc2NpYSBzdWwgYm9yZG8gZXN0ZXJubyBzb2xvIGlsIHZpb2xhIChzY2FydG8gZGFsIG1peCBiaWFuY28vdmlvbGEgbWlzdXJhdG8gaWxcclxuICogICAyMDI2LTExLTA2OiBkYSAyNCBhIDAsMjUpLiBDb24gbGEgZm90byBwcm9maWxvIGwnYW5lbGxvIHJlc3RhIHF1ZWxsbyBkaSBTaG9waWZ5LCBzb3ByYSBsJ2ltbWFnaW5lLlxyXG4gKiAgIExhIHJvdGF6aW9uZSBkaSBiZW52ZW51dG8gKC5hbmltYXRlZCkgbm9uIHNpIHRvY2NhLlxyXG4gKlxyXG4gKiBTb25vIGNsYXNzaSBpbnRlcm5lIGUgU2hvcGlmeSBhZ2dpb3JuYSBpbCBjb21wb25lbnRlIGRhIHNvbG86IHNlIGNhbWJpYW5vLCBpbCBmb2dsaW8gbm9uIGhhIHBpw7kgZWZmZXR0byBlIHNpIHRvcm5hXHJcbiAqIGFsbCdhc3BldHRvIHByZWRlZmluaXRvLCBzZW56YSBlcnJvcmkuIGA6aG9zdGAgYWx6YSBsYSBzcGVjaWZpY2l0w6A6IGwnb3JkaW5lIGRlaSBmb2dsaSBub24gY29udGEuXHJcbiAqL1xyXG5cclxuY29uc3QgQ1NTID0gYFxyXG4gIDpob3N0IC5hY2NvdW50LWJ1dHRvbl9fYXZhdGFyOmhvdmVyIHtcclxuICAgIHNjYWxlOiBub25lO1xyXG4gIH1cclxuXHJcbiAgOmhvc3QgLmFjY291bnQtYnV0dG9uLS1zaG9wLWN1c3RvbWVyOm5vdCguYW5pbWF0ZWQpLFxyXG4gIDpob3N0IC5hY2NvdW50LWJ1dHRvbi0tc2hvcC1jdXN0b21lcjpub3QoLmFuaW1hdGVkKSAuYWNjb3VudC1idXR0b25fX2NvaW4tZnJvbnQge1xyXG4gICAgdHJhbnNmb3JtLXN0eWxlOiBmbGF0O1xyXG4gICAgYmFja2ZhY2UtdmlzaWJpbGl0eTogdmlzaWJsZTtcclxuICB9XHJcblxyXG4gIDpob3N0IC5hY2NvdW50LWJ1dHRvbi0tc2hvcC1jdXN0b21lcjpub3QoLmFuaW1hdGVkKTo6YWZ0ZXIsXHJcbiAgOmhvc3QgLmFjY291bnQtYnV0dG9uLS1zaG9wLWN1c3RvbWVyOm5vdCguYW5pbWF0ZWQpIC5hY2NvdW50LWJ1dHRvbl9fY29pbi1mcm9udDo6YmVmb3JlLFxyXG4gIDpob3N0IC5hY2NvdW50LWJ1dHRvbi0tc2hvcC1jdXN0b21lcjpub3QoLmFuaW1hdGVkKSAuYWNjb3VudC1idXR0b25fX2NvaW4tYmFjayB7XHJcbiAgICBkaXNwbGF5OiBub25lO1xyXG4gIH1cclxuXHJcbiAgOmhvc3QgLmFjY291bnQtYnV0dG9uLS1zaG9wLWN1c3RvbWVyOm5vdCguYW5pbWF0ZWQpIHtcclxuICAgIGJhY2tncm91bmQtY29sb3I6IHRyYW5zcGFyZW50O1xyXG4gIH1cclxuXHJcbiAgOmhvc3QgLmFjY291bnQtYnV0dG9uLS1zaG9wLWN1c3RvbWVyOm5vdCguYW5pbWF0ZWQpIC5hY2NvdW50LWJ1dHRvbl9fY29pbi1mcm9udDpub3QoLmFjY291bnQtYnV0dG9uX19jb2luLWZyb250LS1oYXMtaW1hZ2UpIHtcclxuICAgIGlzb2xhdGlvbjogaXNvbGF0ZTtcclxuICAgIGJhY2tncm91bmQtY29sb3I6IHZhcigtLXNob3AtYnJhbmQtY29sb3IpO1xyXG4gIH1cclxuXHJcbiAgOmhvc3QgLmFjY291bnQtYnV0dG9uLS1zaG9wLWN1c3RvbWVyOm5vdCguYW5pbWF0ZWQpIC5hY2NvdW50LWJ1dHRvbl9fY29pbi1mcm9udDpub3QoLmFjY291bnQtYnV0dG9uX19jb2luLWZyb250LS1oYXMtaW1hZ2UpOjpiZWZvcmUge1xyXG4gICAgZGlzcGxheTogYmxvY2s7XHJcbiAgICBpbnNldDogdmFyKC0tcmluZy13aWR0aCk7XHJcbiAgICB3aWR0aDogYXV0bztcclxuICAgIGhlaWdodDogYXV0bztcclxuICAgIHRyYW5zZm9ybTogbm9uZTtcclxuICAgIGJhY2tncm91bmQtY29sb3I6IHZhcigtLXNob3BpZnktYWNjb3VudC1zaWduZWQtaW4tYXZhdGFyLWNvbG9yLWJhY2tncm91bmQsIHZhcigtLXNob3BpZnktYWNjb3VudC1jb2xvci1hY2NlbnQpKTtcclxuICB9XHJcblxyXG4gIDpob3N0IC5hY2NvdW50LWJ1dHRvbi0tc2hvcC1jdXN0b21lcjpub3QoLmFuaW1hdGVkKSAuYWNjb3VudC1idXR0b25fX2NvaW4tZnJvbnQ6bm90KC5hY2NvdW50LWJ1dHRvbl9fY29pbi1mcm9udC0taGFzLWltYWdlKTo6YWZ0ZXIge1xyXG4gICAgZGlzcGxheTogbm9uZTtcclxuICB9XHJcblxyXG4gIEBtZWRpYSAocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogbm8tcHJlZmVyZW5jZSkge1xyXG4gICAgOmhvc3QgLmFjY291bnQtYnV0dG9uLS1zaG9wLWN1c3RvbWVyOm5vdCguYW5pbWF0ZWQpIC5hY2NvdW50LWJ1dHRvbl9fY29pbi1mcm9udDo6YmVmb3JlIHtcclxuICAgICAgdHJhbnNpdGlvbjogYmFja2dyb3VuZC1jb2xvciB2YXIoLS10aW1pbmctc2hvcnQpIHZhcigtLWVhc2luZy1kZWZhdWx0KTtcclxuICAgIH1cclxuICB9XHJcbmA7XHJcblxyXG5sZXQgc2hlZXQ7XHJcblxyXG4vKiogRGEgY2hpYW1hcmUgYSBvZ25pIGNvbm5lc3Npb25lIGRlbGwnaGVhZGVyOiBpbCB0aGVtZSBlZGl0b3IgcmljcmVhIGlsIGNvbXBvbmVudGUgcXVhbmRvIHJpY2FyaWNhIGxhIHNlY3Rpb24uICovXHJcbmV4cG9ydCBmdW5jdGlvbiByZWZpbmVBY2NvdW50QXZhdGFyKHJvb3QpIHtcclxuICBjb25zdCBhY2NvdW50cyA9IHJvb3QucXVlcnlTZWxlY3RvckFsbCgnc2hvcGlmeS1hY2NvdW50Jyk7XHJcbiAgaWYgKCFhY2NvdW50cy5sZW5ndGgpIHJldHVybjtcclxuXHJcbiAgY3VzdG9tRWxlbWVudHMud2hlbkRlZmluZWQoJ3Nob3BpZnktYWNjb3VudCcpLnRoZW4oKCkgPT4ge1xyXG4gICAgaWYgKCFzaGVldCkge1xyXG4gICAgICBzaGVldCA9IG5ldyBDU1NTdHlsZVNoZWV0KCk7XHJcbiAgICAgIHNoZWV0LnJlcGxhY2VTeW5jKENTUyk7XHJcbiAgICB9XHJcbiAgICBhY2NvdW50cy5mb3JFYWNoKCh7IHNoYWRvd1Jvb3QgfSkgPT4ge1xyXG4gICAgICBpZiAoc2hhZG93Um9vdCAmJiAhc2hhZG93Um9vdC5hZG9wdGVkU3R5bGVTaGVldHMuaW5jbHVkZXMoc2hlZXQpKSB7XHJcbiAgICAgICAgc2hhZG93Um9vdC5hZG9wdGVkU3R5bGVTaGVldHMgPSBbLi4uc2hhZG93Um9vdC5hZG9wdGVkU3R5bGVTaGVldHMsIHNoZWV0XTtcclxuICAgICAgfVxyXG4gICAgfSk7XHJcbiAgfSk7XHJcbn1cclxuIiwiLyoqXG4gKiA8c2hvcGlmeS1hY2NvdW50PiBtb250YXRvIGFsbCdpbnRlbnppb25lLCBwZXIgaSBjbGllbnRpIG5vbiBjb25uZXNzaSAoc2VjdGlvbnMvaGVhZGVyLmxpcXVpZCwgZGF0YS1hY2NvdW50LXRlbXBsYXRlKS5cbiAqXG4gKiBQZXJjaMOpOiBhcHBlbmEgw6ggbmVsbGEgcGFnaW5hLCBpbCBjb21wb25lbnRlIHByZXBhcmEgaWwgbG9naW4gY29uIFNob3AgbmVsIHN1byBmb2dsaW8gY2hpdXNvIChsb2dpbi1mb3JtLCBzaG9wLWxvZ2luLFxuICogaWZyYW1lIGRpIHNob3AuYXBwIGNvbiB+MzAgc2NyaXB0IGUgdW4gZm9udCBkYSA2NSBLQikuIE5lbCBMaWdodGhvdXNlIG1vYmlsZSBkZWwgMjAyNi0xMS0xMiBlcmFubyA0IHRhc2sgZGEgfjYwIG1zXG4gKiBhbGwnYXZ2aW8gZSBxdWFzaSB0dXR0byBpbCBUQlQgKDc0MCBtcykuIFNob3BpZnkgbm9uIGRvY3VtZW50YSB1bidvcHppb25lIHBlciByaW1hbmRhcmxvIG7DqSB1biBtZXRvZG8gcGVyIGFwcmlyZSBpbFxuICogZm9nbGlvIChzaG9waWZ5LmRldiwgY29tcG9uZW50ZSBzaG9waWZ5LWFjY291bnQ6IHNvbG8gZ2xpIGF0dHJpYnV0aSBtZW51IGUgc2lnbi1pbi11cmwsIGdsaSBldmVudGkgb3Blbi9jbG9zZSwgbG8gc2xvdFxuICogZSBpbCBwYXJ0IHNpZ25lZC1vdXQtYXZhdGFyKSwgcXVpbmRpOlxuICogLSBtb3VzZSBzb3ByYSBpbCBsaW5rOiBpbCBjb21wb25lbnRlIHByZW5kZSBpbCBzdW8gcG9zdG8gcHJpbWEgZGVsIGNsaWMsIGNoZSBhcnJpdmEgYWwgY29tcG9uZW50ZSB2ZXJvO1xuICogLSBjbGljIHNlbnphIG1vbnRhZ2dpbyAodG9jY28sIHRhc3RpZXJhKTogc2kgbW9udGEsIHNpIGF0dGVuZGUgbGEgZGVmaW5pemlvbmUgZSBzaSBwcmVtZSBpbCBwdWxzYW50ZSBkZWwgcGFydFxuICogICBzaWduZWQtb3V0LWF2YXRhci4gU2UgaWwgZm9nbGlvIG5vbiBzaSBhcHJlIChldmVudG8gb3BlbikgZW50cm8gaWwgbGltaXRlLCBzaSB2YSBhbGxhIHBhZ2luYSBkaSBhY2Nlc3NvLCBsYSBzdGVzc2FcbiAqICAgZGVzdGluYXppb25lIGRlbCBsaW5rIHNlbnphIEpTLlxuICogSWwgbGluayBlIGlsIHB1bHNhbnRlIGRlbCBjb21wb25lbnRlIGhhbm5vIGxvIHN0ZXNzbyBhc3BldHRvIChzdGVzc2UgbWlzdXJlIGUgaWNvbmEpOiBsbyBzY2FtYmlvIG5vbiBzaSB2ZWRlLlxuICovXG5cbi8vIFBhY2NoZXR0byBkZWwgY29tcG9uZW50ZTogVVJMIGRvY3VtZW50YXRvIGRhIFNob3BpZnkgKGd1aWRhIFwiSHlkcm9nZW4gd2l0aCBhY2NvdW50IGNvbXBvbmVudFwiKS4gTmVpIHRlbWkgbG8gY2FyaWNhIGdpw6Bcbi8vIGNvbnRlbnRfZm9yX2hlYWRlcjsgc2kgYWdnaXVuZ2Ugc29sbyBzZSBub24gYyfDqCwgcGVyY2jDqSBub24gw6ggZG9jdW1lbnRhdG8gc2UgU2hvcGlmeSBsbyBpbnNlcmlzY2UgYW5jaGUgcXVhbmRvIGlsXG4vLyBjb21wb25lbnRlIMOoIGRlbnRybyB1biA8dGVtcGxhdGU+LlxuY29uc3QgQUNDT1VOVF9TQ1JJUFQgPSAnaHR0cHM6Ly9jZG4uc2hvcGlmeS5jb20vc3RvcmVmcm9udC93ZWItY29tcG9uZW50cy9hY2NvdW50LmpzJztcbmNvbnN0IFJFQURZX1RJTUVPVVQgPSA1MDAwOyAvLyBtczogZGVmaW5pemlvbmUgZGVsIGNvbXBvbmVudGUgZSBwcmltbyBkaXNlZ25vIGRlbCBwdWxzYW50ZSwgYW5jaGUgc3UgcmV0ZSBsZW50YVxuY29uc3QgT1BFTl9USU1FT1VUID0gMTUwMDsgLy8gbXM6IGRhbCBjbGljIHN1bCBwdWxzYW50ZSBhbGwnZXZlbnRvIG9wZW5cblxuZnVuY3Rpb24gbG9hZEFjY291bnRTY3JpcHQoKSB7XG4gIGlmIChjdXN0b21FbGVtZW50cy5nZXQoJ3Nob3BpZnktYWNjb3VudCcpKSByZXR1cm47XG4gIGlmIChkb2N1bWVudC5xdWVyeVNlbGVjdG9yKGBzY3JpcHRbc3JjXj1cIiR7QUNDT1VOVF9TQ1JJUFR9XCJdYCkpIHJldHVybjtcbiAgY29uc3Qgc2NyaXB0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc2NyaXB0Jyk7XG4gIHNjcmlwdC50eXBlID0gJ21vZHVsZSc7XG4gIHNjcmlwdC5zcmMgPSBBQ0NPVU5UX1NDUklQVDtcbiAgZG9jdW1lbnQuaGVhZC5hcHBlbmQoc2NyaXB0KTtcbn1cblxuLyoqIFB1bHNhbnRlIGRlbCBjb21wb25lbnRlIChwYXJ0IGRvY3VtZW50YXRvKSwgYXR0ZXNvIGZvdG9ncmFtbWEgcGVyIGZvdG9ncmFtbWE6IGlsIGNvbXBvbmVudGUgZGlzZWduYSBkb3BvIGwndXBncmFkZS4gKi9cbmZ1bmN0aW9uIHdhaXRGb3JCdXR0b24oYWNjb3VudCwgZGVhZGxpbmUpIHtcbiAgcmV0dXJuIG5ldyBQcm9taXNlKChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBjb25zdCBjaGVjayA9ICgpID0+IHtcbiAgICAgIGNvbnN0IGJ1dHRvbiA9IGFjY291bnQuc2hhZG93Um9vdD8ucXVlcnlTZWxlY3RvcignW3BhcnR+PVwic2lnbmVkLW91dC1hdmF0YXJcIl0nKTtcbiAgICAgIGlmIChidXR0b24pIHJlc29sdmUoYnV0dG9uKTtcbiAgICAgIGVsc2UgaWYgKHBlcmZvcm1hbmNlLm5vdygpID4gZGVhZGxpbmUgfHwgIWFjY291bnQuaXNDb25uZWN0ZWQpIHJlamVjdChuZXcgRXJyb3IoJ2FjY291bnQgYnV0dG9uIG5vdCByZWFkeScpKTtcbiAgICAgIGVsc2UgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGNoZWNrKTtcbiAgICB9O1xuICAgIGNoZWNrKCk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiB3aXRoVGltZW91dChwcm9taXNlLCBtcykge1xuICByZXR1cm4gUHJvbWlzZS5yYWNlKFtwcm9taXNlLCBuZXcgUHJvbWlzZSgoXywgcmVqZWN0KSA9PiBzZXRUaW1lb3V0KCgpID0+IHJlamVjdChuZXcgRXJyb3IoJ3RpbWVvdXQnKSksIG1zKSldKTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gb3BlbkFjY291bnQoYWNjb3VudCwgZmFsbGJhY2tVcmwpIHtcbiAgYWNjb3VudC5zZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScsICd0cnVlJyk7XG4gIHRyeSB7XG4gICAgY29uc3QgZGVhZGxpbmUgPSBwZXJmb3JtYW5jZS5ub3coKSArIFJFQURZX1RJTUVPVVQ7XG4gICAgYXdhaXQgd2l0aFRpbWVvdXQoY3VzdG9tRWxlbWVudHMud2hlbkRlZmluZWQoJ3Nob3BpZnktYWNjb3VudCcpLCBSRUFEWV9USU1FT1VUKTtcbiAgICBjb25zdCBidXR0b24gPSBhd2FpdCB3YWl0Rm9yQnV0dG9uKGFjY291bnQsIGRlYWRsaW5lKTtcbiAgICBjb25zdCBvcGVuZWQgPSBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gYWNjb3VudC5hZGRFdmVudExpc3RlbmVyKCdvcGVuJywgcmVzb2x2ZSwgeyBvbmNlOiB0cnVlIH0pKTtcbiAgICAvLyBGb2N1cyBwcmltYSBkZWwgY2xpYzogY2hpdWRlbmRvIGlsIGZvZ2xpbyBpbCBmb2N1cyB0b3JuYSBxdWksIG5vbiBzdSA8Ym9keT4gKGlsIGxpbmsgY2xpY2NhdG8gbm9uIGMnw6ggcGnDuSlcbiAgICBidXR0b24uZm9jdXMoeyBwcmV2ZW50U2Nyb2xsOiB0cnVlIH0pO1xuICAgIGJ1dHRvbi5jbGljaygpO1xuICAgIGF3YWl0IHdpdGhUaW1lb3V0KG9wZW5lZCwgT1BFTl9USU1FT1VUKTtcbiAgfSBjYXRjaCB7XG4gICAgd2luZG93LmxvY2F0aW9uLmhyZWYgPSBmYWxsYmFja1VybDtcbiAgfSBmaW5hbGx5IHtcbiAgICBhY2NvdW50LnJlbW92ZUF0dHJpYnV0ZSgnYXJpYS1idXN5Jyk7XG4gIH1cbn1cblxuLyoqXG4gKiBAcGFyYW0ge0hUTUxFbGVtZW50fSByb290IGhlYWRlclxuICogQHBhcmFtIHtBYm9ydFNpZ25hbH0gc2lnbmFsXG4gKiBAcGFyYW0geygpID0+IHZvaWR9IFtvbk1vdW50XSBjaGlhbWF0byBkb3BvIGwnaW5zZXJpbWVudG8gZGVsIGNvbXBvbmVudGVcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldHVwRGVmZXJyZWRBY2NvdW50KHJvb3QsIHNpZ25hbCwgb25Nb3VudCkge1xuICBjb25zdCB0ZW1wbGF0ZSA9IHJvb3QucXVlcnlTZWxlY3RvcigndGVtcGxhdGVbZGF0YS1hY2NvdW50LXRlbXBsYXRlXScpO1xuICBjb25zdCBsaW5rID0gcm9vdC5xdWVyeVNlbGVjdG9yKCdhW2RhdGEtYWNjb3VudC1mYWxsYmFja10nKTtcbiAgaWYgKCF0ZW1wbGF0ZSB8fCAhbGluaykgcmV0dXJuO1xuXG4gIGxpbmsuc2V0QXR0cmlidXRlKCdhcmlhLWhhc3BvcHVwJywgJ2RpYWxvZycpO1xuICBsZXQgYWNjb3VudCA9IG51bGw7XG5cbiAgY29uc3QgbW91bnQgPSAoKSA9PiB7XG4gICAgaWYgKGFjY291bnQpIHJldHVybiBhY2NvdW50O1xuICAgIGFjY291bnQgPSB0ZW1wbGF0ZS5jb250ZW50LnF1ZXJ5U2VsZWN0b3IoJ3Nob3BpZnktYWNjb3VudCcpPy5jbG9uZU5vZGUodHJ1ZSkgPz8gbnVsbDtcbiAgICBpZiAoIWFjY291bnQpIHJldHVybiBudWxsO1xuICAgIGxpbmsucmVwbGFjZVdpdGgoYWNjb3VudCk7XG4gICAgdGVtcGxhdGUucmVtb3ZlKCk7XG4gICAgbG9hZEFjY291bnRTY3JpcHQoKTtcbiAgICBvbk1vdW50Py4oKTtcbiAgICByZXR1cm4gYWNjb3VudDtcbiAgfTtcblxuICAvLyBJbCBwYWNjaGV0dG8gc2kgcHXDsiBzY2FyaWNhcmUgZ2nDoCBhbGxhIHByZXNzaW9uZTogZGEgc29sbyBub24gYXZ2aWEgaWwgbG9naW4gY29uIFNob3AgKHNlcnZlIGlsIGNvbXBvbmVudGUpXG4gIGxpbmsuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBsb2FkQWNjb3VudFNjcmlwdCwgeyBzaWduYWwsIG9uY2U6IHRydWUgfSk7XG4gIGxpbmsuYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAncG9pbnRlcmVudGVyJyxcbiAgICAoZXZlbnQpID0+IHtcbiAgICAgIGlmIChldmVudC5wb2ludGVyVHlwZSA9PT0gJ21vdXNlJykgbW91bnQoKTtcbiAgICB9LFxuICAgIHsgc2lnbmFsIH0sXG4gICk7XG4gIGxpbmsuYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAnY2xpY2snLFxuICAgIChldmVudCkgPT4ge1xuICAgICAgLy8gVGFzdGkgbW9kaWZpY2F0b3JpIChudW92YSBzY2hlZGEvZmluZXN0cmEpOiByZXN0YSB1biBsaW5rIG5vcm1hbGVcbiAgICAgIGlmIChldmVudC5tZXRhS2V5IHx8IGV2ZW50LmN0cmxLZXkgfHwgZXZlbnQuc2hpZnRLZXkgfHwgZXZlbnQuYWx0S2V5IHx8IGV2ZW50LmJ1dHRvbiAhPT0gMCkgcmV0dXJuO1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIGNvbnN0IG1vdW50ZWQgPSBtb3VudCgpO1xuICAgICAgaWYgKG1vdW50ZWQpIG9wZW5BY2NvdW50KG1vdW50ZWQsIGxpbmsuaHJlZik7XG4gICAgICBlbHNlIHdpbmRvdy5sb2NhdGlvbi5ocmVmID0gbGluay5ocmVmO1xuICAgIH0sXG4gICAgeyBzaWduYWwgfSxcbiAgKTtcbn1cbiIsIi8qKlxyXG4gKiBIZWFkZXIgZGVsIG5lZ296aW8g4oCUIGN1c3RvbSBlbGVtZW50IDxzaXRlLWhlYWRlcj4gKHNlY3Rpb25zL2hlYWRlci5saXF1aWQpLlxyXG4gKiBJbXBvcnRhdG8gc3RhdGljYW1lbnRlIGRhIGZyb250ZW5kL2VudHJ5cG9pbnRzL3RoZW1lLmpzOiBsJ2hlYWRlciDDqCBzdSBvZ25pIHBhZ2luYS5cclxuICpcclxuICogSWwgbWFya3VwIGZ1bnppb25hIHNlbnphIEpTOiBtZW51IG1vYmlsZSBjb24gPGRldGFpbHM+LCBwYW5uZWxsaSBkZWxsZSB2b2NpIGNvbWUgcG9wb3ZlciBuYXRpdmlcclxuICogKHNuaXBwZXQgaGVhZGVyLXBhbmVsKS4gUXVpIHNvbG8gaSBtaWdsaW9yYW1lbnRpOlxyXG4gKiAtIHBhbm5lbGxpOiBhcGVydHVyYSBhbCBwYXNzYWdnaW8gZGVsIG1vdXNlIGNvbiB1biBicmV2ZSByaXRhcmRvIChkYXRhLWhvdmVyLW9wZW4sIHNvbG8gbW91c2U6IHN1bCB0b3VjaFxyXG4gKiAgIHJlc3RhIGlsIHRvY2NvKSwgcG9zaXppb25lIHNvdHRvIGwnaGVhZGVyICgtLWhlYWRlci1ib3R0b20pIGUgc290dG8gbGEgdm9jZSAoLS1wYW5lbC1sZWZ0LCB0ZW5kaW5lXHJcbiAqICAgY29tcGF0dGUpLCBzdGF0byBzdSA8c2l0ZS1oZWFkZXIgZGF0YS1tZW51LW9wZW49XCJtZWdhfGNvbXBhY3RcIj4gcGVyIGlsIHZlbG8gc3VsbGEgcGFnaW5hO1xyXG4gKiAtIGV2aWRlbnppYXppb25lIGRlbCBtZW51IGRlc2t0b3AgY2hlIHNjb3JyZSB0cmEgbGUgdm9jaSBlIHJlc3RhIHN1IHF1ZWxsYSBhcGVydGE7XHJcbiAqIC0gbWVudSBtb2JpbGU6IGJsb2NjbyBkZWxsbyBzY3JvbGwgZGVsbGEgcGFnaW5hLCBFc2MgY2hpdWRlIGUgcmlwb3J0YSBpbCBmb2N1cywgY2hpdXN1cmEgcGFzc2FuZG8gYSBkZXNrdG9wO1xyXG4gKiAtIGhlYWRlciBcImEgc2NvbXBhcnNhXCIgKGRhdGEtc3RpY2t5PVwic2Nyb2xsLXVwXCIpOiBuYXNjb3N0byBzY29ycmVuZG8gdmVyc28gaWwgYmFzc28sIHZpc2liaWxlIHJpc2FsZW5kbztcclxuICogLSBoZWFkZXIgdHJhc3BhcmVudGUgc29wcmEgbGEgaGVybzogZGF0YS1zb2xpZCBxdWFuZG8gZGV2ZSB0b3JuYXJlIHBpZW5vIChsYSB0cmFzcGFyZW56YSDDqCBkZWNpc2EgaW4gQ1NTKTtcclxuICogLSByaWNlcmNhOiBpbCBtb2R1bG8gZGVsbGEgcmljZXJjYSBwcmVkaXR0aXZhIHNpIHNjYXJpY2Egc29sbyBhbGwnaW50ZW56aW9uZSBkaSBjZXJjYXJlO1xyXG4gKiAtIHBhZXNlL2xpbmd1YTogZmlsdHJvIGRlbGwnZWxlbmNvIGRlaSBwYWVzaTtcclxuICogLSB0aGVtZSBlZGl0b3I6IHNlbGV6aW9uYW5kbyB1biBibG9jY28gTWVnYSBtZW51IChvIHVuYSBzdWEgY2FyZCkgaWwgcGFubmVsbG8gc2kgYXByZTtcclxuICogLSBhbHRlenphIGRlbGwnaGVhZGVyIGluIC0taGVhZGVyLWhlaWdodCBzdSA6cm9vdCAoZGVmYXVsdCBpbiBmcm9udGVuZC9zdHlsZXMvdG9rZW5zLmNzcyk7XHJcbiAqIC0gYXZhdGFyIGRpIDxzaG9waWZ5LWFjY291bnQ+IGRhIGNsaWVudGUgY29ubmVzc28gKGFjY291bnQtYXZhdGFyLmpzKTtcclxuICogLSA8c2hvcGlmeS1hY2NvdW50PiBtb250YXRvIGFsbCdpbnRlbnppb25lIHBlciBpIGNsaWVudGkgbm9uIGNvbm5lc3NpIChhY2NvdW50LWRlZmVycmVkLmpzKS5cclxuICogQW5pbWF6aW9uaSBzb2xvIENTUyAoZnJvbnRlbmQvc3R5bGVzL2hlYWRlci5jc3MgZSB1dGlsaXR5IG5lbCBtYXJrdXApOiBuZXNzdW5hIGxpYnJlcmlhIHN1IG9nbmkgcGFnaW5hLlxyXG4gKlxyXG4gKiBMYXlvdXQ6IG5pZW50ZSBtaXN1cmUgYWxsJ2F2dmlvIChjb25uZWN0ZWRDYWxsYmFjayBnaXJhIG1lbnRyZSBsYSBwYWdpbmEgZmEgaWwgcHJpbW8gbGF5b3V0LCBlIG9nbmkgbGV0dHVyYSBsb1xyXG4gKiBmb3J6YXZhKS4gQWx0ZXp6ZSBlIHBvc2l6aW9uZSBkaSBzY3JvbGwgaW5pemlhbGUgZGFsIFJlc2l6ZU9ic2VydmVyIChkYWxsZSBlbnRyeSwgbmVsbGEgcHJpbWEgY2FsbGJhY2sgZGVsbGFcclxuICogcGFnaW5hLCBxdWFuZG8gaWwgbGF5b3V0IMOoIGFwcGVuYSBzdGF0byBjYWxjb2xhdG8pLCBoZXJvIHNvdHRvIGwnaGVhZGVyIGRhIHVuIEludGVyc2VjdGlvbk9ic2VydmVyOyBuZWdsaSBldmVudGlcclxuICogbGUgbGV0dHVyZSB2ZW5nb25vIHByaW1hIGRlbGxlIHNjcml0dHVyZSwgZSBnbGkgYXR0cmlidXRpIGNhbWJpYW5vIHNvbG8gcXVhbmRvIGNhbWJpYSBsbyBzdGF0by5cclxuICovXHJcblxyXG5pbXBvcnQgeyByZWZpbmVBY2NvdW50QXZhdGFyIH0gZnJvbSAnLi9hY2NvdW50LWF2YXRhci5qcyc7XHJcbmltcG9ydCB7IHNldHVwRGVmZXJyZWRBY2NvdW50IH0gZnJvbSAnLi9hY2NvdW50LWRlZmVycmVkLmpzJztcclxuaW1wb3J0IHsgd3JhcEZvY3VzIH0gZnJvbSAnLi9mb2N1cy13cmFwLmpzJztcclxuXHJcbmNvbnN0IERFU0tUT1BfUVVFUlkgPSAnKG1pbi13aWR0aDogOTkwcHgpJzsgLy8gPSBicmVha3BvaW50IGxnOiBkYSBxdWkgbWVudSBvcml6em9udGFsZSwgc290dG8gaWwgY2Fzc2V0dG9cclxuLy8gLS1oZWFkZXItaGVpZ2h0IHByZWRlZmluaXRhIGluIGZyb250ZW5kL3N0eWxlcy90b2tlbnMuY3NzIChkYSB0ZW5lcmUgYWxsaW5lYXRhKTogNC41cmVtICsgMXB4LCA1cmVtICsgMXB4IGRhIDc1MHB4XHJcbmNvbnN0IEhFQURFUl9IRUlHSFRfREVGQVVMVCA9IHsgbmFycm93OiA0LjUsIHdpZGU6IDUgfTsgLy8gcmVtLCBwacO5IDFweCBkaSBib3Jkb1xyXG5jb25zdCBIRUFERVJfSEVJR0hUX1dJREVfUVVFUlkgPSAnKHdpZHRoID49IDQ2Ljg3NXJlbSknO1xyXG5jb25zdCBTQ1JPTExfVEhSRVNIT0xEID0gODsgLy8gcHggZGkgc2Nyb2xsIG1pbmltaSBwZXIgY2FtYmlhcmUgc3RhdG8gKGV2aXRhIHRyZW1vbGlpKVxyXG5jb25zdCBIT1ZFUl9PUEVOX0RFTEFZID0gMTIwOyAvLyBtczogZXZpdGEgYXBlcnR1cmUgYXR0cmF2ZXJzYW5kbyBsYSBiYXJyYSBjb24gaWwgbW91c2VcclxuY29uc3QgSE9WRVJfQ0xPU0VfREVMQVkgPSAyNTA7IC8vIG1zOiB0ZW1wbyBwZXIgcGFzc2FyZSBkYWxsYSB2b2NlIGFsIHBhbm5lbGxvXHJcbmNvbnN0IENPTVBBQ1RfV0lEVEggPSAyNTY7IC8vIHB4ID0gbWQ6dy02NCBkZWwgcGFubmVsbG8gY29tcGF0dG9cclxuY29uc3QgVklFV1BPUlRfTUFSR0lOID0gMTY7XHJcblxyXG5jbGFzcyBTaXRlSGVhZGVyIGV4dGVuZHMgSFRNTEVsZW1lbnQge1xyXG4gIGNvbm5lY3RlZENhbGxiYWNrKCkge1xyXG4gICAgdGhpcy5zZWN0aW9uID0gdGhpcy5jbG9zZXN0KCcuc2VjdGlvbi1oZWFkZXInKSA/PyB0aGlzO1xyXG4gICAgdGhpcy5kcmF3ZXIgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ2RldGFpbHMuaGVhZGVyLWRyYXdlcicpO1xyXG4gICAgdGhpcy5wYW5lbHMgPSBBcnJheS5mcm9tKHRoaXMucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtaGVhZGVyLXBhbmVsXScpKTtcclxuICAgIHRoaXMudHJpZ2dlcnMgPSBBcnJheS5mcm9tKHRoaXMucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtaGVhZGVyLXRyaWdnZXJdJykpO1xyXG4gICAgdGhpcy5oaWdobGlnaHQgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLW5hdi1oaWdobGlnaHRdJyk7XHJcbiAgICB0aGlzLmRlc2t0b3BRdWVyeSA9IHdpbmRvdy5tYXRjaE1lZGlhKERFU0tUT1BfUVVFUlkpO1xyXG4gICAgdGhpcy5hYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcclxuICAgIGNvbnN0IHNpZ25hbCA9IHRoaXMuYWJvcnQuc2lnbmFsO1xyXG5cclxuICAgIHRoaXMuZHJhd2VyPy5hZGRFdmVudExpc3RlbmVyKCd0b2dnbGUnLCAoKSA9PiB0aGlzLm9uRHJhd2VyVG9nZ2xlKCksIHsgc2lnbmFsIH0pO1xyXG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChldmVudCkgPT4gdGhpcy5vbktleWRvd24oZXZlbnQpLCB7IHNpZ25hbCB9KTtcclxuICAgIHRoaXMuZGVza3RvcFF1ZXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsICgpID0+IHRoaXMub25CcmVha3BvaW50Q2hhbmdlKCksIHsgc2lnbmFsIH0pO1xyXG4gICAgLy8gRGlyZXR0YW1lbnRlIG5lbGwnZXZlbnRvOiBpIGJyb3dzZXIgbG8gaW52aWFubyBhbCBwacO5IHVuYSB2b2x0YSBwZXIgZm90b2dyYW1tYSwgYWxsJ2luaXppbyBkZWxsJ2FnZ2lvcm5hbWVudG9cclxuICAgIC8vIGRlbGxhIHBhZ2luYSBlIHByaW1hIGRlaSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUuIFF1aSBsZSBsZXR0dXJlICh3aW5kb3cuc2Nyb2xsWSwgcG9zaXppb25lIGRlbCBwYW5uZWxsbyBhcGVydG8pXHJcbiAgICAvLyB0cm92YW5vIGlsIGxheW91dCBhbmNvcmEgcHVsaXRvOyBpbiB1biByZXF1ZXN0QW5pbWF0aW9uRnJhbWUgYXJyaXZhdmFubyBkb3BvIGdsaSBzdGlsaSBzY3JpdHRpIGRhbGxlIGFuaW1hemlvbmlcclxuICAgIC8vIGxlZ2F0ZSBhbGxvIHNjcm9sbCAoTW90aW9uLCBMZW5pcykgZSBsbyBmb3J6YXZhbm8uXHJcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcignc2Nyb2xsJywgKCkgPT4gdGhpcy5vblNjcm9sbCgpLCB7IHBhc3NpdmU6IHRydWUsIHNpZ25hbCB9KTtcclxuICAgIC8vIFBvc2l6aW9uZSBkaSBwYXJ0ZW56YSAocGVyIGwnaGVhZGVyIGEgc2NvbXBhcnNhKTogbGV0dGEgYWxsYSBwcmltYSBub3RpZmljYSBkZWwgUmVzaXplT2JzZXJ2ZXIgKG9uUmVzaXplKVxyXG5cclxuICAgIHRoaXMucGFuZWxzLmZvckVhY2goKHBhbmVsKSA9PiB7XHJcbiAgICAgIHBhbmVsLmFkZEV2ZW50TGlzdGVuZXIoJ2JlZm9yZXRvZ2dsZScsIChldmVudCkgPT4gZXZlbnQubmV3U3RhdGUgPT09ICdvcGVuJyAmJiB0aGlzLnBvc2l0aW9uUGFuZWwocGFuZWwpLCB7IHNpZ25hbCB9KTtcclxuICAgICAgcGFuZWwuYWRkRXZlbnRMaXN0ZW5lcigndG9nZ2xlJywgKCkgPT4gdGhpcy5zeW5jTWVudVN0YXRlKCksIHsgc2lnbmFsIH0pO1xyXG4gICAgfSk7XHJcblxyXG4gICAgdGhpcy5zZXR1cEhvdmVyKHNpZ25hbCk7XHJcbiAgICB0aGlzLnNldHVwSGlnaGxpZ2h0KHNpZ25hbCk7XHJcbiAgICB0aGlzLnNldHVwT3ZlcmxheShzaWduYWwpO1xyXG4gICAgdGhpcy5zZXR1cExvY2FsaXphdGlvbkZpbHRlcihzaWduYWwpO1xyXG4gICAgdGhpcy5zZXR1cFNlYXJjaChzaWduYWwpO1xyXG4gICAgcmVmaW5lQWNjb3VudEF2YXRhcih0aGlzKTtcclxuICAgIHNldHVwRGVmZXJyZWRBY2NvdW50KHRoaXMsIHNpZ25hbCwgKCkgPT4gcmVmaW5lQWNjb3VudEF2YXRhcih0aGlzKSk7XHJcblxyXG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignc2hvcGlmeTpibG9jazpzZWxlY3QnLCAoZXZlbnQpID0+IHRoaXMub25CbG9ja1NlbGVjdChldmVudCwgdHJ1ZSksIHsgc2lnbmFsIH0pO1xyXG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignc2hvcGlmeTpibG9jazpkZXNlbGVjdCcsIChldmVudCkgPT4gdGhpcy5vbkJsb2NrU2VsZWN0KGV2ZW50LCBmYWxzZSksIHsgc2lnbmFsIH0pO1xyXG5cclxuICAgIC8vIC0taGVhZGVyLWhlaWdodCBzdSA6cm9vdCAoZXMuIGhlcm8gXCJUdXR0byBsbyBzY2hlcm1vXCIpLCBhZ2dpb3JuYXRhIHNlIGwnaGVhZGVyIGNhbWJpYSBhbHRlenphOyBhbHRlenphXHJcbiAgICAvLyBkZWxsJ2hlYWRlciBwZXIgbCdoZWFkZXIgYSBzY29tcGFyc2EgZSBwZXIgcXVlbGxvIHRyYXNwYXJlbnRlLiBTaSBvc3NlcnZhIGFuY2hlIDxzaXRlLWhlYWRlcj4gc2Ugbm9uIGNvaW5jaWRlXHJcbiAgICAvLyBjb24gbGEgc2VjdGlvbi5cclxuICAgIHRoaXMucmVzaXplT2JzZXJ2ZXIgPSBuZXcgUmVzaXplT2JzZXJ2ZXIoKGVudHJpZXMpID0+IHRoaXMub25SZXNpemUoZW50cmllcykpO1xyXG4gICAgdGhpcy5yZXNpemVPYnNlcnZlci5vYnNlcnZlKHRoaXMuc2VjdGlvbik7XHJcbiAgICBpZiAodGhpcy5zZWN0aW9uICE9PSB0aGlzKSB0aGlzLnJlc2l6ZU9ic2VydmVyLm9ic2VydmUodGhpcyk7XHJcbiAgfVxyXG5cclxuICBkaXNjb25uZWN0ZWRDYWxsYmFjaygpIHtcclxuICAgIHRoaXMuYWJvcnQ/LmFib3J0KCk7XHJcbiAgICB0aGlzLnJlc2l6ZU9ic2VydmVyPy5kaXNjb25uZWN0KCk7XHJcbiAgICB0aGlzLm92ZXJsYXlPYnNlcnZlcj8uZGlzY29ubmVjdCgpO1xyXG4gICAgdGhpcy5vdmVybGF5T2JzZXJ2ZXIgPSBudWxsO1xyXG4gICAgY2xlYXJUaW1lb3V0KHRoaXMub3BlblRpbWVyKTtcclxuICAgIGNsZWFyVGltZW91dCh0aGlzLmNsb3NlVGltZXIpO1xyXG4gICAgdGhpcy5zZWN0aW9uPy5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtaGVhZGVyLWhpZGRlbicpO1xyXG4gIH1cclxuXHJcbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBBbHRlenphICovXHJcblxyXG4gIC8qKlxyXG4gICAqIFByaW1hIG5vdGlmaWNhIHN1Yml0byBkb3BvIGlsIHByaW1vIGxheW91dDogw6ggaWwgcHJpbW8gUmVzaXplT2JzZXJ2ZXIgZGVsbGEgcGFnaW5hIChoZWFkZXIuanMgw6ggaWwgcHJpbW8gbW9kdWxvXHJcbiAgICogZGkgdGhlbWUuanMpLCBxdWluZGkgcXVpIGlsIGxheW91dCDDqCBhbmNvcmEgcHVsaXRvIGUgd2luZG93LnNjcm9sbFkgbm9uIGxvIHJpY2FsY29sYS4gUHJpbWEgdHV0dGUgbGUgbGV0dHVyZSxcclxuICAgKiBwb2kgbGUgc2NyaXR0dXJlOiBsZSBjYWxsYmFjayBkZWdsaSBhbHRyaSBvYnNlcnZlciAoc2Nyb2xsYmFyLXdpZHRoLmpzLCBzY3JvbGwtcmVnaW9ucy5qcywgc2VjdGlvbikgdmVuZ29ubyBkb3BvLlxyXG4gICAqL1xyXG4gIG9uUmVzaXplKGVudHJpZXMpIHtcclxuICAgIHRoaXMubGFzdFNjcm9sbFkgPz89IHdpbmRvdy5zY3JvbGxZO1xyXG4gICAgbGV0IHNlY3Rpb25IZWlnaHQgPSBudWxsO1xyXG4gICAgZm9yIChjb25zdCBlbnRyeSBvZiBlbnRyaWVzKSB7XHJcbiAgICAgIGNvbnN0IGhlaWdodCA9IGVudHJ5LmJvcmRlckJveFNpemU/LlswXT8uYmxvY2tTaXplID8/IGVudHJ5LnRhcmdldC5vZmZzZXRIZWlnaHQ7XHJcbiAgICAgIGlmIChlbnRyeS50YXJnZXQgPT09IHRoaXMuc2VjdGlvbikgc2VjdGlvbkhlaWdodCA9IGhlaWdodDtcclxuICAgICAgaWYgKGVudHJ5LnRhcmdldCA9PT0gdGhpcykgdGhpcy5vd25IZWlnaHQgPSBNYXRoLnJvdW5kKGhlaWdodCk7XHJcbiAgICB9XHJcbiAgICAvLyBDYXNzZXR0byBhcGVydG8gZSBoZWFkZXIgY2hlIGNhbWJpYSBhbHRlenphIChlcy4gcm90YXppb25lIGRlbGxvIHNjaGVybW8pOiBsZXR0dXJhIHByaW1hIGRlbGxlIHNjcml0dHVyZVxyXG4gICAgY29uc3QgZHJhd2VyQm90dG9tID0gdGhpcy5kcmF3ZXI/Lm9wZW4gPyB0aGlzLm1lYXN1cmVIZWFkZXJCb3R0b20oKSA6IG51bGw7XHJcbiAgICBpZiAoc2VjdGlvbkhlaWdodCAhPT0gbnVsbCkgdGhpcy53cml0ZUhlYWRlckhlaWdodChzZWN0aW9uSGVpZ2h0KTtcclxuICAgIGlmIChkcmF3ZXJCb3R0b20gIT09IG51bGwpIHRoaXMud3JpdGVIZWFkZXJCb3R0b20oZHJhd2VyQm90dG9tKTtcclxuICAgIC8vIEwnaGVhZGVyIHRyYXNwYXJlbnRlIHRvcm5hIHBpZW5vIHF1YW5kbyBsYSBoZXJvIHBhc3NhIHNvdHRvIGlsIHN1byBib3JkbzogbWFyZ2luZSBkZWxsJ29ic2VydmVyID0gYWx0ZXp6YVxyXG4gICAgaWYgKHRoaXMub3ZlcmxheVRhcmdldCAmJiB0aGlzLm93bkhlaWdodCAhPT0gdGhpcy5vdmVybGF5SGVpZ2h0KSB0aGlzLm9ic2VydmVPdmVybGF5KCk7XHJcbiAgfVxyXG5cclxuICAvKipcclxuICAgKiBTY3JpdmUgLS1oZWFkZXItaGVpZ2h0IHNvbG8gc2UgZGl2ZXJzYSBkYSBxdWVsbGEgZ2nDoCBpbiB2aWdvcmUuIEZpbmNow6kgbCdoZWFkZXIgaGEgbCdhbHRlenphIHByZWRlZmluaXRhIGRpXHJcbiAgICogdG9rZW5zLmNzcyAoaWwgY2FzbyBub3JtYWxlKSBub24gc2NyaXZlIG51bGxhOiB1bmEgdmFyaWFiaWxlIHN1IDpyb290IHJpY2FsY29sYSBsbyBzdGlsZSBkaSB0dXR0YSBsYSBwYWdpbmEsIGVcclxuICAgKiBhbGwnYXZ2aW8gcmVuZGV2YSBmb3J6YXRlIGxlIG1pc3VyZSBkZWdsaSBvYnNlcnZlciBzdWNjZXNzaXZpLlxyXG4gICAqL1xyXG4gIHdyaXRlSGVhZGVySGVpZ2h0KGhlaWdodCkge1xyXG4gICAgY29uc3Qgcm9vdCA9IGRvY3VtZW50LmRvY3VtZW50RWxlbWVudDtcclxuICAgIGNvbnN0IHZhbHVlID0gYCR7TWF0aC5yb3VuZChoZWlnaHQpfXB4YDtcclxuICAgIGNvbnN0IGlubGluZSA9IHJvb3Quc3R5bGUuZ2V0UHJvcGVydHlWYWx1ZSgnLS1oZWFkZXItaGVpZ2h0Jyk7XHJcbiAgICBpZiAoaW5saW5lID09PSB2YWx1ZSkgcmV0dXJuO1xyXG4gICAgaWYgKCFpbmxpbmUpIHtcclxuICAgICAgLy8gTGV0dHVyYSBkaSBzb2xvIHN0aWxlIChkaW1lbnNpb25lIGRlbCByZW0pLCBwcmltYSBkaSBxdWFsc2lhc2kgc2NyaXR0dXJhXHJcbiAgICAgIGNvbnN0IHJlbSA9IHBhcnNlRmxvYXQoZ2V0Q29tcHV0ZWRTdHlsZShyb290KS5mb250U2l6ZSkgfHwgMTY7XHJcbiAgICAgIGNvbnN0IHdpZGUgPSB3aW5kb3cubWF0Y2hNZWRpYShIRUFERVJfSEVJR0hUX1dJREVfUVVFUlkpLm1hdGNoZXM7XHJcbiAgICAgIGNvbnN0IGZhbGxiYWNrID0gKHdpZGUgPyBIRUFERVJfSEVJR0hUX0RFRkFVTFQud2lkZSA6IEhFQURFUl9IRUlHSFRfREVGQVVMVC5uYXJyb3cpICogcmVtICsgMTtcclxuICAgICAgaWYgKE1hdGguYWJzKGhlaWdodCAtIGZhbGxiYWNrKSA8IDAuNSkgcmV0dXJuO1xyXG4gICAgfVxyXG4gICAgcm9vdC5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1oZWFkZXItaGVpZ2h0JywgdmFsdWUpO1xyXG4gIH1cclxuXHJcbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIFBhbm5lbGxpICovXHJcblxyXG4gIGdldCBvcGVuUGFuZWwoKSB7XHJcbiAgICByZXR1cm4gdGhpcy5wYW5lbHMuZmluZCgocGFuZWwpID0+IHBhbmVsLm1hdGNoZXMoJzpwb3BvdmVyLW9wZW4nKSk7XHJcbiAgfVxyXG5cclxuICBwYW5lbEZvcih0cmlnZ2VyKSB7XHJcbiAgICByZXR1cm4gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQodHJpZ2dlci5nZXRBdHRyaWJ1dGUoJ3BvcG92ZXJ0YXJnZXQnKSk7XHJcbiAgfVxyXG5cclxuICB0cmlnZ2VyRm9yKHBhbmVsKSB7XHJcbiAgICByZXR1cm4gdGhpcy50cmlnZ2Vycy5maW5kKCh0cmlnZ2VyKSA9PiB0cmlnZ2VyLmdldEF0dHJpYnV0ZSgncG9wb3ZlcnRhcmdldCcpID09PSBwYW5lbC5pZCk7XHJcbiAgfVxyXG5cclxuICAvKipcclxuICAgKiBQYW5uZWxsbyBzb3R0byBpbCBib3JkbyBpbmZlcmlvcmUgZGVsbCdoZWFkZXIgKGNoZSBwdcOyIGVzc2VyZSBzdGlja3ksIG5hc2Nvc3RvIG8gZ2nDoCBzY3JvbGxhdG8pLlxyXG4gICAqIFR1dHRlIGxlIG1pc3VyZSBwcmltYSBkZWxsZSBzY3JpdHR1cmU6IHNjcml2ZXJlIC0taGVhZGVyLWJvdHRvbSBlIHBvaSBtaXN1cmFyZSBsYSB2b2NlIGZvcnphdmEgaWwgbGF5b3V0LlxyXG4gICAqL1xyXG4gIHBvc2l0aW9uUGFuZWwocGFuZWwpIHtcclxuICAgIC8vIExldHR1cmVcclxuICAgIGNvbnN0IGJvdHRvbSA9IHRoaXMubWVhc3VyZUhlYWRlckJvdHRvbSgpO1xyXG4gICAgbGV0IGxlZnQgPSBudWxsO1xyXG4gICAgaWYgKHBhbmVsLmRhdGFzZXQuaGVhZGVyUGFuZWwgPT09ICdjb21wYWN0Jykge1xyXG4gICAgICAvLyBWb2NlIGRlbCBtZW51IG8sIHBlciBwYWVzZS9saW5ndWEsIGlsIHB1bHNhbnRlIHZpc2liaWxlIGNoZSBhcHJlIGlsIHBhbm5lbGxvXHJcbiAgICAgIGNvbnN0IHRyaWdnZXIgPVxyXG4gICAgICAgIHRoaXMudHJpZ2dlckZvcihwYW5lbCkgPz9cclxuICAgICAgICBBcnJheS5mcm9tKHRoaXMucXVlcnlTZWxlY3RvckFsbChgW3BvcG92ZXJ0YXJnZXQ9XCIke3BhbmVsLmlkfVwiXTpub3QoW3BvcG92ZXJ0YXJnZXRhY3Rpb249XCJoaWRlXCJdKWApKS5maW5kKFxyXG4gICAgICAgICAgKGJ1dHRvbikgPT4gYnV0dG9uLmdldENsaWVudFJlY3RzKCkubGVuZ3RoID4gMCxcclxuICAgICAgICApO1xyXG4gICAgICBpZiAodHJpZ2dlcikge1xyXG4gICAgICAgIGNvbnN0IHdpZHRoID0gTnVtYmVyKHBhbmVsLmRhdGFzZXQucGFuZWxXaWR0aCkgfHwgQ09NUEFDVF9XSURUSDtcclxuICAgICAgICBjb25zdCBtYXhMZWZ0ID0gZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50LmNsaWVudFdpZHRoIC0gd2lkdGggLSBWSUVXUE9SVF9NQVJHSU47XHJcbiAgICAgICAgbGVmdCA9IE1hdGgucm91bmQoTWF0aC5tYXgoVklFV1BPUlRfTUFSR0lOLCBNYXRoLm1pbih0cmlnZ2VyLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpLmxlZnQsIG1heExlZnQpKSk7XHJcbiAgICAgIH1cclxuICAgIH1cclxuXHJcbiAgICAvLyBTY3JpdHR1cmUsIHNvbG8gc2UgaWwgdmFsb3JlIGNhbWJpYSAoZHVyYW50ZSBsbyBzY3JvbGwgY29uIHVuIHBhbm5lbGxvIGFwZXJ0byBkaSBzb2xpdG8gcmVzdGEgdWd1YWxlKVxyXG4gICAgdGhpcy53cml0ZUhlYWRlckJvdHRvbShib3R0b20pO1xyXG4gICAgaWYgKGxlZnQgIT09IG51bGwgJiYgbGVmdCAhPT0gdGhpcy5wYW5lbExlZnQpIHtcclxuICAgICAgdGhpcy5wYW5lbExlZnQgPSBsZWZ0O1xyXG4gICAgICB0aGlzLnN0eWxlLnNldFByb3BlcnR5KCctLXBhbmVsLWxlZnQnLCBgJHtsZWZ0fXB4YCk7XHJcbiAgICB9XHJcbiAgfVxyXG5cclxuICAvKiogQm9yZG8gaW5mZXJpb3JlIGRlbGwnaGVhZGVyIG5lbGxhIHZpZXdwb3J0IChzb3R0byBsYSBiYXJyYSBhbm51bmNpLCBzZSDDqCBpbiB2aXN0YSkuICovXHJcbiAgbWVhc3VyZUhlYWRlckJvdHRvbSgpIHtcclxuICAgIHJldHVybiBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKHRoaXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkuYm90dG9tKSk7XHJcbiAgfVxyXG5cclxuICAvKiogLS1oZWFkZXItYm90dG9tIHBlciBwYW5uZWxsaSBlIGNhc3NldHRvIG1vYmlsZSwgc2NyaXR0YSBzb2xvIHNlIGNhbWJpYS4gKi9cclxuICB3cml0ZUhlYWRlckJvdHRvbShib3R0b20pIHtcclxuICAgIGlmIChib3R0b20gPT09IHRoaXMuaGVhZGVyQm90dG9tKSByZXR1cm47XHJcbiAgICB0aGlzLmhlYWRlckJvdHRvbSA9IGJvdHRvbTtcclxuICAgIHRoaXMuc3R5bGUuc2V0UHJvcGVydHkoJy0taGVhZGVyLWJvdHRvbScsIGAke2JvdHRvbX1weGApO1xyXG4gIH1cclxuXHJcbiAgLyoqIFN0YXRvIGxldHRvIGRhbCBET00gKGdsaSBldmVudGkgdG9nZ2xlIGFycml2YW5vIGRvcG8sIGFuY2hlIHBhc3NhbmRvIGRhIHVuIHBhbm5lbGxvIGFsbCdhbHRybykuICovXHJcbiAgc3luY01lbnVTdGF0ZSgpIHtcclxuICAgIGNvbnN0IG9wZW4gPSB0aGlzLm9wZW5QYW5lbDtcclxuICAgIC8vIFByaW1hIGwnZXZpZGVuemlhemlvbmUsIGNoZSBtaXN1cmEgbGUgdm9jaTogbGUgc2NyaXR0dXJlIHF1aSBzb3R0byAocm90YXppb25lIGRlbGxhIGZyZWNjaWEsIGhlYWRlciBtb3N0cmF0bylcclxuICAgIC8vIG5vbiBuZSBjYW1iaWFubyBsZSBwb3NpemlvbmkgcmVsYXRpdmUsIG1hIG1pc3VyYW5kbyBkb3BvIGZvcnphdmFubyBpbCBsYXlvdXQuXHJcbiAgICBpZiAoIXRoaXMucG9pbnRlckluTmF2KSB0aGlzLm1vdmVIaWdobGlnaHQob3BlbiAmJiB0aGlzLnRyaWdnZXJGb3Iob3BlbikpO1xyXG4gICAgdGhpcy50cmlnZ2Vycy5mb3JFYWNoKCh0cmlnZ2VyKSA9PiB0cmlnZ2VyLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS1vcGVuJywgdGhpcy5wYW5lbEZvcih0cmlnZ2VyKSA9PT0gb3BlbikpO1xyXG4gICAgaWYgKG9wZW4pIHtcclxuICAgICAgdGhpcy5kYXRhc2V0Lm1lbnVPcGVuID0gb3Blbi5kYXRhc2V0LmhlYWRlclBhbmVsID09PSAnY29tcGFjdCcgPyAnY29tcGFjdCcgOiAnbWVnYSc7XHJcbiAgICAgIHRoaXMuc2hvdygpOyAvLyBsJ2hlYWRlciByZXN0YSB2aXNpYmlsZSBjb24gdW4gcGFubmVsbG8gYXBlcnRvXHJcbiAgICB9IGVsc2Uge1xyXG4gICAgICBkZWxldGUgdGhpcy5kYXRhc2V0Lm1lbnVPcGVuO1xyXG4gICAgICB0aGlzLm9wZW5lZEJ5SG92ZXIgPSBudWxsO1xyXG4gICAgfVxyXG4gICAgdGhpcy51cGRhdGVTb2xpZCgpO1xyXG4gIH1cclxuXHJcbiAgaGlkZVBhbmVscygpIHtcclxuICAgIHRoaXMub3BlblBhbmVsPy5oaWRlUG9wb3ZlcigpO1xyXG4gIH1cclxuXHJcbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gQXBlcnR1cmEgYWwgcGFzc2FnZ2lvIGRlbCBtb3VzZSAqL1xyXG5cclxuICBzZXR1cEhvdmVyKHNpZ25hbCkge1xyXG4gICAgaWYgKCF0aGlzLmhhc0F0dHJpYnV0ZSgnZGF0YS1ob3Zlci1vcGVuJykpIHJldHVybjtcclxuICAgIGNvbnN0IGlzTW91c2UgPSAoZXZlbnQpID0+IGV2ZW50LnBvaW50ZXJUeXBlID09PSAnbW91c2UnICYmIHRoaXMuZGVza3RvcFF1ZXJ5Lm1hdGNoZXM7XHJcblxyXG4gICAgdGhpcy50cmlnZ2Vycy5mb3JFYWNoKCh0cmlnZ2VyKSA9PiB7XHJcbiAgICAgIHRyaWdnZXIuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmVudGVyJywgKGV2ZW50KSA9PiBpc01vdXNlKGV2ZW50KSAmJiB0aGlzLmhvdmVyT3Blbih0cmlnZ2VyKSwgeyBzaWduYWwgfSk7XHJcbiAgICAgIHRyaWdnZXIuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgKGV2ZW50KSA9PiBpc01vdXNlKGV2ZW50KSAmJiB0aGlzLnNjaGVkdWxlQ2xvc2UoKSwgeyBzaWduYWwgfSk7XHJcbiAgICAgIHRyaWdnZXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZXZlbnQpID0+IHRoaXMub25UcmlnZ2VyQ2xpY2soZXZlbnQsIHRyaWdnZXIpLCB7IHNpZ25hbCB9KTtcclxuICAgIH0pO1xyXG4gICAgdGhpcy5wYW5lbHMuZm9yRWFjaCgocGFuZWwpID0+IHtcclxuICAgICAgcGFuZWwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmVudGVyJywgKGV2ZW50KSA9PiBpc01vdXNlKGV2ZW50KSAmJiBjbGVhclRpbWVvdXQodGhpcy5jbG9zZVRpbWVyKSwgeyBzaWduYWwgfSk7XHJcbiAgICAgIHBhbmVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsIChldmVudCkgPT4gaXNNb3VzZShldmVudCkgJiYgdGhpcy5zY2hlZHVsZUNsb3NlKCksIHsgc2lnbmFsIH0pO1xyXG4gICAgfSk7XHJcbiAgICAvLyBMZSBhbHRyZSB2b2NpIGRlbCBtZW51IGNoaXVkb25vIGlsIHBhbm5lbGxvIGFwZXJ0b1xyXG4gICAgdGhpcy5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1oZWFkZXItbmF2XSBhJykuZm9yRWFjaCgobGluaykgPT4ge1xyXG4gICAgICBsaW5rLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJlbnRlcicsIChldmVudCkgPT4gaXNNb3VzZShldmVudCkgJiYgdGhpcy5zY2hlZHVsZUNsb3NlKDgwKSwgeyBzaWduYWwgfSk7XHJcbiAgICB9KTtcclxuICB9XHJcblxyXG4gIGhvdmVyT3Blbih0cmlnZ2VyKSB7XHJcbiAgICBjbGVhclRpbWVvdXQodGhpcy5jbG9zZVRpbWVyKTtcclxuICAgIGNsZWFyVGltZW91dCh0aGlzLm9wZW5UaW1lcik7XHJcbiAgICBjb25zdCBwYW5lbCA9IHRoaXMucGFuZWxGb3IodHJpZ2dlcik7XHJcbiAgICBpZiAoIXBhbmVsIHx8IHBhbmVsLm1hdGNoZXMoJzpwb3BvdmVyLW9wZW4nKSkgcmV0dXJuO1xyXG4gICAgLy8gRGEgdW4gcGFubmVsbG8gYWxsJ2FsdHJvOiBzdWJpdG8sIHNlbnphIHJpdGFyZG9cclxuICAgIGNvbnN0IGRlbGF5ID0gdGhpcy5vcGVuUGFuZWwgPyAwIDogSE9WRVJfT1BFTl9ERUxBWTtcclxuICAgIHRoaXMub3BlblRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XHJcbiAgICAgIGlmIChwYW5lbC5tYXRjaGVzKCc6cG9wb3Zlci1vcGVuJykpIHJldHVybjtcclxuICAgICAgdGhpcy5vcGVuZWRCeUhvdmVyID0gcGFuZWw7XHJcbiAgICAgIHBhbmVsLnNob3dQb3BvdmVyKHsgc291cmNlOiB0cmlnZ2VyIH0pO1xyXG4gICAgfSwgZGVsYXkpO1xyXG4gIH1cclxuXHJcbiAgc2NoZWR1bGVDbG9zZShkZWxheSA9IEhPVkVSX0NMT1NFX0RFTEFZKSB7XHJcbiAgICBjbGVhclRpbWVvdXQodGhpcy5vcGVuVGltZXIpO1xyXG4gICAgY2xlYXJUaW1lb3V0KHRoaXMuY2xvc2VUaW1lcik7XHJcbiAgICB0aGlzLmNsb3NlVGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcclxuICAgICAgY29uc3Qgb3BlbiA9IHRoaXMub3BlblBhbmVsO1xyXG4gICAgICAvLyBTaSBjaGl1ZGUgZGEgc29sbyBzb2xvIGlsIHBhbm5lbGxvIGFwZXJ0byBkYWwgcGFzc2FnZ2lvIGRlbCBtb3VzZTogcXVlbGxpIGFwZXJ0aSBjb24gY2xpYywgdG9jY28gb1xyXG4gICAgICAvLyB0YXN0aWVyYSAoZSBpIHNlbGV0dG9yaSBkaSBwYWVzZS9saW5ndWEpIHJlc3Rhbm8gZmluY2jDqSBsJ3V0ZW50ZSBub24gbGkgY2hpdWRlLiBNYWkgY29uIGlsIGZvY3VzIGRlbnRyby5cclxuICAgICAgaWYgKG9wZW4gJiYgb3BlbiA9PT0gdGhpcy5vcGVuZWRCeUhvdmVyICYmICFvcGVuLmNvbnRhaW5zKGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQpKSBvcGVuLmhpZGVQb3BvdmVyKCk7XHJcbiAgICB9LCBkZWxheSk7XHJcbiAgfVxyXG5cclxuICAvKiogQ2xpYyBzdSB1bmEgdm9jZSBnacOgIGFwZXJ0YSBkYWwgcGFzc2FnZ2lvIGRlbCBtb3VzZTogcmVzdGEgYXBlcnRhIChzZW56YSwgaWwgY2xpYyBsYSByaWNoaXVkZXJlYmJlKS4gKi9cclxuICBvblRyaWdnZXJDbGljayhldmVudCwgdHJpZ2dlcikge1xyXG4gICAgY2xlYXJUaW1lb3V0KHRoaXMub3BlblRpbWVyKTtcclxuICAgIGNvbnN0IHBhbmVsID0gdGhpcy5wYW5lbEZvcih0cmlnZ2VyKTtcclxuICAgIGlmIChwYW5lbCAmJiBwYW5lbCA9PT0gdGhpcy5vcGVuZWRCeUhvdmVyICYmIHBhbmVsLm1hdGNoZXMoJzpwb3BvdmVyLW9wZW4nKSkge1xyXG4gICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xyXG4gICAgICB0aGlzLm9wZW5lZEJ5SG92ZXIgPSBudWxsO1xyXG4gICAgfVxyXG4gIH1cclxuXHJcbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBFdmlkZW56aWF6aW9uZSBkZWwgbWVudSAqL1xyXG5cclxuICBzZXR1cEhpZ2hsaWdodChzaWduYWwpIHtcclxuICAgIGNvbnN0IGxpc3QgPSB0aGlzLmhpZ2hsaWdodD8ucGFyZW50RWxlbWVudDtcclxuICAgIGlmICghbGlzdCkgcmV0dXJuO1xyXG4gICAgbGlzdC5xdWVyeVNlbGVjdG9yQWxsKCc6c2NvcGUgPiBsaSA+IDppcyhhLCBidXR0b24pJykuZm9yRWFjaCgoaXRlbSkgPT4ge1xyXG4gICAgICBpdGVtLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJlbnRlcicsICgpID0+IHRoaXMubW92ZUhpZ2hsaWdodChpdGVtKSwgeyBzaWduYWwgfSk7XHJcbiAgICAgIGl0ZW0uYWRkRXZlbnRMaXN0ZW5lcignZm9jdXMnLCAoKSA9PiB0aGlzLm1vdmVIaWdobGlnaHQoaXRlbSksIHsgc2lnbmFsIH0pO1xyXG4gICAgfSk7XHJcbiAgICBsaXN0LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJlbnRlcicsICgpID0+ICh0aGlzLnBvaW50ZXJJbk5hdiA9IHRydWUpLCB7IHNpZ25hbCB9KTtcclxuICAgIGxpc3QuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgKCkgPT4ge1xyXG4gICAgICB0aGlzLnBvaW50ZXJJbk5hdiA9IGZhbHNlO1xyXG4gICAgICBjb25zdCBvcGVuID0gdGhpcy5vcGVuUGFuZWw7XHJcbiAgICAgIHRoaXMubW92ZUhpZ2hsaWdodChvcGVuICYmIHRoaXMudHJpZ2dlckZvcihvcGVuKSk7XHJcbiAgICB9LCB7IHNpZ25hbCB9KTtcclxuICAgIGxpc3QuYWRkRXZlbnRMaXN0ZW5lcignZm9jdXNvdXQnLCAoZXZlbnQpID0+IHtcclxuICAgICAgaWYgKCFsaXN0LmNvbnRhaW5zKGV2ZW50LnJlbGF0ZWRUYXJnZXQpICYmICF0aGlzLm9wZW5QYW5lbCkgdGhpcy5tb3ZlSGlnaGxpZ2h0KG51bGwpO1xyXG4gICAgfSwgeyBzaWduYWwgfSk7XHJcbiAgfVxyXG5cclxuICBtb3ZlSGlnaGxpZ2h0KHRhcmdldCkge1xyXG4gICAgY29uc3QgaGlnaGxpZ2h0ID0gdGhpcy5oaWdobGlnaHQ7XHJcbiAgICBpZiAoIWhpZ2hsaWdodCkgcmV0dXJuO1xyXG4gICAgaWYgKCF0YXJnZXQpIHtcclxuICAgICAgaGlnaGxpZ2h0LnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS12aXNpYmxlJyk7XHJcbiAgICAgIHJldHVybjtcclxuICAgIH1cclxuICAgIGNvbnN0IGxpc3QgPSBoaWdobGlnaHQucGFyZW50RWxlbWVudC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcclxuICAgIGNvbnN0IHJlY3QgPSB0YXJnZXQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XHJcbiAgICAvLyBQcmltYSBjb21wYXJzYTogYXBwYXJlIHN1bGxhIHZvY2UsIHNlbnphIHNjb3JyZXJlIGRhbGxhIHBvc2l6aW9uZSBwcmVjZWRlbnRlXHJcbiAgICBjb25zdCBhcHBlYXJpbmcgPSAhaGlnaGxpZ2h0Lmhhc0F0dHJpYnV0ZSgnZGF0YS12aXNpYmxlJyk7XHJcbiAgICBpZiAoYXBwZWFyaW5nKSBoaWdobGlnaHQuc3R5bGUudHJhbnNpdGlvblByb3BlcnR5ID0gJ29wYWNpdHknO1xyXG4gICAgaGlnaGxpZ2h0LnN0eWxlLnNldFByb3BlcnR5KCctLWhpZ2hsaWdodC14JywgYCR7cmVjdC5sZWZ0IC0gbGlzdC5sZWZ0fXB4YCk7XHJcbiAgICBoaWdobGlnaHQuc3R5bGUuc2V0UHJvcGVydHkoJy0taGlnaGxpZ2h0LXknLCBgJHtyZWN0LnRvcCAtIGxpc3QudG9wfXB4YCk7XHJcbiAgICBoaWdobGlnaHQuc3R5bGUuc2V0UHJvcGVydHkoJy0taGlnaGxpZ2h0LXcnLCBgJHtyZWN0LndpZHRofXB4YCk7XHJcbiAgICBoaWdobGlnaHQuc3R5bGUuc2V0UHJvcGVydHkoJy0taGlnaGxpZ2h0LWgnLCBgJHtyZWN0LmhlaWdodH1weGApO1xyXG4gICAgaGlnaGxpZ2h0LnNldEF0dHJpYnV0ZSgnZGF0YS12aXNpYmxlJywgJycpO1xyXG4gICAgaWYgKGFwcGVhcmluZykgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IGhpZ2hsaWdodC5zdHlsZS5yZW1vdmVQcm9wZXJ0eSgndHJhbnNpdGlvbi1wcm9wZXJ0eScpKTtcclxuICB9XHJcblxyXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIFJpY2VyY2EgKi9cclxuXHJcbiAgLyoqXHJcbiAgICogUmljZXJjYSBwcmVkaXR0aXZhIChmcm9udGVuZC9zY3JpcHRzL3ByZWRpY3RpdmUtc2VhcmNoLmpzKTogaWwgbW9kdWxvIHNpIHNjYXJpY2EgYWxsJ2ludGVuemlvbmUgZGkgY2VyY2FyZVxyXG4gICAqIChwdW50YXRvcmUsIGZvY3VzIG8gcHJlc3Npb25lIHN1bGwnaWNvbmEpIG8gYWxsJ2FwZXJ0dXJhIGRlbCBwYW5uZWxsbywgbm9uIGFsIGNhcmljYW1lbnRvIGRlbGxhIHBhZ2luYS5cclxuICAgKi9cclxuICBzZXR1cFNlYXJjaChzaWduYWwpIHtcclxuICAgIGNvbnN0IHBhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ0hlYWRlclNlYXJjaCcpO1xyXG4gICAgaWYgKCFwYW5lbD8ucXVlcnlTZWxlY3RvcigncHJlZGljdGl2ZS1zZWFyY2hbZGF0YS11cmxdJykpIHJldHVybjtcclxuICAgIGNvbnN0IGxvYWQgPSAoKSA9PiB7XHJcbiAgICAgIHRoaXMuc2VhcmNoTW9kdWxlID8/PSBpbXBvcnQoJy4vcHJlZGljdGl2ZS1zZWFyY2guanMnKTtcclxuICAgIH07XHJcbiAgICB0aGlzLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLXNlYXJjaC10cmlnZ2VyXScpLmZvckVhY2goKHRyaWdnZXIpID0+IHtcclxuICAgICAgZm9yIChjb25zdCB0eXBlIG9mIFsncG9pbnRlcmVudGVyJywgJ2ZvY3VzJywgJ3BvaW50ZXJkb3duJ10pIHRyaWdnZXIuYWRkRXZlbnRMaXN0ZW5lcih0eXBlLCBsb2FkLCB7IHNpZ25hbCwgb25jZTogdHJ1ZSB9KTtcclxuICAgIH0pO1xyXG4gICAgcGFuZWwuYWRkRXZlbnRMaXN0ZW5lcignYmVmb3JldG9nZ2xlJywgbG9hZCwgeyBzaWduYWwsIG9uY2U6IHRydWUgfSk7XHJcbiAgfVxyXG5cclxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gUGFlc2UgZSBsaW5ndWEgKGZpbHRybykgKi9cclxuXHJcbiAgLyoqIEVsZW5jbyBkZWkgcGFlc2kgbHVuZ286IGZpbHRybyBwZXIgbm9tZSBvIGNvZGljZSBJU08gKGRhdGEtbmFtZSksIHNlcGFyYXRvcmUgZGVpIHBpw7kgdXNhdGkgbmFzY29zdG8gZmlsdHJhbmRvLiAqL1xyXG4gIHNldHVwTG9jYWxpemF0aW9uRmlsdGVyKHNpZ25hbCkge1xyXG4gICAgY29uc3QgaW5wdXQgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWxvY2FsaXphdGlvbi1maWx0ZXJdJyk7XHJcbiAgICBjb25zdCBsaXN0ID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1sb2NhbGl6YXRpb24tbGlzdF0nKTtcclxuICAgIGlmICghaW5wdXQgfHwgIWxpc3QpIHJldHVybjtcclxuICAgIGNvbnN0IGl0ZW1zID0gQXJyYXkuZnJvbShsaXN0LnF1ZXJ5U2VsZWN0b3JBbGwoJ2xpW2RhdGEtbmFtZV0nKSk7XHJcbiAgICBjb25zdCBzZXBhcmF0b3IgPSBsaXN0LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWxvY2FsaXphdGlvbi1zZXBhcmF0b3JdJyk7XHJcbiAgICBjb25zdCBlbXB0eSA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtbG9jYWxpemF0aW9uLWVtcHR5XScpO1xyXG5cclxuICAgIGlucHV0LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xyXG4gICAgICBjb25zdCBxdWVyeSA9IGlucHV0LnZhbHVlLnRyaW0oKS50b0xvd2VyQ2FzZSgpO1xyXG4gICAgICBsZXQgdmlzaWJsZSA9IDA7XHJcbiAgICAgIGl0ZW1zLmZvckVhY2goKGl0ZW0pID0+IHtcclxuICAgICAgICBjb25zdCBtYXRjaCA9ICFxdWVyeSB8fCBpdGVtLmRhdGFzZXQubmFtZS5pbmNsdWRlcyhxdWVyeSk7XHJcbiAgICAgICAgaXRlbS5oaWRkZW4gPSAhbWF0Y2g7XHJcbiAgICAgICAgaWYgKG1hdGNoKSB2aXNpYmxlKys7XHJcbiAgICAgIH0pO1xyXG4gICAgICBpZiAoc2VwYXJhdG9yKSBzZXBhcmF0b3IuaGlkZGVuID0gQm9vbGVhbihxdWVyeSk7XHJcbiAgICAgIGVtcHR5Py5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCB2aXNpYmxlID4gMCk7XHJcbiAgICB9LCB7IHNpZ25hbCB9KTtcclxuICAgIC8vIEludmlvIG5lbCBjYW1wbzogc2NlZ2xpZSBpbCBwcmltbyBwYWVzZSB2aXNpYmlsZSBpbnZlY2UgZGkgaW52aWFyZSBpbCBmb3JtIHZ1b3RvXHJcbiAgICBpbnB1dC5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGV2ZW50KSA9PiB7XHJcbiAgICAgIGlmIChldmVudC5rZXkgIT09ICdFbnRlcicpIHJldHVybjtcclxuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcclxuICAgICAgaXRlbXMuZmluZCgoaXRlbSkgPT4gIWl0ZW0uaGlkZGVuKT8ucXVlcnlTZWxlY3RvcignYnV0dG9uJyk/LmNsaWNrKCk7XHJcbiAgICB9LCB7IHNpZ25hbCB9KTtcclxuICB9XHJcblxyXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBIZWFkZXIgdHJhc3BhcmVudGUgKi9cclxuXHJcbiAgLyoqXHJcbiAgICogTGEgdHJhc3BhcmVuemEgw6ggZGVjaXNhIGluIENTUyAodmFyaWFudGkgb3ZlcmxheTogaW4gdGhlbWUuY3NzKTogcXVpIHNvbG8gcXVhbmRvIHRvcm5hcmUgcGllbm9cclxuICAgKiAoZGF0YS1zb2xpZCk6IGhlcm8gZ2nDoCBwYXNzYXRhIHNvdHRvIGwnaGVhZGVyLCBtZW51IG8gY2Fzc2V0dG8gYXBlcnRpLCBmb2N1cyBkYSB0YXN0aWVyYSBuZWxsJ2hlYWRlci5cclxuICAgKi9cclxuICBzZXR1cE92ZXJsYXkoc2lnbmFsKSB7XHJcbiAgICBpZiAoIXRoaXMuaGFzQXR0cmlidXRlKCdkYXRhLXRyYW5zcGFyZW50JykpIHJldHVybjtcclxuICAgIHRoaXMub3ZlcmxheVRhcmdldCA9IG51bGw7IC8vIGEgb2duaSBjb25uZXNzaW9uZTogbCdvYnNlcnZlciBkZWxsYSBoZXJvIHZhIHJpY3JlYXRvIChkaXNjb25uZWN0ZWRDYWxsYmFjaylcclxuICAgIHRoaXMuZmluZE92ZXJsYXlUYXJnZXQoKTtcclxuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignZm9jdXNpbicsICgpID0+IHRoaXMudXBkYXRlU29saWQoKSwgeyBzaWduYWwgfSk7XHJcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2ZvY3Vzb3V0JywgKCkgPT4gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMudXBkYXRlU29saWQoKSksIHsgc2lnbmFsIH0pO1xyXG4gICAgLy8gVGhlbWUgZWRpdG9yOiBsYSBoZXJvIHB1w7IgZXNzZXJlIGFnZ2l1bnRhLCBzcG9zdGF0YSBvIHJpY2FyaWNhdGFcclxuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3Nob3BpZnk6c2VjdGlvbjpsb2FkJywgKCkgPT4gKHRoaXMuZmluZE92ZXJsYXlUYXJnZXQoKSwgdGhpcy51cGRhdGVTb2xpZCgpKSwgeyBzaWduYWwgfSk7XHJcbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdzaG9waWZ5OnNlY3Rpb246cmVvcmRlcicsICgpID0+ICh0aGlzLmZpbmRPdmVybGF5VGFyZ2V0KCksIHRoaXMudXBkYXRlU29saWQoKSksIHsgc2lnbmFsIH0pO1xyXG4gICAgdGhpcy51cGRhdGVTb2xpZCgpO1xyXG4gIH1cclxuXHJcbiAgZmluZE92ZXJsYXlUYXJnZXQoKSB7XHJcbiAgICBjb25zdCB0YXJnZXQgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKCdtYWluID4gLnNob3BpZnktc2VjdGlvbjpmaXJzdC1jaGlsZCBbZGF0YS1oZWFkZXItb3ZlcmxheV0nKTtcclxuICAgIGlmICh0YXJnZXQgPT09IHRoaXMub3ZlcmxheVRhcmdldCkgcmV0dXJuO1xyXG4gICAgLy8gU2VuemEgaGVybyBsJ2hlYWRlciDDqCBwaWVubzsgY29uIHVuYSBoZXJvIG51b3ZhIHNpIHBhcnRlIGRhbGwnaGVhZGVyIHNvcHJhIGRpIGVzc2EgKHBhZ2luYSBpbiBjaW1hKSwgZmluY2jDqVxyXG4gICAgLy8gbCdvYnNlcnZlciBub24gZGljZSBkb3ZlIHNpIHRyb3ZhLiBVbmEgaGVybyByaWNhcmljYXRhIGFsIHN1byBwb3N0byB0aWVuZSBsbyBzdGF0byBkaSBwcmltYS5cclxuICAgIGlmICghdGFyZ2V0KSB0aGlzLm92ZXJsYXlQYXNzZWQgPSB0cnVlO1xyXG4gICAgZWxzZSBpZiAoIXRoaXMub3ZlcmxheVRhcmdldCkgdGhpcy5vdmVybGF5UGFzc2VkID0gZmFsc2U7XHJcbiAgICB0aGlzLm92ZXJsYXlUYXJnZXQgPSB0YXJnZXQ7XHJcbiAgICB0aGlzLm9ic2VydmVPdmVybGF5KCk7XHJcbiAgfVxyXG5cclxuICAvKipcclxuICAgKiBIZXJvIHBhc3NhdGEgc290dG8gbCdoZWFkZXIgPSBub24gaW50ZXJzZWNhIHBpw7kgbCdhcmVhIGRlbGxhIGZpbmVzdHJhIHNvdHRvIGwnaGVhZGVyLiBJbnRlcnNlY3Rpb25PYnNlcnZlclxyXG4gICAqIGludmVjZSBkaSBnZXRCb3VuZGluZ0NsaWVudFJlY3QgYSBvZ25pIHNjcm9sbCBlIGFsbCdhdnZpbyAoY2hlIGZvcnphdmEgaWwgcHJpbW8gbGF5b3V0IGRlbGxhIHBhZ2luYSkuIE1hcmdpbmVcclxuICAgKiBzdXBlcmlvcmUgbmVnYXRpdm8gcGFyaSBhbGwnYWx0ZXp6YSBkaSA8c2l0ZS1oZWFkZXI+LCBxdWluZGkgbCdvYnNlcnZlciBzaSByaWNyZWEgcXVhbmRvIGNhbWJpYSAob25SZXNpemUpO1xyXG4gICAqIHByaW1hIGRlbGxhIHByaW1hIG1pc3VyYSByZXN0YSBsbyBzdGF0byBpbml6aWFsZS4gYHJvb3Q6IGRvY3VtZW50YDogZGVudHJvIGwnaWZyYW1lIGRlbCB0aGVtZSBlZGl0b3IgbGEgcmFkaWNlXHJcbiAgICogaW1wbGljaXRhIHNhcmViYmUgbGEgZmluZXN0cmEgZGVsbCdlZGl0b3IsIGRvdmUgcm9vdE1hcmdpbiBub24gdmFsZS5cclxuICAgKi9cclxuICBvYnNlcnZlT3ZlcmxheSgpIHtcclxuICAgIHRoaXMub3ZlcmxheU9ic2VydmVyPy5kaXNjb25uZWN0KCk7XHJcbiAgICB0aGlzLm92ZXJsYXlPYnNlcnZlciA9IG51bGw7XHJcbiAgICBjb25zdCB0YXJnZXQgPSB0aGlzLm92ZXJsYXlUYXJnZXQ7XHJcbiAgICBpZiAoIXRhcmdldCB8fCB0aGlzLm93bkhlaWdodCA9PT0gdW5kZWZpbmVkKSByZXR1cm47XHJcbiAgICB0aGlzLm92ZXJsYXlIZWlnaHQgPSB0aGlzLm93bkhlaWdodDtcclxuICAgIHRoaXMub3ZlcmxheU9ic2VydmVyID0gbmV3IEludGVyc2VjdGlvbk9ic2VydmVyKFxyXG4gICAgICAoZW50cmllcykgPT4ge1xyXG4gICAgICAgIHRoaXMub3ZlcmxheVBhc3NlZCA9ICFlbnRyaWVzW2VudHJpZXMubGVuZ3RoIC0gMV0uaXNJbnRlcnNlY3Rpbmc7XHJcbiAgICAgICAgdGhpcy51cGRhdGVTb2xpZCgpO1xyXG4gICAgICB9LFxyXG4gICAgICB7IHJvb3Q6IGRvY3VtZW50LCByb290TWFyZ2luOiBgLSR7dGhpcy5vdmVybGF5SGVpZ2h0fXB4IDBweCAwcHggMHB4YCB9LFxyXG4gICAgKTtcclxuICAgIHRoaXMub3ZlcmxheU9ic2VydmVyLm9ic2VydmUodGFyZ2V0KTtcclxuICB9XHJcblxyXG4gIHVwZGF0ZVNvbGlkKCkge1xyXG4gICAgaWYgKCF0aGlzLmhhc0F0dHJpYnV0ZSgnZGF0YS10cmFuc3BhcmVudCcpKSByZXR1cm47XHJcbiAgICBjb25zdCBwYXNzZWQgPSB0aGlzLm92ZXJsYXlUYXJnZXQ/LmlzQ29ubmVjdGVkID8gdGhpcy5vdmVybGF5UGFzc2VkIDogdHJ1ZTtcclxuICAgIGNvbnN0IHNvbGlkID0gcGFzc2VkIHx8IEJvb2xlYW4odGhpcy5vcGVuUGFuZWwpIHx8IEJvb2xlYW4odGhpcy5kcmF3ZXI/Lm9wZW4pIHx8IHRoaXMubWF0Y2hlcygnOmhhcyg6Zm9jdXMtdmlzaWJsZSknKTtcclxuICAgIHRoaXMudG9nZ2xlQXR0cmlidXRlKCdkYXRhLXNvbGlkJywgc29saWQpO1xyXG4gIH1cclxuXHJcbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBNZW51IG1vYmlsZSAqL1xyXG5cclxuICBvbktleWRvd24oZXZlbnQpIHtcclxuICAgIC8vIFNvdHRvIGkgOTkwcHggcGFubmVsbGkgZSBjYXNzZXR0byBjb3Byb25vIGxhIHBhZ2luYTogVGFiIGdpcmEgZGVudHJvIHF1ZWxsbyBpbiBwcmltbyBwaWFubyAoaWwgcGFubmVsbG9cclxuICAgIC8vIGFwZXJ0bywgYWx0cmltZW50aSBpbCBjYXNzZXR0bykuIERhIDk5MHB4IHRlbmRpbmUgZSBtZWdhIG1lbnUgcmVzdGFubyBub24gbW9kYWxpLlxyXG4gICAgaWYgKGV2ZW50LmtleSA9PT0gJ1RhYicgJiYgIXRoaXMuZGVza3RvcFF1ZXJ5Lm1hdGNoZXMpIHtcclxuICAgICAgd3JhcEZvY3VzKGV2ZW50LCB0aGlzLm9wZW5QYW5lbCA/PyAodGhpcy5kcmF3ZXI/Lm9wZW4gPyB0aGlzLmRyYXdlciA6IG51bGwpKTtcclxuICAgICAgcmV0dXJuO1xyXG4gICAgfVxyXG4gICAgaWYgKGV2ZW50LmtleSAhPT0gJ0VzY2FwZScgfHwgIXRoaXMuZHJhd2VyPy5vcGVuIHx8IHRoaXMub3BlblBhbmVsKSByZXR1cm47XHJcbiAgICB0aGlzLmRyYXdlci5vcGVuID0gZmFsc2U7XHJcbiAgICB0aGlzLmRyYXdlci5xdWVyeVNlbGVjdG9yKCdzdW1tYXJ5Jyk/LmZvY3VzKCk7XHJcbiAgfVxyXG5cclxuICBvbkRyYXdlclRvZ2dsZSgpIHtcclxuICAgIGNvbnN0IG9wZW4gPSB0aGlzLmRyYXdlci5vcGVuO1xyXG4gICAgaWYgKG9wZW4pIHtcclxuICAgICAgLy8gSWwgY2Fzc2V0dG8gYXJyaXZhIGFsIGZvbmRvIGRlbGxvIHNjaGVybW8gcGFydGVuZG8gZGFsIGJvcmRvIGRlbGwnaGVhZGVyLCBjaGUgY29uIGxhIGJhcnJhIGFubnVuY2kgaW4gdmlzdGFcclxuICAgICAgLy8gw6ggcGnDuSBpbiBiYXNzbyBkZWxsYSBzb2xhIGFsdGV6emEgZGVsbCdoZWFkZXIgKGxvIHNjcm9sbCDDqCBibG9jY2F0byBmaW5jaMOpIHJlc3RhIGFwZXJ0bylcclxuICAgICAgdGhpcy53cml0ZUhlYWRlckJvdHRvbSh0aGlzLm1lYXN1cmVIZWFkZXJCb3R0b20oKSk7XHJcbiAgICAgIHRoaXMuc2hvdygpOyAvLyBsJ2hlYWRlciBkZXZlIHJlc3RhcmUgdmlzaWJpbGUgY29uIGlsIG1lbnUgYXBlcnRvXHJcbiAgICB9XHJcbiAgICBlbHNlIHRoaXMuaGlkZVBhbmVscygpOyAvLyBjaGl1ZGVuZG8gaWwgY2Fzc2V0dG8gc2kgY2hpdWRlIGFuY2hlIGlsIHNlY29uZG8gbGl2ZWxsb1xyXG4gICAgdGhpcy51cGRhdGVTb2xpZCgpO1xyXG4gIH1cclxuXHJcbiAgb25CcmVha3BvaW50Q2hhbmdlKCkge1xyXG4gICAgdGhpcy5oaWRlUGFuZWxzKCk7XHJcbiAgICBpZiAodGhpcy5kZXNrdG9wUXVlcnkubWF0Y2hlcyAmJiB0aGlzLmRyYXdlcj8ub3BlbikgdGhpcy5kcmF3ZXIub3BlbiA9IGZhbHNlO1xyXG4gIH1cclxuXHJcbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBIZWFkZXIgYSBzY29tcGFyc2EgKi9cclxuXHJcbiAgb25TY3JvbGwoKSB7XHJcbiAgICAvLyBMZXR0dXJlIHByaW1hIGRpIG9nbmkgc2NyaXR0dXJhIChwb3NpemlvbmUgZGkgc2Nyb2xsLCBwb2kgaWwgcGFubmVsbG8gYXBlcnRvKS4gTCdoZWFkZXIgdHJhc3BhcmVudGUgbm9uXHJcbiAgICAvLyBzaSBhZ2dpb3JuYSBxdWk6IGNpIHBlbnNhIGwnSW50ZXJzZWN0aW9uT2JzZXJ2ZXIgZGVsbGEgaGVybyAob2JzZXJ2ZU92ZXJsYXkpLlxyXG4gICAgY29uc3Qgb3BlbiA9IHRoaXMub3BlblBhbmVsO1xyXG4gICAgY29uc3Qgc2Nyb2xsVXAgPSB0aGlzLmRhdGFzZXQuc3RpY2t5ID09PSAnc2Nyb2xsLXVwJztcclxuICAgIGNvbnN0IHkgPSBzY3JvbGxVcCA/IHdpbmRvdy5zY3JvbGxZIDogMDtcclxuICAgIC8vIFVuIHBhbm5lbGxvIGFwZXJ0byBzZWd1ZSBpbCBib3JkbyBkZWxsJ2hlYWRlciAoaGVhZGVyIG5vbiBzdGlja3kgY2hlIGVzY2UgZGFsbG8gc2NoZXJtbylcclxuICAgIGlmIChvcGVuKSB0aGlzLnBvc2l0aW9uUGFuZWwob3Blbik7XHJcblxyXG4gICAgaWYgKCFzY3JvbGxVcCkgcmV0dXJuO1xyXG4gICAgaWYgKHRoaXMubGFzdFNjcm9sbFkgPT09IHVuZGVmaW5lZCkge1xyXG4gICAgICB0aGlzLmxhc3RTY3JvbGxZID0geTtcclxuICAgICAgcmV0dXJuO1xyXG4gICAgfVxyXG4gICAgY29uc3QgZGVsdGEgPSB5IC0gdGhpcy5sYXN0U2Nyb2xsWTtcclxuICAgIGlmIChNYXRoLmFicyhkZWx0YSkgPCBTQ1JPTExfVEhSRVNIT0xEKSByZXR1cm47XHJcbiAgICB0aGlzLmxhc3RTY3JvbGxZID0geTtcclxuXHJcbiAgICBjb25zdCBtZW51T3BlbiA9IHRoaXMuZHJhd2VyPy5vcGVuIHx8IG9wZW47XHJcbiAgICBpZiAoZGVsdGEgPiAwICYmIHkgPiAodGhpcy5vd25IZWlnaHQgPz8gdGhpcy5vZmZzZXRIZWlnaHQpICYmICFtZW51T3BlbikgdGhpcy5oaWRlKCk7XHJcbiAgICBlbHNlIGlmIChkZWx0YSA8IDApIHRoaXMuc2hvdygpO1xyXG4gIH1cclxuXHJcbiAgLy8gQXR0cmlidXRvIHNjcml0dG8gc29sbyBxdWFuZG8gY2FtYmlhOiBzY29ycmVuZG8sIGhpZGUoKSBhcnJpdmF2YSBhIG9nbmkgZm90b2dyYW1tYVxyXG4gIGhpZGUoKSB7XHJcbiAgICBpZiAoIXRoaXMuc2VjdGlvbi5oYXNBdHRyaWJ1dGUoJ2RhdGEtaGVhZGVyLWhpZGRlbicpKSB0aGlzLnNlY3Rpb24uc2V0QXR0cmlidXRlKCdkYXRhLWhlYWRlci1oaWRkZW4nLCAnJyk7XHJcbiAgfVxyXG5cclxuICBzaG93KCkge1xyXG4gICAgaWYgKHRoaXMuc2VjdGlvbi5oYXNBdHRyaWJ1dGUoJ2RhdGEtaGVhZGVyLWhpZGRlbicpKSB0aGlzLnNlY3Rpb24ucmVtb3ZlQXR0cmlidXRlKCdkYXRhLWhlYWRlci1oaWRkZW4nKTtcclxuICB9XHJcblxyXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gVGhlbWUgZWRpdG9yICovXHJcblxyXG4gIG9uQmxvY2tTZWxlY3QoZXZlbnQsIHNlbGVjdGVkKSB7XHJcbiAgICBjb25zdCBwYW5lbCA9IGV2ZW50LnRhcmdldC5jbG9zZXN0Py4oJ1tkYXRhLWhlYWRlci1wYW5lbF0nKTtcclxuICAgIGlmICghcGFuZWwgfHwgIXRoaXMuY29udGFpbnMocGFuZWwpKSByZXR1cm47XHJcbiAgICBpZiAoc2VsZWN0ZWQgJiYgIXBhbmVsLm1hdGNoZXMoJzpwb3BvdmVyLW9wZW4nKSkgcGFuZWwuc2hvd1BvcG92ZXIoKTtcclxuICAgIGVsc2UgaWYgKCFzZWxlY3RlZCAmJiBwYW5lbC5tYXRjaGVzKCc6cG9wb3Zlci1vcGVuJykpIHBhbmVsLmhpZGVQb3BvdmVyKCk7XHJcbiAgfVxyXG59XHJcblxyXG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgnc2l0ZS1oZWFkZXInKSkge1xyXG4gIGN1c3RvbUVsZW1lbnRzLmRlZmluZSgnc2l0ZS1oZWFkZXInLCBTaXRlSGVhZGVyKTtcclxufVxyXG4iLCIvKipcclxuICogU3RhdGkgZGkgY2FyaWNhbWVudG8gZ2xvYmFsaSAoQ1NTIGluIGZyb250ZW5kL3N0eWxlcy9sb2FkaW5nLmNzcykuXHJcbiAqXHJcbiAqIC0gSW1tYWdpbmk6IGRhdGEtbG9hZGVkIHN1IG9nbmkgPGltZz4gYXJyaXZhdGEgKGFuY2hlIGNvbiBlcnJvcmUpLCBwZXIgZmVybWFyZSBpbCByaWZsZXNzbyBkaSBgbWVkaWEtbG9hZGluZ2AuXHJcbiAqICAgYGxvYWRgIGVkIGBlcnJvcmAgbm9uIHJpc2FsZ29ubyBpbCBET00gbWEgc2kgY2F0dHVyYW5vOiB2YWxlIGFuY2hlIHBlciBsZSBpbW1hZ2luaSBpbnNlcml0ZSBpbiBzZWd1aXRvXHJcbiAqICAgKFNlY3Rpb24gUmVuZGVyaW5nLCBjYW1iaW8gdmFyaWFudGUsIHRoZW1lIGVkaXRvcikgc2VuemEgb3NzZXJ2YXJlIG51bGxhLlxyXG4gKiAtIE5hdmlnYXppb25lOiBiYXJyYSBpbiBhbHRvIHNlIGxhIHBhZ2luYSBudW92YSB0YXJkYSBwacO5IGRpIE5BVklHQVRJT05fREVMQVkuIE5hdmlnYXRpb24gQVBJOiBkb3ZlIG1hbmNhIChvIHNlIGlsXHJcbiAqICAgbWVyY2hhbnQgbGEgc3BlZ25lLCBJbXBvc3RhemlvbmkgdGVtYSDihpIgVHJhbnNpemlvbmkgdHJhIHBhZ2luZSkgbm9uIHNpIG1vc3RyYSBudWxsYSBlIGxhIG5hdmlnYXppb25lIMOoIHF1ZWxsYSBub3JtYWxlLlxyXG4gKi9cclxuXHJcbmNvbnN0IE5BVklHQVRJT05fREVMQVkgPSAyMDA7IC8vIG1zOiBzb3R0byBxdWVzdGEgc29nbGlhIHVuYSBiYXJyYSBzYXJlYmJlIHNvbG8gdW5vIHNmYXJmYWxsaW9cclxuY29uc3QgTkFWSUdBVElPTl9MSU1JVCA9IDE1MDAwOyAvLyBtczogcmlzcG9zdGEgc2VuemEgY2FtYmlvIHBhZ2luYSAoZXMuIDIwNCkgbyBuYXZpZ2F6aW9uZSBhbm51bGxhdGEgY29uIEVzY1xyXG5cclxuZnVuY3Rpb24gbWFya0ltYWdlKGV2ZW50KSB7XHJcbiAgaWYgKGV2ZW50LnRhcmdldCBpbnN0YW5jZW9mIEhUTUxJbWFnZUVsZW1lbnQpIGV2ZW50LnRhcmdldC5zZXRBdHRyaWJ1dGUoJ2RhdGEtbG9hZGVkJywgJycpO1xyXG59XHJcblxyXG5mdW5jdGlvbiBpbml0SW1hZ2VzKCkge1xyXG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2xvYWQnLCBtYXJrSW1hZ2UsIHRydWUpO1xyXG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2Vycm9yJywgbWFya0ltYWdlLCB0cnVlKTtcclxuICAvLyBHacOgIGFycml2YXRlIHByaW1hIGRpIHF1ZXN0byBzY3JpcHQgKMOoIHVuIG1vZHVsbzogcGFydGUgZG9wbyBpbCBwYXJzaW5nKVxyXG4gIGZvciAoY29uc3QgaW1hZ2Ugb2YgZG9jdW1lbnQuaW1hZ2VzKSB7XHJcbiAgICBpZiAoaW1hZ2UuY29tcGxldGUpIGltYWdlLnNldEF0dHJpYnV0ZSgnZGF0YS1sb2FkZWQnLCAnJyk7XHJcbiAgfVxyXG59XHJcblxyXG5mdW5jdGlvbiBpbml0TmF2aWdhdGlvblByb2dyZXNzKCkge1xyXG4gIGlmICghd2luZG93Lm5hdmlnYXRpb24gfHwgZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50LmRhdGFzZXQubmF2aWdhdGlvblByb2dyZXNzID09PSB1bmRlZmluZWQpIHJldHVybjtcclxuXHJcbiAgbGV0IGJhciA9IG51bGw7XHJcbiAgbGV0IHNob3dUaW1lciA9IDA7XHJcbiAgbGV0IGxpbWl0VGltZXIgPSAwO1xyXG5cclxuICBjb25zdCBoaWRlID0gKCkgPT4ge1xyXG4gICAgY2xlYXJUaW1lb3V0KHNob3dUaW1lcik7XHJcbiAgICBjbGVhclRpbWVvdXQobGltaXRUaW1lcik7XHJcbiAgICBpZiAoYmFyPy5tYXRjaGVzKCc6cG9wb3Zlci1vcGVuJykpIGJhci5oaWRlUG9wb3ZlcigpO1xyXG4gIH07XHJcbiAgY29uc3Qgc2hvdyA9ICgpID0+IHtcclxuICAgIGlmICghYmFyKSB7XHJcbiAgICAgIGJhciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xyXG4gICAgICBiYXIucG9wb3ZlciA9ICdtYW51YWwnO1xyXG4gICAgICBiYXIuc2V0QXR0cmlidXRlKCdhcmlhLWhpZGRlbicsICd0cnVlJyk7XHJcbiAgICAgIGJhci5jbGFzc05hbWUgPSAnbmF2aWdhdGlvbi1wcm9ncmVzcyc7XHJcbiAgICAgIGRvY3VtZW50LmJvZHkuYXBwZW5kKGJhcik7XHJcbiAgICB9XHJcbiAgICBiYXIuc2hvd1BvcG92ZXIoKTtcclxuICAgIGxpbWl0VGltZXIgPSBzZXRUaW1lb3V0KGhpZGUsIE5BVklHQVRJT05fTElNSVQpO1xyXG4gIH07XHJcblxyXG4gIHdpbmRvdy5uYXZpZ2F0aW9uLmFkZEV2ZW50TGlzdGVuZXIoJ25hdmlnYXRlJywgKHsgZGVzdGluYXRpb24sIGRvd25sb2FkUmVxdWVzdCB9KSA9PiB7XHJcbiAgICAvLyBTdGVzc2EgcGFnaW5hIChhbmNvcmUsIHJlcGxhY2VTdGF0ZSBkaSBmaWx0cmkgZSB2YXJpYW50aSksIGRvd25sb2FkLCBtYWlsdG86IGUgdGVsOiBub24gY2FyaWNhbm8gdW5hIHBhZ2luYVxyXG4gICAgaWYgKGRlc3RpbmF0aW9uLnNhbWVEb2N1bWVudCB8fCBkb3dubG9hZFJlcXVlc3QgIT09IG51bGwgfHwgIWRlc3RpbmF0aW9uLnVybC5zdGFydHNXaXRoKCdodHRwJykpIHJldHVybjtcclxuICAgIGhpZGUoKTtcclxuICAgIHNob3dUaW1lciA9IHNldFRpbWVvdXQoc2hvdywgTkFWSUdBVElPTl9ERUxBWSk7XHJcbiAgfSk7XHJcblxyXG4gIC8vIHBhZ2Vzd2FwOiBwcmltYSBkZWxsJ3VsdGltbyBmb3RvZ3JhbW1hIGRlbGxhIHBhZ2luYSwgY29zw6wgbGEgYmFycmEgbm9uIGZpbmlzY2UgbmVsbGEgXCJmb3RvXCIgZGVsbGEgdHJhbnNpemlvbmVcclxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncGFnZXN3YXAnLCBoaWRlKTtcclxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCBoaWRlKTtcclxuICB3aW5kb3cubmF2aWdhdGlvbi5hZGRFdmVudExpc3RlbmVyKCduYXZpZ2F0ZWVycm9yJywgaGlkZSk7XHJcbn1cclxuXHJcbmV4cG9ydCBmdW5jdGlvbiBpbml0TG9hZGluZ1N0YXRlcygpIHtcclxuICBpbml0SW1hZ2VzKCk7XHJcbiAgaW5pdE5hdmlnYXRpb25Qcm9ncmVzcygpO1xyXG59XHJcbiIsIi8qKlxyXG4gKiBMYXJnaGV6emEgZGVsbGEgYmFycmEgZGkgc2NvcnJpbWVudG8gZGVsbGEgcGFnaW5hIGluIC0tc2Nyb2xsYmFyLXdpZHRoIHN1IDxodG1sPiwgdXNhdGEgcGVyIGNvbXBlbnNhcm5lIGxhXHJcbiAqIHNjb21wYXJzYSBxdWFuZG8gdW4gcGFubmVsbG8gYmxvY2NhIGxvIHNjcm9sbCAoZnJvbnRlbmQvc3R5bGVzL3Njcm9sbC1sb2NrLmNzcykuIFZhbGUgMCBjb24gbGUgYmFycmUgc292cmFwcG9zdGVcclxuICogKHRvdWNoLCBtYWNPUykgZSBuZWxsZSBwYWdpbmUgY2hlIG5vbiBzY29ycm9uby5cclxuICpcclxuICogUmVzaXplT2JzZXJ2ZXI6IGxhIG1pc3VyYSBhcnJpdmEgZG9wbyBpbCBsYXlvdXQsIHNlbnphIGZvcnphcmxvIGFsbCdhdnZpbywgZSBzaSByaXBldGUgcXVhbmRvIGNhbWJpYW5vIGZpbmVzdHJhLFxyXG4gKiB6b29tIG8gYWx0ZXp6YSBkZWxsYSBwYWdpbmEuIEEgcGFnaW5hIGJsb2NjYXRhIGxhIGJhcnJhIG5vbiBjJ8OoOiByZXN0YSB2YWxpZGEgbCd1bHRpbWEgbWlzdXJhLlxyXG4gKlxyXG4gKiBMYXlvdXQ6IG5lbGxhIGNhbGxiYWNrIHByaW1hIHR1dHRlIGxlIGxldHR1cmUsIHBvaSBhbCBwacO5IHVuYSBzY3JpdHR1cmEsIGUgc29sbyBzZSBpbCB2YWxvcmUgY2FtYmlhIChjb24gbGUgYmFycmVcclxuICogc292cmFwcG9zdGUsIGNvbWUgc3VpIHRlbGVmb25pLCBub24gc2kgc2NyaXZlIG1haTogMHB4IMOoIGdpw6AgaWwgcmlwaWVnbyBkZWwgQ1NTKS4gTCdvYnNlcnZlciB2YSBjcmVhdG8gcHJpbWEgZGlcclxuICogcXVlbGxvIGRpIHNjcm9sbC1yZWdpb25zLmpzIChvcmRpbmUgZGVsbGUgY2hpYW1hdGUgaW4gdGhlbWUuanMpLlxyXG4gKlxyXG4gKiBMYSBwcm9wcmlldMOgIMOoIHJlZ2lzdHJhdGEgbm9uIGVyZWRpdGF0YSBjb24gQHByb3BlcnR5IGluIHNjcm9sbC1sb2NrLmNzcyAobGV0dG8gcHJpbWEgZGVsIHByaW1vIGNhbGNvbG8gZGVnbGlcclxuICogc3RpbGkpOiBsYSBzY3JpdHR1cmEgcmljYWxjb2xhIGlsIHNvbG8gPGh0bWw+LiBFcmVkaXRhdGEsIHJpY2FsY29sYXZhIHR1dHRhIGxhIHBhZ2luYSAoOTEgbXMgY29uIENQVSA0eCBuZWxsYVxyXG4gKiB0cmFjY2lhIGRlbCAyMDI2LTExLTE2KS4gTmllbnRlIENTUy5yZWdpc3RlclByb3BlcnR5IGRhIHF1aTogcmVnaXN0cmFyZSB1bmEgcHJvcHJpZXTDoCBhIHBhZ2luYSBnacOgIHN0aWxpenphdGFcclxuICogc2VnbmEgcGVyIGlsIHJpY2FsY29sbyBsbyBzdGlsZSBkaSB0dXR0aSBnbGkgZWxlbWVudGkuIFZhIGxldHRhIHNvbG8gc3UgPGh0bWw+OiBpIGZpZ2xpIHZlZG9ubyBpbCB2YWxvcmUgaW5pemlhbGUuXHJcbiAqL1xyXG5cclxuZXhwb3J0IGZ1bmN0aW9uIGluaXRTY3JvbGxiYXJXaWR0aCgpIHtcclxuICBjb25zdCByb290ID0gZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50O1xyXG4gIG5ldyBSZXNpemVPYnNlcnZlcigoKSA9PiB7XHJcbiAgICAvLyBMZXR0dXJlXHJcbiAgICBpZiAoZ2V0Q29tcHV0ZWRTdHlsZShyb290KS5vdmVyZmxvd1kgPT09ICdoaWRkZW4nKSByZXR1cm47XHJcbiAgICBjb25zdCB3aWR0aCA9IGAke3dpbmRvdy5pbm5lcldpZHRoIC0gcm9vdC5jbGllbnRXaWR0aH1weGA7XHJcbiAgICBjb25zdCBjdXJyZW50ID0gcm9vdC5zdHlsZS5nZXRQcm9wZXJ0eVZhbHVlKCctLXNjcm9sbGJhci13aWR0aCcpIHx8ICcwcHgnO1xyXG4gICAgLy8gU2NyaXR0dXJhXHJcbiAgICBpZiAoY3VycmVudCAhPT0gd2lkdGgpIHJvb3Quc3R5bGUuc2V0UHJvcGVydHkoJy0tc2Nyb2xsYmFyLXdpZHRoJywgd2lkdGgpO1xyXG4gIH0pLm9ic2VydmUocm9vdCk7XHJcbn1cclxuIiwiLyoqXHJcbiAqIFRvb2x0aXAgZGVsIHRlbWEgKHV0aWxpdHkgYHRvb2x0aXBgLCBmcm9udGVuZC9zdHlsZXMvY29tcG9uZW50cy5jc3MpOiB0dXR0byBDU1MgdHJhbm5lIEVzYywgY2hlIGxpIG5hc2NvbmRlIGZpbmNow6kgaWxcclxuICogcHVudGF0b3JlIG8gaWwgZm9jdXMgbm9uIHNpIHNwb3N0YW5vIGFsdHJvdmUgKFdDQUcgMS40LjEzKS4gRXNjIG5vbiB2aWVuZSBmZXJtYXRvOiBjaGl1ZGUgYW5jaGUgZGlhbG9nIGUgcG9wb3Zlci5cclxuICovXHJcbmV4cG9ydCBmdW5jdGlvbiBpbml0VG9vbHRpcHMoKSB7XHJcbiAgY29uc3Qgcm9vdCA9IGRvY3VtZW50LmRvY3VtZW50RWxlbWVudDtcclxuICBjb25zdCByZXN0b3JlID0gKCkgPT4gcm9vdC5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtdG9vbHRpcHMtZGlzbWlzc2VkJyk7XHJcblxyXG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZXZlbnQpID0+IHtcclxuICAgIGlmIChldmVudC5rZXkgIT09ICdFc2NhcGUnKSByZXR1cm47XHJcbiAgICByb290LnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS10b29sdGlwcy1kaXNtaXNzZWQnLCB0cnVlKTtcclxuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJvdmVyJywgcmVzdG9yZSwgeyBvbmNlOiB0cnVlIH0pO1xyXG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignZm9jdXNpbicsIHJlc3RvcmUsIHsgb25jZTogdHJ1ZSB9KTtcclxuICB9KTtcclxufVxyXG4iLCIvKipcclxuICogVGhlbWUgZW50cnkgcG9pbnQuXHJcbiAqXHJcbiAqIFRoaXMgZmlsZSBpcyBwaWNrZWQgdXAgYnkgdml0ZS1wbHVnaW4tc2hvcGlmeSBhcyBhbiBlbnRyeXBvaW50XHJcbiAqIGFuZCBsb2FkZWQgaW4gdGhlIGxheW91dCB2aWEgeyUgcmVuZGVyICd2aXRlLXRhZycsIGVudHJ5OiAndGhlbWUuanMnICV9LlxyXG4gKlxyXG4gKiBJbXBvcnQgc2VjdGlvbi1zcGVjaWZpYyBvciBjb21wb25lbnQgc2NyaXB0cyBoZXJlOlxyXG4gKiAgIGltcG9ydCAnLi4vc2NyaXB0cy9oZWFkZXIuanMnO1xyXG4gKiAgIGltcG9ydCAnLi4vc2NyaXB0cy9wcm9kdWN0LWZvcm0uanMnO1xyXG4gKi9cclxuXHJcbi8vIEhlYWRlcjogcHJlc2VudGUgc3Ugb2duaSBwYWdpbmEsIHF1aW5kaSBuZWwgYnVuZGxlIGdsb2JhbGUgKGN1c3RvbSBlbGVtZW50IDxzaXRlLWhlYWRlcj4pXHJcbmltcG9ydCAnLi4vc2NyaXB0cy9oZWFkZXIuanMnO1xyXG4vLyBTdGFuZGFyZCBzdG9yZWZyb250IGV2ZW50cyBhbmQgYWN0aW9ucyBkaSBTaG9waWZ5OiBldmVudGkgc2hvcGlmeToqLCA8cy12aWV3LWV2ZW50PiwgU2hvcGlmeS5hY3Rpb25zXHJcbmltcG9ydCB7IGluaXRTdGFuZGFyZEV2ZW50cyB9IGZyb20gJy4uL3NjcmlwdHMvc3RhbmRhcmQtZXZlbnRzLmpzJztcclxuLy8gRWxlbmNoaSBzY29ycmV2b2xpIHJhZ2dpdW5naWJpbGkgZGEgdGFzdGllcmEgKFtkYXRhLXNjcm9sbC1yZWdpb25dKVxyXG5pbXBvcnQgeyBpbml0U2Nyb2xsUmVnaW9ucyB9IGZyb20gJy4uL3NjcmlwdHMvc2Nyb2xsLXJlZ2lvbnMuanMnO1xyXG4vLyBTdGF0aSBkaSBjYXJpY2FtZW50byBnbG9iYWxpOiBpbW1hZ2luaSBhcnJpdmF0ZSBlIGJhcnJhIGRlbGxhIG5hdmlnYXppb25lXHJcbmltcG9ydCB7IGluaXRMb2FkaW5nU3RhdGVzIH0gZnJvbSAnLi4vc2NyaXB0cy9sb2FkaW5nLXN0YXRlcy5qcyc7XHJcbi8vIExhcmdoZXp6YSBkZWxsYSBiYXJyYSBkaSBzY29ycmltZW50byBwZXIgaWwgYmxvY2NvIGRlbGxvIHNjcm9sbCAoW2RhdGEtc2Nyb2xsLWxvY2tdKVxyXG5pbXBvcnQgeyBpbml0U2Nyb2xsYmFyV2lkdGggfSBmcm9tICcuLi9zY3JpcHRzL3Njcm9sbGJhci13aWR0aC5qcyc7XHJcbi8vIEVzYyBuYXNjb25kZSBpIHRvb2x0aXAgQ1NTICh1dGlsaXR5IGB0b29sdGlwYClcclxuaW1wb3J0IHsgaW5pdFRvb2x0aXBzIH0gZnJvbSAnLi4vc2NyaXB0cy90b29sdGlwcy5qcyc7XHJcbi8vIEpTIGUgaW1tYWdpbmkgZGVsbGUgc2VjdGlvbiBjYXJpY2F0aSBxdWFuZG8gc2Vydm9ubyAoc25pcHBldHMvdml0ZS10YWctZGVmZXJyZWQubGlxdWlkLCBzbmlwcGV0cy9kZWZlcnJlZC1tZWRpYS5saXF1aWQpXHJcbmltcG9ydCB7IGluaXREZWZlcnJlZFNjcmlwdHMsIGluaXREZWZlcnJlZE1lZGlhLCBsb2FkV2hlbk5lZWRlZCB9IGZyb20gJy4uL3NjcmlwdHMvZGVmZXJyZWQtc2NyaXB0cy5qcyc7XHJcblxyXG4vLyBOZXNzdW5hIG1pc3VyYSBkZWwgbGF5b3V0IGFsbCdhdnZpbzogaWwgbW9kdWxvIGdpcmEgbWVudHJlIGxhIHBhZ2luYSBmYSBpbCBwcmltbyBsYXlvdXQsIGUgb2duaSBsZXR0dXJhIGxvXHJcbi8vIGZvcnplcmViYmUuIExlIG1pc3VyZSBhcnJpdmFubyBkYWkgUmVzaXplT2JzZXJ2ZXIsIGxlIGN1aSBjYWxsYmFjayBnaXJhbm8gbmVsbCdvcmRpbmUgZGkgY3JlYXppb25lOiBoZWFkZXJcclxuLy8gKGhlYWRlci5qcywgYWxsYSBkZWZpbml6aW9uZSBkaSA8c2l0ZS1oZWFkZXI+KSwgcG9pIGJhcnJhIGRpIHNjb3JyaW1lbnRvLCBwb2kgZWxlbmNoaSBzY29ycmV2b2xpXHJcbi8vIChpbml0U2Nyb2xsUmVnaW9ucywgc290dG8pLiBPZ251bmEgbGVnZ2UgcHJpbWEgZGkgc2NyaXZlcmU7IG5vbiBzcG9zdGFyZSBpbml0U2Nyb2xsYmFyV2lkdGggZG9wbyBpbml0U2Nyb2xsUmVnaW9ucy5cclxuaW5pdFN0YW5kYXJkRXZlbnRzKCk7XHJcbmluaXRMb2FkaW5nU3RhdGVzKCk7XHJcbmluaXRTY3JvbGxiYXJXaWR0aCgpO1xyXG5pbml0VG9vbHRpcHMoKTtcclxuXHJcbmNvbnN0IEFOSU1BVEVfU0VMRUNUT1IgPSAnW2RhdGEtYW5pbWF0ZV0sIFtkYXRhLWFuaW1hdGUtc3RhZ2dlcl0nO1xyXG5cclxuZnVuY3Rpb24gb25ET01SZWFkeShmbikge1xyXG4gIGlmIChkb2N1bWVudC5yZWFkeVN0YXRlICE9PSAnbG9hZGluZycpIHtcclxuICAgIGZuKCk7XHJcbiAgfSBlbHNlIHtcclxuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCBmbik7XHJcbiAgfVxyXG59XHJcblxyXG4vKipcclxuICogTW90aW9uIHZpZW5lIGNhcmljYXRvIHNvbG8gc2UgbGEgcGFnaW5hIChvIGxhIHNlY3Rpb24pIGNvbnRpZW5lIGVsZW1lbnRpIGFuaW1hdGk6XHJcbiAqIFZpdGUgbG8gc2VwYXJhIGluIHVuIGNodW5rIGRlZGljYXRvLCBxdWluZGkgbGUgcGFnaW5lIHNlbnphIGFuaW1hemlvbmkgbm9uIGxvIHNjYXJpY2Fuby5cclxuICogQXJyaXZhIHF1YW5kbyB1bmEgc2VjdGlvbiBhbmltYXRhIHNpIGF2dmljaW5hIGFsbGEgdmlzdGEgbyBhIHBhZ2luYSBjYXJpY2F0YSAobG9hZFdoZW5OZWVkZWQpOiBnbGkgZWxlbWVudGkgYW5pbWF0aVxyXG4gKiBub24gc29ubyBtYWkgbmVsbGEgcHJpbWEgc2NoZXJtYXRhIChDTEFVREUubWQpLCBxdWluZGkgbm9uIHNlcnZlIHNjYXJpY2FybG8gaW5zaWVtZSBhbGxhIGZvdG8gTENQLlxyXG4gKiBpbml0QW5pbWF0aW9ucyBzYWx0YSBnbGkgZWxlbWVudGkgZ2nDoCBwcm9udGk6IHBpw7kgY2hpYW1hdGUgc3VsbGEgc3Rlc3NhIHNlY3Rpb24gbm9uIGxpIGFuaW1hbm8gZHVlIHZvbHRlLlxyXG4gKi9cclxuZnVuY3Rpb24gbG9hZEFuaW1hdGlvbnMocm9vdCA9IGRvY3VtZW50KSB7XHJcbiAgY29uc3QgZWxlbWVudHMgPSByb290LnF1ZXJ5U2VsZWN0b3JBbGwoQU5JTUFURV9TRUxFQ1RPUik7XHJcbiAgY29uc3QgcmV2ZWFscyA9IHJvb3QucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtYW5pbWF0ZS1zY3JvbGxdJyk7XHJcbiAgaWYgKCFlbGVtZW50cy5sZW5ndGggJiYgIXJldmVhbHMubGVuZ3RoKSByZXR1cm47XHJcbiAgLy8gW2RhdGEtYW5pbWF0ZS1zY3JvbGxdIChjYXJkIGRlbGxlIGdyaWdsaWUpOiBsYSBncmlnbGlhIMOoIGdpw6AgaW4gdmlzdGEsIG1hIHF1ZXN0aSBlbGVtZW50aSBub24gc29ubyBuYXNjb3N0aSBkYWxcclxuICAvLyBDU1MsIHF1aW5kaSBiYXN0YSBhcnJpdmFyZSBhIHBhZ2luYSBjYXJpY2F0YS4gUHJpbWEgZGkgYWxsb3JhIGxlIGNhcmQgdmlzaWJpbGkgcmVzdGFubyBzZW1wbGljZW1lbnRlIGZlcm1lLlxyXG4gIGxvYWRXaGVuTmVlZGVkKGVsZW1lbnRzLCAoKSA9PlxyXG4gICAgaW1wb3J0KCcuLi9zY3JpcHRzL2FuaW1hdGlvbnMuanMnKS50aGVuKCh7IGluaXRBbmltYXRpb25zIH0pID0+IGluaXRBbmltYXRpb25zKHJvb3QpKSxcclxuICApO1xyXG59XHJcblxyXG4vKipcclxuICogU2VsZXR0b3JlIGNvbG9yZSBkZWxsZSBjYXJkIHByb2RvdHRvOiBpbCBKUyBzaSBzY2FyaWNhIHNvbG8gc2UgaW4gcGFnaW5hIGMnw6ggdW5hIGNhcmQgY2hlIGxvIHVzYSwgcXVhbmRvIGxhIGNhcmQgc2lcclxuICogYXZ2aWNpbmEgYWxsYSB2aXN0YSBvIGEgcGFnaW5hIGNhcmljYXRhLiBQcmltYSBkZWwgSlMgbGEgY2FyZCByZXN0YSB1biBsaW5rIGFsbGEgcGFnaW5hIHByb2RvdHRvLlxyXG4gKi9cclxuZnVuY3Rpb24gbG9hZFByb2R1Y3RDYXJkcyhyb290ID0gZG9jdW1lbnQpIHtcclxuICBjb25zdCBjYXJkcyA9IHJvb3QucXVlcnlTZWxlY3RvckFsbCgncHJvZHVjdC1jYXJkOmhhcyhbZGF0YS1jYXJkLXN3YXRjaGVzXSknKTtcclxuICBpZiAoY2FyZHMubGVuZ3RoKSBsb2FkV2hlbk5lZWRlZChjYXJkcywgKCkgPT4gaW1wb3J0KCcuLi9zY3JpcHRzL3Byb2R1Y3QtY2FyZC5qcycpKTtcclxufVxyXG5cclxuLyoqXHJcbiAqIFNjb3JyaW1lbnRvIG1vcmJpZG8gKExlbmlzKTogc29sbyBzZSBhdHRpdm8gbmVsbGUgaW1wb3N0YXppb25pIGRlbCB0ZW1hLCBjb24gbW91c2UvdHJhY2twYWQgKHN1bCB0b3VjaFxyXG4gKiBMZW5pcyBub24gaW50ZXJ2aWVuZSwgaW51dGlsZSBzY2FyaWNhcmxvKSBlIHNlbnphIHJpZHV6aW9uZSBkZWwgbW92aW1lbnRvLlxyXG4gKi9cclxuZnVuY3Rpb24gbG9hZFNtb290aFNjcm9sbCgpIHtcclxuICBjb25zdCBpbnRlbnNpdHkgPSBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQuZGF0YXNldC5zbW9vdGhTY3JvbGw7XHJcbiAgaWYgKCFpbnRlbnNpdHkgfHwgIXdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogZmluZSkgYW5kIChwcmVmZXJzLXJlZHVjZWQtbW90aW9uOiBuby1wcmVmZXJlbmNlKScpLm1hdGNoZXMpIHJldHVybjtcclxuICBpbXBvcnQoJy4uL3NjcmlwdHMvc21vb3RoLXNjcm9sbC5qcycpLnRoZW4oKHsgaW5pdFNtb290aFNjcm9sbCB9KSA9PiBpbml0U21vb3RoU2Nyb2xsKGludGVuc2l0eSkpO1xyXG59XHJcblxyXG5vbkRPTVJlYWR5KCgpID0+IHtcclxuICBpbml0RGVmZXJyZWRTY3JpcHRzKCk7XHJcbiAgaW5pdERlZmVycmVkTWVkaWEoKTtcclxuICBsb2FkQW5pbWF0aW9ucygpO1xyXG4gIGxvYWRQcm9kdWN0Q2FyZHMoKTtcclxuICBsb2FkU21vb3RoU2Nyb2xsKCk7XHJcbiAgaW5pdFNjcm9sbFJlZ2lvbnMoKTtcclxufSk7XHJcblxyXG4vLyBUaGVtZSBlZGl0b3I6IHF1YW5kbyB1bmEgc2VjdGlvbiB2aWVuZSBhZ2dpdW50YSBvIHJpY2FyaWNhdGEsIGluaXppYWxpenphIGFuaW1hemlvbmksIGNhcmQgZWQgZWxlbmNoaSBzY29ycmV2b2xpLlxyXG5kb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdzaG9waWZ5OnNlY3Rpb246bG9hZCcsIChldmVudCkgPT4ge1xyXG4gIGxvYWRBbmltYXRpb25zKGV2ZW50LnRhcmdldCk7XHJcbiAgbG9hZFByb2R1Y3RDYXJkcyhldmVudC50YXJnZXQpO1xyXG4gIGluaXRTY3JvbGxSZWdpb25zKGV2ZW50LnRhcmdldCk7XHJcbn0pO1xyXG4iXSwiZmlsZSI6InRoZW1lLmYwNENBM2lRLmpzIn0=