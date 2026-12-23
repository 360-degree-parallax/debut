import {Ticket} from './ShowDesk';
import {useRef,useState} from 'preact/hooks';
import {memberColor} from './vn-logic';
import type {GameState} from '../core/model';
import {checkProduction, setPartShares, type AlbumTrack} from '../core/album-producing';
import {shelfInOrder} from '../core/album-shelf';
import {completedSets, eligibleProducts, ownsCostume, wearCount, type CostumeProduct} from '../core/costumes';
import {trophiesOf, replayOf, type TrophyKind} from '../core/trophies';
import products from '../../data/costume-products.json';
import {R} from '../game';

type Run = (f:(s:GameState)=>unknown)=>void;
const trackName = (t:AlbumTrack,i:number) => t.kind === 'title' ? '타이틀곡' : '수록곡 ' + i;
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
  const [id,select]=useState('');
  const [draft,change]=useState<Record<string,string>>({});
  const [notice,say]=useState('');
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
      say('배분을 적용할 수 없어요. 입력한 비율을 다시 확인해 주세요.');return;
    }
    say(trackName(track,p.tracks.indexOf(track))+' 파트를 저장했어요.');
    finish();
  });
  return <div class="tm-release-block rd-parts"><h3>곡별 파트</h3>
    {p.tracks.map((t,i)=><div key={t.id} class="rd-track">
      <div class="rd-row"><b>{trackName(t,i)}</b>
        {!locked&&!track&&<button type="button" aria-label={trackName(t,i)+' 파트 편집'} onClick={()=>{
          change(Object.fromEntries(Object.entries(t.parts).map(([k,n])=>[k,String(n)])));
          select(t.id);say('');onEdit(true);
        }}>파트 편집</button>}
      </div>
      {t!==track?<Shares s={s} track={t}/>:<>
        <p>멤버별 최소 {rules.minShare}% · 센터 최소 {rules.centerMinShare}%</p>
        <Blocks s={s} center={t.center} draft={draft} change={change}/>
        <div class="rd-row"><strong aria-live="polite">합계 {total}% / {rules.partTotal}%</strong>
          <button type="button" onClick={()=>{finish();say('')}}>취소</button>
          <button type="button" class="rd-main" disabled={bad||locked} onClick={apply}>배분 적용</button>
        </div>
        {bad&&<small>최소 비율을 지키고 합계가 {rules.partTotal}%가 되도록 정수로 입력해 주세요.</small>}
      </>}
    </div>)}
    <div role="status">{notice}</div>
  </div>;
}

const prizes:Record<TrophyKind,string>={first_win:'첫 음악방송 1위',show_win:'음악방송 1위',rookie:'신인상',main:'본상',popular:'인기상',concert:'콘서트'};
const stages={show:'방송',concert:'콘서트',shoot:'촬영'};
const tabs=['앨범','의상','트로피','공연'] as const;

export function Collection({s,catalog=products.products}:{s:GameState;catalog?:readonly CostumeProduct[]}) {
  const [tab,select]=useState<typeof tabs[number]>('앨범');
  const albums=shelfInOrder(s).reverse();
  const awards=trophiesOf(s,R).slice().sort((a,b)=>b.day-a.day);
  const owned=eligibleProducts(catalog).filter(p=>ownsCostume(s,p.id));
  const sets=completedSets(s,R,catalog);
  const tickets=(s.concert?.history??[]).filter(r=>!r.cancelled).reverse();
  const counts=[albums.length,owned.length,awards.length,tickets.length];
  return <details class="rd-collection fl-surface">
    <summary>컬렉션 <span>앨범 {albums.length} · 의상 {owned.length} · 트로피 {awards.length} · 공연 {tickets.length}</span></summary>
    <div class="rd-tabs" role="group" aria-label="컬렉션 분류">
      {tabs.map((t,i)=><button type="button" key={t} onClick={()=>select(t)} aria-pressed={tab===t}>{t} {counts[i]}</button>)}
    </div>
    <div class="rd-list" key={tab}>
      {tab==='공연'&&(!tickets.length?<p>첫 공연을 마치면 티켓이 남아요.</p>:tickets.map(r=><Ticket key={r.day} s={s} r={r}/>))}
      {tab==='앨범'&&(!albums.length?<p>첫 앨범을 발매하면 이곳에 기록돼요.</p>:albums.map(a=>
        <details key={a.cycle}><summary><small>DAY {a.day+1} · {a.win?'1위':a.bestRank!=null?'최고 '+a.bestRank+'위':'발매'}</small>{a.name}</summary>
          <p>{[a.theme,a.visual,a.sound].filter(Boolean).join(' · ')}</p>
          {a.sales!=null&&<p>판매 {a.sales.toLocaleString('ko-KR')}장</p>}
          {a.tracks?.length?a.tracks.map((t,i)=><div class="rd-track" key={t.id}>
            <b>{trackName(t,i)}</b><Shares s={s} track={t}/></div>):a.members?.map(id=>who(s,id)).join(' · ')}
        </details>))}
      {tab==='의상'&&(!owned.length?<p>획득한 무대 의상이 없어요. 의상을 입고 무대에 서면 착용 기록이 남아요.</p>:owned.map(item=>{
        const count=wearCount(s,item.member,item.id);
        const history=s.costumes?.worn.filter(w=>w.costume===item.id&&w.member===item.member).slice().reverse();
        return <details key={item.id}><summary><small>{who(s,item.member)} · 착용 {count}회</small>
          {item.name||item.id}{item.setId&&sets.includes(item.setId)?' · 세트 완성':''}</summary>
          {history?.length?history.map(w=><p key={w.day+w.stage}>DAY {w.day+1} · {stages[w.stage]}</p>):<p>최근 착용 기록이 없어요.</p>}
        </details>;
      }))}
      {tab==='트로피'&&(!awards.length?<p>음악방송에서 1위를 하거나 상을 받으면 트로피가 남아요.</p>:awards.map(t=>{
        const r=replayOf(s,R,t.id);
        return <details key={t.id}><summary><small>DAY {t.day+1} {t.award}</small>{prizes[t.kind]}</summary>
          {r?.kind==='rank'&&<p>{r.rank.cycle}번째 활동 · {r.rank.week}주차 · {r.rank.rank}위</p>}
          {r?.kind==='cycle'&&<p>{r.record.cycle}번째 활동 · 무대 {r.record.shows}회</p>}
          {r?.kind==='award'&&<><p>{r.award.year}년 차 · {r.award.award}</p>{r.award.lines?.map((l,i)=><p key={i}>{l}</p>)}</>}
          {r?.kind==='concert'&&<p>DAY {r.result.day+1} 공연</p>}
        </details>;
      }))}
    </div>
  </details>;
}
