
import dotenv from 'dotenv'
dotenv.config()

import express from 'express'
import mongoose from 'mongoose'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'

import authRoutes from './routes/authRoutes.js'
import studentRoutes from './routes/studentRoutes.js'
import teacherRoutes from './routes/teacherRoutes.js'
import subjectRoutes from './routes/subjectRoutes.js'
import attendanceRoutes from './routes/attendanceRoutes.js'

const app = express()

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const PORT = process.env.PORT || 5000

// CORS configuration
app.use(cors({
    origin: [
        'http://localhost:5173',
        process.env.FRONTEND_URL
    ].filter(Boolean)
}))

// Middleware
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.use('/uploads', express.static(
    path.join(__dirname, 'uploads')
))

// API Routes
app.use('/api/auth', authRoutes)
app.use('/api/students', studentRoutes)
app.use('/api/teachers', teacherRoutes)
app.use('/api/subjects', subjectRoutes)
app.use('/api/attendance', attendanceRoutes)

// Home route
app.get('/', (req, res) => {
    res.json({
        message: 'Attendance Management API is running'
    })
})

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK' })
})

// Database connection and server startup
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log('MongoDB connected successfully')

        app.listen(PORT, '0.0.0.0', () => {
            console.log(`Server running on port ${PORT}`)
        })
    })
    .catch(err => {
        console.error('MongoDB connection failed:', err.message)
        process.exit(1)
    })
