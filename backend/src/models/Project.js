import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  url: { type: String, required: true, trim: true },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  environment: { type: String, enum: ['development', 'staging', 'production'], default: 'staging' },
  lastTestAt: { type: Date, default: null }
}, { timestamps: true });

projectSchema.index({ owner: 1, updatedAt: -1 });
export default mongoose.model('Project', projectSchema);
