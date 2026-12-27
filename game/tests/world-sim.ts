// P1 누적 비교 실행기(시험 전용). 같은 시드로 91일(또는 그 이상)을 실제 게임 명령(act)으로 진행하고 한 주에 한 줄씩 남긴다.
// 화면을 누르는 검사가 아니다. 뒤 버전에만 있는 기능은 저장 값과 대화 id로만 다루므로 이전 브랜치에 그대로 복사해 돌릴 수 있다.
// 쓰는 법: WORLD_SIM=시드 수 WORLD_SIM_OUT=파일.csv npx vitest run tests/world-sim.print.test.ts
import {act,R} from '../src/game'
import {TEST_FIXTURE as F} from '../src/core/config'
import {finishAll} from '../src/core/day'
import {ensureHand,placeFixed,slotTakenByIncident,startHandDay,SLOTS} from '../src/core/hand'
import {CORE_SKILLS,type GameState} from '../src/core/model'
import {closeNotebook,openReport} from '../src/core/notebook'
import {closeWeekReport,finishPrologue,newOpeningGame,openWeekReport} from '../src/core/opening'
import {introDone,introNext} from '../src/core/fixed4'
import {Rng} from '../src/core/rng'
import {points} from '../src/core/points'
import {stageOfMember,threadOptions} from '../src/core/chat'
import {chooseLife,views} from '../src/core/life/index'
import {closeExit,exitMoney,exitTalk} from '../src/core/exit'
import {answer,pickSlot,type Style} from './debut-sim'
import {companyAnswers,type YearRun} from './year-sim'

export const STYLES={연습:'practice',혼합:'mixed',현장:'field'} as const
export const MODES=['운영미사용','위임','주2회','집중','집중+불참면담'] as const
export type Mode=typeof MODES[number]
export type Row=Record<string,string|number|boolean>
/** 집중 방문하는 요일(월=0). 집중은 주 5회, 주2회는 화·금 */
const visitDays:Record<Mode,number[]>={운영미사용:[],위임:[],주2회:[1,4],집중:[0,1,3,4,6],'집중+불참면담':[0,1,3,4,6]}
const TARGET='T01'
/** P1-05가 처음 양을 줄인 일반 업무(불참은 뒤에 빠졌지만 앞 버전과 비교하려고 목록은 그대로). 이전 버전과 같은 목록으로 세려고 규칙에서 읽지 않는다. */
const GENERAL=['skip_practice','guard_check','settle_q','late_night','compare_post','good_review','family_call','parent_call','alone_practice','night_practice','dorm_snack','name_search','budget_cut','skip_meal','fan_letter']

/** 개인 목표 칸의 지금 누를 수 있는 장. P1-02 이전에는 hear·path·finish 세 단계뿐이다. */
const storyActs=(s:GameState,id:string)=>views(s,id,R).filter(v=>v.title==='개인 목표').flatMap(v=>v.actions).map(a=>a.id)

