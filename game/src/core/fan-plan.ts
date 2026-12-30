// 2026-12-25 사용자: 월요일 팬 제안은 두지 않는다(DEC-339 정정). 지금은 어느 화면에서도 부르지 않고, 규칙과 검사만 남겨 둔다.
// F5 편성 연결: 반응 근거 → 다음 월요일 제안 한 줄 → 기존 편성기를 채운 미리보기. 확정 · 비용은 기존 조작.
// 화면 · 브라우저 API를 쓰지 않는다. 고정 · 휴식 · 섭외 칸은 밀지 않고, 넣을 곳이 없으면 제안하지 않는다(수첩에만 남음).
import DATA from '../../data/fan-watch.json';
import type {GameState} from './model';
import type {StudioState,Job} from './studio';
import type {Rules} from './config';
import {aboutFront,experiments,fresh,given,pairWorn,repeats,seenAt,segmentOf,tally,watchOf,watchOn,whatOf,dayOf,emptyWatch,say,type Obs} from './fan-watch';
import {board,arrange,scheduleName} from './week-ac';
import {bundle,dayJobs} from './week-grid';
import {pending} from './studio-scenes';
import {draft,jobCost,weekNo} from './studio';
import {assignBlock,practiceFocus,BLOCKS,FOCUS_LABEL,type Focus} from './week-blocks';
import {duoLock,duoSplits,pairFocus} from './duo-practice';
import {saveEdit} from './week-plan';
import {pairKey} from './model';

const U=DATA.ui;
export interface FanMove{day:number;half?:'am'|'pm'|'eve';next:StudioState;rows:{who:string;what:string}[];before:string;cost:number}
export interface FanOffer{sig:string;week:number;pair:string;kind:'repeat'|'experiment';text:string;srcs:string[];front:FanMove|null;swap:FanMove|null;frontLabel:string}

/** 밀어도 되는 칸: 비어 있거나 보통의 개인 연습만 있는 칸. 휴식 · 섭외 · 회사 · 방송 준비 · 둘이 연습은 그대로 */
const free=(j?:Job)=>!j||!j.card&&!j.company&&!j.ending&&bundle(j).every(x=>x.task==='train_solo'&&!x.duoSync&&x.approach!=='weak');
const cellsOf=(s:GameState,w:StudioState,R:Rules)=>board(s,w,R).filter(c=>!c.past&&c.half!=='eve').sort((a,b)=>a.day-b.day||a.half.localeCompare(b.half));
const costOf=(s:GameState,R:Rules,j:Job)=>bundle(j).reduce((n,x)=>n+jobCost(s,x,R),0);
const before=(s:GameState,jobs:(Job|undefined)[])=>{
  const names=[...new Set(jobs.flatMap(j=>j?bundle(j).map(x=>scheduleName(x)):[]))];
  return names.length?names.join(' · '):U.empty;
};

/** 「앞에 세워 보기」: 그 멤버는 숏폼 촬영(카메라 연습), 나머지는 저장된 종목의 개인 연습. 반나절 한 칸 */
function frontMove(s:GameState,w:StudioState,R:Rules,front:string):FanMove|null{
  const m=s.members.find(x=>x.id===front);
  if(!m||m.state.stamina<=R.studio.lowStamina)return null;
  const focus=practiceFocus(s,R),solo=(id:string)=>({task:'train_solo',approach:focus[id]!,members:[id]});
  const job:Job={task:'train_variety',approach:'camera',members:[front],shortform:true,alongside:s.members.filter(x=>x.id!==front).map(x=>solo(x.id))};
  const cells=cellsOf(s,w,R).filter(c=>!c.fixed&&free(c.job));
  for(const c of [...cells.filter(c=>!c.job),...cells.filter(c=>c.job)]){
    const r=arrange(s,w,R,[c.key],job);
    if(r.error)continue;
    return {day:c.day,half:c.half,next:r.next,before:before(s,[c.job]),cost:costOf(s,R,job),
      rows:bundle(job).map(x=>({who:s.members.find(y=>y.id===x.members[0])!.name,what:scheduleName(x)}))};
  }
  return null;
}
/** 「순서 바꿔 보기」: 기존 둘이 연습(그 짝은 안무). 하루 전체이며 두 짝을 모두 보여 준다 */
function swapMove(s:GameState,w:StudioState,R:Rules,pair:readonly string[]):FanMove|null{
  if(duoLock(s))return null;
  const splits=duoSplits(s),want=pairKey(pair[0]!,pair[1]!);
  const split=splits.findIndex(x=>x.some(([a,b])=>pairKey(a,b)===want));
  if(split<0)return null;
  const focus=splits[split]!.map(([a,b])=>pairKey(a,b)===want?'dance':pairFocus(s,R,a,b)) as [Focus,Focus];
  const cells=cellsOf(s,w,R);
  const days=[...new Set(cells.map(c=>c.day))].map(day=>cells.filter(c=>c.day===day)).filter(x=>x.length===2&&x.every(c=>!c.fixed&&free(c.job)));
  for(const x of [...days.filter(x=>x.every(c=>!c.job)),...days.filter(x=>x.some(c=>c.job))]){
    const day=x[0]!.day,r=assignBlock(s,w,R,day,'duo',BLOCKS,{split,focus});
    if(r.error)continue;
    return {day,next:r.next,before:before(s,x.map(c=>c.job)),cost:dayJobs(r.next,day).reduce((n,j)=>n+costOf(s,R,j),0),
      rows:splits[split]!.map(([a,b],i)=>({who:say(U.duo,{이름A:s.members.find(y=>y.id===a)!.name,이름B:s.members.find(y=>y.id===b)!.name}),what:FOCUS_LABEL[focus[i]!]}))};
  }
  return null;
}

