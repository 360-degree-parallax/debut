import {useState} from 'preact/hooks';
import {RULES as R} from '../core/config';
import type {GameState} from '../core/model';
import {places} from '../core/weekend';
import {activityOf,travelInterest,sundayTrip,switchPlace,goOut,type TripChoice} from '../core/weekend-room';
import {actions,autoMember,type FreePlan} from '../core/free-time';
import {fourOf,fourView,weekendUi as T} from '../core/life/weekend-own';
import {recent} from '../core/discovery';
import {SKILL_NAME} from '../core/manager';
import {roomBg} from './WeekBlocks';
import {Stage,Back} from './week-lights';
import {StaminaRing} from './stamina-ring';
import './weekend-free.css';

type Props={s:GameState;run:(f:(s:GameState)=>void)=>void;leave:(skip?:boolean)=>void;/** 토요일은 쉬고 일요일로 */stay:()=>void};
export function WeekendFree(p:Props){return fourOf(p.s)?<FreeDay {...p}/>:<WeekendPlan {...p}/>}

/** 토 · 일의 자유 시간: 매니저 혼자 갈 곳만 고른다. 멤버는 저마다 할 일이 있고, 마주치는 것은 고르지 않는다 */
function FreeDay({s,run,stay}:Props){
  const now=s.weekendRoom!.now!,sat=s.day%7===5,rows=fourView(s);
  const own=sat?activityOf(s,now.pick):undefined; // 이번 주에 온 소식(가게 · 공부)
  const list=[...(own?.tab===1?[own]:[]),...places];
  const [id,pick]=useState(own?.id??list[0]!.id),[focus,select]=useState(''),[error,warn]=useState('');
  const place=list.find(p=>p.id===id),row=rows.find(v=>v.id===focus);
  const tags=Object.fromEntries(rows.map(v=>[v.id,{sub:v.place,picked:v.id===focus}]));
  const go=()=>{
    if(sat&&!place){stay();return}
    run(x=>{
      if(!sat){if(!sundayTrip(x,R,id,'','comm',{members:{}}))warn(T.wait);return}
      if(id===now.pick||switchPlace(x,R,id))goOut(x,R);
    });
  };
  return <div class="trip-board" data-weekend={sat?'free-sat':'free-sun'}>
    <div class="wkd wkd-pick wb wb-pick is-lights" style={roomBg()}>
      <header class="wkd-head"><h2>{sat?T.sat:T.day}</h2><span class="wkd-space"/>
        <div class="wkd-tabs wb-tabs" role="tablist" aria-label="장소">
          {list.map(p=><button key={p.id} role="tab" data-place={p.id} aria-selected={id===p.id} onClick={()=>pick(p.id)}>{p.name}</button>)}
          <button role="tab" data-place="free" aria-selected={!place} onClick={()=>pick('free')}>{T.free}</button>
        </div></header>
      <div class="wl-pick">
        <Stage s={s} tags={tags} onFace={select}/>
        <div class="wl-bottom">
          <section class="wl-panel trip-plan"><div class="trip-detail">
            <p>{row?<><b>{row.name}</b> · {row.time} {row.place} · {row.why}</>:place?place.hint:T.stay}</p></div></section>
          <div class="wl-go">
            <p>{place?SKILL_NAME[place.skill!]+' 경험':T.free}</p>
            <button class="wb-cta" data-free-go onClick={go}>{place?T.go:T.rest}</button>
          </div>
        </div>
        <p class="wl-hint" role="status">{error}</p>
      </div>
    </div>
  </div>;
}

