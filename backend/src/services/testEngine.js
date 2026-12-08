import { chromium, firefox, webkit } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import TestRun from '../models/TestRun.js';
import Project from '../models/Project.js';
import { validateTargetUrl } from '../utils/validateTargetUrl.js';
import VisualBaseline from '../models/VisualBaseline.js';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

const BROWSER_TYPES = { chromium, firefox, webkit };
const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  laptop: { width: 1280, height: 800 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 390, height: 844 }
};
const ARTIFACTS_DIR = path.resolve(process.cwd(), 'artifacts');
const cancelledRuns = new Set();
let executionQueue = Promise.resolve();

export function requestRunCancellation(runId) {
  cancelledRuns.add(String(runId));
}

function makeTest(id, name, category, status, message = '', durationMs = 0, details = {}) {
  return { id, name, category, status, message, durationMs, details };
}

async function testOneCombination(run, browserName, viewportName) {
  const tests = [];
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];
  const viewport = VIEWPORTS[viewportName] || VIEWPORTS.desktop;
  const started = Date.now();
  let browser;
  let context;
  let page;
  let screenshot = '';
  let visualDiffPath = '';
  let visualDiffPercent = null;
  let title = '';
  let httpStatus = 0;
  let loadTimeMs = 0;

  try {
    browser = await BROWSER_TYPES[browserName].launch({ headless: true });
    context = await browser.newContext({ viewport, deviceScaleFactor: viewportName === 'mobile' ? 2 : 1, ignoreHTTPSErrors: false });
    page = await context.newPage();
    const timeout = Math.max(5000, Number(process.env.TEST_TIMEOUT_MS) || 30000);
    page.setDefaultTimeout(timeout);
    // Re-check every network destination, including redirect targets, to reduce SSRF exposure.
    await page.route('**/*', async (route) => {
      const requestUrl = route.request().url();
      if (!/^https?:\/\//i.test(requestUrl)) return route.continue();
      try { await validateTargetUrl(requestUrl); return route.continue(); }
      catch { return route.abort('blockedbyclient'); }
    });
    page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 500)); });
    page.on('pageerror', (error) => pageErrors.push(String(error.message || error).slice(0, 500)));
    page.on('requestfailed', (request) => {
      const failure = request.failure()?.errorText || 'Request failed';
      failedRequests.push(`${request.method()} ${request.url()} — ${failure}`.slice(0, 700));
    });
    page.on('response', (response) => {
      if (response.status() >= 400) failedRequests.push(`${response.status()} ${response.url()}`.slice(0, 700));
    });

    const navStart = Date.now();
    let response;
    let navigationError = '';
    try {
      response = await page.goto(run.targetUrl, { waitUntil: 'domcontentloaded', timeout });
      httpStatus = response?.status() || 0;
      await page.waitForLoadState('load', { timeout: Math.min(timeout, 10000) }).catch(() => {});
    } catch (error) {
      navigationError = error.message || 'Navigation failed';
    }
    loadTimeMs = Date.now() - navStart;

    if (navigationError) {
      tests.push(makeTest('page-load', 'Page loads successfully', 'functional', 'failed', navigationError, loadTimeMs));
    } else if (httpStatus >= 400) {
      tests.push(makeTest('page-load', 'Page loads successfully', 'functional', 'failed', `The server returned HTTP ${httpStatus}.`, loadTimeMs, { httpStatus }));
    } else {
      tests.push(makeTest('page-load', 'Page loads successfully', 'functional', 'passed', `Page responded with HTTP ${httpStatus || 'unknown'}.`, loadTimeMs, { httpStatus }));
    }

    if (page && !navigationError) {
      title = await page.title().catch(() => '');
      if (run.categories.includes('functional')) {
        const bodyExists = await page.locator('body').count().then((count) => count > 0).catch(() => false);
        tests.push(makeTest('document-render', 'Document renders', 'functional', bodyExists ? 'passed' : 'failed', bodyExists ? 'A document body was detected.' : 'The page did not expose a document body.'));
        tests.push(makeTest('page-title', 'Page has a title', 'functional', title.trim() ? 'passed' : 'failed', title.trim() ? title : 'The document title is empty.'));
        const controls = await page.locator('a[href], button, input, select, textarea, [role="button"]').count().catch(() => 0);
        tests.push(makeTest('interactive-elements', 'Interactive elements detected', 'functional', 'passed', `${controls} interactive element(s) found.`, 0, { count: controls }));
        const brokenImages = await page.locator('img').evaluateAll((images) => images.filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.currentSrc || img.src).slice(0, 20)).catch(() => []);
        tests.push(makeTest('images-load', 'Images load successfully', 'functional', brokenImages.length ? 'failed' : 'passed', brokenImages.length ? `${brokenImages.length} image(s) appear broken.` : 'No broken image elements detected.', 0, { brokenImages }));
      }
      if (run.categories.includes('responsive')) {
        const layout = await page.evaluate(() => ({
          viewportWidth: document.documentElement.clientWidth,
          documentWidth: document.documentElement.scrollWidth,
          viewportHeight: document.documentElement.clientHeight,
          documentHeight: document.documentElement.scrollHeight
        })).catch(() => null);
        const overflow = layout && layout.documentWidth > layout.viewportWidth + 2;
        tests.push(makeTest('horizontal-overflow', 'No horizontal overflow', 'responsive', overflow ? 'failed' : 'passed', overflow ? `Content is ${layout.documentWidth - layout.viewportWidth}px wider than the viewport.` : 'No horizontal page overflow detected.', 0, layout || {}));
      }
      if (run.categories.includes('console')) {
        tests.push(makeTest('console-errors', 'Browser console is clean', 'console', consoleErrors.length ? 'failed' : 'passed', consoleErrors.length ? `${consoleErrors.length} console error(s) detected.` : 'No console errors detected.', 0, { errors: consoleErrors.slice(0, 10) }));
        tests.push(makeTest('page-errors', 'No uncaught JavaScript errors', 'console', pageErrors.length ? 'failed' : 'passed', pageErrors.length ? `${pageErrors.length} uncaught error(s) detected.` : 'No uncaught page errors detected.', 0, { errors: pageErrors.slice(0, 10) }));
      }
      if (run.categories.includes('network')) {
        tests.push(makeTest('network-requests', 'Network requests succeed', 'network', failedRequests.length ? 'failed' : 'passed', failedRequests.length ? `${failedRequests.length} failed or error HTTP request(s) detected.` : 'No failed requests or HTTP error responses detected.', 0, { failures: failedRequests.slice(0, 15) }));
      }
      if (run.categories.includes('performance')) {
        const timing = await page.evaluate(() => {
          const nav = performance.getEntriesByType('navigation')[0];
          return nav ? { domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd), loadEventMs: Math.round(nav.loadEventEnd), transferSize: nav.transferSize || 0 } : null;
        }).catch(() => null);
        const passed = loadTimeMs < 10000;
        tests.push(makeTest('page-load-time', 'Initial page load under 10 seconds', 'performance', passed ? 'passed' : 'failed', `Navigation completed in ${(loadTimeMs / 1000).toFixed(2)}s.`, loadTimeMs, timing || {}));
      }
      if (run.categories.includes('visual')) {
        const folder = path.join(ARTIFACTS_DIR, String(run._id));
        await fs.mkdir(folder, { recursive: true });
        const fileName = `${browserName}-${viewportName}.png`;
        const absolutePath = path.join(folder, fileName);
        let screenshotBuffer;
        try { screenshotBuffer = await page.screenshot({ fullPage: true, animations: 'disabled', timeout: 15000 }); }
        catch { screenshotBuffer = await page.screenshot({ fullPage: false, timeout: 10000 }); }
        await fs.writeFile(absolutePath, screenshotBuffer);
        screenshot = `/artifacts/${run._id}/${fileName}`;
        tests.push(makeTest('screenshot-captured', 'Visual evidence captured', 'visual', 'passed', 'A screenshot was saved for this browser and viewport.'));

        const baseline = await VisualBaseline.findOne({ owner: run.owner, project: run.project, browser: browserName, viewport: viewportName }).lean();
        if (!baseline) {
          tests.push(makeTest('visual-regression', 'Visual regression comparison', 'visual', 'skipped', 'No baseline is saved for this browser and viewport yet. Use “Set as baseline” on this execution, then run the test again.'));
        } else {
          try {
            const currentPng = PNG.sync.read(screenshotBuffer);
            const baselinePng = PNG.sync.read(await fs.readFile(baseline.filePath));
            if (currentPng.width !== baselinePng.width || currentPng.height !== baselinePng.height) {
              visualDiffPercent = 100;
              tests.push(makeTest('visual-regression', 'Visual regression comparison', 'visual', 'failed', `Screenshot dimensions changed from ${baselinePng.width}×${baselinePng.height} to ${currentPng.width}×${currentPng.height}.`, 0, { baseline: { width: baselinePng.width, height: baselinePng.height }, current: { width: currentPng.width, height: currentPng.height } }));
            } else {
              const diff = new PNG({ width: currentPng.width, height: currentPng.height });
              const diffPixels = pixelmatch(baselinePng.data, currentPng.data, diff.data, currentPng.width, currentPng.height, { threshold: 0.12, includeAA: false });
              visualDiffPercent = Number(((diffPixels / (currentPng.width * currentPng.height)) * 100).toFixed(3));
              if (diffPixels > 0) {
                const diffFolder = path.join(folder, 'diffs');
                await fs.mkdir(diffFolder, { recursive: true });
                const diffName = `${browserName}-${viewportName}-diff.png`;
                await fs.writeFile(path.join(diffFolder, diffName), PNG.sync.write(diff));
                visualDiffPath = `/artifacts/${run._id}/diffs/${diffName}`;
              }
              const tolerance = Number(baseline.tolerancePercent ?? 0.5);
              const visualStatus = visualDiffPercent <= tolerance ? 'passed' : 'failed';
              tests.push(makeTest('visual-regression', 'Visual regression comparison', 'visual', visualStatus, `${visualDiffPercent}% of pixels differ (allowed: ${tolerance}%).`, 0, { diffPercent: visualDiffPercent, tolerancePercent: tolerance, diffImage: visualDiffPath || null }));
            }
          } catch (error) {
            tests.push(makeTest('visual-regression', 'Visual regression comparison', 'visual', 'error', `Baseline comparison could not be completed: ${error.message}`));
          }
        }
      }
    } else {
      for (const category of run.categories) {
        if (category !== 'functional') tests.push(makeTest(`${category}-not-run`, `${category} checks`, category, 'skipped', 'Skipped because the page could not be opened.'));
      }
    }

    const failed = tests.some((test) => test.status === 'failed' || test.status === 'error');
    return {
      browser: browserName, device: viewportName, status: failed ? 'failed' : 'passed',
      durationMs: Date.now() - started, screenshot, visualDiffPath, visualDiffPercent, title, httpStatus, loadTimeMs,
      tests, consoleErrors: consoleErrors.slice(0, 30), pageErrors: pageErrors.slice(0, 30), failedRequests: failedRequests.slice(0, 30)
    };
  } catch (error) {
    return {
      browser: browserName, device: viewportName, status: 'error', durationMs: Date.now() - started,
      screenshot, visualDiffPath, visualDiffPercent, title, httpStatus, loadTimeMs,
      tests: [...tests, makeTest('browser-execution', 'Browser execution', 'system', 'error', error.message || 'Browser execution failed.')],
      consoleErrors, pageErrors, failedRequests
    };
  } finally {
    await context?.close().catch(() => {});
    await browser?.close().catch(() => {});
  }
}

