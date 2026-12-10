/**
 * Superset adapter: ChartProps → props of the React chart.
 */

import { ChartProps } from '@superset-ui/core';
import { crossFilterKey, isGrouped, readSettings } from '../core/settings';
import { CrossValue, isCrossValue } from '../core/crossFilter';
import { Row } from '../core/features';
import { mapData } from '../core/pipeline';
import { parseSviewerUrl } from '../core/sviewerUrl';
import { SviewerChartProps } from '../chart/SviewerChart';
import { ResolvedOptions } from '../options';
import { SviewerResolver } from '../core/resolve';
import { Lang } from '../i18n';
import { rankCategories } from '../core/colors';
import { publishCategories } from './categoryStore';
import { initialHidden } from '../core/legend';
import { dashboardIdFromUrl, labelColorsLoader } from './dashboardColors';

interface QueryResult { data?: Row[]; error?: string; }

export function makeTransformProps(options: ResolvedOptions, lang: Lang, resolver: SviewerResolver) {
  return function transformProps(chartProps: ChartProps): SviewerChartProps {
    const { width, height, formData, queriesData } = chartProps;
    const rawFormData = (chartProps as ChartProps & { rawFormData?: { slice_name?: string } }).rawFormData;
    const s = readSettings(formData);
    const extra = chartProps as ChartProps & {
      emitCrossFilters?: boolean;
      filterState?: { value?: unknown };
      hooks?: { setDataMask?: (mask: unknown) => void };
    };

    const query = queriesData[0] as QueryResult | undefined;
    const rows = query?.data || [];
    const { fc, legend, empty } = mapData(rows, s);
    const url = parseSviewerUrl(s.sviewerUrl, window.location.href);
    const dashboard = dashboardIdFromUrl();
    // For the "Category colours" control in Explore: the categories just drawn
    if (fc && s.colorMode === 'category' && s.colorCatCol) {
      publishCategories(s.colorCatCol, rankCategories(fc.features.map(f => String(f.properties._sv_cat ?? ''))), isGrouped(s));
    }

    return {
      width,
      height,
      sviewerUrl: url.base,
      candidates: options.sviewerCandidates,
      resolver,
      urlParams: url.params,
      sliceName: rawFormData?.slice_name || '',
      autoZoom: s.autoZoom,
      queryError: query?.error || '',
      featureCollection: fc,
      emptyReason: query?.error ? null : empty,
      // The limit cut the result: the map may be incomplete
      rowLimitHit: s.rowLimit > 0 && rows.length >= s.rowLimit ? s.rowLimit : 0,
      // Dashboard label colours: on a dashboard, in category mode only
      labelColors: dashboard && s.colorMode === 'category' && s.colorCatCol ? labelColorsLoader(dashboard) : null,
      ownCatColors: s.colorCatColors,
      legend,
      legendToggle: s.legendToggle,
      legendHidden: initialHidden(legend, s),
      // Viewer's check boxes kept across filters while these settings stay
      legendScope: [s.colorCatCol, isGrouped(s) ? s.legendGroupCol : '', s.legendHiddenCats.join(';')].join('\u0000'),
      ...crossFilterProps(s.crossFilterCol, crossFilterKey(s), extra),
      iframe: options.iframe,
      lang,
    };
  };
}

/**
 * Cross-filter (O3) through Superset's data mask, same shape in 4.x–6.x
 * (as evo): an IN filter on the column for the other charts, and the value
 * in this chart's filter state (dashboard filter bar, our banner).
 */
function crossFilterProps(
  col: string,
  key: string,
  chart: { emitCrossFilters?: boolean; filterState?: { value?: unknown }; hooks?: { setDataMask?: (mask: unknown) => void } },
) {
  if (!col) return { crossFilter: null, crossFilterValue: null, onCrossFilter: null };
  const own = chart.filterState?.value;
  const first = Array.isArray(own) && own.length ? own[0] : null;
  const setDataMask = chart.hooks?.setDataMask;
  return {
    crossFilter: { col, key },
    crossFilterValue: isCrossValue(first) ? first : null,
    // Off in Explore and when the dashboard disables cross-filters
    onCrossFilter: chart.emitCrossFilters && setDataMask
      ? (value: CrossValue | null) => setDataMask({
        extraFormData: { filters: value === null ? [] : [{ col, op: 'IN', val: [value] }] },
        // label: what the dashboard's cross-filter panel shows (as the table chart in 6.x)
        filterState: value === null
          ? { value: null, selectedValues: null, label: null }
          : { value: [value], selectedValues: [value], label: String(value) },
      })
      : null,
  };
}
