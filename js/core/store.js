
const state = {
  user: { id: 'me', name: 'Guest', isAdmin: true },
  incidents: [],
  filters: { types: [], minSeverity: 'medium' },
  map: { center: { lat: 5.0389, lng: 7.9128 }, zoom: 13 }
};

const subs = new Map();

export function initState() {
  try {
    const saved = localStorage.getItem('csa_state');
    if (saved) Object.assign(state, JSON.parse(saved));
  } catch (_) { /* ignore */ }
  emit('state:changed', getState());
}

export function getState() { return structuredClone(state); }

export function setState(patch) {
  Object.assign(state, patch);
  localStorage.setItem('csa_state', JSON.stringify(state));
  emit('state:changed', getState());
}

export function subscribe(topic, fn) {
  const arr = subs.get(topic) || [];
  arr.push(fn); subs.set(topic, arr);
  return () => { const i = arr.indexOf(fn); if (i >= 0) arr.splice(i,1); };
}

export function emit(topic, payload) { (subs.get(topic) || []).forEach(fn => fn(payload)); }