export async function executeTestRun(runId) {
  const run = await TestRun.findById(runId);
  if (!run) return;
  if (run.status === 'cancelled') { cancelledRuns.delete(String(runId)); return; }
  const startedAt = new Date();
  run.status = 'running';
  run.startedAt = startedAt;
  run.error = '';
  await run.save();
  const results = [];
  try {
    for (const browserName of run.browsers) {
      for (const viewportName of run.viewports) {
        if (cancelledRuns.has(String(runId))) break;
        const current = await TestRun.findById(runId).select('status');
        if (!current || current.status === 'cancelled') break;
        const result = await testOneCombination(run, browserName, viewportName);
        results.push(result);
        const flat = results.flatMap((item) => item.tests);
        await TestRun.updateOne({ _id: runId }, {
          $set: {
            results,
            summary: {
              total: flat.length,
              passed: flat.filter((t) => t.status === 'passed').length,
              failed: flat.filter((t) => t.status === 'failed').length,
              skipped: flat.filter((t) => t.status === 'skipped').length,
              errors: flat.filter((t) => t.status === 'error').length
            }
          }
        });
      }
      if (cancelledRuns.has(String(runId))) break;
    }
    const fresh = await TestRun.findById(runId);
    if (!fresh || fresh.status === 'cancelled' || cancelledRuns.has(String(runId))) {
      if (fresh) { fresh.status = 'cancelled'; fresh.finishedAt = new Date(); fresh.durationMs = Date.now() - startedAt.getTime(); await fresh.save(); }
      return;
    }
    const flat = results.flatMap((item) => item.tests);
    fresh.results = results;
    fresh.summary = {
      total: flat.length,
      passed: flat.filter((t) => t.status === 'passed').length,
      failed: flat.filter((t) => t.status === 'failed').length,
      skipped: flat.filter((t) => t.status === 'skipped').length,
      errors: flat.filter((t) => t.status === 'error').length
    };
    fresh.status = results.some((item) => item.status === 'failed' || item.status === 'error') ? 'failed' : 'passed';
    fresh.finishedAt = new Date();
    fresh.durationMs = Date.now() - startedAt.getTime();
    await fresh.save();
    await Project.updateOne({ _id: fresh.project }, { $set: { lastTestAt: new Date() } });
  } catch (error) {
    await TestRun.updateOne({ _id: runId }, { $set: { status: 'failed', error: error.message || 'Test execution failed.', finishedAt: new Date(), durationMs: Date.now() - startedAt.getTime() } });
  } finally {
    cancelledRuns.delete(String(runId));
  }
}

// Serialize queued runs in this single-process MVP to prevent browser sessions from exhausting local resources.
export function enqueueTestRun(runId) {
  executionQueue = executionQueue.then(() => executeTestRun(runId)).catch((error) => {
    console.error('Queued test run failed:', error);
  });
  return executionQueue;
}
