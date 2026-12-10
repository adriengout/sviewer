/**
 * Migration rule format (PLAN §8). One file per structural change, shipped in
 * the milestone that makes the change, with its tests.
 */

/** A chart's form data, as Superset stores it in `params` (snake_case keys, incl. viz_type). */
export type FormData = Record<string, unknown>;

export interface Rule {
  /** Permanent id, e.g. 'viz-type'; the ledger and the CLI report refer to it. */
  id: string;
  /** Milestone that introduced the change (PLAN §7). */
  milestone: string;
  /**
   * viz_type of the chart BEFORE migration (its source plugin) for which this
   * rule runs: 'sviewer_map_evo' (evo charts), 'sviewer_map' (0.1 charts).
   */
  appliesTo: string[];
  /** One line, shown in the dry-run report. */
  describe: string;
  /**
   * Pure: returns new form data, never mutates its input. Idempotent: applying
   * it to its own output changes nothing. Never deletes a key it does not know.
   */
  apply(formData: FormData): FormData;
}
