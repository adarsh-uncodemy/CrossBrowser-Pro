import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase } from './config/db.js';
import User from './models/User.js';
import Project from './models/Project.js';

await connectDatabase();
const email = 'demo@crossbrowser.pro';
let user = await User.findOne({ email });
if (!user) user = await User.create({ name: 'Demo Tester', email, passwordHash: await bcrypt.hash('Demo@12345', 12) });
let project = await Project.findOne({ owner: user._id, name: 'Uncodemy Sample Website' });
if (!project) project = await Project.create({ owner: user._id, name: 'Uncodemy Sample Website', url: 'https://uncodemy.com', description: 'Sample website project for trying cross-browser checks.', environment: 'production' });
console.log('Demo account ready: demo@crossbrowser.pro / Demo@12345');
console.log(`Sample project: ${project.name} (${project.url})`);
await mongoose.disconnect();
