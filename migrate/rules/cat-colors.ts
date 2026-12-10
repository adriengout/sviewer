/**
 * D5 + D6: evo's cat_colors → color_cat_colors, stored as JSON only.
 * Evo stored either JSON (colour pickers) or hand-typed "value:colour" pairs;
 * both become the JSON object. A value already under the new key wins.
 */

import { parseColorPairs, storeCatColors } from '../../src/core/colors';
import { Rule } from './types';
import { EVO_VIZ_TYPE } from './viz-type';

export const catColors: Rule = {
  id: 'cat-colors',
  milestone: 'M2',
  appliesTo: [EVO_VIZ_TYPE],
  describe: 'cat_colors (JSON or "value:colour" text) → color_cat_colors (JSON)',
  apply(fd) {
    if (!('cat_colors' in fd)) return fd;
    const { cat_colors: old, ...rest } = fd;
    const current = rest.color_cat_colors;
    if (current === undefined || current === null || current === '') {
      rest.color_cat_colors = storeCatColors(parseColorPairs(typeof old === 'string' ? old : ''));
    }
    return rest;
  },
};
