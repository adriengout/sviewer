/**
 * Label template (D4): text with {{column}} placeholders, e.g.
 * "{{name}} ({{town}})". Same syntax and output as evo.
 *
 * Pure: no React, no Superset import.
 */

const PLACEHOLDER = /\{\{\s*([^{}]+?)\s*\}\}/g;

/** Columns the template reads, in order of first use. */
export function templateColumns(template: string): string[] {
  const cols: string[] = [];
  for (const m of template.matchAll(PLACEHOLDER)) {
    const c = m[1].trim();
    if (c && !cols.includes(c)) cols.push(c);
  }
  return cols;
}

/** The label of one feature; NULL / missing values print as nothing. '' = no label. */
export function renderLabel(template: string, props: Record<string, unknown>): string {
  return template.replace(PLACEHOLDER, (_m, c: string) => {
    const v = props[c.trim()];
    return v === null || v === undefined ? '' : String(v);
  }).trim();
}
