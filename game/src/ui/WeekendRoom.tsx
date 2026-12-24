// 주말 = 매니저의 방(DEC-203). 토요일 소식 → 짧은 장면 · 답 하나 → 성장 → 일요일 밤 방 → 「월요일로」.
// 첫 주말과 정기권이 오는 주는 「일요일로」를 한 번 거쳐, 원고(점심 투표 · 정기권)가 이 방에서 열림.
import {useLayoutEffect,useRef,useState} from 'preact/hooks';
import {act,R} from '../game';
import type {GameState} from '../core/model';
import {roomView,storyWeekend,canSettle,roomScene,drillReason,type RoomItem} from '../core/weekend-room';
import {firstWeekend} from '../core/first-week08';
import {lunchThread,saturdayMorning} from '../core/day6';
import {sundayEvening,ticketThread} from '../core/day7';
import {SKILL_NAME} from '../core/manager';
import {dayContacts} from '../core/day-flow';
import {cssUrl,portraitUrl,MemberFace} from './Face';
import {hasArt} from '../art';
import {gateDay} from './PurchaseGate';
import {tryStartDay} from './edition-store';
import {requestShell} from './shell-nav';
import {play} from './sfx';
import {WeekendShelf} from './WeekendShelf';
import './weekend-room.css';

type Run=(f:(x:GameState)=>void)=>void;
const PLACE=['left top','right top','left bottom','right bottom'];
const STUDY_ART:Record<string,string>={route:'A10',health:'A02',coach:'A06',negotiate:'A05'};
/** 물건 자리 8곳(가게 4 · 사람 4). 방 그림 위 비율 */
const SPOTS:Record<string,[number,number]>={'out-0':[7,20],'out-1':[20,14],'out-2':[33,21],'out-3':[46,13],
  'meet-0':[11,46],'meet-1':[21,50],'meet-2':[34,45],'meet-3':[47,51]};
/** 가게는 places.webp 한 칸, 사람은 만남 그림을 작은 사진으로(임시 — 물건 그림이 생기면 바꿈) */
const itemArt=(id:string)=>id.startsWith('out-')
  ?{'--wkr-art':cssUrl('weekend/places.webp'),backgroundPosition:PLACE[Number(id.slice(4))]!,backgroundSize:'200% 200%'}
  :{'--wkr-art':cssUrl('weekend/meeting-'+id.slice(5)+'.webp'),backgroundPosition:'center 25%',backgroundSize:'cover'};

