import fs from 'node:fs'
import { Router } from 'express'
import { z } from 'zod'
import { authRequired, resolveUserFromHeader, type AuthRequest } from '../auth.js'
import { dataFile } from '../dataPaths.js'
import { projects } from '../marketplace.js'
import { profiles, type Profile } from '../profiles.js'

const router = Router()
const managedLeadsFile = dataFile('lead-management.json')

type ChatMessage = { role: 'user' | 'assistant'; content: string }
type ChatAction = {
  label: string
  type: 'navigate' | 'outreach' | 'discover'
  view?: 'overview' | 'discover' | 'saved' | 'contacted' | 'outreach' | 'profile' | 'subscription'
  text?: string
}
type ChatContext = {
  view?: string
  appRole?: 'Freelancer' | 'Client' | 'Admin'
  location?: string
  expertise?: string[]
  leadsCount?: number
  selectedLead?: {
    businessName: string
    category: string
    address?: string | null
    website?: string | null
    phone?: string | null
    serviceMatch?: string
    reason?: string
  } | null
}
type PipelineSummary = {
  total: number
  saved: number
  contacted: number
  interested: number
  converted: number
  recentNames: string[]
}

const chatSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string().trim().min(1).max(4000),
  })).min(1).max(30),
  context: z.object({
    view: z.string().max(50).optional(),
    appRole: z.enum(['Freelancer', 'Client', 'Admin']).optional(),
    location: z.string().max(200).optional(),
    expertise: z.array(z.string().max(80)).max(20).optional(),
    leadsCount: z.number().int().min(0).max(500).optional(),
    selectedLead: z.object({
      businessName: z.string().max(200),
      category: z.string().max(100),
      address: z.string().max(300).nullable().optional(),
      website: z.string().max(500).nullable().optional(),
      phone: z.string().max(60).nullable().optional(),
      serviceMatch: z.string().max(300).optional(),
      reason: z.string().max(600).optional(),
    }).nullable().optional(),
  }).optional(),
})

function readPipelineSummary(userId?: string): PipelineSummary {
  const empty: PipelineSummary = { total: 0, saved: 0, contacted: 0, interested: 0, converted: 0, recentNames: [] }
  if (!userId || !fs.existsSync(managedLeadsFile)) return empty
  try {
    const rows = JSON.parse(fs.readFileSync(managedLeadsFile, 'utf8')) as Array<{
      userId: string
      status: string
      lead?: { businessName?: string }
    }>
    const mine = rows.filter(r => r.userId === userId && r.status !== 'removed')
    return {
      total: mine.length,
      saved: mine.filter(r => r.status === 'saved').length,
      contacted: mine.filter(r => r.status === 'contacted').length,
      interested: mine.filter(r => r.status === 'interested').length,
      converted: mine.filter(r => r.status === 'converted').length,
      recentNames: mine.slice(-3).map(r => r.lead?.businessName).filter((v): v is string => Boolean(v)),
    }
  } catch {
    return empty
  }
}

async function callGemini(body: Record<string, unknown>) {
  const key = process.env.GEMINI_API_KEY
  if (!key) return null
  const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash'
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  if (!response.ok) return { error: `AI provider returned ${response.status}` }
  const data = await response.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
  return data.candidates?.[0]?.content?.parts?.[0]?.text || { error: 'AI provider returned no text' }
}

async function gemini(prompt: string) {
  return callGemini({ contents: [{ parts: [{ text: prompt }] }] })
}

