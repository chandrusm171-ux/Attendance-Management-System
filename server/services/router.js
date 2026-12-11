import express from 'express'
export default function safeRouter() {
  const router=express.Router()
  for (const method of ['get','post','put','delete','patch']) {
    const register=router[method].bind(router)
    router[method]=(path,...handlers)=>register(path,...handlers.map(fn=>(req,res,next)=>Promise.resolve().then(()=>fn(req,res,next)).catch(next)))
  }
  return router
}
