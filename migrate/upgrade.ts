/**
 * Superset 5 -> 6 switch check (step B, docs/MIGRATION.md), over the REST API.
 * The switch itself (backup, new image, database upgrade) is the operator's:
 * this tool records the sViewer charts before it and checks them after.
 *
 *   npm run upgrade-check -- snapshot --url https://host/superset [--out file.json]
 *   ... switch to Superset 6 ...
 *   npm run upgrade-check -- verify --url https://host/superset --snapshot file.json [--sviewer https://other/sviewer/]
 *
 * Auth: SUPERSET_COOKIE or SUPERSET_TOKEN, as for the migration CLI (cli.ts).
 *
 * snapshot: saves every sViewer chart (id, name, type, settings), the dynamic
 *   plugin entries, and Superset's export of the charts (ZIP, restore = import).
 *   Warns when evo charts are left: step A not done, they will show an error.
 * verify: on the upgraded instance, checks (PLAN §2c):
 *   U2  every chart still there, same type, same settings
 *   U3  no dynamic plugin entry left for sviewer_map / sviewer_map_evo
 *   U5  the CSP frame-src still allows every sViewer origin the charts use
 *   and that no evo chart is left. Rendering is checked by hand (runbook 6).
 */

import * as fs from 'fs';
import { SOURCE_VIZ_TYPES } from './migrate';
import { ApiChart, Change, diff } from './plan';
import { FormData } from './rules/types';
import { Fetch, Superset } from './superset';

export const PLUGIN_KEYS = ['sviewer_map', 'sviewer_map_evo'];
const EVO = 'sviewer_map_evo';

export interface SnapshotChart { id: number; name: string; vizType: string; params: FormData | null }
export interface Snapshot {
  takenAt: string;
  url: string;
  charts: SnapshotChart[];
  dynamicPlugins: { key: string; bundle_url: string }[] | null;
}

/** Form data of a chart; null when unreadable. */
export function readParams(params: string | null): FormData | null {
  try {
    const p = params ? JSON.parse(params) : {};
    return p && typeof p === 'object' && !Array.isArray(p) ? p : null;
  } catch {
    return null;
  }
}

/**
 * Where the charts frame sViewer from: the origin of an absolute
 * sviewer_url; relative or empty = same origin as Superset (the plugin then
 * looks for sViewer on its own server).
 */
export function sviewerOrigins(charts: SnapshotChart[], supersetUrl: string): string[] {
  const self = new URL(supersetUrl).origin;
  const out = new Set<string>();
  charts.forEach(c => {
    const raw = typeof c.params?.sviewer_url === 'string' ? c.params.sviewer_url.trim() : '';
    if (!/^https?:\/\//i.test(raw)) {
      out.add(self);
      return;
    }
    try {
      out.add(new URL(raw).origin);
    } catch {
      out.add(self);
    }
  });
  return [...out].sort();
}

/**
 * Whether a CSP lets a page of origin `self` frame `origin`. Uses frame-src,
 * else child-src, else default-src (CSP 3); no policy or no such directive =
 * allowed. Source paths are ignored: origins only.
 */
export function frameAllowed(csp: string | null, origin: string, self: string): boolean {
  if (!csp) return true;
  const directives = new Map<string, string[]>();
  csp.split(';').forEach(part => {
    const [name, ...values] = part.trim().split(/\s+/);
    if (name && !directives.has(name.toLowerCase())) directives.set(name.toLowerCase(), values);
  });
  const sources = directives.get('frame-src') ?? directives.get('child-src') ?? directives.get('default-src');
  if (!sources) return true;
  const target = new URL(origin);
  return sources.some(src => {
    const s = src.toLowerCase();
    if (s === "'none'") return false;
    if (s === '*') return /^https?:$/.test(target.protocol);
    if (s === "'self'") return origin === self;
    if (/^[a-z][a-z0-9+.-]*:$/.test(s)) return target.protocol === s;
    const m = /^(?:([a-z][a-z0-9+.-]*):\/\/)?(\*\.)?([^:/]+)(?::(\d+|\*))?/.exec(s);
    if (!m) return false;
    const [, scheme, wild, host, port] = m;
    if (scheme && `${scheme}:` !== target.protocol) return false;
    // No scheme: same scheme as the page, or its https upgrade
    if (!scheme && target.protocol !== new URL(self).protocol && target.protocol !== 'https:') return false;
    const hostOk = wild ? target.hostname.endsWith(`.${host}`) : target.hostname === host;
    if (!hostOk) return false;
    if (port === '*') return true;
    const defaultPort = target.protocol === 'https:' ? '443' : '80';
    return (port || defaultPort) === (target.port || defaultPort);
  });
}

