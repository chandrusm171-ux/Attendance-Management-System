import 'dotenv/config'
import mongoose from 'mongoose'
import Attendance from './models/Attendance.js'
import Student from './models/Student.js'
import Teacher from './models/Teacher.js'
import Subject from './models/Subject.js'
import User from './models/User.js'
import {setSubjectOwner} from './services/people.js'
await mongoose.connect(process.env.MONGO_URI,{autoIndex:false})
try{
  let issues=0
  for(const [model,group] of [[Attendance,{student:'$studentId',subject:'$subjectId',date:'$date'}],[Student,'$userId'],[Teacher,'$userId']]){const dup=await model.aggregate([{$group:{_id:group,count:{$sum:1},ids:{$push:'$_id'}}},{$match:{count:{$gt:1}}}]);issues+=dup.length;console.log(model.modelName,'duplicates:',JSON.stringify(dup))}
  for(const [model,role] of [[Student,'student'],[Teacher,'teacher']])for(const profile of await model.find().select('userId')){const user=await User.findById(profile.userId);if(!user||user.role!==role){issues++;console.log('Invalid profile link',model.modelName,String(profile._id),String(profile.userId))}}
  for(const s of await Subject.find()){const claims=await Teacher.find({subjects:s._id}).select('_id');const owner=s.teacherId?await Teacher.findById(s.teacherId):null;if(s.teacherId&&!owner||!owner&&claims.length>1){issues++;console.log('Assignment conflict — resolve from Subjects:',String(s._id));continue}const chosen=owner?._id||claims[0]?._id;if(chosen){if(process.argv.includes('--repair-assignments'))await setSubjectOwner(s._id,chosen);else if(!owner||claims.length!==1||String(claims[0]._id)!==String(chosen))console.log('Assignment repair available:',String(s._id),String(chosen))}}
  console.log('Audit complete. Issues requiring manual review:',issues);if(issues)process.exitCode=1
}finally{await mongoose.disconnect()}
