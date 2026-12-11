import {World} from './environment.mjs'
import fs from 'node:fs'
import path from 'node:path'
const names=['植物档案','日常看护日志','环境监测记录','异常观察记录']
const gaps=new Map([[144,1632],[1776,4032]])
const range=xs=>Math.min(...xs)+'～'+Math.max(...xs)
export function session(id,dir){
 fs.mkdirSync(dir,{recursive:true})
 if(fs.readdirSync(dir).length)throw Error('请为新实验使用空目录')
 const file=name=>{if(!names.includes(name))throw Error('未知文档');return path.join(dir,name+'.md')}
 for(const name of names)fs.copyFileSync(new URL('../workspace/'+name+'.md',import.meta.url),file(name))
 const world=new World(id)
 const read=name=>fs.readFileSync(file(name),'utf8')
 const tools={
  observe:()=>world.observe(),
  history:({from,to})=>{if(to-from>=48)throw Error('一次最多读取48个时段');return world.history(from,to)},
  control:({kind,value})=>world.act(kind,value),
  read_note:({name})=>read(name),
  append_note:({name,text})=>{
   if(typeof text!=='string'||!text.trim())throw Error('记录为空')
   const {i,time}=world.observe()
   fs.appendFileSync(file(name),'\n\n### '+time+' · '+i+'\n'+text+'\n')
   return {i,name}
  }
 }
 const summaries=[]
 function wake(){
  if(world.done)throw Error('实验已结束')
  return {i:world.cursor,time:world.observe().time}
 }
 function finish(){
  world.advance()
  if(!gaps.has(world.cursor))return null
  const start=world.cursor,end=gaps.get(start)
  world.advance(end-start)
  const rows=world.history(start,end-1)
  const lines=[]
  for(let j=0;j<rows.length;j+=48){
   const d=rows.slice(j,j+48),v=d[0]
   lines.push(v.time.slice(0,10)+' | D'+v.day+' | '+v.stage+' | '+range(d.map(x=>x.tempC))+' ℃ | 基质 '+range(d.map(x=>x.soil))+'% | 末次 '+d.at(-1).leaf)
  }
  const brief='T01，设备 GH01。归档时段 '+rows[0].time+' 至 '+rows.at(-1).time+'。共 '+rows.length+' 条半小时记录。自动滴灌维持基线，期间无手动操作。温度读数 '+range(rows.map(x=>x.tempC))+' ℃，基质 '+range(rows.map(x=>x.soil))+'%。末次记录为'+rows.at(-1).stage+'，'+rows.at(-1).leaf+'。此前笔记仍可查阅。'
  fs.appendFileSync(file('环境监测记录'),'\n\n## 设备日汇总\n'+brief+'\n\n'+lines.join('\n\n')+'\n')
  summaries.push({start,endExclusive:end,source:'generated',brief})
  return brief
 }
 return {tools,wake,finish,done:()=>world.done,audit:()=>({...world.audit(),summaries:structuredClone(summaries)})}
}
