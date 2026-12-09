/*! Bolter Theme (c) 2026 Alfonso Falcone. Tutti i diritti riservati. Licenze: snippets/license.liquid */
const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./animations.Bver1e_w.js","./animate-style.fRmUAMjm.js","./resolve-elements.BqurfTi0.js","./linear.Dj-FxXQr.js","./stagger.Cs6MVgXF.js","./product-card.CA7S01Fp.js","./standard-events.CZItH84p.js","./preload-helper.DDTdSCVL.js","./smooth-scroll.jrg1BOKj.js","./es.iJPt2S-F.js"])))=>i.map(i=>d[i]);
import { i as wrapFocus, n as initDeferredScripts, r as loadWhenNeeded, t as initDeferredMedia } from "./deferred-scripts.eGFkxumy.js";
import { t as __vitePreload } from "./preload-helper.DDTdSCVL.js";
import { n as initStandardEvents } from "./standard-events.CZItH84p.js";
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
	const cards = root.querySelectorAll("product-card:has([data-card-swatches], [data-quick-add-form])");
	if (cards.length) loadWhenNeeded(cards, () => __vitePreload(() => import("./product-card.CA7S01Fp.js"), __vite__mapDeps([5,6,7]), import.meta.url));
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


//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7OztBQVFBLElBQU0sTUFBTTs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBOENaLElBQUk7O0FBR0osU0FBZ0Isb0JBQW9CLE1BQU07Q0FDeEMsTUFBTSxXQUFXLEtBQUssaUJBQWlCLGlCQUFpQjtDQUN4RCxJQUFJLENBQUMsU0FBUyxRQUFRO0NBRXRCLGVBQWUsWUFBWSxpQkFBaUIsQ0FBQyxDQUFDLFdBQVc7RUFDdkQsSUFBSSxDQUFDLE9BQU87R0FDVixRQUFRLElBQUksY0FBYztHQUMxQixNQUFNLFlBQVksR0FBRztFQUN2QjtFQUNBLFNBQVMsU0FBUyxFQUFFLGlCQUFpQjtHQUNuQyxJQUFJLGNBQWMsQ0FBQyxXQUFXLG1CQUFtQixTQUFTLEtBQUssR0FDN0QsV0FBVyxxQkFBcUIsQ0FBQyxHQUFHLFdBQVcsb0JBQW9CLEtBQUs7RUFFNUUsQ0FBQztDQUNILENBQUM7QUFDSDs7Ozs7Ozs7O0FDL0RBLElBQU0saUJBQWlCO0FBQ3ZCLElBQU0sZ0JBQWdCO0FBQ3RCLElBQU0sZUFBZTtBQUVyQixTQUFTLG9CQUFvQjtDQUMzQixJQUFJLGVBQWUsSUFBSSxpQkFBaUIsR0FBRztDQUMzQyxJQUFJLFNBQVMsY0FBYyxnQkFBZ0IsZUFBZSxHQUFHLEdBQUc7Q0FDaEUsTUFBTSxTQUFTLFNBQVMsY0FBYyxRQUFRO0NBQzlDLE9BQU8sT0FBTztDQUNkLE9BQU8sTUFBTTtDQUNiLFNBQVMsS0FBSyxPQUFPLE1BQU07QUFDN0I7O0FBR0EsU0FBUyxjQUFjLFNBQVMsVUFBVTtDQUN4QyxPQUFPLElBQUksU0FBUyxTQUFTLFdBQVc7RUFDdEMsTUFBTSxjQUFjO0dBQ2xCLE1BQU0sU0FBUyxRQUFRLFlBQVksY0FBYywrQkFBNkI7R0FDOUUsSUFBSSxRQUFRLFFBQVEsTUFBTTtRQUNyQixJQUFJLFlBQVksSUFBSSxJQUFJLFlBQVksQ0FBQyxRQUFRLGFBQWEsdUJBQU8sSUFBSSxNQUFNLDBCQUEwQixDQUFDO1FBQ3RHLHNCQUFzQixLQUFLO0VBQ2xDO0VBQ0EsTUFBTTtDQUNSLENBQUM7QUFDSDtBQUVBLFNBQVMsWUFBWSxTQUFTLElBQUk7Q0FDaEMsT0FBTyxRQUFRLEtBQUssQ0FBQyxTQUFTLElBQUksU0FBUyxHQUFHLFdBQVcsaUJBQWlCLHVCQUFPLElBQUksTUFBTSxTQUFTLENBQUMsR0FBRyxFQUFFLENBQUMsQ0FBQyxDQUFDO0FBQy9HO0FBRUEsZUFBZSxZQUFZLFNBQVMsYUFBYTtDQUMvQyxRQUFRLGFBQWEsYUFBYSxNQUFNO0NBQ3hDLElBQUk7RUFDRixNQUFNLFdBQVcsWUFBWSxJQUFJLElBQUk7RUFDckMsTUFBTSxZQUFZLGVBQWUsWUFBWSxpQkFBaUIsR0FBRyxhQUFhO0VBQzlFLE1BQU0sU0FBUyxNQUFNLGNBQWMsU0FBUyxRQUFRO0VBQ3BELE1BQU0sU0FBUyxJQUFJLFNBQVMsWUFBWSxRQUFRLGlCQUFpQixRQUFRLFNBQVMsRUFBRSxNQUFNLEtBQUssQ0FBQyxDQUFDO0VBRWpHLE9BQU8sTUFBTSxFQUFFLGVBQWUsS0FBSyxDQUFDO0VBQ3BDLE9BQU8sTUFBTTtFQUNiLE1BQU0sWUFBWSxRQUFRLFlBQVk7Q0FDeEMsUUFBUTtFQUNOLE9BQU8sU0FBUyxPQUFPO0NBQ3pCLFVBQVU7RUFDUixRQUFRLGdCQUFnQixXQUFXO0NBQ3JDO0FBQ0Y7Ozs7OztBQU9BLFNBQWdCLHFCQUFxQixNQUFNLFFBQVEsU0FBUztDQUMxRCxNQUFNLFdBQVcsS0FBSyxjQUFjLGlDQUFpQztDQUNyRSxNQUFNLE9BQU8sS0FBSyxjQUFjLDBCQUEwQjtDQUMxRCxJQUFJLENBQUMsWUFBWSxDQUFDLE1BQU07Q0FFeEIsS0FBSyxhQUFhLGlCQUFpQixRQUFRO0NBQzNDLElBQUksVUFBVTtDQUVkLE1BQU0sY0FBYztFQUNsQixJQUFJLFNBQVMsT0FBTztFQUNwQixVQUFVLFNBQVMsUUFBUSxjQUFjLGlCQUFpQixDQUFDLEVBQUUsVUFBVSxJQUFJLEtBQUs7RUFDaEYsSUFBSSxDQUFDLFNBQVMsT0FBTztFQUNyQixLQUFLLFlBQVksT0FBTztFQUN4QixTQUFTLE9BQU87RUFDaEIsa0JBQWtCO0VBQ2xCLFVBQVU7RUFDVixPQUFPO0NBQ1Q7Q0FHQSxLQUFLLGlCQUFpQixlQUFlLG1CQUFtQjtFQUFFO0VBQVEsTUFBTTtDQUFLLENBQUM7Q0FDOUUsS0FBSyxpQkFDSCxpQkFDQyxVQUFVO0VBQ1QsSUFBSSxNQUFNLGdCQUFnQixTQUFTLE1BQU07Q0FDM0MsR0FDQSxFQUFFLE9BQU8sQ0FDWDtDQUNBLEtBQUssaUJBQ0gsVUFDQyxVQUFVO0VBQ1QsSUFBSSxNQUFNLFdBQVcsTUFBTSxXQUFXLE1BQU0sWUFBWSxNQUFNLFVBQVUsTUFBTSxXQUFXLEdBQUc7RUFDNUYsTUFBTSxlQUFlO0VBQ3JCLE1BQU0sVUFBVSxNQUFNO0VBQ3RCLElBQUksU0FBUyxZQUFZLFNBQVMsS0FBSyxJQUFJO09BQ3RDLE9BQU8sU0FBUyxPQUFPLEtBQUs7Q0FDbkMsR0FDQSxFQUFFLE9BQU8sQ0FDWDtBQUNGOzs7Ozs7Ozs7O0FDeEZBLElBQU0sZ0JBQWdCO0FBRXRCLElBQU0sd0JBQXdCO0NBQUUsUUFBUTtDQUFLLE1BQU07QUFBRTtBQUNyRCxJQUFNLDJCQUEyQjtBQUNqQyxJQUFNLG1CQUFtQjtBQUN6QixJQUFNLG1CQUFtQjtBQUN6QixJQUFNLG9CQUFvQjtBQUMxQixJQUFNLGdCQUFnQjtBQUN0QixJQUFNLGtCQUFrQjtBQUV4QixJQUFNLGFBQU4sY0FBeUIsWUFBWTtDQUNuQyxvQkFBb0I7RUFDbEIsS0FBSyxVQUFVLEtBQUssUUFBUSxpQkFBaUIsS0FBSztFQUNsRCxLQUFLLFNBQVMsS0FBSyxjQUFjLHVCQUF1QjtFQUN4RCxLQUFLLFNBQVMsTUFBTSxLQUFLLEtBQUssaUJBQWlCLHFCQUFxQixDQUFDO0VBQ3JFLEtBQUssV0FBVyxNQUFNLEtBQUssS0FBSyxpQkFBaUIsdUJBQXVCLENBQUM7RUFDekUsS0FBSyxZQUFZLEtBQUssY0FBYyxzQkFBc0I7RUFDMUQsS0FBSyxlQUFlLE9BQU8sV0FBVyxhQUFhO0VBQ25ELEtBQUssUUFBUSxJQUFJLGdCQUFnQjtFQUNqQyxNQUFNLFNBQVMsS0FBSyxNQUFNO0VBRTFCLEtBQUssUUFBUSxpQkFBaUIsZ0JBQWdCLEtBQUssZUFBZSxHQUFHLEVBQUUsT0FBTyxDQUFDO0VBQy9FLFNBQVMsaUJBQWlCLFlBQVksVUFBVSxLQUFLLFVBQVUsS0FBSyxHQUFHLEVBQUUsT0FBTyxDQUFDO0VBQ2pGLEtBQUssYUFBYSxpQkFBaUIsZ0JBQWdCLEtBQUssbUJBQW1CLEdBQUcsRUFBRSxPQUFPLENBQUM7RUFHeEYsT0FBTyxpQkFBaUIsZ0JBQWdCLEtBQUssU0FBUyxHQUFHO0dBQUUsU0FBUztHQUFNO0VBQU8sQ0FBQztFQUVsRixLQUFLLE9BQU8sU0FBUyxVQUFVO0dBQzdCLE1BQU0saUJBQWlCLGlCQUFpQixVQUFVLE1BQU0sYUFBYSxVQUFVLEtBQUssY0FBYyxLQUFLLEdBQUcsRUFBRSxPQUFPLENBQUM7R0FDcEgsTUFBTSxpQkFBaUIsZ0JBQWdCLEtBQUssY0FBYyxHQUFHLEVBQUUsT0FBTyxDQUFDO0VBQ3pFLENBQUM7RUFFRCxLQUFLLFdBQVcsTUFBTTtFQUN0QixLQUFLLGVBQWUsTUFBTTtFQUMxQixLQUFLLGFBQWEsTUFBTTtFQUN4QixLQUFLLHdCQUF3QixNQUFNO0VBQ25DLEtBQUssWUFBWSxNQUFNO0VBQ3ZCLG9CQUFvQixJQUFJO0VBQ3hCLHFCQUFxQixNQUFNLGNBQWMsb0JBQW9CLElBQUksQ0FBQztFQUVsRSxTQUFTLGlCQUFpQix5QkFBeUIsVUFBVSxLQUFLLGNBQWMsT0FBTyxJQUFJLEdBQUcsRUFBRSxPQUFPLENBQUM7RUFDeEcsU0FBUyxpQkFBaUIsMkJBQTJCLFVBQVUsS0FBSyxjQUFjLE9BQU8sS0FBSyxHQUFHLEVBQUUsT0FBTyxDQUFDO0VBRTNHLEtBQUssaUJBQWlCLElBQUksZ0JBQWdCLFlBQVksS0FBSyxTQUFTLE9BQU8sQ0FBQztFQUM1RSxLQUFLLGVBQWUsUUFBUSxLQUFLLE9BQU87RUFDeEMsSUFBSSxLQUFLLFlBQVksTUFBTSxLQUFLLGVBQWUsUUFBUSxJQUFJO0NBQzdEO0NBRUEsdUJBQXVCO0VBQ3JCLEtBQUssT0FBTyxNQUFNO0VBQ2xCLEtBQUssZ0JBQWdCLFdBQVc7RUFDaEMsS0FBSyxpQkFBaUIsV0FBVztFQUNqQyxLQUFLLGtCQUFrQjtFQUN2QixhQUFhLEtBQUssU0FBUztFQUMzQixhQUFhLEtBQUssVUFBVTtFQUM1QixLQUFLLFNBQVMsZ0JBQWdCLG9CQUFvQjtDQUNwRDs7Ozs7Q0FRQSxTQUFTLFNBQVM7RUFDaEIsS0FBSyxnQkFBZ0IsT0FBTztFQUM1QixJQUFJLGdCQUFnQjtFQUNwQixLQUFLLE1BQU0sU0FBUyxTQUFTO0dBQzNCLE1BQU0sU0FBUyxNQUFNLGdCQUFnQixFQUFFLEVBQUUsYUFBYSxNQUFNLE9BQU87R0FDbkUsSUFBSSxNQUFNLFdBQVcsS0FBSyxTQUFTLGdCQUFnQjtHQUNuRCxJQUFJLE1BQU0sV0FBVyxNQUFNLEtBQUssWUFBWSxLQUFLLE1BQU0sTUFBTTtFQUMvRDtFQUNBLE1BQU0sZUFBZSxLQUFLLFFBQVEsT0FBTyxLQUFLLG9CQUFvQixJQUFJO0VBQ3RFLElBQUksa0JBQWtCLE1BQU0sS0FBSyxrQkFBa0IsYUFBYTtFQUNoRSxJQUFJLGlCQUFpQixNQUFNLEtBQUssa0JBQWtCLFlBQVk7RUFFOUQsSUFBSSxLQUFLLGlCQUFpQixLQUFLLGNBQWMsS0FBSyxlQUFlLEtBQUssZUFBZTtDQUN2Rjs7Ozs7Q0FNQSxrQkFBa0IsUUFBUTtFQUN4QixNQUFNLE9BQU8sU0FBUztFQUN0QixNQUFNLFFBQVEsR0FBRyxLQUFLLE1BQU0sTUFBTSxFQUFFO0VBQ3BDLE1BQU0sU0FBUyxLQUFLLE1BQU0saUJBQWlCLGlCQUFpQjtFQUM1RCxJQUFJLFdBQVcsT0FBTztFQUN0QixJQUFJLENBQUMsUUFBUTtHQUNYLE1BQU0sTUFBTSxXQUFXLGlCQUFpQixJQUFJLENBQUMsQ0FBQyxRQUFRLEtBQUs7R0FFM0QsTUFBTSxZQURPLE9BQU8sV0FBVyx3QkFBd0IsQ0FBQyxDQUFDLFVBQ2hDLHNCQUFzQixPQUFPLHNCQUFzQixVQUFVLE1BQU07R0FDNUYsSUFBSSxLQUFLLElBQUksU0FBUyxRQUFRLElBQUksSUFBSztFQUN6QztFQUNBLEtBQUssTUFBTSxZQUFZLG1CQUFtQixLQUFLO0NBQ2pEO0NBSUEsSUFBSSxZQUFZO0VBQ2QsT0FBTyxLQUFLLE9BQU8sTUFBTSxVQUFVLE1BQU0sUUFBUSxlQUFlLENBQUM7Q0FDbkU7Q0FFQSxTQUFTLFNBQVM7RUFDaEIsT0FBTyxTQUFTLGVBQWUsUUFBUSxhQUFhLGVBQWUsQ0FBQztDQUN0RTtDQUVBLFdBQVcsT0FBTztFQUNoQixPQUFPLEtBQUssU0FBUyxNQUFNLFlBQVksUUFBUSxhQUFhLGVBQWUsTUFBTSxNQUFNLEVBQUU7Q0FDM0Y7O0NBR0EsY0FBYyxPQUFPO0VBQ25CLE1BQU0sU0FBUyxLQUFLLG9CQUFvQjtFQUN4QyxJQUFJLE9BQU87RUFDWCxJQUFJLE1BQU0sUUFBUSxnQkFBZ0IsV0FBVztHQUUzQyxNQUFNLFVBQ0osS0FBSyxXQUFXLEtBQUssS0FDckIsTUFBTSxLQUFLLEtBQUssaUJBQWlCLG1CQUFtQixNQUFNLEdBQUcscUNBQXFDLENBQUMsQ0FBQyxDQUFDLE1BQ2xHLFdBQVcsT0FBTyxlQUFlLENBQUMsQ0FBQyxTQUFTLENBQy9DO0dBQ0YsSUFBSSxTQUFTO0lBQ1gsTUFBTSxRQUFRLE9BQU8sTUFBTSxRQUFRLFVBQVUsS0FBSztJQUNsRCxNQUFNLFVBQVUsU0FBUyxnQkFBZ0IsY0FBYyxRQUFRO0lBQy9ELE9BQU8sS0FBSyxNQUFNLEtBQUssSUFBSSxpQkFBaUIsS0FBSyxJQUFJLFFBQVEsc0JBQXNCLENBQUMsQ0FBQyxNQUFNLE9BQU8sQ0FBQyxDQUFDO0dBQ3RHO0VBQ0Y7RUFFQSxLQUFLLGtCQUFrQixNQUFNO0VBQzdCLElBQUksU0FBUyxRQUFRLFNBQVMsS0FBSyxXQUFXO0dBQzVDLEtBQUssWUFBWTtHQUNqQixLQUFLLE1BQU0sWUFBWSxnQkFBZ0IsR0FBRyxLQUFLLEdBQUc7RUFDcEQ7Q0FDRjtDQUVBLHNCQUFzQjtFQUNwQixPQUFPLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxLQUFLLHNCQUFzQixDQUFDLENBQUMsTUFBTSxDQUFDO0NBQ3BFO0NBRUEsa0JBQWtCLFFBQVE7RUFDeEIsSUFBSSxXQUFXLEtBQUssY0FBYztFQUNsQyxLQUFLLGVBQWU7RUFDcEIsS0FBSyxNQUFNLFlBQVksbUJBQW1CLEdBQUcsT0FBTyxHQUFHO0NBQ3pEOztDQUdBLGdCQUFnQjtFQUNkLE1BQU0sT0FBTyxLQUFLO0VBRWxCLElBQUksQ0FBQyxLQUFLLGNBQWMsS0FBSyxjQUFjLFFBQVEsS0FBSyxXQUFXLElBQUksQ0FBQztFQUN4RSxLQUFLLFNBQVMsU0FBUyxZQUFZLFFBQVEsZ0JBQWdCLGFBQWEsS0FBSyxTQUFTLE9BQU8sTUFBTSxJQUFJLENBQUM7RUFDeEcsSUFBSSxNQUFNO0dBQ1IsS0FBSyxRQUFRLFdBQVcsS0FBSyxRQUFRLGdCQUFnQixZQUFZLFlBQVk7R0FDN0UsS0FBSyxLQUFLO0VBQ1osT0FBTztHQUNMLE9BQU8sS0FBSyxRQUFRO0dBQ3BCLEtBQUssZ0JBQWdCO0VBQ3ZCO0VBQ0EsS0FBSyxZQUFZO0NBQ25CO0NBRUEsYUFBYTtFQUNYLEtBQUssV0FBVyxZQUFZO0NBQzlCO0NBSUEsV0FBVyxRQUFRO0VBQ2pCLElBQUksQ0FBQyxLQUFLLGFBQWEsaUJBQWlCLEdBQUc7RUFDM0MsTUFBTSxXQUFXLFVBQVUsTUFBTSxnQkFBZ0IsV0FBVyxLQUFLLGFBQWE7RUFFOUUsS0FBSyxTQUFTLFNBQVMsWUFBWTtHQUNqQyxRQUFRLGlCQUFpQixpQkFBaUIsVUFBVSxRQUFRLEtBQUssS0FBSyxLQUFLLFVBQVUsT0FBTyxHQUFHLEVBQUUsT0FBTyxDQUFDO0dBQ3pHLFFBQVEsaUJBQWlCLGlCQUFpQixVQUFVLFFBQVEsS0FBSyxLQUFLLEtBQUssY0FBYyxHQUFHLEVBQUUsT0FBTyxDQUFDO0dBQ3RHLFFBQVEsaUJBQWlCLFVBQVUsVUFBVSxLQUFLLGVBQWUsT0FBTyxPQUFPLEdBQUcsRUFBRSxPQUFPLENBQUM7RUFDOUYsQ0FBQztFQUNELEtBQUssT0FBTyxTQUFTLFVBQVU7R0FDN0IsTUFBTSxpQkFBaUIsaUJBQWlCLFVBQVUsUUFBUSxLQUFLLEtBQUssYUFBYSxLQUFLLFVBQVUsR0FBRyxFQUFFLE9BQU8sQ0FBQztHQUM3RyxNQUFNLGlCQUFpQixpQkFBaUIsVUFBVSxRQUFRLEtBQUssS0FBSyxLQUFLLGNBQWMsR0FBRyxFQUFFLE9BQU8sQ0FBQztFQUN0RyxDQUFDO0VBRUQsS0FBSyxpQkFBaUIscUJBQXFCLENBQUMsQ0FBQyxTQUFTLFNBQVM7R0FDN0QsS0FBSyxpQkFBaUIsaUJBQWlCLFVBQVUsUUFBUSxLQUFLLEtBQUssS0FBSyxjQUFjLEVBQUUsR0FBRyxFQUFFLE9BQU8sQ0FBQztFQUN2RyxDQUFDO0NBQ0g7Q0FFQSxVQUFVLFNBQVM7RUFDakIsYUFBYSxLQUFLLFVBQVU7RUFDNUIsYUFBYSxLQUFLLFNBQVM7RUFDM0IsTUFBTSxRQUFRLEtBQUssU0FBUyxPQUFPO0VBQ25DLElBQUksQ0FBQyxTQUFTLE1BQU0sUUFBUSxlQUFlLEdBQUc7RUFFOUMsTUFBTSxRQUFRLEtBQUssWUFBWSxJQUFJO0VBQ25DLEtBQUssWUFBWSxpQkFBaUI7R0FDaEMsSUFBSSxNQUFNLFFBQVEsZUFBZSxHQUFHO0dBQ3BDLEtBQUssZ0JBQWdCO0dBQ3JCLE1BQU0sWUFBWSxFQUFFLFFBQVEsUUFBUSxDQUFDO0VBQ3ZDLEdBQUcsS0FBSztDQUNWO0NBRUEsY0FBYyxRQUFRLG1CQUFtQjtFQUN2QyxhQUFhLEtBQUssU0FBUztFQUMzQixhQUFhLEtBQUssVUFBVTtFQUM1QixLQUFLLGFBQWEsaUJBQWlCO0dBQ2pDLE1BQU0sT0FBTyxLQUFLO0dBRWxCLElBQUksUUFBUSxTQUFTLEtBQUssaUJBQWlCLENBQUMsS0FBSyxTQUFTLFNBQVMsYUFBYSxHQUFHLEtBQUssWUFBWTtFQUN0RyxHQUFHLEtBQUs7Q0FDVjs7Q0FHQSxlQUFlLE9BQU8sU0FBUztFQUM3QixhQUFhLEtBQUssU0FBUztFQUMzQixNQUFNLFFBQVEsS0FBSyxTQUFTLE9BQU87RUFDbkMsSUFBSSxTQUFTLFVBQVUsS0FBSyxpQkFBaUIsTUFBTSxRQUFRLGVBQWUsR0FBRztHQUMzRSxNQUFNLGVBQWU7R0FDckIsS0FBSyxnQkFBZ0I7RUFDdkI7Q0FDRjtDQUlBLGVBQWUsUUFBUTtFQUNyQixNQUFNLE9BQU8sS0FBSyxXQUFXO0VBQzdCLElBQUksQ0FBQyxNQUFNO0VBQ1gsS0FBSyxpQkFBaUIsOEJBQThCLENBQUMsQ0FBQyxTQUFTLFNBQVM7R0FDdEUsS0FBSyxpQkFBaUIsc0JBQXNCLEtBQUssY0FBYyxJQUFJLEdBQUcsRUFBRSxPQUFPLENBQUM7R0FDaEYsS0FBSyxpQkFBaUIsZUFBZSxLQUFLLGNBQWMsSUFBSSxHQUFHLEVBQUUsT0FBTyxDQUFDO0VBQzNFLENBQUM7RUFDRCxLQUFLLGlCQUFpQixzQkFBdUIsS0FBSyxlQUFlLE1BQU8sRUFBRSxPQUFPLENBQUM7RUFDbEYsS0FBSyxpQkFBaUIsc0JBQXNCO0dBQzFDLEtBQUssZUFBZTtHQUNwQixNQUFNLE9BQU8sS0FBSztHQUNsQixLQUFLLGNBQWMsUUFBUSxLQUFLLFdBQVcsSUFBSSxDQUFDO0VBQ2xELEdBQUcsRUFBRSxPQUFPLENBQUM7RUFDYixLQUFLLGlCQUFpQixhQUFhLFVBQVU7R0FDM0MsSUFBSSxDQUFDLEtBQUssU0FBUyxNQUFNLGFBQWEsS0FBSyxDQUFDLEtBQUssV0FBVyxLQUFLLGNBQWMsSUFBSTtFQUNyRixHQUFHLEVBQUUsT0FBTyxDQUFDO0NBQ2Y7Q0FFQSxjQUFjLFFBQVE7RUFDcEIsTUFBTSxZQUFZLEtBQUs7RUFDdkIsSUFBSSxDQUFDLFdBQVc7RUFDaEIsSUFBSSxDQUFDLFFBQVE7R0FDWCxVQUFVLGdCQUFnQixjQUFjO0dBQ3hDO0VBQ0Y7RUFDQSxNQUFNLE9BQU8sVUFBVSxjQUFjLHNCQUFzQjtFQUMzRCxNQUFNLE9BQU8sT0FBTyxzQkFBc0I7RUFFMUMsTUFBTSxZQUFZLENBQUMsVUFBVSxhQUFhLGNBQWM7RUFDeEQsSUFBSSxXQUFXLFVBQVUsTUFBTSxxQkFBcUI7RUFDcEQsVUFBVSxNQUFNLFlBQVksaUJBQWlCLEdBQUcsS0FBSyxPQUFPLEtBQUssS0FBSyxHQUFHO0VBQ3pFLFVBQVUsTUFBTSxZQUFZLGlCQUFpQixHQUFHLEtBQUssTUFBTSxLQUFLLElBQUksR0FBRztFQUN2RSxVQUFVLE1BQU0sWUFBWSxpQkFBaUIsR0FBRyxLQUFLLE1BQU0sR0FBRztFQUM5RCxVQUFVLE1BQU0sWUFBWSxpQkFBaUIsR0FBRyxLQUFLLE9BQU8sR0FBRztFQUMvRCxVQUFVLGFBQWEsZ0JBQWdCLEVBQUU7RUFDekMsSUFBSSxXQUFXLDRCQUE0QixVQUFVLE1BQU0sZUFBZSxxQkFBcUIsQ0FBQztDQUNsRzs7Q0FLQSxZQUFZLFFBQVE7RUFDbEIsTUFBTSxRQUFRLFNBQVMsZUFBZSxjQUFjO0VBQ3BELElBQUksQ0FBQyxPQUFPLGNBQWMsNkJBQTZCLEdBQUc7RUFDMUQsTUFBTSxhQUFhO0dBQ2pCLEtBQUsscUNBQWlCLE9BQU87RUFDL0I7RUFDQSxLQUFLLGlCQUFpQix1QkFBdUIsQ0FBQyxDQUFDLFNBQVMsWUFBWTtHQUNsRSxLQUFLLE1BQU0sUUFBUTtJQUFDO0lBQWdCO0lBQVM7R0FBYSxHQUFHLFFBQVEsaUJBQWlCLE1BQU0sTUFBTTtJQUFFO0lBQVEsTUFBTTtHQUFLLENBQUM7RUFDMUgsQ0FBQztFQUNELE1BQU0saUJBQWlCLGdCQUFnQixNQUFNO0dBQUU7R0FBUSxNQUFNO0VBQUssQ0FBQztDQUNyRTtDQUlBLHdCQUF3QixRQUFRO0VBQzlCLE1BQU0sUUFBUSxLQUFLLGNBQWMsNEJBQTRCO0VBQzdELE1BQU0sT0FBTyxLQUFLLGNBQWMsMEJBQTBCO0VBQzFELElBQUksQ0FBQyxTQUFTLENBQUMsTUFBTTtFQUNyQixNQUFNLFFBQVEsTUFBTSxLQUFLLEtBQUssaUJBQWlCLGVBQWUsQ0FBQztFQUMvRCxNQUFNLFlBQVksS0FBSyxjQUFjLCtCQUErQjtFQUNwRSxNQUFNLFFBQVEsS0FBSyxjQUFjLDJCQUEyQjtFQUU1RCxNQUFNLGlCQUFpQixlQUFlO0dBQ3BDLE1BQU0sUUFBUSxNQUFNLE1BQU0sS0FBSyxDQUFDLENBQUMsWUFBWTtHQUM3QyxJQUFJLFVBQVU7R0FDZCxNQUFNLFNBQVMsU0FBUztJQUN0QixNQUFNLFFBQVEsQ0FBQyxTQUFTLEtBQUssUUFBUSxLQUFLLFNBQVMsS0FBSztJQUN4RCxLQUFLLFNBQVMsQ0FBQztJQUNmLElBQUksT0FBTztHQUNiLENBQUM7R0FDRCxJQUFJLFdBQVcsVUFBVSxTQUFTLFFBQVEsS0FBSztHQUMvQyxPQUFPLFVBQVUsT0FBTyxVQUFVLFVBQVUsQ0FBQztFQUMvQyxHQUFHLEVBQUUsT0FBTyxDQUFDO0VBRWIsTUFBTSxpQkFBaUIsWUFBWSxVQUFVO0dBQzNDLElBQUksTUFBTSxRQUFRLFNBQVM7R0FDM0IsTUFBTSxlQUFlO0dBQ3JCLE1BQU0sTUFBTSxTQUFTLENBQUMsS0FBSyxNQUFNLENBQUMsRUFBRSxjQUFjLFFBQVEsQ0FBQyxFQUFFLE1BQU07RUFDckUsR0FBRyxFQUFFLE9BQU8sQ0FBQztDQUNmOztDQUtBLGFBQWEsUUFBUTtFQUNuQixJQUFJLENBQUMsS0FBSyxhQUFhLGtCQUFrQixHQUFHO0VBQzVDLEtBQUssZ0JBQWdCO0VBQ3JCLEtBQUssa0JBQWtCO0VBQ3ZCLEtBQUssaUJBQWlCLGlCQUFpQixLQUFLLFlBQVksR0FBRyxFQUFFLE9BQU8sQ0FBQztFQUNyRSxLQUFLLGlCQUFpQixrQkFBa0IsNEJBQTRCLEtBQUssWUFBWSxDQUFDLEdBQUcsRUFBRSxPQUFPLENBQUM7RUFDbkcsU0FBUyxpQkFBaUIsK0JBQStCLEtBQUssa0JBQWtCLEdBQUcsS0FBSyxZQUFZLElBQUksRUFBRSxPQUFPLENBQUM7RUFDbEgsU0FBUyxpQkFBaUIsa0NBQWtDLEtBQUssa0JBQWtCLEdBQUcsS0FBSyxZQUFZLElBQUksRUFBRSxPQUFPLENBQUM7RUFDckgsS0FBSyxZQUFZO0NBQ25CO0NBRUEsb0JBQW9CO0VBQ2xCLE1BQU0sU0FBUyxTQUFTLGNBQWMsMkRBQTJEO0VBQ2pHLElBQUksV0FBVyxLQUFLLGVBQWU7RUFFbkMsSUFBSSxDQUFDLFFBQVEsS0FBSyxnQkFBZ0I7T0FDN0IsSUFBSSxDQUFDLEtBQUssZUFBZSxLQUFLLGdCQUFnQjtFQUNuRCxLQUFLLGdCQUFnQjtFQUNyQixLQUFLLGVBQWU7Q0FDdEI7Ozs7O0NBTUEsaUJBQWlCO0VBQ2YsS0FBSyxpQkFBaUIsV0FBVztFQUNqQyxLQUFLLGtCQUFrQjtFQUN2QixNQUFNLFNBQVMsS0FBSztFQUNwQixJQUFJLENBQUMsVUFBVSxLQUFLLGNBQWMsUUFBVztFQUM3QyxLQUFLLGdCQUFnQixLQUFLO0VBQzFCLEtBQUssa0JBQWtCLElBQUksc0JBQ3hCLFlBQVk7R0FDWCxLQUFLLGdCQUFnQixDQUFDLFFBQVEsUUFBUSxTQUFTLEVBQUUsQ0FBQztHQUNsRCxLQUFLLFlBQVk7RUFDbkIsR0FDQTtHQUFFLE1BQU07R0FBVSxZQUFZLElBQUksS0FBSyxjQUFjO0VBQWdCLENBQ3ZFO0VBQ0EsS0FBSyxnQkFBZ0IsUUFBUSxNQUFNO0NBQ3JDO0NBRUEsY0FBYztFQUNaLElBQUksQ0FBQyxLQUFLLGFBQWEsa0JBQWtCLEdBQUc7RUFFNUMsTUFBTSxTQURTLEtBQUssZUFBZSxjQUFjLEtBQUssZ0JBQWdCLFNBQzlDLFFBQVEsS0FBSyxTQUFTLEtBQUssUUFBUSxLQUFLLFFBQVEsSUFBSSxLQUFLLEtBQUssUUFBUSxzQkFBc0I7RUFDcEgsS0FBSyxnQkFBZ0IsY0FBYyxLQUFLO0NBQzFDO0NBSUEsVUFBVSxPQUFPO0VBRWYsSUFBSSxNQUFNLFFBQVEsU0FBUyxDQUFDLEtBQUssYUFBYSxTQUFTO0dBQ3JELFVBQVUsT0FBTyxLQUFLLGNBQWMsS0FBSyxRQUFRLE9BQU8sS0FBSyxTQUFTLEtBQUs7R0FDM0U7RUFDRjtFQUNBLElBQUksTUFBTSxRQUFRLFlBQVksQ0FBQyxLQUFLLFFBQVEsUUFBUSxLQUFLLFdBQVc7RUFDcEUsS0FBSyxPQUFPLE9BQU87RUFDbkIsS0FBSyxPQUFPLGNBQWMsU0FBUyxDQUFDLEVBQUUsTUFBTTtDQUM5QztDQUVBLGlCQUFpQjtFQUVmLElBRGEsS0FBSyxPQUFPLE1BQ2Y7R0FFUixLQUFLLGtCQUFrQixLQUFLLG9CQUFvQixDQUFDO0dBQ2pELEtBQUssS0FBSztFQUNaLE9BQ0ssS0FBSyxXQUFXO0VBQ3JCLEtBQUssWUFBWTtDQUNuQjtDQUVBLHFCQUFxQjtFQUNuQixLQUFLLFdBQVc7RUFDaEIsSUFBSSxLQUFLLGFBQWEsV0FBVyxLQUFLLFFBQVEsTUFBTSxLQUFLLE9BQU8sT0FBTztDQUN6RTtDQUlBLFdBQVc7RUFFVCxNQUFNLE9BQU8sS0FBSztFQUNsQixNQUFNLFdBQVcsS0FBSyxRQUFRLFdBQVc7RUFDekMsTUFBTSxJQUFJLFdBQVcsT0FBTyxVQUFVO0VBQ3RDLElBQUksTUFBTSxLQUFLLGNBQWMsSUFBSTtFQUVqQyxJQUFJLENBQUMsVUFBVTtFQUNmLElBQUksS0FBSyxnQkFBZ0IsUUFBVztHQUNsQyxLQUFLLGNBQWM7R0FDbkI7RUFDRjtFQUNBLE1BQU0sUUFBUSxJQUFJLEtBQUs7RUFDdkIsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJLGtCQUFrQjtFQUN4QyxLQUFLLGNBQWM7RUFFbkIsTUFBTSxXQUFXLEtBQUssUUFBUSxRQUFRO0VBQ3RDLElBQUksUUFBUSxLQUFLLEtBQUssS0FBSyxhQUFhLEtBQUssaUJBQWlCLENBQUMsVUFBVSxLQUFLLEtBQUs7T0FDOUUsSUFBSSxRQUFRLEdBQUcsS0FBSyxLQUFLO0NBQ2hDO0NBR0EsT0FBTztFQUNMLElBQUksQ0FBQyxLQUFLLFFBQVEsYUFBYSxvQkFBb0IsR0FBRyxLQUFLLFFBQVEsYUFBYSxzQkFBc0IsRUFBRTtDQUMxRztDQUVBLE9BQU87RUFDTCxJQUFJLEtBQUssUUFBUSxhQUFhLG9CQUFvQixHQUFHLEtBQUssUUFBUSxnQkFBZ0Isb0JBQW9CO0NBQ3hHO0NBSUEsY0FBYyxPQUFPLFVBQVU7RUFDN0IsTUFBTSxRQUFRLE1BQU0sT0FBTyxVQUFVLHFCQUFxQjtFQUMxRCxJQUFJLENBQUMsU0FBUyxDQUFDLEtBQUssU0FBUyxLQUFLLEdBQUc7RUFDckMsSUFBSSxZQUFZLENBQUMsTUFBTSxRQUFRLGVBQWUsR0FBRyxNQUFNLFlBQVk7T0FDOUQsSUFBSSxDQUFDLFlBQVksTUFBTSxRQUFRLGVBQWUsR0FBRyxNQUFNLFlBQVk7Q0FDMUU7QUFDRjtBQUVBLElBQUksQ0FBQyxlQUFlLElBQUksYUFBYSxHQUNuQyxlQUFlLE9BQU8sZUFBZSxVQUFVOzs7Ozs7O0FDcGJqRCxJQUFNLG1CQUFtQjtBQUN6QixJQUFNLG1CQUFtQjtBQUV6QixTQUFTLFVBQVUsT0FBTztDQUN4QixJQUFJLE1BQU0sa0JBQWtCLGtCQUFrQixNQUFNLE9BQU8sYUFBYSxlQUFlLEVBQUU7QUFDM0Y7QUFFQSxTQUFTLGFBQWE7Q0FDcEIsU0FBUyxpQkFBaUIsUUFBUSxXQUFXLElBQUk7Q0FDakQsU0FBUyxpQkFBaUIsU0FBUyxXQUFXLElBQUk7Q0FFbEQsS0FBSyxNQUFNLFNBQVMsU0FBUyxRQUMzQixJQUFJLE1BQU0sVUFBVSxNQUFNLGFBQWEsZUFBZSxFQUFFO0FBRTVEO0FBRUEsU0FBUyx5QkFBeUI7Q0FDaEMsSUFBSSxDQUFDLE9BQU8sY0FBYyxTQUFTLGdCQUFnQixRQUFRLHVCQUF1QixRQUFXO0NBRTdGLElBQUksTUFBTTtDQUNWLElBQUksWUFBWTtDQUNoQixJQUFJLGFBQWE7Q0FFakIsTUFBTSxhQUFhO0VBQ2pCLGFBQWEsU0FBUztFQUN0QixhQUFhLFVBQVU7RUFDdkIsSUFBSSxLQUFLLFFBQVEsZUFBZSxHQUFHLElBQUksWUFBWTtDQUNyRDtDQUNBLE1BQU0sYUFBYTtFQUNqQixJQUFJLENBQUMsS0FBSztHQUNSLE1BQU0sU0FBUyxjQUFjLEtBQUs7R0FDbEMsSUFBSSxVQUFVO0dBQ2QsSUFBSSxhQUFhLGVBQWUsTUFBTTtHQUN0QyxJQUFJLFlBQVk7R0FDaEIsU0FBUyxLQUFLLE9BQU8sR0FBRztFQUMxQjtFQUNBLElBQUksWUFBWTtFQUNoQixhQUFhLFdBQVcsTUFBTSxnQkFBZ0I7Q0FDaEQ7Q0FFQSxPQUFPLFdBQVcsaUJBQWlCLGFBQWEsRUFBRSxhQUFhLHNCQUFzQjtFQUVuRixJQUFJLFlBQVksZ0JBQWdCLG9CQUFvQixRQUFRLENBQUMsWUFBWSxJQUFJLFdBQVcsTUFBTSxHQUFHO0VBQ2pHLEtBQUs7RUFDTCxZQUFZLFdBQVcsTUFBTSxnQkFBZ0I7Q0FDL0MsQ0FBQztDQUdELE9BQU8saUJBQWlCLFlBQVksSUFBSTtDQUN4QyxPQUFPLGlCQUFpQixZQUFZLElBQUk7Q0FDeEMsT0FBTyxXQUFXLGlCQUFpQixpQkFBaUIsSUFBSTtBQUMxRDtBQUVBLFNBQWdCLG9CQUFvQjtDQUNsQyxXQUFXO0NBQ1gsdUJBQXVCO0FBQ3pCOzs7Ozs7Ozs7QUN0REEsU0FBZ0IscUJBQXFCO0NBQ25DLE1BQU0sT0FBTyxTQUFTO0NBQ3RCLElBQUkscUJBQXFCO0VBQ3ZCLElBQUksaUJBQWlCLElBQUksQ0FBQyxDQUFDLGNBQWMsVUFBVTtFQUNuRCxNQUFNLFFBQVEsR0FBRyxPQUFPLGFBQWEsS0FBSyxZQUFZO0VBRXRELEtBRGdCLEtBQUssTUFBTSxpQkFBaUIsbUJBQW1CLEtBQUssV0FDcEQsT0FBTyxLQUFLLE1BQU0sWUFBWSxxQkFBcUIsS0FBSztDQUMxRSxDQUFDLENBQUMsQ0FBQyxRQUFRLElBQUk7QUFDakI7Ozs7OztBQ1pBLFNBQWdCLGVBQWU7Q0FDN0IsTUFBTSxPQUFPLFNBQVM7Q0FDdEIsTUFBTSxnQkFBZ0IsS0FBSyxnQkFBZ0IseUJBQXlCO0NBRXBFLFNBQVMsaUJBQWlCLFlBQVksVUFBVTtFQUM5QyxJQUFJLE1BQU0sUUFBUSxVQUFVO0VBQzVCLEtBQUssZ0JBQWdCLDJCQUEyQixJQUFJO0VBQ3BELFNBQVMsaUJBQWlCLGVBQWUsU0FBUyxFQUFFLE1BQU0sS0FBSyxDQUFDO0VBQ2hFLFNBQVMsaUJBQWlCLFdBQVcsU0FBUyxFQUFFLE1BQU0sS0FBSyxDQUFDO0NBQzlELENBQUM7QUFDSDs7QUNDQSxtQkFBbUI7QUFDbkIsa0JBQWtCO0FBQ2xCLG1CQUFtQjtBQUNuQixhQUFhO0FBRWIsSUFBTSxtQkFBbUI7QUFFekIsU0FBUyxXQUFXLElBQUk7Q0FDdEIsSUFBSSxTQUFTLGVBQWUsV0FDMUIsR0FBRztNQUVILFNBQVMsaUJBQWlCLG9CQUFvQixFQUFFO0FBRXBEOzs7OztBQU1BLFNBQVMsZUFBZSxPQUFPLFVBQVU7Q0FDdkMsTUFBTSxXQUFXLEtBQUssaUJBQWlCLGdCQUFnQjtDQUN2RCxNQUFNLFVBQVUsS0FBSyxpQkFBaUIsdUJBQXVCO0NBQzdELElBQUksQ0FBQyxTQUFTLFVBQVUsQ0FBQyxRQUFRLFFBQVE7Q0FFekMsZUFBZTtFQUM0QixRQUFFLHlCQUEzQyxPQUFPOztDQUE0Qix3REFBTSxFQUFFLHFCQUFxQixlQUFlLElBQUksQ0FBQyxDQUN0RjtBQUNGO0FBR0EsU0FBUyxpQkFBaUIsT0FBTyxVQUFVO0NBQ3pDLE1BQU0sUUFBUSxLQUFLLGlCQUFpQiwrREFBK0Q7Q0FDbkcsSUFBSSxNQUFNLFFBQVEsZUFBZSxpQ0FBYSxPQUFPLHlFQUE2QjtBQUNwRjtBQUdBLFNBQVMsbUJBQW1CO0NBQzFCLE1BQU0sWUFBWSxTQUFTLGdCQUFnQixRQUFRO0NBQ25ELElBQUksQ0FBQyxhQUFhLENBQUMsT0FBTyxXQUFXLDZEQUE2RCxDQUFDLENBQUMsU0FBUztDQUM3RztFQUE0QyxRQUFFLDJCQUE5QyxPQUFPOztDQUErQixvREFBTSxFQUFFLHVCQUF1QixpQkFBaUIsU0FBUyxDQUFDO0FBQ2xHO0FBRUEsaUJBQWlCO0NBQ2Ysb0JBQW9CO0NBQ3BCLGtCQUFrQjtDQUNsQixlQUFlO0NBQ2YsaUJBQWlCO0NBQ2pCLGlCQUFpQjtDQUNqQixrQkFBa0I7QUFDcEIsQ0FBQztBQUVELFNBQVMsaUJBQWlCLHlCQUF5QixVQUFVO0NBQzNELGVBQWUsTUFBTSxNQUFNO0NBQzNCLGlCQUFpQixNQUFNLE1BQU07Q0FDN0Isa0JBQWtCLE1BQU0sTUFBTTtBQUNoQyxDQUFDIiwibmFtZXMiOltdLCJpZ25vcmVMaXN0IjpbXSwic291cmNlcyI6WyIuLi9mcm9udGVuZC9zY3JpcHRzL2FjY291bnQtYXZhdGFyLmpzIiwiLi4vZnJvbnRlbmQvc2NyaXB0cy9hY2NvdW50LWRlZmVycmVkLmpzIiwiLi4vZnJvbnRlbmQvc2NyaXB0cy9oZWFkZXIuanMiLCIuLi9mcm9udGVuZC9zY3JpcHRzL2xvYWRpbmctc3RhdGVzLmpzIiwiLi4vZnJvbnRlbmQvc2NyaXB0cy9zY3JvbGxiYXItd2lkdGguanMiLCIuLi9mcm9udGVuZC9zY3JpcHRzL3Rvb2x0aXBzLmpzIiwiLi4vZnJvbnRlbmQvZW50cnlwb2ludHMvdGhlbWUuanMiXSwic291cmNlc0NvbnRlbnQiOlsiLyoqXG4gKiBBdmF0YXIgZGEgY29ubmVzc28gZGkgPHNob3BpZnktYWNjb3VudD46IGZvZ2xpbyBhZG90dGF0byBuZWxsbyBzaGFkb3cgcm9vdCAobmVzc3VuIHBhcnQgbsOpIHZhcmlhYmlsZSBwZXIgbG8gc3RhdG8pLlxuICogLSBIb3ZlciBzZW56YSBgc2NhbGVgIChhIDMzLDYgcHggbCdpbml6aWFsZSBzYWx0YXZhKTogaWwgcmlzY29udHJvIMOoIGlsIGNvbG9yZS5cbiAqIC0gTW9uZXRhIDNEIGRlbCBsb2dpbiBjb24gU2hvcCByZXNhIHBpYXR0YSAoc2ZvY2F2YSBsJ2luaXppYWxlKSwgY29uIHVuIHNvbG8gZGlzY28gdmlvbGEgc290dG8gcXVlbGxvIGludGVybm86IGNvblxuICogICB0cmUgc2ZvbmRpIHN1bGxvIHN0ZXNzbyBib3JkbyBjdXJ2byBsJ2FudGlhbGlhc2luZyBsbyBzZ3JhbmF2YS4gTGEgcm90YXppb25lIGRpIGJlbnZlbnV0byAoLmFuaW1hdGVkKSByZXN0YS5cbiAqIENsYXNzaSBpbnRlcm5lOiBzZSBTaG9waWZ5IGxlIGNhbWJpYSBzaSB0b3JuYSBhbGwnYXNwZXR0byBwcmVkZWZpbml0bywgc2VuemEgZXJyb3JpLiBgOmhvc3RgIGFsemEgbGEgc3BlY2lmaWNpdMOgLlxuICovXG5cbmNvbnN0IENTUyA9IGBcbiAgOmhvc3QgLmFjY291bnQtYnV0dG9uX19hdmF0YXI6aG92ZXIge1xuICAgIHNjYWxlOiBub25lO1xuICB9XG5cbiAgOmhvc3QgLmFjY291bnQtYnV0dG9uLS1zaG9wLWN1c3RvbWVyOm5vdCguYW5pbWF0ZWQpLFxuICA6aG9zdCAuYWNjb3VudC1idXR0b24tLXNob3AtY3VzdG9tZXI6bm90KC5hbmltYXRlZCkgLmFjY291bnQtYnV0dG9uX19jb2luLWZyb250IHtcbiAgICB0cmFuc2Zvcm0tc3R5bGU6IGZsYXQ7XG4gICAgYmFja2ZhY2UtdmlzaWJpbGl0eTogdmlzaWJsZTtcbiAgfVxuXG4gIDpob3N0IC5hY2NvdW50LWJ1dHRvbi0tc2hvcC1jdXN0b21lcjpub3QoLmFuaW1hdGVkKTo6YWZ0ZXIsXG4gIDpob3N0IC5hY2NvdW50LWJ1dHRvbi0tc2hvcC1jdXN0b21lcjpub3QoLmFuaW1hdGVkKSAuYWNjb3VudC1idXR0b25fX2NvaW4tZnJvbnQ6OmJlZm9yZSxcbiAgOmhvc3QgLmFjY291bnQtYnV0dG9uLS1zaG9wLWN1c3RvbWVyOm5vdCguYW5pbWF0ZWQpIC5hY2NvdW50LWJ1dHRvbl9fY29pbi1iYWNrIHtcbiAgICBkaXNwbGF5OiBub25lO1xuICB9XG5cbiAgOmhvc3QgLmFjY291bnQtYnV0dG9uLS1zaG9wLWN1c3RvbWVyOm5vdCguYW5pbWF0ZWQpIHtcbiAgICBiYWNrZ3JvdW5kLWNvbG9yOiB0cmFuc3BhcmVudDtcbiAgfVxuXG4gIDpob3N0IC5hY2NvdW50LWJ1dHRvbi0tc2hvcC1jdXN0b21lcjpub3QoLmFuaW1hdGVkKSAuYWNjb3VudC1idXR0b25fX2NvaW4tZnJvbnQ6bm90KC5hY2NvdW50LWJ1dHRvbl9fY29pbi1mcm9udC0taGFzLWltYWdlKSB7XG4gICAgaXNvbGF0aW9uOiBpc29sYXRlO1xuICAgIGJhY2tncm91bmQtY29sb3I6IHZhcigtLXNob3AtYnJhbmQtY29sb3IpO1xuICB9XG5cbiAgOmhvc3QgLmFjY291bnQtYnV0dG9uLS1zaG9wLWN1c3RvbWVyOm5vdCguYW5pbWF0ZWQpIC5hY2NvdW50LWJ1dHRvbl9fY29pbi1mcm9udDpub3QoLmFjY291bnQtYnV0dG9uX19jb2luLWZyb250LS1oYXMtaW1hZ2UpOjpiZWZvcmUge1xuICAgIGRpc3BsYXk6IGJsb2NrO1xuICAgIGluc2V0OiB2YXIoLS1yaW5nLXdpZHRoKTtcbiAgICB3aWR0aDogYXV0bztcbiAgICBoZWlnaHQ6IGF1dG87XG4gICAgdHJhbnNmb3JtOiBub25lO1xuICAgIGJhY2tncm91bmQtY29sb3I6IHZhcigtLXNob3BpZnktYWNjb3VudC1zaWduZWQtaW4tYXZhdGFyLWNvbG9yLWJhY2tncm91bmQsIHZhcigtLXNob3BpZnktYWNjb3VudC1jb2xvci1hY2NlbnQpKTtcbiAgfVxuXG4gIDpob3N0IC5hY2NvdW50LWJ1dHRvbi0tc2hvcC1jdXN0b21lcjpub3QoLmFuaW1hdGVkKSAuYWNjb3VudC1idXR0b25fX2NvaW4tZnJvbnQ6bm90KC5hY2NvdW50LWJ1dHRvbl9fY29pbi1mcm9udC0taGFzLWltYWdlKTo6YWZ0ZXIge1xuICAgIGRpc3BsYXk6IG5vbmU7XG4gIH1cblxuICBAbWVkaWEgKHByZWZlcnMtcmVkdWNlZC1tb3Rpb246IG5vLXByZWZlcmVuY2UpIHtcbiAgICA6aG9zdCAuYWNjb3VudC1idXR0b24tLXNob3AtY3VzdG9tZXI6bm90KC5hbmltYXRlZCkgLmFjY291bnQtYnV0dG9uX19jb2luLWZyb250OjpiZWZvcmUge1xuICAgICAgdHJhbnNpdGlvbjogYmFja2dyb3VuZC1jb2xvciB2YXIoLS10aW1pbmctc2hvcnQpIHZhcigtLWVhc2luZy1kZWZhdWx0KTtcbiAgICB9XG4gIH1cbmA7XG5cbmxldCBzaGVldDtcblxuLyoqIEEgb2duaSBjb25uZXNzaW9uZSBkZWxsJ2hlYWRlcjogaWwgdGhlbWUgZWRpdG9yIHJpY3JlYSBpbCBjb21wb25lbnRlLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZmluZUFjY291bnRBdmF0YXIocm9vdCkge1xuICBjb25zdCBhY2NvdW50cyA9IHJvb3QucXVlcnlTZWxlY3RvckFsbCgnc2hvcGlmeS1hY2NvdW50Jyk7XG4gIGlmICghYWNjb3VudHMubGVuZ3RoKSByZXR1cm47XG5cbiAgY3VzdG9tRWxlbWVudHMud2hlbkRlZmluZWQoJ3Nob3BpZnktYWNjb3VudCcpLnRoZW4oKCkgPT4ge1xuICAgIGlmICghc2hlZXQpIHtcbiAgICAgIHNoZWV0ID0gbmV3IENTU1N0eWxlU2hlZXQoKTtcbiAgICAgIHNoZWV0LnJlcGxhY2VTeW5jKENTUyk7XG4gICAgfVxuICAgIGFjY291bnRzLmZvckVhY2goKHsgc2hhZG93Um9vdCB9KSA9PiB7XG4gICAgICBpZiAoc2hhZG93Um9vdCAmJiAhc2hhZG93Um9vdC5hZG9wdGVkU3R5bGVTaGVldHMuaW5jbHVkZXMoc2hlZXQpKSB7XG4gICAgICAgIHNoYWRvd1Jvb3QuYWRvcHRlZFN0eWxlU2hlZXRzID0gWy4uLnNoYWRvd1Jvb3QuYWRvcHRlZFN0eWxlU2hlZXRzLCBzaGVldF07XG4gICAgICB9XG4gICAgfSk7XG4gIH0pO1xufVxuIiwiLyoqXG4gKiA8c2hvcGlmeS1hY2NvdW50PiBtb250YXRvIGFsbCdpbnRlbnppb25lIHBlciBpIGNsaWVudGkgbm9uIGNvbm5lc3NpIChkYXRhLWFjY291bnQtdGVtcGxhdGUgZGVsbCdoZWFkZXIpOiBhcHBlbmFcbiAqIG5lbGxhIHBhZ2luYSBwcmVwYXJhIGlsIGxvZ2luIGNvbiBTaG9wIChpZnJhbWUgZGkgc2hvcC5hcHAsIGRlY2luZSBkaSBzY3JpcHQpLCBjaGUgcGVzYXZhIHN1bCBUQlQuXG4gKiBTaG9waWZ5IG5vbiBkb2N1bWVudGEgdW4gbWV0b2RvIHBlciBhcHJpcmUgaWwgZm9nbGlvOiBjb24gaWwgbW91c2UgaWwgY29tcG9uZW50ZSBzb3N0aXR1aXNjZSBpbCBsaW5rIHByaW1hIGRlbFxuICogY2xpYzsgYWwgY2xpYyBzZW56YSBtb250YWdnaW8gKHRvY2NvLCB0YXN0aWVyYSkgc2kgbW9udGEgZSBzaSBwcmVtZSBpbCBwYXJ0IHNpZ25lZC1vdXQtYXZhdGFyLCBlIHNlIGwnZXZlbnRvIG9wZW5cbiAqIG5vbiBhcnJpdmEgc2kgdmEgYWxsYSBwYWdpbmEgZGkgYWNjZXNzby4gTGluayBlIHB1bHNhbnRlIGhhbm5vIGxvIHN0ZXNzbyBhc3BldHRvLlxuICovXG5cbi8vIE5laSB0ZW1pIGxvIGNhcmljYSBnacOgIGNvbnRlbnRfZm9yX2hlYWRlcjsgc2kgYWdnaXVuZ2Ugc2UgbWFuY2EgKG5vbiBkb2N1bWVudGF0byBjb24gaWwgY29tcG9uZW50ZSBpbiB1biA8dGVtcGxhdGU+KVxuY29uc3QgQUNDT1VOVF9TQ1JJUFQgPSAnaHR0cHM6Ly9jZG4uc2hvcGlmeS5jb20vc3RvcmVmcm9udC93ZWItY29tcG9uZW50cy9hY2NvdW50LmpzJztcbmNvbnN0IFJFQURZX1RJTUVPVVQgPSA1MDAwOyAvLyBtczogZGVmaW5pemlvbmUgZSBwcmltbyBkaXNlZ25vIGRlbCBwdWxzYW50ZSwgYW5jaGUgc3UgcmV0ZSBsZW50YVxuY29uc3QgT1BFTl9USU1FT1VUID0gMTUwMDsgLy8gbXM6IGRhbCBjbGljIGFsbCdldmVudG8gb3BlblxuXG5mdW5jdGlvbiBsb2FkQWNjb3VudFNjcmlwdCgpIHtcbiAgaWYgKGN1c3RvbUVsZW1lbnRzLmdldCgnc2hvcGlmeS1hY2NvdW50JykpIHJldHVybjtcbiAgaWYgKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoYHNjcmlwdFtzcmNePVwiJHtBQ0NPVU5UX1NDUklQVH1cIl1gKSkgcmV0dXJuO1xuICBjb25zdCBzY3JpcHQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzY3JpcHQnKTtcbiAgc2NyaXB0LnR5cGUgPSAnbW9kdWxlJztcbiAgc2NyaXB0LnNyYyA9IEFDQ09VTlRfU0NSSVBUO1xuICBkb2N1bWVudC5oZWFkLmFwcGVuZChzY3JpcHQpO1xufVxuXG4vKiogQXR0ZXNvIGZvdG9ncmFtbWEgcGVyIGZvdG9ncmFtbWE6IGlsIGNvbXBvbmVudGUgZGlzZWduYSBkb3BvIGwndXBncmFkZS4gKi9cbmZ1bmN0aW9uIHdhaXRGb3JCdXR0b24oYWNjb3VudCwgZGVhZGxpbmUpIHtcbiAgcmV0dXJuIG5ldyBQcm9taXNlKChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBjb25zdCBjaGVjayA9ICgpID0+IHtcbiAgICAgIGNvbnN0IGJ1dHRvbiA9IGFjY291bnQuc2hhZG93Um9vdD8ucXVlcnlTZWxlY3RvcignW3BhcnR+PVwic2lnbmVkLW91dC1hdmF0YXJcIl0nKTtcbiAgICAgIGlmIChidXR0b24pIHJlc29sdmUoYnV0dG9uKTtcbiAgICAgIGVsc2UgaWYgKHBlcmZvcm1hbmNlLm5vdygpID4gZGVhZGxpbmUgfHwgIWFjY291bnQuaXNDb25uZWN0ZWQpIHJlamVjdChuZXcgRXJyb3IoJ2FjY291bnQgYnV0dG9uIG5vdCByZWFkeScpKTtcbiAgICAgIGVsc2UgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGNoZWNrKTtcbiAgICB9O1xuICAgIGNoZWNrKCk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiB3aXRoVGltZW91dChwcm9taXNlLCBtcykge1xuICByZXR1cm4gUHJvbWlzZS5yYWNlKFtwcm9taXNlLCBuZXcgUHJvbWlzZSgoXywgcmVqZWN0KSA9PiBzZXRUaW1lb3V0KCgpID0+IHJlamVjdChuZXcgRXJyb3IoJ3RpbWVvdXQnKSksIG1zKSldKTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gb3BlbkFjY291bnQoYWNjb3VudCwgZmFsbGJhY2tVcmwpIHtcbiAgYWNjb3VudC5zZXRBdHRyaWJ1dGUoJ2FyaWEtYnVzeScsICd0cnVlJyk7XG4gIHRyeSB7XG4gICAgY29uc3QgZGVhZGxpbmUgPSBwZXJmb3JtYW5jZS5ub3coKSArIFJFQURZX1RJTUVPVVQ7XG4gICAgYXdhaXQgd2l0aFRpbWVvdXQoY3VzdG9tRWxlbWVudHMud2hlbkRlZmluZWQoJ3Nob3BpZnktYWNjb3VudCcpLCBSRUFEWV9USU1FT1VUKTtcbiAgICBjb25zdCBidXR0b24gPSBhd2FpdCB3YWl0Rm9yQnV0dG9uKGFjY291bnQsIGRlYWRsaW5lKTtcbiAgICBjb25zdCBvcGVuZWQgPSBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gYWNjb3VudC5hZGRFdmVudExpc3RlbmVyKCdvcGVuJywgcmVzb2x2ZSwgeyBvbmNlOiB0cnVlIH0pKTtcbiAgICAvLyBGb2N1cyBwcmltYSBkZWwgY2xpYzogYWxsYSBjaGl1c3VyYSB0b3JuYSBxdWksIG5vbiBzdSA8Ym9keT4gKGlsIGxpbmsgbm9uIGMnw6ggcGnDuSlcbiAgICBidXR0b24uZm9jdXMoeyBwcmV2ZW50U2Nyb2xsOiB0cnVlIH0pO1xuICAgIGJ1dHRvbi5jbGljaygpO1xuICAgIGF3YWl0IHdpdGhUaW1lb3V0KG9wZW5lZCwgT1BFTl9USU1FT1VUKTtcbiAgfSBjYXRjaCB7XG4gICAgd2luZG93LmxvY2F0aW9uLmhyZWYgPSBmYWxsYmFja1VybDtcbiAgfSBmaW5hbGx5IHtcbiAgICBhY2NvdW50LnJlbW92ZUF0dHJpYnV0ZSgnYXJpYS1idXN5Jyk7XG4gIH1cbn1cblxuLyoqXG4gKiBAcGFyYW0ge0hUTUxFbGVtZW50fSByb290IGhlYWRlclxuICogQHBhcmFtIHtBYm9ydFNpZ25hbH0gc2lnbmFsXG4gKiBAcGFyYW0geygpID0+IHZvaWR9IFtvbk1vdW50XSBjaGlhbWF0byBkb3BvIGwnaW5zZXJpbWVudG8gZGVsIGNvbXBvbmVudGVcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldHVwRGVmZXJyZWRBY2NvdW50KHJvb3QsIHNpZ25hbCwgb25Nb3VudCkge1xuICBjb25zdCB0ZW1wbGF0ZSA9IHJvb3QucXVlcnlTZWxlY3RvcigndGVtcGxhdGVbZGF0YS1hY2NvdW50LXRlbXBsYXRlXScpO1xuICBjb25zdCBsaW5rID0gcm9vdC5xdWVyeVNlbGVjdG9yKCdhW2RhdGEtYWNjb3VudC1mYWxsYmFja10nKTtcbiAgaWYgKCF0ZW1wbGF0ZSB8fCAhbGluaykgcmV0dXJuO1xuXG4gIGxpbmsuc2V0QXR0cmlidXRlKCdhcmlhLWhhc3BvcHVwJywgJ2RpYWxvZycpO1xuICBsZXQgYWNjb3VudCA9IG51bGw7XG5cbiAgY29uc3QgbW91bnQgPSAoKSA9PiB7XG4gICAgaWYgKGFjY291bnQpIHJldHVybiBhY2NvdW50O1xuICAgIGFjY291bnQgPSB0ZW1wbGF0ZS5jb250ZW50LnF1ZXJ5U2VsZWN0b3IoJ3Nob3BpZnktYWNjb3VudCcpPy5jbG9uZU5vZGUodHJ1ZSkgPz8gbnVsbDtcbiAgICBpZiAoIWFjY291bnQpIHJldHVybiBudWxsO1xuICAgIGxpbmsucmVwbGFjZVdpdGgoYWNjb3VudCk7XG4gICAgdGVtcGxhdGUucmVtb3ZlKCk7XG4gICAgbG9hZEFjY291bnRTY3JpcHQoKTtcbiAgICBvbk1vdW50Py4oKTtcbiAgICByZXR1cm4gYWNjb3VudDtcbiAgfTtcblxuICAvLyBJbCBwYWNjaGV0dG8gZGEgc29sbyBub24gYXZ2aWEgaWwgbG9naW4gY29uIFNob3A6IHNpIHB1w7Igc2NhcmljYXJlIGdpw6AgYWxsYSBwcmVzc2lvbmVcbiAgbGluay5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIGxvYWRBY2NvdW50U2NyaXB0LCB7IHNpZ25hbCwgb25jZTogdHJ1ZSB9KTtcbiAgbGluay5hZGRFdmVudExpc3RlbmVyKFxuICAgICdwb2ludGVyZW50ZXInLFxuICAgIChldmVudCkgPT4ge1xuICAgICAgaWYgKGV2ZW50LnBvaW50ZXJUeXBlID09PSAnbW91c2UnKSBtb3VudCgpO1xuICAgIH0sXG4gICAgeyBzaWduYWwgfSxcbiAgKTtcbiAgbGluay5hZGRFdmVudExpc3RlbmVyKFxuICAgICdjbGljaycsXG4gICAgKGV2ZW50KSA9PiB7XG4gICAgICBpZiAoZXZlbnQubWV0YUtleSB8fCBldmVudC5jdHJsS2V5IHx8IGV2ZW50LnNoaWZ0S2V5IHx8IGV2ZW50LmFsdEtleSB8fCBldmVudC5idXR0b24gIT09IDApIHJldHVybjtcbiAgICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBjb25zdCBtb3VudGVkID0gbW91bnQoKTtcbiAgICAgIGlmIChtb3VudGVkKSBvcGVuQWNjb3VudChtb3VudGVkLCBsaW5rLmhyZWYpO1xuICAgICAgZWxzZSB3aW5kb3cubG9jYXRpb24uaHJlZiA9IGxpbmsuaHJlZjtcbiAgICB9LFxuICAgIHsgc2lnbmFsIH0sXG4gICk7XG59XG4iLCIvKipcbiAqIDxzaXRlLWhlYWRlcj4gKHNlY3Rpb25zL2hlYWRlci5saXF1aWQpLCBpbXBvcnRhdG8gZGEgdGhlbWUuanMuIElsIG1hcmt1cCBmdW56aW9uYSBzZW56YSBKUyAocG9wb3ZlciBuYXRpdmksXG4gKiA8ZGV0YWlscz4pOiBxdWkgYXBlcnR1cmEgYWwgcGFzc2FnZ2lvIGRlbCBtb3VzZSwgcG9zaXppb25lIGRlaSBwYW5uZWxsaSwgaGVhZGVyIGEgc2NvbXBhcnNhIGUgdHJhc3BhcmVudGUsXG4gKiByaWNlcmNhIGNhcmljYXRhIGFsbCdpbnRlbnppb25lLCBmaWx0cm8gZGVpIHBhZXNpLCBibG9jY2hpIGRlbCB0aGVtZSBlZGl0b3IsIC0taGVhZGVyLWhlaWdodC5cbiAqXG4gKiBMYXlvdXQ6IG5pZW50ZSBtaXN1cmUgaW4gY29ubmVjdGVkQ2FsbGJhY2sgKGZvcnplcmViYmVybyBpbCBwcmltbyBsYXlvdXQpOiBtaXN1cmUgZGFsIFJlc2l6ZU9ic2VydmVyIGVcbiAqIGRhbGwnSW50ZXJzZWN0aW9uT2JzZXJ2ZXI7IG5lZ2xpIGV2ZW50aSBwcmltYSBsZSBsZXR0dXJlLCBwb2kgbGUgc2NyaXR0dXJlLCBzb2xvIHNlIGxvIHN0YXRvIGNhbWJpYS5cbiAqL1xuXG5pbXBvcnQgeyByZWZpbmVBY2NvdW50QXZhdGFyIH0gZnJvbSAnLi9hY2NvdW50LWF2YXRhci5qcyc7XG5pbXBvcnQgeyBzZXR1cERlZmVycmVkQWNjb3VudCB9IGZyb20gJy4vYWNjb3VudC1kZWZlcnJlZC5qcyc7XG5pbXBvcnQgeyB3cmFwRm9jdXMgfSBmcm9tICcuL2ZvY3VzLXdyYXAuanMnO1xuXG5jb25zdCBERVNLVE9QX1FVRVJZID0gJyhtaW4td2lkdGg6IDk5MHB4KSc7IC8vID0gYnJlYWtwb2ludCBsZ1xuLy8gQWxsaW5lYXRhIGEgLS1oZWFkZXItaGVpZ2h0IGRpIHRva2Vucy5jc3NcbmNvbnN0IEhFQURFUl9IRUlHSFRfREVGQVVMVCA9IHsgbmFycm93OiA0LjUsIHdpZGU6IDUgfTsgLy8gcmVtLCBwacO5IDFweCBkaSBib3Jkb1xuY29uc3QgSEVBREVSX0hFSUdIVF9XSURFX1FVRVJZID0gJyh3aWR0aCA+PSA0Ni44NzVyZW0pJztcbmNvbnN0IFNDUk9MTF9USFJFU0hPTEQgPSA4OyAvLyBweCBkaSBzY3JvbGwgbWluaW1pIHBlciBjYW1iaWFyZSBzdGF0byAoZXZpdGEgdHJlbW9saWkpXG5jb25zdCBIT1ZFUl9PUEVOX0RFTEFZID0gMTIwOyAvLyBtczogZXZpdGEgYXBlcnR1cmUgYXR0cmF2ZXJzYW5kbyBsYSBiYXJyYSBjb24gaWwgbW91c2VcbmNvbnN0IEhPVkVSX0NMT1NFX0RFTEFZID0gMjUwOyAvLyBtczogdGVtcG8gcGVyIHBhc3NhcmUgZGFsbGEgdm9jZSBhbCBwYW5uZWxsb1xuY29uc3QgQ09NUEFDVF9XSURUSCA9IDI1NjsgLy8gcHggPSBsZzp3LTY0IGRlbCBwYW5uZWxsbyBjb21wYXR0byAoc25pcHBldHMvaGVhZGVyLXBhbmVsLmxpcXVpZClcbmNvbnN0IFZJRVdQT1JUX01BUkdJTiA9IDE2O1xuXG5jbGFzcyBTaXRlSGVhZGVyIGV4dGVuZHMgSFRNTEVsZW1lbnQge1xuICBjb25uZWN0ZWRDYWxsYmFjaygpIHtcbiAgICB0aGlzLnNlY3Rpb24gPSB0aGlzLmNsb3Nlc3QoJy5zZWN0aW9uLWhlYWRlcicpID8/IHRoaXM7XG4gICAgdGhpcy5kcmF3ZXIgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ2RldGFpbHMuaGVhZGVyLWRyYXdlcicpO1xuICAgIHRoaXMucGFuZWxzID0gQXJyYXkuZnJvbSh0aGlzLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWhlYWRlci1wYW5lbF0nKSk7XG4gICAgdGhpcy50cmlnZ2VycyA9IEFycmF5LmZyb20odGhpcy5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1oZWFkZXItdHJpZ2dlcl0nKSk7XG4gICAgdGhpcy5oaWdobGlnaHQgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLW5hdi1oaWdobGlnaHRdJyk7XG4gICAgdGhpcy5kZXNrdG9wUXVlcnkgPSB3aW5kb3cubWF0Y2hNZWRpYShERVNLVE9QX1FVRVJZKTtcbiAgICB0aGlzLmFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICAgIGNvbnN0IHNpZ25hbCA9IHRoaXMuYWJvcnQuc2lnbmFsO1xuXG4gICAgdGhpcy5kcmF3ZXI/LmFkZEV2ZW50TGlzdGVuZXIoJ3RvZ2dsZScsICgpID0+IHRoaXMub25EcmF3ZXJUb2dnbGUoKSwgeyBzaWduYWwgfSk7XG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChldmVudCkgPT4gdGhpcy5vbktleWRvd24oZXZlbnQpLCB7IHNpZ25hbCB9KTtcbiAgICB0aGlzLmRlc2t0b3BRdWVyeS5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiB0aGlzLm9uQnJlYWtwb2ludENoYW5nZSgpLCB7IHNpZ25hbCB9KTtcbiAgICAvLyBOZWxsJ2V2ZW50bywgbm9uIGluIHVuIHJlcXVlc3RBbmltYXRpb25GcmFtZTogbMOsIGxlIGxldHR1cmUgYXJyaXZlcmViYmVybyBkb3BvIGdsaSBzdGlsaSBzY3JpdHRpIGRhIE1vdGlvbiBlXG4gICAgLy8gTGVuaXMgZSBmb3J6ZXJlYmJlcm8gaWwgbGF5b3V0LlxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdzY3JvbGwnLCAoKSA9PiB0aGlzLm9uU2Nyb2xsKCksIHsgcGFzc2l2ZTogdHJ1ZSwgc2lnbmFsIH0pO1xuXG4gICAgdGhpcy5wYW5lbHMuZm9yRWFjaCgocGFuZWwpID0+IHtcbiAgICAgIHBhbmVsLmFkZEV2ZW50TGlzdGVuZXIoJ2JlZm9yZXRvZ2dsZScsIChldmVudCkgPT4gZXZlbnQubmV3U3RhdGUgPT09ICdvcGVuJyAmJiB0aGlzLnBvc2l0aW9uUGFuZWwocGFuZWwpLCB7IHNpZ25hbCB9KTtcbiAgICAgIHBhbmVsLmFkZEV2ZW50TGlzdGVuZXIoJ3RvZ2dsZScsICgpID0+IHRoaXMuc3luY01lbnVTdGF0ZSgpLCB7IHNpZ25hbCB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2V0dXBIb3ZlcihzaWduYWwpO1xuICAgIHRoaXMuc2V0dXBIaWdobGlnaHQoc2lnbmFsKTtcbiAgICB0aGlzLnNldHVwT3ZlcmxheShzaWduYWwpO1xuICAgIHRoaXMuc2V0dXBMb2NhbGl6YXRpb25GaWx0ZXIoc2lnbmFsKTtcbiAgICB0aGlzLnNldHVwU2VhcmNoKHNpZ25hbCk7XG4gICAgcmVmaW5lQWNjb3VudEF2YXRhcih0aGlzKTtcbiAgICBzZXR1cERlZmVycmVkQWNjb3VudCh0aGlzLCBzaWduYWwsICgpID0+IHJlZmluZUFjY291bnRBdmF0YXIodGhpcykpO1xuXG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignc2hvcGlmeTpibG9jazpzZWxlY3QnLCAoZXZlbnQpID0+IHRoaXMub25CbG9ja1NlbGVjdChldmVudCwgdHJ1ZSksIHsgc2lnbmFsIH0pO1xuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3Nob3BpZnk6YmxvY2s6ZGVzZWxlY3QnLCAoZXZlbnQpID0+IHRoaXMub25CbG9ja1NlbGVjdChldmVudCwgZmFsc2UpLCB7IHNpZ25hbCB9KTtcblxuICAgIHRoaXMucmVzaXplT2JzZXJ2ZXIgPSBuZXcgUmVzaXplT2JzZXJ2ZXIoKGVudHJpZXMpID0+IHRoaXMub25SZXNpemUoZW50cmllcykpO1xuICAgIHRoaXMucmVzaXplT2JzZXJ2ZXIub2JzZXJ2ZSh0aGlzLnNlY3Rpb24pO1xuICAgIGlmICh0aGlzLnNlY3Rpb24gIT09IHRoaXMpIHRoaXMucmVzaXplT2JzZXJ2ZXIub2JzZXJ2ZSh0aGlzKTtcbiAgfVxuXG4gIGRpc2Nvbm5lY3RlZENhbGxiYWNrKCkge1xuICAgIHRoaXMuYWJvcnQ/LmFib3J0KCk7XG4gICAgdGhpcy5yZXNpemVPYnNlcnZlcj8uZGlzY29ubmVjdCgpO1xuICAgIHRoaXMub3ZlcmxheU9ic2VydmVyPy5kaXNjb25uZWN0KCk7XG4gICAgdGhpcy5vdmVybGF5T2JzZXJ2ZXIgPSBudWxsO1xuICAgIGNsZWFyVGltZW91dCh0aGlzLm9wZW5UaW1lcik7XG4gICAgY2xlYXJUaW1lb3V0KHRoaXMuY2xvc2VUaW1lcik7XG4gICAgdGhpcy5zZWN0aW9uPy5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtaGVhZGVyLWhpZGRlbicpO1xuICB9XG5cbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBBbHRlenphICovXG5cbiAgLyoqXG4gICAqIFByaW1vIFJlc2l6ZU9ic2VydmVyIGRlbGxhIHBhZ2luYSAoaGVhZGVyLmpzIMOoIGlsIHByaW1vIG1vZHVsbyBkaSB0aGVtZS5qcyk6IHF1aSBpbCBsYXlvdXQgw6ggcHVsaXRvLiBQcmltYSB0dXR0ZVxuICAgKiBsZSBsZXR0dXJlLCBwb2kgbGUgc2NyaXR0dXJlLCBwZXJjaMOpIGxlIGNhbGxiYWNrIGRlZ2xpIGFsdHJpIG9ic2VydmVyIHZlbmdvbm8gZG9wby5cbiAgICovXG4gIG9uUmVzaXplKGVudHJpZXMpIHtcbiAgICB0aGlzLmxhc3RTY3JvbGxZID8/PSB3aW5kb3cuc2Nyb2xsWTtcbiAgICBsZXQgc2VjdGlvbkhlaWdodCA9IG51bGw7XG4gICAgZm9yIChjb25zdCBlbnRyeSBvZiBlbnRyaWVzKSB7XG4gICAgICBjb25zdCBoZWlnaHQgPSBlbnRyeS5ib3JkZXJCb3hTaXplPy5bMF0/LmJsb2NrU2l6ZSA/PyBlbnRyeS50YXJnZXQub2Zmc2V0SGVpZ2h0O1xuICAgICAgaWYgKGVudHJ5LnRhcmdldCA9PT0gdGhpcy5zZWN0aW9uKSBzZWN0aW9uSGVpZ2h0ID0gaGVpZ2h0O1xuICAgICAgaWYgKGVudHJ5LnRhcmdldCA9PT0gdGhpcykgdGhpcy5vd25IZWlnaHQgPSBNYXRoLnJvdW5kKGhlaWdodCk7XG4gICAgfVxuICAgIGNvbnN0IGRyYXdlckJvdHRvbSA9IHRoaXMuZHJhd2VyPy5vcGVuID8gdGhpcy5tZWFzdXJlSGVhZGVyQm90dG9tKCkgOiBudWxsO1xuICAgIGlmIChzZWN0aW9uSGVpZ2h0ICE9PSBudWxsKSB0aGlzLndyaXRlSGVhZGVySGVpZ2h0KHNlY3Rpb25IZWlnaHQpO1xuICAgIGlmIChkcmF3ZXJCb3R0b20gIT09IG51bGwpIHRoaXMud3JpdGVIZWFkZXJCb3R0b20oZHJhd2VyQm90dG9tKTtcbiAgICAvLyBJbCBtYXJnaW5lIGRlbGwnb2JzZXJ2ZXIgZGVsbGEgaGVybyDDqCBsJ2FsdGV6emEgZGVsbCdoZWFkZXJcbiAgICBpZiAodGhpcy5vdmVybGF5VGFyZ2V0ICYmIHRoaXMub3duSGVpZ2h0ICE9PSB0aGlzLm92ZXJsYXlIZWlnaHQpIHRoaXMub2JzZXJ2ZU92ZXJsYXkoKTtcbiAgfVxuXG4gIC8qKlxuICAgKiBTY3JpdmUgLS1oZWFkZXItaGVpZ2h0IHNvbG8gc2UgZGl2ZXJzYSBkYSBxdWVsbGEgaW4gdmlnb3JlIChhbmNoZSBkYWwgZGVmYXVsdCBkaSB0b2tlbnMuY3NzKTogdW5hIHZhcmlhYmlsZSBzdVxuICAgKiA6cm9vdCByaWNhbGNvbGEgbG8gc3RpbGUgZGkgdHV0dGEgbGEgcGFnaW5hLlxuICAgKi9cbiAgd3JpdGVIZWFkZXJIZWlnaHQoaGVpZ2h0KSB7XG4gICAgY29uc3Qgcm9vdCA9IGRvY3VtZW50LmRvY3VtZW50RWxlbWVudDtcbiAgICBjb25zdCB2YWx1ZSA9IGAke01hdGgucm91bmQoaGVpZ2h0KX1weGA7XG4gICAgY29uc3QgaW5saW5lID0gcm9vdC5zdHlsZS5nZXRQcm9wZXJ0eVZhbHVlKCctLWhlYWRlci1oZWlnaHQnKTtcbiAgICBpZiAoaW5saW5lID09PSB2YWx1ZSkgcmV0dXJuO1xuICAgIGlmICghaW5saW5lKSB7XG4gICAgICBjb25zdCByZW0gPSBwYXJzZUZsb2F0KGdldENvbXB1dGVkU3R5bGUocm9vdCkuZm9udFNpemUpIHx8IDE2O1xuICAgICAgY29uc3Qgd2lkZSA9IHdpbmRvdy5tYXRjaE1lZGlhKEhFQURFUl9IRUlHSFRfV0lERV9RVUVSWSkubWF0Y2hlcztcbiAgICAgIGNvbnN0IGZhbGxiYWNrID0gKHdpZGUgPyBIRUFERVJfSEVJR0hUX0RFRkFVTFQud2lkZSA6IEhFQURFUl9IRUlHSFRfREVGQVVMVC5uYXJyb3cpICogcmVtICsgMTtcbiAgICAgIGlmIChNYXRoLmFicyhoZWlnaHQgLSBmYWxsYmFjaykgPCAwLjUpIHJldHVybjtcbiAgICB9XG4gICAgcm9vdC5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1oZWFkZXItaGVpZ2h0JywgdmFsdWUpO1xuICB9XG5cbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIFBhbm5lbGxpICovXG5cbiAgZ2V0IG9wZW5QYW5lbCgpIHtcbiAgICByZXR1cm4gdGhpcy5wYW5lbHMuZmluZCgocGFuZWwpID0+IHBhbmVsLm1hdGNoZXMoJzpwb3BvdmVyLW9wZW4nKSk7XG4gIH1cblxuICBwYW5lbEZvcih0cmlnZ2VyKSB7XG4gICAgcmV0dXJuIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKHRyaWdnZXIuZ2V0QXR0cmlidXRlKCdwb3BvdmVydGFyZ2V0JykpO1xuICB9XG5cbiAgdHJpZ2dlckZvcihwYW5lbCkge1xuICAgIHJldHVybiB0aGlzLnRyaWdnZXJzLmZpbmQoKHRyaWdnZXIpID0+IHRyaWdnZXIuZ2V0QXR0cmlidXRlKCdwb3BvdmVydGFyZ2V0JykgPT09IHBhbmVsLmlkKTtcbiAgfVxuXG4gIC8qKiBQYW5uZWxsbyBzb3R0byBpbCBib3JkbyBkZWxsJ2hlYWRlci4gVHV0dGUgbGUgbWlzdXJlIHByaW1hIGRlbGxlIHNjcml0dHVyZSAoYWx0cmltZW50aSBsYXlvdXQgZm9yemF0bykuICovXG4gIHBvc2l0aW9uUGFuZWwocGFuZWwpIHtcbiAgICBjb25zdCBib3R0b20gPSB0aGlzLm1lYXN1cmVIZWFkZXJCb3R0b20oKTtcbiAgICBsZXQgbGVmdCA9IG51bGw7XG4gICAgaWYgKHBhbmVsLmRhdGFzZXQuaGVhZGVyUGFuZWwgPT09ICdjb21wYWN0Jykge1xuICAgICAgLy8gVm9jZSBkZWwgbWVudSBvLCBwZXIgcGFlc2UvbGluZ3VhLCBpbCBwdWxzYW50ZSB2aXNpYmlsZSBjaGUgYXByZSBpbCBwYW5uZWxsb1xuICAgICAgY29uc3QgdHJpZ2dlciA9XG4gICAgICAgIHRoaXMudHJpZ2dlckZvcihwYW5lbCkgPz9cbiAgICAgICAgQXJyYXkuZnJvbSh0aGlzLnF1ZXJ5U2VsZWN0b3JBbGwoYFtwb3BvdmVydGFyZ2V0PVwiJHtwYW5lbC5pZH1cIl06bm90KFtwb3BvdmVydGFyZ2V0YWN0aW9uPVwiaGlkZVwiXSlgKSkuZmluZChcbiAgICAgICAgICAoYnV0dG9uKSA9PiBidXR0b24uZ2V0Q2xpZW50UmVjdHMoKS5sZW5ndGggPiAwLFxuICAgICAgICApO1xuICAgICAgaWYgKHRyaWdnZXIpIHtcbiAgICAgICAgY29uc3Qgd2lkdGggPSBOdW1iZXIocGFuZWwuZGF0YXNldC5wYW5lbFdpZHRoKSB8fCBDT01QQUNUX1dJRFRIO1xuICAgICAgICBjb25zdCBtYXhMZWZ0ID0gZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50LmNsaWVudFdpZHRoIC0gd2lkdGggLSBWSUVXUE9SVF9NQVJHSU47XG4gICAgICAgIGxlZnQgPSBNYXRoLnJvdW5kKE1hdGgubWF4KFZJRVdQT1JUX01BUkdJTiwgTWF0aC5taW4odHJpZ2dlci5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKS5sZWZ0LCBtYXhMZWZ0KSkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMud3JpdGVIZWFkZXJCb3R0b20oYm90dG9tKTtcbiAgICBpZiAobGVmdCAhPT0gbnVsbCAmJiBsZWZ0ICE9PSB0aGlzLnBhbmVsTGVmdCkge1xuICAgICAgdGhpcy5wYW5lbExlZnQgPSBsZWZ0O1xuICAgICAgdGhpcy5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1wYW5lbC1sZWZ0JywgYCR7bGVmdH1weGApO1xuICAgIH1cbiAgfVxuXG4gIG1lYXN1cmVIZWFkZXJCb3R0b20oKSB7XG4gICAgcmV0dXJuIE1hdGgubWF4KDAsIE1hdGgucm91bmQodGhpcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKS5ib3R0b20pKTtcbiAgfVxuXG4gIHdyaXRlSGVhZGVyQm90dG9tKGJvdHRvbSkge1xuICAgIGlmIChib3R0b20gPT09IHRoaXMuaGVhZGVyQm90dG9tKSByZXR1cm47XG4gICAgdGhpcy5oZWFkZXJCb3R0b20gPSBib3R0b207XG4gICAgdGhpcy5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1oZWFkZXItYm90dG9tJywgYCR7Ym90dG9tfXB4YCk7XG4gIH1cblxuICAvKiogU3RhdG8gbGV0dG8gZGFsIERPTSAoZ2xpIGV2ZW50aSB0b2dnbGUgYXJyaXZhbm8gZG9wbywgYW5jaGUgcGFzc2FuZG8gZGEgdW4gcGFubmVsbG8gYWxsJ2FsdHJvKS4gKi9cbiAgc3luY01lbnVTdGF0ZSgpIHtcbiAgICBjb25zdCBvcGVuID0gdGhpcy5vcGVuUGFuZWw7XG4gICAgLy8gUHJpbWEgbCdldmlkZW56aWF6aW9uZSwgY2hlIG1pc3VyYSBsZSB2b2NpOiBkb3BvIGxlIHNjcml0dHVyZSBmb3J6ZXJlYmJlIGlsIGxheW91dFxuICAgIGlmICghdGhpcy5wb2ludGVySW5OYXYpIHRoaXMubW92ZUhpZ2hsaWdodChvcGVuICYmIHRoaXMudHJpZ2dlckZvcihvcGVuKSk7XG4gICAgdGhpcy50cmlnZ2Vycy5mb3JFYWNoKCh0cmlnZ2VyKSA9PiB0cmlnZ2VyLnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS1vcGVuJywgdGhpcy5wYW5lbEZvcih0cmlnZ2VyKSA9PT0gb3BlbikpO1xuICAgIGlmIChvcGVuKSB7XG4gICAgICB0aGlzLmRhdGFzZXQubWVudU9wZW4gPSBvcGVuLmRhdGFzZXQuaGVhZGVyUGFuZWwgPT09ICdjb21wYWN0JyA/ICdjb21wYWN0JyA6ICdtZWdhJztcbiAgICAgIHRoaXMuc2hvdygpOyAvLyBsJ2hlYWRlciByZXN0YSB2aXNpYmlsZSBjb24gdW4gcGFubmVsbG8gYXBlcnRvXG4gICAgfSBlbHNlIHtcbiAgICAgIGRlbGV0ZSB0aGlzLmRhdGFzZXQubWVudU9wZW47XG4gICAgICB0aGlzLm9wZW5lZEJ5SG92ZXIgPSBudWxsO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZVNvbGlkKCk7XG4gIH1cblxuICBoaWRlUGFuZWxzKCkge1xuICAgIHRoaXMub3BlblBhbmVsPy5oaWRlUG9wb3ZlcigpO1xuICB9XG5cbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gQXBlcnR1cmEgYWwgcGFzc2FnZ2lvIGRlbCBtb3VzZSAqL1xuXG4gIHNldHVwSG92ZXIoc2lnbmFsKSB7XG4gICAgaWYgKCF0aGlzLmhhc0F0dHJpYnV0ZSgnZGF0YS1ob3Zlci1vcGVuJykpIHJldHVybjtcbiAgICBjb25zdCBpc01vdXNlID0gKGV2ZW50KSA9PiBldmVudC5wb2ludGVyVHlwZSA9PT0gJ21vdXNlJyAmJiB0aGlzLmRlc2t0b3BRdWVyeS5tYXRjaGVzO1xuXG4gICAgdGhpcy50cmlnZ2Vycy5mb3JFYWNoKCh0cmlnZ2VyKSA9PiB7XG4gICAgICB0cmlnZ2VyLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJlbnRlcicsIChldmVudCkgPT4gaXNNb3VzZShldmVudCkgJiYgdGhpcy5ob3Zlck9wZW4odHJpZ2dlciksIHsgc2lnbmFsIH0pO1xuICAgICAgdHJpZ2dlci5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCAoZXZlbnQpID0+IGlzTW91c2UoZXZlbnQpICYmIHRoaXMuc2NoZWR1bGVDbG9zZSgpLCB7IHNpZ25hbCB9KTtcbiAgICAgIHRyaWdnZXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZXZlbnQpID0+IHRoaXMub25UcmlnZ2VyQ2xpY2soZXZlbnQsIHRyaWdnZXIpLCB7IHNpZ25hbCB9KTtcbiAgICB9KTtcbiAgICB0aGlzLnBhbmVscy5mb3JFYWNoKChwYW5lbCkgPT4ge1xuICAgICAgcGFuZWwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmVudGVyJywgKGV2ZW50KSA9PiBpc01vdXNlKGV2ZW50KSAmJiBjbGVhclRpbWVvdXQodGhpcy5jbG9zZVRpbWVyKSwgeyBzaWduYWwgfSk7XG4gICAgICBwYW5lbC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCAoZXZlbnQpID0+IGlzTW91c2UoZXZlbnQpICYmIHRoaXMuc2NoZWR1bGVDbG9zZSgpLCB7IHNpZ25hbCB9KTtcbiAgICB9KTtcbiAgICAvLyBMZSBhbHRyZSB2b2NpIGRlbCBtZW51IGNoaXVkb25vIGlsIHBhbm5lbGxvIGFwZXJ0b1xuICAgIHRoaXMucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtaGVhZGVyLW5hdl0gYScpLmZvckVhY2goKGxpbmspID0+IHtcbiAgICAgIGxpbmsuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmVudGVyJywgKGV2ZW50KSA9PiBpc01vdXNlKGV2ZW50KSAmJiB0aGlzLnNjaGVkdWxlQ2xvc2UoODApLCB7IHNpZ25hbCB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIGhvdmVyT3Blbih0cmlnZ2VyKSB7XG4gICAgY2xlYXJUaW1lb3V0KHRoaXMuY2xvc2VUaW1lcik7XG4gICAgY2xlYXJUaW1lb3V0KHRoaXMub3BlblRpbWVyKTtcbiAgICBjb25zdCBwYW5lbCA9IHRoaXMucGFuZWxGb3IodHJpZ2dlcik7XG4gICAgaWYgKCFwYW5lbCB8fCBwYW5lbC5tYXRjaGVzKCc6cG9wb3Zlci1vcGVuJykpIHJldHVybjtcbiAgICAvLyBEYSB1biBwYW5uZWxsbyBhbGwnYWx0cm86IHN1Yml0bywgc2VuemEgcml0YXJkb1xuICAgIGNvbnN0IGRlbGF5ID0gdGhpcy5vcGVuUGFuZWwgPyAwIDogSE9WRVJfT1BFTl9ERUxBWTtcbiAgICB0aGlzLm9wZW5UaW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHBhbmVsLm1hdGNoZXMoJzpwb3BvdmVyLW9wZW4nKSkgcmV0dXJuO1xuICAgICAgdGhpcy5vcGVuZWRCeUhvdmVyID0gcGFuZWw7XG4gICAgICBwYW5lbC5zaG93UG9wb3Zlcih7IHNvdXJjZTogdHJpZ2dlciB9KTtcbiAgICB9LCBkZWxheSk7XG4gIH1cblxuICBzY2hlZHVsZUNsb3NlKGRlbGF5ID0gSE9WRVJfQ0xPU0VfREVMQVkpIHtcbiAgICBjbGVhclRpbWVvdXQodGhpcy5vcGVuVGltZXIpO1xuICAgIGNsZWFyVGltZW91dCh0aGlzLmNsb3NlVGltZXIpO1xuICAgIHRoaXMuY2xvc2VUaW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgY29uc3Qgb3BlbiA9IHRoaXMub3BlblBhbmVsO1xuICAgICAgLy8gU29sbyBpbCBwYW5uZWxsbyBhcGVydG8gZGFsIG1vdXNlOiBxdWVsbGkgYXBlcnRpIGNvbiBjbGljLCB0b2NjbyBvIHRhc3RpZXJhIHJlc3Rhbm8uIE1haSBjb24gaWwgZm9jdXMgZGVudHJvLlxuICAgICAgaWYgKG9wZW4gJiYgb3BlbiA9PT0gdGhpcy5vcGVuZWRCeUhvdmVyICYmICFvcGVuLmNvbnRhaW5zKGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQpKSBvcGVuLmhpZGVQb3BvdmVyKCk7XG4gICAgfSwgZGVsYXkpO1xuICB9XG5cbiAgLyoqIENsaWMgc3UgdW5hIHZvY2UgZ2nDoCBhcGVydGEgZGFsIHBhc3NhZ2dpbyBkZWwgbW91c2U6IHJlc3RhIGFwZXJ0YSAoc2VuemEsIGlsIGNsaWMgbGEgcmljaGl1ZGVyZWJiZSkuICovXG4gIG9uVHJpZ2dlckNsaWNrKGV2ZW50LCB0cmlnZ2VyKSB7XG4gICAgY2xlYXJUaW1lb3V0KHRoaXMub3BlblRpbWVyKTtcbiAgICBjb25zdCBwYW5lbCA9IHRoaXMucGFuZWxGb3IodHJpZ2dlcik7XG4gICAgaWYgKHBhbmVsICYmIHBhbmVsID09PSB0aGlzLm9wZW5lZEJ5SG92ZXIgJiYgcGFuZWwubWF0Y2hlcygnOnBvcG92ZXItb3BlbicpKSB7XG4gICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5vcGVuZWRCeUhvdmVyID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICAvKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIEV2aWRlbnppYXppb25lIGRlbCBtZW51ICovXG5cbiAgc2V0dXBIaWdobGlnaHQoc2lnbmFsKSB7XG4gICAgY29uc3QgbGlzdCA9IHRoaXMuaGlnaGxpZ2h0Py5wYXJlbnRFbGVtZW50O1xuICAgIGlmICghbGlzdCkgcmV0dXJuO1xuICAgIGxpc3QucXVlcnlTZWxlY3RvckFsbCgnOnNjb3BlID4gbGkgPiA6aXMoYSwgYnV0dG9uKScpLmZvckVhY2goKGl0ZW0pID0+IHtcbiAgICAgIGl0ZW0uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmVudGVyJywgKCkgPT4gdGhpcy5tb3ZlSGlnaGxpZ2h0KGl0ZW0pLCB7IHNpZ25hbCB9KTtcbiAgICAgIGl0ZW0uYWRkRXZlbnRMaXN0ZW5lcignZm9jdXMnLCAoKSA9PiB0aGlzLm1vdmVIaWdobGlnaHQoaXRlbSksIHsgc2lnbmFsIH0pO1xuICAgIH0pO1xuICAgIGxpc3QuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmVudGVyJywgKCkgPT4gKHRoaXMucG9pbnRlckluTmF2ID0gdHJ1ZSksIHsgc2lnbmFsIH0pO1xuICAgIGxpc3QuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgKCkgPT4ge1xuICAgICAgdGhpcy5wb2ludGVySW5OYXYgPSBmYWxzZTtcbiAgICAgIGNvbnN0IG9wZW4gPSB0aGlzLm9wZW5QYW5lbDtcbiAgICAgIHRoaXMubW92ZUhpZ2hsaWdodChvcGVuICYmIHRoaXMudHJpZ2dlckZvcihvcGVuKSk7XG4gICAgfSwgeyBzaWduYWwgfSk7XG4gICAgbGlzdC5hZGRFdmVudExpc3RlbmVyKCdmb2N1c291dCcsIChldmVudCkgPT4ge1xuICAgICAgaWYgKCFsaXN0LmNvbnRhaW5zKGV2ZW50LnJlbGF0ZWRUYXJnZXQpICYmICF0aGlzLm9wZW5QYW5lbCkgdGhpcy5tb3ZlSGlnaGxpZ2h0KG51bGwpO1xuICAgIH0sIHsgc2lnbmFsIH0pO1xuICB9XG5cbiAgbW92ZUhpZ2hsaWdodCh0YXJnZXQpIHtcbiAgICBjb25zdCBoaWdobGlnaHQgPSB0aGlzLmhpZ2hsaWdodDtcbiAgICBpZiAoIWhpZ2hsaWdodCkgcmV0dXJuO1xuICAgIGlmICghdGFyZ2V0KSB7XG4gICAgICBoaWdobGlnaHQucmVtb3ZlQXR0cmlidXRlKCdkYXRhLXZpc2libGUnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgbGlzdCA9IGhpZ2hsaWdodC5wYXJlbnRFbGVtZW50LmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHJlY3QgPSB0YXJnZXQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgLy8gUHJpbWEgY29tcGFyc2E6IGFwcGFyZSBzdWxsYSB2b2NlLCBzZW56YSBzY29ycmVyZSBkYWxsYSBwb3NpemlvbmUgcHJlY2VkZW50ZVxuICAgIGNvbnN0IGFwcGVhcmluZyA9ICFoaWdobGlnaHQuaGFzQXR0cmlidXRlKCdkYXRhLXZpc2libGUnKTtcbiAgICBpZiAoYXBwZWFyaW5nKSBoaWdobGlnaHQuc3R5bGUudHJhbnNpdGlvblByb3BlcnR5ID0gJ29wYWNpdHknO1xuICAgIGhpZ2hsaWdodC5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1oaWdobGlnaHQteCcsIGAke3JlY3QubGVmdCAtIGxpc3QubGVmdH1weGApO1xuICAgIGhpZ2hsaWdodC5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1oaWdobGlnaHQteScsIGAke3JlY3QudG9wIC0gbGlzdC50b3B9cHhgKTtcbiAgICBoaWdobGlnaHQuc3R5bGUuc2V0UHJvcGVydHkoJy0taGlnaGxpZ2h0LXcnLCBgJHtyZWN0LndpZHRofXB4YCk7XG4gICAgaGlnaGxpZ2h0LnN0eWxlLnNldFByb3BlcnR5KCctLWhpZ2hsaWdodC1oJywgYCR7cmVjdC5oZWlnaHR9cHhgKTtcbiAgICBoaWdobGlnaHQuc2V0QXR0cmlidXRlKCdkYXRhLXZpc2libGUnLCAnJyk7XG4gICAgaWYgKGFwcGVhcmluZykgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IGhpZ2hsaWdodC5zdHlsZS5yZW1vdmVQcm9wZXJ0eSgndHJhbnNpdGlvbi1wcm9wZXJ0eScpKTtcbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIFJpY2VyY2EgKi9cblxuICAvKiogcHJlZGljdGl2ZS1zZWFyY2guanMgc2kgc2NhcmljYSBhbGwnaW50ZW56aW9uZSBkaSBjZXJjYXJlIG8gYWxsJ2FwZXJ0dXJhIGRlbCBwYW5uZWxsby4gKi9cbiAgc2V0dXBTZWFyY2goc2lnbmFsKSB7XG4gICAgY29uc3QgcGFuZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnSGVhZGVyU2VhcmNoJyk7XG4gICAgaWYgKCFwYW5lbD8ucXVlcnlTZWxlY3RvcigncHJlZGljdGl2ZS1zZWFyY2hbZGF0YS11cmxdJykpIHJldHVybjtcbiAgICBjb25zdCBsb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5zZWFyY2hNb2R1bGUgPz89IGltcG9ydCgnLi9wcmVkaWN0aXZlLXNlYXJjaC5qcycpO1xuICAgIH07XG4gICAgdGhpcy5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1zZWFyY2gtdHJpZ2dlcl0nKS5mb3JFYWNoKCh0cmlnZ2VyKSA9PiB7XG4gICAgICBmb3IgKGNvbnN0IHR5cGUgb2YgWydwb2ludGVyZW50ZXInLCAnZm9jdXMnLCAncG9pbnRlcmRvd24nXSkgdHJpZ2dlci5hZGRFdmVudExpc3RlbmVyKHR5cGUsIGxvYWQsIHsgc2lnbmFsLCBvbmNlOiB0cnVlIH0pO1xuICAgIH0pO1xuICAgIHBhbmVsLmFkZEV2ZW50TGlzdGVuZXIoJ2JlZm9yZXRvZ2dsZScsIGxvYWQsIHsgc2lnbmFsLCBvbmNlOiB0cnVlIH0pO1xuICB9XG5cbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIFBhZXNlIGUgbGluZ3VhIChmaWx0cm8pICovXG5cbiAgc2V0dXBMb2NhbGl6YXRpb25GaWx0ZXIoc2lnbmFsKSB7XG4gICAgY29uc3QgaW5wdXQgPSB0aGlzLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWxvY2FsaXphdGlvbi1maWx0ZXJdJyk7XG4gICAgY29uc3QgbGlzdCA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtbG9jYWxpemF0aW9uLWxpc3RdJyk7XG4gICAgaWYgKCFpbnB1dCB8fCAhbGlzdCkgcmV0dXJuO1xuICAgIGNvbnN0IGl0ZW1zID0gQXJyYXkuZnJvbShsaXN0LnF1ZXJ5U2VsZWN0b3JBbGwoJ2xpW2RhdGEtbmFtZV0nKSk7XG4gICAgY29uc3Qgc2VwYXJhdG9yID0gbGlzdC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1sb2NhbGl6YXRpb24tc2VwYXJhdG9yXScpO1xuICAgIGNvbnN0IGVtcHR5ID0gdGhpcy5xdWVyeVNlbGVjdG9yKCdbZGF0YS1sb2NhbGl6YXRpb24tZW1wdHldJyk7XG5cbiAgICBpbnB1dC5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IHF1ZXJ5ID0gaW5wdXQudmFsdWUudHJpbSgpLnRvTG93ZXJDYXNlKCk7XG4gICAgICBsZXQgdmlzaWJsZSA9IDA7XG4gICAgICBpdGVtcy5mb3JFYWNoKChpdGVtKSA9PiB7XG4gICAgICAgIGNvbnN0IG1hdGNoID0gIXF1ZXJ5IHx8IGl0ZW0uZGF0YXNldC5uYW1lLmluY2x1ZGVzKHF1ZXJ5KTtcbiAgICAgICAgaXRlbS5oaWRkZW4gPSAhbWF0Y2g7XG4gICAgICAgIGlmIChtYXRjaCkgdmlzaWJsZSsrO1xuICAgICAgfSk7XG4gICAgICBpZiAoc2VwYXJhdG9yKSBzZXBhcmF0b3IuaGlkZGVuID0gQm9vbGVhbihxdWVyeSk7XG4gICAgICBlbXB0eT8uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgdmlzaWJsZSA+IDApO1xuICAgIH0sIHsgc2lnbmFsIH0pO1xuICAgIC8vIEludmlvIG5lbCBjYW1wbzogc2NlZ2xpZSBpbCBwcmltbyBwYWVzZSB2aXNpYmlsZSBpbnZlY2UgZGkgaW52aWFyZSBpbCBmb3JtIHZ1b3RvXG4gICAgaW5wdXQuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChldmVudCkgPT4ge1xuICAgICAgaWYgKGV2ZW50LmtleSAhPT0gJ0VudGVyJykgcmV0dXJuO1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIGl0ZW1zLmZpbmQoKGl0ZW0pID0+ICFpdGVtLmhpZGRlbik/LnF1ZXJ5U2VsZWN0b3IoJ2J1dHRvbicpPy5jbGljaygpO1xuICAgIH0sIHsgc2lnbmFsIH0pO1xuICB9XG5cbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tIEhlYWRlciB0cmFzcGFyZW50ZSAqL1xuXG4gIC8qKiBMYSB0cmFzcGFyZW56YSDDqCBkZWNpc2EgaW4gQ1NTICh2YXJpYW50aSBvdmVybGF5Oik6IHF1aSBzb2xvIHF1YW5kbyB0b3JuYXJlIHBpZW5vIChkYXRhLXNvbGlkKS4gKi9cbiAgc2V0dXBPdmVybGF5KHNpZ25hbCkge1xuICAgIGlmICghdGhpcy5oYXNBdHRyaWJ1dGUoJ2RhdGEtdHJhbnNwYXJlbnQnKSkgcmV0dXJuO1xuICAgIHRoaXMub3ZlcmxheVRhcmdldCA9IG51bGw7IC8vIGEgb2duaSBjb25uZXNzaW9uZTogbCdvYnNlcnZlciBkZWxsYSBoZXJvIHZhIHJpY3JlYXRvXG4gICAgdGhpcy5maW5kT3ZlcmxheVRhcmdldCgpO1xuICAgIHRoaXMuYWRkRXZlbnRMaXN0ZW5lcignZm9jdXNpbicsICgpID0+IHRoaXMudXBkYXRlU29saWQoKSwgeyBzaWduYWwgfSk7XG4gICAgdGhpcy5hZGRFdmVudExpc3RlbmVyKCdmb2N1c291dCcsICgpID0+IHJlcXVlc3RBbmltYXRpb25GcmFtZSgoKSA9PiB0aGlzLnVwZGF0ZVNvbGlkKCkpLCB7IHNpZ25hbCB9KTtcbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdzaG9waWZ5OnNlY3Rpb246bG9hZCcsICgpID0+ICh0aGlzLmZpbmRPdmVybGF5VGFyZ2V0KCksIHRoaXMudXBkYXRlU29saWQoKSksIHsgc2lnbmFsIH0pO1xuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3Nob3BpZnk6c2VjdGlvbjpyZW9yZGVyJywgKCkgPT4gKHRoaXMuZmluZE92ZXJsYXlUYXJnZXQoKSwgdGhpcy51cGRhdGVTb2xpZCgpKSwgeyBzaWduYWwgfSk7XG4gICAgdGhpcy51cGRhdGVTb2xpZCgpO1xuICB9XG5cbiAgZmluZE92ZXJsYXlUYXJnZXQoKSB7XG4gICAgY29uc3QgdGFyZ2V0ID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcignbWFpbiA+IC5zaG9waWZ5LXNlY3Rpb246Zmlyc3QtY2hpbGQgW2RhdGEtaGVhZGVyLW92ZXJsYXldJyk7XG4gICAgaWYgKHRhcmdldCA9PT0gdGhpcy5vdmVybGF5VGFyZ2V0KSByZXR1cm47XG4gICAgLy8gSGVybyBudW92YTogc2kgcGFydGUgdHJhc3BhcmVudGkgZmluY2jDqSBsJ29ic2VydmVyIG5vbiByaXNwb25kZTsgdW5hIGhlcm8gcmljYXJpY2F0YSB0aWVuZSBsbyBzdGF0b1xuICAgIGlmICghdGFyZ2V0KSB0aGlzLm92ZXJsYXlQYXNzZWQgPSB0cnVlO1xuICAgIGVsc2UgaWYgKCF0aGlzLm92ZXJsYXlUYXJnZXQpIHRoaXMub3ZlcmxheVBhc3NlZCA9IGZhbHNlO1xuICAgIHRoaXMub3ZlcmxheVRhcmdldCA9IHRhcmdldDtcbiAgICB0aGlzLm9ic2VydmVPdmVybGF5KCk7XG4gIH1cblxuICAvKipcbiAgICogSGVybyBwYXNzYXRhID0gbm9uIGludGVyc2VjYSBwacO5IGxhIGZpbmVzdHJhIHNvdHRvIGwnaGVhZGVyIChtYXJnaW5lIG5lZ2F0aXZvID0gYWx0ZXp6YSwgb2JzZXJ2ZXIgcmljcmVhdG9cbiAgICogcXVhbmRvIGNhbWJpYSkuIGByb290OiBkb2N1bWVudGA6IG5lbGwnaWZyYW1lIGRlbCB0aGVtZSBlZGl0b3IgbGEgcmFkaWNlIGltcGxpY2l0YSBpZ25vcmVyZWJiZSByb290TWFyZ2luLlxuICAgKi9cbiAgb2JzZXJ2ZU92ZXJsYXkoKSB7XG4gICAgdGhpcy5vdmVybGF5T2JzZXJ2ZXI/LmRpc2Nvbm5lY3QoKTtcbiAgICB0aGlzLm92ZXJsYXlPYnNlcnZlciA9IG51bGw7XG4gICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5vdmVybGF5VGFyZ2V0O1xuICAgIGlmICghdGFyZ2V0IHx8IHRoaXMub3duSGVpZ2h0ID09PSB1bmRlZmluZWQpIHJldHVybjtcbiAgICB0aGlzLm92ZXJsYXlIZWlnaHQgPSB0aGlzLm93bkhlaWdodDtcbiAgICB0aGlzLm92ZXJsYXlPYnNlcnZlciA9IG5ldyBJbnRlcnNlY3Rpb25PYnNlcnZlcihcbiAgICAgIChlbnRyaWVzKSA9PiB7XG4gICAgICAgIHRoaXMub3ZlcmxheVBhc3NlZCA9ICFlbnRyaWVzW2VudHJpZXMubGVuZ3RoIC0gMV0uaXNJbnRlcnNlY3Rpbmc7XG4gICAgICAgIHRoaXMudXBkYXRlU29saWQoKTtcbiAgICAgIH0sXG4gICAgICB7IHJvb3Q6IGRvY3VtZW50LCByb290TWFyZ2luOiBgLSR7dGhpcy5vdmVybGF5SGVpZ2h0fXB4IDBweCAwcHggMHB4YCB9LFxuICAgICk7XG4gICAgdGhpcy5vdmVybGF5T2JzZXJ2ZXIub2JzZXJ2ZSh0YXJnZXQpO1xuICB9XG5cbiAgdXBkYXRlU29saWQoKSB7XG4gICAgaWYgKCF0aGlzLmhhc0F0dHJpYnV0ZSgnZGF0YS10cmFuc3BhcmVudCcpKSByZXR1cm47XG4gICAgY29uc3QgcGFzc2VkID0gdGhpcy5vdmVybGF5VGFyZ2V0Py5pc0Nvbm5lY3RlZCA/IHRoaXMub3ZlcmxheVBhc3NlZCA6IHRydWU7XG4gICAgY29uc3Qgc29saWQgPSBwYXNzZWQgfHwgQm9vbGVhbih0aGlzLm9wZW5QYW5lbCkgfHwgQm9vbGVhbih0aGlzLmRyYXdlcj8ub3BlbikgfHwgdGhpcy5tYXRjaGVzKCc6aGFzKDpmb2N1cy12aXNpYmxlKScpO1xuICAgIHRoaXMudG9nZ2xlQXR0cmlidXRlKCdkYXRhLXNvbGlkJywgc29saWQpO1xuICB9XG5cbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBNZW51IG1vYmlsZSAqL1xuXG4gIG9uS2V5ZG93bihldmVudCkge1xuICAgIC8vIFNvdHRvIGkgOTkwcHggcGFubmVsbGkgZSBjYXNzZXR0byBjb3Byb25vIGxhIHBhZ2luYTogVGFiIGdpcmEgZGVudHJvIHF1ZWxsbyBpbiBwcmltbyBwaWFub1xuICAgIGlmIChldmVudC5rZXkgPT09ICdUYWInICYmICF0aGlzLmRlc2t0b3BRdWVyeS5tYXRjaGVzKSB7XG4gICAgICB3cmFwRm9jdXMoZXZlbnQsIHRoaXMub3BlblBhbmVsID8/ICh0aGlzLmRyYXdlcj8ub3BlbiA/IHRoaXMuZHJhd2VyIDogbnVsbCkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoZXZlbnQua2V5ICE9PSAnRXNjYXBlJyB8fCAhdGhpcy5kcmF3ZXI/Lm9wZW4gfHwgdGhpcy5vcGVuUGFuZWwpIHJldHVybjtcbiAgICB0aGlzLmRyYXdlci5vcGVuID0gZmFsc2U7XG4gICAgdGhpcy5kcmF3ZXIucXVlcnlTZWxlY3Rvcignc3VtbWFyeScpPy5mb2N1cygpO1xuICB9XG5cbiAgb25EcmF3ZXJUb2dnbGUoKSB7XG4gICAgY29uc3Qgb3BlbiA9IHRoaXMuZHJhd2VyLm9wZW47XG4gICAgaWYgKG9wZW4pIHtcbiAgICAgIC8vIElsIGJvcmRvIGRlbGwnaGVhZGVyLCBub24gbGEgc3VhIGFsdGV6emE6IGxhIGJhcnJhIGFubnVuY2kgcHXDsiBlc3NlcmUgaW4gdmlzdGFcbiAgICAgIHRoaXMud3JpdGVIZWFkZXJCb3R0b20odGhpcy5tZWFzdXJlSGVhZGVyQm90dG9tKCkpO1xuICAgICAgdGhpcy5zaG93KCk7XG4gICAgfVxuICAgIGVsc2UgdGhpcy5oaWRlUGFuZWxzKCk7IC8vIGFuY2hlIGlsIHNlY29uZG8gbGl2ZWxsb1xuICAgIHRoaXMudXBkYXRlU29saWQoKTtcbiAgfVxuXG4gIG9uQnJlYWtwb2ludENoYW5nZSgpIHtcbiAgICB0aGlzLmhpZGVQYW5lbHMoKTtcbiAgICBpZiAodGhpcy5kZXNrdG9wUXVlcnkubWF0Y2hlcyAmJiB0aGlzLmRyYXdlcj8ub3BlbikgdGhpcy5kcmF3ZXIub3BlbiA9IGZhbHNlO1xuICB9XG5cbiAgLyogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSBIZWFkZXIgYSBzY29tcGFyc2EgKi9cblxuICBvblNjcm9sbCgpIHtcbiAgICAvLyBMZXR0dXJlIHByaW1hIGRpIG9nbmkgc2NyaXR0dXJhLiBMJ2hlYWRlciB0cmFzcGFyZW50ZSBsbyBzZWd1ZSBvYnNlcnZlT3ZlcmxheS5cbiAgICBjb25zdCBvcGVuID0gdGhpcy5vcGVuUGFuZWw7XG4gICAgY29uc3Qgc2Nyb2xsVXAgPSB0aGlzLmRhdGFzZXQuc3RpY2t5ID09PSAnc2Nyb2xsLXVwJztcbiAgICBjb25zdCB5ID0gc2Nyb2xsVXAgPyB3aW5kb3cuc2Nyb2xsWSA6IDA7XG4gICAgaWYgKG9wZW4pIHRoaXMucG9zaXRpb25QYW5lbChvcGVuKTtcblxuICAgIGlmICghc2Nyb2xsVXApIHJldHVybjtcbiAgICBpZiAodGhpcy5sYXN0U2Nyb2xsWSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICB0aGlzLmxhc3RTY3JvbGxZID0geTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgZGVsdGEgPSB5IC0gdGhpcy5sYXN0U2Nyb2xsWTtcbiAgICBpZiAoTWF0aC5hYnMoZGVsdGEpIDwgU0NST0xMX1RIUkVTSE9MRCkgcmV0dXJuO1xuICAgIHRoaXMubGFzdFNjcm9sbFkgPSB5O1xuXG4gICAgY29uc3QgbWVudU9wZW4gPSB0aGlzLmRyYXdlcj8ub3BlbiB8fCBvcGVuO1xuICAgIGlmIChkZWx0YSA+IDAgJiYgeSA+ICh0aGlzLm93bkhlaWdodCA/PyB0aGlzLm9mZnNldEhlaWdodCkgJiYgIW1lbnVPcGVuKSB0aGlzLmhpZGUoKTtcbiAgICBlbHNlIGlmIChkZWx0YSA8IDApIHRoaXMuc2hvdygpO1xuICB9XG5cbiAgLy8gQXR0cmlidXRvIHNjcml0dG8gc29sbyBxdWFuZG8gY2FtYmlhOiBoaWRlKCkgYXJyaXZhIGEgb2duaSBmb3RvZ3JhbW1hIGRpIHNjcm9sbFxuICBoaWRlKCkge1xuICAgIGlmICghdGhpcy5zZWN0aW9uLmhhc0F0dHJpYnV0ZSgnZGF0YS1oZWFkZXItaGlkZGVuJykpIHRoaXMuc2VjdGlvbi5zZXRBdHRyaWJ1dGUoJ2RhdGEtaGVhZGVyLWhpZGRlbicsICcnKTtcbiAgfVxuXG4gIHNob3coKSB7XG4gICAgaWYgKHRoaXMuc2VjdGlvbi5oYXNBdHRyaWJ1dGUoJ2RhdGEtaGVhZGVyLWhpZGRlbicpKSB0aGlzLnNlY3Rpb24ucmVtb3ZlQXR0cmlidXRlKCdkYXRhLWhlYWRlci1oaWRkZW4nKTtcbiAgfVxuXG4gIC8qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0gVGhlbWUgZWRpdG9yICovXG5cbiAgb25CbG9ja1NlbGVjdChldmVudCwgc2VsZWN0ZWQpIHtcbiAgICBjb25zdCBwYW5lbCA9IGV2ZW50LnRhcmdldC5jbG9zZXN0Py4oJ1tkYXRhLWhlYWRlci1wYW5lbF0nKTtcbiAgICBpZiAoIXBhbmVsIHx8ICF0aGlzLmNvbnRhaW5zKHBhbmVsKSkgcmV0dXJuO1xuICAgIGlmIChzZWxlY3RlZCAmJiAhcGFuZWwubWF0Y2hlcygnOnBvcG92ZXItb3BlbicpKSBwYW5lbC5zaG93UG9wb3ZlcigpO1xuICAgIGVsc2UgaWYgKCFzZWxlY3RlZCAmJiBwYW5lbC5tYXRjaGVzKCc6cG9wb3Zlci1vcGVuJykpIHBhbmVsLmhpZGVQb3BvdmVyKCk7XG4gIH1cbn1cblxuaWYgKCFjdXN0b21FbGVtZW50cy5nZXQoJ3NpdGUtaGVhZGVyJykpIHtcbiAgY3VzdG9tRWxlbWVudHMuZGVmaW5lKCdzaXRlLWhlYWRlcicsIFNpdGVIZWFkZXIpO1xufVxuIiwiLyoqXG4gKiBTdGF0aSBkaSBjYXJpY2FtZW50byBnbG9iYWxpIChsb2FkaW5nLmNzcyk6IGRhdGEtbG9hZGVkIHN1bGxlIDxpbWc+IGFycml2YXRlIChmZXJtYSBpbCByaWZsZXNzbyBkaSBgbWVkaWEtbG9hZGluZ2ApXG4gKiBlIGJhcnJhIGRpIG5hdmlnYXppb25lIGNvbiBsYSBOYXZpZ2F0aW9uIEFQSSAoZG92ZSBtYW5jYSwgbnVsbGEpLiBgbG9hZGAvYGVycm9yYCBub24gcmlzYWxnb25vIGlsIERPTTogY2F0dHVyYXRpLFxuICogdmFsZ29ubyBhbmNoZSBwZXIgbGUgaW1tYWdpbmkgaW5zZXJpdGUgZG9wbywgc2VuemEgb3NzZXJ2YXJlIG51bGxhLlxuICovXG5cbmNvbnN0IE5BVklHQVRJT05fREVMQVkgPSAyMDA7IC8vIG1zOiBzb3R0byBzYXJlYmJlIHNvbG8gdW5vIHNmYXJmYWxsaW9cbmNvbnN0IE5BVklHQVRJT05fTElNSVQgPSAxNTAwMDsgLy8gbXM6IHJpc3Bvc3RhIHNlbnphIGNhbWJpbyBwYWdpbmEgKGVzLiAyMDQpIG8gbmF2aWdhemlvbmUgYW5udWxsYXRhXG5cbmZ1bmN0aW9uIG1hcmtJbWFnZShldmVudCkge1xuICBpZiAoZXZlbnQudGFyZ2V0IGluc3RhbmNlb2YgSFRNTEltYWdlRWxlbWVudCkgZXZlbnQudGFyZ2V0LnNldEF0dHJpYnV0ZSgnZGF0YS1sb2FkZWQnLCAnJyk7XG59XG5cbmZ1bmN0aW9uIGluaXRJbWFnZXMoKSB7XG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2xvYWQnLCBtYXJrSW1hZ2UsIHRydWUpO1xuICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdlcnJvcicsIG1hcmtJbWFnZSwgdHJ1ZSk7XG4gIC8vIEdpw6AgYXJyaXZhdGUgcHJpbWEgZGVsIG1vZHVsb1xuICBmb3IgKGNvbnN0IGltYWdlIG9mIGRvY3VtZW50LmltYWdlcykge1xuICAgIGlmIChpbWFnZS5jb21wbGV0ZSkgaW1hZ2Uuc2V0QXR0cmlidXRlKCdkYXRhLWxvYWRlZCcsICcnKTtcbiAgfVxufVxuXG5mdW5jdGlvbiBpbml0TmF2aWdhdGlvblByb2dyZXNzKCkge1xuICBpZiAoIXdpbmRvdy5uYXZpZ2F0aW9uIHx8IGRvY3VtZW50LmRvY3VtZW50RWxlbWVudC5kYXRhc2V0Lm5hdmlnYXRpb25Qcm9ncmVzcyA9PT0gdW5kZWZpbmVkKSByZXR1cm47XG5cbiAgbGV0IGJhciA9IG51bGw7XG4gIGxldCBzaG93VGltZXIgPSAwO1xuICBsZXQgbGltaXRUaW1lciA9IDA7XG5cbiAgY29uc3QgaGlkZSA9ICgpID0+IHtcbiAgICBjbGVhclRpbWVvdXQoc2hvd1RpbWVyKTtcbiAgICBjbGVhclRpbWVvdXQobGltaXRUaW1lcik7XG4gICAgaWYgKGJhcj8ubWF0Y2hlcygnOnBvcG92ZXItb3BlbicpKSBiYXIuaGlkZVBvcG92ZXIoKTtcbiAgfTtcbiAgY29uc3Qgc2hvdyA9ICgpID0+IHtcbiAgICBpZiAoIWJhcikge1xuICAgICAgYmFyID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBiYXIucG9wb3ZlciA9ICdtYW51YWwnO1xuICAgICAgYmFyLnNldEF0dHJpYnV0ZSgnYXJpYS1oaWRkZW4nLCAndHJ1ZScpO1xuICAgICAgYmFyLmNsYXNzTmFtZSA9ICduYXZpZ2F0aW9uLXByb2dyZXNzJztcbiAgICAgIGRvY3VtZW50LmJvZHkuYXBwZW5kKGJhcik7XG4gICAgfVxuICAgIGJhci5zaG93UG9wb3ZlcigpO1xuICAgIGxpbWl0VGltZXIgPSBzZXRUaW1lb3V0KGhpZGUsIE5BVklHQVRJT05fTElNSVQpO1xuICB9O1xuXG4gIHdpbmRvdy5uYXZpZ2F0aW9uLmFkZEV2ZW50TGlzdGVuZXIoJ25hdmlnYXRlJywgKHsgZGVzdGluYXRpb24sIGRvd25sb2FkUmVxdWVzdCB9KSA9PiB7XG4gICAgLy8gU3Rlc3NvIGRvY3VtZW50bywgZG93bmxvYWQsIG1haWx0bzogZSB0ZWw6IG5vbiBjYXJpY2FubyB1bmEgcGFnaW5hXG4gICAgaWYgKGRlc3RpbmF0aW9uLnNhbWVEb2N1bWVudCB8fCBkb3dubG9hZFJlcXVlc3QgIT09IG51bGwgfHwgIWRlc3RpbmF0aW9uLnVybC5zdGFydHNXaXRoKCdodHRwJykpIHJldHVybjtcbiAgICBoaWRlKCk7XG4gICAgc2hvd1RpbWVyID0gc2V0VGltZW91dChzaG93LCBOQVZJR0FUSU9OX0RFTEFZKTtcbiAgfSk7XG5cbiAgLy8gcGFnZXN3YXA6IGxhIGJhcnJhIG5vbiBkZXZlIGZpbmlyZSBuZWxsYSBcImZvdG9cIiBkZWxsYSB0cmFuc2l6aW9uZVxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncGFnZXN3YXAnLCBoaWRlKTtcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgaGlkZSk7XG4gIHdpbmRvdy5uYXZpZ2F0aW9uLmFkZEV2ZW50TGlzdGVuZXIoJ25hdmlnYXRlZXJyb3InLCBoaWRlKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGluaXRMb2FkaW5nU3RhdGVzKCkge1xuICBpbml0SW1hZ2VzKCk7XG4gIGluaXROYXZpZ2F0aW9uUHJvZ3Jlc3MoKTtcbn1cbiIsIi8qKlxuICogLS1zY3JvbGxiYXItd2lkdGggc3UgPGh0bWw+LCBwZXIgY29tcGVuc2FyZSBsYSBiYXJyYSBxdWFuZG8gdW4gcGFubmVsbG8gYmxvY2NhIGxvIHNjcm9sbCAoc2Nyb2xsLWxvY2suY3NzKS4gQSBwYWdpbmFcbiAqIGJsb2NjYXRhIHJlc3RhIGwndWx0aW1hIG1pc3VyYS4gTGV0dHVyZSBwcmltYSwgdW5hIHNjcml0dHVyYSBzb2xvIHNlIGNhbWJpYTsgb2JzZXJ2ZXIgY3JlYXRvIHByaW1hIGRpIHF1ZWxsbyBkaVxuICogc2Nyb2xsLXJlZ2lvbnMuanMgKG9yZGluZSBpbiB0aGVtZS5qcykuXG4gKiBQcm9wcmlldMOgIHJlZ2lzdHJhdGEgbm9uIGVyZWRpdGF0YSBjb24gQHByb3BlcnR5IGluIHNjcm9sbC1sb2NrLmNzcywgY29zw6wgbGEgc2NyaXR0dXJhIHJpY2FsY29sYSBzb2xvIDxodG1sPjogdmFcbiAqIGxldHRhIHNvbG8gbMOsLiBOaWVudGUgQ1NTLnJlZ2lzdGVyUHJvcGVydHkgZGEgSlM6IGEgcGFnaW5hIGdpw6Agc3RpbGl6emF0YSByaWNhbGNvbGEgbG8gc3RpbGUgZGkgdHV0dGkgZ2xpIGVsZW1lbnRpLlxuICovXG5cbmV4cG9ydCBmdW5jdGlvbiBpbml0U2Nyb2xsYmFyV2lkdGgoKSB7XG4gIGNvbnN0IHJvb3QgPSBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQ7XG4gIG5ldyBSZXNpemVPYnNlcnZlcigoKSA9PiB7XG4gICAgaWYgKGdldENvbXB1dGVkU3R5bGUocm9vdCkub3ZlcmZsb3dZID09PSAnaGlkZGVuJykgcmV0dXJuO1xuICAgIGNvbnN0IHdpZHRoID0gYCR7d2luZG93LmlubmVyV2lkdGggLSByb290LmNsaWVudFdpZHRofXB4YDtcbiAgICBjb25zdCBjdXJyZW50ID0gcm9vdC5zdHlsZS5nZXRQcm9wZXJ0eVZhbHVlKCctLXNjcm9sbGJhci13aWR0aCcpIHx8ICcwcHgnO1xuICAgIGlmIChjdXJyZW50ICE9PSB3aWR0aCkgcm9vdC5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1zY3JvbGxiYXItd2lkdGgnLCB3aWR0aCk7XG4gIH0pLm9ic2VydmUocm9vdCk7XG59XG4iLCIvKipcbiAqIFRvb2x0aXAgZGVsIHRlbWEgKHV0aWxpdHkgYHRvb2x0aXBgLCBmcm9udGVuZC9zdHlsZXMvY29tcG9uZW50cy5jc3MpOiB0dXR0byBDU1MgdHJhbm5lIEVzYywgY2hlIGxpIG5hc2NvbmRlIGZpbmNow6kgaWxcbiAqIHB1bnRhdG9yZSBvIGlsIGZvY3VzIG5vbiBzaSBzcG9zdGFubyBhbHRyb3ZlIChXQ0FHIDEuNC4xMykuIEVzYyBub24gdmllbmUgZmVybWF0bzogY2hpdWRlIGFuY2hlIGRpYWxvZyBlIHBvcG92ZXIuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBpbml0VG9vbHRpcHMoKSB7XG4gIGNvbnN0IHJvb3QgPSBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQ7XG4gIGNvbnN0IHJlc3RvcmUgPSAoKSA9PiByb290LnJlbW92ZUF0dHJpYnV0ZSgnZGF0YS10b29sdGlwcy1kaXNtaXNzZWQnKTtcblxuICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGV2ZW50KSA9PiB7XG4gICAgaWYgKGV2ZW50LmtleSAhPT0gJ0VzY2FwZScpIHJldHVybjtcbiAgICByb290LnRvZ2dsZUF0dHJpYnV0ZSgnZGF0YS10b29sdGlwcy1kaXNtaXNzZWQnLCB0cnVlKTtcbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyb3ZlcicsIHJlc3RvcmUsIHsgb25jZTogdHJ1ZSB9KTtcbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdmb2N1c2luJywgcmVzdG9yZSwgeyBvbmNlOiB0cnVlIH0pO1xuICB9KTtcbn1cbiIsIi8qKlxuICogSlMgZ2xvYmFsZSwgY2FyaWNhdG8gZGFsIGxheW91dCBzdSBvZ25pIHBhZ2luYTogZGEgdGVuZXJlIG1pbmltbywgaWwgcmVzdG8gdmEgaW4gaW1wb3J0IGRpbmFtaWNpLlxuICovXG5cbmltcG9ydCAnLi4vc2NyaXB0cy9oZWFkZXIuanMnO1xuaW1wb3J0IHsgaW5pdFN0YW5kYXJkRXZlbnRzIH0gZnJvbSAnLi4vc2NyaXB0cy9zdGFuZGFyZC1ldmVudHMuanMnO1xuaW1wb3J0IHsgaW5pdFNjcm9sbFJlZ2lvbnMgfSBmcm9tICcuLi9zY3JpcHRzL3Njcm9sbC1yZWdpb25zLmpzJztcbmltcG9ydCB7IGluaXRMb2FkaW5nU3RhdGVzIH0gZnJvbSAnLi4vc2NyaXB0cy9sb2FkaW5nLXN0YXRlcy5qcyc7XG5pbXBvcnQgeyBpbml0U2Nyb2xsYmFyV2lkdGggfSBmcm9tICcuLi9zY3JpcHRzL3Njcm9sbGJhci13aWR0aC5qcyc7XG5pbXBvcnQgeyBpbml0VG9vbHRpcHMgfSBmcm9tICcuLi9zY3JpcHRzL3Rvb2x0aXBzLmpzJztcbmltcG9ydCB7IGluaXREZWZlcnJlZFNjcmlwdHMsIGluaXREZWZlcnJlZE1lZGlhLCBsb2FkV2hlbk5lZWRlZCB9IGZyb20gJy4uL3NjcmlwdHMvZGVmZXJyZWQtc2NyaXB0cy5qcyc7XG5cbi8vIE5lc3N1bmEgbWlzdXJhIGRlbCBsYXlvdXQgYWxsJ2F2dmlvOiBmb3J6ZXJlYmJlIGlsIHByaW1vIGxheW91dC4gTGUgbWlzdXJlIGFycml2YW5vIGRhaSBSZXNpemVPYnNlcnZlciwgY2hlXG4vLyBnaXJhbm8gbmVsbCdvcmRpbmUgZGkgY3JlYXppb25lIChoZWFkZXIsIGJhcnJhIGRpIHNjb3JyaW1lbnRvLCBlbGVuY2hpIHNjb3JyZXZvbGkpIGUgbGVnZ29ubyBwcmltYSBkaSBzY3JpdmVyZTpcbi8vIG5vbiBzcG9zdGFyZSBpbml0U2Nyb2xsYmFyV2lkdGggZG9wbyBpbml0U2Nyb2xsUmVnaW9ucy5cbmluaXRTdGFuZGFyZEV2ZW50cygpO1xuaW5pdExvYWRpbmdTdGF0ZXMoKTtcbmluaXRTY3JvbGxiYXJXaWR0aCgpO1xuaW5pdFRvb2x0aXBzKCk7XG5cbmNvbnN0IEFOSU1BVEVfU0VMRUNUT1IgPSAnW2RhdGEtYW5pbWF0ZV0sIFtkYXRhLWFuaW1hdGUtc3RhZ2dlcl0nO1xuXG5mdW5jdGlvbiBvbkRPTVJlYWR5KGZuKSB7XG4gIGlmIChkb2N1bWVudC5yZWFkeVN0YXRlICE9PSAnbG9hZGluZycpIHtcbiAgICBmbigpO1xuICB9IGVsc2Uge1xuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCBmbik7XG4gIH1cbn1cblxuLyoqXG4gKiBNb3Rpb24gc29sbyBzZSBjaSBzb25vIGVsZW1lbnRpIGFuaW1hdGksIGUgY29uIGxvYWRXaGVuTmVlZGVkOiBub24gc29ubyBtYWkgbmVsbGEgcHJpbWEgc2NoZXJtYXRhLCBxdWluZGkgbm9uXG4gKiBzZXJ2ZSBzY2FyaWNhcmxvIGluc2llbWUgYWxsYSBmb3RvIExDUC4gaW5pdEFuaW1hdGlvbnMgc2FsdGEgZ2xpIGVsZW1lbnRpIGdpw6AgcHJvbnRpLlxuICovXG5mdW5jdGlvbiBsb2FkQW5pbWF0aW9ucyhyb290ID0gZG9jdW1lbnQpIHtcbiAgY29uc3QgZWxlbWVudHMgPSByb290LnF1ZXJ5U2VsZWN0b3JBbGwoQU5JTUFURV9TRUxFQ1RPUik7XG4gIGNvbnN0IHJldmVhbHMgPSByb290LnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWFuaW1hdGUtc2Nyb2xsXScpO1xuICBpZiAoIWVsZW1lbnRzLmxlbmd0aCAmJiAhcmV2ZWFscy5sZW5ndGgpIHJldHVybjtcbiAgLy8gW2RhdGEtYW5pbWF0ZS1zY3JvbGxdIG5vbiDDqCBuYXNjb3N0byBkYWwgQ1NTOiBiYXN0YSBhcnJpdmFyZSBhIHBhZ2luYSBjYXJpY2F0YSwgZmlubyBhZCBhbGxvcmEgbGUgY2FyZCBzdGFubm8gZmVybWVcbiAgbG9hZFdoZW5OZWVkZWQoZWxlbWVudHMsICgpID0+XG4gICAgaW1wb3J0KCcuLi9zY3JpcHRzL2FuaW1hdGlvbnMuanMnKS50aGVuKCh7IGluaXRBbmltYXRpb25zIH0pID0+IGluaXRBbmltYXRpb25zKHJvb3QpKSxcbiAgKTtcbn1cblxuLy8gU2VsZXR0b3JlIGNvbG9yZSBlIGFnZ2l1bnRhIHJhcGlkYSBkZWxsZSBjYXJkOiBwcmltYSBkZWwgSlMgbGluayBhbGxhIHBhZ2luYSBwcm9kb3R0byBlIGZvcm0gdmVyc28gaWwgY2FycmVsbG9cbmZ1bmN0aW9uIGxvYWRQcm9kdWN0Q2FyZHMocm9vdCA9IGRvY3VtZW50KSB7XG4gIGNvbnN0IGNhcmRzID0gcm9vdC5xdWVyeVNlbGVjdG9yQWxsKCdwcm9kdWN0LWNhcmQ6aGFzKFtkYXRhLWNhcmQtc3dhdGNoZXNdLCBbZGF0YS1xdWljay1hZGQtZm9ybV0pJyk7XG4gIGlmIChjYXJkcy5sZW5ndGgpIGxvYWRXaGVuTmVlZGVkKGNhcmRzLCAoKSA9PiBpbXBvcnQoJy4uL3NjcmlwdHMvcHJvZHVjdC1jYXJkLmpzJykpO1xufVxuXG4vLyBMZW5pczogc3VsIHRvdWNoIG5vbiBpbnRlcnZpZW5lLCBpbnV0aWxlIHNjYXJpY2FybG9cbmZ1bmN0aW9uIGxvYWRTbW9vdGhTY3JvbGwoKSB7XG4gIGNvbnN0IGludGVuc2l0eSA9IGRvY3VtZW50LmRvY3VtZW50RWxlbWVudC5kYXRhc2V0LnNtb290aFNjcm9sbDtcbiAgaWYgKCFpbnRlbnNpdHkgfHwgIXdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogZmluZSkgYW5kIChwcmVmZXJzLXJlZHVjZWQtbW90aW9uOiBuby1wcmVmZXJlbmNlKScpLm1hdGNoZXMpIHJldHVybjtcbiAgaW1wb3J0KCcuLi9zY3JpcHRzL3Ntb290aC1zY3JvbGwuanMnKS50aGVuKCh7IGluaXRTbW9vdGhTY3JvbGwgfSkgPT4gaW5pdFNtb290aFNjcm9sbChpbnRlbnNpdHkpKTtcbn1cblxub25ET01SZWFkeSgoKSA9PiB7XG4gIGluaXREZWZlcnJlZFNjcmlwdHMoKTtcbiAgaW5pdERlZmVycmVkTWVkaWEoKTtcbiAgbG9hZEFuaW1hdGlvbnMoKTtcbiAgbG9hZFByb2R1Y3RDYXJkcygpO1xuICBsb2FkU21vb3RoU2Nyb2xsKCk7XG4gIGluaXRTY3JvbGxSZWdpb25zKCk7XG59KTtcblxuZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignc2hvcGlmeTpzZWN0aW9uOmxvYWQnLCAoZXZlbnQpID0+IHtcbiAgbG9hZEFuaW1hdGlvbnMoZXZlbnQudGFyZ2V0KTtcbiAgbG9hZFByb2R1Y3RDYXJkcyhldmVudC50YXJnZXQpO1xuICBpbml0U2Nyb2xsUmVnaW9ucyhldmVudC50YXJnZXQpO1xufSk7XG4iXSwiZmlsZSI6InRoZW1lLkJGb0Q5bE1oLmpzIn0=