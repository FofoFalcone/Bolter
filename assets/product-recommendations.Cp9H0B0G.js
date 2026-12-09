const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./animations.Bver1e_w.js","./animate-style.fRmUAMjm.js","./resolve-elements.BqurfTi0.js","./linear.Dj-FxXQr.js","./stagger.Cs6MVgXF.js","./product-card.CA7S01Fp.js","./standard-events.CZItH84p.js","./preload-helper.DDTdSCVL.js"])))=>i.map(i=>d[i]);
import { t as initScrollRegions } from "./scroll-regions.DGHpXvHS.js";
import { t as __vitePreload } from "./preload-helper.DDTdSCVL.js";
// frontend/entrypoints/product-recommendations.js
/**
* Prodotti consigliati: <product-recommendations> (sections/product-recommendations.liquid). Poco prima che la
* section entri nello schermo richiede data-url (Product Recommendations API) e sostituisce lo scheletro.
* Senza consigli o con un errore la section sparisce (fuori dal theme editor).
*/
var ProductRecommendations = class extends HTMLElement {
	connectedCallback() {
		if (!this.dataset.url || this.dataset.loaded) return;
		this.observer = new IntersectionObserver((entries) => {
			if (!entries.some((entry) => entry.isIntersecting)) return;
			this.observer.disconnect();
			this.load();
		}, { rootMargin: "0px 0px 400px 0px" });
		this.observer.observe(this);
	}
	disconnectedCallback() {
		this.observer?.disconnect();
		this.request?.abort();
	}
	async load() {
		this.request = new AbortController();
		const animations = __vitePreload(() => import("./animations.Bver1e_w.js"), __vite__mapDeps([0,1,2,3,4]), import.meta.url).catch(() => null);
		try {
			const response = await fetch(this.dataset.url, { signal: this.request.signal });
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const next = new DOMParser().parseFromString(await response.text(), "text/html").querySelector("product-recommendations [data-recommendations-content]");
			const current = this.querySelector("[data-recommendations-content]");
			if (!next || !current || !next.children.length) {
				this.hide();
				return;
			}
			const { initAnimations } = await animations ?? {};
			this.dataset.loaded = "true";
			current.replaceWith(document.importNode(next, true));
			initScrollRegions(this);
			initAnimations?.(this, { animateInView: true });
			if (this.querySelector("product-card :is([data-card-swatches], [data-quick-add-form])")) __vitePreload(() => import("./product-card.CA7S01Fp.js"), __vite__mapDeps([5,6,7]), import.meta.url);
		} catch (error) {
			if (error.name !== "AbortError") this.hide();
		}
	}
	/** Nel theme editor resta l'avviso renderizzato dal server. */
	hide() {
		if (window.Shopify?.designMode) return;
		this.closest(".shopify-section")?.setAttribute("hidden", "");
	}
};
if (!customElements.get("product-recommendations")) customElements.define("product-recommendations", ProductRecommendations);


