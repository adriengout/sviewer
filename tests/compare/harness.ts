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

/** Legend content, in a form both plugins' legends reduce to. */
export interface SeenLegend {
  categories?: { title: string; items: [string, string][]; overflow: number; outline: boolean; groups?: [string, string[], boolean][] };
  ramp?: { title: string; min: number; max: number; stops: string[] };
}

export interface Seen {
  features: { geometry: unknown; properties: Record<string, unknown> }[];
  legend: SeenLegend | null;
  /** Legend keys unchecked at open, sorted. */
  hidden: string[];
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

// Evo: { col, items: [{ key, label, color }] }; ours: { title, items: [{ key, color }] }
function seeLegend(raw: unknown): SeenLegend | null {
  const l = raw as Record<string, Record<string, unknown> | undefined> | null | undefined;
  if (!l || (!l.categories && !l.ramp)) return null;
  const out: SeenLegend = {};
  if (l.categories) {
    const c = l.categories;
    out.categories = {
      title: String(c.title ?? c.col),
      items: (c.items as { key: string; color: string }[]).map(it => [it.key, it.color]),
      overflow: Number(c.overflow),
      outline: !!c.outline,
    };
    // Groups: key and entries (evo's label is ours to render: not compared)
    if (c.groups) {
      out.categories.groups = (c.groups as { key: string; keys: string[]; outline?: boolean }[]).map(g => [g.key, g.keys, !!g.outline]);
    }
  }
  if (l.ramp) {
    const r = l.ramp;
    out.ramp = { title: String(r.title ?? r.col), min: Number(r.min), max: Number(r.max), stops: r.stops as string[] };
  }
  return out;
}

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
    legend: seeLegend(props.legend),
    hidden: [...((props.initialHidden ?? props.legendHidden ?? []) as string[])].sort(),
    columns: q.columns as unknown[],
    orderby: q.orderby as unknown[],
  };
}

export const evo = (fd: Fd, rows: Rows) => see(evoBundle(), fd, rows);
/** Our plugin 0.1.0 (V01_REF): golden reference for 0.1 charts. */
export const v01 = (fd: Fd, rows: Rows) => see(v01Bundle(), fd, rows);
export const ours = (fd: Fd, rows: Rows) => see(ourBundle(), fd, rows);
