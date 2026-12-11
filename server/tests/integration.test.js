import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
// Explicit disposable database; no use of MONGO_URI or production database name.
test('API: profile creation, role edit, assignment, scoped attendance, QR, analytics', {skip:!process.env.TEST_MONGO_URI}, async()=>{
 process.env.JWT_SECRET='integration-only-secret-'+randomUUID();process.env.FRONTEND_URL='http://localhost:5173';
 const mongoose=(await import('mongoose')).default,app=(await import('../index.js')).default,User=(await import('../models/User.js')).default,Student=(await import('../models/Student.js')).default,Teacher=(await import('../models/Teacher.js')).default,Attendance=(await import('../models/Attendance.js')).default,CheckIn=(await import('../models/CheckInSession.js')).default
 const dbName='smartattend_test_'+randomUUID().replaceAll('-','');await mongoose.connect(process.env.TEST_MONGO_URI,{dbName});let server
 try{
 await Promise.all([User,Student,Teacher,Attendance,CheckIn].map(m=>m.createIndexes()));await User.create({username:'admin',password:'testpass123',role:'admin'});server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));const base=`http://127.0.0.1:${server.address().port}/api`;
 const req=async(method,path,token,body,status=200)=>{const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();assert.equal(r.status,status,JSON.stringify(d));return d}
 const login=async(username,role,password='testpass123')=>(await req('POST','/auth/login',null,{username,password,role})).token
 const admin=await login('admin','admin');const user=await req('POST','/auth/create-user',admin,{username:'ganesh',password:'testpass123',role:'student'},201);assert.equal((await req('GET','/auth/available-users/student',admin)).length,1)
 const old=await login('ganesh','student');await req('PUT','/auth/users/'+user.userId,admin,{role:'teacher'});await req('GET','/auth/me',old,null,401);assert.equal((await req('GET','/auth/available-users/teacher',admin)).length,1)
 const t=await req('POST','/teachers',admin,{userId:user.userId,fullName:'Ganesh',department:'ECE',subjects:[]},201);const teacher=await login('ganesh','teacher');await req('PUT','/auth/users/'+user.userId,admin,{role:'student'},409)
 const student=await req('POST','/students',admin,{account:{username:'john',password:'testpass123'},fullName:'John',rollNumber:'2021',department:'ECE'},201);const st=await login('john','student');assert.equal((await req('GET','/auth/available-users/student',admin)).length,0);await req('POST','/students',admin,{userId:student.userId,fullName:'duplicate',rollNumber:'D',department:'ECE'},409)
 const sub=await req('POST','/subjects',admin,{subjectName:'Signals',class:'1st Year',department:'ECE',teacherId:t._id},201);assert.equal((await req('GET','/teachers/me',teacher)).subjects[0]._id,sub._id)
 const t2=await req('POST','/teachers',admin,{account:{username:'other',password:'testpass123'},fullName:'Other',department:'ECE',subjects:[sub._id]},201);assert.equal((await req('GET','/teachers/me',teacher)).subjects.length,0);assert.equal((await req('GET','/subjects',admin))[0].teacherId._id,t2._id);await req('PUT','/teachers/'+t._id,admin,{subjects:[sub._id]});assert.equal((await req('GET','/teachers/me',teacher)).subjects.length,1)
 const session=await req('POST','/check-in/sessions',teacher,{subjectId:sub._id,minutes:5,origin:'http://localhost:5173'},201);assert(session.matrix.length>20);await req('POST','/check-in/redeem',st,{code:session.code});await req('POST','/check-in/redeem',st,{code:session.code});assert.equal(await Attendance.countDocuments(),1);await req('POST','/check-in/redeem',teacher,{code:session.code},403);await req('DELETE','/check-in/sessions/'+session.id,teacher);await req('POST','/check-in/redeem',st,{code:session.code},400)
 const data=await req('GET','/attendance/analytics',st);assert.equal(data.overall.rate,100);assert.equal(data.overall.total,1);await req('DELETE','/students/'+student._id,admin,null,409)
 await req('POST','/attendance',teacher,[{studentId:student._id,subjectId:sub._id,date:session.date,status:'Absent'}]);assert.equal(await Attendance.countDocuments(),1);assert.equal((await req('GET','/attendance',st))[0].status,'Absent')
 }finally{if(server)await new Promise(resolve=>server.close(resolve));await mongoose.connection.dropDatabase();await mongoose.disconnect()}
})
