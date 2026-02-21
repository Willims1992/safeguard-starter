// js/modules/routing.js
import { geocode } from '../api/nominatim.js';
import { route, snapPoint } from '../api/ors.js';
import { drawRouteFromGeoJSON, clearRoute } from './map.js';

export function bindRouting() {
  const form = document.getElementById('route-form');
  const origin = document.getElementById('origin');
  const destination = document.getElementById('destination');
  const originSug = document.getElementById('origin-suggestions');
  const destSug = document.getElementById('destination-suggestions');
  const clearBtn = document.getElementById('clear-route');

  if (!form || !origin || !destination || !originSug || !destSug || !clearBtn) return;

  let chosenOrigin = null; // { lat, lon, display_name }
  let chosenDest = null;

  bindSuggest(origin, originSug, (pick) => { chosenOrigin = pick; });
  bindSuggest(destination, destSug, (pick) => { chosenDest = pick; });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    try {
      // If user typed but didn't click a suggestion, do a one-shot geocode
      if (!chosenOrigin && origin.value.trim().length >= 3) {
        const [o] = await geocode(origin.value.trim());
        if (o) chosenOrigin = o;
      }
      if (!chosenDest && destination.value.trim().length >= 3) {
        const [d] = await geocode(destination.value.trim());
        if (d) chosenDest = d;
      }

      if (!chosenOrigin || !chosenDest) {
        alert('Please pick origin and destination from the suggestions.');
        return;
      }

      // Convert geocode results to lng/lat objects
      const rawFrom = { lng: +chosenOrigin.lon, lat: +chosenOrigin.lat };
      const rawTo = { lng: +chosenDest.lon, lat: +chosenDest.lat };

      // 🔧 Pre-snap both ends to routable vertices (fixes 2010 snapping errors)
      let from = rawFrom, to = rawTo;
      try { from = await snapPoint(rawFrom, 'driving-car'); } catch (e1) { console.warn('snap origin failed:', e1.message); }
      try { to = await snapPoint(rawTo, 'driving-car'); } catch (e2) { console.warn('snap dest failed:', e2.message); }

      // Request route with increased maximum_snapping_distance in the body
      const json = await route(from, to, { preference: 'recommended' });
      if (!json?.features?.length) throw new Error('No route found');
      drawRouteFromGeoJSON(json);
    } catch (err) {
      alert(err?.message || 'Routing failed. Check console for details.');
      console.error('ORS route error:', err);
    }
  });

  clearBtn.addEventListener('click', () => {
    clearRoute();
    origin.value = '';
    destination.value = '';
    originSug.innerHTML = '';
    destSug.innerHTML = '';
    chosenOrigin = null;
    chosenDest = null;
  });
}

/**
 * Attach accessible suggestions under an input.
 * Renders <ul role="listbox"> with <li role="option">,
 * supports arrow keys, Enter/Space, Escape, and click-outside to close.
 */
function bindSuggest(input, container, onPick) {
  let timer = null;
  let activeIndex = -1;
  let items = [];

  // Click outside to close the list
  document.addEventListener('click', (e) => {
    if (!container.contains(e.target) && e.target !== input) closeList();
  });

  input.addEventListener('input', () => {
    const q = input.value.trim();
    if (timer) clearTimeout(timer);
    if (q.length < 3) { closeList(); return; }

    timer = setTimeout(async () => {
      try {
        const res = await geocode(q);
        renderList(res || []);
      } catch {
        closeList();
      }
    }, 300);
  });

  // Keyboard navigation for suggestions
  input.addEventListener('keydown', (e) => {
    if (!items.length) return;
    const ul = container.querySelector('ul[role="listbox"]');
    if (!ul) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIndex = (activeIndex + 1) % items.length;
      focusItem(ul, activeIndex);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex = (activeIndex - 1 + items.length) % items.length;
      focusItem(ul, activeIndex);
    } else if (e.key === 'Enter') {
      if (activeIndex >= 0) {
        e.preventDefault();
        choose(items[activeIndex]);
      }
    } else if (e.key === 'Escape') {
      closeList();
    }
  });

  function closeList() {
    container.innerHTML = '';
    activeIndex = -1;
    items = [];
  }

  function renderList(results) {
    container.innerHTML = '';
    items = results.slice(0, 8);
    if (!items.length) return;

    const ul = document.createElement('ul');
    ul.setAttribute('role', 'listbox');
    ul.setAttribute('aria-label', `${input.id || 'place'} suggestions`);

    items.forEach((r) => {
      const li = document.createElement('li');
      li.textContent = r.display_name;
      li.setAttribute('role', 'option');
      li.tabIndex = 0;

      li.addEventListener('click', () => choose(r));
      li.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          choose(r);
        }
      });

      ul.appendChild(li);
    });

    container.appendChild(ul);
  }

  function focusItem(ul, index) {
    const li = ul.children[index];
    if (li) li.focus();
  }

  function choose(r) {
    input.value = r.display_name;
    onPick?.(r);
    closeList();
  }
}
