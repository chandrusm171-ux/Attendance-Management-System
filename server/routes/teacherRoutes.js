import safeRouter from '../services/router.js'
import Teacher from '../models/Teacher.js'
import User from '../models/User.js'
import Subject from '../models/Subject.js'
import Attendance from '../models/Attendance.js'
import { protect, authorize } from '../middleware/authMiddleware.js'
import { resolveAccount, repairAccount, validateSubjects, setTeacherSubjects, teacherView } from '../services/people.js'
import { fail,pick } from '../services/core.js'
const router=safeRouter()
const admin=[protect,authorize('admin')]
const fields=['fullName','email','department','qualification']
router.post('/', ...admin, async (req,res)=>{
  const subjects=await validateSubjects(req.body.subjects || [])
  if (!req.body.fullName?.trim() || !req.body.department?.trim()) throw fail(400,'Full name and department are required.')
  const account=await resolveAccount(req.body,'teacher')
  let t
  try { t=await Teacher.create({...pick(req.body,fields),userId:account.userId}) } catch(e) { if(account.created) await User.deleteOne({_id:account.userId}); throw e }
  await setTeacherSubjects(t,subjects)
  res.status(201).json(await teacherView(await Teacher.findById(t._id)))
})
router.get('/', ...admin, async (req,res)=>res.json(await Promise.all((await Teacher.find().populate('userId','username role profileImage')).map(teacherView))))
router.get('/me',protect,authorize('teacher'),async(req,res)=>{
  const t=await Teacher.findOne({userId:req.user._id}); if(!t) throw fail(404,'Your teacher profile is not linked. Ask an administrator to complete setup.'); res.json(await teacherView(t))
})
router.put('/:id',...admin,async(req,res)=>{
  const t=await Teacher.findById(req.params.id); if(!t) throw fail(404,'Teacher not found.')
  const subjects=req.body.subjects===undefined?null:await validateSubjects(req.body.subjects)
  const account=await repairAccount(t,req.body,'teacher');Object.assign(t,pick(req.body,fields));if(account)t.userId=account.userId
  try{await t.save()}catch(e){if(account?.created)await User.deleteOne({_id:account.userId});throw e}
  if(subjects)await setTeacherSubjects(t,subjects)
  res.json(await teacherView(await Teacher.findById(t._id)))
})
router.delete('/:id',...admin,async(req,res)=>{
  if(await Attendance.exists({teacherId:req.params.id})) throw fail(409,'Teacher has attendance history and cannot be deleted.')
  await Subject.updateMany({teacherId:req.params.id},{$set:{teacherId:null}}); await Teacher.findByIdAndDelete(req.params.id); res.json({message:'Deleted'})
})
router.put('/:id/timetable',...admin,async(req,res)=>{
  const t=await Teacher.findByIdAndUpdate(req.params.id,{timetable:req.body},{new:true,runValidators:true}); if(!t) throw fail(404,'Teacher not found.'); res.json(t)
})
export default router
