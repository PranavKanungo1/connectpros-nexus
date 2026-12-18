import fs from 'node:fs'
import { dataDir, dataFile } from './dataPaths.js'

const teamsFile = dataFile('teams.json')
const messagesFile = dataFile('messages.json')

export interface Team { id:string; name:string; description:string; ownerId:string; members:{userId:string;role:string}[]; createdAt:string }
export interface Message { id:string; conversationId:string; senderId:string; text:string; createdAt:string }

fs.mkdirSync(dataDir(),{recursive:true})
if (!fs.existsSync(teamsFile)) fs.writeFileSync(teamsFile,'[]')
if (!fs.existsSync(messagesFile)) fs.writeFileSync(messagesFile,'[]')
const read = <T>(file:string)=>JSON.parse(fs.readFileSync(file,'utf8')) as T[]
const write = (file:string,value:unknown[])=>fs.writeFileSync(file,JSON.stringify(value,null,2))

export const teams = {
  all:()=>read<Team>(teamsFile),
  find:(id:string)=>read<Team>(teamsFile).find(t=>t.id===id),
  create:(team:Team)=>{const all=teams.all();all.push(team);write(teamsFile,all)},
  update:(team:Team)=>{const all=teams.all();const i=all.findIndex(t=>t.id===team.id);if(i<0)return false;all[i]=team;write(teamsFile,all);return true},
}
export const messages = {
  all:()=>read<Message>(messagesFile),
  create:(message:Message)=>{const all=messages.all();all.push(message);write(messagesFile,all)},
}