/**
 * 이번 월요일에 보일 제안(없으면 null). 근거는 지난주에 마지막으로 생긴 것만(다음 월요일부터 한 주).
 * 확정한 주 · 멤버가 부탁을 기다리는 주 · 이미 답한 근거 · 넣을 칸이 없는 주는 없음.
 */
export function mondayOffer(s:GameState,w:StudioState,R:Rules):FanOffer|null{
  if(!watchOn(s,R)||s.day%7!==0||s.phase!=='morning'||w.plan||w.week!==weekNo(s))return null;
  if(pending(w))return null; // 멤버가 먼저 꺼낸 약속이 우선. 팬 제안은 수첩으로
  const fw=watchOf(s);
  if(fw.answers.some(a=>a.week===w.week))return null;
  const obs=fresh(fw,R,s.day),done=new Set(fw.answers.flatMap(a=>a.sources));
  const found=[...repeats(obs,R).map(x=>({x,kind:'repeat' as const})),...experiments(obs,R).map(x=>({x,kind:'experiment' as const}))]
    .flatMap(({x,kind})=>{
      const about=x.filter(aboutFront),seg=segmentOf(x[0]!.seg);
      if(!about.length||!seg)return [];
      const last=Math.max(...about.map(seenAt)),srcs=[...new Set(about.map(o=>o.src))].sort();
      const pair=pairKey(seg.pair[0]!,seg.pair[1]!),sig=seg.id+':'+srcs.join('+');
      if(Math.floor(dayOf(last)/7)+1!==w.week||fw.answers.some(a=>a.sig===sig))return [];
      if(kind==='experiment'&&done.has(srcs[0]!))return []; // 같은 원본의 같은 실험은 한 번
      if(pairWorn(fw,pair))return [];
      return [{x:about as Obs[],kind,seg,pair,sig,srcs,last}];
    });
  const offered=(pair:string)=>fw.answers.some(a=>a.pair===pair)?1:0;
  found.sort((a,b)=>(a.kind==='repeat'?0:1)-(b.kind==='repeat'?0:1)||offered(a.pair)-offered(b.pair)||b.last-a.last||a.sig.localeCompare(b.sig));
  for(const c of found){
    const front=frontMove(s,w,R,c.seg.front),swap=swapMove(s,w,R,c.seg.pair);
    if(!front&&!swap)continue;
    const t=tally(c.x),text=c.kind==='repeat'?say(U.lines.repeat,{n:t.sources,대상:whatOf(c.x)}):say(t.accounts>2?U.mondayMany:U.monday,{대상:whatOf(c.x)});
    return {sig:c.sig,week:w.week,pair:c.pair,kind:c.kind,text,srcs:c.srcs,front,swap,frontLabel:say(U.front,{이름:given(s,c.seg.front)})};
  }
  return null;
}
/**
 * 답하기. front · swap = 미리보기에서 「편성에 넣기」(기존 주간표 저장, 확정 전), keep = 그대로.
 * 고른 답은 남겨 같은 근거로 다시 묻지 않는다. 돌려주는 글 = 못 넣은 이유('' = 됨)
 */
export function answerOffer(s:GameState,R:Rules,answer:'front'|'swap'|'keep'):string{
  const w=draft(s,R),offer=mondayOffer(s,w,R);
  if(!offer)return '일정이 바뀌었어요. 다시 확인해 주세요.';
  if(answer!=='keep'){
    const move=offer[answer];
    if(!move)return '일정이 바뀌었어요. 다시 확인해 주세요.';
    const error=saveEdit(s,w,move.next,R);
    if(error)return error;
  }
  (s.fanWatch??=emptyWatch()).answers.push({sig:offer.sig,week:offer.week,answer,pair:offer.pair,sources:offer.srcs});
  return '';
}
