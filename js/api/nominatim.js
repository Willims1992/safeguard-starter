
const BASE = 'https://nominatim.openstreetmap.org';

export async function geocode(q) {
  const url = `${BASE}/search?format=json&q=${encodeURIComponent(q)}&limit=5&addressdetails=1`;
  const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
  if (!res.ok) throw new Error('Geocoding failed');
  return res.json();
}
