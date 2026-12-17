import { ProofDesk } from "./ProofDesk";
import feedData from "../../../data/feed.json";
import { useBack } from '../navigation';
import { useLayoutEffect, useEffect, useRef, useState } from 'preact/hooks';
import type { GameState } from '../../core/model';
import { approvedRevision, reviewPlan, type DraftChoice } from '../../core/feed';
import { holdReview, reviewNotice, availableSources, matches, recorded, recordSource, revision, reviewLines, reviewWords, submitReview, type Proof, type Source } from '../../core/wordReview';
import { cutById } from '../../core/pulsePhotos';
import { F, R } from '../../game';
import { weekendResearch } from '../../core/weekend-research';
import { Pfp } from '../Pfp';
import './word-review.css';

type Run = (f: (x: GameState) => unknown) => void;
type Selection = { proof?: Proof; choice?: DraftChoice };
type Props = { pulseEditor?: boolean; s: GameState; run: Run; uid: string; back: () => void; origin?: string };

// 미확정 선택만 같은 플레이 세션에서 복원한다. 획득한 단서는 수첩에 저장한다.
const pending = new WeakMap<GameState, Map<string, Selection>>();
const pad = (n: number) => String(n).padStart(2, '0');

export function WordReview(props: Props) {
  useBack(props.origin==='HOME'?'today':props.origin==='POST'?'mail':'pulse',props.back,2);
  const version = revision(props.s, props.uid);
  const previous = useRef({uid:props.uid, version});
  const changed = previous.current.uid === props.uid && previous.current.version !== version;
  useLayoutEffect(() => { previous.current = {uid:props.uid, version}; }, [props.uid,version]);
  if (!version) return <button onClick={props.back}>{reviewNotice(props.s,props.uid)}　돌아가기</button>;
  const task = props.s.feed?.tasks.find(t => t.uid === props.uid);
  if (task && !task.cutId && feedData.drafts[task.item]?.topic?.startsWith("word:"))
    return <ProofDesk key={props.uid + version} {...props} version={version} />;
  return <Editor key={props.uid + version} {...props} version={version} changedDraft={changed} />;
}

