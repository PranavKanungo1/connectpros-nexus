import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export type Role = 'Freelancer' | 'Client' | 'Student' | 'Business'

export interface User {
  id: string
  name: string
  email: string
  passwordHash: string
  role: Role
  createdAt: string
}

const here = path.dirname(fileURLToPath(import.meta.url))
const dataFile = path.join(here, '..', 'data', 'users.json')

function readUsers(): User[] {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true })
  if (!fs.existsSync(dataFile)) fs.writeFileSync(dataFile, '[]')
  return JSON.parse(fs.readFileSync(dataFile, 'utf8')) as User[]
}

function writeUsers(users: User[]) {
  fs.writeFileSync(dataFile, JSON.stringify(users, null, 2))
}

export const users = {
  all: readUsers,
  findByEmail: (email: string) => readUsers().find(u => u.email.toLowerCase() === email.toLowerCase()),
  findById: (id: string) => readUsers().find(u => u.id === id),
  create: (user: User) => {
    const all = readUsers()
    all.push(user)
    writeUsers(all)
  },
}
