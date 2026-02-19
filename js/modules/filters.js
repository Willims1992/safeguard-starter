
import { getState, setState } from '../core/store.js';
import { refreshMarkers } from './map.js';
import { renderAlerts } from './alerts.js';

export function bindFilters() {
  const typeSelect = document.getElementById('filter-type');
  const sevSelect = document.getElementById('filter-severity');
  const applyBtn = document.getElementById('btn-apply-filters');
  const clearBtn = document.getElementById('btn-clear-filters');

  function apply() {
    const types = Array.from(typeSelect.selectedOptions).map(o => o.value);
    const minSeverity = sevSelect.value;
    const s = getState();
    setState({ filters: { ...s.filters, types, minSeverity } });
    refreshMarkers();
    renderAlerts();
  }

  function clear() {
    typeSelect.selectedIndex = -1; sevSelect.value = 'medium';
    const s = getState();
    setState({ filters: { ...s.filters, types: [], minSeverity: 'medium' } });
    refreshMarkers();
    renderAlerts();
  }

  applyBtn.addEventListener('click', apply);
  clearBtn.addEventListener('click', clear);
}