//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7O0FBUUEsSUFBTSx5QkFBTixjQUFxQyxZQUFZO0NBQy9DLG9CQUFvQjtFQUNsQixJQUFJLENBQUMsS0FBSyxRQUFRLE9BQU8sS0FBSyxRQUFRLFFBQVE7RUFDOUMsS0FBSyxXQUFXLElBQUksc0JBQ2pCLFlBQVk7R0FDWCxJQUFJLENBQUMsUUFBUSxNQUFNLFVBQVUsTUFBTSxjQUFjLEdBQUc7R0FDcEQsS0FBSyxTQUFTLFdBQVc7R0FDekIsS0FBSyxLQUFLO0VBQ1osR0FDQSxFQUFFLFlBQVksb0JBQW9CLENBQ3BDO0VBQ0EsS0FBSyxTQUFTLFFBQVEsSUFBSTtDQUM1QjtDQUVBLHVCQUF1QjtFQUNyQixLQUFLLFVBQVUsV0FBVztFQUMxQixLQUFLLFNBQVMsTUFBTTtDQUN0QjtDQUVBLE1BQU0sT0FBTztFQUNYLEtBQUssVUFBVSxJQUFJLGdCQUFnQjtFQUduQyxNQUFNLGlDQUFhLE9BQU8sNEVBQTJCLFlBQVksSUFBSTtFQUNyRSxJQUFJO0dBQ0YsTUFBTSxXQUFXLE1BQU0sTUFBTSxLQUFLLFFBQVEsS0FBSyxFQUFFLFFBQVEsS0FBSyxRQUFRLE9BQU8sQ0FBQztHQUM5RSxJQUFJLENBQUMsU0FBUyxJQUFJLE1BQU0sSUFBSSxNQUFNLFFBQVEsU0FBUyxRQUFRO0dBRTNELE1BQU0sT0FETyxJQUFJLFVBQVUsQ0FBQyxDQUFDLGdCQUFnQixNQUFNLFNBQVMsS0FBSyxHQUFHLFdBQ3BELENBQUMsQ0FBQyxjQUFjLHdEQUF3RDtHQUN4RixNQUFNLFVBQVUsS0FBSyxjQUFjLGdDQUFnQztHQUNuRSxJQUFJLENBQUMsUUFBUSxDQUFDLFdBQVcsQ0FBQyxLQUFLLFNBQVMsUUFBUTtJQUM5QyxLQUFLLEtBQUs7SUFDVjtHQUNGO0dBQ0EsTUFBTSxFQUFFLG1CQUFvQixNQUFNLGNBQWUsQ0FBQztHQUNsRCxLQUFLLFFBQVEsU0FBUztHQUN0QixRQUFRLFlBQVksU0FBUyxXQUFXLE1BQU0sSUFBSSxDQUFDO0dBQ25ELGtCQUFrQixJQUFJO0dBRXRCLGlCQUFpQixNQUFNLEVBQUUsZUFBZSxLQUFLLENBQUM7R0FDOUMsSUFBSSxLQUFLLGNBQWMsK0RBQStELEdBQUcsMkJBQU87RUFDbEcsU0FBUyxPQUFPO0dBQ2QsSUFBSSxNQUFNLFNBQVMsY0FBYyxLQUFLLEtBQUs7RUFDN0M7Q0FDRjs7Q0FHQSxPQUFPO0VBQ0wsSUFBSSxPQUFPLFNBQVMsWUFBWTtFQUNoQyxLQUFLLFFBQVEsa0JBQWtCLENBQUMsRUFBRSxhQUFhLFVBQVUsRUFBRTtDQUM3RDtBQUNGO0FBRUEsSUFBSSxDQUFDLGVBQWUsSUFBSSx5QkFBeUIsR0FDL0MsZUFBZSxPQUFPLDJCQUEyQixzQkFBc0IiLCJuYW1lcyI6W10sImlnbm9yZUxpc3QiOltdLCJzb3VyY2VzIjpbIi4uL2Zyb250ZW5kL2VudHJ5cG9pbnRzL3Byb2R1Y3QtcmVjb21tZW5kYXRpb25zLmpzIl0sInNvdXJjZXNDb250ZW50IjpbIi8qKlxuICogUHJvZG90dGkgY29uc2lnbGlhdGk6IDxwcm9kdWN0LXJlY29tbWVuZGF0aW9ucz4gKHNlY3Rpb25zL3Byb2R1Y3QtcmVjb21tZW5kYXRpb25zLmxpcXVpZCkuIFBvY28gcHJpbWEgY2hlIGxhXG4gKiBzZWN0aW9uIGVudHJpIG5lbGxvIHNjaGVybW8gcmljaGllZGUgZGF0YS11cmwgKFByb2R1Y3QgUmVjb21tZW5kYXRpb25zIEFQSSkgZSBzb3N0aXR1aXNjZSBsbyBzY2hlbGV0cm8uXG4gKiBTZW56YSBjb25zaWdsaSBvIGNvbiB1biBlcnJvcmUgbGEgc2VjdGlvbiBzcGFyaXNjZSAoZnVvcmkgZGFsIHRoZW1lIGVkaXRvcikuXG4gKi9cblxuaW1wb3J0IHsgaW5pdFNjcm9sbFJlZ2lvbnMgfSBmcm9tICdAL3NjcmlwdHMvc2Nyb2xsLXJlZ2lvbnMuanMnO1xuXG5jbGFzcyBQcm9kdWN0UmVjb21tZW5kYXRpb25zIGV4dGVuZHMgSFRNTEVsZW1lbnQge1xuICBjb25uZWN0ZWRDYWxsYmFjaygpIHtcbiAgICBpZiAoIXRoaXMuZGF0YXNldC51cmwgfHwgdGhpcy5kYXRhc2V0LmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMub2JzZXJ2ZXIgPSBuZXcgSW50ZXJzZWN0aW9uT2JzZXJ2ZXIoXG4gICAgICAoZW50cmllcykgPT4ge1xuICAgICAgICBpZiAoIWVudHJpZXMuc29tZSgoZW50cnkpID0+IGVudHJ5LmlzSW50ZXJzZWN0aW5nKSkgcmV0dXJuO1xuICAgICAgICB0aGlzLm9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgICAgICAgdGhpcy5sb2FkKCk7XG4gICAgICB9LFxuICAgICAgeyByb290TWFyZ2luOiAnMHB4IDBweCA0MDBweCAwcHgnIH0sXG4gICAgKTtcbiAgICB0aGlzLm9ic2VydmVyLm9ic2VydmUodGhpcyk7XG4gIH1cblxuICBkaXNjb25uZWN0ZWRDYWxsYmFjaygpIHtcbiAgICB0aGlzLm9ic2VydmVyPy5kaXNjb25uZWN0KCk7XG4gICAgdGhpcy5yZXF1ZXN0Py5hYm9ydCgpO1xuICB9XG5cbiAgYXN5bmMgbG9hZCgpIHtcbiAgICB0aGlzLnJlcXVlc3QgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gICAgLy8gSW1wb3J0IGRpbmFtaWNvIGluIHBhcmFsbGVsbyBhbGxhIHJpY2hpZXN0YTogc3RhdGljbyBmaW5pcmViYmUgbmVpIGZpbGUgZGkgcXVlc3RvIGVudHJ5cG9pbnQuIFNpIGluc2VyaXNjZVxuICAgIC8vIGEgbW9kdWxvIHByb250bywgY29zw6wgbGUgY2FyZCBkYSBhbmltYXJlIG5vbiBjb21wYWlvbm8gcGVyIHVuIGZvdG9ncmFtbWEgcHJpbWEgZGkgZXNzZXJlIG5hc2Nvc3RlLlxuICAgIGNvbnN0IGFuaW1hdGlvbnMgPSBpbXBvcnQoJ0Avc2NyaXB0cy9hbmltYXRpb25zLmpzJykuY2F0Y2goKCkgPT4gbnVsbCk7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2godGhpcy5kYXRhc2V0LnVybCwgeyBzaWduYWw6IHRoaXMucmVxdWVzdC5zaWduYWwgfSk7XG4gICAgICBpZiAoIXJlc3BvbnNlLm9rKSB0aHJvdyBuZXcgRXJyb3IoYEhUVFAgJHtyZXNwb25zZS5zdGF0dXN9YCk7XG4gICAgICBjb25zdCBodG1sID0gbmV3IERPTVBhcnNlcigpLnBhcnNlRnJvbVN0cmluZyhhd2FpdCByZXNwb25zZS50ZXh0KCksICd0ZXh0L2h0bWwnKTtcbiAgICAgIGNvbnN0IG5leHQgPSBodG1sLnF1ZXJ5U2VsZWN0b3IoJ3Byb2R1Y3QtcmVjb21tZW5kYXRpb25zIFtkYXRhLXJlY29tbWVuZGF0aW9ucy1jb250ZW50XScpO1xuICAgICAgY29uc3QgY3VycmVudCA9IHRoaXMucXVlcnlTZWxlY3RvcignW2RhdGEtcmVjb21tZW5kYXRpb25zLWNvbnRlbnRdJyk7XG4gICAgICBpZiAoIW5leHQgfHwgIWN1cnJlbnQgfHwgIW5leHQuY2hpbGRyZW4ubGVuZ3RoKSB7XG4gICAgICAgIHRoaXMuaGlkZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCB7IGluaXRBbmltYXRpb25zIH0gPSAoYXdhaXQgYW5pbWF0aW9ucykgPz8ge307XG4gICAgICB0aGlzLmRhdGFzZXQubG9hZGVkID0gJ3RydWUnO1xuICAgICAgY3VycmVudC5yZXBsYWNlV2l0aChkb2N1bWVudC5pbXBvcnROb2RlKG5leHQsIHRydWUpKTtcbiAgICAgIGluaXRTY3JvbGxSZWdpb25zKHRoaXMpO1xuXG4gICAgICBpbml0QW5pbWF0aW9ucz8uKHRoaXMsIHsgYW5pbWF0ZUluVmlldzogdHJ1ZSB9KTtcbiAgICAgIGlmICh0aGlzLnF1ZXJ5U2VsZWN0b3IoJ3Byb2R1Y3QtY2FyZCA6aXMoW2RhdGEtY2FyZC1zd2F0Y2hlc10sIFtkYXRhLXF1aWNrLWFkZC1mb3JtXSknKSkgaW1wb3J0KCdAL3NjcmlwdHMvcHJvZHVjdC1jYXJkLmpzJyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGlmIChlcnJvci5uYW1lICE9PSAnQWJvcnRFcnJvcicpIHRoaXMuaGlkZSgpO1xuICAgIH1cbiAgfVxuXG4gIC8qKiBOZWwgdGhlbWUgZWRpdG9yIHJlc3RhIGwnYXZ2aXNvIHJlbmRlcml6emF0byBkYWwgc2VydmVyLiAqL1xuICBoaWRlKCkge1xuICAgIGlmICh3aW5kb3cuU2hvcGlmeT8uZGVzaWduTW9kZSkgcmV0dXJuO1xuICAgIHRoaXMuY2xvc2VzdCgnLnNob3BpZnktc2VjdGlvbicpPy5zZXRBdHRyaWJ1dGUoJ2hpZGRlbicsICcnKTtcbiAgfVxufVxuXG5pZiAoIWN1c3RvbUVsZW1lbnRzLmdldCgncHJvZHVjdC1yZWNvbW1lbmRhdGlvbnMnKSkge1xuICBjdXN0b21FbGVtZW50cy5kZWZpbmUoJ3Byb2R1Y3QtcmVjb21tZW5kYXRpb25zJywgUHJvZHVjdFJlY29tbWVuZGF0aW9ucyk7XG59XG4iXSwiZmlsZSI6InByb2R1Y3QtcmVjb21tZW5kYXRpb25zLkNwOUgwQjBHLmpzIn0=