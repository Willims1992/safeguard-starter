
# Safeguard – Community Safety Alert (Starter)

Vanilla JS + HTML + CSS, using **OpenStreetMap (Leaflet)**, **OpenRouteService (routing)**, and **USGS** hazards.

## Features
- Leaflet map centered on Uyo, NG
- Load real-time USGS earthquake incidents (approved)
- Report incident (modal) → stored locally and shown on map + alerts
- Filters: types (multi), minimum severity
- Safer route form using Nominatim geocoding + ORS routing (requires API key)
- CSS animations for alerts; accessible, semantic HTML; ESLint config included

## Quick Start
**You must run a local HTTP server** to load ES modules correctly.

### Option A: Python 3
```bash
cd safeguard-starter
python -m http.server 5173
# then open http://localhost:5173 in your browser
```

### Option B: VS Code Live Server
Install the Live Server extension, right-click `index.html` → _Open with Live Server_.

## Configure OpenRouteService
1. Get a (free) API key from https://openrouteservice.org/dev/
2. Edit `js/api/ors.js` and replace `YOUR_ORS_API_KEY` with your key.

## Accessibility & SEO
- Semantic landmarks and labels, keyboard-accessible modal
- `aria-live` for alerts list, skip link
- Descriptive `<title>` and meta description

## Linting
ESLint config is included (.eslintrc.json). Use any local linter setup to validate.

## Notes
- User submissions are stored in `localStorage` for demo purposes only.
- External data sources:
  - USGS Earthquake GeoJSON (https://earthquake.usgs.gov/)
  - OpenStreetMap tiles (https://www.openstreetmap.org/copyright)
  - Nominatim geocoding service (https://nominatim.org/)
  - OpenRouteService (https://openrouteservice.org/)
