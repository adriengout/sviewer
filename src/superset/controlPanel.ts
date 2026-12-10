/**
 * Superset adapter: the chart's control panel.
 *
 * Tabs: Superset puts a section in "Customize" only when every control in it
 * has renderTrigger: true (re-render without a new query); otherwise "Data".
 * So controls that change the query (columns, sort, limit) live in Data
 * sections, and pure display controls in Customize sections.
 *
 * Control names are permanent: saved charts store them.
 */

import { ControlPanelConfig, ControlPanelState } from '@superset-ui/chart-controls';
import { Translate } from '../i18n';
import { DEFAULT_RAMP_HIGH, DEFAULT_RAMP_LOW, fillModeOf } from '../core/settings';
import { ColorMode, colorModeOf, RAMP_PALETTE_IDS } from '../core/colors';
import { MessageKey } from '../i18n';
import { categoryKey, rankCategories } from '../core/colors';
import { makeCatColorsControl } from './CatColorsControl';

/** Category column and, when Explore has the query results, its categories (most frequent first). */
function currentCategories(state: ControlPanelState, chart?: { queriesResponse?: { data?: unknown[] }[] }) {
  const catCol = (state?.controls?.color_cat_col?.value as string | undefined) || '';
  const rows = chart?.queriesResponse?.[0]?.data as Record<string, unknown>[] | undefined;
  const all = !!state?.controls?.legend_group_col?.value;
  if (!catCol || !Array.isArray(rows) || !rows.length || !(catCol in rows[0])) return { catCol, categories: [], all };
  return { catCol, categories: rankCategories(rows.map(r => categoryKey(r[catCol]))), all };
}

/** Explore's control values, as `visibility` receives them. */
interface VisibilityProps { controls?: Record<string, { value?: unknown } | undefined> }
const value = (p: VisibilityProps, name: string) => p?.controls?.[name]?.value;

/** Shown only in this colour mode (an empty mode follows the columns, as at render). */
const inMode = (mode: ColorMode) => (p: VisibilityProps) =>
  colorModeOf(value(p, 'color_mode'), value(p, 'color_cat_col'), value(p, 'color_ramp_col')) === mode;

const latlon = (p: VisibilityProps) => value(p, 'geom_mode') === 'latlon';

/** Fill mode as at render (an empty mode follows "group_outline"). */
const fillMode = (p: VisibilityProps) => fillModeOf(value(p, 'fill_mode'), value(p, 'group_outline'));

/** Low / high colours: gradient mode with the custom palette. */
const customRamp = (p: VisibilityProps) =>
  inMode('ramp')(p) && (value(p, 'color_ramp_palette') || 'custom') === 'custom';

const PALETTE_LABEL: Record<string, MessageKey> = {
  custom: 'paletteCustom', viridis: 'paletteViridis', blues: 'paletteBlues',
  greens: 'paletteGreens', ylorrd: 'paletteYlOrRd', rdylgn: 'paletteRdYlGn',
};

/**
 * A control shown only in some state. Hidden controls keep their value (no
 * resetOnHide): switching the mode back finds the settings as they were.
 * resetOnHide is missing from the @superset-ui 0.20 typings.
 */
function onlyWhen<T extends { config: object }>(control: T, visibility: (p: VisibilityProps) => boolean): T {
  Object.assign(control.config, { visibility, resetOnHide: false });
  return control;
}

function columnChoices(state: ControlPanelState) {
  const cols = (state?.datasource as { columns?: { column_name: string; verbose_name?: string }[] })?.columns;
  return (cols || []).map(c => [c.column_name, c.verbose_name || c.column_name]);
}

/** A column picker. Changes the query, so never a render trigger. */
function columnSelect(name: string, label: string, description: string) {
  return {
    name,
    config: {
      type: 'SelectControl',
      label,
      description,
      default: null,
      renderTrigger: false,
      clearable: true,
      mapStateToProps: (state: ControlPanelState) => ({ choices: columnChoices(state) }),
    },
  };
}

function modeChoices(t: Translate) {
  return [
    ['sqrt', t('modeSqrt')],
    ['linear', t('modeLinear')],
    ['log', t('modeLog')],
    ['quantile', t('modeQuantile')],
    ['jenks', t('modeJenks')],
    ['rank', t('modeRank')],
  ];
}

/**
 * @param urlHint placeholder of the "sViewer URL" field: shows the sViewer
 *                found automatically, when known (best effort, sync).
 */
