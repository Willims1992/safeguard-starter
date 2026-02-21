// js/api/nominatim.js
// Geocoding with automatic fallback: Nominatim → Photon (Komoot)

const NOM_BASE = 'https://nominatim.openstreetmap.org';
const PHOTON_BASE = 'https://photon.komoot.io/api';

// Small helper: fetch JSON with a timeout
function fetchJson(url, options = {}, timeoutMs = 8000) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), timeoutMs);
  return fetch(url, { ...options, signal: ctrl.signal })
    .then(async (res) => {
      if (!res.ok) {
        const t = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status} ${t.slice(0, 200)}`);
      }
      return res.json();
    })
    .finally(() => clearTimeout(id));
}

// Map Nominatim results → {lat, lon, display_name}
async function geocodeNominatim(query) {
  const url = `${NOM_BASE}/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1&email=you@example.com`;
  const data = await fetchJson(url, { headers: { 'Accept-Language': 'en' } }, 8000);
  if (!Array.isArray(data)) return [];
  return data.map(d => ({
    lat: +d.lat,
    lon: +d.lon,
    display_name: d.display_name || `${d.type || 'Result'}`
  }));
}

// Map Photon results → {lat, lon, display_name}
async function geocodePhoton(query) {
  const url = `${PHOTON_BASE}/?q=${encodeURIComponent(query)}&limit=5&lang=en`;
  const data = await fetchJson(url, {}, 8000);
  const feats = Array.isArray(data?.features) ? data.features : [];
  return feats.map(f => {
    const [lng, lat] = f?.geometry?.coordinates || [];
    const p = f?.properties || {};
    // Build a sensible label
    const parts = [
      p.name,
      p.street,
      p.city || p.town || p.village,
      p.state,
      p.country
    ].filter(Boolean);
    const display_name = (p.label || parts.join(', ')).trim() || 'Result';
    return { lat: +lat, lon: +lng, display_name };
  });
}

// Public API used by your UI
export async function geocode(q) {
  const query = (q ?? '').trim();
  if (!query) return [];

  // 1) Try Nominatim
  try {
    const r = await geocodeNominatim(query);
    if (r.length) return r;
    console.warn('Nominatim returned no results for:', query);
  } catch (e) {
    console.warn('Nominatim failed:', e.message);
  }

  // 2) Fallback to Photon
  try {
    const r = await geocodePhoton(query);
    return r;
  } catch (e2) {
    console.warn('Photon failed:', e2.message);
    throw new Error('Network error while geocoding (both providers failed).');
  }
}
