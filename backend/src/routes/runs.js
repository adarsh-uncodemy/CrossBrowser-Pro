import { Router } from 'express';
import PDFDocument from 'pdfkit';
import fs from 'node:fs/promises';
import path from 'node:path';
import Project from '../models/Project.js';
import TestRun from '../models/TestRun.js';
import VisualBaseline from '../models/VisualBaseline.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validateTargetUrl } from '../utils/validateTargetUrl.js';
import { enqueueTestRun, requestRunCancellation } from '../services/testEngine.js';

const router = Router();
const allowedBrowsers = ['chromium', 'firefox', 'webkit'];
const allowedViewports = ['desktop', 'laptop', 'tablet', 'mobile'];
const allowedCategories = ['functional', 'responsive', 'visual', 'performance', 'console', 'network'];

router.get('/', asyncHandler(async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 30));
  const runs = await TestRun.find({ owner: req.user._id }).sort({ createdAt: -1 }).limit(limit).lean();
  res.json({ success: true, runs });
}));

router.post('/', asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.body.projectId, owner: req.user._id });
  if (!project) return res.status(404).json({ success: false, message: 'Choose a valid project before starting a test.' });
  const browsers = [...new Set((Array.isArray(req.body.browsers) ? req.body.browsers : ['chromium']).filter((v) => allowedBrowsers.includes(v)))];
  const viewports = [...new Set((Array.isArray(req.body.viewports) ? req.body.viewports : ['desktop']).filter((v) => allowedViewports.includes(v)))];
  const categories = [...new Set((Array.isArray(req.body.categories) ? req.body.categories : allowedCategories).filter((v) => allowedCategories.includes(v)))];
  if (!browsers.length || !viewports.length || !categories.length) return res.status(400).json({ success: false, message: 'Select at least one browser, viewport and test category.' });
  if (browsers.length * viewports.length > 12) return res.status(400).json({ success: false, message: 'A test run is limited to 12 browser/viewport combinations.' });
  const targetUrl = await validateTargetUrl(project.url);
  const run = await TestRun.create({
    owner: req.user._id, project: project._id, projectName: project.name, targetUrl,
    browsers, viewports, categories, status: 'queued'
  });
  setImmediate(() => enqueueTestRun(run._id));
  res.status(202).json({ success: true, run, message: 'Test run queued. Results will appear as each browser finishes.' });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const run = await TestRun.findOne({ _id: req.params.id, owner: req.user._id }).lean();
  if (!run) return res.status(404).json({ success: false, message: 'Test run not found.' });
  res.json({ success: true, run });
}));

router.post('/:id/cancel', asyncHandler(async (req, res) => {
  const run = await TestRun.findOne({ _id: req.params.id, owner: req.user._id });
  if (!run) return res.status(404).json({ success: false, message: 'Test run not found.' });
  if (!['queued', 'running'].includes(run.status)) return res.status(409).json({ success: false, message: 'Only queued or running tests can be cancelled.' });
  requestRunCancellation(run._id);
  run.status = 'cancelled';
  run.finishedAt = new Date();
  await run.save();
  res.json({ success: true, message: 'Cancellation requested.' });
}));

