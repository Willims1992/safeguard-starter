// js/main.js
import { initState, getState, setState } from './core/store.js';
import { initMap, refreshMarkers } from './modules/map.js';
import { loadExternalIncidents } from './api/usgs.js';
import { bindReporting } from './modules/reporting.js';
import { renderAlerts } from './modules/alerts.js';
import { bindFilters } from './modules/filters.js';
import { bindRouting } from './modules/routing.js';

// Minimal <dialog> fallback for older browsers (safe to keep always)
(function ensureDialog() {
  if (!('HTMLDialogElement' in window) || !('showModal' in HTMLDialogElement.prototype)) {
    const style = document.createElement('style');
    style.textContent = `
      dialog[open]{display:block;position:fixed;inset:0;margin:auto;background:#fff;color:#000;
        border:1px solid #ccc;border-radius:12px;width:min(680px,92vw);padding:1rem;z-index:10001;}
      dialog::backdrop,.dialog-backdrop{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:10000;}
    `;
    document.head.appendChild(style);
    document.querySelectorAll('dialog').forEach(dlg => {
      dlg.showModal = function () {
        this.setAttribute('open', '');
        const bd = document.createElement('div');
        bd.className = 'dialog-backdrop';
        bd.addEventListener('click', () => this.close());
        this._backdrop = bd;
        document.body.appendChild(bd);
      };
      dlg.close = function () {
        this.removeAttribute('open');
        if (this._backdrop) { this._backdrop.remove(); this._backdrop = null; }
      };
    });
  }
})();

// Bootstrap
window.addEventListener('DOMContentLoaded', async () => {
  initState();
  initMap();

  // Load USGS hazards as approved incidents and merge (no duplicates)
  try {
    const ext = await loadExternalIncidents();
    const s = getState();
    const existing = new Set((s.incidents || []).map(i => i.id));
    const merged = [...(s.incidents || [])];
    ext.forEach(it => { if (!existing.has(it.id)) merged.push(it); });
    setState({ incidents: merged });
  } catch (e) {
    console.warn('USGS feed failed', e);
  }

  // Bind UI
  bindReporting();
  bindFilters();
  bindRouting();

  // Initial render
  refreshMarkers();
  renderAlerts();
});
