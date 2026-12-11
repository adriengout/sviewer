/**
 * Minimal Superset REST API client for the migration (5.x, 6.x). Auth is
 * either a browser session cookie (works behind a security proxy such as
 * geOrchestra's: copy the Cookie header of a logged-in admin session) or a
 * bearer token. Writes always send a CSRF token, fetched first.
 *
 * fetch is injected: tested without a server.
 */

import { ApiChart } from './plan';

export type Fetch = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string })
  => Promise<{ ok: boolean; status: number; headers: { get(name: string): string | null; getSetCookie?(): string[] };
    json(): Promise<unknown>; text(): Promise<string>; arrayBuffer(): Promise<ArrayBuffer> }>;

export interface Auth { cookie?: string; token?: string }

/** Rison (Superset's `q=` format), only what the queries here need. */
export function rison(v: unknown): string {
  if (Array.isArray(v)) return `!(${v.map(rison).join(',')})`;
  if (v && typeof v === 'object') {
    return `(${Object.entries(v as Record<string, unknown>).map(([k, x]) => `${k}:${rison(x)}`).join(',')})`;
  }
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (v === null) return '!n';
  const s = String(v);
  return /^[A-Za-z_][\w.\-/~]*$/.test(s) ? s : `'${s.replace(/!/g, '!!').replace(/'/g, "!'")}'`;
}

export class Superset {
  private cookies = new Map<string, string>();
  private csrf = '';

  constructor(private base: string, private auth: Auth, private fetchImpl: Fetch) {
    this.base = base.replace(/\/+$/, '');
    (auth.cookie || '').split(';').map(c => c.trim()).filter(Boolean).forEach(c => {
      const i = c.indexOf('=');
      if (i > 0) this.cookies.set(c.slice(0, i), c.slice(i + 1));
    });
  }

  private headers(extra: Record<string, string> = {}): Record<string, string> {
    const h: Record<string, string> = { Accept: 'application/json', Referer: `${this.base}/`, ...extra };
    if (this.cookies.size) h.Cookie = [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
    if (this.auth.token) h.Authorization = `Bearer ${this.auth.token}`;
    if (this.csrf) h['X-CSRFToken'] = this.csrf;
    return h;
  }

  /** Keeps cookies the server sets (the CSRF token is tied to the session). */
  private remember(res: Awaited<ReturnType<Fetch>>) {
    const set = res.headers.getSetCookie ? res.headers.getSetCookie() : [res.headers.get('set-cookie') || ''].filter(Boolean);
    set.forEach(line => {
      const pair = line.split(';')[0];
      const i = pair.indexOf('=');
      if (i > 0) this.cookies.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
    });
  }

  private async call(path: string, init: { method?: string; body?: unknown } = {}) {
    const res = await this.fetchImpl(`${this.base}${path}`, {
      method: init.method || 'GET',
      headers: this.headers(init.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    this.remember(res);
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`${init.method || 'GET'} ${path}: HTTP ${res.status} ${text.slice(0, 300)}`);
    }
    return res;
  }

  /** Ids of the charts of these types (every page). */
  async chartIds(vizTypes: string[]): Promise<number[]> {
    const ids: number[] = [];
    for (const vizType of vizTypes) {
      for (let page = 0; ; page++) {
        const q = rison({ filters: [{ col: 'viz_type', opr: 'eq', value: vizType }], columns: ['id'], page, page_size: 100 });
        const body = await (await this.call(`/api/v1/chart/?q=${encodeURIComponent(q)}`)).json() as { result?: { id: number }[] };
        const found = (body.result || []).map(r => r.id);
        ids.push(...found);
        if (found.length < 100) break;
      }
    }
    return [...new Set(ids)].sort((a, b) => a - b);
  }

  async chart(id: number): Promise<ApiChart> {
    const body = await (await this.call(`/api/v1/chart/${id}`)).json() as { result: Omit<ApiChart, 'id'> };
    return { id, ...body.result };
  }

  /** Superset's own export (ZIP): re-import to restore. */
  async exportCharts(ids: number[]): Promise<Buffer> {
    const res = await this.call(`/api/v1/chart/export/?q=${encodeURIComponent(rison(ids))}`);
    return Buffer.from(await res.arrayBuffer());
  }

  /**
   * Dynamic plugin entries (GET /dynamic-plugins/api/read, what Superset's
   * front end loads). null: the DYNAMIC_PLUGINS flag is off (404).
   */
  async dynamicPlugins(): Promise<{ key: string; bundle_url: string }[] | null> {
    const res = await this.fetchImpl(`${this.base}/dynamic-plugins/api/read`, { headers: this.headers() });
    this.remember(res);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`GET /dynamic-plugins/api/read: HTTP ${res.status}`);
    const body = await res.json() as { result?: { key: string; bundle_url: string }[] };
    return body.result || [];
  }

  /** Content-Security-Policy of a page users open; null when none is sent. */
  async csp(path = '/superset/welcome/'): Promise<string | null> {
    const res = await this.fetchImpl(`${this.base}${path}`, { headers: this.headers({ Accept: 'text/html' }) });
    this.remember(res);
    if (!res.ok) throw new Error(`GET ${path}: HTTP ${res.status}`);
    return res.headers.get('content-security-policy');
  }

  async updateChart(id: number, update: Record<string, unknown>): Promise<void> {
    if (!this.csrf) {
      const body = await (await this.call('/api/v1/security/csrf_token/')).json() as { result?: string };
      this.csrf = body.result || '';
      if (!this.csrf) throw new Error('no CSRF token from /api/v1/security/csrf_token/');
    }
    await this.call(`/api/v1/chart/${id}`, { method: 'PUT', body: update });
  }
}
