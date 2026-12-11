import mongoose from 'mongoose'
const schema=new mongoose.Schema({
  codeHash:{type:String,required:true,unique:true},teacherId:{type:mongoose.Schema.Types.ObjectId,ref:'Teacher',required:true},subjectId:{type:mongoose.Schema.Types.ObjectId,ref:'Subject',required:true},date:{type:String,required:true},expiresAt:{type:Date,required:true},closedAt:{type:Date,default:null}
},{timestamps:true})
schema.index({expiresAt:1},{expireAfterSeconds:86400})
export default mongoose.model('CheckInSession',schema)
