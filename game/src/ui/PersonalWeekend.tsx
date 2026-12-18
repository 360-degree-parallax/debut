import {firstSunday,sunday,sundayEvening,ticketThread} from '../core/day7';
import {lunchThread,saturday,saturdayMorning} from '../core/day6';
import {useRef,useState,useLayoutEffect} from 'preact/hooks';
import {act,R} from '../game';
import type {GameState} from '../core/model';
import {firstWeekend} from '../core/first-week08';
import {finishPersonalDay} from '../core/week-plan';
import {weekendInvite,answerWeekend,inviteConflict,activities,meeting,weekendInfo,selectActivity,doActivity,reward,weekendScene,IDLE_ID,type Activity} from '../core/weekend';
import {VnStage} from './VnStage';
import {Sheet} from './kit';
import {vnClock} from './vn-logic';
import {availableSources} from '../core/wordReview';
import {jobName,timetable} from '../core/week-grid';
import {skillLevel} from '../core/manager';
import {WeekendResearch} from './pulse/WordReview';
import {portraitUrl} from './Face';
import {gateDay} from './VigorGate';
import './weekend.css';

const tabs=['외출','자기계발','약속','조사'];
const positions=['left top','right top','left bottom','right bottom'];
const art=(key:string)=>'url('+portraitUrl('weekend/'+key+'.webp')+')';
function Shot({a}:{a:Activity}){
  if(a.image===undefined)return null;
  return <span class={a.tab===2?'we-face':'we-shot'} style={{backgroundImage:art(a.tab===2?'people':'places'),backgroundPosition:positions[a.image]}}/>;
}
function Meter({a,s}:{a:Activity;s:GameState}){
  const lv=skillLevel(s,a.skill!,R),base=R.skillLevels[lv-1]??0,target=R.skillLevels[lv];
  const xp=s.manager.xp[a.skill!]??0;
  const pct=target?(xp-base)/(target-base):1;
  return <><small>Lv.{lv}</small><span class="we-rail" aria-label={xp+' 경험'}>{Array.from({length:10},(_,i)=><i key={i} class={i<Math.round(10*pct)?'lit':''}/>)}</span></>;
}
export function PersonalWeekend({s,run,openRoom}:{openRoom?:(room:string)=>void;s:GameState;run:(f:(x:GameState)=>void)=>void}){
  const morning=saturdayMorning(s);
  const ticket=sundayEvening(s)?ticketThread(s):undefined;
  const lunch=morning?lunchThread(s):undefined;
  // 주간 일정 A+B: 본편 주말은 하루 한 가지(첫 주 주말은 승인 원고대로 오전 · 오후)
  const one=!firstWeekend(s);
  const day=s.day, w=weekendInfo(s),half=w.am?'pm':'am',label=one?'오늘':w.am?'오후':'오전';
  const fixed=w.pm?undefined:meeting(s,day,half),later=!w.am?meeting(s,day,'pm'):undefined;
  const list=activities(s);
  const old=firstWeekend(s)?s.firstWeek08?.personal[(day%7-5)*2+Number(half==='pm')]:s.studio?.week===Math.floor(day/7)?s.studio.personal?.[day%7+'-'+half]:undefined;
  const chosen=fixed??list.find(a=>a.id===w.selected)??list.find(a=>!!old&&(a.hint===old||a.name===old));
  const [page,set]=useState<'pick'|'detail'|'week'|'research'|null>(null);
  const [tab,change]=useState(0),[focus,view]=useState<Activity>(),[error,warn]=useState('');
  // 활동을 마치면 비주얼노벨 장면으로 보여 준다(2026-12-18 무트). 조사(문장 고르기)와 비워 두기는 장면 없이.
  const [scene,showScene]=useState<{a:Activity;day:number;result:string}|null>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const body=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const d=dialog.current;
    if(!d)return; // 주말 장면(VnStage)을 보이는 동안은 방 화면 · 시트가 없다
    if(page&&!d.open)d.showModal();
    if(!page&&d.open)d.close();
    if(body.current)body.current.scrollTop=0;
    warn('');
  },[page,tab]);
  // 비워 두기: 활동 없이 이 시간대를 넘긴다(보상 · 회복 없음).
  function leaveEmpty(){
    run(x=>{
      if(selectActivity(x,day,half,IDLE_ID)&&doActivity(x,R,day,half,IDLE_ID))set(null);
      else warn('일정을 다시 확인해 주세요.');
    });
  }
  const detail=(a:Activity)=>{view(a);set('detail')};
  const source=availableSources(s).find(x=>x.id===chosen?.source);
  function execute(line?:number){
    if(!chosen)return;
    run(x=>{
      if(!fixed&&!w.selected)selectActivity(x,day,half,chosen!.id);
      if(doActivity(x,R,day,half,chosen!.id,line)){
        set(null);
        if(line===undefined&&chosen!.tab!==3)showScene({a:chosen!,day,result:weekendInfo(x).result??chosen!.name});
      }
      else warn(line===undefined?'일정을 다시 확인해 주세요.':'기억해 둘 문장을 다시 골라 보세요.');
    });
  }
  function start(){
    if(w.pm){
      if(firstWeekend(s))gateDay(s,run,x=>{if(x.day===day&&weekendInfo(x).pm)act.endDay(x)});
      else run(x=>{finishPersonalDay(x,R,day)});
    }else if(!chosen)set('pick');
    else if(source)set('research');
    else execute();
  }
  const appointment=later&&<button class="we-next" onClick={()=>detail(later)}>
    <span>다음 약속<em>14:00</em></span><Shot a={later}/><b>{later.name}<small>{later.hint}</small></b>
    <em>{reward(later,R)}</em>›</button>;
  const options=list.filter(a=>a.tab===tab);
  const locked=focus&&(later?.id===focus.id||fixed?.id===focus.id);
  if(scene){
    const v=weekendScene(scene.a,scene.day);
    return <VnStage state={s} label={v.title} modal="wide" bg="weekend/room.webp" chapter={v.title} clock={vnClock(s)}
      cast={[]} lines={v.lines} attrs={{'data-weekend-scene':scene.a.id}}
      choices={<div class="we-scene-end"><p>{scene.result}</p><button class="we-go" onClick={()=>showScene(null)}>매니저의 방으로<span>→</span></button></div>}/>;
  }
  return <div class="we-room">
    <div class="we-room-art" style={{backgroundImage:art('room')}}>
      {!fixed&&!w.pm&&<button class="we-bed" onClick={leaveEmpty}>☾　비워 두기</button>}
    </div>
    <div class="we-pad">
      <div class="we-line"><em>{w.pm?'PM 06:00':w.am?'PM 02:00':'AM 10:32'}</em><button onClick={()=>set('week')}>주간표　›</button></div>
      <h2>매니저의 방</h2><p aria-live="polite">{w.result??(morning?saturday.wake:firstSunday(s)?sunday.wake:'오랜만에 알람 없이 눈을 떴다.')}</p>
      {morning&&openRoom&&!lunch?.chosen.length&&<button class="we-lunch" onClick={()=>openRoom('group')}>
        <em>LINK</em><b>단체 대화방 · 점심 투표</b><span>선택 사항 ›</span>
      </button>}
      {ticket&&openRoom&&!ticket.chosen.length&&<button class="we-lunch we-ticket" onClick={()=>openRoom('T20')}>
        <em>LINK</em><b>안준희<small>{ticket.read?'연습실 정기권':ticket.lines[0]!.text}</small></b><span>{ticket.read?'이어서':'읽기'} ›</span>
      </button>}
      {(one?['am'] as const:['am','pm'] as const).map(h=>{
        const item=meeting(s,day,h)??(half===h?chosen:undefined);
        return <button class="we-time" key={h} disabled={!!w[h]||(!item&&half!==h)}
          onClick={()=>item?.tab===2&&meeting(s,day,h)?detail(item):set('pick')}>
          <span>{one?'오늘':h==='am'?'오전':'오후'}</span>{item?.tab===2&&<Shot a={item}/>}
          <b>{w[h]??item?.name??'개인 시간'}{item?.tab===2&&<small>{h==='am'?'11:00':'14:00'}　·　{item.hint}</small>}</b>{w[h]?'완료':item||half===h?'›':''}</button>
      })}
      <WeekendResearch s={s} run={run}/>
      <button class="we-go" onClick={start}>{w.pm?(firstWeekend(s)?day===5?'일요일로':'월요일 출근':'오늘의 정산'):label+(chosen?' 시작하기':' 활동 고르기')}<span>→</span></button>
    </div>
    <dialog class="we-sheet" ref={dialog} onCancel={e=>{e.preventDefault();set(null)}} onClick={e=>{if(e.target===dialog.current&&e.clientY<e.currentTarget.getBoundingClientRect().top)set(null)}}>
      <>
      <div class="we-line"><strong>{page==='week'?'주간 일정':page==='research'?'자료 조사':page==='detail'&&locked?'확정된 약속':label+' 활동'}</strong><button aria-label="닫기" onClick={()=>set(null)}>✕</button></div>
      {page==='pick'&&<nav>{tabs.map((t,i)=><button key={t} aria-pressed={tab===i} onClick={()=>change(i)}>{t}</button>)}</nav>}
      <div class={'we-scroll '+(page==='pick'?'we-pick':'')} ref={body}>
        {page==='pick'&&<>
          {tab===2&&<>{appointment}<p>{label}에 만날 수 있는 사람　{options.length}명</p></>}
          {tab===3&&<p>살펴볼 자료　{options.length}건　·　단서 탐색</p>}
          <div class={tab===0?'we-tiles':''}>{options.map(a=>
            <button key={a.id} class="we-choice" onClick={()=>detail(a)}>
              <Shot a={a}/>
              {(tab===1||tab===3)&&<span class="we-icon"><img alt="" src={portraitUrl('icons/'+(tab===3?'tab-notebook':['kind-schedule','kind-care','kind-training','kind-management'][options.indexOf(a)])+'.svg')}/></span>}
              <b>{a.name}{tab===1?<Meter a={a} s={s}/>:a.role&&<small>{a.role}</small>}
                {tab!==1&&<small class="we-hint">{a.hint}</small>}</b>
              {tab!==3&&<em>{reward(a,R)}</em>}
              {tab!==0&&'›'}
            </button>)}</div>
          {tab===3&&!options.length&&<p>지금 확인할 수 있는 자료를 모두 수첩에 기록했어요.</p>}
        </>}
        {page==='week'&&<><div class="we-calendar"><small>DAY</small><small>오전</small><small>오후</small></div>{Array.from({length:7},(_,i)=>{
          const d=day-day%7+i;
          const studio=s.studio?.week===Math.floor(day/7)?s.studio:undefined;
          const rows=timetable(studio?.actual?.[i]??[],R);
          return <div key={d} class="we-calendar"><span>{d+1}　{'월화수목금토일'[i]}</span>
            {(['am','pm'] as const).map(h=><small key={h}>{i<5?
              rows.filter(r=>r.half===h).map(r=>jobName(r.job)).join(' · ')||'—':
              studio?.personal?.[i+'-'+h]??(day===d&&half===h?chosen?.name:undefined)??'개인 시간'}</small>)}
          </div>
        })}</>}
        {page==='detail'&&focus&&<>
          <div class="we-info"><Shot a={focus}/><b>{focus.name} {focus.role}<small>{focus.hint}</small></b><em>{reward(focus,R)}</em></div>
          {focus.line&&<p>“{focus.line}”</p>}
          {focus.source&&<p>기억해 둘 문장을 골라 수첩에 기록하면 {label} 활동이 끝나요.</p>}
          {!locked&&<button class="we-back" onClick={()=>set('pick')}>‹　다른 활동 보기</button>}
          <button class="we-go" onClick={()=>{
            if(!locked)run(x=>{selectActivity(x,day,half,focus.id)});
            set(null);
          }}>{locked?'확인':label+' 일정에 담기'}</button>
        </>}
        {page==='research'&&source&&<><p>{source.from}　·　{source.title}</p>
          {source.quote.map((q,j)=><button key={j} class="we-choice" onClick={()=>execute(j)}>{q}</button>)}</>}
        {error&&<p role="alert">{error}</p>}
      </div>
      {page==='pick'&&tab!==2&&appointment}
      </>
    </dialog>
  </div>
}