function buildSystemPrompt(
  user: { name: string; role: string } | null,
  profile: Profile | undefined,
  pipeline: PipelineSummary,
  context: ChatContext | undefined,
) {
  const lines = [
    'You are Nova, the built-in AI assistant inside ConnectPros, a local freelancer lead-discovery and outreach platform.',
    'Be concise, practical, honest, and helpful. Never fabricate business facts, metrics, or capabilities.',
    'ConnectPros features:',
    '- Freelancer workspace: Overview, Discover Leads (Google Places or Demo businesses when unconfigured), My Saved Leads, Contacted Leads, AI Outreach Assistant (WhatsApp/Email/Instagram DM), My Profile, and Subscription / Usage.',
    '- Client workspace: Overview, project planning, and hiring professionals.',
    '- Admin console: Platform overview and user administration (restricted to ADMIN_EMAILS).',
  ]
  if (user) {
    lines.push(`Signed-in user: ${user.name} (account role: ${user.role}, active view: ${context?.view || 'overview'}).`)
  } else {
    lines.push('User is currently on the ConnectPros landing / authentication screen and not signed in yet.')
  }
  if (profile) {
    const exp = (profile.expertise?.length ? profile.expertise : profile.skills).join(', ')
    lines.push(`Profile: title="${profile.title}", city="${profile.city || 'unset'}", radius=${profile.radius || 10}km, experience=${profile.experience}, expertise=[${exp}].`)
  } else if (context?.location || context?.expertise?.length) {
    lines.push(`Workspace filters: location="${context.location || 'unset'}", expertise=[${(context.expertise || []).join(', ')}].`)
  }
  if (user) {
    lines.push(`Pipeline counts: saved=${pipeline.saved}, contacted=${pipeline.contacted}, interested=${pipeline.interested}, converted=${pipeline.converted}.`)
  }
  if (context?.selectedLead) {
    const l = context.selectedLead
    lines.push(`Currently selected lead: "${l.businessName}" (${l.category}), address="${l.address || 'unknown'}", website=${l.website || 'none listed'}, reason="${l.reason || ''}".`)
  }
  return lines.join('\n')
}

function draftOutreachMessage(lead: NonNullable<ChatContext['selectedLead']>, channel: 'WhatsApp' | 'Email' | 'Instagram DM', expertise: string[]) {
  const service = lead.serviceMatch || expertise[0] || 'digital services'
  const observation = lead.website
    ? `I noticed ${lead.businessName} (${lead.category}) in ${lead.address || 'your area'} and wanted to share a quick idea around ${service}.`
    : `I noticed ${lead.businessName} (${lead.category}) in ${lead.address || 'your area'} doesn't currently list a public website, and I help local businesses with ${service}.`
  if (channel === 'Email') {
    return `Subject: Quick idea for ${lead.businessName}\n\nHi ${lead.businessName} team,\n\n${observation} If you're open to it, I'd love to share 2–3 tailored improvements and a simple timeline—no pressure at all.\n\nBest regards,\n[Your Name]`
  }
  if (channel === 'Instagram DM') {
    return `Hi ${lead.businessName}! ${observation} Would you be open to a quick 2-minute concept I put together for your brand?`
  }
  return `Hi ${lead.businessName} team! ${observation} Happy to send over a quick sample or chat for 5 minutes if that's helpful.`
}

