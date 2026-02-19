
// Returns array of incident objects from USGS feed
export async function loadExternalIncidents(minMag = 2.5) {
  const url = `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/${minMag}_day.geojson`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('USGS fetch failed');
  const data = await res.json();
  return data.features.map(f => ({
    id: `usgs-${f.id}`,
    type: 'earthquake',
    coords: { lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] },
    address: f.properties.place || 'Unknown',
    description: f.properties.title || 'Earthquake',
    urgency: f.properties.mag >= 5 ? 'high' : 'medium',
    status: 'approved',
    createdAt: new Date(f.properties.time).toISOString(),
    source: 'api'
  }));
}
