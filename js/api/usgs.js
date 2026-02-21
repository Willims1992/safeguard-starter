// js/api/usgs.js

// Map any requested minimum magnitude to the closest valid USGS feed bucket.
function bucket(minMag = 2.5) {
  if (minMag >= 4.5) return '4.5';
  if (minMag >= 2.5) return '2.5';
  if (minMag >= 1.0) return '1.0';
  return 'all';
}

/**
 * Fetch earthquakes from USGS and map them to your incident schema:
 * {
 *   id, type: 'earthquake',
 *   coords: { lat, lng },
 *   address, description,
 *   urgency, status: 'approved',
 *   createdAt (ISO), source: 'api',
 *   magnitude (number), depthKm (number|null)
 * }
 */
export async function loadExternalIncidents(minMag = 2.5) {
  const b = bucket(minMag);
  const url = `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/${b}_day.geojson`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`USGS fetch failed: ${res.status}`);

  const data = await res.json();

  const features = Array.isArray(data?.features) ? data.features : [];

  return features
    .map(f => {
      const coords = Array.isArray(f?.geometry?.coordinates) ? f.geometry.coordinates : [];
      const [lng, lat, depth] = coords;
      const mag = f?.properties?.mag ?? null;

      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

      // Map magnitude to your severity/urgency scale
      const urgency =
        mag >= 6 ? 'critical' :
          mag >= 5 ? 'high' :
            mag >= 3 ? 'medium' : 'low';

      return {
        id: `usgs-${f.id}`,
        type: 'earthquake',
        coords: { lat, lng },
        address: f?.properties?.place || 'Unknown',
        description: f?.properties?.title || 'Earthquake',
        urgency,
        status: 'approved',
        createdAt: new Date(f?.properties?.time || Date.now()).toISOString(),
        source: 'api',
        magnitude: mag,
        depthKm: Number.isFinite(depth) ? depth : null
      };
    })
    .filter(Boolean); // remove invalid items
}
