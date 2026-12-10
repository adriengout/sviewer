/**
 * createPlugin(options) → the chart plugin class. Never registers itself:
 * the entry (dynamic bundle) or the integrator (MainPreset) does.
 */

import { ChartPlugin } from '@superset-ui/core';
import SviewerChart from './chart/SviewerChart';
import buildQuery from './superset/buildQuery';
import { makeControlPanel } from './superset/controlPanel';
import { supersetLang } from './superset/locale';
import { translator } from './i18n';
import { makeMetadata } from './superset/metadata';
import { makeTransformProps } from './superset/transformProps';
import { PluginOptions, resolveOptions } from './options';
import { createResolver, fetchProbe } from './core/resolve';

/** Key the chart is registered under. Permanent: saved charts reference it. */
export const CHART_KEY = 'sviewer_map';

/** The plugin class: `new SviewerChartPlugin().configure({ key }).register()`. */
export type SviewerChartPluginClass = new () => ChartPlugin;

export function createPlugin(options: PluginOptions = {}): SviewerChartPluginClass {
  const resolved = resolveOptions(options);
  // One resolver per plugin class: probes are shared by every chart on the page.
  const resolver = createResolver(
    base => fetchProbe(window.fetch.bind(window))(base),
    () => window.location.href,
  );
  return class SviewerChartPlugin extends ChartPlugin {
    constructor() {
      // Language read when the plugin is instantiated (Superset's page is
      // loaded by then), not at import time.
      const lang = supersetLang();
      const t = translator(lang);
      const candidates = resolved.sviewerCandidates;
      const urlHint = () => {
        const r = resolver.peek(candidates);
        if (r.status === 'found') return `${t('sviewerAuto')} ${r.base}`;
        if (r.status === 'pending' && candidates.length > 0) void resolver.find(candidates);
        return t('sviewerUrlPlaceholder');
      };
      super({
        metadata: makeMetadata(t),
        Chart: SviewerChart,
        transformProps: makeTransformProps(resolved, lang, resolver),
        controlPanel: makeControlPanel(t, urlHint),
        buildQuery,
      });
    }
  };
}