export interface ChartCheck { id: number; name: string; problem: 'missing' | 'type' | 'settings'; changes?: Change[]; vizType?: string }

/** U2: every chart of the snapshot, unchanged. */
export function compareCharts(before: SnapshotChart[], after: SnapshotChart[]): ChartCheck[] {
  const now = new Map(after.map(c => [c.id, c]));
  const out: ChartCheck[] = [];
  before.forEach(b => {
    const a = now.get(b.id);
    if (!a) out.push({ id: b.id, name: b.name, problem: 'missing' });
    else if (a.vizType !== b.vizType) out.push({ id: b.id, name: b.name, problem: 'type', vizType: a.vizType });
    else {
      const changes = diff(b.params || {}, a.params || {});
      if (changes.length) out.push({ id: b.id, name: b.name, problem: 'settings', changes });
    }
  });
  return out;
}

export interface UpgradeOptions {
  command: 'snapshot' | 'verify';
  url: string;
  out: string;
  snapshot: string;
  sviewer: string[];
}

export const USAGE = `Usage:
  npm run upgrade-check -- snapshot --url <superset base URL> [--out <file.json>]
  npm run upgrade-check -- verify --url <superset base URL> --snapshot <file.json> [--sviewer <url>]...
Auth: set SUPERSET_COOKIE (session Cookie header) or SUPERSET_TOKEN (bearer token).`;

