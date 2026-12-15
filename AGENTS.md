# sViewer — Project Rules

Rules for anyone working on sViewer: human contributors and coding agents
(Claude Code, Codex, Cursor, Copilot…).

## Mission

Minimalist map viewer for small datasets. Tools: navigation, legend, query, search, sharing, embedding.

All feature/code/dependency decisions evaluated against these rules first.

## Quality Rules

- **Performance:** Fastest load. CDN forbidden.
- **Accessibility:** WCAG 2.1 AA mandatory. Derogation needs explicit written approval.
- **Code:** Readable source (no minification of main code). English comments only. No cookies except library-required. GPLv3-compatible deps only.

## Architecture

- No bundler. Deps loaded dynamically in sequence.
- Each resource (CSS, JS, font) independent + replaceable.
- **embed.js:** Dep loading + DOM creation.
- **sviewer.js:** Business logic only (zero DOM creation).
- **sviewer.css:** sViewer styles + Bootstrap/OL overrides (no global reset).

## Two Modes

- Mode Simple: Direct `index.html?param=val` URLs for sharing.
- Mode Embed: Integration via `embed.js` for third-party sites.

## URL Parameters

The URL is sViewer's persistence and handoff: a creator's full map state lives in
the query string, and that link is what the consumer opens. Naming rules keep core
and extension params from colliding now and in the future.

- **Core params** = bare known words: `x`, `y`, `z`, `ext`, `layers`, `geojson`,
  `title`, `md`, `theme`, `lang`, `opacity`, `lb`, `q`, `s`, `label`. This is a
  fixed, documented vocabulary.
- **Extension params MUST be namespaced with the extension's id**: `<extid>_<name>`
  (e.g. `sta`, `sta_station`, `sta_ds` for `sensors`). This guarantees no collision
  with core or with another extension, and makes a shared URL self-identifying.
- **Never use a leading `_` for URL params.** `_` is reserved for sViewer-injected
  **GeoJSON feature-property** names (`_sv_color`, `_sv_radius`, `_label`) — a *data*
  namespace marking sViewer-reserved fields, not a URL one. (Legacy `_format` /
  `_collat…` adapter params are grandfathered; new adapter params follow `<extid>_`.)
- **Param names are permanent.** A shared/bookmarked/embedded URL is forever — add an
  alias, never rename or remove a shipped param.

## Compatibility

- **All JS** (`js/sviewer.js`, `js/embed.js`, `static/js/i18n.js`, `ext/**/*.js`): ES2017 (`async/await`, arrow functions, `const/let`, template literals). No transpilation. IE11 not supported (dropped by OL10 and Bootstrap 5).
- Bootstrap 5 for UI.
- OpenLayers 10 for mapping — self-hosted custom build (`npm run build:ol`).

## CSS and DOM

- All sViewer classes prefixed `sv-` (prevents host page collisions).
- CSS scoping via `.sv-scope` container for embedded usage.
- Pure CSS only. Single stylesheet: `sviewer.css`.
- Flexbox layouts mandatory.

## Configuration

- Centralized in `local/customConfig.js` only.
- No hardcoded config in sViewer code (except sensible defaults).
- No `.env` or secrets — plain text, visible.

## OGC

- WMS 1.3.0 only.
- HTTPS mandatory.
- OGC services must support CORS.

## Projection

- **EPSG:3857 (Web Mercator) only.**

## i18n

- `static/js/i18n.js` stores all UI strings. Languages: fr (default), en, es, de.
- **100% coverage required:** All buttons, labels, messages, tooltips, placeholders translated for all 4 languages.
- DOM elements with `class="i18n"` and `data-i18n="key"` / `data-i18n-title="key"` / `data-i18n-placeholder="key"` auto-translated at runtime.
- Add string: (1) add key to i18n.js with all 4 variants, (2) add `class="i18n" data-i18n-title="key"` to HTML element.

## Terminology

- Never write "couche" / "couches" in docs (README, TECHNICAL, CHANGELOG,
  index.html) or code comments. Use "donnée", "données WMS", "donnée vectorielle"
  depending on context.

## Workflow

- After editing `js/sviewer.js`, `js/embed.js` or `css/sviewer.css`, run
  `npm run minify` — the minified bundles in `static/` are what gets served.
- OpenLayers custom build: edit `build/ol-custom-entry.js`, then `npm run build:ol`.
  Prefer bundling rarely-used OL modules inside the extension that needs them
  over adding them to the always-loaded build.

## Extension API

- Reference: `ext/EXT_API.md`
- Working example: `ext/sample/extension.js`
