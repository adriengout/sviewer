/* Suite 17 — Superset bridge (ext/superset/extension.js)
 *
 * The test runner is the iframe's parent, exactly like the Superset plugin, so
 * it can play the plugin's side of the protocol (ext/superset/PROTOCOL.md):
 *   - sv:ready from the extension carries protocol + capabilities
 *   - sv:geojson loads features
 *   - an empty sv:geojson clears them (capability clear-on-empty)
 *   - a click on a feature sends sv:click with its properties
 *
 * The runner page is same-origin with the iframe: checks read the map through
 * the iframe's SViewer directly (no core test-API change needed).
 *
 * Note: sViewer core sends its own sv:ready (with hardConfig); the runner may
 * hand us either one, so waitForExtensionReady() also listens for the other.
 */

(function () {
    'use strict';

    var FC = {
        type: 'FeatureCollection',
        features: [
            { type: 'Feature', geometry: { type: 'Point', coordinates: [-1.68, 48.11] },
              properties: { name: 'Rennes', value: 1, nested: { dropped: true } } },
            { type: 'Feature', geometry: { type: 'Point', coordinates: [-4.49, 48.39] },
              properties: { name: 'Brest', value: 2 } }
        ]
    };

    function frame() { return document.getElementById('sv-test-frame'); }

    // Resolve with the first message from the iframe matching pred, or reject.
    function waitForMessage(pred, ms, what) {
        return new Promise(function (resolve, reject) {
            var timer = setTimeout(function () {
                window.removeEventListener('message', onMsg);
                reject(new Error('Timeout waiting for ' + what));
            }, ms);
            function onMsg(e) {
                if (e.source !== frame().contentWindow || !e.data || !pred(e.data)) { return; }
                clearTimeout(timer);
                window.removeEventListener('message', onMsg);
                resolve(e.data);
            }
            window.addEventListener('message', onMsg);
        });
    }

    function isExtensionReady(d) { return d.type === 'sv:ready' && 'protocol' in d; }

    // The runner resolved on some sv:ready; the extension's may be that one or the next.
    function waitForExtensionReady(event) {
        if (event && event.data && isExtensionReady(event.data)) { return Promise.resolve(event.data); }
        return waitForMessage(isExtensionReady, 5000, 'extension sv:ready');
    }

    // Vector features currently on the map (all vector sources).
    function mapFeatures() {
        var features = [];
        var map = frame().contentWindow.SViewer.getMap();
        map.getLayers().forEach(function (layer) {
            var src = layer && layer.getSource && layer.getSource();
            if (src && typeof src.getFeatures === 'function') {
                features = features.concat(src.getFeatures());
            }
        });
        return features;
    }

    // Poll until cond() is true (features load through the bus, then OL).
    function until(cond, ms, what) {
        var start = Date.now();
        return new Promise(function (resolve, reject) {
            (function tick() {
                var v;
                try { v = cond(); } catch (_e) { v = false; }
                if (v) { resolve(v); return; }
                if (Date.now() - start > ms) { reject(new Error('Timeout: ' + what)); return; }
                setTimeout(tick, 50);
            })();
        });
    }

    function sendGeoJSON(fc, autoZoom) {
        frame().contentWindow.postMessage({ type: 'sv:geojson', data: fc, autoZoom: !!autoZoom }, '*');
    }

    // --- sv:ready carries the protocol -------------------------------------

    SV_TESTS.push({
        id: 'superset-ready-protocol',
        label: '?ext=superset → extension sv:ready carries protocol 1 + capabilities array',
        group: 'Superset',
        type: 'visual',
        params: { c: 'test', ext: 'superset' },
        timeout: 10000,
        assert: function (hardConfig, event) {
            return waitForExtensionReady(event).then(function (d) {
                if (d.protocol !== 1) { throw new Error('protocol: expected 1, got ' + JSON.stringify(d.protocol)); }
                if (!Array.isArray(d.capabilities)) { throw new Error('capabilities: expected array, got ' + JSON.stringify(d.capabilities)); }
                if (d.capabilities.indexOf('clear-on-empty') < 0) { throw new Error('capabilities: clear-on-empty missing: ' + JSON.stringify(d.capabilities)); }
            });
        }
    });

    // --- sv:geojson loads features -----------------------------------------

    SV_TESTS.push({
        id: 'superset-geojson-loads',
        label: 'sv:geojson from parent → features on the map',
        group: 'Superset',
        type: 'visual',
        params: { c: 'test', ext: 'superset' },
        timeout: 10000,
        assert: function (hardConfig, event) {
            return waitForExtensionReady(event).then(function () {
                sendGeoJSON(FC, true);
                return until(function () { return mapFeatures().length === 2; }, 5000, '2 features on the map');
            });
        }
    });

    // --- empty FeatureCollection clears the map -----------------------------

    SV_TESTS.push({
        id: 'superset-geojson-empty-clears',
        label: 'empty sv:geojson → features cleared, next FC loads again',
        group: 'Superset',
        type: 'visual',
        params: { c: 'test', ext: 'superset' },
        timeout: 12000,
        assert: function (hardConfig, event) {
            return waitForExtensionReady(event).then(function () {
                sendGeoJSON(FC, true);
                return until(function () { return mapFeatures().length === 2; }, 5000, '2 features on the map');
            }).then(function () {
                sendGeoJSON({ type: 'FeatureCollection', features: [] }, false);
                return until(function () { return mapFeatures().length === 0; }, 5000, 'map cleared');
            }).then(function () {
                sendGeoJSON({ type: 'FeatureCollection', features: [FC.features[1]] }, false);
                return until(function () { return mapFeatures().length === 1; }, 5000, '1 feature after clear');
            });
        }
    });

    // --- invalid payloads are ignored --------------------------------------

    SV_TESTS.push({
        id: 'superset-geojson-invalid-ignored',
        label: 'sv:geojson without a FeatureCollection is ignored',
        group: 'Superset',
        type: 'visual',
        params: { c: 'test', ext: 'superset' },
        timeout: 10000,
        assert: function (hardConfig, event) {
            return waitForExtensionReady(event).then(function () {
                var w = frame().contentWindow;
                w.postMessage({ type: 'sv:geojson', data: { type: 'Feature' } }, '*');
                w.postMessage({ type: 'sv:geojson', data: null }, '*');
                // Then a valid one: only it must show up
                sendGeoJSON(FC, false);
                return until(function () { return mapFeatures().length === 2; }, 5000, 'valid FC loaded after invalid ones');
            });
        }
    });

    // --- click relays sv:click ---------------------------------------------

    SV_TESTS.push({
        id: 'superset-click-relayed',
        label: 'click on a feature → sv:click with scalar properties only',
        group: 'Superset',
        type: 'visual',
        params: { c: 'test', ext: 'superset' },
        timeout: 12000,
        assert: function (hardConfig, event) {
            var w = frame().contentWindow;
            return waitForExtensionReady(event).then(function () {
                // Only Rennes, so the click cannot hit another feature
                sendGeoJSON({ type: 'FeatureCollection', features: [FC.features[0]] }, false);
                return until(function () { return mapFeatures().length === 1; }, 5000, 'feature loaded');
            }).then(function () {
                var map = w.SViewer.getMap();
                var feature = mapFeatures()[0];
                var coord = feature.getGeometry().getCoordinates();
                // Centre on the feature without animation, then render a frame for hit-testing
                map.getView().setCenter(coord);
                map.getView().setZoom(12);
                map.renderSync();
                var clicked = waitForMessage(function (d) { return d.type === 'sv:click'; }, 4000, 'sv:click');
                map.dispatchEvent({ type: 'singleclick', pixel: map.getPixelFromCoordinate(coord), coordinate: coord });
                return clicked;
            }).then(function (d) {
                var p = d.properties || {};
                if (p.name !== 'Rennes' || p.value !== 1) { throw new Error('properties: ' + JSON.stringify(p)); }
                if ('nested' in p) { throw new Error('object property should be dropped: ' + JSON.stringify(p)); }
            });
        }
    });
})();
