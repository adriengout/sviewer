# Superset plugin — design decisions

Decisions still in force for the sViewer Superset chart plugin (`sviewer_map`).
Code comments cite them by id (e.g. "(O3)", "(D3)", "(M5)"). Full history and
rationale: the plugin's side repo, tag `superset-v0.2.0-final` (`PLAN-evo.md`
there is not versioned; this file is the extract that matters for development).

## §2b Keep options open (architecture)

- **Layers.** `src/core/` pure TS (no React, no Superset import): features,
  colours, legend model, labels, draw order, query columns — most tests target it.
  `src/superset/` thin adapter, the only place importing `@superset-ui/*`.
  `src/chart/` React component (iframe, legend, banners). `src/i18n/` fr/en/es/de.
- **Entries.** `src/entries/dynamic.ts`: UMD bundle for `DYNAMIC_PLUGINS`
  (Superset 4.x–5.x), registers itself as `sviewer_map`. `src/entries/package.ts`:
  ESM package for built-in integration (Superset 6.x), exports the plugin class
  and never self-registers. One source, thin entries.
- **sViewer location.** Resolver chain: chart `sviewer_url`, else each candidate
  in order (relative URLs allowed), probed once with
  `HEAD <url>/ext/superset/extension.js`, else a clear "set the URL" message.
  No hard-coded public instance.
- **Version skew.** `sv:ready` carries `{ protocol, capabilities[] }` from
  `extension.js` (`PROTOCOL.md`); the plugin degrades when a capability is
  missing. Plugin and sViewer can ship independently.
- **Superset API drift** touches the `superset/` adapter only.

## §2c Native Superset 6.x guarantee

| # | Requirement |
|---|---|
| N1 | `entries/package.ts` exports the plugin class only, no `.register()` side effect |
| N2 | Compiled ESM + `.d.ts`; React, `@superset-ui/core`, `@superset-ui/chart-controls` are peer deps, never bundled |
| N3 | Peer ranges match what Superset 6.x ships |
| N4 | Only public `@superset-ui/*` exports, all through the `superset/` adapter |
| N5 | Same `viz_type` key `sviewer_map` in both entries: charts open unchanged dynamic → built-in |
| N6 | Gallery metadata complete (name, description, thumbnail, category, tags) |

- **V1 compile-in check** (`dev/v1-compile-in.sh`): the packed plugin compiles
  into Superset 6.1 `superset-frontend` (`MainPreset` registration). Repeat on
  each Superset minor version claimed.
- **U1 parity** (`npm run test:parity`): dynamic bundle and ESM package give the
  same `buildQuery` / `transformProps` output. One commit, one version for both.

## Deviations from evo (kept)

The plugin merged the "evo" fork (`sviewer_map_evo`, by mgtlbn). Where it differs:

| # | Decision |
|---|---|
| D2 | Hidden popup copies named `_sv_h_<col>` (`_` prefix is sViewer's), only for columns needed (cross-filter) |
| D3 | Raw rows, no GROUP BY (`metrics` undefined): identical rows never merge. Optional id column; GeoJSON `id` only when unique |
| D4 | `label_template` (`{{column}}`) replaces `label_col` |
| D6 | Category colours stored as JSON only; typed `value:colour` text is parsed and stored as JSON |
| D7 | Legend placed clear of sViewer's scale line |
| D8 | Legend: `role="group"` + name, i18n, contrast checked |
| D9 | All categories may be unchecked only when sViewer has capability `clear-on-empty` |
| D10 | Colour swatches: accessible names, visible focus |
| D14 | Palettes inline with attribution (Tableau 10 via d3 ISC, ColorBrewer Apache-2.0, Viridis CC0) |

## Open decisions, settled

| # | Decision |
|---|---|
| O1 | i18n mandatory: fr/en/es/de, chosen from the Superset locale, no hard-coded UI string |
| O2 | Random sample = `ORDER BY RANDOM()`, documented as PostgreSQL (also SQLite, DuckDB, Trino) |
| O3 | Cross-filter on the 2nd click of the same feature (as evo); after the 1st click a short message says what the 2nd does |

## Deferred

| # | Question |
|---|---|
| X1 | Delivery channel for the ESM package (release tarball, npm, vendored) |
| X2 | Default sViewer candidates (same origin only today; no public fallback) |
| X3 | sViewer hosting guidance for operators |
| X4 | Integration into the geOrchestra Superset 6 image (`MainPreset`, ≤ 3-line diff) |

## Setting names

Control names and injected feature properties are listed in `src/superset/controlPanel.ts`
and `src/core/settings.ts`. Saved charts store them: a rename needs every saved
chart updated (today: one dashboard, four charts, all under our control).

## Milestones (as cited in comments)

| Id | Content |
|---|---|
| M0 | Layers, entries, tests, i18n, `sv:ready` capabilities, V1 |
| M0.5 | sViewer resolver, relative URLs, `createPlugin` options |
| M1 | Data: unique rows, random sample, popup fields, label template |
| M2 | Colours: single / category / gradient, picker, dashboard `label_colors`, palettes |
| M3 | Legend: show, check boxes, title; empty FeatureCollection clears the map |
| M4 | Legend groups, group order, hidden at open, reorder, PNG export |
| M5 | Display: draw order, labels toggle, fill / outline, zoom column, empty-map reasons, row-limit banner, print |
| M6 | Cross-filter from the map, map filters itself, banner to clear |
| M7 | Migration of evo / 0.1 charts (tool kept in the side repo) |
