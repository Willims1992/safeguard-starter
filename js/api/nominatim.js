const BASE = 'https://nominatim.openstreetmap.org';

export async function geocode(q) {
  const query = (q ?? '').trim();
  if (!query) return [];

  const url = `${BASE}/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`;

  let res;
  try {
    res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
  } catch (e) {
    throw new Error('Network error while geocoding');
  }

  if (!res.ok) {
    // Nominatim may return 429 (rate limit) if you type too fast
    const body = await res.text().catch(() => '');
    throw new Error(`Geocoding failed: ${res.status} ${body}`);
  }

  const data = await res.json().catch(() => []);
  return Array.isArray(data) ? data : [];
}
