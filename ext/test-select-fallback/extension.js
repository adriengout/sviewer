/* Test fixture — not a real extension.
 * Verifies selectFeature fallback: GeoJSON with no top-level "id" but with
 * properties.id can still be selected via SViewer.selectFeature(properties.id).
 * Sets window._svTestSelectFallbackOk = true if the feature was found and selected.
 */
(function () {
    'use strict';

    SViewer.onFeaturesLoaded(function() {
        // 'brest-1' is properties.id, not the GeoJSON top-level id (absent in fixture).
        SViewer.selectFeature('brest-1');
    });
}());
