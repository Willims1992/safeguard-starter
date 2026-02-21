// js/core/store.js
const state = {
  user: { id: 'me', name: 'Guest', isAdmin: true },
  incidents: [],
  filters: { types: [], minSeverity: 'medium' },
  map: { center: { lat: 5.0389, lng: 7.9128 }, zoom: 13 } // Uyo default; change if you prefer.
};

const subs = new Map();

export function initState() {
  try {
    const saved = localStorage.getItem('csa_state');
    if (saved) Object.assign(state, JSON.parse(saved));
  } catch (_) {
    // ignore parse/storage errors
  }
  emit('state:changed', getState());
}

export function getState() {
  // Safe copy to avoid accidental external mutation
  return typeof structuredClone === 'function'
    ? structuredClone(state)
    : JSON.parse(JSON.stringify(state));
}

export function setState(patch) {
  // Shallow merge: callers should merge nested objects (e.g., filters) themselves
  Object.assign(state, patch);
  try {
    localStorage.setItem('csa_state', JSON.stringify(state));
  } catch (_) {
    // ignore quota/private-mode errors
  }
  emit('state:changed', getState());
}

/**
 * Subscribe to a topic; returns an unsubscribe function.
 * Usage:
 *   const off = subscribe('state:changed', (snap) => { ... });
 *   off(); // later
 */
export function subscribe(topic, fn) {
  const arr = subs.get(topic) || [];
  arr.push(fn);
  subs.set(topic, arr);
  return () => {
    const i = arr.indexOf(fn);
    if (i >= 0) arr.splice(i, 1);
  };
}

export function emit(topic, payload) {
  (subs.get(topic) || []).forEach(fn => fn(payload));
}

/* ---------- Optional tiny helpers (use if you want) ---------- */

export function updateFilters(up) {
  const curr = state.filters || {};
  setState({ filters: { ...curr, ...up } });
}

export function setMapCenter(center, zoom = state.map.zoom) {
  if (!center || !Number.isFinite(center.lat) || !Number.isFinite(center.lng)) return;
  setState({ map: { center, zoom } });
}