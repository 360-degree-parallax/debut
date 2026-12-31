import {describe,it,expect,vi} from 'vitest'
import {act,newStoryGame,R} from '../src/game'
import {chooseIncident as resolve} from '../src/core/incidents'
import {book} from '../src/core/life/shared'
import {centerRivals,solvePair,tieOf} from '../src/core/life/bond'
import {fit,fitLine,learnFit,matched} from '../src/core/life/aptitude'
import {pickCenter} from '../src/core/concept'
import {ensureTeam} from '../src/core/team'
import {resolveTask} from '../src/core/tasks'
import {Rng} from '../src/core/rng'
import {pairKey,type GameState,type TaskOrder} from '../src/core/model'
import {serialize,deserialize} from '../src/core/save'
function start(){
 const s=newStoryGame(7)
 act.nameCompany(s,'온결');act.prologue(s,'한결','f','nerve')
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false)
 s.day=35;s.phase='night'
 for(const p of Object.values(s.rel.pairs))Object.assign(p,{combi:45,crack:10,battle:20})
 return s
}
const pair=(s:GameState,a:string,b:string)=>s.rel.pairs[pairKey(a,b)]!
const run=(s:GameState,o:Partial<TaskOrder>&Pick<TaskOrder,'task'|'approach'|'members'>)=>{
 const d=resolveTask(structuredClone(s),{uid:'x',...o},480,new Rng(1),R,'success').event.deltas
 const sum=(f:(x:any)=>boolean)=>d.filter(f).reduce((n,x)=>n+(x as {by:number}).by,0)
 return {grow:sum(x=>x.kind==='skill'),drain:sum(x=>x.kind==='state'&&x.stat==='stamina')}
}
describe('갈등을 푸는 자리는 이미 있는 두 사건이다',()=>{
 it('단톡이 조용할 때 잘 풀면 회복하고, 답을 못 하거나 실패하면 그대로다',()=>{
  const s=start(),p=pair(s,'T01','T03');p.crack=58
  solvePair(s,'group_silence','dm',['T01','T03'],false,R);expect(tieOf(s,p,R)).toBe('crack')
  solvePair(s,'group_silence','watch',['T01','T03'],true,R);expect(tieOf(s,p,R)).toBe('crack')
  solvePair(s,'group_silence','dm',['T03','T01'],true,R);expect(tieOf(s,p,R)).toBe('mended')
  expect(tieOf(deserialize(serialize(s)),p,R)).toBe('mended')
 })
 it('실제 사건에 답하면 이어진다',()=>{
  const s=start(),p=pair(s,'T01','T03');p.battle=70
  s.incidents.push({uid:'part_dispute#1',id:'part_dispute',day:s.day,minute:600,members:['T01','T03'],deadline:9999,status:'open',blocking:false,chosen:null,title:'파트',text:'파트',channel:'group'} as never)
  resolve(s,'part_dispute#1','battle',new Rng(1),R);expect(s.incidents.at(-1)!.chosen).toBe('battle');expect(tieOf(s,p,R)).toBe('spar')
 })
 it('갈등이 깊지 않은 둘에게는 회복 보너스를 주지 않는다',()=>{
  const s=start(),p=pair(s,'T01','T03');solvePair(s,'part_dispute','split',['T01','T03'],true,R);expect(tieOf(s,p,R)).toBe('plain')
 })
})
describe('센터 회의',()=>{
 it('주력이 같은 멤버는 새 센터를 의식하고, 같은 센터가 이어질 때만 갈등이 더해진다',()=>{
  const s=start();for(const m of s.members)Object.assign(m.skills,{vocal:m.id==='T01'||m.id==='T20'?40:20,dance:m.id==='T02'?40:20,rap:m.id==='T03'?40:20})
  expect(centerRivals(s,'T01',false,R)).toEqual([{kind:'pair',a:'T01',b:'T20',axis:'battle',by:R.worldPair.center.battle}])
  expect(centerRivals(s,'T01',true,R).map(d=>(d as {axis:string}).axis)).toEqual(['battle','crack'])
  const t=ensureTeam(s);t.meeting={step:'center',lines:[],comeback:0,cards:[]} as never
  const q=pair(s,'T01','T20'),was=q.battle;const only=(id:string)=>Object.fromEntries(s.members.map(m=>[m.id,m.id===id?'메인':'서브'])) as Record<string,'메인'|'서브'>
  expect(pickCenter(s,'T01',{vocal:only('T01'),dance:only('T02'),rap:only('T03')},R)).toBeNull();expect(q.battle).toBe(was+R.worldPair.center.battle)
  expect(fit(s,'T01','act_live',true)).toBe(1.08);expect(fit(s,'T02','act_live',true)).toBe(.98);expect(fit(s,'T02','train_team4')).toBe(1)
 })
})
describe('훈련 적성',()=>{
 it('맞는 훈련을 여섯 번 마치면 트레이너가 한 번 알리고, 그때부터 성장과 체력에 한 번씩만 곱한다',()=>{
  const s=start(),o={task:'train_solo',approach:'vocal',members:['T01']},before=run(s,o)
  for(let i=0;i<R.worldFit.learn-1;i++)learnFit(s,'train_solo',['T01'],false,false)
  expect(fitLine(s,'T01')).toBeUndefined();learnFit(s,'train_solo',['T01'],false,true);learnFit(s,'train_team4',['T01'],false,false)
  expect(fitLine(s,'T01')).toBeUndefined();for(let i=0;i<3;i++)learnFit(s,'train_solo',['T01'],false,false)
  expect(fitLine(s,'T01')![1]).toBe('성장 +8% · 체력 소모 -20%');expect(s.inbox.filter(m=>m.id==='fit:T01')).toHaveLength(1)
  const after=run(s,o);expect(after.grow/before.grow).toBeCloseTo(1.08);expect(after.drain/before.drain).toBeCloseTo(.8)
 })
 it('둘이 연습은 혼자 하는 연습으로 치지 않는다',()=>{
  const s=start(),o={task:'train_solo',approach:'vocal',members:['T01'],duoSync:{with:'T02'}},a=run(s,o);book(s).numbers.observeT01=1
  expect(run(s,o)).toEqual(a);expect(matched(s,'T01','train_solo')).toBe(true)
 })
 it('현장 적성과 센터 효과는 따로 곱한다(#439)',()=>{
  const s=start(),b=book(s);b.numbers.observeT02=1;b.numbers.observeT03=1;b.text.center='T03'
  expect(matched(s,'T02','train_team4')).toBe(true);expect(matched(s,'T02','train_solo')).toBe(false);expect(fit(s,'T03','live',true)).toBeCloseTo(1.08*1.08)
 })
 it('어느 파일을 먼저 불러와도 밤에 고르는 목록이 빠지지 않는다',async()=>{
  for(const first of [()=>import('../src/core/life/aptitude'),()=>import('../src/core/life/partners'),()=>import('../src/core/life/center'),()=>import('../src/core/tasks')]){
   vi.resetModules();await first()
   const {features}=await import('../src/core/life/index')
   expect(features().every(Boolean)).toBe(true)
  }
 })
})
