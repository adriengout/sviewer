/**
 * 0.1 charts had no legend; the legend is now on by default (M3). Charts saved
 * without show_legend get it off, so they open as before. The author can turn
 * it on. Charts saved since M3 always store show_legend: untouched.
 */

import { Rule } from './types';

export const legendOffV01: Rule = {
  id: 'legend-off-v01',
  milestone: 'M3',
  appliesTo: ['sviewer_map'],
  describe: 'show_legend missing → false (0.1 charts had no legend)',
  apply(fd) {
    return 'show_legend' in fd ? fd : { ...fd, show_legend: false };
  },
};
