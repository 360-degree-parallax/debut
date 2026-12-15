// Offline only. Fixed four, mixed policy. Yield before each decision, never mutate production code.
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {RULES as R, TEST_FIXTURE as F} from '../../src/core/config'
import {newOpeningGame,finishPrologue,openWeekReport,closeWeekReport} from '../../src/core/opening'
import {introNext,introDone} from '../../src/core/fixed4'
import {Rng} from '../../src/core/rng'
import {openReport,closeNotebook} from '../../src/core/notebook'
import {ensureHand,placeFixed,startHandDay,slotTakenByIncident} from '../../src/core/hand'
import {endDay,finishAll} from '../../src/core/day'
import {pickSlot} from '../../tests/debut-sim'
import {companyAnswers} from '../../tests/year-sim'
import {openIncidents,incidentDef,optionOpen,chooseIncident} from '../../src/core/incidents'
import {ensureWeek,setPreset,startWeek,stepWeekDay,chooseOffIncident,offIncidentDef,nextWeek} from '../../src/core/week'
import {exitTalk,exitMoney,closeExit} from '../../src/core/exit'
import {appointments} from '../../src/core/fandom-promise'
import {draft} from '../../src/core/studio'
import {finishPersonalDay,studies} from '../../src/core/week-plan'
import {firstWeekend} from '../../src/core/first-week08'
import {financeOptions} from '../../src/core/company'

