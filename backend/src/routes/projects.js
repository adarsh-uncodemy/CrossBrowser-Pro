import { Router } from 'express';
import Project from '../models/Project.js';
import TestRun from '../models/TestRun.js';
import VisualBaseline from '../models/VisualBaseline.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validateTargetUrl } from '../utils/validateTargetUrl.js';

const router = Router();

router.get('/', asyncHandler(async (req, res) => {
  const projects = await Project.find({ owner: req.user._id }).sort({ updatedAt: -1 }).lean();
  res.json({ success: true, projects });
}));

router.post('/', asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const description = String(req.body.description || '').trim();
  const environment = ['development', 'staging', 'production'].includes(req.body.environment) ? req.body.environment : 'staging';
  if (name.length < 2) return res.status(400).json({ success: false, message: 'Project name must contain at least 2 characters.' });
  const url = await validateTargetUrl(String(req.body.url || '').trim());
  const project = await Project.create({ owner: req.user._id, name, url, description, environment });
  res.status(201).json({ success: true, project });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, owner: req.user._id }).lean();
  if (!project) return res.status(404).json({ success: false, message: 'Project not found.' });
  res.json({ success: true, project });
}));

router.patch('/:id', asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.name !== undefined) updates.name = String(req.body.name).trim();
  if (req.body.description !== undefined) updates.description = String(req.body.description).trim();
  if (req.body.environment !== undefined && ['development', 'staging', 'production'].includes(req.body.environment)) updates.environment = req.body.environment;
  if (req.body.url !== undefined) updates.url = await validateTargetUrl(String(req.body.url).trim());
  const project = await Project.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, { $set: updates }, { new: true, runValidators: true });
  if (!project) return res.status(404).json({ success: false, message: 'Project not found.' });
  res.json({ success: true, project });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const project = await Project.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!project) return res.status(404).json({ success: false, message: 'Project not found.' });
  await TestRun.deleteMany({ project: project._id, owner: req.user._id });
  await VisualBaseline.deleteMany({ project: project._id, owner: req.user._id });
  res.json({ success: true, message: 'Project and its test history were deleted.' });
}));

export default router;
