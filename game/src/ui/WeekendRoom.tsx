import { light, routed } from './backgrounds';
import {WeekendFree} from './WeekendFree';
import {canExplore,canSwitchPlace,requestSunday,stayIn} from '../core/weekend-room';
// 주말 = 일어난 일만(DEC-273). 토요일에 일이 바로 열리고 VN 대화 창에서 줄 → 답 하나 → 반응 → 오른 값 → 「월요일로」.
// 방 화면 · 「나가 보기」 · 일요일 밤 방은 없음. 무엇이 오는지 · 성장 · 글 · 두 번째 만남은 core/weekend-room 그대로.
// 첫 주말과 정기권이 오는 주는 일요일을 한 번 거치고(원고가 거기서 열림), 답할 정기권이 있으면 LINK 알림과 함께 한 화면.
import {useLayoutEffect,useRef} from 'preact/hooks';
import {act,R} from '../game';
import type {GameState} from '../core/model';
import {roomView,storyWeekend,canSettle,roomScene,drillReason} from '../core/weekend-room';
import {fourOf,fourView,weekendUi as W} from '../core/life/weekend-own';
import {firstWeekend} from '../core/first-week08';
import {lunchThread,saturdayMorning} from '../core/day6';
import {sundayEvening,ticketThread} from '../core/day7';
import {SKILL_NAME} from '../core/manager';
import {cssUrl,MemberFace} from './Face';
import {gateDay} from './PurchaseGate';
import {tryStartDay} from './edition-store';
import {play} from './sfx';
import {render} from '../text/josa';
import {VnStage} from './VnStage';
import {WeekendFour} from './WeekendFour';
import {MeetScene} from './MeetScene';
import type {VnLine} from './vn-logic';
import './weekend-room.css';

type Run=(f:(x:GameState)=>void)=>void;
const PLACE=['left top','right top','left bottom','right bottom'];
const STUDY_ART:Record<string,string>={route:'A10',health:'A02',coach:'A06',negotiate:'A05'};
/** 성장 칸 수 */
const CELLS=16;

/** 매니저 역량이 오른 자리: 채운 칸 + 이번에 새로 찬 칸(흰색) */
function Gain({s,skill,by}:{s:GameState;skill:string;by:number}){
  const max=R.skillLevels.at(-1)||1,xp=s.manager.xp[skill]??0;
  const cells=(v:number)=>Math.min(CELLS,Math.max(0,Math.ceil(v/max*CELLS)));
  const now=Math.max(1,cells(xp)),before=Math.min(now-1,cells(xp-by));
  // p 여야 함: VnStage 가 「단추 하나」 화면으로 봄
  return <p class="wkr-gain" role="status"><span>{SKILL_NAME[skill]}</span>
    <span class="wk-cells" aria-hidden="true">{Array.from({length:CELLS},(_,i)=><i key={i} class={i<before?'on':i<now?'new':''}/>)}</span>
    <b>+{by}</b></p>;
}

