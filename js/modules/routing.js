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

  if (!form || !origin || !destination || !originSug || !destSug || !clearBtn) return;

  let chosenOrigin = null; // { lat, lon, display_name, ... }
  let chosenDest = null;

  bindSuggest(origin, originSug, (pick) => { chosenOrigin = pick; });
  bindSuggest(destination, destSug, (pick) => { chosenDest = pick; });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Fallback: if user typed but didn't click a suggestion, try a one-shot geocode
    try {
      if (!chosenOrigin && origin.value.trim().length >= 3) {
        const [o] = await geocode(origin.value.trim());
        if (o) chosenOrigin = o;
      }
      if (!chosenDest && destination.value.trim().length >= 3) {
        const [d] = await geocode(destination.value.trim());
        if (d) chosenDest = d;
      }
    } catch {
      // ignore; handled by validation below
    }

    if (!chosenOrigin || !chosenDest) {
      alert('Please pick origin and destination from the suggestions.');
      return;
    }

    try {
      const json = await route(
        { lat: +chosenOrigin.lat, lng: +chosenOrigin.lon },
        { lat: +chosenDest.lat, lng: +chosenDest.lon }
      );
      if (!json?.features?.length) throw new Error('No route found');
      drawRouteFromGeoJSON(json);
    } catch (err) {
      const message = err?.message || 'Routing failed.';
      alert(`${message} Make sure your OpenRouteService API key is set in js/api/ors.js`);
      console.error('ORS error:', err);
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

  // Keyboard navigation for the suggestion list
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
    items = results.slice(0, 8); // cap results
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
