import { ProofDesk } from "./ProofDesk";
import { useBack } from '../navigation';
import { useLayoutEffect, useEffect, useRef, useState } from 'preact/hooks';
import type { GameState } from '../../core/model';
import { reviewNotice, availableSources, recorded, recordSource, revision, type Source } from '../../core/wordReview';
import { F } from '../../game';
import { weekendResearch } from '../../core/weekend-research';
import './word-review.css';

type Run = (f: (x: GameState) => unknown) => void;
type Props = { pulseEditor?: boolean; s: GameState; run: Run; uid: string; back: () => void; origin?: string };

const pad = (n: number) => String(n).padStart(2, '0');

export function WordReview(props: Props) {
  useBack(props.origin==='HOME'?'today':props.origin==='POST'?'mail':'pulse',props.back,2);
  const version = revision(props.s, props.uid);
  const previous = useRef({uid:props.uid, version});
  const changed = previous.current.uid === props.uid && previous.current.version !== version;
  useLayoutEffect(() => { previous.current = {uid:props.uid, version}; }, [props.uid,version]);
  if (!version) return <button onClick={props.back}>{reviewNotice(props.s,props.uid)}　돌아가기</button>;
  return <ProofDesk key={props.uid + version} {...props} version={version} changed={changed} />;
}

export function WeekendResearch({s, run}: {s:GameState; run:Run}) {
  const [open, setOpen] = useState(false);
  const progress = weekendResearch(s, F);
  if (!progress) return null;
  return <section class="st-sec st-box">
    <b>주말 매니저 일정</b>
    <button onClick={()=>setOpen(true)}>검수 자료 찾기　{progress.found} / {progress.total}　›</button>
    {open && <Evidence s={s} run={run} close={()=>setOpen(false)} />}
  </section>;
}

function Evidence({s, run, close}: {s:GameState; run:Run; close:()=>void}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [filter,setFilter] = useState(0);
  const [current,setCurrent] = useState<Source>();
  const [reading,setReading] = useState<Source>();
  const [line,setLine] = useState<number>();
  const [error,setError] = useState('');
  const start = useRef<{x:number;y:number;handle:boolean} | undefined>(undefined);
  const all = availableSources(s);
  const saved = all.filter(c=>recorded(s,c.id));
  const [archive,setArchive] = useState(true);
  const rows = (archive ? all : saved).filter(c=>!filter || (c.member ? 2 : 1)===filter);
  const show = (c?: Source) => { setError(''); setCurrent(c); setReading(undefined); setLine(undefined); };
  const turn = (delta:number) => {
    if (current && rows.length>1) show(rows[(rows.indexOf(current)+delta+rows.length)%rows.length]);
  };
  useEffect(()=>{
    const d=ref.current!;
    d.showModal();
    return ()=>d.close();
  },[]);
  function dismiss() {
    const d=ref.current;
    if (!d || d.classList.contains('wr-down')) return;
    d.classList.add('wr-down');
    const exit = d.getAnimations().find(a => a instanceof CSSAnimation && a.animationName === 'wr-out');
    if (exit) void exit.finished.then(close, close);
    else close();
  }
  function record() {
    if (!reading || line === undefined) return;
    run(x=>{
      if (!recordSource(x,reading.id,line)) {setError('다시 읽고 기억할 부분을 짚어 보세요.');return;}
      setArchive(false);show(reading);
    });
  }
  const read = (c:Source) => {setReading(c);setLine(undefined);setError('');};
  return <dialog class="wr-sheet" ref={ref} aria-label="업무수첩"
    onCancel={e=>{e.preventDefault();dismiss();}}
    onClick={e=>{if(e.target===e.currentTarget && e.clientY < e.currentTarget.getBoundingClientRect().top)dismiss();}}
    onTouchStart={e=>{const t=e.touches[0];if(t)start.current={x:t.clientX,y:t.clientY,handle:!!(e.target as Element).closest('.wr-grip')};}}
    onTouchEnd={e=>{
      const t=e.changedTouches[0],from=start.current;start.current=undefined;
      if(!t||!from)return;
      const dx=t.clientX-from.x,dy=t.clientY-from.y;
      if(from.handle && dy>45)dismiss();
      else if(!reading && Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.5)turn(dx<0?1:-1);
    }}>
    <div class="wr-grip"><div class="wr-row"><b>업무수첩</b><button aria-label="닫기" onClick={dismiss}>×</button></div></div>
    <div class="wr-scroll">
      <div class="wr-tabs">{['전체','업무','멤버'].map((label,i)=><button key={i} aria-pressed={filter===i} onClick={()=>{show();setFilter(i);}}>{label}</button>)}
        <button onClick={()=>{show();setArchive(!archive);setFilter(0);}}>{archive?'수첩 보기':'출처 찾기'}　›</button></div>
      <div class="wr-page">
        {reading ? <>
          <small>{reading.from}　·　기록할 구절 선택</small>
          {reading.quote.map((q,i)=><button class="wr-line" key={i} aria-pressed={line===i} onClick={()=>{setLine(i);setError('');}}>{q}</button>)}
          <button onClick={()=>show(current)}>‹ 돌아가기</button>
        </> : current ? <>
          <small>기록 {pad(all.indexOf(current)+1)}　·　{current.from}</small>
          <b>{current.title}</b>{current.memo}
          <div class="wr-row wr-leaf"><button onClick={()=>show()}>☰ 색인</button><button onClick={()=>read(current)}>원문 출처 ↗</button>
            {rows.length>1 && <button onClick={()=>turn(1)}>다음 장 ›</button>}</div>
        </> : <>
          <small>{archive?'출처　/　구절을 골라 수첩에 기록하세요':'업무수첩　/　색인'}</small>
          {rows.map(c=><button key={c.id} class="wr-line" data-source={c.id} onClick={()=>archive?read(c):show(c)}>
            <span>{pad(all.indexOf(c)+1)}</span>{archive?c.from:c.title}<small>{archive?(recorded(s,c.id)?'기록됨':'읽기'):c.from}　›</small></button>)}
          {!rows.length && <p>기록이 없어요. 출처 찾기에서 추가해 보세요.</p>}
        </>}
      </div>
    </div>
    {error && <div role="alert">{error}</div>}
    {reading && <button class="wr-cta" disabled={line===undefined} onClick={record}>선택한 구절 기록하기</button>}
  </dialog>;
}
