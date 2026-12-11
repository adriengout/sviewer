/**
 * Which sViewer the chart shows (DECISIONS.md §2b, "sViewer location"):
 *   1. the chart's own "sViewer URL" setting, when set (no probe: the author chose it);
 *   2. otherwise each integrator candidate in order (relative URLs allowed),
 *      probed once with HEAD <base>ext/superset/extension.js; first hit wins;
 *   3. otherwise none: the chart asks for a URL.
 *
 * Probe results are cached per absolute base for the page's lifetime, so a
 * dashboard with many charts probes each candidate once.
 *
 * Pure apart from the injected probe: no React, no Superset import.
 */

export type Probe = (base: string) => Promise<boolean>;

export type Resolution =
  | { status: 'pending' }
  | { status: 'found'; base: string; source: 'chart' | 'auto' }
  | { status: 'none'; tried: string[] };

/**
 * Absolute http(s) base URL with a trailing '/', or '' when `url` is empty,
 * unparsable or not http(s). Root-relative URLs ('/sviewer/') resolve against
 * `pageHref`; other relative forms are refused (they would depend on the page).
 */
export function absoluteBase(url: string, pageHref: string): string {
  if (!isUsableUrl(url)) return '';
  try {
    const u = new URL(url, pageHref);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
    return `${u.origin}${u.pathname.replace(/\/?$/, '/')}`;
  } catch {
    return '';
  }
}

/** An absolute http(s) URL, or one relative to the server root ('/…'). */
export function isUsableUrl(url: string): boolean {
  return /^https?:\/\//i.test(url) || url.startsWith('/');
}

export interface SviewerResolver {
  /** Probe the candidates (cached) and return the first that answers. */
  find(candidates: string[]): Promise<Resolution>;
  /** What is known now, without waiting: 'pending' until find() has settled. */
  peek(candidates: string[]): Resolution;
}

export function createResolver(probe: Probe, pageHref: () => string): SviewerResolver {
  const probes = new Map<string, Promise<boolean>>();
  const known = new Map<string, boolean>();

  function bases(candidates: string[]): string[] {
    const out: string[] = [];
    for (const c of candidates) {
      const b = absoluteBase(c, pageHref());
      if (b && !out.includes(b)) out.push(b);
    }
    return out;
  }

  function probeOnce(base: string): Promise<boolean> {
    let p = probes.get(base);
    if (!p) {
      // Inside then(): a probe that throws synchronously also counts as absent
      p = Promise.resolve().then(() => probe(base)).catch(() => false).then(ok => {
        known.set(base, ok);
        return ok;
      });
      probes.set(base, p);
    }
    return p;
  }

  return {
    async find(candidates) {
      const tried = bases(candidates);
      for (const base of tried) {
        if (await probeOnce(base)) return { status: 'found', base, source: 'auto' };
      }
      return { status: 'none', tried };
    },
    peek(candidates) {
      const tried = bases(candidates);
      for (const base of tried) {
        if (!known.has(base)) return { status: 'pending' };
        if (known.get(base)) return { status: 'found', base, source: 'auto' };
      }
      return { status: 'none', tried };
    },
  };
}

/** File every sViewer with the Superset extension serves. */
export const PROBE_PATH = 'ext/superset/extension.js';

/**
 * Probe over fetch: HEAD on the extension file, answered with a JavaScript
 * content type (a single-page app answering 200 HTML for any path is not
 * an sViewer). Cross-origin candidates need CORS and the host page's
 * connect-src to allow them; otherwise they count as absent.
 */
export function fetchProbe(fetchFn: typeof fetch): Probe {
  return async base => {
    const r = await fetchFn(`${base}${PROBE_PATH}`, { method: 'HEAD', credentials: 'omit', cache: 'no-store' });
    return r.ok && /javascript|ecmascript/i.test(r.headers.get('content-type') || '');
  };
}
