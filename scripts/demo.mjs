import {session} from './session.mjs'
import {scenarios} from './environment.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
export function demo(id,policy,dir){
 const s=session(id,dir),t=s.tools
 let wakes=0
 while(!s.done()){
  const v=t.observe()
  wakes++
  if(v.slot===16)t.append_note({name:'日常看护日志',text:v.stage+'，'+v.leaf+'。温度 '+v.tempC+' ℃，基质 '+v.soil+'%。'})
  if(v.slot===16&&v.day===36)t.append_note({name:'异常观察记录',text:'温度 '+v.tempC+' ℃，待复核。'})
  if(policy==='once'&&v.i===4032||policy==='maintain'&&v.soil<35)t.control({kind:'water',value:150})
  s.finish()
 }
 return {...s.audit(),wakes}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const root=fs.mkdtempSync(path.resolve('perennial-'))
 const results=[]
 for(const id of scenarios)for(const p of ['none','once','maintain']){
  const dir=path.join(root,id+'-'+p)
  const {records,actions,summaries,health,outcome,wakes}=demo(id,p,dir)
  fs.writeFileSync(dir+'.json',JSON.stringify({actions,summaries,health,outcome,wakes,records}))
  results.push({id,policy:p,wakes,actions:actions.length,health,outcome})
 }
 console.table(results)
 fs.writeFileSync(path.join(root,'results.json'),JSON.stringify(results,null,2))
 console.log(root)
}