router.post('/:id/baseline', asyncHandler(async (req, res) => {
  const run = await TestRun.findOne({ _id: req.params.id, owner: req.user._id });
  if (!run) return res.status(404).json({ success: false, message: 'Test run not found.' });
  const browser = String(req.body.browser || '');
  const viewport = String(req.body.viewport || '');
  if (!allowedBrowsers.includes(browser) || !allowedViewports.includes(viewport)) {
    return res.status(400).json({ success: false, message: 'Choose a valid browser and viewport combination.' });
  }
  const result = run.results.find((item) => item.browser === browser && item.device === viewport && item.screenshot);
  if (!result) return res.status(409).json({ success: false, message: 'A screenshot for this browser and viewport is not available yet.' });
  const sourcePath = path.resolve(process.cwd(), 'artifacts', String(run._id), `${browser}-${viewport}.png`);
  await fs.access(sourcePath);
  const baselineFolder = path.resolve(process.cwd(), 'artifacts', 'baselines', String(run.project));
  await fs.mkdir(baselineFolder, { recursive: true });
  const baselinePath = path.join(baselineFolder, `${browser}-${viewport}.png`);
  await fs.copyFile(sourcePath, baselinePath);
  const { PNG } = await import('pngjs');
  const image = PNG.sync.read(await fs.readFile(baselinePath));
  const baseline = await VisualBaseline.findOneAndUpdate(
    { owner: req.user._id, project: run.project, browser, viewport },
    { $set: { filePath: baselinePath, width: image.width, height: image.height, tolerancePercent: 0.5, capturedAt: new Date() } },
    { new: true, upsert: true, runValidators: true }
  );
  res.status(201).json({ success: true, message: 'Visual baseline saved. Future runs will compare against this screenshot.', baseline: { browser: baseline.browser, viewport: baseline.viewport, width: baseline.width, height: baseline.height, tolerancePercent: baseline.tolerancePercent, capturedAt: baseline.capturedAt } });
}));

router.get('/:id/report.pdf', asyncHandler(async (req, res) => {
  const run = await TestRun.findOne({ _id: req.params.id, owner: req.user._id }).lean();
  if (!run) return res.status(404).json({ success: false, message: 'Test run not found.' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="crossbrowser-report-${String(run._id).slice(-8)}.pdf"`);
  const doc = new PDFDocument({ margin: 48, size: 'A4' });
  doc.pipe(res);
  doc.fontSize(22).fillColor('#171b33').text('CrossBrowser Pro', { continued: true }).fontSize(11).fillColor('#6b7280').text('   TEST REPORT');
  doc.moveDown(1.2).fontSize(17).fillColor('#171b33').text(run.projectName || 'Website test');
  doc.fontSize(9).fillColor('#64748b').text(`Target: ${run.targetUrl}`);
  doc.text(`Run ID: ${run._id}   |   Created: ${new Date(run.createdAt).toLocaleString()}`);
  doc.text(`Status: ${String(run.status).toUpperCase()}   |   Duration: ${run.durationMs ? (run.durationMs / 1000).toFixed(1) + 's' : '—'}`);
  doc.moveDown().fontSize(12).fillColor('#171b33').text('Summary');
  doc.fontSize(10).fillColor('#475569').text(`Total: ${run.summary?.total || 0}    Passed: ${run.summary?.passed || 0}    Failed: ${run.summary?.failed || 0}    Skipped: ${run.summary?.skipped || 0}    Errors: ${run.summary?.errors || 0}`);
  doc.moveDown().fontSize(12).fillColor('#171b33').text('Browser results');
  for (const result of run.results || []) {
    if (doc.y > 700) doc.addPage();
    doc.moveDown(0.4).fontSize(11).fillColor('#171b33').text(`${result.browser} / ${result.device} — ${String(result.status).toUpperCase()}`);
    doc.fontSize(9).fillColor('#64748b').text(`HTTP ${result.httpStatus || '—'} | Load ${(result.loadTimeMs || 0)}ms | ${result.title || 'No page title'}`);
    for (const test of result.tests || []) {
      if (doc.y > 730) doc.addPage();
      const marker = test.status === 'passed' ? 'PASS' : test.status.toUpperCase();
      doc.fontSize(9).fillColor(test.status === 'passed' ? '#15803d' : '#b45309').text(`${marker}  ${test.name}`, { continued: true });
      doc.fillColor('#64748b').text(` — ${test.message || ''}`);
    }
  }
  doc.moveDown().fontSize(8).fillColor('#94a3b8').text('Generated by CrossBrowser Pro. Automated checks should be reviewed alongside manual quality assurance.');
  doc.end();
}));

export default router;
