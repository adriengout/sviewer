/**
 * Package entry (built-in chart, Superset 6.1+). Exports the plugin class;
 * the integrator registers it, e.g. in MainPreset:
 *
 *   import SviewerChartPlugin from 'superset-plugin-chart-sviewer';
 *   new SviewerChartPlugin().configure({ key: 'sviewer_map' }),
 *
 * or, with options: const P = createPlugin({ sviewerCandidates: ['/sviewer/'], iframe: { ... } });
 */

import { CHART_KEY, createPlugin } from '../plugin';

export { CHART_KEY, createPlugin };
export type { SviewerChartPluginClass } from '../plugin';
export type { PluginOptions, IframeOptions } from '../options';

const SviewerChartPlugin = createPlugin();
export default SviewerChartPlugin;
