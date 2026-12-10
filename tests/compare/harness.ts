/**
 * L2 comparison harness: the same rows through evo's plugin and ours, results
 * reduced to what the map shows (features: geometry, properties, order) and
 * what Superset queries (columns, order by).
 *
 * Evo: committed bundle read from git (tests/support/bundle.ts, EVO_REF).
 * 0.1: our own 0.1.0 bundle, read from git the same way (V01_REF).
 * Ours: dist/ (the dynamic bundle; `npm run test:evo` rebuilds it first).
 *
 * Golden migration tests (PLAN §8) use it as:
 *   expect(ours(rules(evoFd), rows)).toEqual(evo(evoFd, rows))
 */

import * as fs from 'fs';
import * as path from 'path';
import { loadBundle, loadBundleAt, loadEvoBundle, PluginConfig, toCamel, V01_REF } from '../support/bundle';

type Fd = Record<string, unknown>;
type Rows = Record<string, unknown>[];

export interface Seen {
  features: { geometry: unknown; properties: Record<string, unknown> }[];
  columns: unknown[];
  orderby: unknown[];
}

const DIST = path.resolve(__dirname, '..', '..', 'dist', 'superset-plugin-chart-sviewer.js');

let evoPlugin: PluginConfig | null = null;
let v01Plugin: PluginConfig | null = null;
let ourPlugin: PluginConfig | null = null;
export const evoBundle = () => (evoPlugin ||= loadEvoBundle());
export const v01Bundle = () => (v01Plugin ||= loadBundleAt(V01_REF));
export const ourBundle = () => (ourPlugin ||= loadBundle(fs.readFileSync(DIST, 'utf8')));

/** Both plugins need a URL they accept: evo only allows geobretagne.fr. */
const URL_FOR_BOTH = 'https://geobretagne.fr/sviewer/';

function see(plugin: PluginConfig, fd: Fd, rows: Rows): Seen {
  const formData = { sviewer_url: URL_FOR_BOTH, row_limit: 2000, ...fd };
  const props = plugin.transformProps({
    width: 800, height: 500, hooks: {}, formData: toCamel(formData),
    // transformProps may annotate rows: each side gets its own copy
    queriesData: [{ data: JSON.parse(JSON.stringify(rows)) }],
  });
  const fc = props.featureCollection as { features: Seen['features'] };
  const q = plugin.buildQuery(formData).queries[0];
  return {
    features: fc.features.map(f => ({ geometry: f.geometry, properties: f.properties })),
    columns: q.columns as unknown[],
    orderby: q.orderby as unknown[],
  };
}

export const evo = (fd: Fd, rows: Rows) => see(evoBundle(), fd, rows);
/** Our plugin 0.1.0 (V01_REF): golden reference for 0.1 charts. */
export const v01 = (fd: Fd, rows: Rows) => see(v01Bundle(), fd, rows);
export const ours = (fd: Fd, rows: Rows) => see(ourBundle(), fd, rows);
