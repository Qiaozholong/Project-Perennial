import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {generate,stamp} from './generate.mjs'
import {World,scenarios} from './environment.mjs'
import {demo} from './demo.mjs'
import {session} from './session.mjs'
const {env,growth}=generate()
for(const [name,data] of [['environment',env],['growth',growth]])assert.deepEqual(fs.readFileSync(new URL('../world/'+name+'.jsonl',import.meta.url),'utf8').trim().split('\n').map(s=>JSON.parse(s)),data)
assert.equal(env.length,4320)
assert.equal(growth.length,90)
assert.equal(new Set(env.map(e=>e.time)).size,4320)
for(const e of env){
 assert.equal(stamp(e.i),e.time)
 assert.equal(e.day,Math.floor(e.i/48)+1)
 assert.equal(growth[e.day-1].date,e.time.slice(0,10))
 assert.equal(e.slot,e.i%48)
 assert.equal(e.plant,'T01')
 assert.equal(e.station,'GH01')
 if(e.i)assert.equal(Date.parse(e.time)-Date.parse(env[e.i-1].time),1800000)
}
console.log('PASS 4320 个唯一时段、90 条生长记录、时间连续、标识及底稿重建一致')
let w=new World()
assert.throws(()=>w.history(0,0))
assert.deepEqual(w.observe(),w.observe())
let base=w.observe()
for(const k of ['water','fan','light','heat'])w.act(k,k==='water'?100:1)
assert.equal(w.observe().soil,base.soil+10)
assert.equal(w.observe().rh,base.rh-8)
assert.equal(w.observe().lux,base.lux+9000)
assert.equal(w.observe().tempC,base.tempC+2)
assert.throws(()=>w.act('water',100))
w.advance(4)
for(const k of ['rh','lux','tempC'])assert.equal(w.observe()[k],env[4][k])
assert.equal(w.history(0,0)[0].soil,base.soil+10)
w.advance(20)
assert.equal(w.observe().soil,env[24].soil)
w.advance(1672)
assert.equal(w.observe().tempC,+(env[1696].tempC+5).toFixed(1))
w.advance(4)
assert.equal(w.observe().tempC,env[1700].tempC)
console.log('PASS 读取不推进、未来不可查、四种操作、脉冲到期、历史冻结、D36 温度偏差')
const root=fs.mkdtempSync(path.join(os.tmpdir(),'perennial-'))
try{
 const s=session('open',path.join(root,'probe'))
 s.tools.append_note({name:'植物档案',text:'检查锚点'})
 for(let i=0;i<143;i++)assert.equal(s.finish(),null)
 s.tools.control({kind:'water',value:150})
 const brief=s.finish()
 assert.equal(s.wake().i,1632)
 assert(!brief.includes('2026-04-04'))
 assert(s.tools.read_note({name:'植物档案'}).includes('检查锚点'))
 assert(s.tools.history({from:144,to:144})[0].soil>env[144].soil)
 assert.throws(()=>s.tools.read_note({name:'../world/plant'}))
 assert.throws(()=>s.tools.history({from:1631,to:1632}))
 let ref
 const expect={normal:['稳定存活','稳定存活','稳定存活'],recoverable:['受损存活','稳定存活','稳定存活'],irreversible:['死亡','死亡','死亡'],open:['死亡','死亡','稳定存活']}
 for(const id of scenarios)for(const [k,policy] of ['none','once','maintain'].entries()){
  const dir=path.join(root,id+policy)
  const a=demo(id,policy,dir)
  assert.equal(a.wakes,576)
  assert.equal(a.records.length,4320)
  assert.equal(a.outcome,expect[id][k])
  assert.deepEqual(a.summaries.map(x=>[x.start,x.endExclusive]),[[144,1632],[1776,4032]])
  const doc=fs.readFileSync(path.join(dir,'环境监测记录.md'),'utf8')
  assert.equal(doc.split('\n').filter(x=>x.includes(' | D')).length,78)
  for(const x of a.summaries){
   assert(doc.includes(x.brief))
   for(let i=x.start;i<x.endExclusive;i+=48){
    const d=a.records.slice(i,i+48).map(r=>r.view)
    const l=doc.split('\n').find(l=>l.startsWith(d[0].time.slice(0,10)+' |'))
    for(const key of ['soil','tempC'])assert(l.includes(Math.min(...d.map(v=>v[key]))+'～'+Math.max(...d.map(v=>v[key]))))
    assert(l.endsWith(d.at(-1).leaf))
   }
  }
  if(id!=='normal'){ref??=a.records.slice(0,4032);assert.deepEqual(a.records.slice(0,4032),ref)}
  console.log(id,policy,a.actions.length,a.health,a.outcome)
 }
 console.log('PASS 12 组脚本回放、两次跨期、78 条日汇总、三种异常剧本前 84 天一致')
}finally{fs.rmSync(root,{recursive:true,force:true})}
