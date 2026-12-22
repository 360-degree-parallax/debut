// 주말 = 매니저의 방(DEC-203). 토요일 소식 → 짧은 장면 · 답 하나 → 성장 → 일요일 밤 방 → 「월요일로」.
import {useLayoutEffect,useRef,useState} from 'preact/hooks';
import {act} from '../game';
import type {GameState} from '../core/model';
import {roomView,type RoomItem} from '../core/weekend-room';
import {SKILL_NAME} from '../core/manager';
import {dayContacts} from '../core/day-flow';
import {portraitUrl} from './Face';
import {hasArt} from '../art';
import {gateDay} from './VigorGate';
import {tryStartDay} from './vigor-store';
import {requestShell} from './shell-nav';
import {play} from './sfx';
import {WeekendShelf} from './WeekendShelf';
import './weekend-room.css';

type Run=(f:(x:GameState)=>void)=>void;
// CSS 변수 안의 url()은 빌드에서 CSS 파일(assets/) 기준으로 풀림 → 문서 기준 절대 주소로 넘김
const url=(p:string)=>'url("'+new URL(portraitUrl(p),document.baseURI).href+'")';
const PLACE=['left top','right top','left bottom','right bottom'];
const STUDY_ART:Record<string,string>={route:'A10',health:'A02',coach:'A06',negotiate:'A05'};
/** 물건 자리 8곳(가게 4 · 사람 4). 방 그림 위 비율 */
const SPOTS:Record<string,[number,number]>={'out-0':[7,20],'out-1':[20,14],'out-2':[33,21],'out-3':[46,13],
  'meet-0':[11,46],'meet-1':[21,50],'meet-2':[34,45],'meet-3':[47,51]};
/** 가게는 places.webp 한 칸, 사람은 만남 그림을 작은 사진으로(임시 — 물건 그림이 생기면 바꿈) */
const itemArt=(id:string)=>id.startsWith('out-')
  ?{'--wkr-art':url('weekend/places.webp'),backgroundPosition:PLACE[Number(id.slice(4))]!,backgroundSize:'200% 200%'}
  :{'--wkr-art':url('weekend/meeting-'+id.slice(5)+'.webp'),backgroundPosition:'center 25%',backgroundSize:'cover'};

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
  if(!v)return null;
  const {now,a}=v,items=s.weekendRoom!.items,night=now.stage==='night';
  const nightArt=night&&hasArt('weekend/room-night.webp');
  const bg=url(nightArt?'weekend/room-night.webp':'weekend/room.webp');
  const leave=()=>{play('tap');
    if(now.busy){run(x=>{act.weekendRoom.closeBusy(x);act.endDay(x)});return}
    gateDay(s,run,x=>{act.weekendRoom.leave(x,d=>tryStartDay(d))});
  };
  // 이야기 없는 주말은 「주말 동안 푹 쉬었다」와 맞게 일요일 밤
  const sunday=night||s.day%7===6||!a;
  const head=<header class="wkr-head"><b>{sunday?'일요일 밤':'토요일 아침'}</b>
    <button class="wkr-menu" aria-label="메뉴" onClick={()=>requestShell('menu')}>☰</button></header>;

  if(a&&now.stage==='scene'){
    const person=a.tab===2,done=!!now.gain;
    const lines=done&&v.reaction.length?v.reaction:v.intro.length?v.intro:[{who:person?a.id:'',name:person?a.name:undefined,text:v.news}];
    // 반응 글이 없는 장면(재회)은 다 읽은 자리에서 그대로 성장을 보임
    const at=done&&!v.reaction.length?lines.length-1:Math.min(page,lines.length-1),last=at===lines.length-1;
    const photo=person?undefined:a.tab===0?{'--wkr-art':url('weekend/places.webp'),backgroundPosition:PLACE[a.image!]!,backgroundSize:'200% 200%'}
      :{'--wkr-art':url('activity-cards/'+STUDY_ART[a.id]+'.webp'),backgroundSize:'cover'};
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
            <button class="wkr-go" onClick={()=>run(x=>{act.weekendRoom.night(x)})}>방으로</button>
          </>:v.answers.length?v.answers.map((x,i)=><button key={i} class="wkr-answer" onClick={()=>{play('tap');run(st=>{act.weekendRoom.answer(st,i)})}}>{x}</button>)
            :<button class="wkr-go" onClick={()=>{play('tap');run(x=>{act.weekendRoom.answer(x,-1)})}}>다녀오기</button>}
          </div>
        </div>
      </div>
    </section>;
  }
  const contacts=night?dayContacts(s).filter(c=>!c.read):[];
  return <section class={'wkr wkr-room'+(night?' is-night':'')+(nightArt?' has-night-art':'')} data-stage={now.stage} data-pick={now.pick} style={{'--wkr-bg':bg}}>
    {head}
    <ul class="wkr-items" aria-label="방에 남은 것">{items.filter(x=>SPOTS[x.id]).map(x=><li key={x.id} style={{left:SPOTS[x.id]![0]+'%',top:SPOTS[x.id]![1]+'%'}}>
      <button class={night&&x.week===now.week?'is-new':''} aria-label={x.title} aria-expanded={shown?.id===x.id} onClick={()=>setShown(shown?.id===x.id?undefined:x)}>
        <span style={itemArt(x.id)}/></button></li>)}</ul>
    {shown&&<div class="wkr-note" role="status"><b>{shown.title}</b><p>{shown.line}</p><button aria-label="닫기" onClick={()=>setShown(undefined)}>×</button></div>}
    <div class="wkr-card">
      <WeekendShelf s={s}/>
      {night?<>
        {contacts.length>0&&<ul class="wkr-contacts">{contacts.map(c=><li key={c.room}><button onClick={()=>openRoom?.(c.room)}>
          {c.room==='group'?'단톡':s.members.find(m=>m.id===c.room)?.name??'새 연락'}　새 LINK　›</button></li>)}</ul>}
        <button class="wkr-go" onClick={leave}>월요일로　→</button>
      </>:<>
        {a?<><h2>{a.name}</h2><p>{v.news}</p>
          <button class="wkr-go" onClick={()=>{play('tap');run(x=>{act.weekendRoom.go(x)})}}>나가 보기　→</button>
          <button class="wkr-skip" onClick={leave}>월요일로</button>
        </>:<>
          {/* _todo: codex 문구 — 소식 없는 주말의 회복 한 줄 */}
          <p>주말 동안 푹 쉬었다.</p>
          <button class="wkr-go" onClick={leave}>월요일로　→</button>
        </>}
      </>}
    </div>
  </section>;
}
