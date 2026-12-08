import mongoose from 'mongoose';

const testResultSchema = new mongoose.Schema({
  id: String,
  name: String,
  category: String,
  status: { type: String, enum: ['passed', 'failed', 'skipped', 'error'], default: 'skipped' },
  durationMs: { type: Number, default: 0 },
  message: { type: String, default: '' },
  details: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { _id: false });

const browserResultSchema = new mongoose.Schema({
  browser: String,
  device: String,
  status: { type: String, enum: ['passed', 'failed', 'error', 'cancelled'], default: 'passed' },
  durationMs: Number,
  screenshot: String,
  visualDiffPath: String,
  visualDiffPercent: Number,
  title: String,
  httpStatus: Number,
  loadTimeMs: Number,
  tests: { type: [testResultSchema], default: [] },
  consoleErrors: { type: [String], default: [] },
  pageErrors: { type: [String], default: [] },
  failedRequests: { type: [String], default: [] }
}, { _id: false });

const testRunSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
  projectName: String,
  targetUrl: { type: String, required: true },
  status: { type: String, enum: ['queued', 'running', 'passed', 'failed', 'cancelled'], default: 'queued', index: true },
  browsers: [{ type: String }],
  viewports: [{ type: String }],
  categories: [{ type: String }],
  startedAt: Date,
  finishedAt: Date,
  durationMs: Number,
  summary: {
    total: { type: Number, default: 0 },
    passed: { type: Number, default: 0 },
    failed: { type: Number, default: 0 },
    skipped: { type: Number, default: 0 },
    errors: { type: Number, default: 0 }
  },
  results: { type: [browserResultSchema], default: [] },
  error: { type: String, default: '' }
}, { timestamps: true });

testRunSchema.index({ owner: 1, createdAt: -1 });
export default mongoose.model('TestRun', testRunSchema);
