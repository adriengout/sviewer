/**
 * Migration CLI (PLAN §8, M7): evo and 0.1 charts → sviewer_map, over the
 * Superset REST API. Dry run by default.
 *
 *   npm run migrate -- --url https://host/superset                  # dry run, every chart
 *   npm run migrate -- --url ... --apply --only 12,34               # these charts
 *   npm run migrate -- --url ... --apply --all [--backup file.zip]  # every chart
 *
 * Auth, from the environment (keeps secrets out of the shell history):
 *   SUPERSET_COOKIE  Cookie header of a logged-in session; behind the
 *                    geOrchestra security proxy, copy it from the browser's
 *                    developer tools (Network, any /superset/ request)
 *   SUPERSET_TOKEN   bearer token (Superset database login only)
 *
 * --apply first saves Superset's export of the charts concerned (ZIP; restore
 * = re-import it), then updates them one by one and stops at the first error.
 * Chart ids do not change: dashboards are untouched.
 */

import * as fs from 'fs';
import { SOURCE_VIZ_TYPES } from './migrate';
import { ChartPlan, planChart, report } from './plan';
import { Fetch, Superset } from './superset';

export interface Options {
  url: string;
  apply: boolean;
  all: boolean;
  only: number[] | null;
  backup: string;
}

export const USAGE = `Usage: npm run migrate -- --url <superset base URL> [--apply (--only <id,id> | --all)] [--backup <file.zip>]
Auth: set SUPERSET_COOKIE (session Cookie header) or SUPERSET_TOKEN (bearer token).
Dry run unless --apply.`;

export function parseArgs(argv: string[], now = new Date()): Options {
  const o: Options = {
    url: '', apply: false, all: false, only: null,
    backup: `sviewer-charts-backup-${now.toISOString().replace(/[:.]/g, '-')}.zip`,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => {
      const v = argv[++i];
      if (v === undefined || v.startsWith('--')) throw new Error(`${a} needs a value`);
      return v;
    };
    if (a === '--url') o.url = next();
    else if (a === '--apply') o.apply = true;
    else if (a === '--all') o.all = true;
    else if (a === '--backup') o.backup = next();
    else if (a === '--only') {
      o.only = next().split(',').map(s => Number(s.trim()));
      if (o.only.some(n => !Number.isInteger(n) || n <= 0)) throw new Error('--only takes chart ids, e.g. 12,34');
    } else throw new Error(`unknown option ${a}`);
  }
  if (!/^https?:\/\//.test(o.url)) throw new Error('--url must be the Superset base URL (https://...)');
  if (o.apply && !o.all && !o.only) throw new Error('--apply needs --only <ids> or --all');
  if (o.all && o.only) throw new Error('--all and --only exclude each other');
  return o;
}

export interface Deps {
  fetch: Fetch;
  writeFile: (path: string, data: Buffer) => void;
  log: (line: string) => void;
  env: Record<string, string | undefined>;
}

/** Exit code: 0 done, 1 error. */
export async function run(argv: string[], deps: Deps): Promise<number> {
  let o: Options;
  try {
    o = parseArgs(argv);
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
    let ids = await api.chartIds(SOURCE_VIZ_TYPES);
    if (o.only) {
      const missing = o.only.filter(id => !ids.includes(id));
      if (missing.length) {
        deps.log(`Not sViewer charts (or not visible to you): ${missing.join(', ')}`);
        return 1;
      }
      ids = o.only;
    }
    const plans: ChartPlan[] = [];
    for (const id of ids) plans.push(planChart(await api.chart(id)));
    deps.log(report(plans));
    if (!o.apply) {
      deps.log('Dry run: nothing written. Add --apply (--only <ids> | --all) to migrate.');
      return 0;
    }
    const todo = plans.filter(p => p.update);
    if (todo.length === 0) return 0;

    deps.writeFile(o.backup, await api.exportCharts(todo.map(p => p.id)));
    deps.log(`Backup: ${o.backup} (restore: Superset, Charts, Import)`);
    for (const p of todo) {
      try {
        await api.updateChart(p.id, p.update as Record<string, unknown>);
      } catch (e) {
        deps.log(`#${p.id} FAILED: ${(e as Error).message}\nStopped. Charts done so far stay migrated; restore from ${o.backup} if needed.`);
        return 1;
      }
      deps.log(`#${p.id} migrated`);
    }
    deps.log(`${todo.length} chart(s) migrated. Open each one and check it; saving it once rebuilds its query context (reports, alerts).`);
    return 0;
  } catch (e) {
    deps.log(`Error: ${(e as Error).message}`);
    return 1;
  }
}

if (require.main === module) {
  run(process.argv.slice(2), {
    fetch: fetch as unknown as Fetch,
    writeFile: (path, data) => fs.writeFileSync(path, data, { flag: 'wx' }),
    log: line => console.log(line),
    env: process.env,
  }).then(code => { process.exitCode = code; });
}