export function parseUpgradeArgs(argv: string[], now = new Date()): UpgradeOptions {
  const [command, ...rest] = argv;
  if (command !== 'snapshot' && command !== 'verify') throw new Error('first argument: snapshot or verify');
  const stamp = now.toISOString().replace(/[:.]/g, '-');
  const o: UpgradeOptions = { command, url: '', out: `sviewer-upgrade-snapshot-${stamp}.json`, snapshot: '', sviewer: [] };
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    const next = () => {
      const v = rest[++i];
      if (v === undefined || v.startsWith('--')) throw new Error(`${a} needs a value`);
      return v;
    };
    if (a === '--url') o.url = next();
    else if (a === '--out' && command === 'snapshot') o.out = next();
    else if (a === '--snapshot' && command === 'verify') o.snapshot = next();
    else if (a === '--sviewer' && command === 'verify') {
      const v = next();
      if (!/^https?:\/\//.test(v)) throw new Error('--sviewer takes an absolute URL (https://...)');
      o.sviewer.push(new URL(v).origin);
    } else throw new Error(`unknown option ${a}`);
  }
  if (!/^https?:\/\//.test(o.url)) throw new Error('--url must be the Superset base URL (https://...)');
  if (command === 'verify' && !o.snapshot) throw new Error('verify needs --snapshot <file.json>');
  return o;
}

export interface UpgradeDeps {
  fetch: Fetch;
  readFile: (path: string) => string;
  writeFile: (path: string, data: Buffer | string) => void;
  log: (line: string) => void;
  env: Record<string, string | undefined>;
}

async function readCharts(api: Superset): Promise<SnapshotChart[]> {
  const out: SnapshotChart[] = [];
  for (const id of await api.chartIds(SOURCE_VIZ_TYPES)) {
    const c: ApiChart = await api.chart(id);
    out.push({ id, name: c.slice_name, vizType: c.viz_type, params: readParams(c.params) });
  }
  return out;
}

const ours = (plugins: Snapshot['dynamicPlugins']) => (plugins || []).filter(p => PLUGIN_KEYS.includes(p.key));

/** Exit code: 0 all good, 1 error or a check failed. */
export async function runUpgrade(argv: string[], deps: UpgradeDeps): Promise<number> {
  let o: UpgradeOptions;
  try {
    o = parseUpgradeArgs(argv);
  } catch (e) {
    deps.log(`${(e as Error).message}\n${USAGE}`);
    return 1;
  }
  const auth = { cookie: deps.env.SUPERSET_COOKIE, token: deps.env.SUPERSET_TOKEN };
  if (!auth.cookie && !auth.token) {
    deps.log(`No credentials.\n${USAGE}`);
    return 1;
  }
  const api = new Superset(o.url, auth, deps.fetch);
  try {
    const charts = await readCharts(api);
    const evo = charts.filter(c => c.vizType === EVO);
    // Read-only list behind its own permission: unknown rather than fatal
    let plugins: Snapshot['dynamicPlugins'] | undefined;
    try {
      plugins = await api.dynamicPlugins();
    } catch (e) {
      deps.log(`WARN cannot read dynamic plugins (${(e as Error).message}): check Settings, Plugins by hand`);
    }

    if (o.command === 'snapshot') {
      const snap: Snapshot = { takenAt: new Date().toISOString(), url: o.url, charts, dynamicPlugins: plugins ?? null };
      deps.writeFile(o.out, `${JSON.stringify(snap, null, 2)}\n`);
      const zip = o.out.replace(/\.json$/, '') + '.zip';
      if (charts.length) deps.writeFile(zip, await api.exportCharts(charts.map(c => c.id)));
      deps.log(`${charts.length} sViewer chart(s) recorded in ${o.out}${charts.length ? `, export in ${zip}` : ''}.`);
      if (plugins !== undefined) {
        deps.log(`Dynamic plugins: ${plugins === null ? 'flag off' : ours(plugins).map(p => `${p.key} -> ${p.bundle_url}`).join(', ') || 'none for sViewer'}`);
      }
      charts.filter(c => c.params === null).forEach(c => deps.log(`WARN #${c.id} "${c.name}": settings unreadable, compared as empty`));
      if (evo.length) {
        deps.log(`WARN ${evo.length} evo chart(s) left (${evo.map(c => `#${c.id}`).join(', ')}): step A not done, they will show an error on Superset 6. Run npm run migrate first.`);
      }
      deps.log('Keep this file and the ZIP. After the switch: npm run upgrade-check -- verify --snapshot <file>.');
      return 0;
    }

    const snap = JSON.parse(deps.readFile(o.snapshot)) as Snapshot;
    let failed = 0;
    const fail = (line: string) => { failed++; deps.log(`FAIL ${line}`); };

    // U2
    const problems = compareCharts(snap.charts, charts);
    problems.forEach(p => {
      if (p.problem === 'missing') fail(`#${p.id} "${p.name}": chart missing`);
      else if (p.problem === 'type') fail(`#${p.id} "${p.name}": type is now ${p.vizType}`);
      else fail(`#${p.id} "${p.name}": settings changed: ${p.changes!.map(c => c.key).join(', ')}`);
    });
    const added = charts.filter(c => !snap.charts.some(b => b.id === c.id));
    if (!problems.length) deps.log(`OK  U2 ${snap.charts.length} chart(s) unchanged${added.length ? ` (+${added.length} created since the snapshot)` : ''}`);
    if (evo.length) fail(`${evo.length} evo chart(s) left (${evo.map(c => `#${c.id}`).join(', ')}): they show an error; run npm run migrate`);

    // U3 (an unreadable list was warned about above)
    if (plugins !== undefined) {
      const left = ours(plugins);
      if (left.length) fail(`U3 dynamic plugin entries left: ${left.map(p => p.key).join(', ')} (Settings, Plugins: delete them; the built-in plugin must be the only one)`);
      else deps.log(`OK  U3 no dynamic sViewer plugin entry${plugins === null ? ' (DYNAMIC_PLUGINS off)' : ''}`);
    }

    // U5
    const self = new URL(o.url).origin;
    const origins = [...new Set([...sviewerOrigins(charts, o.url), ...o.sviewer])].sort();
    const csp = await api.csp();
    if (!csp) deps.log('WARN U5 no Content-Security-Policy header (Talisman off, or removed by a proxy): framing not restricted');
    const blocked = origins.filter(origin => !frameAllowed(csp, origin, self));
    if (blocked.length) fail(`U5 frame-src blocks ${blocked.join(', ')}: add to TALISMAN_CONFIG content_security_policy frame-src`);
    else if (csp) deps.log(`OK  U5 frame-src allows ${origins.join(', ') || '(no chart)'}`);

    deps.log(failed
      ? `${failed} problem(s). Restore: metadata database backup, or re-import the snapshot's ZIP for chart settings.`
      : 'All checks passed. Now open one sViewer chart per dashboard (runbook step 6).');
    return failed ? 1 : 0;
  } catch (e) {
    deps.log(`Error: ${(e as Error).message}`);
    return 1;
  }
}

if (require.main === module) {
  runUpgrade(process.argv.slice(2), {
    fetch: fetch as unknown as Fetch,
    readFile: path => fs.readFileSync(path, 'utf8'),
    writeFile: (path, data) => fs.writeFileSync(path, data, { flag: 'wx' }),
    log: line => console.log(line),
    env: process.env,
  }).then(code => { process.exitCode = code; });
}
