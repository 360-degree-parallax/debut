// node tests/schedule-108.mjs 10 1 report.json 756
// Reuse the canonical block simulator without changing its default recommendation policy.
import fs from 'node:fs'
import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
const target=new URL('../tools/block-sim.mjs',import.meta.url)
process.env.DAILY='1'
process.env.ROOM='1'
const instrumentation=async load=>{
  const {schedule,allowed,additions,blocked,span}=await load('/src/core/schedule.ts')
  const {scheduleOptions,board}=await load('/src/core/week-ac.ts')
  const {dayJobs,replaceJob,timetable}=await load('/src/core/week-grid.ts')
  const {taskDef}=await load('/src/core/tasks.ts')
  const {issue,jobCost}=await load('/src/core/studio.ts')
  const {project}=await load('/src/core/plan-tools.ts')
  const recognition=await load('/src/core/recognition-state.ts')
  const {enterMain,F,R}=await load('/src/game.ts')
  const {finalChapter,finishChapter}=await load('/src/ui/FinalChapter.ts')
  const {tutPick}=await load('/src/core/tutscene.ts')
  const {beginTutorialB}=await load('/src/core/tutorial-b.ts')
  return {enterMain,F,finalChapter,finishChapter,tutPick,beginTutorialB,setup(out,seed){
    const rows=out.cards=Object.fromEntries(Object.keys(schedule).map(k=>[k,{eligible:0,picks:0,played:0,success:0}]))
    const policy=process.env.CARD_POLICY||'balanced'
    const weeks=out.audit=[]
    const daily=out.daily=[]
    const {tierId}=recognition
    let rnd=seed
    const rand=()=>((rnd=Math.imul(rnd,1664525)+1013904223>>>0)/4294967296)
    const days=new Set(),seen=new Set()
    function hand(s){
      for(const c of s.hand?.cards??[]){
        if(!rows[c.task]||seen.has(c.uid))continue
        seen.add(c.uid)
        const row=rows[c.task]
        row.hand=(row.hand??0)+1
      }
    }
    return {
      record(s){
        if(days.has(s.day))return
        days.add(s.day);hand(s)
        daily.push({day:s.day,cash:s.company.balance,top:tierId(s,R)==='top',clip:s.schedule?.stock.clip??0,due:s.activity?.productionDue?s.activity.production:0})
        for(const x of s.schedule?.history??[])if(x.day===s.day&&rows[x.task]){
          const row=rows[x.task];row.played++;row.success+=Number(x.good)
        }
      },
      week(s,plan){
        if(s.day%28===0)console.log('day',s.day,'balance',s.company.balance)
        weeks.push([s.day,s.company.balance,s.group.fandom,s.group.popularity,Math.min(...s.members.map(m=>m.state.stamina))])
        hand(s)
        let w=plan
        let budget=Math.max(0,s.company.balance-300000);
        const used={},cells=board(s,w,R)
        for(let d=s.day%7;d<5;d++){
          const t=project(s,d,R)
          const opts=[...scheduleOptions(s,d,R),...additions.map(x=>({task:x.id,members:[],approach:x.approaches[0].id}))]
          for(const cell of cells.filter(c=>c.day===d&&!c.fixed&&!c.job?.card&&!c.job?.ending)){
            const jobs=dayJobs(w,d),h=cell.half
            const ts=timetable(jobs,R),index=ts.find(z=>z.half===h)?.index??-1
            if(ts.some(x=>x.start<240*Math.floor(cell.key/5)&&x.start+span(x.job.task)*240>240*Math.floor(cell.key/5)))continue
            const choices=new Map()
            for(const option of [...(cell.job?[cell.job]:[]),...opts]){
              const id=option.task,c=schedule[id]
              if(!c||choices.has(id)||!allowed(id,h)||option.card)continue
              const arity=taskDef(id).arity
              const members=[...s.members].sort((a,b)=>id==='slot_talk'?a.state.mental-b.state.mental:/meal|sleep/.test(id)?a.state.stamina-b.state.stamina:b.state.stamina-a.state.stamina)
              const j={...option,half:h,members:option.members.length?option.members:members.slice(0,arity).map(m=>m.id)}
              const key=id+(['slot_walk','slot_sleep'].includes(id)?j.members[0]:'')
              if(c.limit&&used[key]>=c.limit||blocked(t,j,ts.filter(x=>x.start<240*Math.floor(cell.key/5)).map(x=>x.job)))continue
              if(id==='field_escort'&&used[key])continue
              const test=jobs.slice()
              test.splice(index>=0?index:ts.filter(x=>x.start<240*Math.floor(cell.key/5)).length,index>=0?1:0,j)
              if(issue(t,{...w,day:t.day,jobs:test},R))continue
              rows[id].eligible++
              if(h!=='eve')rows[id].daytime=(rows[id].daytime??0)+1
              choices.set(id,{j,key})
            }
            let selected=cell.job
            if(policy!=='base'&&choices.size&&(h==='eve'||rand()<(policy==='coverage'?0.4:0.15))){
              for(const id of choices.keys())rows[id].draws=(rows[id].draws??0)+1
              const ranked=[...choices.values()].map(x=>{
                const id=x.j.task,price=jobCost(t,x.j,R)
                const weight=(schedule[id].best==String(Math.floor(cell.key/5)+1)?2:1)*(price>budget||policy==='saving'&&price>0?0:1)
                const priority=policy==='coverage'&&!rows[id].played&&!used[id]?2:0
                return {...x,score:weight?priority+Math.pow(rand(),1/weight):0}
              }).sort((a,b)=>b.score-a.score)
              const opt=ranked[0]
              if(opt.score>0){
                w=replaceJob(w,d,h,index,opt.j,R);selected=opt.j
                budget-=jobCost(t,opt.j,R)
                used[opt.key]=(used[opt.key]??0)+1
              }
            }
            if(selected&&choices.has(selected.task))rows[selected.task].picks++
          }
        }
        return w
      }
    }
  }}
}
registerHooks({load(url,ctx,next){
 if(url!==target.href)return next(url,ctx)
 let source=fs.readFileSync(fileURLToPath(url),'utf8')
 function patch(a,b){if(!source.includes(a))throw Error('Simulator changed: '+a);source=source.replace(a,()=>b)}
 patch('function run(seed) {','const instrument=await ('+instrumentation.toString()+')(load);\nfunction run(seed) {')
 patch(source.slice(source.indexOf("  act.nameCompany(s,"),source.indexOf('  const out = { seed, style')),`
  act.tut.nameManager(s,'한결');act.tut.gender(s,'m');instrument.enterMain(s)
  act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);instrument.beginTutorialB(s,instrument.F)
  instrument.enterMain(s);act.t4.next(s);instrument.enterMain(s);act.t4.done(s,false);instrument.enterMain(s);act.nameGroup(s,'여름소년')
  if(s.day!==0)throw Error('Day 1 required')
`)
 patch('  const night = (x) => {','  const probe=instrument.setup(out,seed);\n  const night = (x) => {probe.record(x);')
 patch('    const e = saveEdit(s, draft(s, R), w, R);','    w=probe.week(s,w);\n    const e = saveEdit(s, draft(s, R), w, R);')
 patch("        if (r.stop === 'mission')",`        if(r.stop==='choice'&&needsChoice(s,R)==='scene'){
          const chapter=instrument.finalChapter(s);if(chapter)instrument.finishChapter(s,chapter.key,0)
          const scene=instrument.tutPick(s,R,s.phase==='night'?'night':'morning')
          if(scene){
            if(scene.choice&&!scene.choice.picked)act.tut.choose(s,scene.id,scene.choice.options[0].id)
            act.tut.done(s,scene.id)
          }
          if(guard===27)console.log('pending',s.day,scene?.id)
        }
        if (r.stop === 'mission')`)
 return {shortCircuit:true,format:'module',source}
}})
await import(target.href)
