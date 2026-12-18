import { Router } from 'express'
import { z } from 'zod'
import { authRequired, type AuthRequest } from '../auth.js'

const router=Router()
const assessments=new Map<string,{skill:string;score:number;completedAt:string}>()

router.post('/skillproof/assessments',authRequired,(req:AuthRequest,res)=>{
  const parsed=z.object({skill:z.string().trim().min(2).max(80),score:z.number().min(0).max(100)}).safeParse(req.body)
  if(!parsed.success)return res.status(400).json({error:'Invalid assessment'})
  const key=`${req.user!.id}:${parsed.data.skill}`
  const assessment={...parsed.data,completedAt:new Date().toISOString()}
  assessments.set(key,assessment)
  res.status(201).json({assessment,verified:false,note:'Score is user-submitted and has not been externally verified'})
})

router.get('/skillproof/assessments',authRequired,(req:AuthRequest,res)=>{
  res.json({assessments:[...assessments.entries()].filter(([key])=>key.startsWith(`${req.user!.id}:`)).map(([,a])=>({...a,verified:false}))})
})

export default router
