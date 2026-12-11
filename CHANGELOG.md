# Changelog

## Unreleased

- `npm run upgrade-check`: records the sViewer charts before the Superset 5 to 6
  switch and checks them after (settings unchanged, no dynamic plugin entry
  left, CSP frame-src allows sViewer). docs/MIGRATION.md, step B.

## 0.2.0 — 2026-12-11

Merges the functions of the "evo" fork (sviewer_map_evo, by mgtlbn) into this
plugin, one source tree. Existing evo and 0.1 charts convert with
`npm run migrate` (README, "Migrer les graphiques existants").

### Data
- Raw rows, no GROUP BY: identical rows no longer merge (D3).
- Id column (hidden, feature id when unique), random sample, label template
  `{{column}}`, popup fields chosen and ordered with Superset's column picker.

### Colours
- Colour mode: fixed, by category (Tableau 10 + 2, "others" in grey), gradient
  with predefined palettes (Viridis, ColorBrewer).
- Per-category colours: a swatch per category, or typed `value:#code`.
- Dashboard `label_colors` apply to categories without a chart colour.

### Legend
- Bottom-left legend: categories with check boxes, or the gradient's range.
- Groups: a group column turns it into a tree with group check boxes; group
  order, entries hidden at open.
- The viewer reorders entries to change the draw order (drag, or keyboard).
- PNG download of the legend as displayed.

### Display
- Small features drawn on top; labels toggle; polygons filled, in outline
  only, or outline for some groups; zoom column; geometry controls by mode.
- Why the map is empty, row-limit banner; sViewer print button.
- Thumbnail in the chart gallery.

### Dashboard
- Cross-filter from the map: second click on a feature filters the dashboard;
  the map filters itself, a banner removes the filter. After the first click,
  a short message says what a second click does.

### Compatibility
- Needs sViewer with the superset extension; an sViewer announcing
  `clear-on-empty` lets the viewer hide every legend entry and clears the map
  when a filter leaves no row.
- Superset 4.x and 5.x (dynamic plugin), 6.x (built in).
- Accessibility: WCAG 2.1 AA (named controls, keyboard, contrast); all strings
  in fr, en, es, de.

## 0.1.0

First release: sViewer map with GeoJSON or lat/lon rows, size and colour
gradient, label column.
