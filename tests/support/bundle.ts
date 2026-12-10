/**
 * Loads a dynamic-plugin bundle (UMD, Superset globals as `window['__superset__/…']`)
 * in a Node VM with stubbed Superset globals, and returns what the bundle passed
 * to ChartPlugin: transformProps, buildQuery, controlPanel, metadata.
 *
 * Used by the evo comparison (tests/compare, bundle read from git, never copied
 * into the tree) and by the parity check (tests/parity, our own dist/).
 */

import { execFileSync } from 'child_process';
import * as path from 'path';
import * as vm from 'vm';

export interface PluginConfig {
  key: string;
  metadata: Record<string, unknown>;
  transformProps: (chartProps: unknown) => Record<string, unknown>;
  buildQuery: (formData: Record<string, unknown>) => { queries: Record<string, unknown>[] };
  controlPanel: { controlPanelSections: unknown[]; controlOverrides?: Record<string, unknown> };
}

/** Page the stubbed window pretends to be (Explore). */
export const PAGE_HREF = 'https://superset.example/explore/';

// Same shape as Superset's buildQueryContext for what the plugins read
function buildQueryContext(formData: Record<string, unknown>, fn: (base: Record<string, unknown>) => unknown[]) {
  const base = { row_limit: formData.row_limit, filters: [], extras: {} };
  return { queries: fn(base) };
}

// Enough React for module-level createElement calls (tooltips built at load time)
const react = {
  createElement: (type: unknown, props: unknown, ...children: unknown[]) => ({ type, props, children }),
  Fragment: 'Fragment',
  useRef() {}, useMemo() {}, useCallback() {}, useEffect() {}, useState() { return [undefined, () => undefined]; },
};

export function loadBundle(code: string): PluginConfig {
  let captured: Record<string, unknown> | null = null;
  let key = '';
  class ChartPlugin {
    private c: Record<string, unknown>;
    constructor(c: Record<string, unknown>) { this.c = c; }
    configure(o: { key: string }) { key = o.key; return this; }
    register() { captured = this.c; return this; }
  }
  class ChartMetadata { constructor(m: Record<string, unknown>) { Object.assign(this, m); } }
  const win: Record<string, unknown> = {
    '__superset__/@superset-ui/core': {
      ChartPlugin, ChartMetadata, buildQueryContext,
      Behavior: { InteractiveChart: 'INTERACTIVE_CHART', DrillToDetail: 'DRILL_TO_DETAIL', DrillBy: 'DRILL_BY' },
      t: (s: string) => s,
      SupersetClient: { get: () => Promise.reject(new Error('no SupersetClient in tests')) },
    },
    '__superset__/@superset-ui/chart-controls': { sharedControls: {} },
    '__superset__/react': react,
    '__superset__/react-dom': {},
    location: { href: PAGE_HREF },
    navigator: { language: 'fr' },
    document: { documentElement: { lang: 'fr' } },
  };
  win.window = win;
  win.self = win;
  const ctx = vm.createContext({ window: win, self: win, URL, URLSearchParams, console, setTimeout, clearTimeout });
  vm.runInContext(code, ctx);
  if (!captured) throw new Error('bundle did not register a plugin');
  const c = captured as Record<string, unknown>;
  return {
    key,
    metadata: c.metadata as Record<string, unknown>,
    transformProps: c.transformProps as PluginConfig['transformProps'],
    buildQuery: c.buildQuery as PluginConfig['buildQuery'],
    controlPanel: c.controlPanel as PluginConfig['controlPanel'],
  };
}

/** Git ref of the evo source (remote `evo`, read-only). Override with EVO_REF. */
export const EVO_REF = process.env.EVO_REF || 'evo/main';
const EVO_BUNDLE = 'dist/superset-plugin-chart-sviewer.js';
const ROOT = path.resolve(__dirname, '..', '..');

/** Evo's committed bundle, read from git into memory: no file is written. */
export function loadEvoBundle(ref = EVO_REF): PluginConfig {
  const code = execFileSync('git', ['-C', ROOT, 'show', `${ref}:${EVO_BUNDLE}`], { encoding: 'utf8', maxBuffer: 64 << 20 });
  return loadBundle(code);
}

/** Control names of a control panel, in panel order (string shortcuts included). */
export function controlNames(panel: PluginConfig['controlPanel']): string[] {
  const out: string[] = [];
  for (const s of panel.controlPanelSections as { controlSetRows?: unknown[][] }[]) {
    for (const row of s?.controlSetRows || []) {
      for (const c of row) {
        if (typeof c === 'string') out.push(c);
        else if (c && typeof c === 'object' && 'name' in c) out.push((c as { name: string }).name);
      }
    }
  }
  return out;
}

/** Superset hands transformProps camelCase form data. */
export const toCamel = (fd: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(fd).map(([k, v]) => [k.replace(/_([a-z0-9])/g, (_m, ch) => ch.toUpperCase()), v]));
