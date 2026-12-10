#!/usr/bin/env node
/**
 * Headless driver for the browser test suite (tests/index.html).
 *
 * Opens the suite in the system Firefox (WebDriver BiDi, via puppeteer-core — no
 * browser download), runs it with ?autorun=1, waits for the results published by
 * tests/ui.js, prints a report and exits 1 if any test failed.
 *
 * Usage:
 *   npm run test:browser
 *   SV_TEST_URL=https://host/sviewer/tests/ npm run test:browser
 *   SV_TEST_SKIP=Live,Embed npm run test:browser     (default: Live)
 *   SV_TEST_SKIP= npm run test:browser               (run everything, needs internet)
 *   FIREFOX_BIN=/path/to/firefox npm run test:browser
 *   SV_TEST_TIMEOUT=300000 npm run test:browser      (ms, default 180000)
 */
'use strict';

const puppeteer = require('puppeteer-core');

const BASE = process.env.SV_TEST_URL || 'http://localhost/sviewer/tests/';
const SKIP = process.env.SV_TEST_SKIP !== undefined ? process.env.SV_TEST_SKIP : 'Live';
const FIREFOX = process.env.FIREFOX_BIN || '/usr/bin/firefox';
const TIMEOUT = Number(process.env.SV_TEST_TIMEOUT) || 180000;

function suiteUrl() {
    const url = new URL(BASE);
    url.searchParams.set('autorun', '1');
    if (SKIP) url.searchParams.set('skip', SKIP);
    return url.toString();
}

async function main() {
    const url = suiteUrl();
    console.log('Suite:   ' + url);
    console.log('Browser: ' + FIREFOX + ' (headless)');

    const browser = await puppeteer.launch({
        browser: 'firefox',
        executablePath: FIREFOX,
        headless: true,
    });

    let exitCode = 1;
    try {
        const page = await browser.newPage();
        // Large viewport so the iframe-rendered maps behave like a desktop session
        await page.setViewport({ width: 1400, height: 900 });
        page.on('pageerror', err => console.error('[page error] ' + err.message));
        // A modal dialog (e.g. the window.prompt() clipboard fallback) freezes the whole
        // tab in headless mode: log it and dismiss it so the suite keeps running.
        page.on('dialog', dialog => {
            console.error('[dialog ' + dialog.type() + '] dismissed: ' + dialog.message());
            dialog.dismiss().catch(() => {});
        });

        await page.goto(url, { waitUntil: 'load' });
        try {
            await page.waitForFunction(() => !!window.SV_TEST_RESULTS, { timeout: TIMEOUT, polling: 500 });
        } catch (err) {
            // Timeout: report where the suite got stuck (rows still running or never started)
            const rows = await page.evaluate(() => Array.from(document.querySelectorAll('.sv-test-row')).map(row => ({
                label: row.querySelector('.sv-test-label').textContent.trim(),
                status: row.querySelector('.sv-test-status').className.replace('sv-test-status', '').trim() || 'pending',
            })));
            const running = rows.filter(r => r.status === 'running');
            const done = rows.filter(r => r.status === 'pass' || r.status === 'fail');
            console.error('\nTimed out after ' + TIMEOUT + ' ms — ' + done.length + '/' + rows.length + ' tests finished.');
            running.forEach(r => console.error('  stuck: ' + r.label));
            rows.filter(r => r.status === 'fail').forEach(r => console.error('  failed: ' + r.label));
            throw err;
        }
        const report = await page.evaluate(() => window.SV_TEST_RESULTS);

        let currentGroup = null;
        for (const r of report.results) {
            if (r.group !== currentGroup) {
                currentGroup = r.group;
                console.log('\n' + currentGroup);
            }
            const mark = r.pass ? '  ✓' : '  ✗';
            const detail = r.pass ? '' : '  → ' + r.detail;
            console.log(mark + ' ' + r.label + ' (' + r.ms + ' ms)' + detail);
        }
        console.log('\n' + report.passed + '/' + report.total + ' passed' +
            (SKIP ? ' (skipped groups: ' + SKIP + ')' : ''));
        exitCode = report.failed === 0 ? 0 : 1;
    } finally {
        await browser.close();
    }
    return exitCode;
}

main().then(
    code => process.exit(code),
    err => { console.error('Headless run failed: ' + (err && err.message || err)); process.exit(2); }
);
