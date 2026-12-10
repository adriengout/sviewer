/**
 * Evo charts become sViewer charts: viz_type sviewer_map_evo → sviewer_map.
 * The CLI copies the result's viz_type to the chart's own viz_type column.
 */

import { Rule } from './types';

export const EVO_VIZ_TYPE = 'sviewer_map_evo';
export const VIZ_TYPE = 'sviewer_map';

export const vizType: Rule = {
  id: 'viz-type',
  milestone: 'M0e',
  appliesTo: [EVO_VIZ_TYPE],
  describe: `viz_type ${EVO_VIZ_TYPE} → ${VIZ_TYPE}`,
  apply(fd) {
    return fd.viz_type === EVO_VIZ_TYPE ? { ...fd, viz_type: VIZ_TYPE } : fd;
  },
};
