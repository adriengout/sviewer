/**
 * Superset adapter: chart metadata shown in the chart gallery.
 */

import { Behavior, ChartMetadata } from '@superset-ui/core';
import { Translate } from '../i18n';
import { THUMBNAIL } from './thumbnail';

export function makeMetadata(t: Translate) {
  return new ChartMetadata({
    name: t('chartName'),
    description: t('chartDescription'),
    thumbnail: THUMBNAIL,
    useLegacyApi: false,
    behaviors: [Behavior.InteractiveChart],
    canBeAnnotationTypes: [],
    credits: [],
    exampleGallery: [],
    tags: ['Map', 'WMS', 'OGC'],
    category: 'Map',
  });
}
