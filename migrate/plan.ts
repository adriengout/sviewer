/**
 * What the migration would do to each chart: rules applied and the settings
 * that change. Pure: the CLI (cli.ts) prints it (dry run) or writes it back.
 */

import { migrate, SOURCE_VIZ_TYPES } from './migrate';
import { FormData } from './rules/types';

/** A chart as the Superset REST API returns it (GET /api/v1/chart/<id>). */
export interface ApiChart {
  id: number;
  slice_name: string;
  viz_type: string;
  /** Form data, as a JSON string. */
  params: string | null;
  owners?: { first_name?: string; last_name?: string; username?: string }[];
}

export interface Change {
  key: string;
  /** undefined = key absent on that side. */
  before: unknown;
  after: unknown;
}

export interface ChartPlan {
  id: number;
  name: string;
  vizType: string;
  owners: string[];
  /** Rule ids that change something; [] = nothing to do. */
  applied: string[];
  changes: Change[];
  /** What to PUT; null when nothing to do or the params cannot be read. */
  update: { viz_type: string; params: string; query_context: null } | null;
  /** Unreadable params: the chart is left alone. */
  error?: string;
}

export function isSource(vizType: string): boolean {
  return SOURCE_VIZ_TYPES.includes(vizType);
}

/** Settings added, removed or changed between two form datas, by key. */
export function diff(before: FormData, after: FormData): Change[] {
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
  return keys
    .filter(k => JSON.stringify(before[k]) !== JSON.stringify(after[k]))
    .map(k => ({ key: k, before: before[k], after: after[k] }));
}

const ownerName = (o: NonNullable<ApiChart['owners']>[number]) =>
  [o.first_name, o.last_name].filter(Boolean).join(' ') || o.username || '?';

export function planChart(chart: ApiChart): ChartPlan {
  const base = { id: chart.id, name: chart.slice_name, vizType: chart.viz_type, owners: (chart.owners || []).map(ownerName) };
  let params: FormData;
  try {
    params = chart.params ? JSON.parse(chart.params) : {};
    if (!params || typeof params !== 'object' || Array.isArray(params)) throw new Error('not an object');
  } catch (e) {
    return { ...base, applied: [], changes: [], update: null, error: `params unreadable: ${(e as Error).message}` };
  }
  // The chart's type is authoritative (params may lack or disagree on it)
  const before: FormData = { ...params, viz_type: chart.viz_type };
  const { formData: after, applied } = migrate(before);
  if (applied.length === 0) return { ...base, applied, changes: [], update: null };
  return {
    ...base,
    applied,
    changes: diff(before, after),
    // query_context reset: Superset rebuilds it when the chart is next saved
    update: { viz_type: String(after.viz_type), params: JSON.stringify(after), query_context: null },
  };
}

const show = (v: unknown) => {
  if (v === undefined) return '(absent)';
  const text = JSON.stringify(v);
  return text.length > 80 ? `${text.slice(0, 77)}...` : text;
};

/** Plain-text report of the plans. */
export function report(plans: ChartPlan[]): string {
  const lines: string[] = [];
  plans.forEach(p => {
    lines.push(`#${p.id} "${p.name}" (${p.vizType}) owners: ${p.owners.join(', ') || '-'}`);
    if (p.error) lines.push(`  SKIP: ${p.error}`);
    else if (!p.update) lines.push('  unchanged');
    else {
      lines.push(`  rules: ${p.applied.join(', ')}`);
      p.changes.forEach(c => lines.push(`  ${c.key}: ${show(c.before)} -> ${show(c.after)}`));
    }
  });
  const todo = plans.filter(p => p.update).length;
  lines.push(`${plans.length} chart(s), ${todo} to migrate, ${plans.filter(p => p.error).length} skipped.`);
  return lines.join('\n');
}
