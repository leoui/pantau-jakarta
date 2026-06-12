# PANTAU JAKARTA — Live CCTV Ops Dashboard

A Palantir/Gotham-style situational dashboard for Jakarta's public CCTV network,
rebuilt from the ArcGIS "CCTV JAKARTA" dashboard as a fast, mobile-first static
web app. No framework, no build step — deploys to Vercel as-is.

## Stack
- Vanilla HTML/CSS/JS (zero dependencies at runtime except vendored Leaflet 1.9.4)
- Leaflet + CARTO dark basemap
- Streams: Jakarta Smart City public CCTV via Bali Tower
  (`https://cctv.balitower.co.id/{id}/embed.html`)

## Features
- Dark ops theme: cobalt accent, mono microlabels, live WIB clock
- Filter by Wilayah (chips) and Kecamatan (select), plus free-text search
- Map markers with pulsing selection state; list ↔ map stay in sync
- Docked live-feed viewer (desktop) / full-width sheet (mobile)
- Mobile: draggable bottom sheet, `dvh` units, safe-area insets for the
  iPhone Dynamic Island & home indicator, 44px tap targets
- Keyboard: Esc closes the viewer; visible focus rings; reduced-motion respected

## Deploy to Vercel (2 minutes)
1. Install the CLI: `npm i -g vercel`
2. From this folder: `vercel --prod`
3. In the Vercel dashboard → Project → Settings → Domains, rename the project
   to `pantau-jakarta` to get `pantau-jakarta.vercel.app` — **if that subdomain
   is free**. Vercel subdomains are first-come-first-served; if taken, pick a
   variant (e.g. `pantau-jakarta-ops.vercel.app`).

Alternative without CLI: push this folder to a GitHub repo and "Import Project"
on vercel.com. Framework preset: **Other**. No build command, output dir: root.

## Known limitations — read this
1. **Stream availability is not guaranteed.** The 10 cameras marked
   `verified: true` in `cameras.js` use IDs taken verbatim from the source
   dashboard. The rest follow the same public naming scheme but were not
   confirmed against the live Bali Tower index — some may 404. The viewer
   always shows an "open at source" escape hatch.
2. **Bali Tower may block iframing or change URLs at any time.** If embeds go
   blank, switch the viewer to the HLS URL
   (`/{id}/tracks-v1/mono.m3u8`) with hls.js, or open feeds in a new tab.
3. **Coordinates are kelurahan-level approximations**, not surveyed camera
   positions.
4. **Full dataset:** export GeoJSON from the ArcGIS Hub item
   ("Dashboard CCTV Jakarta", National Government Solution Hub) and map its
   fields onto the object shape in `cameras.js` to load all cameras.

## File map
```
index.html    shell + semantic structure
styles.css    theme tokens, desktop grid, mobile bottom sheet
app.js        map, filters, list, viewer, sheet gestures
cameras.js    camera registry (edit/extend here)
vendor/       Leaflet 1.9.4 (vendored, no CDN dependency)
```

## Status checking (v2)
- `/api/status` (Vercel serverless function) probes each camera's HLS manifest
  server-side and returns `up`/`down`. Browser CORS makes a pure client-side
  probe unreliable, which is why this requires the Vercel deployment (or
  `vercel dev` locally). On a plain static server the UI degrades gracefully:
  statuses show as "unknown" with a note.
- Auto-checks on page load; "Periksa status" re-checks. CDN-cached 60s.
- "Status" here means: the HLS manifest responded with HTTP 2xx and valid
  `#EXTM3U` content within 2.5s. A camera can pass this check and still show
  a frozen frame — manifest reachability is a proxy, not ground truth.
- New UI: AKTIF/DOWN KPIs in the header, status filter chips, sort by
  name / status / wilayah, green-red-grey dots in the list and on the map.