export function WeekendRoom({s,run,openRoom}:{s:GameState;run:Run;openRoom?:(room:string)=>void}){
  const v=roomView(s);
  const now=v?.now,a=v?.a,story=!!v&&storyWeekend(s),sundayDay=s.day%7===6;
  const sent=v&&sundayEvening(s)?ticketThread(s):undefined,ticket=sent&&!sent.chosen.length?sent:undefined;
  // 원고가 있는 주말의 일요일: 일은 토요일에 끝남
  const sunday=!!now&&story&&sundayDay&&now.stage==='night';
  const four=v?fourOf(s):undefined;
  // 토 · 일은 매니저의 자유 시간: 어디에 갈지 고른다
  const choosing=!!now&&(!!now.pick||!!four)&&now.stage==='news'&&canSwitchPlace(s,R);
  const leave=(explore=false,skip=false)=>{
    // 첫 토요일 원고가 남았으면 날을 넘기지 않고 장면부터
    if(firstWeekend(s)){run(x=>{x.weekendRoom!.now!.stage='night';act.weekendRoom.settle(x)});if(roomScene(s,R))return}
    gateDay(s,run,x=>{if(skip&&x.weekendRoom?.now)x.weekendRoom.now.explore=false;if(explore&&choosing)stayIn(x,R);if(explore&&!requestSunday(x,R))return;act.weekendRoom.leave(x,d=>tryStartDay(d))});
  };
  useLayoutEffect(()=>{if(!v)run(x=>{act.weekendRoom.open(x)})},[s.day,!v]);
  // 토요일 일은 바로 열림. 보충 연습과 고를 것이 있는 주만 먼저 고름
  useLayoutEffect(()=>{if(!choosing&&a&&now!.stage==='news'&&!now!.drill&&!now!.practice)run(x=>{act.weekendRoom.go(x)})},[s.day,!a,now?.stage]);
  // 토 · 일에 고정 일정이 있는 주말: 화면 없이 그 일로
  useLayoutEffect(()=>{if(now?.busy)run(x=>{act.weekendRoom.closeBusy(x);act.endDay(x)})},[s.day,now?.busy]);
  // 승인 원고의 칸 채우기(장면을 보고 돌아올 때마다), 일요일에 남은 것이 없으면 월요일로 한 번
  const tried=useRef(-1);
  useLayoutEffect(()=>{
    if(!v)return;
    if(canSettle(s,R)){run(x=>{act.weekendRoom.settle(x)});return}
    if(sunday&&!now?.explore&&!ticket&&!roomScene(s,R)&&tried.current!==s.day){tried.current=s.day;leave()}
  });
  if(!v||!now||now.busy)return null;
  // 일요일 저녁: 마주친 멤버가 있으면 그 장면 → 네 사람의 주말
  if(four?.done&&sundayDay){
    const met=four.scene&&fourView(s).find(x=>x.joined);
    if(met)return <MeetScene s={s} id={met.id} kind="sunday" title={W.day+' | '+met.place} place={met.place} picture={'art/day/'+met.art+'.webp'}
      lines={[...(met.tag==='promise'?[]:[render(W.met,{대상:met.place,이름:met.name})??'']),met.out]} rel={(four.rel??[]).map(k=>W[k])} done={()=>run(x=>{act.weekendRoom.met(x)})}/>;
    return <WeekendFour s={s} onMonday={()=>leave()}/>;
  }

  if(choosing||sundayDay&&now.explore&&!ticket&&!roomScene(s,R))
    return <WeekendFree key={s.day} s={s} run={run} leave={skip=>leave(false,skip)} stay={()=>leave(true)}/>;
  const done=!!now.gain,drill=!sunday&&!!now.drill&&now.stage==='news'&&!!a,practice=!sunday&&now.practice;
  // 토요일 일이 열리기 전 한 번은 빈 화면(효과에서 바로 엶)
  if(a&&now.stage==='news'&&!drill&&!practice)return null;
  const toSunday=story&&!sundayDay;
  const go=four&&canExplore(s,R)?<button class="wkr-go" onClick={()=>{play('tap');leave(true)}}>{W.next1}</button>:<>{canExplore(s,R)&&<button class="wkr-go" onClick={()=>leave(true)}>일요일 자유 일정</button>}<button class="wkr-go" onClick={()=>{play('tap');leave()}}>{toSunday?'일요일로':'월요일로'}</button></>;
  const person=a?.tab===2;
  const location = sunday || !a ? light('BG20',s.minute) : practice ? light('BG08',s.minute) : routed('WEEKEND/'+a.id,s.minute);
  const bg=practice?'scene/portrait/practice-small.webp':sunday||!a?'weekend/room.webp':person?'weekend/meeting-'+a.image+'.webp':a.tab===1?'activity-cards/'+STUDY_ART[a.id]+'.webp':null;
  // 사람이 그려진 그림(사람을 만남 · 배우기 카드)은 통째로, 나머지 장소는 화면을 채움(DEC-348)
  const picture=!practice&&!sunday&&!!a&&a.tab>0?bg:null;
  const scenery=!practice&&!sunday&&a?.tab===0?<div class="wk-scenery"><i style={{backgroundImage:cssUrl('weekend/places.webp'),backgroundPosition:PLACE[a.image!]!}}/></div>:undefined;
  // 점심 투표(단체 LINK, 안 해도 넘어감)와 일요일 정기권은 LINK 알림으로
  const lunch=!sunday&&saturdayMorning(s)&&!lunchThread(s)?.chosen.length;
  const banner=(lunch||ticket)?<>
    {lunch&&<button class="wkr-lunch" onClick={()=>openRoom?.('group')}>단체 대화방 · 점심 투표　<small>선택 사항 ›</small></button>}
    {ticket&&<button class="wkr-ticket" onClick={()=>openRoom?.('T20')}>안준희　<small>{ticket.read?'연습실 정기권':ticket.lines[0]!.text} ›</small></button>}
  </>:undefined;

  let lines:VnLine[],choices;
  if(sunday){
    // _todo: codex 문구 — 일요일 한 줄(소식 없는 주말의 회복 한 줄을 같이 씀)
    lines=[{who:'',text:'주말 동안 푹 쉬었다.'}];
    choices=<div class="we-scene-end wk-end">{go}</div>;
  }else if(practice){
    // 보충 연습 결과(DEC-231): 네 명 얼굴 옆에 오른 값
    // _todo: codex 문구 — 주말 보충 연습 결과
    lines=[{who:'',text:'오전에 한 번 맞췄다'}];
    choices=<div class="we-scene-end wk-end">
      <p class="wk-faces">{s.members.filter(m=>practice.some(x=>x.member===m.id)).map(m=><span key={m.id}>
        <MemberFace id={m.id} size={56} mood="smile"/><b>{m.name}</b>
        {practice.filter(x=>x.member===m.id).map(x=><small key={x.skill} role="status">
          {x.to>x.from?<><strong>{x.skill} +{x.to-x.from}</strong> {x.from} → {x.to}</>:<>{x.skill} 그대로</>}</small>)}
      </span>)}</p>{go}</div>;
  }else if(drill){
    // 떨어진 주의 토요일(DEC-231): 같은 창에서 일과 보충 연습 중 하나
    // _todo: codex 문구 — 떨어진 주말의 두 답
    const why=drillReason(s,R)!;
    lines=[{who:'',text:v.news}];
    choices=<div class="choices weekend-answers">
      <button class="choice wkr-answer" onClick={()=>{play('tap');run(x=>{act.weekendRoom.go(x)})}}>{a!.name}<small>나가 보기</small></button>
      <button class="choice wkr-answer wkr-drill" onClick={()=>{play('tap');run(x=>{act.weekendRoom.drill(x)})}}>보충 연습
        <small>{why.name}까지 {why.days}일 · 지난 평가 기준 {why.target} · {why.skills.map(x=>x.label+' '+x.value+(x.low?' ▼':'')).join(' · ')}
          {why.tired.length>0&&' · 지친 멤버 '+why.tired.map(m=>m.name).join(' · ')}</small></button>
    </div>;
  }else if(a){
    const own:VnLine[]=v.intro.length?v.intro:[{who:person?'weekend-'+a.name:'',name:person?a.name:undefined,text:v.news}];
    lines=done?[...own,...v.reaction]:own;
    choices=done?<div class="we-scene-end wk-end"><Gain s={s} skill={now.gain!.skill} by={now.gain!.by}/>{go}</div>
      :v.answers.length?<div class="choices weekend-answers">{v.answers.map((x,i)=><button key={i} class="choice wkr-answer" onClick={()=>{play('tap');run(st=>{act.weekendRoom.answer(st,i)})}}>{x}</button>)}</div>
      :<div class="we-scene-end"><button class="wkr-go" onClick={()=>{play('tap');run(x=>{act.weekendRoom.answer(x,-1)})}}>다녀오기</button></div>;
  }else{
    // _todo: codex 문구 — 소식 없는 주말의 회복 한 줄
    lines=[{who:'',text:'주말 동안 푹 쉬었다.'}];
    choices=<div class="we-scene-end wk-end">{go}</div>;
  }
  const kind=sunday?'sunday':practice?'practice':drill?'choose':'event';
  const title=(sunday?'일요일':'토요일')+(practice?' | 보충 연습':a&&!sunday?' | '+a.name:'');
  return <VnStage key={s.day+kind+now.pick} state={s} label={title} chapter={title} class={'wk-vn'+(person&&!sunday&&!practice?' wk-person':'')}
    bg={location ?? (picture?null:bg)} picture={picture} scenery={location?undefined:scenery} banner={banner} cast={[]} lines={lines} choices={choices}
    // 이미 다녀온 일을 다시 열면 마지막 줄부터
    initialStep={done?lines.length-1:0} initialSeen={done?lines.length-1:0}
    attrs={{'data-weekend':kind,'data-pick':now.pick}}/>;
}
