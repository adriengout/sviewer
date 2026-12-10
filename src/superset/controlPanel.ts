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
import { DEFAULT_RAMP_HIGH, DEFAULT_RAMP_LOW } from '../core/settings';
import { ColorMode, colorModeOf } from '../core/colors';

/** Explore's control values, as `visibility` receives them. */
interface VisibilityProps { controls?: Record<string, { value?: unknown } | undefined> }
const value = (p: VisibilityProps, name: string) => p?.controls?.[name]?.value;

/** Shown only in this colour mode (an empty mode follows the columns, as at render). */
const inMode = (mode: ColorMode) => (p: VisibilityProps) =>
  colorModeOf(value(p, 'color_mode'), value(p, 'color_cat_col'), value(p, 'color_ramp_col')) === mode;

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
          [columnSelect('geom_col', t('geomCol'), t('geomColHelp'))],
          [columnSelect('lat_col', t('latCol'), t('latColHelp'))],
          [columnSelect('lon_col', t('lonCol'), t('lonColHelp'))],
          [columnSelect('id_col', t('idCol'), t('idColHelp'))],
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
        controlSetRows: [['columns']],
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
              name: 'color_ramp_low',
              config: {
                type: 'ColorPickerControl',
                label: t('colorRampLow'),
                description: t('colorRampLowHelp'),
                default: DEFAULT_RAMP_LOW,
                renderTrigger: true,
                visibility: inMode('ramp'),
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
                visibility: inMode('ramp'),
                resetOnHide: false,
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
