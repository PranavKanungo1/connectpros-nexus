import fs from 'node:fs'
import { dataDir, dataFile as runtimeDataFile } from './dataPaths.js'

export interface Profile {
  userId: string
  title: string
  bio: string
  skills: string[]
  hourlyRate: number
  experience: 'Entry'|'Intermediate'|'Expert'
  availability: 'Available'|'Limited'|'Unavailable'
  expertise?: string[]
  city?: string
  area?: string
  radius?: number
  portfolioUrl?: string
  experienceText?: string
  updatedAt: string
}

const file = runtimeDataFile('profiles.json')
fs.mkdirSync(dataDir(), { recursive: true })
if (!fs.existsSync(file)) fs.writeFileSync(file, '[]')

export const profiles = {
  all: () => JSON.parse(fs.readFileSync(file,'utf8')) as Profile[],
  find: (userId:string) => JSON.parse(fs.readFileSync(file,'utf8')).find((p:Profile) => p.userId === userId) as Profile|undefined,
  upsert: (profile:Profile) => {
    const all = JSON.parse(fs.readFileSync(file,'utf8')) as Profile[]
    const i = all.findIndex(p => p.userId === profile.userId)
    if (i >= 0) all[i] = profile; else all.push(profile)
    fs.writeFileSync(file, JSON.stringify(all,null,2))
  },
}
