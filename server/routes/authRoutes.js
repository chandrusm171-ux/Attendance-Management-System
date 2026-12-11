import safeRouter from '../services/router.js'
import jwt from 'jsonwebtoken'
import multer from 'multer'
import path from 'node:path'
import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import User from '../models/User.js'
import Student from '../models/Student.js'
import Teacher from '../models/Teacher.js'
import {protect,authorize} from '../middleware/authMiddleware.js'
import {roles,credentials,fail} from '../services/core.js'
import {linkedProfile} from '../services/people.js'
const router=safeRouter(), admin=[protect,authorize('admin')]
const uploadsDir=process.env.UPLOAD_DIR || fileURLToPath(new URL('../uploads/',import.meta.url));fs.mkdirSync(uploadsDir,{recursive:true})
const types={'image/png':'.png','image/jpeg':'.jpg','image/webp':'.webp','image/gif':'.gif'}
const upload=multer({storage:multer.diskStorage({destination:uploadsDir,filename:(req,file,cb)=>cb(null,randomUUID()+types[file.mimetype])}),limits:{fileSize:2*1024*1024,files:1,fields:10},fileFilter:(req,file,cb)=>types[file.mimetype]?cb(null,true):cb(fail(400,'Upload a PNG, JPEG, WebP or GIF image.'))})
// Basic magic-byte validation; no active formats such as SVG are accepted.
async function imagePath(file) {
  if(!file) return ''
  const b=await fs.promises.readFile(file.path), type=file.mimetype
  const valid=type==='image/png'?b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')):type==='image/jpeg'?b.subarray(0,3).equals(Buffer.from('ffd8ff','hex')):type==='image/gif'?['GIF87a','GIF89a'].includes(b.toString('ascii',0,6)):b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'
  if(!valid){await fs.promises.unlink(file.path);throw fail(400,'Invalid image file.')}
  return `/uploads/${path.basename(file.filename)}`
}
router.post('/create-user',...admin,upload.single('profileImage'),async(req,res)=>{
  const role=String(req.body.role || '').toLowerCase(); if(!roles.includes(role))throw fail(400,'Invalid role.')
  const user=await User.create({...credentials(req.body),role,profileImage:await imagePath(req.file)});res.status(201).json({message:'User created successfully',userId:user._id})
})
// Per-IP in-memory throttling; use a shared gateway limit for multi-instance deployments.
const attempts=new Map()
router.post('/login',async(req,res)=>{
  const now=Date.now();for(const [key,value] of attempts)if(value.until<now)attempts.delete(key)
  const key=req.ip, entry=attempts.get(key)||{count:0,until:now+15*60*1000};if(entry.count>=30)throw fail(429,'Too many login attempts. Try again later.');entry.count++;attempts.set(key,entry)
  const {username,password,role}=req.body
  if(typeof username!=='string'||typeof password!=='string'||!roles.includes(role)||Buffer.byteLength(password)>72)throw fail(400,'Username, password and role are required.')
  const user=await User.findOne({username:username.trim(),role});if(!user||!await user.matchPassword(password))throw fail(401,'Invalid username, password or portal.')
  attempts.delete(key)
  const token=jwt.sign({id:user._id,role:user.role,version:user.sessionVersion||0},process.env.JWT_SECRET,{expiresIn:'7d',algorithm:'HS256'})
  res.json({token,role:user.role,userId:user._id,username:user.username,profileImage:user.profileImage})
})
router.get('/users',...admin,async(req,res)=>res.json(await User.find().select('-password -sessionVersion').sort({createdAt:-1})))
router.get('/available-users/:role',...admin,async(req,res)=>{
  if(!['student','teacher'].includes(req.params.role))throw fail(400,'Invalid role.')
  const [s,t]=await Promise.all([Student.distinct('userId'),Teacher.distinct('userId')]);res.json(await User.find({role:req.params.role,_id:{$nin:[...s,...t]}}).select('username role').sort({username:1}))
})
router.delete('/users/:id',...admin,async(req,res)=>{
  if(String(req.user._id)===req.params.id)throw fail(409,'You cannot delete your own account.')
  if(await linkedProfile(req.params.id))throw fail(409,'Remove the linked profile first (only profiles without attendance history can be removed).')
  await User.findByIdAndDelete(req.params.id);res.json({message:'User deleted'})
})
async function photo(req,res,id){if(!req.file)throw fail(400,'No image provided.');const updated=await User.findByIdAndUpdate(id,{profileImage:await imagePath(req.file)},{new:true});if(!updated)throw fail(404,'User not found.');res.json({message:'Photo updated',profileImage:updated.profileImage})}
router.put('/profile-image',protect,upload.single('profileImage'),(req,res)=>photo(req,res,req.user._id))
router.put('/users/:id/profile-image',...admin,upload.single('profileImage'),(req,res)=>photo(req,res,req.params.id))
router.put('/users/:id',...admin,async(req,res)=>{
  const user=await User.findById(req.params.id);if(!user)throw fail(404,'User not found.')
  const {username,password,role}=req.body
  if(username!==undefined){if(typeof username!=='string'||!username.trim()||username.trim().length>80)throw fail(400,'Enter a valid username.');user.username=username.trim()}
  let changed=false
  if(role!==undefined&&role!==user.role){if(!roles.includes(role))throw fail(400,'Invalid role.');if(String(req.user._id)===String(user._id))throw fail(409,'You cannot change your own role.');if(await linkedProfile(user._id))throw fail(409,'This account has a linked profile. Remove the profile first if it has no attendance history; otherwise keep the account to preserve history.');user.role=role;changed=true}
  if(password){credentials({username:user.username,password});user.password=password;changed=true}
  if(changed)user.sessionVersion=(user.sessionVersion||0)+1
  await user.save();res.json({message:'User updated',user:{_id:user._id,username:user.username,role:user.role,profileImage:user.profileImage}})
})
router.get('/me',protect,(req,res)=>res.json(req.user))
export default router
