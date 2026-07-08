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

Load extension entry points as `type="module"` scripts. This enables:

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

## Core changes required (this branch)

### 1. `loadResource(url, 'js', {module: true})` — `embed.js`

Add an optional third argument to `loadResource`. When `opts.module` is true,
set `script.type = 'module'` instead of `script.defer = true` (module scripts
are always deferred by the browser).

```javascript
function loadResource(url, type, opts) {
    return new Promise(function(resolve, reject) {
        // …css unchanged…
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

### 2. Extension script injection uses `{module: true}` — `embed.js`

Both the boot-time extension loader and `loadExtension()` pass `{module: true}`
when injecting `extension.js`:

```javascript
// boot path (line ~403):
return loadResource(baseUrl + 'ext/' + name + '/extension.js', 'js', { module: true });

// loadExtension() path (line ~592):
return loadResource(extBase + 'extension.js', 'js', { module: true });
```

### 3. `extensionBase()` registry — `embed.js`

`type="module"` scripts run asynchronously, so `document.currentScript` is
`null` by the time the extension's top-level code executes. `extensionBase()`
currently relies on `currentScript.src`.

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

The old zero-argument form continues to work for non-module extensions via the
`currentScript` fallback — **no changes required in existing extensions** that
don't split files.

## Extension author contract

Extensions that want to use `import`:

1. Entry point is still `extension.js` — sViewer loads nothing else directly.
2. Sub-files live alongside `extension.js` in the same directory.
3. Import paths must be relative (`'./tide-gps.js'`, not absolute).
4. Call `SViewer.extensionBase('myextid')` passing the extension id as argument.
5. No other changes — the extension API (`SViewer.onMapReady`, `SViewer.panel`,
   etc.) is identical.

Extensions that do **not** split files need **zero changes**. The `type="module"`
attribute on the injected `<script>` is transparent to the extension code itself.

## Behaviour differences under `type="module"`

| Behaviour | Classic `<script defer>` | `<script type="module">` |
|---|---|---|
| Execution order | After DOM, in injection order | After DOM, in injection order |
| Strict mode | Opt-in | Always on |
| `document.currentScript` | Available | **null** (handled by registry) |
| Duplicate loads | Re-executes | **Deduplicated by browser** |
| CORS requirement | No | Yes (same-origin: no issue) |
| `import.meta.url` | N/A | Available (alternative to extensionBase) |

The duplicate-load dedup is a free bonus — calling `loadExtension('tide')` twice
concurrently already has application-level dedup (`_pendingExts`), but the
browser now also silently no-ops the second `<script type="module">` injection.

## Timing note for embed mode

`type="module"` scripts are always deferred — they run after the document is
parsed, same as `defer`. sViewer extensions already rely on `SViewer.onMapReady`
for all map setup, so the timing change has no practical effect. Tested: embed
mode, direct URL mode.

## Migration path

1. **This branch** (`feat/es-modules`): implement the 3 core changes above in
   `embed.js`. No extension changes. All existing extensions continue to work.
2. **Merge to master.**
3. **Per-extension** (tide first): update `extensionBase('tide')` call, split
   file using `import/export`.

## Files changed in this branch

- `js/embed.js` — `loadResource`, `extensionBase`, boot loader, `loadExtension`
- `js/sviewer.js` — none (extensionBase is defined in embed.js)
- `static/js/embed.min.js` — regenerated via `npm run minify`
