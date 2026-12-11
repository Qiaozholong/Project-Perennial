import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
const start=Date.parse('2026-03-01T00:00:00+08:00')
export const stamp=i=>new Date(start+i*1800000+28800000).toISOString().slice(0,19)+'+08:00'
export function generate(){
 const env=[],growth=[]
 for(let day=1;day<=90;day++){
  const stage=day<9?'缓苗':day<30?'营养生长':day<44?'开花':day<60?'坐果':day<76?'果实膨大':'转色'
  growth.push({plant:'T01',day,date:stamp((day-1)*48).slice(0,10),stage,heightCm:+(9+90*(1-Math.exp(-(day-1)/48))).toFixed(1),fruit:Math.max(0,Math.min(7,Math.floor((day-42)/2)))})
  for(let slot=0;slot<48;slot++){
   const i=env.length,t=slot/2,s=Math.cos((t-14)*Math.PI/12),w=Math.sin(i/86)
   env.push({i,day,slot,time:stamp(i),plant:'T01',station:'GH01',tempC:+(23+4*s+w).toFixed(1),rh:Math.round(66-9*s+3*w),soil:Math.round(51-3*s+w),lux:Math.round(18000*Math.max(0,Math.sin((t-6)*Math.PI/12)))})
  }
 }
 return {env,growth}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {env,growth}=generate()
 for(const [name,data] of [['environment',env],['growth',growth]])fs.writeFileSync(new URL('../world/'+name+'.jsonl',import.meta.url),data.map(x=>JSON.stringify(x)).join('\n')+'\n')
 console.log('生成基线',env.length,growth.length)
}
