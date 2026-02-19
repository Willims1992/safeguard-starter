
import { initState, getState, setState } from './core/store.js';
import { initMap, refreshMarkers, startPickLocation } from './modules/map.js';
import { loadExternalIncidents } from './api/usgs.js';
import { bindReporting } from './modules/reporting.js';
import { renderAlerts } from './modules/alerts.js';
import { bindFilters } from './modules/filters.js';
import { bindRouting } from './modules/routing.js';

// Bootstrap
window.addEventListener('DOMContentLoaded', async () => {
  initState();
  initMap();

  // Load USGS hazards as approved incidents
  try {
    const ext = await loadExternalIncidents();
    const s = getState();
    const existing = new Set(s.incidents.map(i => i.id));
    const merged = [...s.incidents];
    ext.forEach(it => { if (!existing.has(it.id)) merged.push(it); });
    setState({ incidents: merged });
  } catch (e) {
    console.warn('USGS feed failed', e);
  }

  bindReporting();
  bindFilters();
  bindRouting();

  // Initial render
  refreshMarkers();
  renderAlerts();
});
