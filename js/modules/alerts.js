
import { getState, subscribe } from '../core/store.js';

export function renderAlerts() {
  const ul = document.getElementById('alerts-list');
  if (!ul) return;
  const { incidents, filters } = getState();
  const sevOrder = ['low','medium','high','critical'];
  const filtered = incidents
    .filter(i => (filters.types?.length ? filters.types.includes(i.type) : true))
    .filter(i => sevOrder.indexOf(i.urgency) >= sevOrder.indexOf(filters.minSeverity || 'low'))
    .sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 30);

  ul.innerHTML = '';
  filtered.forEach(i => {
    const li = document.createElement('li');
    li.className = 'alert-item';
    li.innerHTML = `
      <span class="badge ${i.urgency}">${i.urgency}</span>
      <div>
        <strong>${escapeHtml(i.type.toUpperCase())}</strong>
        <div>${escapeHtml(i.description)}</div>
      </div>
      <small>${new Date(i.createdAt).toLocaleString()}</small>
    `;
    ul.appendChild(li);
  });
}

subscribe('state:changed', renderAlerts);

function escapeHtml(str) {
  return String(str).replace(/[&<>'"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;',''':'&#39;','"':'&quot;'}[c]));
}