function buildBuiltInReply(
  messages: ChatMessage[],
  user: { name: string; role: string } | null,
  profile: Profile | undefined,
  pipeline: PipelineSummary,
  context: ChatContext | undefined,
): { reply: string; actions: ChatAction[] } {
  const lastUser = [...messages].reverse().find(m => m.role === 'user')?.content || ''
  const q = lastUser.toLowerCase()
  const expertise = profile?.expertise?.length ? profile.expertise : (profile?.skills?.length ? profile.skills : (context?.expertise || []))
  const location = profile?.city || context?.location || ''
  const actions: ChatAction[] = []

  if (!user) {
    if (/client|hire|project|post/.test(q)) {
      return {
        reply: 'Choose the **Client** role tab on the sign-in card to open the Client Workspace, where you can plan engagements, create project briefs, and manage freelancer collaboration.',
        actions: [],
      }
    }
    if (/admin|administrator/.test(q)) {
      return {
        reply: 'Select the **Admin** role tab and log in with an email listed in the server\'s `ADMIN_EMAILS` environment variable. Admin sign-up is disabled for security.',
        actions: [],
      }
    }
    if (/start|how|work|connectpros|what/.test(q)) {
      return {
        reply: 'ConnectPros helps freelancers discover nearby businesses and craft tailored outreach:\n• **Sign up as Freelancer** to set your location, radius, and services.\n• **Discover Leads** using Google Places (or built-in demo businesses in demo mode).\n• **Save & Track** leads across Saved, Contacted, Interested, and Converted.\n• **Draft Outreach** for WhatsApp, Email, or Instagram DM.',
        actions: [],
      }
    }
    return {
      reply: 'Hi! I\'m **Nova**, your ConnectPros assistant. Pick **Freelancer**, **Client**, or **Admin** above to sign in or create an account, or ask me how ConnectPros lead discovery and outreach work.',
      actions: [],
    }
  }

  if (context?.appRole === 'Client') {
    if (/match|freelancer|talent/.test(q)) {
      return {
        reply: 'ConnectPros matches open project briefs against freelancer profiles using skill overlap so you can quickly spot relevant talent. Create a detailed brief with specific skills to improve match quality.',
        actions: [],
      }
    }
    return {
      reply: `Hi ${user.name.split(' ')[0]}! In the **Client Workspace**, you can plan engagements, organize project briefs, and collaborate with professionals. Ask me if you'd like help structuring a clear project brief.`,
      actions: [],
    }
  }

  if (context?.appRole === 'Admin') {
    return {
      reply: 'In the **Admin Console**, you can review total registered users, projects, and applications. Admin access is controlled via `ADMIN_EMAILS` in `server/.env`.',
      actions: [],
    }
  }

  // Freelancer workspace intents
  if (/outreach|pitch|draft|write|message|whatsapp|email|dm|instagram|cold/.test(q)) {
    const channel: 'WhatsApp' | 'Email' | 'Instagram DM' = /email/.test(q) ? 'Email' : /insta|dm/.test(q) ? 'Instagram DM' : 'WhatsApp'
    if (context?.selectedLead) {
      const draft = draftOutreachMessage(context.selectedLead, channel, expertise)
      actions.push({ label: 'Use in Outreach', type: 'outreach', view: 'outreach', text: draft })
      return {
        reply: `Here is a concise **${channel}** draft for **${context.selectedLead.businessName}**:\n\n${draft}`,
        actions,
      }
    }
    const sampleLead = {
      businessName: 'a local business',
      category: 'local cafe or studio',
      address: location || 'your city',
      website: null,
      serviceMatch: expertise[0] || 'Website Development',
    }
    const draft = draftOutreachMessage(sampleLead, channel, expertise)
    actions.push({ label: 'Go to Discover Leads', type: 'navigate', view: 'discover' })
    return {
      reply: `Select a lead first (click **Generate Outreach Message** on any lead card) so I can personalize it. Meanwhile, here's a reusable **${channel}** template:\n\n${draft}`,
      actions,
    }
  }

  if (/pipeline|saved|contacted|interested|converted|stat|progress|overview/.test(q)) {
    actions.push({ label: 'View Saved Leads', type: 'navigate', view: 'saved' })
    if (pipeline.total === 0) {
      actions.unshift({ label: 'Discover Leads', type: 'discover', view: 'discover' })
      return {
        reply: 'Your pipeline doesn\'t have any saved leads yet. Run **Discover Leads** and click **Save** on promising businesses to start tracking them.',
        actions,
      }
    }
    const recent = pipeline.recentNames.length ? ` Recent leads: ${pipeline.recentNames.join(', ')}.` : ''
    return {
      reply: `Here is your current pipeline summary:\n• **Saved:** ${pipeline.saved}\n• **Contacted:** ${pipeline.contacted}\n• **Interested:** ${pipeline.interested}\n• **Converted:** ${pipeline.converted}${recent}\n\nTip: Follow up with saved leads using personalized WhatsApp or Email drafts.`,
      actions,
    }
  }

  if (/discover|lead|find|search|demo|places|google|nearby/.test(q)) {
    if (!location || !expertise.length) {
      actions.push({ label: 'Complete My Profile', type: 'navigate', view: 'profile' })
      return {
        reply: 'Before discovering leads, set your **city/location** and at least one **expertise** in **My Profile** (or directly in the Discover Leads bar).',
        actions,
      }
    }
    actions.push({ label: 'Run Discover Leads', type: 'discover', view: 'discover' })
    return {
      reply: `You're set up to search around **${location}** for **${expertise.join(', ')}**.\n• With \`GOOGLE_PLACES_API_KEY\` in \`server/.env\`, ConnectPros queries real nearby businesses.\n• Without a key (and \`DEMO_MODE=true\`), you'll see clearly labeled **DEMO BUSINESS** cards to test the full workflow.`,
      actions,
    }
  }

  if (/profile|bio|skill|expertise|rate|portfolio|optimize/.test(q)) {
    actions.push({ label: 'Open My Profile', type: 'navigate', view: 'profile' })
    const missing: string[] = []
    if (!profile?.title) missing.push('professional title')
    if (!location) missing.push('city/location')
    if (!expertise.length) missing.push('expertise tags')
    if (!profile?.portfolioUrl) missing.push('portfolio URL')
    if (missing.length) {
      return {
        reply: `To strengthen your profile and lead matching, add your **${missing.join(', ')}**. Highlighting clear outcomes in your bio also helps personalize outreach.`,
        actions,
      }
    }
    return {
      reply: `Your profile looks solid (**${profile?.title}** in **${location}** with ${expertise.length} expertise areas). Keep your bio focused on measurable client results and verify your portfolio link works.`,
      actions,
    }
  }

  if (/gemini|ai|key|plan|subscription|price/.test(q)) {
    actions.push({ label: 'View Plans', type: 'navigate', view: 'subscription' })
    return {
      reply: 'I\'m currently running in **Built-in Assistant** mode because `GEMINI_API_KEY` isn\'t set in `server/.env`. Adding `GEMINI_API_KEY` unlocks live Gemini AI conversations and custom outreach generation across `/api/ai/chat` and `/api/ai/generate`.',
      actions,
    }
  }

  actions.push({ label: 'Discover Leads', type: 'discover', view: 'discover' })
  actions.push({ label: 'AI Outreach', type: 'navigate', view: 'outreach' })
  return {
    reply: `Hi ${user.name.split(' ')[0]}! I'm **Nova**, your ConnectPros assistant. I can help you:\n• **Discover leads** near ${location || 'your target city'}\n• **Draft outreach** for WhatsApp, Email, or Instagram DM\n• **Review your pipeline** (${pipeline.total} tracked leads)\n• **Optimize your profile** for better matches`,
    actions,
  }
}

