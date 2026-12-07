# Routely

Routely is an installable Vue 3 navigation PWA using OpenStreetMap, OSRM, Nominatim, Leaflet, Pinia, and IndexedDB.

## Development

```sh
npm install
npm run dev
```

The app must run over HTTPS for geolocation and service workers. A production preview can be started with:

```sh
npm run build
npm run preview
```

## Optional TomTom traffic key

Copy `.env.example` to `.env.local` and set:

```text
VITE_TOMTOM_KEY=your_browser_safe_tomtom_key
```

For Netlify or GitHub Actions, add `VITE_TOMTOM_KEY` as an environment variable or repository secret before building. Never commit the key. Vite environment variables are included in the browser build, so use a key restricted to your deployed domains.

## GitHub Pages

The Vite base is relative, so the generated app can be hosted from a GitHub Pages repository subpath.

1. In GitHub repository settings, open **Pages**.
2. Set **Source** to **GitHub Actions**.
3. Push to `main`; the deployment workflow builds `dist` and publishes it over HTTPS.
4. Open the HTTPS Pages URL on Android Chrome and use **Install app** or the browser install menu.

## Netlify

Netlify uses `netlify.toml`, publishes `dist`, and applies the SPA fallback and security headers. Configure `VITE_TOMTOM_KEY` in Netlify environment variables when traffic overlays are needed.

## Checks

```sh
npm run lint
npm test
npm run build
```
