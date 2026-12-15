import assert from 'node:assert/strict'
import {newOpeningGame,finishPrologue} from '../../src/core/opening'
import {RULES as R, TEST_FIXTURE as F} from '../../src/core/config'
import {beginTutorialB,editScene} from '../../src/core/tutorial-b'
import {tutScene,tutFlags,tutCond,tutGet} from '../../src/core/tutscene'
import {serialize,deserialize} from '../../src/core/save'
import {bookPromise,currentPromise,decidePromise,dismissPromise} from '../../src/core/fandom-promise'
import data from '../../data/tutorial-scenes.json'
import {limits} from '../../src/core/studio-events'
assert.equal(data.scenes.length,65)
assert.equal(data.scenes.filter(x=>x.choice).length,17)
assert.deepEqual([limits.weekly,limits.choices,limits.cooldownDays],[3,2,1])
assert(editScene(tutScene('d2.doha'),data.scenes).lines.some(l=>l.text.includes('아까')))
assert.equal(R.idol.monthDays,28)
const answers=tutScene('d7.report').lines.filter(l=>l.when?.includes('d6.pick'))
assert.equal(answers.length,3)
for(let i=0;i<48;i++){
  const seed=100+7*i
  let s=newOpeningGame(seed,R,F,'fixed4')
  finishPrologue(s,'시험','f','nerve',R,F)
  s.opening.t4.script=true
  s.opening.t4.flags={}
  beginTutorialB(s,F)
  s.day=6
  const f=tutFlags(s)
  const report=()=>answers.map(l=>tutCond(s,R,l.when))
  for(const [j,path] of ['team','history','later'].entries()){
    f['d6.pick']=path
    assert.deepEqual(report(),answers.map((_,k)=>j===k))
    // Shadow a week-six response without modifying the actual calendar.
    s.day=35
    const follow=['d6.ask','d6.chair'].filter(id=>tutCond(s,R,tutScene(id).when))
    assert.deepEqual(follow,[[],['d6.ask'],['d6.chair']][j])
    s.day=6
    delete f['d6.pick']
    assert.deepEqual(report(),[false,false,true])
  }
  for(const [id,d] of [['b.drama',14],['d6.visit',28],['d6.pick',28],['d6.ask',35],['d6.chair',35]]){
    s.day=d
    assert(tutGet(s,R,id))
    f['s:'+id]='1'
    assert.equal(tutGet(deserialize(serialize(s)),R,id),null)
  }
  // Independent appointment fixture. A read flag must never resolve a promise.
  const link='audit:credit:'+seed+':T01'
  s.processed.push('answered:'+link)
  bookPromise(s,link,{appointment:'credit'})
  for(const action of (i%2?['move','keep']:['keep'])){
    s=deserialize(serialize(s))
    const {key}=currentPromise(s)
    assert(decidePromise(s,key,action))
    s=deserialize(serialize(s))
    assert(!decidePromise(s,key,action))
    assert(dismissPromise(s,key))
    assert(!currentPromise(s))
    if(action==='move')s.day++
  }
  assert(!currentPromise(deserialize(serialize(s))))
}
console.log('48 seeds: restored read flags, report selectors and appointment retries OK')

import {act,newStoryGame} from '../../src/game'
import {ensureHand} from '../../src/core/hand'
import {draft,launch,routine,solo,pendingCheckIn,answerCheckIn} from '../../src/core/studio'
for(const rate of [1,2,3,Infinity])for(const yes of [true,false]){
  let s=newStoryGame(3)
  act.nameCompany(s,'시험')
  act.prologue(s,'시험','f','nerve')
  act.t4.done(s,true)
  act.t4.nameGroup(s,'시험')
  act.t4.done(s,false)
  s.day=7;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning'
  ensureHand(s,R)
  const w=draft(s,R)
  w.jobs=[routine(),solo('T02')]
  assert(launch(s,w,R,true))
  act.start(s)
  s.studio.paused=true
  act.tick(s,90)
  assert.equal(s.minute,480)
  s.studio.paused=false
  let acc=0
  for(let i=0;i<500&&!pendingCheckIn(s);i++){
    if(rate===Infinity)act.finishAll(s)
    else{
      acc+=250*rate/(R.realMsPerGameHour/60)
      const step=Math.floor(acc)
      if(step)act.tick(s,step)
      acc-=step
    }
  }
  assert.equal(s.minute,510)
  s=deserialize(JSON.stringify({...JSON.parse(serialize(s)),version:11}))
  assert.equal(s.version,12)
  act.finishAll(s)
  assert.equal(s.minute,510)
  assert(answerCheckIn(s,R,yes))
  assert(!answerCheckIn(s,R,yes))
  assert.equal(s.queue.length,yes?2:1)
}
console.log('1x/2x/3x/finishAll both answers paused and resumed once')