/** 네 칸이 없는 주말(원고가 오는 주 · 옛 저장)의 일요일 계획(#511) */
function WeekendPlan({s,run,leave}:Props){
  const now=s.weekendRoom!.now!,sat=s.day%7===5;
  const [id,pick]=useState(now.trip?.place??(sat?now.pick:places[0]!.id));
  const [guest,invite]=useState('');
  const [choice,choose]=useState<TripChoice>('comm');
  const [members,set]=useState<FreePlan['members']>({});
  const [error,warn]=useState('');
  const place=places.find(p=>p.id===id),trip=now.trip;
  const finish=()=>{
    if(sat){
      run(x=>{if(id!==now.pick&&!switchPlace(x,R,id))return;goOut(x,R)});
      return;
    }
    const other={...members};
    if(guest)delete other[guest];
    run(x=>{if(!sundayTrip(x,R,id,guest,choice,{members:other}))warn('먼저 남은 약속이나 사건을 확인해 주세요.')});
  };
  const skip=()=>leave(true);

  const [focus,select]=useState(s.members[0]?.id??'');
  const m=s.members.find(x=>x.id===focus)??s.members[0];
  const interest=m&&travelInterest(s,m),memory=m&&recent(m,s.day);
  const withMe=!!m&&guest===m.id;
  const tags=Object.fromEntries(s.members.map(a=>{
    const p=travelInterest(s,a);
    const sub=trip?(trip.guest===a.id?'동행':'개인 시간'):sat?places[p.place]?.name:
      a.id===guest?'동행':members[a.id]?actions[members[a.id]!]:('자율 · '+actions[autoMember(a,s.day).action]);
    return [a.id,{sub,picked:!trip&&a.id===m?.id}];
  }));
  const visits=place?s.weekendRoom?.visits[place.id]??0:0;
  return <div class="trip-board">
    <div class="wkd wkd-pick wb wb-pick is-lights" style={roomBg()}>
      <header class="wkd-head">
        {!sat&&!trip&&<button class="wb-back" aria-label="기존 일정으로" onClick={skip}><Back/></button>}
        <h2>{trip?'일요일 기록':sat?'토요일':'일요일'}</h2>
        <span class="wkd-space"/>
        {trip?<h2>{place?.name??'개인 시간'}</h2>:<div class="wkd-tabs wb-tabs" role="tablist" aria-label="장소">
          {places.map(p=><button key={p.id} role="tab" aria-selected={id===p.id} onClick={()=>pick(p.id)}>{p.name}</button>)}
          {!sat&&<button role="tab" aria-selected={!place} onClick={()=>{pick('free');invite('')}}>개인 시간</button>}
        </div>}
      </header>
      <div class="wl-pick">
        <Stage s={s} tags={tags} onFace={trip?undefined:select}/>
        <div class="wl-bottom">
          {trip?<section class="wl-panel trip-log" role="status">{trip.lines.map((line,i)=><p key={i}>{line}</p>)}</section>:
          <section class="wl-panel trip-plan">
            {m&&<StaminaRing id={m.id} v={Math.round(m.state.stamina)} low={m.state.stamina<R.studio.lowStamina}/>}
            <div class="trip-detail">
              {m&&interest&&<p><b>{m.name}</b> · {interest.reason} · {places[interest.place]?.name} 희망{memory?' · '+memory.detail:''}</p>}
              {sat||!m?<p>{place?.hint}</p>:<div class="wl-chips">
                {place&&<button aria-pressed={withMe} onClick={()=>invite(withMe?'':m.id)}>{withMe?'동행 해제':'동행'}</button>}
                {withMe?(['comm','rest','stage'] as const).map((key,i)=><button key={key} role="radio" aria-checked={choice===key} onClick={()=>choose(key)}>
                  {['이야기 듣기','함께 쉬기','연습 계획'][i]}
                </button>):<select aria-label={m.name+' 일정'} value={members[m.id]??''} onChange={e=>{
                  const v=e.currentTarget.value,next={...members};
                  if(v)next[m.id]=v as keyof typeof actions;else delete next[m.id];set(next);
                }}>
                  <option value="">자율 · {actions[autoMember(m,s.day).action]}</option>
                  {Object.entries(actions).map(([key,label])=><option key={key} value={key}>{label}</option>)}
                </select>}
              </div>}
            </div>
          </section>}
          <div class="wl-go">
            {!trip&&<p>{place?SKILL_NAME[place.skill!]+' 경험 · '+(visits?visits+'회 방문':'첫 방문'):'외출 없이 각자 보내기'}</p>}
            <button class="wb-cta" onClick={trip?()=>leave():finish}>{trip?'월요일로':sat?'찾아가기':'일정 진행'}</button>
          </div>
        </div>
        {!trip&&<p class="wl-hint" role="status">{error||(sat?'토요일은 매니저 혼자 방문해요.':withMe?'다음 자율 시간 · '+actions[choice]:guest?'동행 · '+s.members.find(a=>a.id===guest)?.name:place?place.hint+' · 동행할 멤버를 선택할 수 있어요.':'멤버를 눌러 개인 일정을 바꿀 수 있어요.')}</p>}
      </div>
    </div>
  </div>;
}
