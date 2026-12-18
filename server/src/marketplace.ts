import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(here, '..', 'data')
const projectsFile = path.join(dataDir, 'projects.json')
const applicationsFile = path.join(dataDir, 'applications.json')

export interface Project {
  id: string
  ownerId: string
  title: string
  description: string
  category: string
  skills: string[]
  budgetMin: number
  budgetMax: number
  experience: 'Entry' | 'Intermediate' | 'Expert'
  status: 'draft' | 'open' | 'closed'
  createdAt: string
}

export interface Application {
  id: string
  projectId: string
  applicantId: string
  proposal: string
  status: 'submitted' | 'shortlisted' | 'accepted' | 'rejected'
  createdAt: string
}

function ensure(file: string, seed: unknown[]) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify(seed, null, 2))
}
ensure(projectsFile, [
  { id:'seed-fintech', ownerId:'seed-client', title:'AI Dashboard for a Fintech Startup', description:'Design an analytics dashboard for a fintech operations team.', category:'Product Design', skills:['Figma','SaaS'], budgetMin:4000,budgetMax:7000,experience:'Intermediate',status:'open',createdAt:new Date().toISOString() },
  { id:'seed-react', ownerId:'seed-client', title:'React Developer for Logistics Platform', description:'Build responsive workflows for a logistics management platform.', category:'Development', skills:['React','TypeScript'], budgetMin:3000,budgetMax:5000,experience:'Intermediate',status:'open',createdAt:new Date().toISOString() },
])
ensure(applicationsFile, [])

export function readJson<T>(file: string): T[] {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as T[]
}
export function writeJson(file: string, value: unknown[]) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2))
}
export const projects = {
  all: () => readJson<Project>(projectsFile),
  find: (id: string) => readJson<Project>(projectsFile).find(p => p.id === id),
  create: (project: Project) => { const all = projects.all(); all.push(project); writeJson(projectsFile, all) },
  update: (id: string, update: Partial<Project>) => { const all = projects.all(); const i = all.findIndex(p => p.id === id); if (i < 0) return false; all[i] = {...all[i], ...update, id: all[i].id, ownerId: all[i].ownerId}; writeJson(projectsFile, all); return true },
  delete: (id: string) => { const all = projects.all(); const next = all.filter(p => p.id !== id); if (next.length === all.length) return false; writeJson(projectsFile,next); return true },
}
export const applications = {
  all: () => readJson<Application>(applicationsFile),
  create: (application: Application) => { const all = applications.all(); all.push(application); writeJson(applicationsFile, all) },
  updateStatus: (id: string, status: Application['status']) => {
    const all = applications.all()
    const index = all.findIndex(a => a.id === id)
    if (index < 0) return undefined
    all[index] = { ...all[index], status }
    writeJson(applicationsFile, all)
    return all[index]
  },
}
