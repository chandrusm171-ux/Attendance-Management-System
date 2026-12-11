import 'dotenv/config'
import express from 'express'
import mongoose from 'mongoose'
import cors from 'cors'
import {fileURLToPath} from 'node:url'
import authRoutes from './routes/authRoutes.js'
import studentRoutes from './routes/studentRoutes.js'
import teacherRoutes from './routes/teacherRoutes.js'
import subjectRoutes from './routes/subjectRoutes.js'
import attendanceRoutes from './routes/attendanceRoutes.js'
import checkInRoutes from './routes/checkInRoutes.js'
import User from './models/User.js'
import Student from './models/Student.js'
import Teacher from './models/Teacher.js'
import Attendance from './models/Attendance.js'
import CheckInSession from './models/CheckInSession.js'
const app=express();app.disable('x-powered-by');if(process.env.TRUST_PROXY==='1')app.set('trust proxy',1)
app.use((req,res,next)=>{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');if(req.path.startsWith('/api/'))res.setHeader('Cache-Control','no-store');next()})
const origins=new Set(['http://localhost:5173','http://127.0.0.1:5173',...(process.env.FRONTEND_URL||'').split(',').map(s=>s.trim()).filter(Boolean)])
app.use(cors({origin:(origin,cb)=>cb(null,!origin||origins.has(origin))}))
app.use(express.json({limit:'256kb'}));app.use(express.urlencoded({extended:true,limit:'256kb'}))
app.use('/uploads',express.static(process.env.UPLOAD_DIR||fileURLToPath(new URL('./uploads/',import.meta.url)),{dotfiles:'deny',setHeaders:res=>{res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");res.setHeader('X-Content-Type-Options','nosniff')}}))
for(const [path,router] of Object.entries({auth:authRoutes,students:studentRoutes,teachers:teacherRoutes,subjects:subjectRoutes,attendance:attendanceRoutes,'check-in':checkInRoutes}))app.use('/api/'+path,router)
app.get('/',(req,res)=>res.json({message:'Attendance Management API is running',version:'5'}))
app.get('/api/health',(req,res)=>res.status(mongoose.connection.readyState===1?200:503).json({status:mongoose.connection.readyState===1?'OK':'Unavailable',version:'5'}))
app.use((req,res)=>res.status(404).json({message:'Endpoint not found.'}))
app.use((err,req,res,next)=>{if(res.headersSent)return next(err);const status=err.code===11000?409:err.name==='CastError'||err.name==='ValidationError'||err.name==='MulterError'?400:err.status||500;if(status>=500)console.error('Request failed:',err.name);res.status(status).json({message:err.code===11000?'This record already exists. Choose a different account or identifier.':status>=500?'Server error. Please try again.':err.message})})
export async function start(){
  if(!process.env.MONGO_URI||!process.env.JWT_SECRET||process.env.JWT_SECRET.length<16)throw Error('Set MONGO_URI and a strong JWT_SECRET (at least 16 characters).')
  await mongoose.connect(process.env.MONGO_URI)
  // Explicitly await unique indexes before handling any attendance writes.
  await Promise.all([User,Student,Teacher,Attendance,CheckInSession].map(m=>m.createIndexes()))
  const port=process.env.PORT||5000;const server=app.listen(port,'0.0.0.0',()=>console.log(`SmartAttend V5 API on ${port}`));for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close(()=>mongoose.disconnect().finally(()=>process.exit(0))))
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])start().catch(e=>{console.error('Startup failed:',e.message,'— if duplicate records exist, run npm run audit:data before changing data.');process.exit(1)})
export default app
