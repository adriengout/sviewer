/**
 * @jest-environment node
 *
 * Migration CLI (M7) against a fake Superset REST API.
 */

import { parseArgs, run } from '../../migrate/cli';
import { ApiChart, diff, planChart, report } from '../../migrate/plan';
import { rison, Fetch } from '../../migrate/superset';

interface Call { method: string; url: string; headers: Record<string, string>; body?: unknown }

const EVO = { slice_name: 'Zonages', viz_type: 'sviewer_map_evo', params: JSON.stringify({ geom_col: 'g', ramp_palette: 'viridis', legend_color_label: 'Type' }), owners: [{ first_name: 'Ana', last_name: 'B' }] };
const V01 = { slice_name: 'Old', viz_type: 'sviewer_map', params: JSON.stringify({ geom_col: 'g', label_col: 'name' }) };
const NEW = { slice_name: 'New', viz_type: 'sviewer_map', params: JSON.stringify({ geom_col: 'g', show_legend: true, label_template: '' }) };

/** A fake Superset: charts by id and type, CSRF, export, PUT. */
function fakeSuperset(charts: Record<number, Omit<ApiChart, 'id'>>, opts: { failPut?: number } = {}) {
  const calls: Call[] = [];
  const res = (status: number, body: unknown, extra: Record<string, string> = {}) => ({
    ok: status < 400, status,
    headers: { get: (n: string) => extra[n.toLowerCase()] ?? null },
    json: async () => body, text: async () => JSON.stringify(body),
    arrayBuffer: async () => new TextEncoder().encode('ZIP').buffer as ArrayBuffer,
  });
  const fetch: Fetch = async (url, init = {}) => {
    const u = new URL(url);
    const call: Call = { method: init.method || 'GET', url: u.pathname + decodeURIComponent(u.search), headers: init.headers || {} };
    if (init.body) call.body = JSON.parse(init.body);
    calls.push(call);
    if (u.pathname === '/superset/api/v1/chart/') {
      const q = decodeURIComponent(u.searchParams.get('q') || '');
      const type = /value:([\w]+)/.exec(q)![1];
      return res(200, { result: Object.entries(charts).filter(([, c]) => c.viz_type === type).map(([id]) => ({ id: Number(id) })) });
    }
    if (u.pathname === '/superset/api/v1/security/csrf_token/') return res(200, { result: 'tok' }, { 'set-cookie': 'session=s2; Path=/; HttpOnly' });
    if (u.pathname === '/superset/api/v1/chart/export/') return res(200, {});
    const m = /\/api\/v1\/chart\/(\d+)$/.exec(u.pathname);
    if (m && call.method === 'GET') return charts[Number(m[1])] ? res(200, { result: charts[Number(m[1])] }) : res(404, {});
    if (m && call.method === 'PUT') return Number(m[1]) === opts.failPut ? res(403, { message: 'Forbidden' }) : res(200, {});
    return res(404, {});
  };
  return { fetch, calls };
}

function deps(fetch: Fetch, env: Record<string, string> = { SUPERSET_COOKIE: 'JSESSIONID=j1; session=s1' }) {
  const out: string[] = [];
  const files: Record<string, string> = {};
  return { out, files, d: { fetch, env, log: (l: string) => { out.push(l); }, writeFile: (p: string, b: Buffer) => { files[p] = b.toString(); } } };
}

const URL_ = ['--url', 'https://h.example/superset/'];

describe('plan', () => {
  test('evo chart: rules, changes, update with reset query context', () => {
    const p = planChart({ id: 1, ...EVO });
    expect(p.applied).toEqual(expect.arrayContaining(['viz-type', 'ramp-palette', 'legend-title']));
    expect(p.changes.find(c => c.key === 'viz_type')).toEqual({ key: 'viz_type', before: 'sviewer_map_evo', after: 'sviewer_map' });
    expect(p.update!.viz_type).toBe('sviewer_map');
    expect(p.update!.query_context).toBeNull();
    expect(JSON.parse(p.update!.params)).toMatchObject({ color_ramp_palette: 'viridis', legend_title: 'Type', sviewer_migrated_from: 'sviewer_map_evo' });
    expect(p.owners).toEqual(['Ana B']);
  });

  test('chart saved by this plugin: unchanged, nothing to write', () => {
    expect(planChart({ id: 3, ...NEW })).toMatchObject({ applied: [], update: null });
  });

  test('migrated once: unchanged the second time (idempotent)', () => {
    const once = planChart({ id: 1, ...EVO });
    expect(planChart({ id: 1, slice_name: 'x', viz_type: once.update!.viz_type, params: once.update!.params }).update).toBeNull();
  });

  test('unreadable params: skipped with the reason', () => {
    expect(planChart({ id: 9, slice_name: 'x', viz_type: 'sviewer_map_evo', params: '{bad' }).error).toMatch(/params unreadable/);
    expect(planChart({ id: 9, slice_name: 'x', viz_type: 'sviewer_map_evo', params: '[1]' }).error).toMatch(/not an object/);
  });

  test('diff and report', () => {
    expect(diff({ a: 1, b: 2 }, { b: 3, c: 4 })).toEqual([
      { key: 'a', before: 1, after: undefined }, { key: 'b', before: 2, after: 3 }, { key: 'c', before: undefined, after: 4 }]);
    const text = report([planChart({ id: 1, ...EVO }), planChart({ id: 3, ...NEW })]);
    expect(text).toMatch('#1 "Zonages" (sviewer_map_evo) owners: Ana B');
    expect(text).toMatch('viz_type: "sviewer_map_evo" -> "sviewer_map"');
    expect(text).toMatch('#3 "New" (sviewer_map) owners: -\n  unchanged');
    expect(text).toMatch('2 chart(s), 1 to migrate, 0 skipped.');
  });
});

