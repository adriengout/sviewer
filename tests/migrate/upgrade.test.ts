/**
 * @jest-environment node
 *
 * Superset 5 -> 6 switch check (step B) against a fake Superset REST API.
 */

import { ApiChart } from '../../migrate/plan';
import { Fetch } from '../../migrate/superset';
import {
  compareCharts, frameAllowed, parseUpgradeArgs, readParams, runUpgrade, Snapshot, sviewerOrigins,
} from '../../migrate/upgrade';

const SELF = 'https://h.example';
const URL_ = ['--url', `${SELF}/superset/`];

type Charts = Record<number, Omit<ApiChart, 'id'>>;
interface World { charts: Charts; plugins?: { key: string; bundle_url: string }[] | null | 'error'; csp?: string | null }

function fakeSuperset(world: World) {
  const res = (status: number, body: unknown, headers: Record<string, string> = {}) => ({
    ok: status < 400, status,
    headers: { get: (n: string) => headers[n.toLowerCase()] ?? null },
    json: async () => body, text: async () => JSON.stringify(body),
    arrayBuffer: async () => new TextEncoder().encode('ZIP').buffer as ArrayBuffer,
  });
  const fetch: Fetch = async url => {
    const u = new URL(url);
    if (u.pathname === '/superset/api/v1/chart/') {
      const type = /value:([\w]+)/.exec(decodeURIComponent(u.searchParams.get('q') || ''))![1];
      return res(200, { result: Object.entries(world.charts).filter(([, c]) => c.viz_type === type).map(([id]) => ({ id: Number(id) })) });
    }
    if (u.pathname === '/superset/api/v1/chart/export/') return res(200, {});
    const m = /\/api\/v1\/chart\/(\d+)$/.exec(u.pathname);
    if (m) return world.charts[Number(m[1])] ? res(200, { result: world.charts[Number(m[1])] }) : res(404, {});
    if (u.pathname === '/superset/dynamic-plugins/api/read') {
      if (world.plugins === null) return res(404, 'Not found');
      if (world.plugins === 'error') return res(403, {});
      return res(200, { result: world.plugins || [] });
    }
    if (u.pathname === '/superset/superset/welcome/') return res(200, '', world.csp ? { 'content-security-policy': world.csp } : {});
    return res(404, {});
  };
  return fetch;
}

function deps(world: World, files: Record<string, string> = {}) {
  const out: string[] = [];
  return {
    out, files,
    d: {
      fetch: fakeSuperset(world),
      env: { SUPERSET_COOKIE: 'session=s1' },
      log: (l: string) => { out.push(l); },
      readFile: (p: string) => files[p],
      writeFile: (p: string, b: Buffer | string) => { files[p] = b.toString(); },
    },
  };
}

const chart = (params: Record<string, unknown>, viz_type = 'sviewer_map') =>
  ({ slice_name: `c-${String(params.n ?? '')}`, viz_type, params: JSON.stringify(params) });
const CSP = "default-src 'self'; frame-src 'self' https://maps.example; img-src 'self' data:";

describe('helpers', () => {
  test('args: command first, verify needs a snapshot, --sviewer keeps the origin', () => {
    expect(() => parseUpgradeArgs([...URL_])).toThrow('snapshot or verify');
    expect(() => parseUpgradeArgs(['verify', ...URL_])).toThrow('--snapshot');
    expect(() => parseUpgradeArgs(['snapshot', ...URL_, '--snapshot', 'x'])).toThrow('unknown option');
    expect(parseUpgradeArgs(['verify', ...URL_, '--snapshot', 's.json', '--sviewer', 'https://m.example/sviewer/']).sviewer).toEqual(['https://m.example']);
    expect(parseUpgradeArgs(['snapshot', ...URL_], new Date('2026-12-11T10:00:00Z')).out).toBe('sviewer-upgrade-snapshot-2026-12-11T10-00-00-000Z.json');
  });

  test('params: object or null', () => {
    expect(readParams('{"a":1}')).toEqual({ a: 1 });
    expect(readParams(null)).toEqual({});
    expect(readParams('[1]')).toBeNull();
    expect(readParams('{')).toBeNull();
  });

  test('sViewer origins: absolute URL origin; relative, empty or broken = Superset', () => {
    const c = (sviewer_url?: unknown) => ({ id: 1, name: '', vizType: 'sviewer_map', params: { sviewer_url } });
    expect(sviewerOrigins([c('https://maps.example/sviewer/?x=1'), c('/sviewer/'), c(''), c(undefined), c('https://maps.example/other/')], `${SELF}/superset`))
      .toEqual(['https://h.example', 'https://maps.example']);
  });

  test.each([
    [null, 'https://any.example', true],
    ["img-src 'self'", 'https://any.example', true],
    [CSP, 'https://maps.example', true],
    [CSP, SELF, true],
    [CSP, 'https://evil.example', false],
    ["frame-src 'self'", 'https://maps.example', false],
    ["default-src 'self' https://maps.example", 'https://maps.example', true],
    ["frame-src https://*.example", 'https://maps.example', true],
    ["frame-src https://*.example", 'https://example', false],
    ["frame-src https:", 'https://maps.example', true],
    ["frame-src *", 'https://maps.example', true],
    ["frame-src maps.example", 'https://maps.example', true],
    ["frame-src https://maps.example:8443", 'https://maps.example', false],
    ["frame-src https://maps.example:*", 'https://maps.example:8443', true],
    ["frame-src http://maps.example", 'https://maps.example', false],
    ["frame-src 'none'", SELF, false],
  ])('frame-src: %s lets frame %s -> %s', (csp, origin, ok) => {
    expect(frameAllowed(csp, origin, SELF)).toBe(ok);
  });

  test('compare: missing, type, settings; same = nothing', () => {
    const b = [
      { id: 1, name: 'a', vizType: 'sviewer_map', params: { x: 1 } },
      { id: 2, name: 'b', vizType: 'sviewer_map', params: { x: 1 } },
      { id: 3, name: 'c', vizType: 'sviewer_map', params: { x: 1 } },
      { id: 4, name: 'd', vizType: 'sviewer_map', params: { x: 1 } },
    ];
    const a = [
      { ...b[1], vizType: 'table' },
      { ...b[2], params: { x: 2, y: 1 } },
      b[3],
    ];
    expect(compareCharts(b, a)).toEqual([
      { id: 1, name: 'a', problem: 'missing' },
      { id: 2, name: 'b', problem: 'type', vizType: 'table' },
      { id: 3, name: 'c', problem: 'settings', changes: [{ key: 'x', before: 1, after: 2 }, { key: 'y', before: undefined, after: 1 }] },
    ]);
  });
});

