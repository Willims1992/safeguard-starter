import { getState, setState } from '../core/store.js';
import { refreshMarkers, startPickLocation } from './map.js';
import { renderAlerts } from './alerts.js';

export function bindReporting() {
  const openBtn = document.getElementById('btn-report');
  const openLink = document.getElementById('open-report');
  const dialog = document.getElementById('report-modal');
  const form = document.getElementById('report-form');
  const pickBtn = document.getElementById('pick-on-map');

  // Guard if dialog/form not present
  if (!dialog || !form || !pickBtn) return;

  function open() {
    if (!dialog.open) dialog.showModal();
  }

  if (openBtn) openBtn.addEventListener('click', open);
  if (openLink) openLink.addEventListener('click', (e) => { e.preventDefault(); open(); });

  // Let map.js handle label + cursor for pick mode
  pickBtn.addEventListener('click', (e) => {
    e.preventDefault();
    startPickLocation();
  });

  form.addEventListener('submit', (e) => {
    // <dialog> forms auto-close unless prevented; we prevent to validate first
    e.preventDefault();

    const type = (document.getElementById('r-type')?.value || '').trim();
    const urgency = (document.getElementById('r-urgency')?.value || 'medium').trim();
    const description = (document.getElementById('r-desc')?.value || '').trim();
    const lat = parseFloat(document.getElementById('r-lat')?.value ?? '');
    const lng = parseFloat(document.getElementById('r-lng')?.value ?? '');

    // Basic validation with helpful messages
    if (!type) return alert('Please select a type.');
    if (!description) return alert('Please add a short description.');
    if (!Number.isFinite(lat) ||
      !Number.isFinite(lng)) return alert('Please provide valid coordinates.');
    if (Math.abs(lat) > 90 ||
      Math.abs(lng) > 180) return alert('Coordinates out of range.');

    const s = getState();
    const newItem = {
      id: 'local-' + Date.now(),
      type,
      urgency,
      description,
      coords: { lat, lng },          // map.js supports coords.{lat,lng}
      status: 'approved',            // demo: auto-approve
      createdAt: new Date().toISOString(),
      source: 'user'
    };

    const incidents = [newItem, ...(s.incidents || [])];
    setState({ incidents });

    // If you don't have reactive subscribers elsewhere, keep these:
    refreshMarkers();
    renderAlerts();

    try { form.reset(); } catch { }
    dialog.close();
  });
}