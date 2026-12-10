/**
 * Runs the rules on one chart's form data. Pure: the CLI (M7) reads charts over
 * the Superset REST API, calls this, shows the diff (dry run) or writes back.
 */

import { RULES } from './rules';
import { FormData, Rule } from './rules/types';

export interface Migrated {
  formData: FormData;
  /** Ids of the rules that changed something, in order. */
  applied: string[];
}

/** Charts the migration looks at. */
export const SOURCE_VIZ_TYPES = ['sviewer_map_evo', 'sviewer_map'];

export function migrate(formData: FormData, rules: Rule[] = RULES): Migrated {
  // Selected by the chart's type before any rule ran (its source plugin)
  const source = String(formData.viz_type ?? '');
  let fd = formData;
  const applied: string[] = [];
  for (const rule of rules) {
    if (!rule.appliesTo.includes(source)) continue;
    const next = rule.apply(fd);
    if (JSON.stringify(next) !== JSON.stringify(fd)) applied.push(rule.id);
    fd = next;
  }
  return { formData: fd, applied };
}
