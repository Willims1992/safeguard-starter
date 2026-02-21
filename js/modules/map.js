import { getState, subscribe } from '../core/store.js';

let map;
let markers = [];
let routeLayer;
let isPicking = false;
let pickBtn; // cache the "Pick on Map" button for UX updates

const SEV_COLOR = {
  critical: '#D7263D',
  high: '#F4A261',
  medium: '#2A9D8F',
  low: '#0B3C5D',
  default: '#0B3C5D'
};

export function initMap() {
  const s = getState();

  map = L.map('map').setView([s.map.center.lat, s.map.center.lng], s.map.zoom);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  // Cache pick button for label toggling
  pickBtn = document.getElementById('pick-on-map');

  // Map click handler for coordinate picking
  map.on('click', (e) => {
    if (!isPicking) return;
    const latInput = document.getElementById('r-lat');
    const lngInput = document.getElementById('r-lng');
    if (latInput && lngInput) {
      latInput.value = e.latlng.lat.toFixed(6);
      lngInput.value = e.latlng.lng.toFixed(6);
    }
    setPicking(false);
  });

  // Re-render markers whenever state changes
  subscribe('state:changed', () => refreshMarkers());

  // Initial render
  refreshMarkers();
}

export function startPickLocation() {
  setPicking(!isPicking);
}

function setPicking(on) {
  isPicking = !!on;
  if (pickBtn) pickBtn.textContent = isPicking ? 'Click on map to set' : 'Pick on Map';
  if (map) map.getContainer().style.cursor = isPicking ? 'crosshair' : '';
}

export function refreshMarkers({ fit = false } = {}) {
  const { incidents, filters } = getState();

  // Clear old markers
  markers.forEach(m => m.remove());
  markers = [];

  const filtered = (incidents || []).filter(i => filterPredicate(i, filters));
  const bounds = [];

  filtered.forEach(incident => {
    const latlng = getLatLng(incident);
    if (!latlng) return;
    const marker = addIncidentMarker(incident, latlng);
    markers.push(marker);
    bounds.push([latlng.lat, latlng.lng]);
  });

  if (fit && bounds.length) {
    try { map.fitBounds(bounds, { padding: [30, 30] }); } catch (_) { }
  }
}

export function clearRoute() {
  if (routeLayer) {
    routeLayer.remove();
    routeLayer = null;
  }
}

export function drawRouteFromGeoJSON(geojson) {
  clearRoute();
  routeLayer = L.geoJSON(geojson, {
    style: { color: '#0B3C5D', weight: 5, opacity: 0.85 }
  }).addTo(map);
  try {
    const b = routeLayer.getBounds();
    if (b && b.isValid()) map.fitBounds(b, { padding: [30, 30] });
  } catch (_) { }
}

/* ---------------- Helpers ---------------- */

function addIncidentMarker(incident, latlng) {
  const color = severityColor(getSeverity(incident));

  const marker = L.circleMarker([latlng.lat, latlng.lng], {
    radius: 8,
    fillColor: color,
    fillOpacity: 1,
    color: '#083248',
    weight: 1
  }).addTo(map);

  const title = incident.type ? String(incident.type).toUpperCase() : 'ALERT';
  const desc = incident.description || incident.desc || 'No description';
  const addr = incident.address || '';

  const popupHtml =
    `<strong>${escapeHtml(title)}</strong><br>` +
    `${escapeHtml(desc)}<br>` +
    (addr ? `<small>${escapeHtml(addr)}</small>` : '');

  marker.bindPopup(popupHtml);
  return marker;
}

function severityColor(level) {
  return SEV_COLOR[level] || SEV_COLOR.default;
}

/** Accept both shapes:
 *  A) { coords:{lat,lng}, ... }
 *  B) { lat, lng, ... }
 */
function getLatLng(i) {
  const lat = Number.isFinite(i?.coords?.lat) ? i.coords.lat : i.lat;
  const lng = Number.isFinite(i?.coords?.lng) ? i.coords.lng : i.lng;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

/** Accept both: urgency | severity */
function getSeverity(i) {
  return i.urgency || i.severity || 'low';
}

function filterPredicate(i, f) {
  const sevOrder = ['low', 'medium', 'high', 'critical'];

  if (f.types && f.types.length && !f.types.includes(i.type)) {
    return false;
  }

  const iSev = getSeverity(i);
  const minSev = f.minSeverity || 'low';
  if (sevOrder.indexOf(iSev) < sevOrder.indexOf(minSev)) {
    return false;
  }

  // Approved items and external API items show on map
  return i.status === 'approved' || i.source === 'api' || i._source === 'usgs';
}

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
