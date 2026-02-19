
import { getState, setState } from '../core/store.js';
import { refreshMarkers, startPickLocation } from './map.js';
import { renderAlerts } from './alerts.js';

export function bindReporting() {
  const openBtn = document.getElementById('btn-report');
  const openLink = document.getElementById('open-report');
  const dialog = document.getElementById('report-modal');
  const form = document.getElementById('report-form');
  const pickBtn = document.getElementById('pick-on-map');

  function open() { if (!dialog.open) dialog.showModal(); }
  if (openBtn) openBtn.addEventListener('click', open);
  if (openLink) openLink.addEventListener('click', (e) => { e.preventDefault(); open(); });

  pickBtn.addEventListener('click', (e) => {
    e.preventDefault();
    startPickLocation();
    pickBtn.textContent = pickBtn.textContent.includes('Pick') ? 'Picking… click map' : 'Pick on Map';
  });

  form.addEventListener('submit', (e) => {
    // <dialog> forms close automatically; prevent to validate
    e.preventDefault();
    const type = document.getElementById('r-type').value;
    const urgency = document.getElementById('r-urgency').value;
    const description = document.getElementById('r-desc').value.trim();
    const lat = parseFloat(document.getElementById('r-lat').value);
    const lng = parseFloat(document.getElementById('r-lng').value);

    if (!description || Number.isNaN(lat) || Number.isNaN(lng)) return;

    const s = getState();
    const newItem = {
      id: 'local-' + Date.now(),
      type, urgency,
      description,
      coords: { lat, lng },
      status: 'approved', // demo: auto-approve
      createdAt: new Date().toISOString(),
      source: 'user'
    };

    setState({ incidents: [newItem, ...s.incidents] });
    refreshMarkers();
    renderAlerts();
    dialog.close();
  });
}
