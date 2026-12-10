/**
 * sViewer URL handling: the chart's "sViewer URL" setting accepts a bare base
 * URL or a full sViewer share URL, absolute or relative to the Superset page.
 * Share URL parameters pass through
 * untouched; the plugin only enforces `ext` (adds `superset`) and `title`.
 *
 * Pure: no React, no Superset import.
 */

import { isUsableUrl } from './resolve';

export interface ParsedSviewerUrl {
  /** origin + path, no query string */
  base: string;
  /** query string of a pasted share URL ('' for a bare URL) */
  params: string;
}

/**
 * @param raw      the chart setting: absolute or root-relative (e.g. /sviewer/) URL;
 *                 anything else is kept as is and later refused by buildIframeSrc
 * @param pageHref the page URL relative values resolve against
 */
export function parseSviewerUrl(raw: string, pageHref?: string): ParsedSviewerUrl {
  if (!raw) return { base: '', params: '' };
  if (!isUsableUrl(raw)) return { base: raw, params: '' };
  try {
    const u = new URL(raw, pageHref);
    return { base: `${u.origin}${u.pathname}`, params: u.searchParams.toString() };
  } catch {
    return { base: raw, params: '' };
  }
}

/**
 * iframe src for sViewer, or '' when the base URL is not http(s).
 *
 * @param base      from parseSviewerUrl
 * @param params    from parseSviewerUrl
 * @param sliceName chart name, shown as the sViewer title
 */
export function buildIframeSrc(base: string, params: string, sliceName: string): string {
  if (!base || !/^https?:\/\//i.test(base)) return '';
  const p = new URLSearchParams(params);
  const exts = (p.get('ext') || '').split(',').map(e => e.trim()).filter(Boolean);
  // superset: the bridge. print: sViewer's print button (as evo), since
  // Superset's own exports cannot capture a cross-origin iframe.
  ['superset', 'print'].forEach(e => { if (!exts.includes(e)) exts.push(e); });
  p.set('ext', exts.join(','));
  // Title always follows the Superset chart name
  if (sliceName) p.set('title', sliceName); else p.delete('title');
  return `${base.replace(/\/$/, '')}/?${p.toString()}`;
}

/** True when the share URL already shows WMS data (`layers=`), so an empty result is still a map. */
export function hasLayersParam(params: string): boolean {
  return !!new URLSearchParams(params).get('layers');
}
