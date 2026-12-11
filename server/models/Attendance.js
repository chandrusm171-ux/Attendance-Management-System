import mongoose from 'mongoose'

const attendanceSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', required: true },
  date: { type: String, required: true },
  status: { type: String, enum: ['Present', 'Absent'], required: true },
}, { timestamps: true })

attendanceSchema.index({studentId:1,subjectId:1,date:1},{unique:true})
attendanceSchema.index({teacherId:1,date:1})

export default mongoose.model('Attendance', attendanceSchema)