/** D5: evo's ramp_palette → color_ramp_palette (same palette ids). */

import { renameRule } from './rename';
import { EVO_VIZ_TYPE } from './viz-type';

export const rampPalette = renameRule('ramp-palette', 'M2', [EVO_VIZ_TYPE], 'ramp_palette', 'color_ramp_palette');
