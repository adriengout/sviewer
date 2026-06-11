/* Test fixture — not a real extension.
 * Registers addClickHandler at module scope (before onMapReady) to verify
 * the queue-based deferral in embed.js does not silently swallow the handler.
 * Sets window._svTestClickHandlerRegistered = true after handler fires on first click.
 */
(function () {
    'use strict';

    var registered = false;

    // Intentionally called at module scope — before SViewer.app exists.
    SViewer.addClickHandler(function() {
        if (!registered) {
            registered = true;
            window._svTestClickHandlerRegistered = true;
        }
    });
}());
