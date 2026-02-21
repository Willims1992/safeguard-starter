// js/api/ors.js

// Paste your ORS key exactly as shown in your HEiGIT/ORS dashboard (e.g., starts with "ey...")
const ORS_KEY = 'eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6ImNmNWU3MzA5YjJhNjQ2ZTI4ZTlhNmI0YjQwNjE5YzgxIiwiaCI6Im11cm11cjY0In0=';

// Supported profiles: 'driving-car' | 'foot-walking' | 'cycling-regular'
let PROFILE = 'driving-car';

// Use a let so we can update it if the profile changes
let BASE = `https://api.openrouteservice.org/v2/directions/${PROFILE}`;

export async function route(from, to, avoidPolygons = null) {
  if (!ORS_KEY) {
    throw new Error('OpenRouteService API key is missing. Set it in js/api/ors.js');
  }
  if (!Number.isFinite(from?.lng) || !Number.isFinite(from?.lat) ||
    !Number.isFinite(to?.lng) || !Number.isFinite(to?.lat)) {
    throw new Error('Invalid route coordinates');
  }

  // ORS expects [lng, lat]
  const body = {
    coordinates: [
      [from.lng, from.lat],
      [to.lng, to.lat]
    ],
    instructions: false
  };

  if (avoidPolygons) {
    body.avoid_polygons = avoidPolygons;
  }

  let res;
  try {
    res = await fetch(BASE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': ORS_KEY   // raw key, no "Bearer " prefix
      },
      body: JSON.stringify(body)
    });
  } catch (netErr) {
    throw new Error(`Network error contacting ORS: ${netErr?.message || netErr}`);
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    if (res.status === 401 || res.status === 403) {
      throw new Error(
        `ORS routing failed (${res.status}). Check your API key in js/api/ors.js.\n` +
        text.slice(0, 400)
      );
    }
    if (res.status === 429) {
      throw new Error('ORS rate limit exceeded (429). Wait a minute and try again.');
    }
    throw new Error(`ORS routing failed: ${res.status} ${text.slice(0, 400)}`);
  }

  const json = await res.json().catch(() => null);
  if (!json || !json.features || !json.features.length) {
    throw new Error('ORS returned no route.');
  }
  return json;
}

/**
 * Optional: switch travel mode at runtime.
 * Example: setProfile('foot-walking'); then call route(...)
 */
export function setProfile(profile) {
  const allowed = new Set(['driving-car', 'foot-walking', 'cycling-regular']);
  if (!allowed.has(profile)) throw new Error(`Unsupported ORS profile: ${profile}`);
  PROFILE = profile;
  BASE = `https://api.openrouteservice.org/v2/directions/${PROFILE}`;
}
