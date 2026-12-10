(function() {
    'use strict';

    var activeTestId = null;

    // ------ Build panel -------------------------------------------------------

    function buildPanel() {
        var panel = document.getElementById('sv-panel');
        panel.innerHTML = '';
        var groups = {};
        window.SV_TESTS.forEach(function(t) {
            if (!groups[t.group]) groups[t.group] = [];
            groups[t.group].push(t);
        });
        var globalNum = 1;
        Object.keys(groups).forEach(function(g) {
            var header = document.createElement('div');
            header.className = 'sv-group-header';
            header.textContent = g;
            panel.appendChild(header);
            groups[g].forEach(function(t) {
                t._num = globalNum++;
                var row = document.createElement('div');
                row.className = 'sv-test-row';
                row.id = 'row-' + t.id;
                row.innerHTML =
                    '<span class="sv-test-status">·</span>' +
                    '<div style="flex:1">' +
                        '<div class="sv-test-label"><span class="sv-test-num">' + t._num + '</span> ' + escHtml(t.label) + '</div>' +
                        '<div class="sv-test-detail"></div>' +
                    '</div>';
                row.addEventListener('click', function() { selectTest(t); });
                panel.appendChild(row);
            });
        });
    }

    // ------ Select + run single test ------------------------------------------

    function selectTest(test) {
        if (activeTestId) {
            var prev = document.getElementById('row-' + activeTestId);
            if (prev) prev.classList.remove('active');
        }
        activeTestId = test.id;
        var row = document.getElementById('row-' + test.id);
        if (row) row.classList.add('active');

        document.getElementById('sv-test-frame').style.display = 'block';
        document.getElementById('sv-empty').style.display = 'none';

        SVRunner.renderRunning(test);
        SVRunner.run(test).then(function(result) {
            SVRunner.renderResult(result);
        });
    }

    // ------ Run all / run group -----------------------------------------------

    document.getElementById('btn-run-all').addEventListener('click', function() {
        runGroup(null);
    });

    document.getElementById('btn-run-group').addEventListener('click', function() {
        if (activeTestId) {
            var test = window.SV_TESTS.filter(function(t) { return t.id === activeTestId; })[0];
            if (test) runGroup(test.group);
        }
    });

    function runGroup(group) {
        var label = document.getElementById('sv-summary');
        label.textContent = 'running…';
        // The iframe must be visible: a display:none map has no size, renders nothing
        // and requests no tiles (tile-dependent tests would silently never trigger).
        document.getElementById('sv-test-frame').style.display = 'block';
        document.getElementById('sv-empty').style.display = 'none';
        return SVRunner.runAll(group).then(function(results) {
            var pass = results.filter(function(r) { return r.pass; }).length;
            label.textContent = pass + '/' + results.length + ' passed';
            label.style.color = (pass === results.length) ? '#4caf50' : '#f44336';
            return results;
        });
    }

    // ------ Headless hook -----------------------------------------------------
    // ?autorun=1            run every test on load
    // ?skip=Live,Embed      exclude these groups (comma-separated)
    // On completion, results are published for headless drivers (tests/headless.js):
    //   window.SV_TEST_RESULTS = { passed, failed, total, results: [{id, group, label, pass, detail, ms}] }
    //   document.title starts with "SV_TESTS_DONE"

    function skippedGroups() {
        var m = /[?&]skip=([^&]*)/.exec(window.location.search);
        if (!m) return [];
        return decodeURIComponent(m[1]).split(',').map(function(s) { return s.trim(); }).filter(Boolean);
    }

    function publishResults(results) {
        var passed = results.filter(function(r) { return r.pass; }).length;
        window.SV_TEST_RESULTS = {
            passed: passed,
            failed: results.length - passed,
            total: results.length,
            results: results.map(function(r) {
                return { id: r.test.id, group: r.test.group, label: r.test.label, pass: r.pass, detail: r.detail, ms: r.ms };
            })
        };
        document.title = 'SV_TESTS_DONE ' + passed + '/' + results.length;
    }

    // ------ Helpers -----------------------------------------------------------

    function escHtml(s) {
        return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    }

    buildPanel();

    if (/[?&]autorun=1/.test(window.location.search)) {
        var skip = skippedGroups();
        var filter = skip.length ? function(t) { return skip.indexOf(t.group) === -1; } : null;
        runGroup(filter).then(publishResults);
    }

})();
