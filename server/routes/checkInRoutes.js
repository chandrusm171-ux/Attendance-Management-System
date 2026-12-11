import safeRouter from '../services/router.js'
import CheckInSession from '../models/CheckInSession.js'
import Teacher from '../models/Teacher.js'
import Attendance from '../models/Attendance.js'
import {protect,authorize} from '../middleware/authMiddleware.js'
import {teacherFor,studentFor,teacherSubject,attendanceUpsert} from './attendanceRoutes.js'
import {fail,today,sameDepartment} from '../services/core.js'
import {makeCode,hashCode,qrMatrix} from '../services/qr.js'
const router=safeRouter()
router.post('/sessions',protect,authorize('teacher'),async(req,res)=>{
  const t=await teacherFor(req.user),subject=await teacherSubject(t,req.body.subjectId),minutes=Number(req.body.minutes||5)
  if(![2,5,10,15].includes(minutes))throw fail(400,'Choose 2, 5, 10 or 15 minutes.')
  let url;try{const allowed=['http://localhost:5173','http://127.0.0.1:5173',...(process.env.FRONTEND_URL||'').split(',').map(v=>v.trim())];const origin=allowed.includes(req.body.origin)?req.body.origin:process.env.FRONTEND_URL?.split(',')[0]?.trim();url=new URL('/student/check-in',origin);if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname)))throw Error()}catch{throw fail(400,'A valid HTTPS frontend URL (or localhost) is required.')}
  const code=makeCode();url.searchParams.set('code',code);const matrix=qrMatrix(url.toString());const date=today(),expiresAt=new Date(Date.now()+minutes*60000)
  await CheckInSession.updateMany({teacherId:t._id,subjectId:subject._id,closedAt:null,expiresAt:{$gt:new Date()}},{$set:{closedAt:new Date()}})
  const session=await CheckInSession.create({teacherId:t._id,subjectId:subject._id,date,expiresAt,codeHash:hashCode(code)})
  res.status(201).json({id:session._id,code,url:url.toString(),matrix,expiresAt,date})
})
router.get('/sessions',protect,authorize('teacher'),async(req,res)=>{const t=await teacherFor(req.user);res.json(await CheckInSession.find({teacherId:t._id,closedAt:null,expiresAt:{$gt:new Date()}}).select('-codeHash').populate('subjectId','subjectName'))})
router.get('/sessions/:id',protect,authorize('teacher'),async(req,res)=>{const t=await teacherFor(req.user),s=await CheckInSession.findOne({_id:req.params.id,teacherId:t._id});if(!s)throw fail(404,'Session not found.');const count=await Attendance.countDocuments({subjectId:s.subjectId,date:s.date,teacherId:t._id,status:'Present'});res.json({count,expiresAt:s.expiresAt,closedAt:s.closedAt})})
router.delete('/sessions/:id',protect,authorize('teacher'),async(req,res)=>{const t=await teacherFor(req.user);const s=await CheckInSession.findOneAndUpdate({_id:req.params.id,teacherId:t._id},{$set:{closedAt:new Date()}});if(!s)throw fail(404,'Session not found.');res.json({message:'Session closed.'})})
router.post('/redeem',protect,authorize('student'),async(req,res)=>{
  const code=String(req.body.code||'').trim();if(!/^[a-f0-9]{16}$/i.test(code))throw fail(400,'Enter the 16-character session code.')
  const s=await CheckInSession.findOne({codeHash:hashCode(code),closedAt:null,expiresAt:{$gt:new Date()}});if(!s||s.date!==today())throw fail(400,'This session has expired or is closed.')
  const student=await studentFor(req.user),t=await Teacher.findById(s.teacherId);if(!t)throw fail(400,'The session is no longer available.');const subject=await teacherSubject(t,s.subjectId)
  if(!sameDepartment(student,subject))throw fail(403,'This session is not for your department.')
  // A teacher's existing decision is authoritative; repeated scans never overwrite it.
  const record=await attendanceUpsert({studentId:student._id,subjectId:s.subjectId,date:s.date,teacherId:s.teacherId,status:'Present'},true)
  if(record.status!=='Present')throw fail(409,'Attendance was already marked absent. Ask your teacher to review it.')
  res.json({message:'Attendance confirmed.',subject:subject.subjectName,date:s.date})
})
export default router
