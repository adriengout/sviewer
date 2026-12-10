/**
 * Dynamic plugin entry (Superset 4.x DYNAMIC_PLUGINS): UMD bundle that
 * registers itself under CHART_KEY when Superset loads it.
 */

import { CHART_KEY, createPlugin } from '../plugin';

const SviewerChartPlugin = createPlugin();
new SviewerChartPlugin().configure({ key: CHART_KEY }).register();

export default SviewerChartPlugin;
