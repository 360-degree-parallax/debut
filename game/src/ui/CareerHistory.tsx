import {crowdPoints} from '../core/crowd';
import type {MonthReport} from '../core/model';
import {cashCheck} from '../core/career-history';
import {reportView} from '../core/month-report';
import {R} from '../game';

export function MonthRecap({rep,archive=false,brief=false}:{rep:MonthReport;archive?:boolean;/** 사진 · 도장을 위에 따로 그릴 때 글 줄은 뺌 */brief?:boolean}) {
  const m=rep.recap, {net,difference}=cashCheck(rep.book);
  const sub=archive?reportView(rep,R)?.submitted:null;
  return <div class="career-log">
    {archive&&<><b>입출금 합계　{net.toLocaleString()}원</b>
      <p>월초 {rep.book.start.toLocaleString()}원 → 마감 {rep.book.end.toLocaleString()}원</p></>}
    {!!difference&&<p>장부와 잔고 차이　{difference.toLocaleString()}원</p>}
    {m&&<>
      <div class="career-weeks">{m.weeks.map((w,i)=><div key={w.day}><small>{i+1}주</small><b>연습 {w.practice}회</b>{w.promotions>0&&<small>승급 {w.promotions}회</small>}</div>)}</div>
      <p>마감 기준　대중 인기 {crowdPoints(m.popularity,'popularity',R)} · 팬덤 지수 {crowdPoints(m.fandom,'fandom',R)}</p>
      {m.evaluation&&<p>{m.evaluation.name}　{m.evaluation.pass?'통과':m.evaluation.extension?m.evaluation.extension+'일 연장':'미달'}</p>}
    </>}
    {archive&&!brief&&(sub?<><b>{sub.stampLabel}</b>{sub.lines.map(l=><p key={l.kind}>{l.text}</p>)}<p>{sub.memo}</p></>:<p>제출한 보고서 없음</p>)}
  </div>;
}

import type {Annual} from '../core/career-history';
import {dayLabel} from '../core/calendar';
export function YearRecap({year:y,done}:{year:Annual;done?:()=>void}){
  return <div class="career-log year-recap">
    <small>{dayLabel(y.day)}　데뷔 1주년</small>
    <h2>{y.name}의 첫해</h2>
    <div class="year-numbers">
      <div>팬 순증<b>{y.net==null?'비교 기록 없음':(y.net>0?'+':'')+y.net.toLocaleString()+'명'}</b></div>
      <div>음악방송 최고 순위<b>{y.best==null?'기록 없음':y.best+'위'}</b></div>
    </div>
    {y.prizes.map((p,i)=><p key={i}>{p}</p>)}
    {y.firsts.map(p=><p key={p.name+p.title}><small>{dayLabel(p.day)}</small>　{p.name} · {p.title}</p>)}
    {done&&<button class="primary wide" onClick={done}>일정으로 돌아가기</button>}
  </div>;
}

import {useLayoutEffect,useRef,useState} from 'preact/hooks';
import type {GameState} from '../core/model';
import {timeline,type MemoryRow} from '../core/career-history';
import {albumPosts} from './pulse/album-posts';
import {PostViewer} from './pulse/PhotoViewers';
import {tutScene,tutView} from '../core/tutscene';
import {TutScene} from './TutScene';
import {seenByDay} from '../core/replay';

export function CareerTimeline({s}:{s:GameState}){
  const root=useRef<HTMLDetailsElement>(null);
  const position=useRef<number|null>(null);
  const [active,set]=useState<MemoryRow|null>(null);
  const [expanded,expand]=useState(false);
  useLayoutEffect(()=>{
    if(!active&&position.current!=null){
      const body=root.current?.closest('.nb-body');
      if(body)body.scrollTop=position.current;
      position.current=null;
    }
  },[active]);
  const photos=expanded?albumPosts(s,R):[];
  const media:MemoryRow[]=photos.map(p=>({key:'photo:'+p.key,photo:p.key,day:p.day-1,label:p.label}));
  if(expanded)for(const d of seenByDay(s))for(const id of d.ids){
    const sc=tutScene(id);
    if(sc)media.push({key:'script:'+id,day:d.day,label:sc.chapter||'대본',script:id});
  }
  const items=expanded?timeline(s,media):[];
  const photo=photos.find(p=>p.key===active?.photo);
  const script=active?.script?tutScene(active.script):undefined;
  const close=()=>set(null);
  const visit=(r:MemoryRow)=>{
    position.current=root.current?.closest('.nb-body')?.scrollTop??0;
    set(r);
  };
  return <details ref={root} class="career-log career-line" onToggle={e=>expand(e.currentTarget.open)}>
    <summary>우리의 2년</summary>
    {expanded&&!items.length&&<p>아직 기록된 장면이 없어요.</p>}
    {items.map(r=><div key={r.key} class="career-point">
      <small>{dayLabel(r.day)}</small>
      {r.photo||r.script?<button type="button" onClick={()=>visit(r)}>{r.label}<em>{r.photo?'사진':'대본'}　›</em></button>:<b>{r.label}</b>}
    </div>)}
    {photo&&<PostViewer photos={[photo]} index={0} move={()=>{}} close={close}/>}
    {script&&<TutScene modal s={s} v={tutView(s,R,script)} run={()=>{}} replay={close}/>}
  </details>;
}