export function makeControlPanel(t: Translate, urlHint: () => string = () => t('sviewerUrlPlaceholder')): ControlPanelConfig {
  const CatColorsControl = makeCatColorsControl(t);
  return {
    controlPanelSections: [
      // ---------------------------------------------------------------- Data
      {
        label: t('sectionQuery'),
        expanded: true,
        controlSetRows: [
          ['adhoc_filters'],
          [
            columnSelect('sort_col', t('sortCol'), t('sortColHelp')),
            {
              name: 'sort_desc',
              config: {
                type: 'CheckboxControl',
                label: t('sortDesc'),
                description: t('sortDescHelp'),
                default: true,
                renderTrigger: false,
              },
            },
          ],
          [
            {
              name: 'random_sample',
              config: {
                type: 'CheckboxControl',
                label: t('randomSample'),
                description: t('randomSampleHelp'),
                default: false,
                renderTrigger: false,
              },
            },
          ],
          ['row_limit', null],
        ],
      },
      {
        label: t('sectionColumns'),
        expanded: true,
        controlSetRows: [
          [
            {
              name: 'geom_mode',
              config: {
                type: 'SelectControl',
                label: t('geomMode'),
                description: t('geomModeHelp'),
                default: 'geojson',
                renderTrigger: false,
                choices: [
                  ['geojson', t('geomModeGeojson')],
                  ['latlon', t('geomModeLatlon')],
                ],
              },
            },
          ],
          // Only the geometry mode's own column(s)
          [onlyWhen(columnSelect('geom_col', t('geomCol'), t('geomColHelp')), p => value(p, 'geom_mode') !== 'latlon')],
          [onlyWhen(columnSelect('lat_col', t('latCol'), t('latColHelp')), latlon)],
          [onlyWhen(columnSelect('lon_col', t('lonCol'), t('lonColHelp')), latlon)],
          [columnSelect('id_col', t('idCol'), t('idColHelp'))],
          [columnSelect('zoom_col', t('zoomCol'), t('zoomColHelp'))],
          [
            {
              name: 'label_template',
              config: {
                type: 'TextControl',
                label: t('labelTemplate'),
                description: t('labelTemplateHelp'),
                placeholder: t('labelTemplatePlaceholder'),
                default: '',
                // Its columns are queried: changes need a new query
                renderTrigger: false,
              },
            },
          ],
        ],
      },
      {
        label: t('sectionPopup'),
        expanded: true,
        // Superset's own column picker: choose, order, rename (custom label)
        controlSetRows: [['columns'], [columnSelect('cross_filter_col', t('crossFilterCol'), t('crossFilterColHelp'))]],
      },
      {
        label: t('sectionStyleColumns'),
        expanded: true,
        controlSetRows: [
          [columnSelect('size_col', t('sizeCol'), t('sizeColHelp'))],
          [
            {
              name: 'color_mode',
              config: {
                type: 'SelectControl',
                label: t('colorMode'),
                description: t('colorModeHelp'),
                placeholder: t('colorModeAuto'),
                default: null,
                clearable: true,
                // Picks the queried colour column
                renderTrigger: false,
                choices: [
                  ['fixed', t('colorModeFixed')],
                  ['category', t('colorModeCategory')],
                  ['ramp', t('colorModeRamp')],
                ],
              },
            },
          ],
          [onlyWhen(columnSelect('color_cat_col', t('colorCatCol'), t('colorCatColHelp')), inMode('category'))],
          // Groups: in the legend (category mode) and for the fill
          [onlyWhen(columnSelect('legend_group_col', t('legendGroupCol'), t('legendGroupColHelp')),
            p => inMode('category')(p) || fillMode(p) === 'groups')],
          [onlyWhen(columnSelect('color_ramp_col', t('colorRampCol'), t('colorRampColHelp')), inMode('ramp'))],
        ],
      },
      // ----------------------------------------------------------- Customize
      {
        label: t('sectionSymbology'),
        expanded: true,
        controlSetRows: [
          [
            {
              name: 'feature_color',
              config: {
                type: 'ColorPickerControl',
                label: t('featureColor'),
                description: t('featureColorHelp'),
                default: { r: 0, g: 119, b: 187, a: 1 },
                renderTrigger: true,
                visibility: inMode('fixed'),
                resetOnHide: false,
              },
            },
          ],
          [
            {
              name: 'fill_mode',
              config: {
                type: 'SelectControl', label: t('fillMode'), description: t('fillModeHelp'),
                default: null, clearable: true, placeholder: t('fillModeFill'), renderTrigger: true,
                choices: [['fill', t('fillModeFill')], ['outline', t('fillModeOutline')], ['groups', t('fillModeGroups')]],
              },
            },
          ],
          [
            onlyWhen({
              name: 'group_outline',
              config: {
                type: 'TextControl', label: t('groupOutline'), description: t('groupOutlineHelp'),
                placeholder: t('legendGroupOrderPlaceholder'), default: '', renderTrigger: true,
              },
            }, p => fillMode(p) === 'groups'),
          ],
          [
            {
              name: 'show_map_labels',
              config: { type: 'CheckboxControl', label: t('showMapLabels'), description: t('showMapLabelsHelp'), default: true, renderTrigger: true },
            },
          ],
          [
            {
              name: 'size_mode',
              config: {
                type: 'SelectControl',
                label: t('sizeMode'),
                description: t('sizeModeHelp'),
                default: 'sqrt',
                renderTrigger: true,
                choices: modeChoices(t),
              },
            },
          ],
          [
            {
              name: 'color_cat_colors',
              config: {
                type: CatColorsControl,
                label: t('colorCatColors'),
                description: t('colorCatColorsHelp'),
                default: '',
                renderTrigger: true,
                visibility: inMode('category'),
                resetOnHide: false,
                mapStateToProps: (state: ControlPanelState, _control: unknown, chart?: { queriesResponse?: { data?: unknown[] }[] }) =>
                  currentCategories(state, chart),
              },
            },
          ],
          [
            {
              name: 'color_ramp_mode',
              config: {
                type: 'SelectControl',
                label: t('colorRampMode'),
                description: t('colorRampModeHelp'),
                default: 'sqrt',
                renderTrigger: true,
                visibility: inMode('ramp'),
                resetOnHide: false,
                choices: modeChoices(t),
              },
            },
          ],
          [
            {
              name: 'color_ramp_palette',
              config: {
                type: 'SelectControl',
                label: t('colorRampPalette'),
                description: t('colorRampPaletteHelp'),
                default: 'custom',
                clearable: false,
                renderTrigger: true,
                visibility: inMode('ramp'),
                resetOnHide: false,
                choices: RAMP_PALETTE_IDS.map(id => [id, t(PALETTE_LABEL[id])]),
              },
            },
          ],
          [
            {
              name: 'color_ramp_low',
              config: {
                type: 'ColorPickerControl',
                label: t('colorRampLow'),
                description: t('colorRampLowHelp'),
                default: DEFAULT_RAMP_LOW,
                renderTrigger: true,
                visibility: customRamp,
                resetOnHide: false,
              },
            },
            {
              name: 'color_ramp_high',
              config: {
                type: 'ColorPickerControl',
                label: t('colorRampHigh'),
                description: t('colorRampHighHelp'),
                default: DEFAULT_RAMP_HIGH,
                renderTrigger: true,
                visibility: customRamp,
                resetOnHide: false,
              },
            },
          ],
        ],
      },
      {
        label: t('sectionLegend'),
        expanded: true,
        controlSetRows: [
          [
            {
              name: 'show_legend',
              config: { type: 'CheckboxControl', label: t('showLegend'), description: t('showLegendHelp'), default: true, renderTrigger: true },
            },
            {
              name: 'legend_toggle',
              config: { type: 'CheckboxControl', label: t('legendToggle'), description: t('legendToggleHelp'), default: true, renderTrigger: true },
            },
          ],
          [
            {
              name: 'legend_title',
              config: { type: 'TextControl', label: t('legendTitle'), description: t('legendTitleHelp'), default: '', renderTrigger: true },
            },
          ],
          [
            {
              name: 'legend_group_order',
              config: {
                type: 'TextControl', label: t('legendGroupOrder'), description: t('legendGroupOrderHelp'),
                placeholder: t('legendGroupOrderPlaceholder'), default: '', renderTrigger: true,
              },
            },
          ],
          [
            {
              name: 'legend_hidden_cats',
              config: {
                type: 'TextControl', label: t('legendHiddenCats'), description: t('legendHiddenCatsHelp'),
                placeholder: t('legendGroupOrderPlaceholder'), default: '', renderTrigger: true,
              },
            },
          ],
        ],
      },
      {
        label: t('sectionMap'),
        expanded: true,
        controlSetRows: [
          [
            {
              name: 'auto_zoom',
              config: {
                type: 'CheckboxControl',
                label: t('autoZoom'),
                description: t('autoZoomHelp'),
                default: false,
                renderTrigger: true,
              },
            },
          ],
          [
            {
              name: 'sviewer_url',
              config: {
                type: 'TextControl',
                label: t('sviewerUrl'),
                description: t('sviewerUrlHelp'),
                placeholder: t('sviewerUrlPlaceholder'),
                default: '',
                renderTrigger: true,
                mapStateToProps: () => ({ placeholder: urlHint() }),
              },
            },
          ],
        ],
      },
    ],
    controlOverrides: {
      row_limit: {
        default: 2000,
        description: t('rowLimitHelp'),
      },
      columns: {
        label: t('popupColumns'),
        description: t('popupColumnsHelp'),
      },
    },
  };
}
