import safeRouter from '../services/router.js'
import Subject from '../models/Subject.js'
import Teacher from '../models/Teacher.js'
import Attendance from '../models/Attendance.js'
import {protect,authorize} from '../middleware/authMiddleware.js'
import {setSubjectOwner} from '../services/people.js'
import {fail,pick} from '../services/core.js'
const router=safeRouter(), admin=[protect,authorize('admin')]
async function validate(body) {
  for(const field of ['subjectName','class','department']) if(typeof body[field]!=='string'||!body[field].trim()) throw fail(400,'Subject name, class and department are required.')
  if(body.teacherId && !await Teacher.exists({_id:body.teacherId})) throw fail(400,'Teacher not found.')
}
router.post('/',...admin,async(req,res)=>{await validate(req.body);const s=await Subject.create(pick(req.body,['subjectName','class','department']));await setSubjectOwner(s._id,req.body.teacherId);res.status(201).json(await Subject.findById(s._id))})
router.get('/',protect,async(req,res)=>res.json(await Subject.find().populate('teacherId','fullName department')))
router.put('/:id',...admin,async(req,res)=>{const s=await Subject.findById(req.params.id);if(!s)throw fail(404,'Subject not found.');const next={...s.toObject(),...req.body};await validate(next);Object.assign(s,pick(req.body,['subjectName','class','department']));await s.save();if(Object.hasOwn(req.body,'teacherId'))await setSubjectOwner(s._id,req.body.teacherId);res.json(await Subject.findById(s._id))})
router.delete('/:id',...admin,async(req,res)=>{if(await Attendance.exists({subjectId:req.params.id}))throw fail(409,'Subject has attendance history and cannot be deleted.');await Teacher.updateMany({subjects:req.params.id},{$pull:{subjects:req.params.id}});await Subject.findByIdAndDelete(req.params.id);res.json({message:'Deleted'})})
export default router
