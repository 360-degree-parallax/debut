import {describe,it,expect} from 'vitest'
import {act,newStoryGame,R} from '../src/game'
import {TEST_FIXTURE} from '../src/core/config'
import {activityNight,ensureActivity,weekRanking} from '../src/core/activity'
import {weekBoard} from '../src/core/stage-day'
import {book} from '../src/core/life/shared'
import {chooseLife,lifeNight,views} from '../src/core/life/index'
import {growNova,novaAt,novaNight,novaScore,pushOf} from '../src/core/life/nova'
import {groupsOf,growRivals,rivalAt,rivalsNight} from '../src/core/life/rivals'
import cast from '../data/first-cast.json'
import {serialize,deserialize} from '../src/core/save'
import type {GameState} from '../src/core/model'
const F={...TEST_FIXTURE,calendar:{...TEST_FIXTURE.calendar,comebacks:[84],day0Weekday:0}}
function start(seed=7){
 const s=newStoryGame(seed)
 act.nameCompany(s,'온결');act.prologue(s,'한결','f','nerve')
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false)
 s.phase='night';return s
}
const nights=(s:GameState,to:number)=>{for(;s.day<to;s.day++)novaNight(s,book(s),R)}
/** 데뷔 활동 첫날(DAY 85)의 밤 */
function live(seed=7){
 const s=start(seed);nights(s,84)
 s.calendar=F.calendar;s.company.debutDay=84;s.group.popularity=30;ensureActivity(s,R,F)
 expect(s.activity!.phase).toBe('live');s.phase='night';return s
}
const texts=(s:GameState,id='')=>s.inbox.filter(m=>m.id.startsWith('nova:'+id)).map(m=>m.text)
const detail=(s:GameState)=>views(s,'T01',R).find(v=>v.title==='팬과 경쟁 팀')!
/** 순위가 나오는 날까지 밤마다 정산 */
const week=(s:GameState)=>{const end=s.day+6-((s.day-84)%7);for(;;){activityNight(s,R,F);s.teamOps!.numbers.closed=-1;lifeNight(s,R);if(s.day===end)break;s.day++}s.day++}
describe('라이벌 독립 성장',()=>{
 it('아무것도 하지 않아도 매주 한 번 움직이고 연습 · 홍보 · 휴식 · 컴백이 모두 나온다',()=>{
  const s=start(),seen=new Set<string>();let was=0
  for(;s.day<7*40;s.day++){
   novaNight(s,book(s),R);novaNight(s,book(s),R)
   const n=s.teamOps!.nova!;expect(n.weeks.at(-1)!.w).toBe(Math.floor((s.day+1)/7));expect(new Set(n.weeks.map(x=>x.w)).size).toBe(n.weeks.length);expect(n.weeks.length).toBeLessThanOrEqual(16)
   const x=novaAt(s,s.day)!;if(x.w!==was){seen.add(x.act);was=x.w}
   expect(x.tired).toBeLessThanOrEqual(100);expect(x.tired).toBeGreaterThanOrEqual(0)
  }
  expect([...seen].sort()).toEqual(['come','promo','rest','train'])
  expect(novaAt(s,s.day)!.skill).toBeGreaterThan(R.worldRival.start.skill+15);expect(novaAt(s,s.day)!.fame).toBeGreaterThan(R.worldRival.start.fame+10)
 })
 it('같은 시드는 같은 길을 가고, 저장을 거치거나 오래 비워도 달라지지 않는다',()=>{
  const a=start(),b=start(),c=start();nights(a,200)
  nights(b,101);const d=deserialize(serialize(b));nights(d,200)
  c.day=200;growNova(c,book(c),Math.floor(200/7),R)
  expect(d.teamOps!.nova).toEqual(a.teamOps!.nova);expect(c.teamOps!.nova).toEqual(a.teamOps!.nova)
  const e=start(8);nights(e,200);expect(e.teamOps!.nova!.weeks).not.toEqual(a.teamOps!.nova!.weeks)
 })
 it('데뷔 전에는 공개된 소식만 보이고 순위와 대응이 없다',()=>{
  const s=start();nights(s,40)
  expect(texts(s,'teaser').length).toBe(2);expect(texts(s).join()).not.toContain('위');expect(detail(s).detail).toContain('데뷔 전');expect(detail(s).detail).not.toMatch(/\d위/)
  expect(detail(s).actions.some(a=>['collab','own','focus'].includes(a.id))).toBe(false)
  nights(s,60);expect(detail(s).detail).toContain('우리 순위는 데뷔한 뒤');expect(detail(s).actions.some(a=>a.id==='collab')).toBe(false)
 })
 it('실제 순위는 자란 점수만 쓰고 활동 번호 성장을 겹쳐 더하지 않는다',()=>{
  const s=live(),a=s.activity!,score=(x=a)=>weekRanking(s,x,0,R).list.find(t=>t.id==='nova')!.score
  const one=score();expect(one/novaScore(s,s.day,R)!).toBeGreaterThan(.84);expect(one/novaScore(s,s.day,R)!).toBeLessThan(1.16)
  // 난수는 활동 번호로도 갈리므로 흩어짐 폭 안에서만 달라야 한다(예전 식이면 grow 12 × 9가 더해짐)
  expect(score({...a,cycle:10})/novaScore(s,s.day,R)!).toBeLessThan(1.16)
  delete s.teamOps!.nova;expect(novaScore(s,s.day,R)).toBeUndefined();expect(score()).toBeGreaterThan(0)
 })
 it('대응은 그 주 순위에 한 번 반영되고 비용이 다르며 다음 주 기사로 돌아온다',()=>{
  const base=live(),us=(s:GameState)=>weekRanking(s,s.activity!,0,R).list.find(t=>t.us)!.score
  for(const kind of ['collab','own','focus'] as const){
   const s=live(),m=s.members.find(m=>m.id==='T01')!,was={stamina:m.state.stamina,pop:s.group.popularity,fan:s.group.fandom,fame:novaAt(s,s.day)!.fame}
   expect(chooseLife(s,'T01',kind,R)).toBe(true);expect(s.teamOps!.nova!.moves).toHaveLength(1)
   expect(pushOf(s,84,R)).toBe(R.worldRival.push[kind]);expect(pushOf(s,91,R)).toBe(1)
   expect(m.state.stamina).toBeLessThan(was.stamina);expect(Math.sign(s.group.popularity-was.pop)).toBe(Math.sign(R.worldRival.cost[kind].popularity))
   expect(novaAt(s,s.day)!.fame-was.fame).toBe(kind==='collab'?2:0)
   if(kind==='focus')expect(us(s)/us(base)).toBeCloseTo(1.08)
   const board=weekBoard(s,R)!;expect(board.teams.find(t=>t.us)!.score).toBe(Math.round(us(s)))
   s.day++;s.phase='night';expect(detail(s).actions.some(a=>['collab','own','focus'].includes(a.id))).toBe(false)
   const t=deserialize(serialize(s));week(t);expect(texts(t,'move')).toHaveLength(1);expect(texts(t,'move')[0]).toContain(t.activity!.ranks[0]!.rank+'위')
   expect(t.teamOps!.nova!.ranks).toEqual([{day:90,us:t.activity!.ranks[0]!.rank,nova:t.activity!.ranks[0]!.nova}])
   expect(detail(t).detail).toContain('최근 음악방송');expect(detail(t).actions.some(a=>a.id===kind)).toBe(true)
  }
 })
 it('대응하지 않은 주에는 기사가 없고, 라이벌 활동이 겹치면 점수가 오른다',()=>{
  const s=live();week(s);expect(texts(s,'move')).toHaveLength(0);expect(s.activity!.ranks).toHaveLength(1)
  const n=s.teamOps!.nova!,x=novaAt(s,s.day)!;x.act='train';x.tired=20;const off=novaScore(s,s.day,R)!;x.act='come';expect(novaScore(s,s.day,R)!/off).toBeCloseTo(1.15/.95)
  n.come=Math.floor(s.day/7)+1;expect(detail(s).detail).toContain('우리 활동과 겹쳐요')
 })
 it('옛 저장은 첫 밤에 지금 주까지 채우고 지난 소식을 한꺼번에 보내지 않는다',()=>{
  const s=start();nights(s,120);delete s.teamOps!.nova;s.inbox=[];const t=deserialize(serialize(s))
  expect(()=>views(t,'T01',R)).not.toThrow();novaNight(t,book(t),R)
  expect(t.teamOps!.nova!.weeks.at(-1)!.w).toBe(Math.floor(121/7));expect(texts(t)).toEqual([])
 })
 it('다른 회사 세 팀도 저마다 움직이고, 소속 없는 연습생은 팀으로 묶지 않는다',()=>{
  const s=start(),mix:Record<string,Record<string,number>>={}
  for(;s.day<7*60;s.day++){rivalsNight(s,book(s),R);rivalsNight(s,book(s),R);if(s.day%7===0)for(const g of groupsOf(R)){const x=rivalAt(s,g.id,s.day)!,c=mix[g.id]??={};c[x.act]=(c[x.act]??0)+1}}
  expect(groupsOf(R).map(g=>g.id)).toEqual(['r4','r6','r2'])
  expect(Object.keys(s.teamOps!.rivals!).sort()).toEqual(['r2','r4','r6'])
  for(const g of groupsOf(R)){expect(Object.keys(mix[g.id]!).sort()).toEqual(['come','promo','rest','train']);expect(s.teamOps!.rivals![g.id]!.weeks.length).toBeLessThanOrEqual(16)}
  expect(mix.r4!.promo!).toBeGreaterThan(mix.r2!.promo!)
  const teams=groupsOf(R).flatMap(g=>g.members);for(const id of cast.rivalPlan.trainees)expect(teams).not.toContain(id)
  // 저장을 거치거나 오래 비워도 같은 길
  const a=start(),b=start();for(;a.day<200;a.day++)rivalsNight(a,book(a),R);for(;b.day<90;b.day++)rivalsNight(b,book(b),R)
  const c=deserialize(serialize(b));for(;c.day<200;c.day++)rivalsNight(c,book(c),R);expect(c.teamOps!.rivals).toEqual(a.teamOps!.rivals)
 })
 it('세 팀의 순위 점수는 자기 활동 주기를 따르고, 다른 팀의 난수는 그대로다',()=>{
  const s=live(),a=s.activity!,score=(id:string)=>weekRanking(s,a,0,R).list.find(t=>t.id===id)!.score
  const was=['r1','r3','r5','r7','r8'].map(score),old=['r4','r6','r2'].map(score);growRivals(s,book(s),12,R)
  expect(['r1','r3','r5','r7','r8'].map(score)).toEqual(was);expect(['r4','r6','r2'].map(score)).not.toEqual(old)
  const x=rivalAt(s,'r2',s.day)!;x.tired=0;x.act='rest';const off=score('r2');x.act='promo';const promo=score('r2');x.act='come';const come=score('r2')
  expect(come).toBeGreaterThan(promo);expect(promo).toBeGreaterThan(off)
 })
 it('세 팀의 새 노래 기사는 우리 데뷔 뒤에만, 나온 팀마다 한 번 온다',()=>{
  const s=start(),news=()=>s.inbox.filter(m=>m.id.startsWith('rival:'));for(;s.day<84;s.day++)rivalsNight(s,book(s),R)
  expect(news()).toEqual([]);s.company.debutDay=84
  let came=0;const seen:Record<string,number>={}
  for(;s.day<84+7*40;s.day++){rivalsNight(s,book(s),R);if(s.day%7===6)for(const g of groupsOf(R)){const t=s.teamOps!.rivals![g.id]!,x=t.weeks.at(-1)!;if(x.act==='come'&&t.come===x.w&&seen[g.id]!==x.w){seen[g.id]=x.w;came++}}}
  expect(came).toBeGreaterThan(4);expect(news()).toHaveLength(came);expect(new Set(news().map(m=>m.id)).size).toBe(came);expect(news().every(m=>!/[{}]/.test(m.text))).toBe(true)
  // 옛 저장은 지난 소식을 한꺼번에 보내지 않는다
  s.inbox=[];delete s.teamOps!.rivals;rivalsNight(s,book(s),R);expect(news()).toEqual([])
 })
})
