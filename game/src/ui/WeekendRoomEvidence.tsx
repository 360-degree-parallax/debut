import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { availableSources, recorded, recordSource, type Source } from '../core/wordReview';
import { weekendResearch } from '../core/weekend-research';
import { F } from '../game';

type Run = (f: (x: GameState) => unknown) => void;
const pad = (n:number) => String(n).padStart(2,'0');

export function WeekendRoomEvidence({s, run}: {s:GameState; run:Run}) {
  const [open, setOpen] = useState(false);
  const progress = weekendResearch(s, F);
  if (!progress) return null;
  return <section class="st-sec st-box we-evidence-entry">
    <b>주말 매니저 일정</b>
    <button aria-label={`검수 자료 찾기 ${progress.found} / ${progress.total}`} onClick={()=>setOpen(true)}>
      <strong>검수 자료</strong><span>{progress.found}/{progress.total}</span>
    </button>
    {open && <WeekendEvidence s={s} run={run} close={()=>setOpen(false)} />}
  </section>;
}

// Weekend archive view only. POST/PULSE proof comparison keeps the original Evidence.
function WeekendEvidence({s,run,close}:{s:GameState;run:Run;close:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);
  const detail=useRef<HTMLElement>(null);
  const index=useRef<HTMLDivElement>(null);
  const [filter,setFilter]=useState(0);
  const [archive,setArchive]=useState(true);
  const [source,choose]=useState<Source>();
  const [line,select]=useState<number>();
  const [saved,setSaved]=useState(false);
  const [indexOpen,showIndex]=useState(true);
  const [error,warn]=useState('');
  const all=availableSources(s);
  const progress=weekendResearch(s,F);
  const rows=all.filter(c=>(archive||recorded(s,c.id))&&(!filter||(c.member?2:1)===filter));
  useLayoutEffect(()=>{
    const d=ref.current!;
    d.showModal();
    return ()=>{if(d.open)d.close()};
  },[]);
  useLayoutEffect(()=>{
    if(source&&!indexOpen&&detail.current) {
      detail.current.scrollTop=0;
      detail.current.querySelector('h3')?.focus();
    }
  },[source,indexOpen]);
  const show=(c?:Source)=>{
    choose(c);select(undefined);warn('');setSaved(!archive);
    showIndex(!c);
  };
  const goIndex=()=>{
    showIndex(true);
    requestAnimationFrame(()=>index.current?.querySelector<HTMLButtonElement>(source?`[data-source="${source.id}"]`:'button')?.focus());
  };
  const record=()=>{
    if(!source||line===undefined)return;
    run(x=>{
      if(!recordSource(x,source.id,line)) {warn('다시 읽고 기억할 부분을 짚어 보세요.');return;}
      select(undefined);warn('');setSaved(true);
    });
  };
  return <dialog class="wr-weekend" aria-label="검수 자료" ref={ref} data-wr-reading={!!source&&!indexOpen}
    onCancel={e=>{e.preventDefault();close()}}>
    <header class="wr-weekend-head">
      <button class="wr-weekend-back" aria-label="매니저의 방으로 돌아가기" onClick={close}>‹</button>
      <h2>검수 자료</h2>
      {progress&&<span aria-live="polite">기록 {progress.found}/{progress.total}</span>}
    </header>
    <nav class="wr-weekend-nav" aria-label="검수 자료 분류">
      {['전체','업무','멤버'].map((label,i)=><button key={label} aria-pressed={filter===i} onClick={()=>{setFilter(i);show();}}>{label}</button>)}
      <button onClick={()=>{setArchive(!archive);setFilter(0);show();}}>{archive?'수첩 보기':'출처 찾기'} <span aria-hidden="true">›</span></button>
    </nav>
    <div class="wr-weekend-columns">
      <div class="wr-weekend-index" ref={index}>
        <small>{archive?'출처':'수첩 색인'}</small>
        {rows.map(c=><button key={c.id} data-source={c.id} aria-pressed={source?.id===c.id} onClick={()=>show(c)}>
          <span>{pad(all.indexOf(c)+1)}</span><b>{archive?c.from:c.title}</b>
          {recorded(s,c.id)&&<small>기록됨</small>}
        </button>)}
        {!rows.length&&<p>{archive?'아직 확인할 자료가 없어요.':'기록이 없어요. 출처 찾기에서 추가해 보세요.'}</p>}
      </div>
      <section class="wr-weekend-reading" aria-label="검수 원문" ref={detail}>
        {source?<>
          <button class="wr-weekend-index-back" onClick={goIndex}>‹ 자료 목록</button>
          <h3 tabIndex={-1}>{saved?source.title:source.from}</h3>
          {saved?<div class="wr-weekend-saved">
            <strong aria-live="polite">기록됨</strong><p>{source.memo}</p>
            <button onClick={()=>{setSaved(false);select(undefined);warn('');}}>원문 출처 보기 <span aria-hidden="true">›</span></button>
          </div>:<>
            <p>수첩에 남길 구절을 골라 주세요.</p>
            {source.quote.map((q,i)=><button key={i} class="wr-weekend-quote" aria-pressed={line===i} onClick={()=>{select(i);warn('');}}>
              <span aria-hidden="true">{pad(i+1)}</span>{q}
            </button>)}
          </>}
        </>:<p>왼쪽에서 출처를 고르면 원문을 읽을 수 있어요. 이 화면은 개인 일정을 사용하지 않아요.</p>}
      </section>
    </div>
    <footer class="wr-weekend-footer">
      {error&&<p role="alert">{error}</p>}
      {saved&&source?<button class="wr-weekend-primary" onClick={close}>매니저의 방으로 <span aria-hidden="true">›</span></button>
        :<button class="wr-weekend-primary" disabled={!source||line===undefined} onClick={record}>선택한 구절 기록하기</button>}
    </footer>
  </dialog>;
}