router.post('/ai/chat', async (req, res) => {
  const parsed = chatSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid chat request', details: parsed.error.flatten() })
  }

  const user = resolveUserFromHeader(req.headers.authorization) ?? null
  const profile = user ? profiles.find(user.id) : undefined
  const pipeline = readPipelineSummary(user?.id)
  const { messages, context } = parsed.data

  if (process.env.GEMINI_API_KEY) {
    const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash'
    const systemPrompt = buildSystemPrompt(user, profile, pipeline, context)
    const contents = messages.slice(-16).map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }))
    const text = await callGemini({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: { temperature: 0.6, maxOutputTokens: 700 },
    })
    if (typeof text === 'string') {
      return res.json({ reply: text, mode: 'gemini', model, actions: [] as ChatAction[] })
    }
    const fallback = buildBuiltInReply(messages, user, profile, pipeline, context)
    return res.json({
      reply: fallback.reply,
      mode: 'built-in',
      actions: fallback.actions,
      note: typeof text === 'object' && text && 'error' in text ? text.error : 'Gemini unavailable; using built-in assistant',
    })
  }

  const builtIn = buildBuiltInReply(messages, user, profile, pipeline, context)
  return res.json({
    reply: builtIn.reply,
    mode: 'built-in',
    actions: builtIn.actions,
  })
})

router.post('/ai/generate',authRequired,async(req,res)=>{
  const parsed=z.object({prompt:z.string().trim().min(10).max(12000)}).safeParse(req.body)
  if(!parsed.success)return res.status(400).json({error:'Prompt must contain at least 10 characters'})
  const text=await gemini(parsed.data.prompt)
  if(text===null)return res.status(503).json({error:'AI provider is not configured',required:['GEMINI_API_KEY']})
  if(typeof text==='object'&&'error' in text)return res.status(502).json(text)
  res.json({text})
})

router.get('/ai/project-matches',authRequired,(req:AuthRequest,res)=>{
  const profile=profiles.find(req.user!.id)
  const skills=(profile?.skills||[]).map(s=>s.toLowerCase())
  const matches=projects.all().filter(p=>p.status==='open').map(p=>{
    const overlap=p.skills.filter(s=>skills.includes(s.toLowerCase())).length
    const score=Math.min(99,40+overlap*20+(profile?10:0))
    return {...p,matchScore:score}
  }).sort((a,b)=>b.matchScore-a.matchScore)
  res.json({matches,mode:'rule-based profile skill overlap'})
})

router.get('/ai/talent-matches/:projectId',authRequired,(req,res)=>{
  const project=projects.find(String(req.params.projectId))
  if(!project)return res.status(404).json({error:'Project not found'})
  const matches=profiles.all().map(p=>({
    ...p,
    matchScore:Math.min(99,p.skills.filter(s=>project.skills.some(ps=>ps.toLowerCase()===s.toLowerCase())).length*25+40),
  })).sort((a,b)=>b.matchScore-a.matchScore)
  res.json({matches,mode:'rule-based project skill overlap'})
})

export default router
