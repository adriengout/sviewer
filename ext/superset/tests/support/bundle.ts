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
  // metrics: [] unless the form data has some, as extractQueryFields outside raw mode
  const metrics = ([] as unknown[]).concat(formData.metrics ?? []);
  const base = { row_limit: formData.row_limit, metrics, filters: [], extras: {} };
  return { queries: fn(base) };
}

// Enough React for module-level createElement calls (tooltips built at load time)
const react = {
  createElement: (type: unknown, props: unknown, ...children: unknown[]) => ({ type, props, children }),
  Fragment: 'Fragment',
  useRef() {}, useMemo() {}, useCallback() {}, useEffect() {}, useState() { return [undefined, () => undefined]; },
};

/**
 * Stub of @superset-ui/core: ChartPlugin keeps its constructor argument in
 * `config` and the key given to configure() in `key`. Shared by the VM (bundle)
 * and jest.mock (package entry), so both are read the same way.
 */
export function coreStub() {
  class ChartPlugin {
    config: Record<string, unknown>;
    key = '';
    static registered: ChartPlugin | null = null;
    constructor(c: Record<string, unknown>) { this.config = c; }
    configure(o: { key: string }) { this.key = o.key; return this; }
    register() { ChartPlugin.registered = this; return this; }
  }
  class ChartMetadata { constructor(m: Record<string, unknown>) { Object.assign(this, m); } }
  return {
    ChartPlugin, ChartMetadata, buildQueryContext,
    Behavior: { InteractiveChart: 'INTERACTIVE_CHART', DrillToDetail: 'DRILL_TO_DETAIL', DrillBy: 'DRILL_BY' },
    t: (s: string) => s,
    SupersetClient: { get: () => Promise.reject(new Error('no SupersetClient in tests')) },
  };
}

/** What a plugin instance was built with (instance of coreStub's ChartPlugin). */
export function configOf(plugin: { config: Record<string, unknown>; key: string }): PluginConfig {
  const c = plugin.config;
  return {
    key: plugin.key,
    metadata: c.metadata as Record<string, unknown>,
    transformProps: c.transformProps as PluginConfig['transformProps'],
    buildQuery: c.buildQuery as PluginConfig['buildQuery'],
    controlPanel: c.controlPanel as PluginConfig['controlPanel'],
  };
}

/** No sViewer anywhere: every probe answers 404. */
export const fetch404 = () => Promise.resolve({ ok: false, status: 404, headers: { get: () => null } });

/** Browser globals the bundles read: Explore page, French UI, fetch answering 404. */
const PAGE = {
  location: { href: PAGE_HREF, pathname: new URL(PAGE_HREF).pathname },
  navigator: { language: 'fr' },
  document: { documentElement: { lang: 'fr' }, getElementById: () => null },
  fetch: fetch404,
};

export function loadBundle(code: string): PluginConfig {
  const core = coreStub();
  const win: Record<string, unknown> = {
    '__superset__/@superset-ui/core': core,
    '__superset__/@superset-ui/chart-controls': { sharedControls: {} },
    '__superset__/react': react,
    '__superset__/react-dom': {},
    ...PAGE,
  };
  win.window = win;
  win.self = win;
  const ctx = vm.createContext({ window: win, self: win, ...PAGE, URL, URLSearchParams, console, setTimeout, clearTimeout });
  vm.runInContext(code, ctx);
  const registered = core.ChartPlugin.registered;
  if (!registered) throw new Error('bundle did not register a plugin');
  return configOf(registered);
}

/** Git ref of the evo source (remote `evo`, read-only). Override with EVO_REF. */
export const EVO_REF = process.env.EVO_REF || 'evo/main';
/** Our plugin 0.1.0 as split from sViewer: what 0.1 charts were saved with. */
export const V01_REF = '3c428be';
const BUNDLE = 'dist/superset-plugin-chart-sviewer.js';
const ROOT = path.resolve(__dirname, '..', '..');

/** A committed bundle, read from git into memory: no file is written. */
export function loadBundleAt(ref: string): PluginConfig {
  const code = execFileSync('git', ['-C', ROOT, 'show', `${ref}:${BUNDLE}`], { encoding: 'utf8', maxBuffer: 64 << 20 });
  return loadBundle(code);
}

export const loadEvoBundle = (ref = EVO_REF) => loadBundleAt(ref);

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