describe('snapshot', () => {
  test('records charts and plugin entries, exports them; warns on evo charts left', async () => {
    const { d, out, files } = deps({
      charts: { 1: chart({ n: 1, sviewer_url: 'https://maps.example/sviewer/' }), 2: chart({ n: 2 }, 'sviewer_map_evo') },
      plugins: [{ key: 'sviewer_map', bundle_url: 'https://maps.example/b.js' }, { key: 'other', bundle_url: 'x' }],
    });
    expect(await runUpgrade(['snapshot', ...URL_, '--out', 's.json'], d)).toBe(0);
    const snap = JSON.parse(files['s.json']) as Snapshot;
    expect(snap.charts.map(c => [c.id, c.vizType])).toEqual([[1, 'sviewer_map'], [2, 'sviewer_map_evo']]);
    expect(snap.dynamicPlugins).toHaveLength(2);
    expect(files['s.zip']).toBe('ZIP');
    expect(out.join('\n')).toMatch('Dynamic plugins: sviewer_map -> https://maps.example/b.js');
    expect(out.join('\n')).toMatch('WARN 1 evo chart(s) left (#2)');
  });

  test('no credentials: refuses', async () => {
    const { d, out } = deps({ charts: {} });
    expect(await runUpgrade(['snapshot', ...URL_], { ...d, env: {} })).toBe(1);
    expect(out[0]).toMatch('No credentials');
  });
});

describe('verify', () => {
  const before: Charts = { 1: chart({ n: 1, sviewer_url: 'https://maps.example/sviewer/' }), 2: chart({ n: 2, sviewer_url: '' }) };
  const snapshotOf = async (charts: Charts) => {
    const s = deps({ charts, plugins: [{ key: 'sviewer_map', bundle_url: 'b' }] });
    await runUpgrade(['snapshot', ...URL_, '--out', 's.json'], s.d);
    return s.files;
  };

  test('clean switch: all checks pass', async () => {
    const files = await snapshotOf(before);
    const { d, out } = deps({ charts: before, plugins: null, csp: CSP }, files);
    expect(await runUpgrade(['verify', ...URL_, '--snapshot', 's.json'], d)).toBe(0);
    expect(out).toEqual([
      'OK  U2 2 chart(s) unchanged',
      'OK  U3 no dynamic sViewer plugin entry (DYNAMIC_PLUGINS off)',
      'OK  U5 frame-src allows https://h.example, https://maps.example',
      'All checks passed. Now open one sViewer chart per dashboard (runbook step 6).',
    ]);
  });

  test('settings rewritten, entry left, frame-src reset, evo chart: each reported, exit 1', async () => {
    const files = await snapshotOf(before);
    const after: Charts = { 1: before[1], 2: chart({ n: 2, sviewer_url: '', added_by_upgrade: true }), 3: chart({ n: 3 }, 'sviewer_map_evo') };
    const { d, out } = deps({ charts: after, plugins: [{ key: 'sviewer_map', bundle_url: 'b' }], csp: "frame-src 'self'" }, files);
    expect(await runUpgrade(['verify', ...URL_, '--snapshot', 's.json', '--sviewer', 'https://other.example/sv/'], d)).toBe(1);
    const text = out.join('\n');
    expect(text).toMatch('FAIL #2 "c-2": settings changed: added_by_upgrade');
    expect(text).toMatch('FAIL 1 evo chart(s) left (#3)');
    expect(text).toMatch('FAIL U3 dynamic plugin entries left: sviewer_map');
    expect(text).toMatch('FAIL U5 frame-src blocks https://maps.example, https://other.example');
    expect(text).toMatch('4 problem(s)');
  });

  test('missing chart fails; unreadable plugin list and no CSP only warn', async () => {
    const files = await snapshotOf(before);
    const { d, out } = deps({ charts: { 1: before[1] }, plugins: 'error', csp: null }, files);
    expect(await runUpgrade(['verify', ...URL_, '--snapshot', 's.json'], d)).toBe(1);
    const text = out.join('\n');
    expect(text).toMatch('FAIL #2 "c-2": chart missing');
    expect(text).toMatch('WARN cannot read dynamic plugins');
    expect(text).not.toMatch('U3');
    expect(text).toMatch('WARN U5 no Content-Security-Policy header');
    expect(text).toMatch('1 problem(s)');
  });
});
