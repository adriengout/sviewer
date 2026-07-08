# ES Modules for sViewer extensions

## Goal

Allow extension authors to split large extensions across multiple files using
native ES `import`/`export`, without a bundler, CDN, or tooling change.

## Problem

Today every extension is a single `extension.js` file — a self-contained IIFE.
Large extensions (tide: 4000 lines, sensors: 2000 lines) are hard to navigate
and maintain. The only escape valve is injecting additional `<script>` tags at
runtime, which requires careful load-order management and shares no syntax with
the module system the rest of the JS ecosystem uses.

## Solution

Extensions opt in to `type="module"` loading via their manifest. sViewer reads
`manifest.sviewer.module` and sets `script.type = "module"` only for those
extensions. All existing extensions continue to load as classic `defer` scripts
with zero changes.

```json
// ext/tide/manifest.json — opt in to module loading
{
  "sviewer": { "minVersion": "0.20.0", "module": true }
}
```

With module loading enabled the entry point can use `import`:

```javascript
// ext/tide/extension.js  (entry point, loaded by sViewer)
import { initGps }      from './tide-gps.js';
import { initTide }     from './tide-tides.js';
import { initOverlays } from './tide-overlays.js';
import { initUi }       from './tide-ui.js';
// …wire them together
```

Each sub-file uses standard `export` — no globals, no load-order ceremony,
IDE "go to definition" works across files.

## Core changes (this branch)

### 1. `loadResource(url, 'js', opts)` — `embed.js`

Optional third argument. When `opts.module` is true, sets `script.type = 'module'`
instead of `script.defer = true` (module scripts are implicitly deferred).

```javascript
function loadResource(url, type, opts) {
    return new Promise(function(resolve, reject) {
        } else if (type === 'js') {
            var script = document.createElement('script');
            script.src = url;
            if (opts && opts.module) {
                script.type = 'module';   // deferred implicitly
            } else {
                script.defer = true;
            }
            script.onload  = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        }
    });
}
```

### 2. Manifest-driven opt-in — `embed.js`

Both the boot-time loader and `loadExtension()` now fetch `manifest.json` and
read `manifest.sviewer.module` before injecting the script:

```javascript
// boot path — per extension:
fetch(extBase + 'manifest.json')
    .then(function(r) { return r.ok ? r.json() : null; })
    .catch(function() { return null; })
    .then(function(manifest) {
        var isModule = !!(manifest && manifest.sviewer && manifest.sviewer.module);
        return loadResource(extBase + 'extension.js', 'js', isModule ? { module: true } : undefined);
    })

// loadExtension() path — same logic, also reads minVersion:
var isModule = !!(sv && sv.module);
return loadResource(extBase + 'extension.js', 'js', isModule ? { module: true } : undefined);
```

Extensions without `"module": true` in their manifest load exactly as before.
The extra manifest fetch during boot is parallel and tiny (<1 KB JSON).

### 3. `extensionBase()` registry — `embed.js`

`type="module"` scripts run asynchronously, so `document.currentScript` is
`null` by the time the extension's top-level code executes. `extensionBase()`
relies on `currentScript.src` for classic scripts.

Fix: store the base URL in a per-extension registry before injecting the script,
expose it via a name-keyed lookup:

```javascript
var _extBases = {};   // name → base URL

// before injecting:
_extBases[name] = extBase;   // extBase = baseUrl + 'ext/' + name + '/'

// extensionBase() rewired:
extensionBase: function(name) {
    // name param: extension passes its own id (known statically).
    if (name && _extBases[name]) { return _extBases[name]; }
    // legacy fallback: currentScript still works for non-module scripts.
    var src = (document.currentScript && document.currentScript.src) || '';
    if (src) { return src.replace(/\/[^/]+\.js([?#].*)?$/, '/'); }
    console.warn('SViewer.extensionBase(): cannot determine base URL.');
    return baseUrl + 'ext/';
},
```

Extensions call it as:
```javascript
// Old (works for non-module, breaks for module):
var BASE = SViewer.extensionBase();

// New (works for both):
var BASE = SViewer.extensionBase('tide');
```

The zero-argument form continues to work for classic scripts via the
`currentScript` fallback — **no changes required in existing extensions**.

## i18n timing constraint for module extensions

**Important:** `type="module"` top-level code runs after the document is parsed
but may execute before `i18n.js` is available, depending on load order.

sViewer's boot chain: `ol.js` → `customConfig.js` → **extensions** → `i18n.js`
→ `sviewer.js` → map init → `onMapReady`.

Classic `defer` scripts execute in injection order, so extensions run before
`i18n.js`. Module extensions behave the same way. **Neither classic nor module
extensions can rely on i18n at top-level.** All i18n usage must be inside
`SViewer.onMapReady()` or callbacks fired after map init — which is already the
correct pattern for all extension code.

Extensions that do i18n outside `onMapReady` (wrong pattern in any mode) will
show raw keys. The fix is to move those calls inside `onMapReady`, not to
change the loading mode.

## Behaviour differences under `type="module"`

| Behaviour | Classic `<script defer>` | `<script type="module">` |
|---|---|---|
| Execution order | After DOM, in injection order | After DOM, in injection order |
| Strict mode | Opt-in | Always on |
| `document.currentScript` | Available | **null** (handled by registry) |
| Duplicate loads | Re-executes | **Deduplicated by browser** |
| CORS requirement | No | Yes (same-origin: no issue) |
| `import.meta.url` | N/A | Available (alternative to extensionBase) |

## Extension author contract

Extensions that want to use `import`:

1. Add `"module": true` to `manifest.json` under `sviewer`.
2. Entry point is still `extension.js` — sViewer loads nothing else directly.
3. Sub-files live alongside `extension.js` in the same directory.
4. Import paths must be relative (`'./tide-gps.js'`, not absolute).
5. Call `SViewer.extensionBase('myextid')` passing the extension id as argument.
6. No i18n at top level — same rule as always; use `onMapReady`.

Extensions that do **not** split files need **zero changes**.

## Migration path

1. **This branch** (`feat/es-modules`): implement the 3 core changes in `embed.js`.
   No extension changes. All existing extensions continue to work.
2. **Merge to master.**
3. **Per-extension** (tide first): add `"module": true` to manifest, update
   `extensionBase('tide')` call, split `extension.js` using `import/export`.

## Files changed in this branch

- `js/embed.js` — `loadResource`, `extensionBase`, boot loader, `loadExtension`
- `js/sviewer.js` — none (extensionBase is defined in embed.js)
- `static/js/embed.min.js` — regenerated via `npm run minify`
