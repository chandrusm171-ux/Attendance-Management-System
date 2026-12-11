import safeRouter from '../services/router.js'
import Attendance from '../models/Attendance.js'
import Teacher from '../models/Teacher.js'
import Student from '../models/Student.js'
import Subject from '../models/Subject.js'
import {protect,authorize} from '../middleware/authMiddleware.js'
import {assignedSubjects} from '../services/people.js'
import {fail,validDate,today,sameDepartment,summarize} from '../services/core.js'
const router=safeRouter()
const statuses=['Present','Absent']
const key=r=>({studentId:r.studentId,subjectId:r.subjectId,date:r.date})
export async function teacherFor(user){const t=await Teacher.findOne({userId:user._id});if(!t)throw fail(404,'Complete your teacher profile before marking attendance.');return t}
export async function studentFor(user){const s=await Student.findOne({userId:user._id});if(!s)throw fail(404,'Complete your student profile first.');return s}
export async function teacherSubject(t,id){const s=(await assignedSubjects(t)).find(s=>String(s._id)===String(id));if(!s)throw fail(403,'This subject is not assigned to you.');return s}
async function scope(user){if(user.role==='student')return {studentId:(await studentFor(user))._id};if(user.role==='teacher')return {teacherId:(await teacherFor(user))._id};return {}}
export async function attendanceUpsert(record, onlyInsert=false){
  const filter=key(record), update=onlyInsert?{$setOnInsert:record}:{$set:record}
  try{return await Attendance.findOneAndUpdate(filter,update,{upsert:true,new:true,runValidators:true})}catch(e){if(e.code!==11000)throw e;return onlyInsert?Attendance.findOne(filter):Attendance.findOneAndUpdate(filter,update,{new:true,runValidators:true})}
}
router.post('/',protect,authorize('teacher'),async(req,res)=>{
  const records=req.body;if(!Array.isArray(records)||!records.length||records.length>1000)throw fail(400,'Send between 1 and 1000 attendance records.')
  const t=await teacherFor(req.user), subjects=await assignedSubjects(t), map=new Map(subjects.map(s=>[String(s._id),s])), students=await Student.find({_id:{$in:records.map(r=>r.studentId)}}), roster=new Map(students.map(s=>[String(s._id),s]))
  for(const r of records){if(!validDate(r.date)||r.date>today()||!statuses.includes(r.status))throw fail(400,'Use a valid date (not in the future) and attendance status.');const s=map.get(String(r.subjectId)),student=roster.get(String(r.studentId));if(!s||!student||!sameDepartment(student,s))throw fail(403,'Only students in your assigned subject department may be marked.')}
  const result=[];for(const r of records)result.push(await attendanceUpsert({...key(r),status:r.status,teacherId:t._id}));res.json(result)
})
router.get('/',protect,async(req,res)=>{
  const filter={};for(const field of ['subjectId','studentId','date'])if(typeof req.query[field]==='string'&&req.query[field])filter[field]=req.query[field]
  if(req.user.role==='teacher'&&filter.subjectId){await teacherSubject(await teacherFor(req.user),filter.subjectId)}else Object.assign(filter,await scope(req.user));res.json(await Attendance.find(filter).populate('studentId','fullName rollNumber').populate('subjectId','subjectName department').sort({date:-1}))
})
router.get('/analytics',protect,async(req,res)=>{
  const threshold=Number(req.query.threshold ?? 75);if(!Number.isFinite(threshold)||threshold<1||threshold>100)throw fail(400,'Threshold must be between 1 and 100.')
  const filter=await scope(req.user), {from,to}=req.query
  if((from&&!validDate(from))||(to&&!validDate(to))||(from&&to&&from>to))throw fail(400,'Invalid date range.')
  if(from||to)filter.date={...(from?{$gte:from}:{}),...(to?{$lte:to}:{})}
  if(req.query.subjectId)filter.subjectId=req.query.subjectId
  const records=await Attendance.find(filter).populate('studentId','fullName rollNumber department').populate('subjectId','subjectName department').lean()
  const groups=(field,label)=>{const map=new Map();for(const r of records){const item=r[field];if(!item)continue;const id=String(item._id||item);if(!map.has(id))map.set(id,{id,name:item[label]||id,roll:item.rollNumber,records:[]});map.get(id).records.push(r)}return [...map.values()].map(({records,...info})=>({...info,...summarize(records,threshold)}))}
  const dates=new Map();for(const r of records){if(!dates.has(r.date))dates.set(r.date,[]);dates.get(r.date).push(r)}
  res.json({threshold,overall:summarize(records,threshold),students:groups('studentId','fullName').sort((a,b)=>a.rate-b.rate),subjects:groups('subjectId','subjectName'),trend:[...dates].sort(([a],[b])=>a.localeCompare(b)).map(([date,rs])=>({date,...summarize(rs,threshold)}))})
})
router.put('/:id',protect,authorize('teacher','admin'),async(req,res)=>{
  if(!statuses.includes(req.body.status))throw fail(400,'Invalid attendance status.');const r=await Attendance.findById(req.params.id);if(!r)throw fail(404,'Record not found.')
  if(req.user.role==='teacher'){const t=await teacherFor(req.user);if(String(r.teacherId)!==String(t._id))throw fail(403,'You cannot edit another teacher’s record.');await teacherSubject(t,r.subjectId)}
  r.status=req.body.status;await r.save();res.json(r)
})
export default router
