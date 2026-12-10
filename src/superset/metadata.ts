/**
 * Superset adapter: chart metadata shown in the chart gallery.
 */

import { Behavior, ChartMetadata } from '@superset-ui/core';
import { Translate } from '../i18n';

export function makeMetadata(t: Translate) {
  return new ChartMetadata({
    name: t('chartName'),
    description: t('chartDescription'),
    thumbnail: '',
    useLegacyApi: false,
    behaviors: [Behavior.InteractiveChart],
    canBeAnnotationTypes: [],
    credits: [],
    exampleGallery: [],
    tags: ['Map', 'WMS', 'OGC'],
    category: 'Map',
  });
}
