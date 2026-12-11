import User from '../models/User.js'
import Student from '../models/Student.js'
import Teacher from '../models/Teacher.js'
import Subject from '../models/Subject.js'
import { credentials, fail } from './core.js'
const id = v => String(v?._id || v || '')
export async function linkedProfile(userId) { return (await Student.exists({userId})) || (await Teacher.exists({userId})) }
export async function resolveAccount(body, role, existing) {
  if (body.account && !body.userId) {
    const user = await User.create({...credentials(body.account),role})
    return {userId:user._id, created:true}
  }
  const userId=body.userId || existing?.userId
  const user=await User.findById(userId)
  if (!user || user.role!==role) throw fail(400,`Select an existing ${role} account or create a new one.`)
  const [s,t]=await Promise.all([Student.findOne({userId}).select('_id'),Teacher.findOne({userId}).select('_id')])
  if ([s,t].some(p=>p && id(p)!==id(existing))) throw fail(409,'This account is already linked to another profile.')
  return {userId:user._id,created:false}
}
// Subject.teacherId wins when a legacy record has contradictory assignments.
// Unowned legacy subjects are shown only if exactly one teacher claims them.
export async function assignedSubjects(teacher) {
  const subjects=await Subject.find({$or:[{teacherId:teacher._id},{_id:{$in:teacher.subjects || []},teacherId:null}]})
  const candidates=subjects.filter(s=>!s.teacherId).map(s=>s._id)
  const other=await Teacher.find({_id:{$ne:teacher._id},subjects:{$in:candidates}}).select('subjects')
  const conflicts=new Set(other.flatMap(t=>t.subjects.map(id)))
  return subjects.filter(s=>s.teacherId || !conflicts.has(id(s)))
}
export async function validateSubjects(ids) {
  if (!Array.isArray(ids)) throw fail(400,'Subjects must be an array.')
  const unique=[...new Set(ids.map(id))]
  if (unique.length!==await Subject.countDocuments({_id:{$in:unique}})) throw fail(400,'One or more subjects no longer exist.')
  return unique
}
export async function setSubjectOwner(subjectId, teacherId) {
  await Subject.updateOne({_id:subjectId},{$set:{teacherId:teacherId || null}})
  await Teacher.updateMany({subjects:subjectId},{$pull:{subjects:subjectId}})
  if (teacherId) await Teacher.updateOne({_id:teacherId},{$addToSet:{subjects:subjectId}})
}
export async function setTeacherSubjects(teacher, ids) {
  const selected=new Set(ids.map(id))
  const old=await assignedSubjects(teacher)
  for (const s of old) if (!selected.has(id(s))) await setSubjectOwner(s._id,null)
  for (const s of selected) await setSubjectOwner(s,teacher._id)
  await Teacher.updateOne({_id:teacher._id},{$set:{subjects:[...selected]}})
}
export async function teacherView(t) { return {...t.toObject(),subjects:await assignedSubjects(t)} }

export async function repairAccount(profile,body,role) {
  const current=await User.findById(profile.userId).select('role')
  if(current?.role===role){if(body.account || body.userId && id(body.userId)!==id(profile.userId))throw fail(409,'This profile already has a valid linked account.');return null}
  if(!body.userId&&!body.account)throw fail(400,'Link a valid account to repair this profile.')
  return resolveAccount(body,role,profile)
}
