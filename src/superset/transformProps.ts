/**
 * Superset adapter: ChartProps → props of the React chart.
 */

import { ChartProps } from '@superset-ui/core';
import { isGrouped, readSettings } from '../core/settings';
import { applyIds, buildFeatureCollection, Row, shapePopup, styleFeatures } from '../core/features';
import { parseSviewerUrl } from '../core/sviewerUrl';
import { SviewerChartProps } from '../chart/SviewerChart';
import { ResolvedOptions } from '../options';
import { SviewerResolver } from '../core/resolve';
import { Lang } from '../i18n';
import { rankCategories } from '../core/colors';
import { publishCategories } from './categoryStore';
import { buildLegend, initialHidden } from '../core/legend';
import { dashboardIdFromUrl, labelColorsLoader } from './dashboardColors';

interface QueryResult { data?: Row[]; error?: string; }

export function makeTransformProps(options: ResolvedOptions, lang: Lang, resolver: SviewerResolver) {
  return function transformProps(chartProps: ChartProps): SviewerChartProps {
    const { width, height, formData, queriesData } = chartProps;
    const rawFormData = (chartProps as ChartProps & { rawFormData?: { slice_name?: string } }).rawFormData;
    const s = readSettings(formData);

    const query = queriesData[0] as QueryResult | undefined;
    const rows = query?.data || [];
    const styled = rows.length > 0 ? applyIds(styleFeatures(buildFeatureCollection(rows, s), s), s) : null;
    // Before shapePopup: the gradient's range reads its column, maybe not in the popup
    const legend = buildLegend(styled, s);
    const fc = styled ? shapePopup(styled, s) : null;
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
      // Dashboard label colours: on a dashboard, in category mode only
      labelColors: dashboard && s.colorMode === 'category' && s.colorCatCol ? labelColorsLoader(dashboard) : null,
      ownCatColors: s.colorCatColors,
      legend,
      legendToggle: s.legendToggle,
      legendHidden: initialHidden(legend, s),
      // Viewer's check boxes kept across filters while these settings stay
      legendScope: [s.colorCatCol, isGrouped(s) ? s.legendGroupCol : '', s.legendHiddenCats.join(';')].join('\u0000'),
      iframe: options.iframe,
      lang,
    };
  };
}
