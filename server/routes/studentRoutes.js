import safeRouter from '../services/router.js'
import Student from '../models/Student.js'
import User from '../models/User.js'
import Attendance from '../models/Attendance.js'
import Teacher from '../models/Teacher.js'
import { normalize } from '../services/core.js'
import { assignedSubjects, resolveAccount, repairAccount } from '../services/people.js'
import { fail, pick } from '../services/core.js'
const fields=['fullName','rollNumber','degree','department','year','email','phone']
import { protect, authorize } from '../middleware/authMiddleware.js'

const router = safeRouter()

router.post('/', protect, authorize('admin'), async (req, res) => {
  if (!req.body.fullName?.trim() || !req.body.rollNumber?.trim() || !req.body.department?.trim()) throw fail(400,'Full name, roll number and department are required.')
  const account=await resolveAccount(req.body,'student')
  let student
  try { student=await Student.create({...pick(req.body,fields),userId:account.userId}) } catch(e) { if(account.created) await User.deleteOne({_id:account.userId}); throw e }
  res.status(201).json(student)
})

router.get('/', protect, authorize('admin', 'teacher'), async (req, res) => {
  let students
  if(req.user.role==='teacher'){const teacher=await Teacher.findOne({userId:req.user._id});const departments=new Set(teacher?(await assignedSubjects(teacher)).map(s=>normalize(s.department)):[]);students=(await Student.find().select('fullName rollNumber department year degree')).filter(s=>departments.has(normalize(s.department)))}else students=await Student.find().populate('userId', 'username role profileImage')
  res.json(students)
})

router.get('/me', protect, authorize('student'), async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id })
  if (!student) throw fail(404,'Your student profile is not linked. Ask an administrator to complete setup.')
  res.json(student)
})

router.put('/:id', protect, authorize('admin'), async (req, res) => {
  const student=await Student.findById(req.params.id);if(!student)throw fail(404,'Student not found.')
  const account=await repairAccount(student,req.body,'student');Object.assign(student,pick(req.body,fields));if(account)student.userId=account.userId
  try{await student.save()}catch(e){if(account?.created)await User.deleteOne({_id:account.userId});throw e}
  res.json(student)
})

router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  if(await Attendance.exists({studentId:req.params.id})) throw fail(409,'Student has attendance history and cannot be deleted.')
  await Student.findByIdAndDelete(req.params.id)
  res.json({ message: 'Deleted' })
})

// Update fees
router.put('/:id/fees', protect, authorize('admin'), async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { fees: req.body },
      { new: true, runValidators:true }
    )
    if(!student) throw fail(404,'Student not found.')
    res.json(student)
  } catch (err) {
    throw err
  }
})

// Update timetable
router.put('/:id/timetable', protect, authorize('admin'), async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { timetable: req.body },
      { new: true, runValidators:true }
    )
    if(!student) throw fail(404,'Student not found.')
    res.json(student)
  } catch (err) {
    throw err
  }
})

// Update exam dates
router.put('/:id/exams', protect, authorize('admin'), async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { examDates: req.body },
      { new: true, runValidators:true }
    )
    if(!student) throw fail(404,'Student not found.')
    res.json(student)
  } catch (err) {
    throw err
  }
})

export default router