
import { geocode } from '../api/nominatim.js';
import { route } from '../api/ors.js';
import { drawRouteFromGeoJSON, clearRoute } from './map.js';

export function bindRouting() {
  const form = document.getElementById('route-form');
  const origin = document.getElementById('origin');
  const destination = document.getElementById('destination');
  const originSug = document.getElementById('origin-suggestions');
  const destSug = document.getElementById('destination-suggestions');
  const clearBtn = document.getElementById('clear-route');

  bindSuggest(origin, originSug);
  bindSuggest(destination, destSug);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const [o] = await geocode(origin.value);
    const [d] = await geocode(destination.value);
    if (!o || !d) return alert('Could not geocode one of the locations.');
    try {
      const json = await route({ lat: +o.lat, lng: +o.lon }, { lat: +d.lat, lng: +d.lon });
      if (!json.features?.length) throw new Error('No route');
      drawRouteFromGeoJSON(json);
    } catch (err) {
      alert('Routing failed. Add your ORS API key in js/api/ors.js');
      console.error(err);
    }
  });

  clearBtn.addEventListener('click', () => { clearRoute(); });
}

function bindSuggest(input, container) {
  let timer;
  input.addEventListener('input', async () => {
    const q = input.value.trim();
    if (timer) clearTimeout(timer);
    if (q.length < 3) { container.innerHTML = ''; return; }
    timer = setTimeout(async () => {
      try {
        const res = await geocode(q);
        container.innerHTML = '';
        const ul = document.createElement('ul');
        res.forEach(r => {
          const li = document.createElement('li');
          li.textContent = r.display_name;
          li.tabIndex = 0; li.role = 'option';
          li.addEventListener('click', () => { input.value = r.display_name; container.innerHTML = ''; });
          ul.appendChild(li);
        });
        container.appendChild(ul);
      } catch (_) { /* ignore */ }
    }, 300);
  });
}