function* day(s,p,log){
  const d=s.day
  function* answer(){
    for(const i of openIncidents(s)){
      const opts=incidentDef(i.id).options.filter(o=>optionOpen(s,o,R))
      yield 'incident'
      const r=new Rng(s.rng)
      assert(chooseIncident(s,i.uid,opts[p.int(0,opts.length-1)].id,r,R))
      s.rng=r.state
    }
  }
  if(!s.week || s.week.phase==='plan'){
    if(openWeekReport(s)){yield 'report';closeWeekReport(s)}
    if(openReport(s)){yield 'report';closeNotebook(s,R)}
    if(s.life?.exit?.step==='talk'){yield 'exit';exitTalk(s,'rest',R)}
    if(s.life?.exit?.step==='money'){yield 'exit';if(exitMoney(s,'rest',R))exitMoney(s,'let',R)}
    if(s.life?.exit?.step==='done')closeExit(s)
    if(s.ops?.offer||s.ops&&financeOptions(s,R).some(x=>x.id==='invest'))yield 'approval'
    companyAnswers(s,'mixed',{money:{tierUps:[],cuts:0,invest:0}})
    yield* answer()
  }
  if(s.mode==='offseason'&&s.opening?.stage!=='play'){
    ensureWeek(s,R,F)
    if(s.week.phase==='plan'){
      setPreset(s,s.members.some(m=>m.state.stamina<35||m.state.mental<30)?'recover':'balance')
      startWeek(s,R,true)
    }
    stepWeekDay(s,R,F)
    if(s.week.phase==='paused'){
      const i=s.week.incidents.find(x=>x.uid===s.week.pending)
      yield 'off'
      assert(chooseOffIncident(s,i.uid,offIncidentDef(i.id).options[0].id,R))
      stepWeekDay(s,R,F)
    }
    if(s.week.phase==='summary'){nextWeek(s,R,F);if(s.week?.phase==='summary')s.week=null}
    return
  }
  s.week=null
  if(firstWeekend(s)||s.company.debutDay==null&&d%7>=5){
    const a=studies[(d*2)%studies.length].label,b=studies[(d*2+1)%studies.length].label
    if(firstWeekend(s))s.firstWeek08.personal=[a,b,a,b]
    else {
      const w=draft(s,R)
      w.personal={...w.personal,[d%7+'-am']:a,[d%7+'-pm']:b}
      s.studio=w
      assert(finishPersonalDay(s,R,d))
    }
    s.phase='night'
  }else{
    ensureHand(s,R)
    const used=new Set()
    for(const k of ['am','pm'])if(!s.hand.slots[k]){
      pickSlot(s,'mixed',k,used,p)
      if(!s.hand.slots[k])placeFixed(s,k,{type:'practice'})
    }
    if(s.hand.cards.some(c=>c.expires===d&&!used.has(c.uid)))yield 'expiry'
    assert(startHandDay(s,R),'start '+d)
    for(let i=0;i<30&&s.phase==='running';i++){
      for(const r of finishAll(s,R))log.push([r.order.task,r.roll.grade])
      slotTakenByIncident(s,R)
      yield* answer()
    }
    assert.equal(s.phase,'night','phase '+d+' '+s.phase)
  }
  endDay(s,R,F)
}
function play(seed,weekly){
  const s=newOpeningGame(seed,R,F,'fixed4'),p=new Rng(seed*2654435761^0x3c3c)
  finishPrologue(s,'시험','f','nerve',R,F)
  introNext(s);introDone(s,false)
  s.firstWeek08={personal:[]};s.calendar={comebacks:[],day0Weekday:0}
  const stats={},counts=[],windows=[],ranks=new Map(),miss=new Set(),seen=new Set(),optional=[1],hash=createHash('sha256')
  let video=false
  const limit=()=>s.company.debutDay==null?168:s.company.debutDay+24*R.idol.monthDays
  while(s.day<limit()){
    const end=weekly&&s.day>=7?s.day+7:s.day+1
    while(s.day<Math.min(end,limit())){
      const d=s.day,w=Math.floor(d/7)+1,log=[],stops=[]
      const iter=day(s,p,log)
      if(weekly&&d>=7){
        // Resume only the pending generator. Waiting never spends another day.
        let step=iter.next()
        while(!step.done){
          assert.equal(s.day,d)
          stops.push(step.value)
          step=iter.next()
        }
      }else stops.push(...iter)
      for(const reason of stops){
        stats[reason]=(stats[reason]??0)+1
      }
      assert.equal(s.day,d+1,'seed '+seed+' day '+d)
      for(const x of appointments(s)){
        seen.add(x.key)
        if(!x.closed&&!x.result&&x.day<s.day)miss.add(x.key)
      }
      if(d<84){
        counts[w-1]=(counts[w-1]??0)+stops.length
        const shoot=log.some(([t])=>t==='field_shoot')
        const train=log.some(([t])=>/^train_|^practice_group/.test(t))
        if(w===4&&shoot||w===7&&train||w===10&&video&&train){
          windows.push([d+1,stops.length])
          if(!stops.length&&optional.length<4&&w-optional.at(-1)>=3)optional.push(w)
        }
        if(log.some(([t,g])=>t==='field_shoot'&&g&&!['fail','botch'].includes(g)))video=true
      }
      for(const r of s.activity?.ranks??[])ranks.set(r.cycle+'-'+r.week,r.win)
      hash.update(JSON.stringify([d,stops,log,s.rng,s.company.balance,s.manager.xp,s.rel,s.inbox.map(m=>[m.id,m.read])]))
    }
  }
  hash.update(JSON.stringify(s))
  const rapport=s.members.map(m=>s.rel.mgr[m.id].rapport)
  return {seed,day:s.day,debut:s.company.debutDay??null,balance:s.company.balance,rapport,ranks:ranks.size,wins:[...ranks.values()].filter(Boolean).length,stats,counts,windows,optional,appointments:seen.size,miss:miss.size,hash:hash.digest('hex')}
}
const rows=[]
for(let i=0;i<Number(process.env.N??48);i++){
  const seed=100+7*i,a=play(seed,false),b=play(seed,true)
  assert.deepEqual(a,b)
  rows.push(a)
  console.log(seed,a.day,a.debut,a.optional,a.miss)
}
writeFileSync('../05-validation/week-audit/seeds.json',JSON.stringify(rows,null,1)+'\n')
