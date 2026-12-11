import 'dotenv/config'
import mongoose from 'mongoose'
import User from './models/User.js'
import { credentials } from './services/core.js'
await mongoose.connect(process.env.MONGO_URI)
try { const input = credentials({ username: process.env.ADMIN_USERNAME, password: process.env.ADMIN_PASSWORD }); if (await User.exists({ username: input.username })) throw Error('Account already exists; no changes made.'); await User.create({ ...input, role: 'admin' }); console.log('Administrator created without deleting existing accounts.') } finally { await mongoose.disconnect() }
