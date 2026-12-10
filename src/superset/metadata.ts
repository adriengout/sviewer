/**
 * Superset adapter: chart metadata shown in the chart gallery.
 */

import { Behavior, ChartMetadata } from '@superset-ui/core';

export function makeMetadata() {
  return new ChartMetadata({
    name: 'sViewer Map',
    description: 'Visualisation cartographique — WMS, GeoJSON, OGC',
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
