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

/**
 * Where a migrated chart came from. Without it, a migrated evo chart
 * (viz_type now sviewer_map) would take the 0.1 rules on the next run.
 * Superset drops the key when the chart is next saved from Explore; by then
 * every control is stored explicitly, so no rule keyed on a missing setting
 * can fire again.
 */
export const ORIGIN_KEY = 'sviewer_migrated_from';

export function migrate(formData: FormData, rules: Rule[] = RULES): Migrated {
  // Rules are selected by the chart's source plugin: its origin if migrated, else its type
  const source = String(formData[ORIGIN_KEY] ?? formData.viz_type ?? '');
  if (!SOURCE_VIZ_TYPES.includes(source)) return { formData, applied: [] };
  let fd: FormData = ORIGIN_KEY in formData ? formData : { ...formData, [ORIGIN_KEY]: source };
  const applied: string[] = [];
  for (const rule of rules) {
    if (!rule.appliesTo.includes(source)) continue;
    const next = rule.apply(fd);
    if (JSON.stringify(next) !== JSON.stringify(fd)) applied.push(rule.id);
    fd = next;
  }
  return { formData: fd, applied };
}
