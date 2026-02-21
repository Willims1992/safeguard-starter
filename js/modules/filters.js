import { getState, setState } from '../core/store.js';
import { refreshMarkers } from './map.js';
import { renderAlerts } from './alerts.js';

export function bindFilters({ autoApplyOnChange = false } = {}) {
  const typeSelect = document.getElementById('filter-type');       // <select multiple>
  const sevSelect = document.getElementById('filter-severity');   // <select>
  const applyBtn = document.getElementById('btn-apply-filters');
  const clearBtn = document.getElementById('btn-clear-filters');

  // Guard for missing DOM (if this module is loaded on a different page)
  if (!typeSelect || !sevSelect || !applyBtn || !clearBtn) return;

  const getSelectedTypes = () =>
    Array.from(typeSelect.selectedOptions).map(o => o.value);

  const setSelectedTypes = (values = []) => {
    const set = new Set(values);
    Array.from(typeSelect.options).forEach(o => {
      o.selected = set.has(o.value);
    });
  };

  const apply = () => {
    const types = getSelectedTypes();
    const minSeverity = sevSelect.value || 'medium';
    const s = getState();
    setState({ filters: { ...s.filters, types, minSeverity } });

    // If you’re not using subscribers to re-render elsewhere, keep these:
    refreshMarkers();
    renderAlerts();
  };

  const clear = () => {
    // Properly clear a multi-select
    Array.from(typeSelect.options).forEach(o => (o.selected = false));
    sevSelect.value = 'medium';

    const s = getState();
    setState({ filters: { ...s.filters, types: [], minSeverity: 'medium' } });

    refreshMarkers();
    renderAlerts();
  };

  applyBtn.addEventListener('click', apply);
  clearBtn.addEventListener('click', clear);

  if (autoApplyOnChange) {
    typeSelect.addEventListener('change', apply);
    sevSelect.addEventListener('change', apply);
  }

  // Initialize UI based on current state (restored from localStorage)
  const { filters } = getState();
  setSelectedTypes(filters?.types || []);
  sevSelect.value = filters?.minSeverity || 'medium';
}
