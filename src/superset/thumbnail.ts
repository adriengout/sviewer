/**
 * Chart gallery thumbnail: an inline SVG data URI, so both builds (dynamic
 * bundle and package) carry it without an asset loader or an extra request.
 * Superset's default CSP allows data: images (img-src).
 *
 * Drawing: a map with a zone, a river and points coloured by category, plus
 * a small legend card. Square, as the gallery shows thumbnails.
 */

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<rect width="120" height="120" fill="#eef2ec"/>
<path d="M0 84 C24 74 38 96 62 82 S100 62 120 70" fill="none" stroke="#9cc3e6" stroke-width="6"/>
<path d="M14 18 L58 12 L66 46 L40 62 L10 50 Z" fill="#59a14f" fill-opacity=".25" stroke="#59a14f" stroke-width="2"/>
<g stroke="#ffffff" stroke-width="1.5">
<circle cx="28" cy="34" r="5" fill="#4e79a7"/>
<circle cx="46" cy="28" r="5" fill="#f28e2b"/>
<circle cx="40" cy="96" r="5" fill="#4e79a7"/>
<circle cx="84" cy="96" r="5" fill="#e15759"/>
<circle cx="96" cy="50" r="5" fill="#f28e2b"/>
<circle cx="72" cy="58" r="5" fill="#e15759"/>
</g>
<rect x="78" y="8" width="36" height="32" rx="3" fill="#ffffff" stroke="#c8ccd0"/>
<g fill="#5f6b76"><rect x="92" y="14" width="18" height="3"/><rect x="92" y="22" width="14" height="3"/><rect x="92" y="30" width="16" height="3"/></g>
<circle cx="85" cy="15.5" r="3" fill="#4e79a7"/>
<circle cx="85" cy="23.5" r="3" fill="#f28e2b"/>
<circle cx="85" cy="31.5" r="3" fill="#e15759"/>
</svg>`;

export const THUMBNAIL = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(SVG)}`;
