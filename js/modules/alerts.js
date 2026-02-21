import { getState, subscribe } from '../core/store.js';

const SEV_ORDER = ['low', 'medium', 'high', 'critical'];

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatWhen(isoOrMs) {
  const d = typeof isoOrMs === 'number' ? new Date(isoOrMs) : new Date(isoOrMs || Date.now());
  return d.toLocaleString();
}

export function renderAlerts() {
  const ul = document.getElementById('alerts-list');
  if (!ul) return;

  const { incidents, filters } = getState();

  const filtered = (incidents || [])
    // filter by type
    .filter(i => (filters.types?.length ? filters.types.includes(i.type) : true))
    // filter by severity/urgency
    .filter(i => {
      const sev = i.urgency || i.severity || 'low';
      return SEV_ORDER.indexOf(sev) >= SEV_ORDER.indexOf(filters.minSeverity || 'low');
    })
    // newest first (ISO or epoch)
    .sort((a, b) => {
      const ta = typeof a.createdAt === 'number' ? a.createdAt : Date.parse(a.createdAt || 0);
      const tb = typeof b.createdAt === 'number' ? b.createdAt : Date.parse(b.createdAt || 0);
      return tb - ta;
    })
    .slice(0, 30);

  ul.innerHTML = '';

  if (!filtered.length) {
    const li = document.createElement('li');
    li.className = 'alert-item';
    li.innerHTML = `
      <span class="badge low">low</span>
      <div>
        <strong>No alerts</strong>
        <div>Try widening your filters or check back later.</div>
      </div>
      <small>${formatWhen(Date.now())}</small>
    `;
    ul.appendChild(li);
    return;
  }

  filtered.forEach(i => {
    const sev = i.urgency || i.severity || 'low';
    const title = i.type ? String(i.type).toUpperCase() : 'ALERT';
    const detail = i.description ?? i.desc ?? i.address ?? 'No description';

    const li = document.createElement('li');
    li.className = 'alert-item';
    li.innerHTML = `
      <span class="badge ${escapeHtml(sev)}">${escapeHtml(sev)}</span>
      <div>
        <strong>${escapeHtml(title)}</strong>
        <div>${escapeHtml(detail)}</div>
      </div>
      <small>${formatWhen(i.createdAt)}</small>
    `;
    ul.appendChild(li);
  });
}

// Auto re-render on state changes (keep this if you like implicit wiring)
subscribe('state:changed', renderAlerts);

// Or export an init function and call it from main.js:
// export function initAlerts() {
//   renderAlerts();
//   subscribe('state:changed', renderAlerts);
// }
