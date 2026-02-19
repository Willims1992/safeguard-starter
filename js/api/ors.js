
// Insert your OpenRouteService API key below
const ORS_KEY = 'YOUR_ORS_API_KEY';
const BASE = 'https://api.openrouteservice.org/v2/directions/driving-car';

export async function route(from, to, avoidPolygons = null) {
  const body = { coordinates: [[from.lng, from.lat], [to.lng, to.lat]] };
  if (avoidPolygons) body.avoid_polygons = avoidPolygons;

  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': ORS_KEY },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error('ORS routing failed');
  return res.json();
}
