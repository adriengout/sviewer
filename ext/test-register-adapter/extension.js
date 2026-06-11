/* Test fixture — not a real extension.
 * Calls SViewer.registerAdapter at module scope (before map ready) to verify
 * the registry write is not lost and the adapter is visible to sviewer.js.
 * Sets window._svTestAdapterRegistered = true if adapter appears in window.SViewer.adapters.
 */
(function () {
    'use strict';

    // Called at module scope — before SViewerApp and before sv:mapReady.
    SViewer.registerAdapter('test-adapter', {
        match: function(url) { return url.indexOf('test-adapter') !== -1; },
        convert: function() { return null; }
    });

    SViewer.onMapReady(function() {
        if (window.SViewer.adapters && window.SViewer.adapters['test-adapter']) {
            window._svTestAdapterRegistered = true;
        }
    });
}());