export function WeekendRoom({s,run,openRoom}:{s:GameState;run:Run;openRoom?:(room:string)=>void}){
  const v=roomView(s);
  const [shown,setShown]=useState<RoomItem>();
  // 긴 원고는 한 줄씩. 장면이 바뀌면 처음부터
  const [page,setPage]=useState(0);
  // 낮은 화면: 새 줄 · 성장 · 버튼이 보이게 아래로
  const talk=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{const e=talk.current;if(e)e.scrollTop=e.scrollHeight},[page,v?.now.stage,!!v?.now.gain]);
  useLayoutEffect(()=>{setPage(0)},[s.day,v?.now.stage,!!v?.now.gain]);
  useLayoutEffect(()=>{if(!v)run(x=>{act.weekendRoom.open(x)})},[s.day,!v]);
  // 승인 원고의 칸 채우기: 장면을 보고 돌아올 때마다 이어 감
  useLayoutEffect(()=>{if(canSettle(s,R))run(x=>{act.weekendRoom.settle(x)})});
  if(!v)return null;
  const {now,a}=v,items=s.weekendRoom!.items,story=storyWeekend(s),sundayDay=s.day%7===6;
  // 원고가 있는 주말은 토요일 · 일요일이 따로. 그 밖의 주말은 방 한 번에 일요일 밤까지
  const night=story?sundayDay:now.stage==='night',waiting=story&&!sundayDay&&now.stage==='night';
  const toSunday=story&&!sundayDay;
  const nightArt=night&&hasArt('weekend/room-night.webp');
  const bg=cssUrl(nightArt?'weekend/room-night.webp':'weekend/room.webp');
  const leave=()=>{play('tap');
    if(now.busy){run(x=>{act.weekendRoom.closeBusy(x);act.endDay(x)});return}
    // 첫 토요일 원고가 남았으면 날을 넘기지 않고 장면부터
    if(firstWeekend(s)){run(x=>{x.weekendRoom!.now!.stage='night';act.weekendRoom.settle(x)});if(roomScene(s,R))return}
    gateDay(s,run,x=>{act.weekendRoom.leave(x,d=>tryStartDay(d))});
  };
  // 성장을 본 뒤 방으로. 원고가 있는 주말은 이어서 일요일 밤으로
  const back=()=>{run(x=>{act.weekendRoom.night(x)});if(story&&!sundayDay)leave()};
  // 이야기 없는 주말은 「주말 동안 푹 쉬었다」와 맞게 일요일 밤
  const sunday=night||sundayDay||!a&&!story;
  // 점심 투표(단체 LINK, 안 해도 넘어감)와 일요일 정기권. 글은 승인 원고 · 예전 주말 화면 그대로
  const lunch=!night&&!waiting&&saturdayMorning(s)&&!lunchThread(s)?.chosen.length;
  const sent=sundayEvening(s)?ticketThread(s):undefined,ticket=sent&&!sent.chosen.length?sent:undefined;
  const mail=(lunch||ticket)&&<ul class="wkr-contacts">
    {lunch&&<li><button class="wkr-lunch" onClick={()=>openRoom?.('group')}>단체 대화방 · 점심 투표　<small>선택 사항 ›</small></button></li>}
    {ticket&&<li><button class="wkr-ticket" onClick={()=>openRoom?.('T20')}>안준희　<small>{ticket.read?'연습실 정기권':ticket.lines[0]!.text} ›</small></button></li>}
  </ul>;
  const head=<header class="wkr-head"><b>{sunday?'일요일 밤':'토요일 아침'}</b>
    <button class="wkr-menu" aria-label="메뉴" onClick={()=>requestShell('menu')}>☰</button></header>;

  // 보충 연습 결과(DEC-231): 방 안에서 네 명 얼굴 옆에 오른 값
  if(now.practice&&now.stage==='scene')return <section class="wkr wkr-room wkr-drilled" data-stage="practice" style={{'--wkr-bg':bg}}>
    {head}
    <div class="wkr-result">
      {/* _todo: codex 문구 — 주말 보충 연습 결과 */}
      <h2>보충 연습<small>오전에 한 번 맞췄다</small></h2>
      <ul>{s.members.filter(m=>now.practice!.some(x=>x.member===m.id)).map((m,i)=><li key={m.id} style={{animationDelay:i*.15+'s'}}>
        <MemberFace id={m.id} size={72} mood="smile"/><b>{m.name}</b>
        {now.practice!.filter(x=>x.member===m.id).map(x=><p key={x.skill} role="status">
          {x.to>x.from?<><strong>{x.skill} +{x.to-x.from}</strong><small>{x.from} → {x.to}</small></>:<small>{x.skill} 그대로</small>}</p>)}
      </li>)}</ul>
      <button class="wkr-go" onClick={back}>방으로</button>
    </div>
  </section>;

  if(a&&now.stage==='scene'){
    const person=a.tab===2,done=!!now.gain;
    const lines=done&&v.reaction.length?v.reaction:v.intro.length?v.intro:[{who:person?a.id:'',name:person?a.name:undefined,text:v.news}];
    // 반응 글이 없는 장면(재회)은 다 읽은 자리에서 그대로 성장을 보임
    const at=done&&!v.reaction.length?lines.length-1:Math.min(page,lines.length-1),last=at===lines.length-1;
    const photo=person?undefined:a.tab===0?{'--wkr-art':cssUrl('weekend/places.webp'),backgroundPosition:PLACE[a.image!]!,backgroundSize:'200% 200%'}
      :{'--wkr-art':cssUrl('activity-cards/'+STUDY_ART[a.id]+'.webp'),backgroundSize:'cover'};
    return <section class={'wkr wkr-scene '+(person?'is-person':'is-place')} data-pick={a.id}
      style={{'--wkr-bg':bg}}>
      {/* 상대 그림은 왼쪽 55% 안에, 글은 오른쪽 40% 안에 — 얼굴을 덮지 않음 */}
      {person&&<img class="wkr-portrait" alt="" src={portraitUrl('weekend/meeting-'+a.image+'.webp')}/>}
      {head}
      <div class="wkr-stage">
        {!person&&<div class="wkr-photo" role="img" aria-label={a.name} style={photo}/>}
        <div class="wkr-talk">
          <h2>{a.name}{person&&<small>{a.role}</small>}</h2>
          <div class="wkr-body" ref={talk}>
          {lines.slice(Math.max(0,at-1),at+1).map((l,i,two)=><p key={at+'-'+i} class={'wkr-line'+(l.who?' is-said':'')+(i<two.length-1?' is-past':'')}>
            {l.who&&<small>{l.who==='manager'?'나':l.name??a.name}</small>}{l.text}</p>)}
          {!last?<button class="wkr-go wkr-next" onClick={()=>{play('tap');setPage(at+1)}}>다음　›</button>
          :done?<>
            <p class="wkr-gain" role="status">{SKILL_NAME[now.gain!.skill]} <b>+{now.gain!.by}</b></p>
            <button class="wkr-go" onClick={back}>방으로</button>
          </>:v.answers.length?v.answers.map((x,i)=><button key={i} class="wkr-answer" onClick={()=>{play('tap');run(st=>{act.weekendRoom.answer(st,i)})}}>{x}</button>)
            :<button class="wkr-go" onClick={()=>{play('tap');run(x=>{act.weekendRoom.answer(x,-1)})}}>다녀오기</button>}
          </div>
        </div>
      </div>
    </section>;
  }
  // 떨어진 주의 토요일(DEC-231): 소식 자리에서 소식과 보충 연습 중 하나
  const why=now.drill&&!night&&now.stage==='news'?drillReason(s,R):undefined;
  if(why&&a){
    const art=a.tab===2?{'--wkr-art':cssUrl('weekend/meeting-'+a.image+'.webp'),backgroundPosition:'center 18%',backgroundSize:'cover'}
      :a.tab===0?{'--wkr-art':cssUrl('weekend/places.webp'),backgroundPosition:PLACE[a.image!]!,backgroundSize:'200% 200%'}
      :{'--wkr-art':cssUrl('activity-cards/'+STUDY_ART[a.id]+'.webp'),backgroundPosition:'center',backgroundSize:'cover'};
    return <section class="wkr wkr-room wkr-choose" data-stage="choose" data-pick={now.pick} style={{'--wkr-bg':bg}}>
      {head}
      {/* _todo: codex 문구 — 떨어진 주말의 두 카드 */}
      <div class="wkr-two">
        <article class="wkr-news">
          <div class="wkr-art" style={art}/>
          <div class="wkr-info"><small>소식</small><h2>{a.name}</h2><p>{v.news}</p>
            <button class="wkr-go" onClick={()=>{play('tap');run(x=>{act.weekendRoom.go(x)})}}>나가 보기　→</button></div>
        </article>
        <article class="wkr-drill">
          <div class="wkr-art" style={{'--wkr-art':cssUrl('activity-cards/T11.webp'),backgroundPosition:'center top',backgroundSize:'cover'}}/>
          <div class="wkr-info"><small>{why.name}까지 {why.days}일</small><h2>보충 연습</h2>
            <ul class="wkr-why" aria-label="지난 평가 본업 평균">
              <li class="wkr-target">지난 평가 · 기준 {why.target}</li>
              {why.skills.map(x=><li key={x.key} class={x.low?'is-low':''}>{x.label} <b>{x.value}</b>{x.low&&<span aria-label="모자람"> ▼</span>}</li>)}
            </ul>
            {why.tired.length>0&&<p class="wkr-tired">{why.tired.map(m=><MemberFace key={m.id} id={m.id} size={28} mood="down"/>)}<span>지친 멤버 · {why.tired.map(m=>m.name).join(' · ')}</span></p>}
            <button class="wkr-go" onClick={()=>{play('tap');run(x=>{act.weekendRoom.drill(x)})}}>연습하기　→</button></div>
        </article>
      </div>
      {mail}
      <button class="wkr-skip" onClick={leave}>{toSunday?'일요일로':'월요일로'}</button>
    </section>;
  }
  const contacts=night?dayContacts(s).filter(c=>!c.read&&!(ticket&&c.room==='T20')):[];
  return <section class={'wkr wkr-room'+(night?' is-night':'')+(nightArt?' has-night-art':'')} data-stage={now.stage} data-pick={now.pick} style={{'--wkr-bg':bg}}>
    {head}
    <ul class="wkr-items" aria-label="방에 남은 것">{items.filter(x=>SPOTS[x.id]).map(x=><li key={x.id} style={{left:SPOTS[x.id]![0]+'%',top:SPOTS[x.id]![1]+'%'}}>
      <button class={night&&x.week===now.week?'is-new':''} aria-label={x.title} aria-expanded={shown?.id===x.id} onClick={()=>setShown(shown?.id===x.id?undefined:x)}>
        <span style={itemArt(x.id)}/></button></li>)}</ul>
    {shown&&<div class="wkr-note" role="status"><b>{shown.title}</b><p>{shown.line}</p><button aria-label="닫기" onClick={()=>setShown(undefined)}>×</button></div>}
    <div class="wkr-card">
      <WeekendShelf s={s}/>
      {night?<>
        {mail}
        {contacts.length>0&&<ul class="wkr-contacts">{contacts.map(c=><li key={c.room}><button onClick={()=>openRoom?.(c.room)}>
          {c.room==='group'?'단톡':s.members.find(m=>m.id===c.room)?.name??'새 연락'}　새 LINK　›</button></li>)}</ul>}
        <button class="wkr-go" onClick={leave}>월요일로　→</button>
      </>:waiting?<button class="wkr-go" onClick={leave}>일요일로　→</button>:<>
        {a?<><h2>{a.name}</h2><p>{v.news}</p>
          <button class="wkr-go" onClick={()=>{play('tap');run(x=>{act.weekendRoom.go(x)})}}>나가 보기　→</button>
          {mail}
          <button class="wkr-skip" onClick={leave}>{toSunday?'일요일로':'월요일로'}</button>
        </>:<>
          {/* _todo: codex 문구 — 소식 없는 주말의 회복 한 줄 */}
          <p>주말 동안 푹 쉬었다.</p>
          <button class="wkr-go" onClick={leave}>월요일로　→</button>
        </>}
      </>}
    </div>
  </section>;
}