describe('arguments', () => {
  test('dry run by default; backup name from the date', () => {
    expect(parseArgs(URL_, new Date('2026-12-10T10:00:00Z'))).toEqual({
      url: 'https://h.example/superset/', apply: false, all: false, only: null, backup: 'sviewer-charts-backup-2026-12-10T10-00-00-000Z.zip',
    });
  });
  test.each([
    [[], /--url/],
    [[...URL_, '--apply'], /--only <ids> or --all/],
    [[...URL_, '--apply', '--all', '--only', '1'], /exclude/],
    [[...URL_, '--only', 'a'], /chart ids/],
    [[...URL_, '--only'], /needs a value/],
    [[...URL_, '--force'], /unknown option/],
  ])('%j refused', (argv, msg) => {
    expect(() => parseArgs(argv as string[])).toThrow(msg as RegExp);
  });
  test('rison', () => {
    expect(rison({ filters: [{ col: 'viz_type', opr: 'eq', value: 'sviewer_map' }], page: 0 })).toBe('(filters:!((col:viz_type,opr:eq,value:sviewer_map)),page:0)');
    expect(rison([1, 2])).toBe('!(1,2)');
    expect(rison("it's !")).toBe("'it!'s !!'");
  });
});

describe('run', () => {
  const charts = { 1: EVO, 2: V01, 3: NEW };

  test('no credentials: refused, nothing called', async () => {
    const { fetch, calls } = fakeSuperset(charts);
    const { d, out } = deps(fetch, {});
    expect(await run(URL_, d)).toBe(1);
    expect(out[0]).toMatch('No credentials');
    expect(calls).toHaveLength(0);
  });

  test('dry run: lists every sViewer chart, writes nothing', async () => {
    const { fetch, calls } = fakeSuperset(charts);
    const { d, out, files } = deps(fetch);
    expect(await run(URL_, d)).toBe(0);
    expect(out.join('\n')).toMatch('3 chart(s), 2 to migrate, 0 skipped.');
    expect(calls.every(c => c.method === 'GET')).toBe(true);
    expect(calls[0].headers.Cookie).toBe('JSESSIONID=j1; session=s1');
    expect(Object.keys(files)).toHaveLength(0);
  });

  test('apply --only: backup first, then PUT with CSRF and the session cookie the server set', async () => {
    const { fetch, calls } = fakeSuperset(charts);
    const { d, out, files } = deps(fetch);
    expect(await run([...URL_, '--apply', '--only', '1,3', '--backup', 'b.zip'], d)).toBe(0);
    expect(files['b.zip']).toBe('ZIP');
    const exportAt = calls.findIndex(c => c.url.includes('/chart/export/'));
    const puts = calls.filter(c => c.method === 'PUT');
    expect(calls[exportAt].url).toMatch('q=!(1)');
    expect(calls.indexOf(puts[0])).toBeGreaterThan(exportAt);
    expect(puts.map(p => p.url)).toEqual(['/superset/api/v1/chart/1']);
    expect(puts[0].headers['X-CSRFToken']).toBe('tok');
    expect(puts[0].headers.Cookie).toBe('JSESSIONID=j1; session=s2');
    expect(puts[0].headers.Referer).toBe('https://h.example/superset/');
    expect((puts[0].body as { viz_type: string }).viz_type).toBe('sviewer_map');
    expect(out.join('\n')).toMatch('1 chart(s) migrated');
  });

  test('--only with a chart that is not an sViewer chart: refused before anything', async () => {
    const { fetch, calls } = fakeSuperset(charts);
    const { d, out } = deps(fetch);
    expect(await run([...URL_, '--apply', '--only', '1,99'], d)).toBe(1);
    expect(out[0]).toMatch('Not sViewer charts (or not visible to you): 99');
    expect(calls.some(c => c.method === 'PUT')).toBe(false);
  });

  test('apply --all stops at the first failure and points to the backup', async () => {
    const { fetch, calls } = fakeSuperset(charts, { failPut: 1 });
    const { d, out } = deps(fetch, { SUPERSET_TOKEN: 't' });
    expect(await run([...URL_, '--apply', '--all', '--backup', 'b.zip'], d)).toBe(1);
    expect(calls.filter(c => c.method === 'PUT')).toHaveLength(1);
    expect(calls[0].headers.Authorization).toBe('Bearer t');
    expect(out.join('\n')).toMatch(/#1 FAILED: PUT \/api\/v1\/chart\/1: HTTP 403[\s\S]*restore from b.zip/);
  });

  test('API error while reading: reported, exit 1', async () => {
    const fetch: Fetch = async () => ({ ok: false, status: 401, headers: { get: () => null }, json: async () => ({}), text: async () => 'login', arrayBuffer: async () => new ArrayBuffer(0) });
    const { d, out } = deps(fetch);
    expect(await run(URL_, d)).toBe(1);
    expect(out[0]).toMatch('HTTP 401');
  });
});
