/*! Bolter Theme (c) 2026 Alfonso Falcone. Tutti i diritti riservati. Licenze: snippets/license.liquid */
const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./animations.Bver1e_w.js","./animate-style.fRmUAMjm.js","./resolve-elements.BqurfTi0.js","./linear.Dj-FxXQr.js","./stagger.Cs6MVgXF.js","./product-card.H7-EO1v6.js","./standard-events.CtLYOKGp.js","./preload-helper.DDTdSCVL.js","./smooth-scroll.jrg1BOKj.js","./es.iJPt2S-F.js"])))=>i.map(i=>d[i]);
import { i as wrapFocus, n as initDeferredScripts, r as loadWhenNeeded, t as initDeferredMedia } from "./deferred-scripts.DEfMywar.js";
import { t as __vitePreload } from "./preload-helper.DDTdSCVL.js";
import { n as initStandardEvents } from "./standard-events.CtLYOKGp.js";
import { t as initScrollRegions } from "./scroll-regions.DGHpXvHS.js";
// frontend/scripts/account-avatar.js
/**
* Avatar da connesso di <shopify-account>: foglio adottato nello shadow root (nessun part né variabile per lo stato).
* - Hover senza `scale` (a 33,6 px l'iniziale saltava): il riscontro è il colore.
* - Moneta 3D del login con Shop resa piatta (sfocava l'iniziale), con un solo disco viola sotto quello interno: con
*   tre sfondi sullo stesso bordo curvo l'antialiasing lo sgranava. La rotazione di benvenuto (.animated) resta.
* Classi interne: se Shopify le cambia si torna all'aspetto predefinito, senza errori. `:host` alza la specificità.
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
/** A ogni connessione dell'header: il theme editor ricrea il componente. */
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
* <shopify-account> montato all'intenzione per i clienti non connessi (data-account-template dell'header): appena
* nella pagina prepara il login con Shop (iframe di shop.app, decine di script), che pesava sul TBT.
* Shopify non documenta un metodo per aprire il foglio: con il mouse il componente sostituisce il link prima del
* clic; al clic senza montaggio (tocco, tastiera) si monta e si preme il part signed-out-avatar, e se l'evento open
* non arriva si va alla pagina di accesso. Link e pulsante hanno lo stesso aspetto.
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
/** Atteso fotogramma per fotogramma: il componente disegna dopo l'upgrade. */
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
* <site-header> (sections/header.liquid), importato da theme.js. Il markup funziona senza JS (popover nativi,
* <details>): qui apertura al passaggio del mouse, posizione dei pannelli, header a scomparsa e trasparente,
* ricerca caricata all'intenzione, filtro dei paesi, blocchi del theme editor, --header-height.
*
* Layout: niente misure in connectedCallback (forzerebbero il primo layout): misure dal ResizeObserver e
* dall'IntersectionObserver; negli eventi prima le letture, poi le scritture, solo se lo stato cambia.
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
	* Primo ResizeObserver della pagina (header.js è il primo modulo di theme.js): qui il layout è pulito. Prima tutte
	* le letture, poi le scritture, perché le callback degli altri observer vengono dopo.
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
	* Scrive --header-height solo se diversa da quella in vigore (anche dal default di tokens.css): una variabile su
	* :root ricalcola lo stile di tutta la pagina.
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
	/** Pannello sotto il bordo dell'header. Tutte le misure prima delle scritture (altrimenti layout forzato). */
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
	measureHeaderBottom() {
		return Math.max(0, Math.round(this.getBoundingClientRect().bottom));
	}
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
	/** predictive-search.js si scarica all'intenzione di cercare o all'apertura del pannello. */
	setupSearch(signal) {
		const panel = document.getElementById("HeaderSearch");
		if (!panel?.querySelector("predictive-search[data-url]")) return;
		const load = () => {
			this.searchModule ??= __vitePreload(() => import("./predictive-search.BvPLEzlV.js"), [], import.meta.url);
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
	/** La trasparenza è decisa in CSS (varianti overlay:): qui solo quando tornare pieno (data-solid). */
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
	* Hero passata = non interseca più la finestra sotto l'header (margine negativo = altezza, observer ricreato
	* quando cambia). `root: document`: nell'iframe del theme editor la radice implicita ignorerebbe rootMargin.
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
* Stati di caricamento globali (loading.css): data-loaded sulle <img> arrivate (ferma il riflesso di `media-loading`)
* e barra di navigazione con la Navigation API (dove manca, nulla). `load`/`error` non risalgono il DOM: catturati,
* valgono anche per le immagini inserite dopo, senza osservare nulla.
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
* --scrollbar-width su <html>, per compensare la barra quando un pannello blocca lo scroll (scroll-lock.css). A pagina
* bloccata resta l'ultima misura. Letture prima, una scrittura solo se cambia; observer creato prima di quello di
* scroll-regions.js (ordine in theme.js).
* Proprietà registrata non ereditata con @property in scroll-lock.css, così la scrittura ricalcola solo <html>: va
* letta solo lì. Niente CSS.registerProperty da JS: a pagina già stilizzata ricalcola lo stile di tutti gli elementi.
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
* Motion solo se ci sono elementi animati, e con loadWhenNeeded: non sono mai nella prima schermata, quindi non
* serve scaricarlo insieme alla foto LCP. initAnimations salta gli elementi già pronti.
*/
function loadAnimations(root = document) {
	const elements = root.querySelectorAll(ANIMATE_SELECTOR);
	const reveals = root.querySelectorAll("[data-animate-scroll]");
	if (!elements.length && !reveals.length) return;
	loadWhenNeeded(elements, () => __vitePreload(async () => {
		const { initAnimations } = await import("./animations.Bver1e_w.js");
		return { initAnimations };
	}, __vite__mapDeps([0,1,2,3,4]), import.meta.url).then(({ initAnimations }) => initAnimations(root)));
}
function loadProductCards(root = document) {
	const cards = root.querySelectorAll("product-card:has([data-card-swatches])");
	if (cards.length) loadWhenNeeded(cards, () => __vitePreload(() => import("./product-card.H7-EO1v6.js"), __vite__mapDeps([5,6,7]), import.meta.url));
}
function loadSmoothScroll() {
	const intensity = document.documentElement.dataset.smoothScroll;
	if (!intensity || !window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
	__vitePreload(async () => {
		const { initSmoothScroll } = await import("./smooth-scroll.jrg1BOKj.js");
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


//# sourceMappingURL=data:application/json;base64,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QWlCLGdCQUFnQjtDQUN2RCxNQUFNLFVBQVUsS0FBSyxpQkFBaUIsdUJBQXVCO0NBQzdELElBQUksQ0FBQyxTQUFTLFVBQVUsQ0FBQyxRQUFRLFFBQVE7Q0FFekMsZUFBZTtFQUM0QixRQUFFLHlCQUEzQyxPQUFPOztDQUE0Qix3REFBTSxFQUFFLHFCQUFxQixlQUFlLElBQUksQ0FBQyxDQUN0RjtBQUNGO0FBR0EsU0FBUyxpQkFBaUIsT0FBTyxVQUFVO0NBQ3pDLE1BQU0sUUFBUSxLQUFLLGlCQUFpQix3Q0FBd0M7Q0FDNUUsSUFBSSxNQUFNLFFBQVEsZUFBZSxpQ0FBYSxPQUFPLHlFQUE2QjtBQUNwRjtBQUdBLFNBQVMsbUJBQW1CO0NBQzFCLE1BQU0sWUFBWSxTQUFTLGdCQUFnQixRQUFRO0NBQ25ELElBQUksQ0FBQyxhQUFhLENBQUMsT0FBTyxXQUFXLDZEQUE2RCxDQUFDLENBQUMsU0FBUztDQUM3RztFQUE0QyxRQUFFLDJCQUE5QyxPQUFPOztDQUErQixvREFBTSxFQUFFLHVCQUF1QixpQkFBaUIsU0FBUyxDQUFDO0FBQ2xHO0FBRUEsaUJBQWlCO0NBQ2Ysb0JBQW9CO0NBQ3BCLGtCQUFrQjtDQUNsQixlQUFlO0NBQ2YsaUJBQWlCO0NBQ2pCLGlCQUFpQjtDQUNqQixrQkFBa0I7QUFDcEIsQ0FBQztBQUVELFNBQVMsaUJBQWlCLHlCQUF5QixVQUFVO0NBQzNELGVBQWUsTUFBTSxNQUFNO0NBQzNCLGlCQUFpQixNQUFNLE1BQU07Q0FDN0Isa0JBQWtCLE1BQU0sTUFBTTtBQUNoQyxDQUFDIiwibmFtZXMiOltdLCJpZ25vcmVMaXN0IjpbXSwic291cmNlcyI6WyIuLi9mcm9udGVuZC9zY3JpcHRzL2FjY291bnQtYXZhdGFyLmpzIiwiLi4vZnJvbnRlbmQvc2NyaXB0cy9hY2NvdW50LWRlZmVycmVkLmpzIiwiLi4vZnJvbnRlbmQvc2NyaXB0cy9oZWFkZXIuanMiLCIuLi9mcm9udGVuZC9zY3JpcHRzL2xvYWRpbmctc3RhdGVzLmpzIiwiLi4vZnJvbnRlbmQvc2NyaXB0cy9zY3JvbGxiYXItd2lkdGguanMiLCIuLi9mcm9udGVuZC9zY3JpcHRzL3Rvb2x0aXBzLmpzIiwiLi4vZnJvbnRlbmQvZW50cnlwb2ludHMvdGhlbWUuanMiXSwic291cmNlc0NvbnRlbnQiOlsiLyoqXG4gKiBBdmF0YXIgZGEgY29ubmVzc28gZGkgPHNob3BpZnktYWNjb3VudD46IGZvZ2xpbyBhZG90dGF0byBuZWxsbyBzaGFkb3cgcm9vdCAobmVzc3VuIHBhcnQgbsOpIHZhcmlhYmlsZSBwZXIgbG8gc3RhdG8pLlxuICogLSBIb3ZlciBzZW56YSBgc2NhbGVgIChhIDMzLDYgcHggbCdpbml6aWFsZSBzYWx0YXZhKTogaWwgcmlzY29udHJvIMOoIGlsIGNvbG9yZS5cbiAqIC0gTW9uZXRhIDNEIGRlbCBsb2dpbiBjb24gU2hvcCByZXNhIHBpYXR0YSAoc2ZvY2F2YSBsJ2luaXppYWxlKSwgY29uIHVuIHNvbG8gZGlzY28gdmlvbGEgc290dG8gcXVlbGxvIGludGVybm86IGNvblxuICogICB0cmUgc2ZvbmRpIHN1bGxvIHN0ZXNzbyBib3JkbyBjdXJ2byBsJ2FudGlhbGlhc2luZyBsbyBzZ3JhbmF2YS4gTGEgcm90YXppb25lIGRpIGJlbnZlbnV0byAoLmFuaW1hdGVkKSByZXN0YS5cbiAqIENsYXNzaSBpbnRlcm5lOiBzZSBTaG9waWZ5IGxlIGNhbWJpYSBzaSB0b3JuYSBhbGwnYXNwZXR0byBwcmVkZWZpbml0bywgc2VuemEgZXJyb3JpLiBgOmhvc3RgIGFsemEgbGEgc3BlY2lmaWNpdMOgLlxuICovXG5cbmNvbnN0IENTUyA9IGBcbiAgOmhvc3QgLmFjY291bnQtYnV0dG9uX19hdmF0YXI6aG92ZXIge1xuICAgIHNjYWxlOiBub25lO1xuICB9XG5cbiAgOmhvc3QgLmFjY291bnQtYnV0dG9uLS1zaG9wLWN1c3RvbWVyOm5vdCguYW5pbWF0ZWQpLFxuICA6aG9zdCAuYWNjb3VudC1idXR0b24tLXNob3AtY3VzdG9tZXI6bm90KC5hbmltYXRlZCkgLmFjY291bnQtYnV0dG9uX19jb2luLWZyb250IHtcbiAgICB0cmFuc2Zvcm0tc3R5bGU6IGZsYXQ7XG4gICAgYmFja2ZhY2UtdmlzaWJpbGl0eTogdmlzaWJsZTtcbiAgfVxuXG4gIDpob3N0IC5hY2NvdW50LWJ1dHRvbi0tc2hvcC1jdXN0b21lcjpub3QoLmFuaW1hdGVkKTo6YWZ0ZXIsXG4gIDpob3N0IC5hY2NvdW50LWJ1dHRvbi0tc2hvcC1jdXN0b21lcjpub3QoLmFuaW1hdGVkKSAuYWNjb3VudC1idXR0b25fX2NvaW4tZnJvbnQ6OmJlZm9yZSxcbiAgOmhvc3QgLmFjY291bnQtYnV0dG9uLS1zaG9wLWN1c3RvbWVyOm5vdCguYW5pbWF0ZWQpIC5hY2NvdW50LWJ1dHRvbl9fY29pbi1iYWNrIHtcbiAgICBkaXNwbGF5OiBub25lO1xuICB9XG5cbiAgOmhvc3QgLmFjY291bnQtYnV0dG9uLS1zaG9wLWN1c3RvbWVyOm5vdCguYW5pbWF0ZWQpIHtcbiAgICBiYWNrZ3JvdW5kLWNvbG9yOiB0cmFuc3BhcmVudDtcbiAgfVxuXG4gIDpob3N0IC5hY2NvdW50LWJ1dHRvbi0tc2hvcC1jdXN0b21lcjpub3QoLmFuaW1hdGVkKSAuYWNjb3VudC1idXR0b25fX2NvaW4tZnJvbnQ6bm90KC5hY2NvdW50LWJ1dHRvbl9fY29pbi1mcm9udC0taGFzLWltYWdlKSB7XG4gICAgaXNvbGF0aW9uOiBpc29sYXRlO1xuICAgIGJhY2tncm91bmQtY29sb3I6IHZhcigtLXNob3AtYnJhbmQtY29sb3IpO1xuICB9XG5cbiAgOmhvc3QgLmFjY291bnQtYnV0dG9uLS1zaG9wLWN1c3RvbWVyOm5vdCguYW5pbWF0ZWQpIC5hY2NvdW50LWJ1dHRvbl9fY29pbi1mcm9udDpub3QoLmFjY291bnQtYnV0dG9uX19jb2luLWZyb250LS1oYXMtaW1hZ2UpOjpiZWZvcmUge1xuICAgIGRpc3BsYXk6IGJsb2NrO1xuICAgIGluc2V0OiB2YXIoLS1yaW5nLXdpZHRoKTtcbiAgICB3aWR0aDogYXV0bztcbiAgICBoZWlnaHQ6IGF1dG87XG4gICAgdHJhbnNmb3JtOiBub25lO1xuICAgIGJhY2tncm91bmQtY29sb3I6IHZhcigtLXNob3BpZnktYWNjb3VudC1zaWduZWQtaW4tYXZhdGFyLWNvbG9yLWJhY2tncm91bmQsIHZhcigtLXNob3BpZnktYWNjb3VudC1jb2xvci1hY2NlbnQpKTtcbiAgfVxuXG4gIDpob3N0IC5hY2NvdW50LWJ1dHRvbi0tc2hvcC1jdXN0b21lcjpub3QoLmFuaW1hdGVkKSAuYWNjb3VudC1idXR0b25fX2NvaW4tZnJvbnQ6bm90KC5hY2NvdW50LWJ1dHRvbl9fY29pbi1mcm9udC0taGFzLWltYWdlKTo6YWZ0ZXIge1xuICAgIGRpc3BsYXk6IG5vbmU7XG4gIH1cblxuICBAbWVkaWEgKHByZWZlcnMtcmVkdWNlZC1tb3Rpb246IG5vLXByZWZlcmVuY2UpIHtcbiAgICA6aG9zdCAuYWNjb3VudC1idXR0b24tLXNob3AtY3VzdG9tZXI6bm90KC5hbmltYXRlZCkgLmFjY291bnQtYnV0dG9uX19jb2luLWZyb250OjpiZWZvcmUge1xuICAgICAgdHJhbnNpdGlvbjogYmFja2dyb3VuZC1jb2xvciB2YXIoLS10aW1pbmctc2hvcnQpIHZhcigtLWVhc2luZy1kZWZhdWx0KTtcbiAgICB9XG4gIH1cbmA7XG5cbmxldCBzaGVldDtcblxuLyoqIEEgb2duaSBjb25uZXNzaW9uZSBkZWxsJ2hlYWRlcjogaWwgdGhlbWUgZWRpdG9yIHJpY3JlYSBpbCBjb21wb25lbnRlLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZmluZUFjY291bnRBdmF0YXIocm9vdCkge1xuICBjb25zdCBhY2NvdW50cyA9IHJvb3QucXVlcnlTZWxlY3RvckFsbCgnc2hvcGlmeS1hY2NvdW50Jyk7XG4gIGlmICghYWNjb3VudHMubGVuZ3RoKSByZXR1cm47XG5cbiAgY3VzdG9tRWxlbWVudHMud2hlbkRlZmluZWQoJ3Nob3BpZnktYWNjb3VudCcpLnRoZW4oKCkgPT4ge1xuICAgIGlmICghc2hlZXQpIHtcbiAgICAgIHNoZWV0ID0gbmV3IENTU1N0eWxlU2hlZXQoKTtcbiAgICAgIHNoZWV0LnJlcGxhY2VTeW5jKENTUyk7XG4gICAgfVxuICAgIGFjY291bnRzLmZvckVhY2goKHsgc2hhZG93Um9vdCB9KSA9PiB7XG4gICAgICBpZiAoc2hhZG93Um9vdCAmJiAhc2hhZG93Um9vdC5hZG9wdGVkU3R5bGVTaGVldHMuaW5jbHVkZXMoc2hlZXQpKSB7XG4gICAgICAgIHNoYWRvd1Jvb3QuYWRvcHRlZFN0eWxlU2hlZXRzID0gWy4uLnNoYWRvd1Jvb3QuYWRvcHRlZFN0eWxlU2hlZXRzLCBzaGVldF07XG4gICAgICB9XG4gICAgfSk7XG4gIH0pO1xufVxuIiwiLyoqXG4gKiA8c2hvcGlmeS1hY2NvdW50PiBtb250YXRvIGFsbCdpbnRlbnppb25lIHBlciBpIGNsaWVudGkgbm9uIGNvbm5lc3NpIChkYXRhLWFjY291bnQtdGVtcGxhdGUgZGVsbCdoZWFkZXIpOiBhcHBlbmFcbiAqIG5lbGxhIHBhZ2luYSBwcmVwYXJhIGlsIGxvZ2luIGNvbiBTaG9wIChpZnJhbWUgZGkgc2hvcC5hcHAsIGRlY2luZSBkaSBzY3JpcHQpLCBjaGUgcGVzYXZhIHN1bCBUQlQuXG4gKiBTaG9waWZ5IG5vbiBkb2N1bWVudGEgdW4gbWV0b2RvIHBlciBhcHJpcmUgaWwgZm9nbGlvOiBjb24gaWwgbW91c2UgaWwgY29tcG9uZW50ZSBzb3N0aXR1aXNjZSBpbCBsaW5rIHByaW1hIGRlbFxuICogY2xpYzsgYWwgY2xpYyBzZW56YSBtb250YWdnaW8gKHRvY2NvLCB0YXN0aWVyYSkgc2kgbW9udGEgZSBzaSBwcmVtZSBpbCBwYXJ0IHNpZ25lZC1vdXQtYXZhdGFyLCBlIHNlIGwnZXZlbnRvIG9wZW5cbiAqIG5vbiBhcnJpdmEgc2kgdmEgYWxsYSBwYWdpbmEgZGkgYWNjZXNzby4gTGluayBlIHB1bHNhbnRlIGhhbm5vIGxvIHN0ZXNzbyBhc3BldHRvLlxuICovXG5cbi8vIE5laSB0ZW1pIGxvIGNhcmljYSBnacOgIGNvbnRlbnRfZm9yX2hlYWRlcjsgc2kgYWdnaXVuZ2Ugc2UgbWFuY2EgKG5vbiBkb2N1bWVudGF0byBjb24gaWwgY29tcG9uZW50ZSBpbiB1biA8dGVtcGxhdGU+KVxuY29uc3QgQUNDT1VOVF9TQ1JJUFQgPSAnaHR0cHM6Ly9jZG4uc2hvcGlmeS5jb20vc3RvcmVmcm9udC93ZWItY29tcG9uZW50cy9hY2NvdW50LmpzJztcbmNvbnN0IFJFQURZX1RJTUVPVVQgPSA1MDAwOyAvLyBtczogZGVmaW5pemlvbmUgZSBwcmltbyBkaXNlZ25vIGRlbCBwdWxzYW50ZSwgYW5jaGUgc3UgcmV0ZSBsZW50YVxuY29uc3QgT1BFTl9USU1FT1VUID0gMTUwMDsgLy8gbXM6IGRhbCBjbGljIGFsbCdldmVudG8gb3BlblxuXG5mdW5jdGlvbiBsb2FkQWNjb3VudFNjcmlwdCgpIHtcbiAgaWYgKGN1c3RvbUVsZW1lbnRzLmdldCgnc2hvcGlmeS1hY2NvdW50JykpIHJldHVybjtcbiAgaWYgKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoYHNjcmlwdFtzcmNePVwiJHtBQ0NPVU5UX1NDUklQVH1cIl1gKSkgcmV0dXJuO1xuICBjb25zdCBzY3JpcHQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzY3JpcHQnKTtcbiAgc2NyaXB0LnR5cGUgPSAnbW9kdWxlJztcbiAgc2NyaXB0LnNyYyA9IEFDQ09VTlRfU0NSSVBUO1xuICBkb2N1bWVudC5oZWFkLmFwcGVuZChzY3JpcHQpO1xufVxuXG4vKiogQXR0ZXNvIGZvdG9ncmFtbWEgcGVyIGZvdG9ncmFtbWE6IGlsIGNvbXBvbmVudGUgZGlzZWduYSBkb3BvIGwndXBncmFkZS4gKi9cbmZ1bmN0aW9uIHdhaXRGb3JCdXR0b24oYWNjb3VudCwgZGVhZGxpbmUpIHtcbiAgcmV0dXJuIG5ldyBQcm9taXNlKChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBjb25zdCBjaGVjayA9ICgpID0+IHtcbiAgICAgIGNvbnN0IGJ1dHRvbiA9IGFjY291bnQuc2hhZG93Um9vdD8ucXVlcnlTZWxlY3RvcignW3BhcnR+PVwic2lnbmVkLW91dC1hdmF0YXJcIl0nKTtcbiAgICAgIGlmIChidXR0b24pIHJlc29sdmUoYnV0dG9uKTtcbiAgICAgIGVsc2UgaWYgKHBlcmZvcm1hbmNlLm5vdygpID4gZGVhZGxpbmUgfHwgIWFjY291bnQuaXNDb25uZWN0ZWQpIHJlamVjdChuZXcgRXJyb3IoJ2FjY291bnQgYnV0dG9uIG5vdCByZWFkeScpKTtcbiAgICAgIGVsc2UgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGNoZWNrKTtcbiAgICB9O1xuICAgIGNoZWNrKCk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiB3aXRoVGltZW91dChwcm9taXNlLCBtcykge1xuICByZXR1cm4gUHJvbWlzZS5yYWNlKFtwcm9taXNlLCBuZXcgUHJvbWlzZSgoXywgcmVqZWN0KSA9PiBzZXRUaW1lb3V0KCgpID0+IHJlamVjdChuZXcgRXJyb3IoJ3RpbWVvdXQnKSksIG1zKSldKTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gb3BlbkFjY291bnQoYWNjb3VudCwgZmFsbGJhY2tVcmwpIHtcbiAgYWNjb3VudC5zZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScsICd0cnVlJyk7XG4gIHRyeSB7XG4gICAgY29uc3QgZGVhZGxpbmUgPSBwZXJmb3JtYW5jZS5ub3coKSArIFJFQURZX1RJTUVPVVQ7XG4gICAgYXdhaXQgd2l0aFRpbWVvdXQoY3VzdG9tRWxlbWVudHMud2hlbkRlZmluZWQoJ3Nob3BpZnktYWNjb3VudCcpLCBSRUFEWV9USU1FT1VUKTtcbiAgICBjb25zdCBidXR0b24gPSBhd2FpdCB3YWl0Rm9yQnV0dG9uKGFjY291bnQsIGRlYWRsaW5lKTtcbiAgICBjb25zdCBvcGVuZWQgPSBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gYWNjb3VudC5hZGRFdmVudExpc3RlbmVyKCdvcGVuJywgcmVzb2x2ZSwgeyBvbmNlOiB0cnVlIH0pKTtcbiAgICAvLyBGb2N1cyBwcmltYSBkZWwgY2xpYzogYWxsYSBjaGl1c3VyYSB0b3JuYSBxdWksIG5vbiBzdSA8Ym9keT4gKGlsIGxpbmsgbm9uIGMnw6ggcGnDuSlcbiAgICBidXR0b24uZm9jdXMoeyBwcmV2ZW50U2Nyb2xsOiB0cnVlIH0pO1xuICAgIGJ1dHRvbi5jbGljaygpO1xuICAgIGF3YWl0IHdpdGhUaW1lb3V0KG9wZW5lZCwgT1BFTl9USU1FT1VUKTtcbiAgfSBjYXRjaCB7XG4gICAgd2luZG93LmxvY2F0aW9uLmhyZWYgPSBmYWxsYmFja1VybDtcbiAgfSBmaW5hbGx5IHtcbiAgICBhY2NvdW50LnJlbW92ZUF0dHJpYnV0ZSgnYXJpYS1idXN5Jyk7XG4gIH1cbn1cblxuLyoqXG4gKiBAcGFyYW0ge0hUTUxFbGVtZW50fSByb290IGhlYWRlclxuICogQHBhcmFtIHtBYm9ydFNpZ25hbH0gc2lnbmFsXG4gKiBAcGFyYW0geygpID0+IHZvaWR9IFtvbk1vdW50XSBjaGlhbWF0byBkb3BvIGwnaW5zZXJpbWVudG8gZGVsIGNvbXBvbmVudGVcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldHVwRGVmZXJyZWRBY2NvdW50KHJvb3QsIHNpZ25hbCwgb25Nb3VudCkge1xuICBjb25zdCB0ZW1wbGF0ZSA9IHJvb3QucXVlcnlTZWxlY3RvcigndGVtcGxhdGVbZGF0YS1hY2NvdW50LXRlbXBsYXRlXScpO1xuICBjb25zdCBsaW5rID0gcm9vdC5xdWVyeVNlbGVjdG9yKCdhW2RhdGEtYWNjb3VudC1mYWxsYmFja10nKTtcbiAgaWYgKCF0ZW1wbGF0ZSB8fCAhbGluaykgcmV0dXJuO1xuXG4gIGxpbmsuc2V0QXR0cmlidXRlKCdhcmlhLWhhc3BvcHVwJywgJ2RpYWxvZycpO1xuICBsZXQgYWNjb3VudCA9IG51bGw7XG5cbiAgY29uc3QgbW91bnQgPSAoKSA9PiB7XG4gICAgaWYgKGFjY291bnQpIHJldHVybiBhY2NvdW50O1xuICAgIGFjY291bnQgPSB0ZW1wbGF0ZS5jb250ZW50LnF1ZXJ5U2VsZWN0b3IoJ3Nob3BpZnktYWNjb3VudCcpPy5jbG9uZU5vZGUodHJ1ZSkgPz8gbnVsbDtcbiAgICBpZiAoIWFjY291bnQpIHJldHVybiBudWxsO1xuICAgIGxpbmsucmVwbGFjZVdpdGgoYWNjb3VudCk7XG4gICAgdGVtcGxhdGUucmVtb3ZlKCk7XG4gICAgbG9hZEFjY291bnRTY3JpcHQoKTtcbiAgICBvbk1vdW50Py4oKTtcbiAgICByZXR1cm4gYWNjb3VudDtcbiAgfTtcblxuICAvLyBJbCBwYWNjaGV0dG8gZGEgc29sbyBub24gYXZ2aWEgaWwgbG9naW4gY29uIFNob3A6IHNpIHB1w7Igc2NhcmljYXJlIGdpw6AgYWxsYSBwcmVzc2lvbmVcbiAgbGluay5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIGxvYWRBY2NvdW50U2NyaXB0LCB7IHNpZ25hbCwgb25jZTogdHJ1ZSB9KTtcbiAgbGluay5hZGRFdmVudExpc3RlbmVyKFxuICAgICdwb2ludGVyZW50ZXInLFxuICAgIChldmVudCkgPT4ge1xuICAgICAgaWYgKGV2ZW50LnBvaW50ZXJUeXBlID09PSAnbW91c2UnKSBtb3VudCgpO1xuICAgIH0sXG4gICAgeyBzaWduYWwgfSxcbiAgKTtcbiAgbGluay5hZGRFdmVudExpc3RlbmVyKFxuICAgICdjbGljaycsXG4gICAgKGV2ZW50KSA9PiB7XG4gICAgICBpZiAoZXZlbnQubWV0YUtleSB8fCBldmVudC5jdHJsS2V5IHx8IGV2ZW50LnNoaWZ0S2V5IHx8IGV2ZW50LmFsdEtleSB8fCBldmVudC5idXR0b24gIT09IDApIHJldHVybjtcbiAgICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBjb25zdCBtb3VudGVkID0gbW91bnQoKTtcbiAgICAgIGlmIChtb3VudGVkKSBvcGVuQWNjb3VudChtb3VudGVkLCBsaW5rLmhyZWYpO1xuICAgICAgZWxzZSB3aW5kb3cubG9jYXRpb24uaHJlZiA9IGxpbmsuaHJlZjtcbiAgICB9LFxuICAgIHsgc2lnbmFsIH0sXG4gICk7XG59XG4iLCIvKipcbiAqIDxzaXRlLWhlYWRlcj4gKHNlY3Rpb25zL2hlYWRlci5saXF1aWQpLCBpbXBvcnRhdG8gZGEgdGhlbWUuanMuIElsIG1hcmt1cCBmdW56aW9uYSBzZW56YSBKUyAocG9wb3ZlciBuYXRpdmksXG4gKiA8ZGV0YWlscz4pOiBxdWkgYXBlcnR1cmEgYWwgcGFzc2FnZ2lvIGRlbCBtb3VzZSwgcG9zaXppb25lIGRlaSBwYW5uZWxsaSwgaGVhZGVyIGEgc2NvbXBhcnNhIGUgdHJhc3BhcmVudGUsXG4gKiByaWNlcmNhIGNhcmljYXRhIGFsbCdpbnRlbnppb25lLCBmaWx0cm8gZGVpIHBhZXNpLCBibG9jY2hpIGRlbCB0aGVtZSBlZGl0b3IsIC0taGVhZGVyLWhlaWdodC5cbiAqXG4gKiBMYXlvdXQ6IG5pZW50ZSBtaXN1cmUgaW4gY29ubmVjdGVkQ2FsbGJhY2sgKGZvcnplcmViYmVybyBpbCBwcmltbyBsYXlvdXQpOiBtaXN1cmUgZGFsIFJlc2l6ZU9ic2VydmVyIGVcbiAqIGRhbGwnSW50ZXJzZWN0aW9uT2JzZXJ2ZXI7IG5lZ2xpIGV2ZW50aSBwcmltYSBsZSBsZXR0dXJlLCBwb2kgbGUgc2NyaXR0dXJlLCBzb2xvIHNlIGxvIHN0YXRvIGNhbWJpYS5cbiAqL1xuXG5pbXBvcnQgeyByZWZpbmVBY2NvdW50QXZhdGFyIH0gZnJvbSAnLi9hY2NvdW50LWF2YXRhci5qcyc7XG5pbXBvcnQgeyBzZXR1cERlZmVycmVkQWNjb3VudCB9IGZyb20gJy4vYWNjb3VudC1kZWZlcnJlZC5qcyc7XG5pbXBvcnQgeyB3cmFwRm9jdXMgfSBmcm9tICcuL2ZvY3VzLXdyYXAuanMnO1xuXG5jb25zdCBERVNLVE9QX1FVRVJZID0gJyhtaW4td2lkdGg6IDk5MHB4KSc7IC8vID0gYnJlYWtwb2ludCBsZ1xuLy8gQWxsaW5lYXRhIGEgLS1oZWFkZXItaGVpZ2h0IGRpIHRva2Vucy5jc3NcbmNvbnN0IEhFQURFUl9IRUlHSFRfREVGQVVMVCA9IHsgbmFycm93OiA0LjUsIHdpZGU6IDUgfTsgLy8gcmVtLCBwacO5IDFweCBkaSBib3Jkb1xuY29uc3QgSEVBREVSX0hFSUdIVF9XSURFX1FVRVJZID0gJyh3aWR0aCA+PSA0Ni44NzVyZW0pJztcbmNvbnN0IFNDUk9MTF9USFJFU0hPTEQgPSA4OyAvLyBweCBkaSBzY3JvbGwgbWluaW1pIHBlciBjYW1iaWFyZSBzdGF0byAoZXZpdGEgdHJlbW9saWkpXG5jb25zdCBIT1ZFUl9PUEVOX0RFTEFZID0gMTIwOyAvLyBtczogZXZpdGEgYXBlcnR1cmUgYXR0cmF2ZXJzYW5kbyBsYSBiYXJyYSBjb24gaWwgbW91c2VcbmNvbnN0IEhPVkVSX0NMT1NFX0RFTEFZID0gMjUwOyAvLyBtczogdGVtcG8gcGVyIHBhc3NhcmUgZGFsbGEgdm9jZSBhbCBwYW5uZWxsb1xuY29uc3QgQ09NUEFDVF9XSURUSCA9IDI1NjsgLy8gcHggPSBtZDp3LTY0IGRlbCBwYW5uZWxsbyBjb21wYXR0b1xuY29uc3QgVklFV1BPUlRfTUFSR0lOID0gMTY7XG5cbmNsYXNzIFNpdGVIZWFkZXIgZXh0ZW5kcyBIVE1MRWxlbWVudCB7XG4gIGNvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMuc2VjdGlvbiA9IHRoaXMuY2xvc2VzdCgnLnNlY3Rpb24taGVhZGVyJykgPz8gdGhpcztcbiAgICB0aGlzLmRyYXdlciA9IHRoaXMucXVlcnlTZWxlY3RvcignZGV0YWlscy5oZWFkZXItZHJhd2VyJyk7XG4gICAgdGhpcy5wYW5lbHMgPSBBcnJheS5mcm9tKHRoaXMucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtaGVhZGVyLXBhbmVsXScpKTtcbiAgICB0aGlzLnRyaWdnZXJzID0gQXJyYXkuZnJvbSh0aGlzLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWhlYWRlci10cmlnZ2VyXScpKTtcbiAgICB0aGlzLmhpZ2hsaWdodCA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtbmF2LWhpZ2hsaWdodF0nKTtcbiAgICB0aGlzLmRlc2t0b3BRdWVyeSA9IHdpbmRvdy5tYXRjaE1lZGlhKERFU0tUT1BfUVVFUlkpO1xuICAgIHRoaXMuYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gICAgY29uc3Qgc2lnbmFsID0gdGhpcy5hYm9ydC5zaWduYWw7XG5cbiAgICB0aGlzLmRyYXdlcj8uYWRkRXZlbnRMaXN0ZW5lcigndG9nZ2xlJywgKCkgPT4gdGhpcy5vbkRyYXdlclRvZ2dsZSgpLCB7IHNpZ25hbCB9KTtcbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGV2ZW50KSA9PiB0aGlzLm9uS2V5ZG93bihldmVudCksIHsgc2lnbmFsIH0pO1xuICAgIHRoaXMuZGVza3RvcFF1ZXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsICgpID0+IHRoaXMub25CcmVha3BvaW50Q2hhbmdlKCksIHsgc2lnbmFsIH0pO1xuICAgIC8vIE5lbGwnZXZlbnRvLCBub24gaW4gdW4gcmVxdWVzdEFuaW1hdGlvbkZyYW1lOiBsw6wgbGUgbGV0dHVyZSBhcnJpdmVyZWJiZXJvIGRvcG8gZ2xpIHN0aWxpIHNjcml0dGkgZGEgTW90aW9uIGVcbiAgICAvLyBMZW5pcyBlIGZvcnplcmViYmVybyBpbCBsYXlvdXQuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Njcm9sbCcsICgpID0+IHRoaXMub25TY3JvbGwoKSwgeyBwYXNzaXZlOiB0cnVlLCBzaWduYWwgfSk7XG5cbiAgICB0aGlzLnBhbmVscy5mb3JFYWNoKChwYW5lbCkgPT4ge1xuICAgICAgcGFuZWwuYWRkRXZlbnRMaXN0ZW5lcignYmVmb3JldG9nZ2xlJywgKGV2ZW50KSA9PiBldmVudC5uZXdTdGF0ZSA9PT0gJ29wZW4nICYmIHRoaXMucG9zaXRpb25QYW5lbChwYW5lbCksIHsgc2lnbmFsIH0pO1xuICAgICAgcGFuZWwuYWRkRXZlbnRMaXN0ZW5lcigndG9nZ2xlJywgKCkgPT4gdGhpcy5zeW5jTWVudVN0YXRlKCksIHsgc2lnbmFsIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zZXR1cEhvdmVyKHNpZ25hbCk7XG4gICAgdGhpcy5zZXR1cEhpZ2hsaWdodChzaWduYWwpO1xuICAgIHRoaXMuc2V0dXBPdmVybGF5KHNpZ25hbCk7XG4gICAgdGhpcy5zZXR1cExvY2FsaXphdGlvbkZpbHRlcihzaWduYWwpO1xuICAgIHRoaXMuc2V0dXBTZWFyY2goc2lnbmFsKTtcbiAgICByZWZpbmVBY2NvdW50QXZhdGFyKHRoaXMpO1xuICAgIHNldHVwRGVmZXJyZWRBY2NvdW50KHRoaXMsIHNpZ25hbCwgKCkgPT4gcmVmaW5lQWNjb3VudEF2YXRhcih0aGlzKSk7XG5cbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdzaG9waWZ5OmJsb2NrOnNlbGVjdCcsIChldmVudCkgPT4gdGhpcy5vbkJsb2NrU2VsZWN0KGV2ZW50LCB0cnVlKSwgeyBzaWduYWwgfSk7XG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignc2hvcGlmeTpibG9jazpkZXNlbGVjdCcsIChldmVudCkgPT4gdGhpcy5vbkJsb2NrU2VsZWN0KGV2ZW50LCBmYWxzZSksIHsgc2lnbmFsIH0pO1xuXG4gICAgdGhpcy5yZXNpemVPYnNlcnZlciA9IG5ldyBSZXNpemVPYnNlcnZlcigoZW50cmllcykgPT4gdGhpcy5vblJlc2l6ZShlbnRyaWVzKSk7XG4gICAgdGhpcy5yZXNpemVPYnNlcnZlci5vYnNlcnZlKHRoaXMuc2VjdGlvbik7XG4gICAgaWYgKHRoaXMuc2VjdGlvbiAhPT0gdGhpcykgdGhpcy5yZXNpemVPYnNlcnZlci5vYnNlcnZlKHRoaXMpO1xuICB9XG5cbiAgZGlzY29ubmVjdGVkQ2FsbGJhY2soKSB7XG4gICAgdGhpcy5hYm9ydD8uYWJvcnQoKTtcbiAgICB0aGlzLnJlc2l6ZU9ic2VydmVyPy5kaXNjb25uZWN0KCk7XG4gICAgdGhpcy5vdmVybGF5T2JzZXJ2ZXI/LmRpc2Nvbm5lY3QoKTtcbiAgICB0aGlzLm92ZXJsYXlPYnNlcnZlciA9IG51bGw7XG4gICAgY2xlYXJUaW1lb3V0KHRoaXMub3BlblRpbWVyKTtcbiAgICBjbGVhclRpbWVvdXQodGhpcy5jbG9zZVRpbWVyKTtcbiAgICB0aGlzLnNlY3Rpb24/LnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS1oZWFkZXItaGlkZGVuJyk7XG4gIH1cblxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIEFsdGV6emEgKi9cblxuICAvKipcbiAgICogUHJpbW8gUmVzaXplT2JzZXJ2ZXIgZGVsbGEgcGFnaW5hIChoZWFkZXIuanMgw6ggaWwgcHJpbW8gbW9kdWxvIGRpIHRoZW1lLmpzKTogcXVpIGlsIGxheW91dCDDqCBwdWxpdG8uIFByaW1hIHR1dHRlXG4gICAqIGxlIGxldHR1cmUsIHBvaSBsZSBzY3JpdHR1cmUsIHBlcmNow6kgbGUgY2FsbGJhY2sgZGVnbGkgYWx0cmkgb2JzZXJ2ZXIgdmVuZ29ubyBkb3BvLlxuICAgKi9cbiAgb25SZXNpemUoZW50cmllcykge1xuICAgIHRoaXMubGFzdFNjcm9sbFkgPz89IHdpbmRvdy5zY3JvbGxZO1xuICAgIGxldCBzZWN0aW9uSGVpZ2h0ID0gbnVsbDtcbiAgICBmb3IgKGNvbnN0IGVudHJ5IG9mIGVudHJpZXMpIHtcbiAgICAgIGNvbnN0IGhlaWdodCA9IGVudHJ5LmJvcmRlckJveFNpemU/LlswXT8uYmxvY2tTaXplID8/IGVudHJ5LnRhcmdldC5vZmZzZXRIZWlnaHQ7XG4gICAgICBpZiAoZW50cnkudGFyZ2V0ID09PSB0aGlzLnNlY3Rpb24pIHNlY3Rpb25IZWlnaHQgPSBoZWlnaHQ7XG4gICAgICBpZiAoZW50cnkudGFyZ2V0ID09PSB0aGlzKSB0aGlzLm93bkhlaWdodCA9IE1hdGgucm91bmQoaGVpZ2h0KTtcbiAgICB9XG4gICAgY29uc3QgZHJhd2VyQm90dG9tID0gdGhpcy5kcmF3ZXI/Lm9wZW4gPyB0aGlzLm1lYXN1cmVIZWFkZXJCb3R0b20oKSA6IG51bGw7XG4gICAgaWYgKHNlY3Rpb25IZWlnaHQgIT09IG51bGwpIHRoaXMud3JpdGVIZWFkZXJIZWlnaHQoc2VjdGlvbkhlaWdodCk7XG4gICAgaWYgKGRyYXdlckJvdHRvbSAhPT0gbnVsbCkgdGhpcy53cml0ZUhlYWRlckJvdHRvbShkcmF3ZXJCb3R0b20pO1xuICAgIC8vIElsIG1hcmdpbmUgZGVsbCdvYnNlcnZlciBkZWxsYSBoZXJvIMOoIGwnYWx0ZXp6YSBkZWxsJ2hlYWRlclxuICAgIGlmICh0aGlzLm92ZXJsYXlUYXJnZXQgJiYgdGhpcy5vd25IZWlnaHQgIT09IHRoaXMub3ZlcmxheUhlaWdodCkgdGhpcy5vYnNlcnZlT3ZlcmxheSgpO1xuICB9XG5cbiAgLyoqXG4gICAqIFNjcml2ZSAtLWhlYWRlci1oZWlnaHQgc29sbyBzZSBkaXZlcnNhIGRhIHF1ZWxsYSBpbiB2aWdvcmUgKGFuY2hlIGRhbCBkZWZhdWx0IGRpIHRva2Vucy5jc3MpOiB1bmEgdmFyaWFiaWxlIHN1XG4gICAqIDpyb290IHJpY2FsY29sYSBsbyBzdGlsZSBkaSB0dXR0YSBsYSBwYWdpbmEuXG4gICAqL1xuICB3cml0ZUhlYWRlckhlaWdodChoZWlnaHQpIHtcbiAgICBjb25zdCByb290ID0gZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50O1xuICAgIGNvbnN0IHZhbHVlID0gYCR7TWF0aC5yb3VuZChoZWlnaHQpfXB4YDtcbiAgICBjb25zdCBpbmxpbmUgPSByb290LnN0eWxlLmdldFByb3BlcnR5VmFsdWUoJy0taGVhZGVyLWhlaWdodCcpO1xuICAgIGlmIChpbmxpbmUgPT09IHZhbHVlKSByZXR1cm47XG4gICAgaWYgKCFpbmxpbmUpIHtcbiAgICAgIGNvbnN0IHJlbSA9IHBhcnNlRmxvYXQoZ2V0Q29tcHV0ZWRTdHlsZShyb290KS5mb250U2l6ZSkgfHwgMTY7XG4gICAgICBjb25zdCB3aWRlID0gd2luZG93Lm1hdGNoTWVkaWEoSEVBREVSX0hFSUdIVF9XSURFX1FVRVJZKS5tYXRjaGVzO1xuICAgICAgY29uc3QgZmFsbGJhY2sgPSAod2lkZSA/IEhFQURFUl9IRUlHSFRfREVGQVVMVC53aWRlIDogSEVBREVSX0hFSUdIVF9ERUZBVUxULm5hcnJvdykgKiByZW0gKyAxO1xuICAgICAgaWYgKE1hdGguYWJzKGhlaWdodCAtIGZhbGxiYWNrKSA8IDAuNSkgcmV0dXJuO1xuICAgIH1cbiAgICByb290LnN0eWxlLnNldFByb3BlcnR5KCctLWhlYWRlci1oZWlnaHQnLCB2YWx1ZSk7XG4gIH1cblxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gUGFubmVsbGkgKi9cblxuICBnZXQgb3BlblBhbmVsKCkge1xuICAgIHJldHVybiB0aGlzLnBhbmVscy5maW5kKChwYW5lbCkgPT4gcGFuZWwubWF0Y2hlcygnOnBvcG92ZXItb3BlbicpKTtcbiAgfVxuXG4gIHBhbmVsRm9yKHRyaWdnZXIpIHtcbiAgICByZXR1cm4gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQodHJpZ2dlci5nZXRBdHRyaWJ1dGUoJ3BvcG92ZXJ0YXJnZXQnKSk7XG4gIH1cblxuICB0cmlnZ2VyRm9yKHBhbmVsKSB7XG4gICAgcmV0dXJuIHRoaXMudHJpZ2dlcnMuZmluZCgodHJpZ2dlcikgPT4gdHJpZ2dlci5nZXRBdHRyaWJ1dGUoJ3BvcG92ZXJ0YXJnZXQnKSA9PT0gcGFuZWwuaWQpO1xuICB9XG5cbiAgLyoqIFBhbm5lbGxvIHNvdHRvIGlsIGJvcmRvIGRlbGwnaGVhZGVyLiBUdXR0ZSBsZSBtaXN1cmUgcHJpbWEgZGVsbGUgc2NyaXR0dXJlIChhbHRyaW1lbnRpIGxheW91dCBmb3J6YXRvKS4gKi9cbiAgcG9zaXRpb25QYW5lbChwYW5lbCkge1xuICAgIGNvbnN0IGJvdHRvbSA9IHRoaXMubWVhc3VyZUhlYWRlckJvdHRvbSgpO1xuICAgIGxldCBsZWZ0ID0gbnVsbDtcbiAgICBpZiAocGFuZWwuZGF0YXNldC5oZWFkZXJQYW5lbCA9PT0gJ2NvbXBhY3QnKSB7XG4gICAgICAvLyBWb2NlIGRlbCBtZW51IG8sIHBlciBwYWVzZS9saW5ndWEsIGlsIHB1bHNhbnRlIHZpc2liaWxlIGNoZSBhcHJlIGlsIHBhbm5lbGxvXG4gICAgICBjb25zdCB0cmlnZ2VyID1cbiAgICAgICAgdGhpcy50cmlnZ2VyRm9yKHBhbmVsKSA/P1xuICAgICAgICBBcnJheS5mcm9tKHRoaXMucXVlcnlTZWxlY3RvckFsbChgW3BvcG92ZXJ0YXJnZXQ9XCIke3BhbmVsLmlkfVwiXTpub3QoW3BvcG92ZXJ0YXJnZXRhY3Rpb249XCJoaWRlXCJdKWApKS5maW5kKFxuICAgICAgICAgIChidXR0b24pID0+IGJ1dHRvbi5nZXRDbGllbnRSZWN0cygpLmxlbmd0aCA+IDAsXG4gICAgICAgICk7XG4gICAgICBpZiAodHJpZ2dlcikge1xuICAgICAgICBjb25zdCB3aWR0aCA9IE51bWJlcihwYW5lbC5kYXRhc2V0LnBhbmVsV2lkdGgpIHx8IENPTVBBQ1RfV0lEVEg7XG4gICAgICAgIGNvbnN0IG1heExlZnQgPSBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQuY2xpZW50V2lkdGggLSB3aWR0aCAtIFZJRVdQT1JUX01BUkdJTjtcbiAgICAgICAgbGVmdCA9IE1hdGgucm91bmQoTWF0aC5tYXgoVklFV1BPUlRfTUFSR0lOLCBNYXRoLm1pbih0cmlnZ2VyLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpLmxlZnQsIG1heExlZnQpKSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy53cml0ZUhlYWRlckJvdHRvbShib3R0b20pO1xuICAgIGlmIChsZWZ0ICE9PSBudWxsICYmIGxlZnQgIT09IHRoaXMucGFuZWxMZWZ0KSB7XG4gICAgICB0aGlzLnBhbmVsTGVmdCA9IGxlZnQ7XG4gICAgICB0aGlzLnN0eWxlLnNldFByb3BlcnR5KCctLXBhbmVsLWxlZnQnLCBgJHtsZWZ0fXB4YCk7XG4gICAgfVxuICB9XG5cbiAgbWVhc3VyZUhlYWRlckJvdHRvbSgpIHtcbiAgICByZXR1cm4gTWF0aC5tYXgoMCwgTWF0aC5yb3VuZCh0aGlzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpLmJvdHRvbSkpO1xuICB9XG5cbiAgd3JpdGVIZWFkZXJCb3R0b20oYm90dG9tKSB7XG4gICAgaWYgKGJvdHRvbSA9PT0gdGhpcy5oZWFkZXJCb3R0b20pIHJldHVybjtcbiAgICB0aGlzLmhlYWRlckJvdHRvbSA9IGJvdHRvbTtcbiAgICB0aGlzLnN0eWxlLnNldFByb3BlcnR5KCctLWhlYWRlci1ib3R0b20nLCBgJHtib3R0b219cHhgKTtcbiAgfVxuXG4gIC8qKiBTdGF0byBsZXR0byBkYWwgRE9NIChnbGkgZXZlbnRpIHRvZ2dsZSBhcnJpdmFubyBkb3BvLCBhbmNoZSBwYXNzYW5kbyBkYSB1biBwYW5uZWxsbyBhbGwnYWx0cm8pLiAqL1xuICBzeW5jTWVudVN0YXRlKCkge1xuICAgIGNvbnN0IG9wZW4gPSB0aGlzLm9wZW5QYW5lbDtcbiAgICAvLyBQcmltYSBsJ2V2aWRlbnppYXppb25lLCBjaGUgbWlzdXJhIGxlIHZvY2k6IGRvcG8gbGUgc2NyaXR0dXJlIGZvcnplcmViYmUgaWwgbGF5b3V0XG4gICAgaWYgKCF0aGlzLnBvaW50ZXJJbk5hdikgdGhpcy5tb3ZlSGlnaGxpZ2h0KG9wZW4gJiYgdGhpcy50cmlnZ2VyRm9yKG9wZW4pKTtcbiAgICB0aGlzLnRyaWdnZXJzLmZvckVhY2goKHRyaWdnZXIpID0+IHRyaWdnZXIudG9nZ2xlQXR0cmlidXRlKCdkYXRhLW9wZW4nLCB0aGlzLnBhbmVsRm9yKHRyaWdnZXIpID09PSBvcGVuKSk7XG4gICAgaWYgKG9wZW4pIHtcbiAgICAgIHRoaXMuZGF0YXNldC5tZW51T3BlbiA9IG9wZW4uZGF0YXNldC5oZWFkZXJQYW5lbCA9PT0gJ2NvbXBhY3QnID8gJ2NvbXBhY3QnIDogJ21lZ2EnO1xuICAgICAgdGhpcy5zaG93KCk7IC8vIGwnaGVhZGVyIHJlc3RhIHZpc2liaWxlIGNvbiB1biBwYW5uZWxsbyBhcGVydG9cbiAgICB9IGVsc2Uge1xuICAgICAgZGVsZXRlIHRoaXMuZGF0YXNldC5tZW51T3BlbjtcbiAgICAgIHRoaXMub3BlbmVkQnlIb3ZlciA9IG51bGw7XG4gICAgfVxuICAgIHRoaXMudXBkYXRlU29saWQoKTtcbiAgfVxuXG4gIGhpZGVQYW5lbHMoKSB7XG4gICAgdGhpcy5vcGVuUGFuZWw/LmhpZGVQb3BvdmVyKCk7XG4gIH1cblxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBBcGVydHVyYSBhbCBwYXNzYWdnaW8gZGVsIG1vdXNlICovXG5cbiAgc2V0dXBIb3ZlcihzaWduYWwpIHtcbiAgICBpZiAoIXRoaXMuaGFzQXR0cmlidXRlKCdkYXRhLWhvdmVyLW9wZW4nKSkgcmV0dXJuO1xuICAgIGNvbnN0IGlzTW91c2UgPSAoZXZlbnQpID0+IGV2ZW50LnBvaW50ZXJUeXBlID09PSAnbW91c2UnICYmIHRoaXMuZGVza3RvcFF1ZXJ5Lm1hdGNoZXM7XG5cbiAgICB0aGlzLnRyaWdnZXJzLmZvckVhY2goKHRyaWdnZXIpID0+IHtcbiAgICAgIHRyaWdnZXIuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmVudGVyJywgKGV2ZW50KSA9PiBpc01vdXNlKGV2ZW50KSAmJiB0aGlzLmhvdmVyT3Blbih0cmlnZ2VyKSwgeyBzaWduYWwgfSk7XG4gICAgICB0cmlnZ2VyLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsIChldmVudCkgPT4gaXNNb3VzZShldmVudCkgJiYgdGhpcy5zY2hlZHVsZUNsb3NlKCksIHsgc2lnbmFsIH0pO1xuICAgICAgdHJpZ2dlci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChldmVudCkgPT4gdGhpcy5vblRyaWdnZXJDbGljayhldmVudCwgdHJpZ2dlciksIHsgc2lnbmFsIH0pO1xuICAgIH0pO1xuICAgIHRoaXMucGFuZWxzLmZvckVhY2goKHBhbmVsKSA9PiB7XG4gICAgICBwYW5lbC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZW50ZXInLCAoZXZlbnQpID0+IGlzTW91c2UoZXZlbnQpICYmIGNsZWFyVGltZW91dCh0aGlzLmNsb3NlVGltZXIpLCB7IHNpZ25hbCB9KTtcbiAgICAgIHBhbmVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsIChldmVudCkgPT4gaXNNb3VzZShldmVudCkgJiYgdGhpcy5zY2hlZHVsZUNsb3NlKCksIHsgc2lnbmFsIH0pO1xuICAgIH0pO1xuICAgIC8vIExlIGFsdHJlIHZvY2kgZGVsIG1lbnUgY2hpdWRvbm8gaWwgcGFubmVsbG8gYXBlcnRvXG4gICAgdGhpcy5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1oZWFkZXItbmF2XSBhJykuZm9yRWFjaCgobGluaykgPT4ge1xuICAgICAgbGluay5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZW50ZXInLCAoZXZlbnQpID0+IGlzTW91c2UoZXZlbnQpICYmIHRoaXMuc2NoZWR1bGVDbG9zZSg4MCksIHsgc2lnbmFsIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgaG92ZXJPcGVuKHRyaWdnZXIpIHtcbiAgICBjbGVhclRpbWVvdXQodGhpcy5jbG9zZVRpbWVyKTtcbiAgICBjbGVhclRpbWVvdXQodGhpcy5vcGVuVGltZXIpO1xuICAgIGNvbnN0IHBhbmVsID0gdGhpcy5wYW5lbEZvcih0cmlnZ2VyKTtcbiAgICBpZiAoIXBhbmVsIHx8IHBhbmVsLm1hdGNoZXMoJzpwb3BvdmVyLW9wZW4nKSkgcmV0dXJuO1xuICAgIC8vIERhIHVuIHBhbm5lbGxvIGFsbCdhbHRybzogc3ViaXRvLCBzZW56YSByaXRhcmRvXG4gICAgY29uc3QgZGVsYXkgPSB0aGlzLm9wZW5QYW5lbCA/IDAgOiBIT1ZFUl9PUEVOX0RFTEFZO1xuICAgIHRoaXMub3BlblRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAocGFuZWwubWF0Y2hlcygnOnBvcG92ZXItb3BlbicpKSByZXR1cm47XG4gICAgICB0aGlzLm9wZW5lZEJ5SG92ZXIgPSBwYW5lbDtcbiAgICAgIHBhbmVsLnNob3dQb3BvdmVyKHsgc291cmNlOiB0cmlnZ2VyIH0pO1xuICAgIH0sIGRlbGF5KTtcbiAgfVxuXG4gIHNjaGVkdWxlQ2xvc2UoZGVsYXkgPSBIT1ZFUl9DTE9TRV9ERUxBWSkge1xuICAgIGNsZWFyVGltZW91dCh0aGlzLm9wZW5UaW1lcik7XG4gICAgY2xlYXJUaW1lb3V0KHRoaXMuY2xvc2VUaW1lcik7XG4gICAgdGhpcy5jbG9zZVRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBjb25zdCBvcGVuID0gdGhpcy5vcGVuUGFuZWw7XG4gICAgICAvLyBTb2xvIGlsIHBhbm5lbGxvIGFwZXJ0byBkYWwgbW91c2U6IHF1ZWxsaSBhcGVydGkgY29uIGNsaWMsIHRvY2NvIG8gdGFzdGllcmEgcmVzdGFuby4gTWFpIGNvbiBpbCBmb2N1cyBkZW50cm8uXG4gICAgICBpZiAob3BlbiAmJiBvcGVuID09PSB0aGlzLm9wZW5lZEJ5SG92ZXIgJiYgIW9wZW4uY29udGFpbnMoZG9jdW1lbnQuYWN0aXZlRWxlbWVudCkpIG9wZW4uaGlkZVBvcG92ZXIoKTtcbiAgICB9LCBkZWxheSk7XG4gIH1cblxuICAvKiogQ2xpYyBzdSB1bmEgdm9jZSBnacOgIGFwZXJ0YSBkYWwgcGFzc2FnZ2lvIGRlbCBtb3VzZTogcmVzdGEgYXBlcnRhIChzZW56YSwgaWwgY2xpYyBsYSByaWNoaXVkZXJlYmJlKS4gKi9cbiAgb25UcmlnZ2VyQ2xpY2soZXZlbnQsIHRyaWdnZXIpIHtcbiAgICBjbGVhclRpbWVvdXQodGhpcy5vcGVuVGltZXIpO1xuICAgIGNvbnN0IHBhbmVsID0gdGhpcy5wYW5lbEZvcih0cmlnZ2VyKTtcbiAgICBpZiAocGFuZWwgJiYgcGFuZWwgPT09IHRoaXMub3BlbmVkQnlIb3ZlciAmJiBwYW5lbC5tYXRjaGVzKCc6cG9wb3Zlci1vcGVuJykpIHtcbiAgICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLm9wZW5lZEJ5SG92ZXIgPSBudWxsO1xuICAgIH1cbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gRXZpZGVuemlhemlvbmUgZGVsIG1lbnUgKi9cblxuICBzZXR1cEhpZ2hsaWdodChzaWduYWwpIHtcbiAgICBjb25zdCBsaXN0ID0gdGhpcy5oaWdobGlnaHQ/LnBhcmVudEVsZW1lbnQ7XG4gICAgaWYgKCFsaXN0KSByZXR1cm47XG4gICAgbGlzdC5xdWVyeVNlbGVjdG9yQWxsKCc6c2NvcGUgPiBsaSA+IDppcyhhLCBidXR0b24pJykuZm9yRWFjaCgoaXRlbSkgPT4ge1xuICAgICAgaXRlbS5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZW50ZXInLCAoKSA9PiB0aGlzLm1vdmVIaWdobGlnaHQoaXRlbSksIHsgc2lnbmFsIH0pO1xuICAgICAgaXRlbS5hZGRFdmVudExpc3RlbmVyKCdmb2N1cycsICgpID0+IHRoaXMubW92ZUhpZ2hsaWdodChpdGVtKSwgeyBzaWduYWwgfSk7XG4gICAgfSk7XG4gICAgbGlzdC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZW50ZXInLCAoKSA9PiAodGhpcy5wb2ludGVySW5OYXYgPSB0cnVlKSwgeyBzaWduYWwgfSk7XG4gICAgbGlzdC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCAoKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJJbk5hdiA9IGZhbHNlO1xuICAgICAgY29uc3Qgb3BlbiA9IHRoaXMub3BlblBhbmVsO1xuICAgICAgdGhpcy5tb3ZlSGlnaGxpZ2h0KG9wZW4gJiYgdGhpcy50cmlnZ2VyRm9yKG9wZW4pKTtcbiAgICB9LCB7IHNpZ25hbCB9KTtcbiAgICBsaXN0LmFkZEV2ZW50TGlzdGVuZXIoJ2ZvY3Vzb3V0JywgKGV2ZW50KSA9PiB7XG4gICAgICBpZiAoIWxpc3QuY29udGFpbnMoZXZlbnQucmVsYXRlZFRhcmdldCkgJiYgIXRoaXMub3BlblBhbmVsKSB0aGlzLm1vdmVIaWdobGlnaHQobnVsbCk7XG4gICAgfSwgeyBzaWduYWwgfSk7XG4gIH1cblxuICBtb3ZlSGlnaGxpZ2h0KHRhcmdldCkge1xuICAgIGNvbnN0IGhpZ2hsaWdodCA9IHRoaXMuaGlnaGxpZ2h0O1xuICAgIGlmICghaGlnaGxpZ2h0KSByZXR1cm47XG4gICAgaWYgKCF0YXJnZXQpIHtcbiAgICAgIGhpZ2hsaWdodC5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtdmlzaWJsZScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBsaXN0ID0gaGlnaGxpZ2h0LnBhcmVudEVsZW1lbnQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgcmVjdCA9IHRhcmdldC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAvLyBQcmltYSBjb21wYXJzYTogYXBwYXJlIHN1bGxhIHZvY2UsIHNlbnphIHNjb3JyZXJlIGRhbGxhIHBvc2l6aW9uZSBwcmVjZWRlbnRlXG4gICAgY29uc3QgYXBwZWFyaW5nID0gIWhpZ2hsaWdodC5oYXNBdHRyaWJ1dGUoJ2RhdGEtdmlzaWJsZScpO1xuICAgIGlmIChhcHBlYXJpbmcpIGhpZ2hsaWdodC5zdHlsZS50cmFuc2l0aW9uUHJvcGVydHkgPSAnb3BhY2l0eSc7XG4gICAgaGlnaGxpZ2h0LnN0eWxlLnNldFByb3BlcnR5KCctLWhpZ2hsaWdodC14JywgYCR7cmVjdC5sZWZ0IC0gbGlzdC5sZWZ0fXB4YCk7XG4gICAgaGlnaGxpZ2h0LnN0eWxlLnNldFByb3BlcnR5KCctLWhpZ2hsaWdodC15JywgYCR7cmVjdC50b3AgLSBsaXN0LnRvcH1weGApO1xuICAgIGhpZ2hsaWdodC5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1oaWdobGlnaHQtdycsIGAke3JlY3Qud2lkdGh9cHhgKTtcbiAgICBoaWdobGlnaHQuc3R5bGUuc2V0UHJvcGVydHkoJy0taGlnaGxpZ2h0LWgnLCBgJHtyZWN0LmhlaWdodH1weGApO1xuICAgIGhpZ2hsaWdodC5zZXRBdHRyaWJ1dGUoJ2RhdGEtdmlzaWJsZScsICcnKTtcbiAgICBpZiAoYXBwZWFyaW5nKSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gaGlnaGxpZ2h0LnN0eWxlLnJlbW92ZVByb3BlcnR5KCd0cmFuc2l0aW9uLXByb3BlcnR5JykpO1xuICB9XG5cbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gUmljZXJjYSAqL1xuXG4gIC8qKiBwcmVkaWN0aXZlLXNlYXJjaC5qcyBzaSBzY2FyaWNhIGFsbCdpbnRlbnppb25lIGRpIGNlcmNhcmUgbyBhbGwnYXBlcnR1cmEgZGVsIHBhbm5lbGxvLiAqL1xuICBzZXR1cFNlYXJjaChzaWduYWwpIHtcbiAgICBjb25zdCBwYW5lbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdIZWFkZXJTZWFyY2gnKTtcbiAgICBpZiAoIXBhbmVsPy5xdWVyeVNlbGVjdG9yKCdwcmVkaWN0aXZlLXNlYXJjaFtkYXRhLXVybF0nKSkgcmV0dXJuO1xuICAgIGNvbnN0IGxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLnNlYXJjaE1vZHVsZSA/Pz0gaW1wb3J0KCcuL3ByZWRpY3RpdmUtc2VhcmNoLmpzJyk7XG4gICAgfTtcbiAgICB0aGlzLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLXNlYXJjaC10cmlnZ2VyXScpLmZvckVhY2goKHRyaWdnZXIpID0+IHtcbiAgICAgIGZvciAoY29uc3QgdHlwZSBvZiBbJ3BvaW50ZXJlbnRlcicsICdmb2N1cycsICdwb2ludGVyZG93biddKSB0cmlnZ2VyLmFkZEV2ZW50TGlzdGVuZXIodHlwZSwgbG9hZCwgeyBzaWduYWwsIG9uY2U6IHRydWUgfSk7XG4gICAgfSk7XG4gICAgcGFuZWwuYWRkRXZlbnRMaXN0ZW5lcignYmVmb3JldG9nZ2xlJywgbG9hZCwgeyBzaWduYWwsIG9uY2U6IHRydWUgfSk7XG4gIH1cblxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gUGFlc2UgZSBsaW5ndWEgKGZpbHRybykgKi9cblxuICBzZXR1cExvY2FsaXphdGlvbkZpbHRlcihzaWduYWwpIHtcbiAgICBjb25zdCBpbnB1dCA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtbG9jYWxpemF0aW9uLWZpbHRlcl0nKTtcbiAgICBjb25zdCBsaXN0ID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1sb2NhbGl6YXRpb24tbGlzdF0nKTtcbiAgICBpZiAoIWlucHV0IHx8ICFsaXN0KSByZXR1cm47XG4gICAgY29uc3QgaXRlbXMgPSBBcnJheS5mcm9tKGxpc3QucXVlcnlTZWxlY3RvckFsbCgnbGlbZGF0YS1uYW1lXScpKTtcbiAgICBjb25zdCBzZXBhcmF0b3IgPSBsaXN0LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWxvY2FsaXphdGlvbi1zZXBhcmF0b3JdJyk7XG4gICAgY29uc3QgZW1wdHkgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWxvY2FsaXphdGlvbi1lbXB0eV0nKTtcblxuICAgIGlucHV0LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgY29uc3QgcXVlcnkgPSBpbnB1dC52YWx1ZS50cmltKCkudG9Mb3dlckNhc2UoKTtcbiAgICAgIGxldCB2aXNpYmxlID0gMDtcbiAgICAgIGl0ZW1zLmZvckVhY2goKGl0ZW0pID0+IHtcbiAgICAgICAgY29uc3QgbWF0Y2ggPSAhcXVlcnkgfHwgaXRlbS5kYXRhc2V0Lm5hbWUuaW5jbHVkZXMocXVlcnkpO1xuICAgICAgICBpdGVtLmhpZGRlbiA9ICFtYXRjaDtcbiAgICAgICAgaWYgKG1hdGNoKSB2aXNpYmxlKys7XG4gICAgICB9KTtcbiAgICAgIGlmIChzZXBhcmF0b3IpIHNlcGFyYXRvci5oaWRkZW4gPSBCb29sZWFuKHF1ZXJ5KTtcbiAgICAgIGVtcHR5Py5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCB2aXNpYmxlID4gMCk7XG4gICAgfSwgeyBzaWduYWwgfSk7XG4gICAgLy8gSW52aW8gbmVsIGNhbXBvOiBzY2VnbGllIGlsIHByaW1vIHBhZXNlIHZpc2liaWxlIGludmVjZSBkaSBpbnZpYXJlIGlsIGZvcm0gdnVvdG9cbiAgICBpbnB1dC5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGV2ZW50KSA9PiB7XG4gICAgICBpZiAoZXZlbnQua2V5ICE9PSAnRW50ZXInKSByZXR1cm47XG4gICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgaXRlbXMuZmluZCgoaXRlbSkgPT4gIWl0ZW0uaGlkZGVuKT8ucXVlcnlTZWxlY3RvcignYnV0dG9uJyk/LmNsaWNrKCk7XG4gICAgfSwgeyBzaWduYWwgfSk7XG4gIH1cblxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gSGVhZGVyIHRyYXNwYXJlbnRlICovXG5cbiAgLyoqIExhIHRyYXNwYXJlbnphIMOoIGRlY2lzYSBpbiBDU1MgKHZhcmlhbnRpIG92ZXJsYXk6KTogcXVpIHNvbG8gcXVhbmRvIHRvcm5hcmUgcGllbm8gKGRhdGEtc29saWQpLiAqL1xuICBzZXR1cE92ZXJsYXkoc2lnbmFsKSB7XG4gICAgaWYgKCF0aGlzLmhhc0F0dHJpYnV0ZSgnZGF0YS10cmFuc3BhcmVudCcpKSByZXR1cm47XG4gICAgdGhpcy5vdmVybGF5VGFyZ2V0ID0gbnVsbDsgLy8gYSBvZ25pIGNvbm5lc3Npb25lOiBsJ29ic2VydmVyIGRlbGxhIGhlcm8gdmEgcmljcmVhdG9cbiAgICB0aGlzLmZpbmRPdmVybGF5VGFyZ2V0KCk7XG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdmb2N1c2luJywgKCkgPT4gdGhpcy51cGRhdGVTb2xpZCgpLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLmFkZEV2ZW50TGlzdGVuZXIoJ2ZvY3Vzb3V0JywgKCkgPT4gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMudXBkYXRlU29saWQoKSksIHsgc2lnbmFsIH0pO1xuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3Nob3BpZnk6c2VjdGlvbjpsb2FkJywgKCkgPT4gKHRoaXMuZmluZE92ZXJsYXlUYXJnZXQoKSwgdGhpcy51cGRhdGVTb2xpZCgpKSwgeyBzaWduYWwgfSk7XG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignc2hvcGlmeTpzZWN0aW9uOnJlb3JkZXInLCAoKSA9PiAodGhpcy5maW5kT3ZlcmxheVRhcmdldCgpLCB0aGlzLnVwZGF0ZVNvbGlkKCkpLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLnVwZGF0ZVNvbGlkKCk7XG4gIH1cblxuICBmaW5kT3ZlcmxheVRhcmdldCgpIHtcbiAgICBjb25zdCB0YXJnZXQgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKCdtYWluID4gLnNob3BpZnktc2VjdGlvbjpmaXJzdC1jaGlsZCBbZGF0YS1oZWFkZXItb3ZlcmxheV0nKTtcbiAgICBpZiAodGFyZ2V0ID09PSB0aGlzLm92ZXJsYXlUYXJnZXQpIHJldHVybjtcbiAgICAvLyBIZXJvIG51b3ZhOiBzaSBwYXJ0ZSB0cmFzcGFyZW50aSBmaW5jaMOpIGwnb2JzZXJ2ZXIgbm9uIHJpc3BvbmRlOyB1bmEgaGVybyByaWNhcmljYXRhIHRpZW5lIGxvIHN0YXRvXG4gICAgaWYgKCF0YXJnZXQpIHRoaXMub3ZlcmxheVBhc3NlZCA9IHRydWU7XG4gICAgZWxzZSBpZiAoIXRoaXMub3ZlcmxheVRhcmdldCkgdGhpcy5vdmVybGF5UGFzc2VkID0gZmFsc2U7XG4gICAgdGhpcy5vdmVybGF5VGFyZ2V0ID0gdGFyZ2V0O1xuICAgIHRoaXMub2JzZXJ2ZU92ZXJsYXkoKTtcbiAgfVxuXG4gIC8qKlxuICAgKiBIZXJvIHBhc3NhdGEgPSBub24gaW50ZXJzZWNhIHBpw7kgbGEgZmluZXN0cmEgc290dG8gbCdoZWFkZXIgKG1hcmdpbmUgbmVnYXRpdm8gPSBhbHRlenphLCBvYnNlcnZlciByaWNyZWF0b1xuICAgKiBxdWFuZG8gY2FtYmlhKS4gYHJvb3Q6IGRvY3VtZW50YDogbmVsbCdpZnJhbWUgZGVsIHRoZW1lIGVkaXRvciBsYSByYWRpY2UgaW1wbGljaXRhIGlnbm9yZXJlYmJlIHJvb3RNYXJnaW4uXG4gICAqL1xuICBvYnNlcnZlT3ZlcmxheSgpIHtcbiAgICB0aGlzLm92ZXJsYXlPYnNlcnZlcj8uZGlzY29ubmVjdCgpO1xuICAgIHRoaXMub3ZlcmxheU9ic2VydmVyID0gbnVsbDtcbiAgICBjb25zdCB0YXJnZXQgPSB0aGlzLm92ZXJsYXlUYXJnZXQ7XG4gICAgaWYgKCF0YXJnZXQgfHwgdGhpcy5vd25IZWlnaHQgPT09IHVuZGVmaW5lZCkgcmV0dXJuO1xuICAgIHRoaXMub3ZlcmxheUhlaWdodCA9IHRoaXMub3duSGVpZ2h0O1xuICAgIHRoaXMub3ZlcmxheU9ic2VydmVyID0gbmV3IEludGVyc2VjdGlvbk9ic2VydmVyKFxuICAgICAgKGVudHJpZXMpID0+IHtcbiAgICAgICAgdGhpcy5vdmVybGF5UGFzc2VkID0gIWVudHJpZXNbZW50cmllcy5sZW5ndGggLSAxXS5pc0ludGVyc2VjdGluZztcbiAgICAgICAgdGhpcy51cGRhdGVTb2xpZCgpO1xuICAgICAgfSxcbiAgICAgIHsgcm9vdDogZG9jdW1lbnQsIHJvb3RNYXJnaW46IGAtJHt0aGlzLm92ZXJsYXlIZWlnaHR9cHggMHB4IDBweCAwcHhgIH0sXG4gICAgKTtcbiAgICB0aGlzLm92ZXJsYXlPYnNlcnZlci5vYnNlcnZlKHRhcmdldCk7XG4gIH1cblxuICB1cGRhdGVTb2xpZCgpIHtcbiAgICBpZiAoIXRoaXMuaGFzQXR0cmlidXRlKCdkYXRhLXRyYW5zcGFyZW50JykpIHJldHVybjtcbiAgICBjb25zdCBwYXNzZWQgPSB0aGlzLm92ZXJsYXlUYXJnZXQ/LmlzQ29ubmVjdGVkID8gdGhpcy5vdmVybGF5UGFzc2VkIDogdHJ1ZTtcbiAgICBjb25zdCBzb2xpZCA9IHBhc3NlZCB8fCBCb29sZWFuKHRoaXMub3BlblBhbmVsKSB8fCBCb29sZWFuKHRoaXMuZHJhd2VyPy5vcGVuKSB8fCB0aGlzLm1hdGNoZXMoJzpoYXMoOmZvY3VzLXZpc2libGUpJyk7XG4gICAgdGhpcy50b2dnbGVBdHRyaWJ1dGUoJ2RhdGEtc29saWQnLCBzb2xpZCk7XG4gIH1cblxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIE1lbnUgbW9iaWxlICovXG5cbiAgb25LZXlkb3duKGV2ZW50KSB7XG4gICAgLy8gU290dG8gaSA5OTBweCBwYW5uZWxsaSBlIGNhc3NldHRvIGNvcHJvbm8gbGEgcGFnaW5hOiBUYWIgZ2lyYSBkZW50cm8gcXVlbGxvIGluIHByaW1vIHBpYW5vXG4gICAgaWYgKGV2ZW50LmtleSA9PT0gJ1RhYicgJiYgIXRoaXMuZGVza3RvcFF1ZXJ5Lm1hdGNoZXMpIHtcbiAgICAgIHdyYXBGb2N1cyhldmVudCwgdGhpcy5vcGVuUGFuZWwgPz8gKHRoaXMuZHJhd2VyPy5vcGVuID8gdGhpcy5kcmF3ZXIgOiBudWxsKSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChldmVudC5rZXkgIT09ICdFc2NhcGUnIHx8ICF0aGlzLmRyYXdlcj8ub3BlbiB8fCB0aGlzLm9wZW5QYW5lbCkgcmV0dXJuO1xuICAgIHRoaXMuZHJhd2VyLm9wZW4gPSBmYWxzZTtcbiAgICB0aGlzLmRyYXdlci5xdWVyeVNlbGVjdG9yKCdzdW1tYXJ5Jyk/LmZvY3VzKCk7XG4gIH1cblxuICBvbkRyYXdlclRvZ2dsZSgpIHtcbiAgICBjb25zdCBvcGVuID0gdGhpcy5kcmF3ZXIub3BlbjtcbiAgICBpZiAob3Blbikge1xuICAgICAgLy8gSWwgYm9yZG8gZGVsbCdoZWFkZXIsIG5vbiBsYSBzdWEgYWx0ZXp6YTogbGEgYmFycmEgYW5udW5jaSBwdcOyIGVzc2VyZSBpbiB2aXN0YVxuICAgICAgdGhpcy53cml0ZUhlYWRlckJvdHRvbSh0aGlzLm1lYXN1cmVIZWFkZXJCb3R0b20oKSk7XG4gICAgICB0aGlzLnNob3coKTtcbiAgICB9XG4gICAgZWxzZSB0aGlzLmhpZGVQYW5lbHMoKTsgLy8gYW5jaGUgaWwgc2Vjb25kbyBsaXZlbGxvXG4gICAgdGhpcy51cGRhdGVTb2xpZCgpO1xuICB9XG5cbiAgb25CcmVha3BvaW50Q2hhbmdlKCkge1xuICAgIHRoaXMuaGlkZVBhbmVscygpO1xuICAgIGlmICh0aGlzLmRlc2t0b3BRdWVyeS5tYXRjaGVzICYmIHRoaXMuZHJhd2VyPy5vcGVuKSB0aGlzLmRyYXdlci5vcGVuID0gZmFsc2U7XG4gIH1cblxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIEhlYWRlciBhIHNjb21wYXJzYSAqL1xuXG4gIG9uU2Nyb2xsKCkge1xuICAgIC8vIExldHR1cmUgcHJpbWEgZGkgb2duaSBzY3JpdHR1cmEuIEwnaGVhZGVyIHRyYXNwYXJlbnRlIGxvIHNlZ3VlIG9ic2VydmVPdmVybGF5LlxuICAgIGNvbnN0IG9wZW4gPSB0aGlzLm9wZW5QYW5lbDtcbiAgICBjb25zdCBzY3JvbGxVcCA9IHRoaXMuZGF0YXNldC5zdGlja3kgPT09ICdzY3JvbGwtdXAnO1xuICAgIGNvbnN0IHkgPSBzY3JvbGxVcCA/IHdpbmRvdy5zY3JvbGxZIDogMDtcbiAgICBpZiAob3BlbikgdGhpcy5wb3NpdGlvblBhbmVsKG9wZW4pO1xuXG4gICAgaWYgKCFzY3JvbGxVcCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLmxhc3RTY3JvbGxZID09PSB1bmRlZmluZWQpIHtcbiAgICAgIHRoaXMubGFzdFNjcm9sbFkgPSB5O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBkZWx0YSA9IHkgLSB0aGlzLmxhc3RTY3JvbGxZO1xuICAgIGlmIChNYXRoLmFicyhkZWx0YSkgPCBTQ1JPTExfVEhSRVNIT0xEKSByZXR1cm47XG4gICAgdGhpcy5sYXN0U2Nyb2xsWSA9IHk7XG5cbiAgICBjb25zdCBtZW51T3BlbiA9IHRoaXMuZHJhd2VyPy5vcGVuIHx8IG9wZW47XG4gICAgaWYgKGRlbHRhID4gMCAmJiB5ID4gKHRoaXMub3duSGVpZ2h0ID8/IHRoaXMub2Zmc2V0SGVpZ2h0KSAmJiAhbWVudU9wZW4pIHRoaXMuaGlkZSgpO1xuICAgIGVsc2UgaWYgKGRlbHRhIDwgMCkgdGhpcy5zaG93KCk7XG4gIH1cblxuICAvLyBBdHRyaWJ1dG8gc2NyaXR0byBzb2xvIHF1YW5kbyBjYW1iaWE6IGhpZGUoKSBhcnJpdmEgYSBvZ25pIGZvdG9ncmFtbWEgZGkgc2Nyb2xsXG4gIGhpZGUoKSB7XG4gICAgaWYgKCF0aGlzLnNlY3Rpb24uaGFzQXR0cmlidXRlKCdkYXRhLWhlYWRlci1oaWRkZW4nKSkgdGhpcy5zZWN0aW9uLnNldEF0dHJpYnV0ZSgnZGF0YS1oZWFkZXItaGlkZGVuJywgJycpO1xuICB9XG5cbiAgc2hvdygpIHtcbiAgICBpZiAodGhpcy5zZWN0aW9uLmhhc0F0dHJpYnV0ZSgnZGF0YS1oZWFkZXItaGlkZGVuJykpIHRoaXMuc2VjdGlvbi5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtaGVhZGVyLWhpZGRlbicpO1xuICB9XG5cbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBUaGVtZSBlZGl0b3IgKi9cblxuICBvbkJsb2NrU2VsZWN0KGV2ZW50LCBzZWxlY3RlZCkge1xuICAgIGNvbnN0IHBhbmVsID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3Q/LignW2RhdGEtaGVhZGVyLXBhbmVsXScpO1xuICAgIGlmICghcGFuZWwgfHwgIXRoaXMuY29udGFpbnMocGFuZWwpKSByZXR1cm47XG4gICAgaWYgKHNlbGVjdGVkICYmICFwYW5lbC5tYXRjaGVzKCc6cG9wb3Zlci1vcGVuJykpIHBhbmVsLnNob3dQb3BvdmVyKCk7XG4gICAgZWxzZSBpZiAoIXNlbGVjdGVkICYmIHBhbmVsLm1hdGNoZXMoJzpwb3BvdmVyLW9wZW4nKSkgcGFuZWwuaGlkZVBvcG92ZXIoKTtcbiAgfVxufVxuXG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgnc2l0ZS1oZWFkZXInKSkge1xuICBjdXN0b21FbGVtZW50cy5kZWZpbmUoJ3NpdGUtaGVhZGVyJywgU2l0ZUhlYWRlcik7XG59XG4iLCIvKipcbiAqIFN0YXRpIGRpIGNhcmljYW1lbnRvIGdsb2JhbGkgKGxvYWRpbmcuY3NzKTogZGF0YS1sb2FkZWQgc3VsbGUgPGltZz4gYXJyaXZhdGUgKGZlcm1hIGlsIHJpZmxlc3NvIGRpIGBtZWRpYS1sb2FkaW5nYClcbiAqIGUgYmFycmEgZGkgbmF2aWdhemlvbmUgY29uIGxhIE5hdmlnYXRpb24gQVBJIChkb3ZlIG1hbmNhLCBudWxsYSkuIGBsb2FkYC9gZXJyb3JgIG5vbiByaXNhbGdvbm8gaWwgRE9NOiBjYXR0dXJhdGksXG4gKiB2YWxnb25vIGFuY2hlIHBlciBsZSBpbW1hZ2luaSBpbnNlcml0ZSBkb3BvLCBzZW56YSBvc3NlcnZhcmUgbnVsbGEuXG4gKi9cblxuY29uc3QgTkFWSUdBVElPTl9ERUxBWSA9IDIwMDsgLy8gbXM6IHNvdHRvIHNhcmViYmUgc29sbyB1bm8gc2ZhcmZhbGxpb1xuY29uc3QgTkFWSUdBVElPTl9MSU1JVCA9IDE1MDAwOyAvLyBtczogcmlzcG9zdGEgc2VuemEgY2FtYmlvIHBhZ2luYSAoZXMuIDIwNCkgbyBuYXZpZ2F6aW9uZSBhbm51bGxhdGFcblxuZnVuY3Rpb24gbWFya0ltYWdlKGV2ZW50KSB7XG4gIGlmIChldmVudC50YXJnZXQgaW5zdGFuY2VvZiBIVE1MSW1hZ2VFbGVtZW50KSBldmVudC50YXJnZXQuc2V0QXR0cmlidXRlKCdkYXRhLWxvYWRlZCcsICcnKTtcbn1cblxuZnVuY3Rpb24gaW5pdEltYWdlcygpIHtcbiAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignbG9hZCcsIG1hcmtJbWFnZSwgdHJ1ZSk7XG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2Vycm9yJywgbWFya0ltYWdlLCB0cnVlKTtcbiAgLy8gR2nDoCBhcnJpdmF0ZSBwcmltYSBkZWwgbW9kdWxvXG4gIGZvciAoY29uc3QgaW1hZ2Ugb2YgZG9jdW1lbnQuaW1hZ2VzKSB7XG4gICAgaWYgKGltYWdlLmNvbXBsZXRlKSBpbWFnZS5zZXRBdHRyaWJ1dGUoJ2RhdGEtbG9hZGVkJywgJycpO1xuICB9XG59XG5cbmZ1bmN0aW9uIGluaXROYXZpZ2F0aW9uUHJvZ3Jlc3MoKSB7XG4gIGlmICghd2luZG93Lm5hdmlnYXRpb24gfHwgZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50LmRhdGFzZXQubmF2aWdhdGlvblByb2dyZXNzID09PSB1bmRlZmluZWQpIHJldHVybjtcblxuICBsZXQgYmFyID0gbnVsbDtcbiAgbGV0IHNob3dUaW1lciA9IDA7XG4gIGxldCBsaW1pdFRpbWVyID0gMDtcblxuICBjb25zdCBoaWRlID0gKCkgPT4ge1xuICAgIGNsZWFyVGltZW91dChzaG93VGltZXIpO1xuICAgIGNsZWFyVGltZW91dChsaW1pdFRpbWVyKTtcbiAgICBpZiAoYmFyPy5tYXRjaGVzKCc6cG9wb3Zlci1vcGVuJykpIGJhci5oaWRlUG9wb3ZlcigpO1xuICB9O1xuICBjb25zdCBzaG93ID0gKCkgPT4ge1xuICAgIGlmICghYmFyKSB7XG4gICAgICBiYXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGJhci5wb3BvdmVyID0gJ21hbnVhbCc7XG4gICAgICBiYXIuc2V0QXR0cmlidXRlKCdhcmlhLWhpZGRlbicsICd0cnVlJyk7XG4gICAgICBiYXIuY2xhc3NOYW1lID0gJ25hdmlnYXRpb24tcHJvZ3Jlc3MnO1xuICAgICAgZG9jdW1lbnQuYm9keS5hcHBlbmQoYmFyKTtcbiAgICB9XG4gICAgYmFyLnNob3dQb3BvdmVyKCk7XG4gICAgbGltaXRUaW1lciA9IHNldFRpbWVvdXQoaGlkZSwgTkFWSUdBVElPTl9MSU1JVCk7XG4gIH07XG5cbiAgd2luZG93Lm5hdmlnYXRpb24uYWRkRXZlbnRMaXN0ZW5lcignbmF2aWdhdGUnLCAoeyBkZXN0aW5hdGlvbiwgZG93bmxvYWRSZXF1ZXN0IH0pID0+IHtcbiAgICAvLyBTdGVzc28gZG9jdW1lbnRvLCBkb3dubG9hZCwgbWFpbHRvOiBlIHRlbDogbm9uIGNhcmljYW5vIHVuYSBwYWdpbmFcbiAgICBpZiAoZGVzdGluYXRpb24uc2FtZURvY3VtZW50IHx8IGRvd25sb2FkUmVxdWVzdCAhPT0gbnVsbCB8fCAhZGVzdGluYXRpb24udXJsLnN0YXJ0c1dpdGgoJ2h0dHAnKSkgcmV0dXJuO1xuICAgIGhpZGUoKTtcbiAgICBzaG93VGltZXIgPSBzZXRUaW1lb3V0KHNob3csIE5BVklHQVRJT05fREVMQVkpO1xuICB9KTtcblxuICAvLyBwYWdlc3dhcDogbGEgYmFycmEgbm9uIGRldmUgZmluaXJlIG5lbGxhIFwiZm90b1wiIGRlbGxhIHRyYW5zaXppb25lXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwYWdlc3dhcCcsIGhpZGUpO1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCBoaWRlKTtcbiAgd2luZG93Lm5hdmlnYXRpb24uYWRkRXZlbnRMaXN0ZW5lcignbmF2aWdhdGVlcnJvcicsIGhpZGUpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaW5pdExvYWRpbmdTdGF0ZXMoKSB7XG4gIGluaXRJbWFnZXMoKTtcbiAgaW5pdE5hdmlnYXRpb25Qcm9ncmVzcygpO1xufVxuIiwiLyoqXG4gKiAtLXNjcm9sbGJhci13aWR0aCBzdSA8aHRtbD4sIHBlciBjb21wZW5zYXJlIGxhIGJhcnJhIHF1YW5kbyB1biBwYW5uZWxsbyBibG9jY2EgbG8gc2Nyb2xsIChzY3JvbGwtbG9jay5jc3MpLiBBIHBhZ2luYVxuICogYmxvY2NhdGEgcmVzdGEgbCd1bHRpbWEgbWlzdXJhLiBMZXR0dXJlIHByaW1hLCB1bmEgc2NyaXR0dXJhIHNvbG8gc2UgY2FtYmlhOyBvYnNlcnZlciBjcmVhdG8gcHJpbWEgZGkgcXVlbGxvIGRpXG4gKiBzY3JvbGwtcmVnaW9ucy5qcyAob3JkaW5lIGluIHRoZW1lLmpzKS5cbiAqIFByb3ByaWV0w6AgcmVnaXN0cmF0YSBub24gZXJlZGl0YXRhIGNvbiBAcHJvcGVydHkgaW4gc2Nyb2xsLWxvY2suY3NzLCBjb3PDrCBsYSBzY3JpdHR1cmEgcmljYWxjb2xhIHNvbG8gPGh0bWw+OiB2YVxuICogbGV0dGEgc29sbyBsw6wuIE5pZW50ZSBDU1MucmVnaXN0ZXJQcm9wZXJ0eSBkYSBKUzogYSBwYWdpbmEgZ2nDoCBzdGlsaXp6YXRhIHJpY2FsY29sYSBsbyBzdGlsZSBkaSB0dXR0aSBnbGkgZWxlbWVudGkuXG4gKi9cblxuZXhwb3J0IGZ1bmN0aW9uIGluaXRTY3JvbGxiYXJXaWR0aCgpIHtcbiAgY29uc3Qgcm9vdCA9IGRvY3VtZW50LmRvY3VtZW50RWxlbWVudDtcbiAgbmV3IFJlc2l6ZU9ic2VydmVyKCgpID0+IHtcbiAgICBpZiAoZ2V0Q29tcHV0ZWRTdHlsZShyb290KS5vdmVyZmxvd1kgPT09ICdoaWRkZW4nKSByZXR1cm47XG4gICAgY29uc3Qgd2lkdGggPSBgJHt3aW5kb3cuaW5uZXJXaWR0aCAtIHJvb3QuY2xpZW50V2lkdGh9cHhgO1xuICAgIGNvbnN0IGN1cnJlbnQgPSByb290LnN0eWxlLmdldFByb3BlcnR5VmFsdWUoJy0tc2Nyb2xsYmFyLXdpZHRoJykgfHwgJzBweCc7XG4gICAgaWYgKGN1cnJlbnQgIT09IHdpZHRoKSByb290LnN0eWxlLnNldFByb3BlcnR5KCctLXNjcm9sbGJhci13aWR0aCcsIHdpZHRoKTtcbiAgfSkub2JzZXJ2ZShyb290KTtcbn1cbiIsIi8qKlxuICogVG9vbHRpcCBkZWwgdGVtYSAodXRpbGl0eSBgdG9vbHRpcGAsIGZyb250ZW5kL3N0eWxlcy9jb21wb25lbnRzLmNzcyk6IHR1dHRvIENTUyB0cmFubmUgRXNjLCBjaGUgbGkgbmFzY29uZGUgZmluY2jDqSBpbFxuICogcHVudGF0b3JlIG8gaWwgZm9jdXMgbm9uIHNpIHNwb3N0YW5vIGFsdHJvdmUgKFdDQUcgMS40LjEzKS4gRXNjIG5vbiB2aWVuZSBmZXJtYXRvOiBjaGl1ZGUgYW5jaGUgZGlhbG9nIGUgcG9wb3Zlci5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGluaXRUb29sdGlwcygpIHtcbiAgY29uc3Qgcm9vdCA9IGRvY3VtZW50LmRvY3VtZW50RWxlbWVudDtcbiAgY29uc3QgcmVzdG9yZSA9ICgpID0+IHJvb3QucmVtb3ZlQXR0cmlidXRlKCdkYXRhLXRvb2x0aXBzLWRpc21pc3NlZCcpO1xuXG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZXZlbnQpID0+IHtcbiAgICBpZiAoZXZlbnQua2V5ICE9PSAnRXNjYXBlJykgcmV0dXJuO1xuICAgIHJvb3QudG9nZ2xlQXR0cmlidXRlKCdkYXRhLXRvb2x0aXBzLWRpc21pc3NlZCcsIHRydWUpO1xuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJvdmVyJywgcmVzdG9yZSwgeyBvbmNlOiB0cnVlIH0pO1xuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2ZvY3VzaW4nLCByZXN0b3JlLCB7IG9uY2U6IHRydWUgfSk7XG4gIH0pO1xufVxuIiwiLyoqXG4gKiBKUyBnbG9iYWxlLCBjYXJpY2F0byBkYWwgbGF5b3V0IHN1IG9nbmkgcGFnaW5hOiBkYSB0ZW5lcmUgbWluaW1vLCBpbCByZXN0byB2YSBpbiBpbXBvcnQgZGluYW1pY2kuXG4gKi9cblxuaW1wb3J0ICcuLi9zY3JpcHRzL2hlYWRlci5qcyc7XG5pbXBvcnQgeyBpbml0U3RhbmRhcmRFdmVudHMgfSBmcm9tICcuLi9zY3JpcHRzL3N0YW5kYXJkLWV2ZW50cy5qcyc7XG5pbXBvcnQgeyBpbml0U2Nyb2xsUmVnaW9ucyB9IGZyb20gJy4uL3NjcmlwdHMvc2Nyb2xsLXJlZ2lvbnMuanMnO1xuaW1wb3J0IHsgaW5pdExvYWRpbmdTdGF0ZXMgfSBmcm9tICcuLi9zY3JpcHRzL2xvYWRpbmctc3RhdGVzLmpzJztcbmltcG9ydCB7IGluaXRTY3JvbGxiYXJXaWR0aCB9IGZyb20gJy4uL3NjcmlwdHMvc2Nyb2xsYmFyLXdpZHRoLmpzJztcbmltcG9ydCB7IGluaXRUb29sdGlwcyB9IGZyb20gJy4uL3NjcmlwdHMvdG9vbHRpcHMuanMnO1xuaW1wb3J0IHsgaW5pdERlZmVycmVkU2NyaXB0cywgaW5pdERlZmVycmVkTWVkaWEsIGxvYWRXaGVuTmVlZGVkIH0gZnJvbSAnLi4vc2NyaXB0cy9kZWZlcnJlZC1zY3JpcHRzLmpzJztcblxuLy8gTmVzc3VuYSBtaXN1cmEgZGVsIGxheW91dCBhbGwnYXZ2aW86IGZvcnplcmViYmUgaWwgcHJpbW8gbGF5b3V0LiBMZSBtaXN1cmUgYXJyaXZhbm8gZGFpIFJlc2l6ZU9ic2VydmVyLCBjaGVcbi8vIGdpcmFubyBuZWxsJ29yZGluZSBkaSBjcmVhemlvbmUgKGhlYWRlciwgYmFycmEgZGkgc2NvcnJpbWVudG8sIGVsZW5jaGkgc2NvcnJldm9saSkgZSBsZWdnb25vIHByaW1hIGRpIHNjcml2ZXJlOlxuLy8gbm9uIHNwb3N0YXJlIGluaXRTY3JvbGxiYXJXaWR0aCBkb3BvIGluaXRTY3JvbGxSZWdpb25zLlxuaW5pdFN0YW5kYXJkRXZlbnRzKCk7XG5pbml0TG9hZGluZ1N0YXRlcygpO1xuaW5pdFNjcm9sbGJhcldpZHRoKCk7XG5pbml0VG9vbHRpcHMoKTtcblxuY29uc3QgQU5JTUFURV9TRUxFQ1RPUiA9ICdbZGF0YS1hbmltYXRlXSwgW2RhdGEtYW5pbWF0ZS1zdGFnZ2VyXSc7XG5cbmZ1bmN0aW9uIG9uRE9NUmVhZHkoZm4pIHtcbiAgaWYgKGRvY3VtZW50LnJlYWR5U3RhdGUgIT09ICdsb2FkaW5nJykge1xuICAgIGZuKCk7XG4gIH0gZWxzZSB7XG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignRE9NQ29udGVudExvYWRlZCcsIGZuKTtcbiAgfVxufVxuXG4vKipcbiAqIE1vdGlvbiBzb2xvIHNlIGNpIHNvbm8gZWxlbWVudGkgYW5pbWF0aSwgZSBjb24gbG9hZFdoZW5OZWVkZWQ6IG5vbiBzb25vIG1haSBuZWxsYSBwcmltYSBzY2hlcm1hdGEsIHF1aW5kaSBub25cbiAqIHNlcnZlIHNjYXJpY2FybG8gaW5zaWVtZSBhbGxhIGZvdG8gTENQLiBpbml0QW5pbWF0aW9ucyBzYWx0YSBnbGkgZWxlbWVudGkgZ2nDoCBwcm9udGkuXG4gKi9cbmZ1bmN0aW9uIGxvYWRBbmltYXRpb25zKHJvb3QgPSBkb2N1bWVudCkge1xuICBjb25zdCBlbGVtZW50cyA9IHJvb3QucXVlcnlTZWxlY3RvckFsbChBTklNQVRFX1NFTEVDVE9SKTtcbiAgY29uc3QgcmV2ZWFscyA9IHJvb3QucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtYW5pbWF0ZS1zY3JvbGxdJyk7XG4gIGlmICghZWxlbWVudHMubGVuZ3RoICYmICFyZXZlYWxzLmxlbmd0aCkgcmV0dXJuO1xuICAvLyBbZGF0YS1hbmltYXRlLXNjcm9sbF0gbm9uIMOoIG5hc2Nvc3RvIGRhbCBDU1M6IGJhc3RhIGFycml2YXJlIGEgcGFnaW5hIGNhcmljYXRhLCBmaW5vIGFkIGFsbG9yYSBsZSBjYXJkIHN0YW5ubyBmZXJtZVxuICBsb2FkV2hlbk5lZWRlZChlbGVtZW50cywgKCkgPT5cbiAgICBpbXBvcnQoJy4uL3NjcmlwdHMvYW5pbWF0aW9ucy5qcycpLnRoZW4oKHsgaW5pdEFuaW1hdGlvbnMgfSkgPT4gaW5pdEFuaW1hdGlvbnMocm9vdCkpLFxuICApO1xufVxuXG4vLyBTZWxldHRvcmUgY29sb3JlIGRlbGxlIGNhcmQ6IHByaW1hIGRlbCBKUyBsYSBjYXJkIHJlc3RhIHVuIGxpbmsgYWxsYSBwYWdpbmEgcHJvZG90dG9cbmZ1bmN0aW9uIGxvYWRQcm9kdWN0Q2FyZHMocm9vdCA9IGRvY3VtZW50KSB7XG4gIGNvbnN0IGNhcmRzID0gcm9vdC5xdWVyeVNlbGVjdG9yQWxsKCdwcm9kdWN0LWNhcmQ6aGFzKFtkYXRhLWNhcmQtc3dhdGNoZXNdKScpO1xuICBpZiAoY2FyZHMubGVuZ3RoKSBsb2FkV2hlbk5lZWRlZChjYXJkcywgKCkgPT4gaW1wb3J0KCcuLi9zY3JpcHRzL3Byb2R1Y3QtY2FyZC5qcycpKTtcbn1cblxuLy8gTGVuaXM6IHN1bCB0b3VjaCBub24gaW50ZXJ2aWVuZSwgaW51dGlsZSBzY2FyaWNhcmxvXG5mdW5jdGlvbiBsb2FkU21vb3RoU2Nyb2xsKCkge1xuICBjb25zdCBpbnRlbnNpdHkgPSBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQuZGF0YXNldC5zbW9vdGhTY3JvbGw7XG4gIGlmICghaW50ZW5zaXR5IHx8ICF3aW5kb3cubWF0Y2hNZWRpYSgnKHBvaW50ZXI6IGZpbmUpIGFuZCAocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogbm8tcHJlZmVyZW5jZSknKS5tYXRjaGVzKSByZXR1cm47XG4gIGltcG9ydCgnLi4vc2NyaXB0cy9zbW9vdGgtc2Nyb2xsLmpzJykudGhlbigoeyBpbml0U21vb3RoU2Nyb2xsIH0pID0+IGluaXRTbW9vdGhTY3JvbGwoaW50ZW5zaXR5KSk7XG59XG5cbm9uRE9NUmVhZHkoKCkgPT4ge1xuICBpbml0RGVmZXJyZWRTY3JpcHRzKCk7XG4gIGluaXREZWZlcnJlZE1lZGlhKCk7XG4gIGxvYWRBbmltYXRpb25zKCk7XG4gIGxvYWRQcm9kdWN0Q2FyZHMoKTtcbiAgbG9hZFNtb290aFNjcm9sbCgpO1xuICBpbml0U2Nyb2xsUmVnaW9ucygpO1xufSk7XG5cbmRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3Nob3BpZnk6c2VjdGlvbjpsb2FkJywgKGV2ZW50KSA9PiB7XG4gIGxvYWRBbmltYXRpb25zKGV2ZW50LnRhcmdldCk7XG4gIGxvYWRQcm9kdWN0Q2FyZHMoZXZlbnQudGFyZ2V0KTtcbiAgaW5pdFNjcm9sbFJlZ2lvbnMoZXZlbnQudGFyZ2V0KTtcbn0pO1xuIl0sImZpbGUiOiJ0aGVtZS5EYkdRVmtQdy5qcyJ9