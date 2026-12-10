# sViewer ↔ Superset plugin protocol

The Superset chart plugin (`superset-plugin-chart-sviewer`, separate repository) shows
sViewer in an iframe with `?ext=superset`. This extension (`extension.js`) and the plugin
talk through `window.postMessage`. This file is the contract between them: the plugin and
sViewer are released separately, so either side may be older than the other.

## Messages

Every message is an object with a string `type`.

### `sv:ready` — iframe → parent

Sent once the map is ready.

```js
{ type: 'sv:ready', protocol: 1, capabilities: [] }
```

| Field | Meaning |
|---|---|
| `protocol` | Protocol version. Changes only on a breaking change. |
| `capabilities` | Names of optional features this sViewer supports (see below). |

sViewer core also sends an `sv:ready` to any parent frame, carrying `hardConfig`. The
plugin treats both as "ready"; only the extension's message carries `protocol`.

A message without `protocol` comes from a sViewer older than protocol 1: the plugin
treats it as protocol 0 with no capabilities.

### `sv:geojson` — parent → iframe

```js
{ type: 'sv:geojson', data: FeatureCollection, autoZoom: boolean }
```

Replaces the displayed features; an empty FeatureCollection clears them (capability
`clear-on-empty`). Accepted only from the parent window. Buffered until the
map is ready.

`autoZoom`: `true` fits the map to the features on every update; `false` only on the first
non-empty update.

Feature properties sViewer reads for styling: `_sv_color` (CSS color), `_sv_radius`
(pixels), `_label` (text).

### `sv:click` — iframe → parent

```js
{ type: 'sv:click', properties: { ... } }
```

Sent when the user clicks a feature. Only string, number, boolean and null values are kept.
Sent only to the origin of the first message received from the parent.

## Capabilities

| Name | Since | Meaning |
|---|---|---|
| `clear-on-empty` | sViewer > 0.20.0 | An `sv:geojson` with no feature clears the displayed features. Without it, sViewer keeps the previous ones, so the plugin never lets the user hide every legend category. |

Rules:

- A new optional feature adds a capability name; the plugin uses the feature only when
  the name is present.
- Names are permanent: never rename or reuse one.
- `protocol` changes only when an existing message changes incompatibly.
