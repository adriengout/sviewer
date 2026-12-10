/**
 * Superset adapter: form data → query context.
 */

import { buildQueryContext, QueryFormData } from '@superset-ui/core';
import { readSettings } from '../core/settings';
import { queryColumns, queryOrderby } from '../core/query';

export default function buildQuery(formData: QueryFormData) {
  const s = readSettings(formData);
  // row_limit comes from baseQueryObject (built-in control): do not override
  return buildQueryContext(formData, baseQueryObject => [{
    ...baseQueryObject,
    metrics: [],
    columns: queryColumns(s),
    orderby: queryOrderby(s),
  }]);
}
