import { Router } from 'express';
import Project from '../models/Project.js';
import TestRun from '../models/TestRun.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/overview', asyncHandler(async (req, res) => {
  const [projects, runs, grouped] = await Promise.all([
    Project.countDocuments({ owner: req.user._id }),
    TestRun.find({ owner: req.user._id }).sort({ createdAt: -1 }).limit(8).lean(),
    TestRun.aggregate([
      { $match: { owner: req.user._id } },
      { $group: { _id: null, totalRuns: { $sum: 1 }, passedRuns: { $sum: { $cond: [{ $eq: ['$status', 'passed'] }, 1, 0] } }, failedRuns: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] } }, tests: { $sum: '$summary.total' }, passed: { $sum: '$summary.passed' }, failed: { $sum: '$summary.failed' } } }
    ])
  ]);
  const totals = grouped[0] || { totalRuns: 0, passedRuns: 0, failedRuns: 0, tests: 0, passed: 0, failed: 0 };
  const successRate = totals.tests ? Math.round((totals.passed / totals.tests) * 100) : 0;
  res.json({ success: true, overview: { projects, ...totals, successRate, recentRuns: runs } });
}));

router.get('/issues', asyncHandler(async (req, res) => {
  const runs = await TestRun.find({ owner: req.user._id, results: { $exists: true, $ne: [] } }).sort({ createdAt: -1 }).limit(60).lean();
  const issues = [];
  for (const run of runs) {
    for (const browserResult of run.results || []) {
      for (const test of browserResult.tests || []) {
        if (['failed', 'error'].includes(test.status)) {
          issues.push({
            id: `${run._id}-${browserResult.browser}-${browserResult.device}-${test.id}`,
            runId: run._id,
            projectName: run.projectName,
            targetUrl: run.targetUrl,
            browser: browserResult.browser,
            device: browserResult.device,
            category: test.category,
            title: test.name,
            status: test.status,
            message: test.message,
            screenshot: browserResult.screenshot,
            createdAt: run.createdAt
          });
        }
      }
    }
  }
  res.json({ success: true, issues: issues.slice(0, 250) });
}));

export default router;
