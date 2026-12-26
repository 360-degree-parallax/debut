import { debutTitle, trackLabel } from '../core/track-names';
import { planFor } from '../core/team';
import {useRef,useState} from 'preact/hooks';
import {memberColor} from './vn-logic';
import type {GameState} from '../core/model';
import {checkProduction, setPartShares, type AlbumTrack} from '../core/album-producing';
import {useSpots} from './TrackSpots';
import type {CostumeProduct} from '../core/costumes';
import {R} from '../game';

type Run = (f:(s:GameState)=>unknown)=>void;
const who = (s:GameState,id:string) => s.members.find(m=>m.id===id)?.name ?? '기록된 멤버';

function Shares({s,track}:{s:GameState;track:AlbumTrack}) {
  return <div class="rd-shares">{Object.entries(track.parts).map(([id,n])=>
    <span key={id}>{who(s,id)}{track.center===id?' (센터)':''} <b>{n}%</b></span>)}</div>;
}

/** 파트 몫 칸(DEC-218): 넓이 = 몫. − / + 나 경계 끌기로 옆 사람과 주고받아 합은 그대로, 최소 몫 아래로는 안 내려감. */
function Blocks({s,center,draft,change}:{s:GameState;center:string|null;draft:Record<string,string>;change:(d:Record<string,string>)=>void}) {
  const ids=s.members.map(m=>m.id);
  const floor=(id:string)=>id===center?Math.max(R.producing.centerMinShare,R.producing.minShare):R.producing.minShare;
  const n=(id:string)=>Number(draft[id])||0;
  const move=(to:string,from:string,by:number)=>{
    const step=Math.min(by,n(from)-floor(from));
    if(step<=0) return;
    change({...draft,[to]:String(n(to)+step),[from]:String(n(from)-step)});
  };
  const other=(i:number)=>ids[(i+1)%ids.length]!;
  const drag=useRef<{x:number;at:number}|null>(null);
  return <div class="rd-bar">{ids.map((id,i)=><div key={id} class="rd-block" data-part={id} data-share={n(id)}
    style={{flexGrow:n(id),'--c':memberColor(id)?.bg??'#b794ff'} as never}
    onPointerDown={e=>{if((e.target as HTMLElement).tagName!=='BUTTON'){drag.current={x:e.clientX,at:i};e.currentTarget.setPointerCapture(e.pointerId)}}}
    onPointerMove={e=>{const d=drag.current;if(!d||d.at!==i) return;
      const unit=(e.currentTarget.parentElement!.clientWidth||100)/R.producing.partTotal;
      const by=Math.trunc((e.clientX-d.x)/unit);
      if(!by) return;
      d.x+=by*unit;
      if(by>0) move(id,other(i),by); else move(other(i),id,-by);
    }}
    onPointerUp={()=>{drag.current=null}}>
    <span>{who(s,id)}{center===id?' (센터)':''}</span><b>{n(id)}%</b>
    <span>
      <button type="button" aria-label={who(s,id)+' 파트 줄이기'} disabled={n(id)<=floor(id)} onClick={()=>move(other(i),id,1)}>−</button>
      <button type="button" aria-label={who(s,id)+' 파트 늘리기'} disabled={ids.every(o=>o===id||n(o)<=floor(o))} onClick={()=>{
        const from=[...ids.slice(i+1),...ids.slice(0,i)].find(o=>n(o)>floor(o));
        if(from) move(id,from,1);
      }}>+</button>
    </span>
  </div>)}</div>;
}

export function PartEditor({s,run,comeback,onEdit}:{s:GameState;run:Run;comeback:number;onEdit:(editing:boolean)=>void}) {
  const album = planFor(s,comeback)?.album;
  const trackName = (t:AlbumTrack,i:number) => trackLabel(album,t.id,i,debutTitle(s,comeback));
  const [id,select]=useState('');
  const [draft,change]=useState<Record<string,string>>({});
  const [notice,say]=useState('');
  const [picked,pickTrack]=useState('t1');
  const spots=useSpots(s,run,comeback,picked);
  const p=s.producing?.[String(comeback)];
  if(!p) return null;
  const locked=p.locked || s.day>=comeback;
  const track=p.tracks.find(t=>t.id===id);
  const parts=Object.fromEntries(s.members.map(m=>[m.id,Number(draft[m.id])]));
  const total=Object.values(parts).reduce((n,v)=>n+(v||0),0);
  const rules=R.producing;
  const bad=Object.values(parts).some(n=>!Number.isInteger(n)) || !!checkProduction(s,parts,R,track?.center).length;
  const finish=()=>{select('');onEdit(false)};
  const apply=()=>run(st=>{
    if(!track||bad||st.day>=comeback||setPartShares(st,comeback,parts,R,track.id)){
      say('파트 배분을 저장하지 못했어요. 멤버별 비율과 합계를 확인해 주세요.');return;
    }
    say(trackName(track,p.tracks.indexOf(track))+' 파트 배분을 저장했어요.');
    finish();
  });
  return <div class="tm-release-block rd-parts"><h3>곡별 파트</h3>
    {p.tracks.map((t,i)=><div key={t.id} class="rd-track">
      <div class="rd-row"><button type="button" class="as-name" data-track={t.id} aria-pressed={t.id===picked} disabled={!!track}
        onClick={()=>{pickTrack(t.id);spots.reset();say('')}}><b>{trackName(t,i)}</b></button>
        {!locked&&!track&&<button type="button" aria-label={trackName(t,i)+' 파트 편집'} onClick={()=>{
          change(Object.fromEntries(Object.entries(t.parts).map(([k,n])=>[k,String(n)])));
          if(t.id!==picked){pickTrack(t.id);spots.reset()}
          select(t.id);say('');onEdit(true);
        }}>파트 편집</button>}
      </div>
      {t.id===picked&&spots.view}
      {t.id===picked&&spots.open?null:t!==track?<Shares s={s} track={t}/>:<>
        <p>멤버별 최소 {rules.minShare}% · 센터 최소 {rules.centerMinShare}%</p>
        <Blocks s={s} center={t.center} draft={draft} change={change}/>
        <div class="rd-row"><strong aria-live="polite">합계 {total}% / {rules.partTotal}%</strong>
          <button type="button" onClick={()=>{finish();say('')}}>취소</button>
          <button type="button" class="rd-main" disabled={bad||locked} onClick={apply}>배분 적용</button>
        </div>
        {bad&&<small>멤버별 최소 비율을 지켜 주세요. 합계는 {rules.partTotal}%여야 해요.</small>}
      </>}
    </div>)}
    <div role="status">{notice}</div>
  </div>;
}
