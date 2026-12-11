import jwt from 'jsonwebtoken'
import User from '../models/User.js'
export const protect=async(req,res,next)=>{
  const match=/^Bearer (\S+)$/.exec(req.headers.authorization||'');if(!match)return res.status(401).json({message:'Sign in to continue.'})
  try{const decoded=jwt.verify(match[1],process.env.JWT_SECRET,{algorithms:['HS256']});const user=await User.findById(decoded.id).select('-password');if(!user||decoded.role!==user.role||(decoded.version||0)!==(user.sessionVersion||0))return res.status(401).json({message:'Session expired. Sign in again.'});req.user=user;next()}catch{res.status(401).json({message:'Invalid or expired session. Sign in again.'})}
}
export const authorize=(...roles)=>(req,res,next)=>{if(!roles.includes(req.user?.role))return res.status(403).json({message:'Forbidden'});next()}
