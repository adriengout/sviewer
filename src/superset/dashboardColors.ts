/**
 * Superset adapter: the dashboard's `label_colors` (Edit → Properties →
 * Advanced, JSON metadata), and only those: Superset's shared colour
 * namespace also holds colours other charts gave their labels, which must
 * not leak into the map. Same as evo.
 */

import { SupersetClient } from '@superset-ui/core';

const cache = new Map<string, Promise<Map<string, string>>>();

/** Dashboard id or slug from the page URL; null outside a dashboard (e.g. Explore). */
export function dashboardIdFromUrl(pathname = window.location.pathname): string | null {
  const m = pathname.match(/\/dashboard\/([^/]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

/** One request per dashboard and page; no access or bad metadata = no colours. */
export function loadDashboardLabelColors(id: string): Promise<Map<string, string>> {
  let p = cache.get(id);
  if (!p) {
    p = SupersetClient.get({ endpoint: `/api/v1/dashboard/${encodeURIComponent(id)}` })
      .then(({ json }) => {
        const raw = (json as { result?: { json_metadata?: string } })?.result?.json_metadata;
        const colors = ((raw ? JSON.parse(raw) : {})?.label_colors || {}) as Record<string, unknown>;
        const out = new Map<string, string>();
        Object.entries(colors).forEach(([label, color]) => {
          if (typeof color === 'string' && color) out.set(label.trim(), color);
        });
        return out;
      })
      .catch(() => new Map<string, string>());
    cache.set(id, p);
  }
  return p;
}

const loaders = new Map<string, () => Promise<Map<string, string>>>();

/** A stable loader per dashboard (the chart reloads only when it changes). */
export function labelColorsLoader(id: string): () => Promise<Map<string, string>> {
  let l = loaders.get(id);
  if (!l) {
    l = () => loadDashboardLabelColors(id);
    loaders.set(id, l);
  }
  return l;
}
