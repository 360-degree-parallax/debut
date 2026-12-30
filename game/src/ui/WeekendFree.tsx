import {useState} from 'preact/hooks';
import {RULES as R} from '../core/config';
import type {GameState} from '../core/model';
import {places} from '../core/weekend';
import {travelInterest,sundayTrip,switchPlace,goOut,type TripChoice} from '../core/weekend-room';
import {actions,autoMember,type FreePlan} from '../core/free-time';
import {recent} from '../core/discovery';
import {SKILL_NAME} from '../core/manager';
import {cssUrl} from './Face';
import './weekend-free.css';

type Props={s:GameState;run:(f:(s:GameState)=>void)=>void;leave:(skip?:boolean)=>void};
const positions=['left top','right top','left bottom','right bottom'];
export function WeekendFree({s,run,leave}:Props){
  const now=s.weekendRoom!.now!,sat=s.day%7===5;
  const [id,pick]=useState(now.trip?.place??(sat?now.pick:'free'));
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
  return <div class="trip-board">
    <div class="trip-head"><strong>{sat?'토요일 장소 탐방':'일요일 자유 일정'}</strong>
      {!sat&&!trip&&<button onClick={skip}>기존 일정으로</button>}
      <button class="trip-primary" onClick={trip?()=>leave():finish}>{trip?'월요일로':sat?'찾아가기':'일정 진행'}</button>
    </div>
    <div class="trip-grid">
      <div class="trip-list">
        {places.map((p,i)=><button key={p.id} disabled={!!trip} aria-pressed={id===p.id} onClick={()=>pick(p.id)}>
          <i style={{backgroundImage:cssUrl('weekend/places.webp'),backgroundPosition:positions[i]}}/>
          <b>{p.name}</b><small>{SKILL_NAME[p.skill!]} · {s.weekendRoom?.visits[p.id]??0}회</small>
        </button>)}
        {!sat&&<button class="trip-home" disabled={!!trip} aria-pressed={id==='free'} onClick={()=>{pick('free');invite('')}}>외출 없이 각자 보내기</button>}
      </div>
      <div class="trip-people">
        <strong>{place?.name??'개인 시간'}</strong>
        {trip?trip.lines.map((line,i)=><p key={i}>{line}</p>):<>
        <p>{error||place?.hint||'멤버에게 맡기면 당일 컨디션과 지난 일을 떠올려 활동을 골라요.'}</p>
        {sat?<p>토요일은 매니저 혼자 방문해요. 다녀온 뒤 일요일에 멤버와 함께할 수 있어요.</p>:<>
          {place&&<label>동행<select value={guest} onChange={e=>invite(e.currentTarget.value)}>
            <option value="">혼자 방문</option>
            {s.members.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}
          </select></label>}
          {guest&&<label>다음 자율 시간<select value={choice} onChange={e=>choose(e.currentTarget.value as TripChoice)}>
            <option value="comm">이야기 듣기 · 소통 연습</option><option value="rest">함께 쉬기 · 휴식</option><option value="stage">연습 계획 · 무대 연습</option>
          </select></label>}
          {s.members.map(m=>{
            const d=recent(m,s.day),p=travelInterest(s,m);
            return <div key={m.id} class="trip-row"><label>{m.name}
              {guest===m.id?<b>함께 방문</b>:<select aria-label={m.name+' 일정'} value={members[m.id]??''} onChange={e=>{
                const v=e.currentTarget.value,next={...members};
                if(v)next[m.id]=v as keyof typeof actions;else delete next[m.id];set(next);
              }}><option value="">자율 · {actions[autoMember(m,s.day).action]}</option>
                {Object.entries(actions).map(([key,name])=><option key={key} value={key}>{name}</option>)}
              </select>}
            </label><small>{p.reason} · {places[p.place]?.name} 희망{d?' · '+d.detail:''}</small></div>
          })}
        </>}
        </>}
      </div>
    </div>
  </div>;
}