function Editor({ pulseEditor, s, run, uid, back, version, origin = 'PULSE', changedDraft }: Props & { version: string; changedDraft: boolean }) {
  // PULSE와 POST에서 여는 검수는 FANLIGHT 라이트와 같은 배치를 쓴다. HOME · 오늘의 정산은 기존 어두운 화면.
  const light = pulseEditor || origin === 'POST';
  const plan = reviewPlan(s, uid)!;
  const key = uid + version;
  const held = s.feed?.tasks.find(t => t.uid === uid)?.heldReview;
  const saved = held?.version === version ? held : undefined;
  const [notice] = useState(() => changedDraft ? '원고가 바뀌었어요. 새 원문을 확인해 주세요.' : reviewNotice(s,uid));
  const [selection, setSelection] = useState<Selection>(() => notice ? {} : pending.get(s)?.get(key) ?? saved ?? {});
  const [marked, mark] = useState(saved?.index);
  const body = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (body.current && saved) body.current.scrollTop = saved.scroll;
  }, []);
  function hold() {
    if (done.current) return;
    run(x => {
      if (!holdReview(x,uid,{version,index:marked,scroll:body.current?.scrollTop ?? 0,proof,choice})) {
        setError('원고가 바뀌었어요. 다시 확인해 주세요.');
        return;
      }
      done.current = true;
      pending.get(s)?.delete(key);
      back();
    });
  }
  const [word, setWord] = useState<number | null>(null);
  const [error, setError] = useState('');
  const done = useRef(false);
  const cut = cutById(plan.cutId);
  const words = reviewWords(plan.original);
  const { choice, proof } = selection;
  const source = proof && matches(s, uid, proof) ? availableSources(s).find(c => c.id === proof.source) : undefined;
  const update = (v: Selection) => {
    if (!pending.has(s)) pending.set(s, new Map());
    pending.get(s)!.set(key, v);
    setSelection(v);
    setError('');
  };
  function confirm() {
    if (!choice || done.current) return;
    done.current = true;
    run(x => {
      const result = submitReview(x, R, uid, version, choice, proof);
      if (result) { done.current = false; setError(result); return; }
      pending.get(s)?.delete(key);
      back();
    });
  }
  const labels = { ok: '원문 게시하기', fix: '수정안 게시하기', block: '게시하지 않고 종료' };
  const changed = choice === 'fix' && source;
  const lastSelection = useRef(selection);
  useLayoutEffect(() => {
    if (light && selection.choice && lastSelection.current !== selection) {
      body.current?.closest('.wr')?.querySelector('.wr-preview')?.scrollIntoView({block:'nearest'});
    }
    lastSelection.current = selection;
  }, [selection, light]);
  // PULSE · POST에서는 미리보기를 처리 버튼 위에 둬서 가로 한 화면에서 원문 · 미리보기 · 버튼을 함께 본다.
  const preview = choice && <div class="wr-preview pu-publish" aria-live="polite">{choice === 'block' ? '이 글은 공개하지 않고 검토를 끝내요.' :
    <><small>공개 미리보기　/　{changed ? '수정안' : '원문'}</small>「{plan.publish[choice]}」</>}</div>;
  return <div class={light ? 'wr wr-light' : 'wr'} data-review={uid}>
    <div class="wr-top"><button onClick={back}>‹　{origin}</button>{light && <b>멤버 글 검수</b>}<button onClick={() => setWord(-1)}>{light ? '수첩' : '☰　업무수첩'}</button></div>
    <div class="wr-body" ref={body}>
      {notice && <p role="status">{notice}</p>}
      <div class="wr-author"><Pfp who={plan.memberId} name={plan.member} size={light ? 36 : 44} /><div><b>{plan.member}</b><small>{saved ? '검수 보류 중' : '개인 PULSE · 공개 전'}</small></div>
        <span>{plan.deadlineDay === s.day ? '오늘' : 'DAY ' + (plan.deadlineDay + 1)} 밤까지</span></div>
      {cut && <button aria-label="사진 대조" aria-pressed={marked===-2} onClick={()=>{mark(-2);setWord(-2)}}>
        <img class="wr-photo" src={changed?approvedRevision(cut.id)?.preview??cut.preview:cut.preview} alt={cut.alt} />
      </button>}
      <div class="wr-text">{reviewLines(s, uid, plan.original, changed ? plan.publish.fix : null).map(({start,end,replacement},n) =>
        <div key={start} class="wr-verse">
          <small aria-hidden="true">{pad(n+1)}</small>
          <div class={replacement ? 'wr-replaced' : ''}>
            {words.slice(start,end).map((w, j) => {
              const i = start+j;
              return <button key={i} aria-haspopup="dialog" data-word={i}
                aria-pressed={(marked ?? proof?.index) === i} onClick={() => {mark(i);setWord(i)}}>{w}</button>;
            })}
            {replacement && <div class="wr-edit">↳　{replacement}</div>}
          </div>
        </div>)}</div>
      {source ? <div class="wr-page"><div class="wr-row"><strong>✓ 대조 완료</strong><small>{source.from}</small></div><b>{source.title}</b>{source.memo}</div>
        : <p class="wr-hint">{light ? (cut ? '사진이나 단어를 눌러 수첩과 대조해 보세요.' : '단어를 눌러 수첩과 대조해 보세요.') : '확인할 단어를 누르면 수첩 기록과 대조할 수 있어요.'}</p>}
      {!light && preview}
      {error && <p role="alert">{error}</p>}
    </div>
    <div class="wr-actions">
      {light && preview}
      <div class="wr-choices">{(['ok','fix','block'] as const).map((c,i) =>
        <button key={c} aria-pressed={choice === c} disabled={c === 'fix' && !source} onClick={() => update({proof, choice:c})}>
          {['원문 유지', source ? '수정안' : '수정 잠김', '게시 안 함'][i]}</button>)}</div>
      <small>{light ? '보류해도 기한이 지나면 원문이 올라가요.' : '기한까지 미결정 시 원문 자동 공개'}</small>
      <div class="wr-submit"><button class="wr-hold" onClick={hold}>보류</button>
      <button class="wr-cta" data-confirm disabled={!choice} onClick={confirm}>{choice ? labels[choice] : '처리 방법 선택'}</button></div>
    </div>
    {word !== null && <Evidence s={s} run={run} token={word===-2?'첨부 사진':words[word]} close={() => setWord(null)} compare={source => {
      const test = {index:word,source};
      if (!matches(s, uid, test)) return false;
      update({proof:test, choice:'fix'});
      return true;
    }} />}
  </div>;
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

function Evidence({s, run, token, close, compare}: {s:GameState; run:Run; token?:string; close:()=>void; compare?:(id:string)=>boolean}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [filter,setFilter] = useState(0);
  const [current,setCurrent] = useState<Source>();
  const [reading,setReading] = useState<Source>();
  const [line,setLine] = useState<number>();
  const [error,setError] = useState('');
  const start = useRef<{x:number;y:number;handle:boolean} | undefined>(undefined);
  const all = availableSources(s);
  const saved = all.filter(c=>recorded(s,c.id));
  const [archive,setArchive] = useState(!compare || !saved.length);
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
  return <dialog class="wr-sheet" ref={ref} aria-label={token ? '단서 대조' : '업무수첩'}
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
    <div class="wr-grip"><div class="wr-row"><b>{token?'단서 대조':'업무수첩'}</b><button aria-label="닫기" onClick={dismiss}>×</button></div></div>
    {token && <div class="wr-token">선택한 단어　<b>{token}</b></div>}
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
    {reading ? <button class="wr-cta" disabled={line===undefined} onClick={record}>선택한 구절 기록하기</button>
      : token && !archive && <button class="wr-cta" disabled={!current} onClick={()=>{
        if(current && compare?.(current.id))dismiss();
        else setError('이 단어와 기록만으로는 수정할 근거가 부족해요.');
      }}>단서 대조하기</button>}
  </dialog>;
}
