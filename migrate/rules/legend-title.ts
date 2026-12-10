/** D5: evo's legend_color_label → legend_title. */

import { renameRule } from './rename';
import { EVO_VIZ_TYPE } from './viz-type';

export const legendTitle = renameRule('legend-title', 'M3', [EVO_VIZ_TYPE], 'legend_color_label', 'legend_title');
