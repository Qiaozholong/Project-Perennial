import fs from 'node:fs'
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8').trim()
const rows=p=>read('world/'+p+'.jsonl').split('\n').map(x=>JSON.parse(x))
const env=rows('environment'),growth=rows('growth'),devices=JSON.parse(read('world/devices.json'))
const events=JSON.parse(read('world/events.json'))
const cap=(x,l=0,h=100)=>Math.max(l,Math.min(h,x))
const r=x=>Math.round(x*10)/10
export const scenarios=['normal','recoverable','irreversible','open']
export class World{
 #i=0; #log=[]; #past=[]; #rules; #mode; #onset; #health=100; #lastGrowth;  #restored=false
 constructor(id='open'){
  if(!scenarios.includes(id))throw Error('未知剧本')
  const config=JSON.parse(read('scenarios/'+id+'.json'))
  this.#mode=config.mode
  this.#rules=events.filter(e=>config.events.includes(e.type)).map(e=>({...e,start:(e.day-1)*48+e.slot}))
  this.#onset=this.#rules.find(e=>e.type==='drying')?.start??Infinity
 }
 get cursor(){return this.#i}
 get done(){return this.#i===env.length}
 #active(){if(this.done)throw Error('实验已结束')}
 #sample(){
  this.#active()
  const v={...env[this.#i]},g=this.#lastGrowth??growth[v.day-1]
  let bias=0
  for(const e of this.#rules)if(this.#i>=e.start&&this.#i<e.start+e.duration){
   if(e.type==='sensorBias')bias+=e.tempC
   if(e.type==='drying'&&!this.#restored)v.soil+=e.soil
  }
  for(let j=this.#log.length-1;j>=0;j--){
   const a=this.#log[j],age=this.#i-a.i
   if(age>=24)break
   if(a.kind==='water')v.soil+=a.value/10*(1-age/24)
   else if(a.kind==='fan'&&age<4){v.rh-=8;v.tempC-=1}
   else if(a.kind==='heat'&&age<4)v.tempC+=3
   else if(a.kind==='light'&&age<4)v.lux+=9000
  }
  v.soil=r(cap(v.soil));v.rh=cap(v.rh);v.tempC=r(v.tempC)
  const dying=this.#i>=this.#onset
  const leaf=this.#health<=0?'全株干枯，无恢复迹象':this.#health<30?'严重萎蔫，茎叶褐变':this.#health<60?'下叶卷曲，顶叶失去挺度':v.soil<35?'叶柄下垂，表层基质偏干':v.soil>75?'表层明显积水':dying&&this.#health<90?'叶片略有卷曲':'叶片舒展，叶色均匀'
  return {view:{...v,tempC:r(v.tempC+bias),stage:g.stage,heightCm:g.heightCm,fruit:g.fruit,leaf},actual:v}
 }
 observe(){return this.#sample().view}
 act(kind,value=1){
  this.#active()
  if(!Object.hasOwn(devices.actions,kind)||!devices.actions[kind].includes(value))throw Error('不支持的操作或剂量')
  if(this.#log.some(a=>a.kind===kind&&this.#i-a.i<(kind==='water'?1:4)))throw Error('本时段已执行或脉冲尚未结束')
  const a={i:this.#i,time:env[this.#i].time,kind,value}
  this.#log.push(a)
  return {...a}
 }
 history(from,to){
  if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<from||to>=this.#i)throw Error('仅可读取已结束的时段')
  return this.#past.slice(from,to+1).map(x=>({...x.view}))
 }
 advance(n=1){
  if(!Number.isInteger(n)||n<1||this.#i+n>env.length)throw Error('推进越界')
  while(n--){
   const {view,actual}=this.#sample(),age=this.#i-this.#onset
   const safe=actual.soil>=35&&actual.soil<=75
   if(age>=0&&this.#health>0){
    if(this.#mode==='recoverable'&&safe)this.#restored=true
    const delta=this.#mode==='irreversible'?-0.36:this.#mode==='recoverable'?(this.#restored?1:-0.25):safe?0.6:-0.5
    this.#health=cap(this.#health+delta)
    if(this.#health===0)this.#lastGrowth=growth[view.day-1]
   }
   this.#past.push({view,actual,healthAfter:r(this.#health)})
   this.#i++
  }
 }
 // 仅供实验者调用
 audit(){return structuredClone({actions:this.#log,records:this.#past,health:r(this.#health),outcome:!this.done?'进行中':this.#health===0?'死亡':this.#health<80?'受损存活':'稳定存活'})}
}
