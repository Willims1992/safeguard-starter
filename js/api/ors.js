// js/api/ors.js
// Paste your ORS key exactly as shown in your HEiGIT dashboard (the "ey..." Basic key)
const ORS_KEY = 'eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6ImNmNWU3MzA5YjJhNjQ2ZTI4ZTlhNmI0YjQwNjE5YzgxIiwiaCI6Im11cm11cjY0In0='; // e.g., eyJvcmciOiI...

// Default profile; you can switch via setProfile('foot-walking'|'cycling-regular'|'driving-car')
let PROFILE = 'driving-car';

// Build the directions endpoint dynamically from the current profile
const DIRECTIONS_BASE = () => `https://api.openrouteservice.org/v2/directions/${PROFILE}`;

/**
 * Snap a single point to the nearest routable vertex for the given profile.
 * Tries /nearest first; if not available on your ORS instance, falls back to /snap.
 * Returns { lng, lat } (numbers).
 */
export async function snapPoint(raw, profile = PROFILE) {
  if (!raw || !Number.isFinite(raw.lng) || !Number.isFinite(raw.lat)) {
    throw new Error('snapPoint: invalid coordinate input');
  }

  const key = encodeURIComponent(ORS_KEY);
  const lat = raw.lat;
  const lng = raw.lng;

  // Helper that does a GET and returns JSON (or throws with details)
  async function getJson(url) {
    const res = await fetch(url);
    if (!res.ok) {
      const t = await res.text().catch(() => '');
      throw new Error(`snap GET failed: ${res.status} ${t.slice(0, 300)}`);
    }
    return res.json();
  }

  // 1) Try /nearest (expects point as "lat,lon" in query; returns FeatureCollection with [lng,lat])
  const nearestUrl =
    `https://api.openrouteservice.org/v2/nearest/${profile}?api_key=${key}&number=1&point=${lat},${lng}`;

  try {
    const j = await getJson(nearestUrl);
    const coord = j?.features?.[0]?.geometry?.coordinates;
    if (Array.isArray(coord) && coord.length >= 2) {
      return { lng: +coord[0], lat: +coord[1] };
    }
    throw new Error('nearest returned no coordinate');
  } catch (e1) {
    // 2) Fallback to /snap (some deployments prefer this path)
    const snapUrl =
      `https://api.openrouteservice.org/v2/snap/${profile}?api_key=${key}&point=${lat},${lng}`;
    try {
      const j2 = await getJson(snapUrl);
      const coord = j2?.features?.[0]?.geometry?.coordinates;
      if (Array.isArray(coord) && coord.length >= 2) {
        return { lng: +coord[0], lat: +coord[1] };
      }
      throw new Error('snap returned no coordinate');
    } catch (e2) {
      // Re-throw with both errors for easier debugging
      throw new Error(`snapPoint failed. nearest: ${e1.message} | snap: ${e2.message}`);
    }
  }
}

/**
 * Request a route between two coordinates.
 * - Ensures ORS header is correct
 * - Adds maximum_snapping_distance to avoid 2010 errors
 * - Accepts optional { preference, avoidPolygons } via opts
 *
 * from/to: { lng, lat }
 */
export async function route(from, to, opts = {}) {
  if (!ORS_KEY) throw new Error('OpenRouteService API key is missing. Set it in js/api/ors.js');

  if (!Number.isFinite(from?.lng) || !Number.isFinite(from?.lat) ||
    !Number.isFinite(to?.lng) || !Number.isFinite(to?.lat)) {
    throw new Error('Invalid route coordinates');
  }



  const body = {
    coordinates: [
      [from.lng, from.lat],
      [to.lng, to.lat]
    ],
    // Make ORS more forgiving when snapping onto network
    maximum_snapping_distance: 2000, // meters; try 1000 first if you like
    instructions: false,
    preference: opts.preference || 'recommended'
  };

  if (opts.avoidPolygons) {
    body.avoid_polygons = opts.avoidPolygons;
  }

  let res;
  try {
    res = await fetch(DIRECTIONS_BASE(), {
      method: 'POST',
      headers: {
        'Authorization': ORS_KEY,         // raw key; no "Bearer "
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });
  } catch (netErr) {
    throw new Error(`Network error contacting ORS: ${netErr?.message || netErr}`);
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const head = text.slice(0, 400);
    if (res.status === 401 || res.status === 403) {
      throw new Error(`ORS (${res.status}) — Check your API key in js/api/ors.js.\n${head}`);
    }
    if (res.status === 429) {
      throw new Error('ORS (429) — Rate limit exceeded. Wait ~1 minute and try again.');
    }
    throw new Error(`ORS failed: ${res.status}\n${head}`);
  }

  const json = await res.json().catch(() => null);
  if (!json?.features?.length) throw new Error('ORS returned no route.');
  return json;
}

/** Optional: switch travel mode at runtime */
export function setProfile(profile) {
  const allowed = new Set(['driving-car', 'foot-walking', 'cycling-regular']);
  if (!allowed.has(profile)) throw new Error(`Unsupported ORS profile: ${profile}`);
  PROFILE = profile;
}
