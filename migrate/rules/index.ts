/**
 * All rules, in the order they run. Append only: a rule may rely on the ones
 * before it (e.g. a rename before a value-format change of the renamed key).
 */

import { Rule } from './types';
import { catColors } from './cat-colors';
import { labelTemplate } from './label-template';
import { legendOffV01 } from './legend-off-v01';
import { legendTitle } from './legend-title';
import { rampPalette } from './ramp-palette';
import { vizType } from './viz-type';

export const RULES: Rule[] = [
  vizType,
  labelTemplate,
  rampPalette,
  catColors,
  legendTitle,
  legendOffV01,
];
