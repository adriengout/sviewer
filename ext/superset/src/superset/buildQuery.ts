/**
 * Superset adapter: form data → query context.
 */

import { buildQueryContext, QueryFormColumn, QueryFormData } from '@superset-ui/core';
import { readSettings } from '../core/settings';
import { queryColumns, queryOrderby } from '../core/query';

export default function buildQuery(formData: QueryFormData) {
  const s = readSettings(formData);
  // row_limit comes from baseQueryObject (built-in control): do not override
  return buildQueryContext(formData, baseQueryObject => [{
    ...baseQueryObject,
    // Raw records (as the table chart's raw mode): with metrics present, even
    // [], Superset adds GROUP BY on every column and merges identical rows (D3)
    metrics: undefined,
    // Ad hoc popup columns come from Superset's own control, as it stores them
    columns: queryColumns(s) as QueryFormColumn[],
    orderby: queryOrderby(s),
  }]);
}