export function simulateWorld(style:Style,mode:Mode,seed:number,days=91,keep?:(s:GameState)=>void):{rows:Row[];errors:string[];state:GameState}{
 const s=newOpeningGame(seed,R,F,'fixed4'),policy=new Rng((seed*2654435761)^0x3c3c),errors:string[]=[],rows:Row[]=[]
 finishPrologue(s,'시험','f','nerve',R,F);introNext(s);introDone(s,false)
 const stub={money:{loans:0,invest:0,cuts:0,tierUps:[],firstBlackDay:null,atDebut:null}} as unknown as YearRun
 let visits=0,yes=0,no=0,stuck=0,seen=0,talks=0,places=0,kept=0,recalled=0,mends=0,moves=0,asks=0
 const kinds:Record<string,number>={},started=new Set<string>()
 let weekInc=0,weekDup=0,weekGen=0,weekDup7=0,must=0,absent=0,drafts=0,letters=0
 const ids=new Set<string>(),recent:{id:string;day:number}[]=[]
 const story:Record<string,number>={},skip=new Set<string>()
 const track=()=>{
  for(const i of s.incidents)if(!ids.has(i.uid)){
   ids.add(i.uid);weekInc++;kinds[i.id]=(kinds[i.id]??0)+1
   if(recent.some(x=>x.id===i.id&&s.day-x.day<28))weekDup++
   if(recent.some(x=>x.id===i.id&&s.day-x.day<7))weekDup7++
   if(GENERAL.includes(i.id))weekGen++;else must++
   recent.push({id:i.id,day:s.day})
   if(/absent/.test(i.id))absent++
   if(i.id==='fan_letter'||/letter/.test(i.id))letters++
  }
  for(const t of s.feed?.tasks??[])if(t.kind==='draft'&&t.status==='open'&&!started.has(t.uid)){started.add(t.uid);drafts++}
 }
 const evening=()=>{
  // 멤버가 먼저 보낸 만남(P1-01). 이전 버전에는 이 대화가 없다.
  const meet=s.chat?.threads.find(t=>t.status==='wait'&&t.life?.startsWith('meet:'))
  if(meet){
   const o=threadOptions(s,meet)
   if(o.length&&mode!=='운영미사용'){
    const pick=o.find(x=>x.id==='meet-yes')??o[0]!
    if(act.chat.reply(s,meet.id,pick.id)){if(pick.id==='meet-yes')yes++;else no++}else errors.push('초대 답 실패 D'+s.day)
   }else if(!o.length)seen++
  }
  // 개인 이야기(P1-02). 길과 개입은 시드 홀짝으로 갈라 두 갈래를 모두 지난다.
  const tale=s.chat?.threads.find(t=>t.status==='wait'&&t.life?.startsWith('story:'))
  if(tale&&mode!=='운영미사용'){
   const o=threadOptions(s,tale).filter(x=>!x.line)
   if(o.length&&act.chat.reply(s,tale.id,o[seed%o.length]!.id))talks++
  }
  // 지난 약속과 비밀(P1-04). 남의 일을 말하지 않는지 함께 본다.
  const memo=s.chat?.threads.find(t=>t.status==='wait'&&t.life?.startsWith('memo:'))
  if(memo&&mode!=='운영미사용'&&threadOptions(s,memo).length&&act.chat.reply(s,memo.id,threadOptions(s,memo)[0]!.id))recalled++
  // 불참 면담 · 약속 · 회복 동행(LINK B안). 이전 버전에는 이 대화가 없다.
  const ask=s.chat?.threads.find(t=>t.status==='wait'&&t.life?.startsWith('ask:'))
  if(ask&&mode!=='운영미사용'&&threadOptions(s,ask).length&&act.chat.reply(s,ask.id,threadOptions(s,ask)[0]!.id))asks++
  // 나머지 LINK는 모든 조건에서 똑같이, 도착한 것마다 첫 번째 답을 고른다.
  for(let g=0;g<12;g++){
   const t=s.chat?.threads.find(t=>t.status==='wait'&&!/^(meet|story|memo|ask):/.test(t.life??'')&&t.kind!=='call'&&threadOptions(s,t).length&&!skip.has(t.id+t.turn))
   if(!t)break
   skip.add(t.id+t.turn)
   act.chat.reply(s,t.id,threadOptions(s,t)[0]!.id)
  }
  if(mode==='운영미사용')return
  if(!s.teamOps?.numbers.delegate)chooseLife(s,TARGET,'auto',R)
  if(mode==='집중+불참면담')for(const m of s.members)if(views(s,m.id,R).some(v=>v.actions.some(a=>a.id==='absTalk'))&&chooseLife(s,m.id,'absTalk',R))break
  if(visitDays[mode].includes(s.day%7)&&s.teamOps?.personal!==s.day&&chooseLife(s,TARGET,'visit',R)){
   visits++
   // 장소 장면(P1-03): 날마다 번갈아 고른다. 이전 버전에는 이 선택이 없다.
   if(chooseLife(s,TARGET,s.day%2?'placeTalk':'placeAsk',R))places++
  }
  // 만나러 다니는 조건은 비는 밤에 운영 창에서도 열린 이야기를 본다(P1-02). 위임 조건은 LINK로만 만난다.
  if(mode.startsWith('집중')){
   // 주마다 센터를 정하고(기존 기능), 갈등 50 · 경쟁 60에 닿은 둘이 있으면 그 주에 만난다.
   if(s.day%7===0)chooseLife(s,TARGET,'lead',R)
   const p=Object.values(s.rel.pairs).find(p=>(p.crack>=50||p.battle>=60)&&s.members.some(m=>m.id===p.a)&&s.members.some(m=>m.id===p.b))
   if(p&&chooseLife(s,p.a,'pair'+[p.a,p.b].sort().join('/'),R))mends++
  }
  // 라이벌 대응(기존 합동 챌린지 · 단독 라이브, P1-07에서 준비 집중 추가). 조건마다 시드로 갈라 고른다.
  if(s.teamOps?.personal!==s.day){
   const way=['collab','own','focus'].filter(id=>views(s,TARGET,R).some(v=>v.actions.some(a=>a.id===id)))
   if(way.length&&chooseLife(s,TARGET,way[seed%way.length]!,R))moves++
  }
  if(mode!=='위임'){
   // 약속(기존 기능)은 두 주에 한 번 잡고 넷 중 셋은 지킨다. 시드 다섯 중 하나는 9주차에 비밀을 흘린다.
   const n=Math.floor(s.day/14),who=s.members[n%s.members.length]
   if(who&&s.day%14===8)chooseLife(s,who.id,'promise',R)
   if(who&&s.day%14>8&&s.teamOps?.personal!==s.day&&(seed+n)%4&&chooseLife(s,who.id,'keep',R))kept++
   if(seed%5===0&&s.day===60)for(const m of s.members)if(chooseLife(s,m.id,'disclose',R))break
  }
  if(mode!=='위임'&&!visitDays[mode].includes(s.day%7)&&s.teamOps?.personal!==s.day)for(const m of s.members){
   const acts=storyActs(s,m.id)
   if(acts.length&&chooseLife(s,m.id,acts[seed%acts.length]!,R)){talks++;break}
  }
 }
 while(s.day<days){
  const day=s.day
  if(openWeekReport(s))closeWeekReport(s)
  if(openReport(s))closeNotebook(s,R)
  const ex=s.life?.exit
  if(ex){
   if(ex.step==='talk')exitTalk(s,'rest',R)
   if(s.life?.exit?.step==='money'&&exitMoney(s,'rest',R))exitMoney(s,'let',R)
   if(s.life?.exit?.step==='done')closeExit(s)
  }
  if(s.opening?.stage!=='play')companyAnswers(s,style,stub)
  answer(s,policy,errors,true)
  if(s.company.debutDay==null&&day>=7&&day%7>=5)s.firstWeek08??={personal:[]}
  if(s.company.debutDay==null&&s.mode==='active'&&day>=7&&day%7>=5)s.phase='night'
  else{
   ensureHand(s,R)
   const used=new Set<string>()
   for(const slot of SLOTS){
    if(s.hand!.slots[slot])continue
    pickSlot(s,style,slot,used,policy)
    if(!s.hand!.slots[slot])placeFixed(s,slot,{type:'practice'})
   }
   startHandDay(s,R)
   for(let g=0;g<30&&(s.phase as string)==='running';g++){finishAll(s,R);slotTakenByIncident(s,R);answer(s,policy,errors,style!=='field')}
   answer(s,policy,errors,true)
   if(s.phase!=='night'){if((s.phase as string)==='running')stuck++;s.phase='night'}
  }
  track();act.chat.pulse(s);evening();track()
  act.endDay(s)
  if(s.day===day){stuck++;errors.push('하루가 넘어가지 않음 D'+(day+1));s.phase='night';act.endDay(s);if(s.day===day)break}
  for(const m of s.members){const n=s.teamOps?.numbers['story'+m.id]??0;for(const [name,at] of [['첫작품',3],['결과',6],['회상',7]] as const)if(n>=at)story[m.id+name]??=Math.ceil(s.day/7)}
  keep?.(s)
  if(s.day%7)continue
  const ev=s.opening?.evals?.find(e=>e.day>s.day-7&&e.day<=s.day),rel=s.rel.mgr[TARGET],rank=s.activity?.ranks.at(-1),n=s.teamOps?.numbers??{}
  const core=s.members.reduce((a,m)=>a+CORE_SKILLS.reduce((x,k)=>x+m.skills[k],0)/3,0)/Math.max(1,s.members.length)
  rows.push({조건:mode,전략:Object.entries(STYLES).find(([,v])=>v===style)![0],시드:seed,주차:s.day/7,도달일:s.day,팀원수:s.members.length,
   현재본업:points(core,R),본업점수:ev?points(ev.avg,R):'',기준:ev?points(ev.target,R):'',통과:ev?ev.pass:'',
   승재호감:rel?+rel.chemi.toFixed(1):'',승재신뢰:rel?+rel.rapport.toFixed(1):'',승재경계:rel?+rel.guard.toFixed(1):'',관계단계:s.members.some(m=>m.id===TARGET)?stageOfMember(s,TARGET,R):'',
   잔액:s.company.balance,직접처리사건:weekInc,유형중복_4주내:weekDup,유형중복_7일내:weekDup7,일반업무:weekGen,보존사건:must,묶은업무:n.bundles??0,연습불참:absent,팬레터:letters,게시물검수요청:drafts,누적위임편지:n.letters??0,누적승인글:n.drafts??0,
   누적방문:visits,면담연락답:asks,초대도착:n.inviteSent??0,초대수락:yes,초대미룸거절:no,초대지나감:n.inviteMissed??0,밤에못본초대:seen,
   개인이야기:talks,지킨약속:kept,관계조정:mends,최고갈등:Math.round(Math.max(0,...Object.values(s.rel.pairs).map(p=>p.crack))),최고경쟁:Math.round(Math.max(0,...Object.values(s.rel.pairs).map(p=>p.battle))),돌아온기억:recalled,장소장면:places,장소연락:n.placeSent??0,서사도달:Object.entries(story).map(([k,w])=>k+':'+w).join(' '),라이벌순위:rank?rank.rank:'',NHF순위:rank&&'nova' in rank?rank.nova as number:'',라이벌대응:moves,라이벌소식:s.inbox.filter(m=>m.id.startsWith('nova:')).length,데뷔:s.company.debutDay??'',진행실패:stuck,답실패:errors.length})
  weekInc=weekDup=weekGen=weekDup7=must=absent=drafts=letters=0
 }
 return {rows,errors,state:s}
}
export function csv(rows:Row[]){
 const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))]
 return '\ufeff'+[keys.join(','),...rows.map(r=>keys.map(k=>String(r[k]??'')).join(','))].join('\n')+'\n'
}
