/**
 * Superset extension — postMessage bridge between Superset plugin and sViewer.
 *
 * Loaded automatically when sViewer iframe src contains ?ext=superset.
 * Never load manually — only the Superset plugin should trigger this.
 *
 * Protocol: see PROTOCOL.md next to this file. Summary:
 *   parent → iframe  sv:geojson  { data: GeoJSON FeatureCollection, autoZoom: boolean }
 *   iframe → parent  sv:ready    { protocol: number, capabilities: string[] }
 *   iframe → parent  sv:click    { properties: object }
 *
 * An empty FeatureCollection clears the map (capability 'clear-on-empty').
 *
 * autoZoom behaviour:
 *   false (default) — zoom to extent on first non-empty FC only
 *   true            — zoom to extent on every FC update
 */

(function () {
    'use strict';

    var supersetOrigin = null;  // set on first valid inbound message
    var mapReady = false;
    var pendingGeojson = null;  // buffered { fc, autoZoom } received before map ready
    var hasZoomed = false;      // tracks whether initial zoom has fired
    var featureLayer = null;    // built-in vector layer holding the last loaded features

    var hasParent = window.parent !== window;

    // Protocol version and optional features this sViewer supports. The plugin
    // and sViewer are released separately: the plugin reads these from sv:ready
    // and turns off what this sViewer cannot do. Bump PROTOCOL only for a
    // breaking change; add a capability name for each new optional feature.
    var PROTOCOL = 1;
    var CAPABILITIES = ['clear-on-empty'];

    // --- Announce readiness to parent -------------------------------------

    function announceReady() {
        if (!hasParent) return;
        window.parent.postMessage({ type: 'sv:ready', protocol: PROTOCOL, capabilities: CAPABILITIES.slice() }, '*');
    }

    // --- Fit map to loaded vector layer extent ----------------------------

    function fitToFeatures() {
        var view = SViewer.getView();
        var map = SViewer.getMap();
        if (!view || !map) return;
        map.getLayers().forEach(function (layer) {
            if (layer && typeof layer.getSource === 'function') {
                var src = layer.getSource();
                if (src && typeof src.getExtent === 'function' && typeof src.getFeatures === 'function') {
                    var ext = src.getExtent();
                    // Guard against empty/unrendered source extent [Inf, Inf, -Inf, -Inf]
                    if (ext && isFinite(ext[0]) && isFinite(ext[1]) && isFinite(ext[2]) && isFinite(ext[3])) {
                        view.fit(ext, { maxZoom: 17, duration: 400, padding: [40, 40, 40, 40] });
                    }
                }
            }
        });
    }

    // --- Load GeoJSON and optionally zoom ---------------------------------

    // Core ignores an empty FeatureCollection (keeps the previous features), so
    // empty the built-in layer here: the plugin sends one when every category
    // is hidden in its legend, or when the query returns no row.
    function clearFeatures() {
        if (!featureLayer) return;
        SViewer.clearSelection();
        featureLayer.getSource().clear();
    }

    function applyGeoJSON(fc, autoZoom) {
        var shouldZoom = autoZoom || !hasZoomed;
        if (!fc.features || fc.features.length === 0) {
            clearFeatures();
            return;
        }
        SViewer.loadFeatures(fc);
        if (shouldZoom && fc.features && fc.features.length > 0) {
            hasZoomed = true;
            // loadFeatures is sync through bus; setTimeout(0) lets OL finish layer setup
            setTimeout(fitToFeatures, 0);
        }
    }

    // --- Receive GeoJSON from parent --------------------------------------

    window.addEventListener('message', function (e) {
        if (!e.data || typeof e.data.type !== 'string') return;

        if (!supersetOrigin && e.source === window.parent) {
            supersetOrigin = e.origin;
        }

        if (e.source !== window.parent) return;

        if (e.data.type === 'sv:geojson') {
            var fc = e.data.data;
            if (!fc || fc.type !== 'FeatureCollection') return;
            var autoZoom = !!e.data.autoZoom;
            if (mapReady) {
                applyGeoJSON(fc, autoZoom);
            } else {
                pendingGeojson = { fc: fc, autoZoom: autoZoom };
            }
        }
    });

    // --- Wire up after map ready -----------------------------------------

    SViewer.onMapReady(function () {
        mapReady = true;

        // Remember which layer holds the loaded features (core rebuilds it on
        // each load), so clearFeatures() never touches another vector layer.
        SViewer.onFeaturesLoaded(function (e) {
            var first = e && e.features && e.features[0];
            if (!first) return;
            SViewer.getMap().getLayers().forEach(function (layer) {
                var src = layer && typeof layer.getSource === 'function' && layer.getSource();
                if (src && typeof src.hasFeature === 'function' && src.hasFeature(first)) {
                    featureLayer = layer;
                }
            });
        });

        if (pendingGeojson) {
            applyGeoJSON(pendingGeojson.fc, pendingGeojson.autoZoom);
            pendingGeojson = null;
        }

        SViewer.onFeatureClick(function (e) {
            if (!e || !e.properties) return;
            var safe = {};
            var props = e.properties;
            Object.keys(props).forEach(function (k) {
                var v = props[k];
                if (v === null || v === undefined) { safe[k] = v; return; }
                var t = typeof v;
                if (t === 'string' || t === 'number' || t === 'boolean') safe[k] = v;
            });
            if (!hasParent || !supersetOrigin) return;
            window.parent.postMessage({ type: 'sv:click', properties: safe }, supersetOrigin);
        });

        announceReady();
    });

})();
