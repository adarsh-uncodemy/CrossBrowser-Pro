import mongoose from 'mongoose';

const visualBaselineSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
  browser: { type: String, enum: ['chromium', 'firefox', 'webkit'], required: true },
  viewport: { type: String, enum: ['desktop', 'laptop', 'tablet', 'mobile'], required: true },
  filePath: { type: String, required: true },
  width: Number,
  height: Number,
  tolerancePercent: { type: Number, default: 0.5 },
  capturedAt: { type: Date, default: Date.now }
}, { timestamps: true });

visualBaselineSchema.index({ owner: 1, project: 1, browser: 1, viewport: 1 }, { unique: true });
export default mongoose.model('VisualBaseline', visualBaselineSchema);
