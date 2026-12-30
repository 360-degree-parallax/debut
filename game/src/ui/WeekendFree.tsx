import {useState} from 'preact/hooks';
import {RULES as R} from '../core/config';
import type {GameState} from '../core/model';
import {places} from '../core/weekend';
import {travelInterest,sundayTrip,switchPlace,goOut,type TripChoice} from '../core/weekend-room';
import {actions,autoMember,type FreePlan} from '../core/free-time';
import {recent} from '../core/discovery';
import {SKILL_NAME} from '../core/manager';
import {MemberFace,cssUrl} from './Face';
import './weekend-free.css';

type Props={s:GameState;run:(f:(s:GameState)=>void)=>void;leave:(skip?:boolean)=>void};
function PlaceIcon({index}:{index:number}){
  const shapes=[
    <><circle cx="16" cy="16" r="13" fill="var(--fl-night)"/><path d="M7 15v-3h2V9h3V7h3M17 25h3v-2h3v-3h2v-3"/><circle cx="16" cy="16" r="5" fill="var(--fl-pink)"/><path d="M15 16h2" stroke="var(--fl-night)"/></>,
    <><path d="M2 7h12v2h4V7h12v18H18v2h-4v-2H2Z" fill="var(--fl-violet)"/><path d="M5 4h7v2h2v2h4V6h2V4h7v17h-7v2h-2v2h-4v-2h-2v-2H5Z" fill="var(--fl-pearl)"/><path d="M16 9v15M7 10h5m-5 4h5m8-4h5m-5 4h5" stroke="var(--fl-plum)"/></>,
    <><path d="M3 12h26v16H3zM3 11 2 6l25-4 1 5z" fill="var(--fl-night)"/><path d="M4 17h24M8 12l4 5m4-5 4 5m4-5 4 5M6 10l3-5m5 4 3-5m5 4 3-5M8 22h16" stroke="var(--fl-mint)"/></>,
    <><path d="M2 15h2v-4h4V8h5V6h7v2h5v3h3v4h2v6h-2v3h-4v2H8v-2H4v-3H2Z" fill="var(--fl-pink)"/><path d="M8 11h2v3h2v3m1-9h2v3h2v3m3-5h2v3h2v3M7 21h3m2 1h2m5-1h3" stroke="var(--fl-plum)"/></>
  ];
  return <svg class="trip-icon" aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="var(--fl-pearl)" stroke-width="2" shape-rendering="crispEdges">{shapes[index]}</svg>;
}
export function WeekendFree({s,run,leave}:Props){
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

  const [planning,plan]=useState(false);

  const next=()=>{warn('');plan(true)};
  const title=trip?'일요일 기록':planning?'멤버 일정':sat?'토요일 장소 탐방':'일요일 자유 일정';
  const mate=s.members.find(m=>m.id===guest);
  return <div class="trip-board">
    <div class="wk-scenery" aria-hidden="true"><i style={{backgroundImage:cssUrl(place?'weekend/places.webp':'weekend/room.webp'),backgroundSize:'cover'}}/></div>
    <div class="trip-head">
      {planning&&!trip&&<button onClick={()=>plan(false)}>‹ 장소 변경</button>}
      <strong>{title}</strong>
      {!trip&&!sat&&!planning&&<button onClick={skip}>기존 일정으로</button>}
    </div>
    {!planning&&!trip?<div class="trip-list">
      {places.map((p,i)=>{
        const visits=s.weekendRoom?.visits[p.id]??0;
        const interested=s.members.filter(m=>travelInterest(s,m).place===i);
        return <button key={p.id} aria-pressed={id===p.id} onClick={()=>pick(p.id)}>

          <small>{visits?visits+'회 방문':'첫 방문'}</small>
          <PlaceIcon index={i}/>
          <b>{p.name}</b><span>{SKILL_NAME[p.skill!]} 경험</span>
          {!sat&&<span class="trip-faces">{interested.slice(0,3).map(m=><MemberFace key={m.id} id={m.id} size={28}/>)}
            {interested.length>3?'+'+(interested.length-3):interested.length?'희망':''}</span>}
        </button>
      })}
    </div>:<div class="trip-grid">
      <div class="trip-spot">
        <strong>{place?.name??'개인 시간'}</strong>
        {!trip&&<p>{place?.hint??'외출 없이 각자 시간을 보내요.'}</p>}
        {!trip&&place&&(mate?<div class="trip-choice">
          <b>{mate.name} · 다음 자율 시간</b>
          {(['comm','rest','stage'] as const).map((key,i)=><button key={key} aria-pressed={choice===key} onClick={()=>choose(key)}>
            {['이야기 듣기 → 소통 연습','함께 쉬기 → 휴식','연습 계획 → 무대 연습'][i]}
          </button>)}
        </div>:<p>혼자 방문하거나 함께 갈 멤버 한 명을 골라 주세요.</p>)}
      </div>
      <div class="trip-people">
        {trip?trip.lines.map((line,i)=><p key={i}>{line}</p>):s.members.map(m=>{
          const d=recent(m,s.day),p=travelInterest(s,m),withMe=guest===m.id;
          return <div key={m.id} class="trip-row">
            <MemberFace id={m.id} size={36}/>
            <div><b>{m.name}</b><small>{p.reason} · {places[p.place]?.name} 희망{d?' · '+d.detail:''}</small></div>
            {place&&<button aria-label={m.name+' 동행'} aria-pressed={withMe} onClick={()=>invite(withMe?'':m.id)}>{withMe?'동행 중':'동행'}</button>}
            {!withMe&&<select aria-label={m.name+' 일정'} value={members[m.id]??''} onChange={e=>{
              const v=e.currentTarget.value,next={...members};
              if(v)next[m.id]=v as keyof typeof actions;else delete next[m.id];set(next);
            }}><option value="">자율 · {actions[autoMember(m,s.day).action]}</option>
              {Object.entries(actions).map(([key,name])=><option key={key} value={key}>{name}</option>)}
            </select>}
          </div>
        })}
      </div>
    </div>}
    <div class="trip-foot">
      {!sat&&!planning&&!trip&&<button onClick={()=>{pick('free');invite('');next()}}>외출 없이 각자 보내기</button>}
      <span role="status">{error||(!planning&&!trip?place?.hint:!trip&&place?(mate?'동행 · '+mate.name:'혼자 방문'):'')}</span>
      <button class="trip-primary" onClick={trip?()=>leave():sat||planning?finish:next}>
        {trip?'월요일로':sat?'찾아가기':planning?'일정 진행':'멤버 일정 선택 ›'}
      </button>
    </div>
  </div>;
}
