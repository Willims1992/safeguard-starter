
import { getState, subscribe } from '../core/store.js';

let map; let markers = []; let routeLayer;
let isPicking = false;

export function initMap() {
  const s = getState();
  map = L.map('map').setView([s.map.center.lat, s.map.center.lng], s.map.zoom);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  map.on('click', (e) => {
    if (isPicking) {
      const latInput = document.getElementById('r-lat');
      const lngInput = document.getElementById('r-lng');
      latInput.value = e.latlng.lat.toFixed(6);
      lngInput.value = e.latlng.lng.toFixed(6);
      isPicking = false;
      document.getElementById('pick-on-map').textContent = 'Pick on Map';
    }
  });

  // Re-render markers when state changes
  subscribe('state:changed', () => refreshMarkers());
}

export function startPickLocation() { isPicking = !isPicking; }

export function refreshMarkers() {
  const { incidents, filters } = getState();
  // Clear old
  markers.forEach(m => m.remove()); markers = [];

  const filtered = incidents.filter(i => filterPredicate(i, filters));
  filtered.forEach((incident) => addIncidentMarker(incident));
}

export function clearRoute() { if (routeLayer) { routeLayer.remove(); routeLayer = null; } }

export function drawRouteFromGeoJSON(geojson) {
  clearRoute();
  routeLayer = L.geoJSON(geojson, {
    style: { color: '#0B3C5D', weight: 5, opacity: 0.85 }
  }).addTo(map);
  try { map.fitBounds(routeLayer.getBounds(), { padding: [30,30] }); } catch (_) {}
}

function addIncidentMarker(incident) {
  const color = severityColor(incident.urgency);
  const marker = L.circleMarker([incident.coords.lat, incident.coords.lng], {
    radius: 8, fillColor: color, fillOpacity: 1, color: '#083248', weight: 1
  }).addTo(map);

  const popupHtml = `<strong>${escapeHtml(incident.type.toUpperCase())}</strong><br>` +
    `${escapeHtml(incident.description)}<br>` +
    `<small>${escapeHtml(incident.address || '')}</small>`;
  marker.bindPopup(popupHtml);
  markers.push(marker);
}

function severityColor(level) {
  switch (level) {
    case 'critical': return '#D7263D';
    case 'high': return '#F4A261';
    case 'medium': return '#2A9D8F';
    default: return '#0B3C5D';
  }
}

function filterPredicate(i, f) {
  const sevOrder = ['low','medium','high','critical'];
  if (f.types && f.types.length && !f.types.includes(i.type)) return false;
  if (sevOrder.indexOf(i.urgency) < sevOrder.indexOf(f.minSeverity || 'low')) return false;
  return i.status === 'approved' || i.source === 'api';
}

function escapeHtml(str) {
  return String(str).replace(/[&<>'"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','\'':'&#39;','"':'&quot;'}[c]));
}
