<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/aakaashjois/dynamic-sky/HEAD/logo/png/dynamic-sky-horizontal-color-dark-1200.png">
  <img src="https://raw.githubusercontent.com/aakaashjois/dynamic-sky/HEAD/logo/png/dynamic-sky-horizontal-1200.png" alt="Dynamic Sky" width="520">
</picture>

Vanilla JavaScript sky backgrounds with atmospheric scattering and a night starfield, driven by time and location.

[![Apache 2.0 License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)
[![Vanilla JS](https://img.shields.io/badge/vanilla-JS-yellow.svg)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![npm version](https://img.shields.io/npm/v/dynamic-sky)](https://www.npmjs.com/package/dynamic-sky)
[![jsDelivr](https://data.jsdelivr.com/v1/package/npm/dynamic-sky/badge?style=rounded)](https://www.jsdelivr.com/package/npm/dynamic-sky)

<a href="https://www.producthunt.com/products/dynamic-sky?embed=true&amp;utm_source=badge-featured&amp;utm_medium=badge&amp;utm_campaign=badge-dynamic-sky" target="_blank" rel="noopener noreferrer"><img alt="Dynamic Sky - A living sky background for websites in vanilla JS | Product Hunt" width="250" height="54" src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1220837&amp;theme=light&amp;t=1786490584584"></a>

</div>

Embed a living day-to-night sky: blue midday, warm twilight, and stars after dark — all from a `Date` and coordinates.

---

## Features

- **Atmospheric scattering** — Physically based single-scattering sky gradient
- **Night starfield** — Multi-layer stars with twilight fade and day-cycle rotation
- **Time-driven** — Call `updateSky(date)` whenever your UI changes time
- **Location** — Set latitude / longitude yourself, or explicitly opt in to IP detection
- **One script** — CSS injected automatically; SunCalc loaded from jsDelivr if missing

---

## Installation

### jsDelivr (recommended)

```html
<script src="https://cdn.jsdelivr.net/npm/dynamic-sky/dynamic-sky.js"></script>
```

This URL always serves the latest npm release. The badge above shows the current version. To pin a release for production, add an exact version and SRI hash from the [releases page](https://github.com/aakaashjois/dynamic-sky/releases).

> Star/layer CSS is injected when the library loads. If compatible [SunCalc](https://github.com/mourner/suncalc) 2.x is not already on the page, `init()` loads `suncalc@2.0.1` from jsDelivr (`/+esm`). Dynamic imports cannot use SRI; provide `window.SunCalc` yourself if your security policy forbids CDN-executed dependencies.

### Manual download

```html
<script src="path/to/dynamic-sky.js"></script>
```

Optional explicit SunCalc:

```html
<script type="module">
  import * as SunCalc from 'https://cdn.jsdelivr.net/npm/suncalc@2.0.1/+esm';
  window.SunCalc = SunCalc;
</script>
```

---

## Quick start

```html
<!DOCTYPE html>
<html>
<body>
  <div id="background-sky"></div>
  <div id="stars-container"></div>

  <div id="page-container">
    <h1>Hello World</h1>
  </div>

  <script src="dynamic-sky.js"></script>
  <script>
    const sky = new DynamicSky();
    sky.init();
  </script>
</body>
</html>
```

If the sky/star containers are missing, `init()` creates them. Sky and star containers must be distinct and share a parent. Without coordinates, the library uses an offline San Francisco fallback (`37.77, -122.41`) and makes no location request. You can pass selectors and location up front:

```javascript
const sky = new DynamicSky({
  skyContainer: '#background-sky',
  starsContainer: '#stars-container',
  latitude: 37.7749,
  longitude: -122.4194,
  starLayers: 3,
  starDensity: 5
});

sky.init();
```

### Driving time from your UI

Wire any control to a `Date` and call `updateSky`:

```html
<input type="range" id="time" min="0" max="1440" value="0">

<script>
const sky = new DynamicSky();
sky.init().then(() => {
  const time = document.getElementById('time');
  const paint = () => sky.updateSky(sky.minutesToDate(parseInt(time.value, 10)));
  time.addEventListener('input', paint);
  time.value = sky.dateToMinutes();
  paint();
});
</script>
```

---

## Configuration

| Option | Type | Default | Description |
|:------|:----:|:-------:|:------------|
| `skyContainer` | `string` | `'#background-sky'` | CSS selector for sky background |
| `starsContainer` | `string` | `'#stars-container'` | CSS selector for stars |
| `latitude` | `number` | `null` | Latitude (offline fallback if omitted) |
| `longitude` | `number` | `null` | Longitude (offline fallback if omitted) |
| `autoDetectLocation` | `boolean` | `false` | Opt in to IP detection when coords are missing |
| `starLayers` | `number` | `3` | Starfield layers (0–5) |
| `starDensity` | `number` | `5` | Star density multiplier (0–20) |

### Optional IP location

```javascript
const sky = new DynamicSky({ autoDetectLocation: true });
await sky.init();
```

Opting in contacts `https://ipwho.is/` and discloses the visitor's IP address to that provider. Requests omit credentials and referrers, time out after 8 seconds, and are shared across instances. Detection failures use the offline fallback. Inspect `sky.locationSource` (`configured`, `ip`, or `fallback`) when the UI needs to distinguish them. Invalid coordinates and dates throw instead of silently rendering incorrect output.

---

## API

### `init(date?)`

Initialize the instance (loads SunCalc if needed, resolves location, paints the sky). Pass an optional `Date` to choose the first paint. Concurrent calls share one initialization; failed SunCalc loads can be retried.

```javascript
const sky = new DynamicSky();
sky.init();
```

### `updateSky(date)`

Paint the sky for a date/time. Omit `date` to use now.

```javascript
sky.updateSky();
sky.updateSky(new Date('2024-12-25T12:00:00'));
```

### `setLocation(latitude, longitude)`

Set coordinates. Call `updateSky(...)` afterward to repaint.

```javascript
sky.setLocation(40.7128, -74.0060);
sky.updateSky();
```

Invalid coordinates throw `RangeError`. A location set before initialization is preserved.

### `destroy()`

Cancel pending star retries, remove this instance's stars, release its containers, and restore their original inline styles. The instance can be initialized again.

### Time helpers

Optional converters for local wall-clock minute UIs. `minutesToDate()` accepts 0–1440 (`1440` is the next midnight); `dateToMinutes()` returns 0–1439. These helpers do not convert timezones or model every instant on DST-transition days:

```javascript
sky.updateSky(sky.minutesToDate(720));  // noon
const minutes = sky.dateToMinutes();     // now → minutes
```

For percent or hours: `sky.minutesToDate(Math.round(percent * 1440))` or `sky.minutesToDate(Math.round(hours * 60))`.

---

## Starfield

Stars appear during twilight and night (sun below the horizon), rotate with the day cycle when you call `updateSky()`, and use a light CSS depth pulse on each layer. They are atmospheric craft, not an astronomical catalog. Density is capped on smaller viewports, percentage-based geometry responds to resizing, and hidden/daytime star animations are paused.

CSS hooks you can style: `.dynamic-sky-layer`, `.dynamic-sky-star`.

Keep foreground content in separate elements, preserve readable contrast, and clip contained skies with the parent's `overflow` where needed. The library applies inline layout styles to its dedicated containers and restores the original values on `destroy()`.

---

## Browser support

Modern Chromium, Firefox, Safari, and Edge. No IE11.

---

## Maintainer releases

Every merge to `primary` publishes a new version automatically. The workflow runs the tests, publishes to npm with OIDC provenance, and creates a matching GitHub release.

Versions use calendar versioning: `YEAR.MONTH.SEQUENCE` (for example `2026.12.1`). The sequence starts at 1 each month and increases on every merge, so newer versions always sort higher. `package.json` in git stays at `0.0.0`; the workflow stamps the version.

Release jobs use the `npm` environment. Configure it with required reviewers and bind the npm trusted publisher to that environment. The README and homepage install examples use the versionless jsDelivr URL, so they follow the latest npm release without another PR.

---

## Brand assets

The logo kit lives in [`logo/`](logo/). It contains SVG masters, one-colour and colour-on-dark variants, favicons, app icons, PNG exports, and the [usage guide](logo/USAGE.md). All colour versions use the same four bar colours, top to bottom: Night `#0B1F3A`, Day `#3B7DC4`, Amber `#E8A838`, and Dawn `#B8D4EA`. The kit ships with the npm package, so the same files are available from jsDelivr.

---

## License

Copyright 2025 Aakaash Jois

Licensed under the **Apache License 2.0** — see [LICENSE](LICENSE).

---

## Credits

- **[Horizon](https://github.com/dnlzro/horizon)** by [dnlzro](https://github.com/dnlzro) — original inspiration for location-based CSS sky gradients
- **[SunCalc](https://github.com/mourner/suncalc)** by [mourner](https://github.com/mourner) — sun position

---

<div align="center">

**Made with care by [aakaashjois](https://github.com/aakaashjois)**

</div>