export function WeekendInvite({s,run,initialOpen=false,onAnswered}:{s:GameState;run:(f:(x:GameState)=>void)=>void;initialOpen?:boolean;onAnswered?:(yes:boolean)=>void}){
  const person=weekendInvite(s,R);
  const [open,toggle]=useState(initialOpen);
  if(!person)return null;
  const day=s.day;
  const conflict=inviteConflict(s,R);
  const answer=(yes:boolean,replace=false)=>{run(x=>{answerWeekend(x,R,day,yes,replace)});toggle(false);onAnswered?.(yes)};
  return <div class="we-invite">
    <button class="we-next" aria-expanded={open} onClick={()=>toggle(!open)}>
      <Shot a={person}/><b>{person.name}　{person.role}<small>토요일{firstWeekend(s,s.day+1)?' 오후 2시':''}　·　{person.hint}</small></b>
      <em>{reward(person,R)}</em>›</button>
    {open&&<><p>{firstWeekend(s,s.day+1)?'토요일 두 시에 시간 괜찮으세요?':'토요일에 시간 괜찮으세요?'}</p>
      {conflict&&<p>토요일에 잡아 둔 「{conflict}」 대신 이 약속이 들어가요.</p>}
      <div><button onClick={()=>answer(false)}>다음에 뵐게요</button><button onClick={()=>answer(true,!!conflict)}>{conflict?'약속으로 바꾸기':'약속 잡기'}</button></div></>}
  </div>
}

/**
 * 금요일 아침 주말 약속 제안을 HOME · 주간표 버튼에서 바로 답하는 창(2026-12-18 플레이 검수: 「주말 약속 제안에 답해 주세요」 · 「이번 주 평일 진행하기」가
 * 눌러도 반응이 없고 LINK 맨 위 카드에서만 답할 수 있었음). 같은 WeekendInvite를 펼친 채로 띄우고, 답하면 닫고 onAnswered(평일 이어 가기)를 부른다.
 */
export function WeekendInviteSheet({s,run,onClose,onAnswered}:{s:GameState;run:(f:(x:GameState)=>void)=>void;onClose:()=>void;onAnswered?:()=>void}){
  if(!weekendInvite(s,R))return null;
  return <Sheet class="we-invite-sheet" label="주말 약속 제안" onDismiss={onClose}>
    <header class="we-invite-head"><b>주말 약속 제안</b><button aria-label="닫기" onClick={onClose}>×</button></header>
    <WeekendInvite s={s} run={run} initialOpen onAnswered={()=>{onClose();onAnswered?.()}}/>
  </Sheet>;
}
