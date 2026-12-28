import { crowdPoints } from '../../core/crowd';
import UI from '../../../data/pulse-ui.json';
import { shortName } from './short-name';
import { useBack } from '../navigation';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameState } from '../../core/model';
import { approvedRevision, privateDraft, reviewPlan, trendsView, type DraftChoice  } from '../../core/feed';
import { namedLine } from '../../core/pulseStories';
import { holdReview, reviewNotice, availableSources, recorded, recordSource, revision, reviewLines, reviewPhrases, reviewWords, submitReview, type Proof, type Source } from '../../core/wordReview';
import { dropCard, reviewCards } from '../../core/review-cards';
import { cutById } from '../../core/pulsePhotos';
import { F, R } from '../../game';
import { weekendResearch } from '../../core/weekend-research';
import { render } from '../../text/josa';
import { SdFace } from '../pixel';
import { memberHandle } from './ids';
import { cssUrl, portraitUrl } from '../Face';
import { commentFans } from './Desks';
import { personalPath } from './PersonalPulse';
import { showOutcome } from './review-result';
import type { ReviewOutcome } from './ReviewResult';
import './word-review.css';
import './review-cards.css';
import { trendFeed } from '../../core/pulse-stream';
import { wrongPhrases } from './phrase-marks';

type Run = (f: (x: GameState) => unknown) => void;
type Props = { pulseEditor?: boolean; s: GameState; run: Run; uid: string; back: () => void; origin?: string };
const P = UI.review;
const WRITERS = ['T01', 'T02', 'T03', 'T20'];
const pad = (n: number) => String(n).padStart(2, '0');

export function WordReview(props: Props) {
  useBack(props.origin==='HOME'?'today':props.origin==='POST'?'mail':'pulse',props.back,2);
  const version = revision(props.s, props.uid);
  const previous = useRef({uid:props.uid, version});
  const changed = previous.current.uid === props.uid && previous.current.version !== version;
  useEffect(() => { previous.current = {uid:props.uid, version}; }, [props.uid,version]);
  if (!version) return <div class="wr rc"><button onClick={props.back}>{reviewNotice(props.s,props.uid)}　돌아가기</button></div>;
  return <CardDesk key={props.uid + version} {...props} version={version} changedDraft={changed} />;
}

/** 어절을 두세 개씩 묶은 구절. 평범한 글도 같은 길이로 묶어 고칠 곳을 암시하지 않음. */
function phrasesOf(s: GameState, uid: string, original: string, fixed: string | null) {
  const task = s.feed!.tasks.find(t => t.uid === uid)!;
  const words = reviewWords(original);
  return reviewLines(s, uid, original, fixed).map(({ start, end }) => {
    const known = task.cutId ? [] : reviewPhrases(task.item, start, end);
    if (known.length > 1) return known.map((p, i) => ({ ...p, end: known[i + 1]?.index ?? end }));
    return Array.from({ length: Math.ceil((end - start) / 3) }, (_, i) => {
      const from = start + i * 3, to = Math.min(end, from + 3);
      return { index: from, end: to, text: words.slice(from, to).join(' ') };
    });
  });
}

/** 비교할 값: 화면에 공개하는 값만(신뢰도 · 호감도 · 멘탈 · 인기 · 여론). */
function snapshot(s: GameState, ids: string[]) {
  const out: { label: string; value: number }[] = [];
  for (const id of ids) {
    const m = s.members.find(x => x.id === id), rel = s.rel.mgr[id];
    if (!m || !rel) continue;
    out.push({ label: m.name + ' 신뢰도', value: rel.rapport }, { label: m.name + ' 호감도', value: rel.chemi }, { label: m.name + ' 멘탈', value: m.state.mental });
  }
  out.push({ label: '인기', value: crowdPoints(s.group.popularity, 'popularity', R) }, { label: '여론', value: s.group.opinion });
  return out;
}

function CardDesk({ s, run, uid, back, version, origin = 'PULSE', changedDraft }: Props & { version: string; changedDraft: boolean }) {
  const plan = reviewPlan(s, uid)!;
  const task = s.feed!.tasks.find(t => t.uid === uid)!;
  const secret = privateDraft(task);
  const held = task.heldReview?.version === version ? task.heldReview : undefined;
  const [notice] = useState(() => changedDraft ? '원고가 바뀌었어요. 새 원문을 확인해 주세요.' : reviewNotice(s, uid));
  const [proof, setProof] = useState<Proof | undefined>(held?.proof);
  const [picked, pick] = useState<string>();
  const [over, setOver] = useState<number>();
  const [drag, setDrag] = useState<{ id: string; x: number; y: number }>();
  const [say, setSay] = useState('');
  const done = useRef(false);
  const press = useRef<{ x: number; y: number; below: number; top: number; moved: boolean } | undefined>(undefined);
  const cut = cutById(plan.cutId);
  const cards = reviewCards(s, uid);
  const lines = phrasesOf(s, uid, plan.original, plan.publish.fix);

  // 어절 번호 → 그 문장 번호(. ? ! 로 끝나는 어절에서 나눔)
  const sentenceOf: number[] = [];
  reviewWords(plan.original).reduce((n, word, i) => { sentenceOf[i] = n; return /[.?!…]$/.test(word) ? n + 1 : n; }, 0);
  /** 한 줄 안의 구절을 문장별로 묶음 */
  const bySentence = <T extends { index: number }>(line: T[]) => line.reduce<T[][]>((out, p) => {
    const last = out[out.length - 1];
    if (last && sentenceOf[last[0]!.index] === sentenceOf[p.index]) last.push(p); else out.push([p]);
    return out;
  }, []);
  function drop(card: string, start: number, end: number) {
    if (proof || done.current) return;
    run(x => {
      const next = dropCard(x, uid, card, start, end);
      if (next) { setProof(next); setSay(''); } else setSay(P.wrong);
    });
    pick(undefined);
  }
  const phraseAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-phrase]');
  const down = (e: PointerEvent, id: string) => {
    press.current = { x: e.clientX, y: e.clientY, top: (e.currentTarget as HTMLElement).getBoundingClientRect().top, below: e.clientY - (e.currentTarget as HTMLElement).getBoundingClientRect().top + 16, moved: false };
    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* 지원하지 않으면 누르기로 */ }
    setDrag({ id, x: 0, y: 0 });
  };
  const move = (e: PointerEvent) => {
    const p = press.current;
    if (!p || !drag) return;
    const x = e.clientX - p.x, y = e.clientY - p.y;
    if (Math.hypot(x, y) > 6) p.moved = true;
    const hit = phraseAt(e.clientX, e.clientY);
    // 카드는 손가락 아래로, 고칠 문장 위에 올라가면 그 문장 밑으로 내려 덮지 않음
    const n = hit && sentenceOf[Number(hit.dataset.phrase)];
    const floor = hit ? Math.max(...[...hit.closest('.rc-lines')!.querySelectorAll<HTMLElement>('[data-phrase]')]
      .filter((el) => sentenceOf[Number(el.dataset.phrase)] === n).map((el) => el.getBoundingClientRect().bottom)) : -Infinity;
    setDrag({ id: drag.id, x, y: p.moved ? Math.max(y + p.below, floor + 14 - p.top) : y });
    setOver(p.moved && hit ? Number(hit.dataset.phrase) : undefined);
  };
  const up = (e: PointerEvent) => {
    const p = press.current, card = drag?.id;
    press.current = undefined; setDrag(undefined); setOver(undefined);
    if (!p?.moved || !card) return;
    const hit = phraseAt(e.clientX, e.clientY);
    if (hit) drop(card, Number(hit.dataset.phrase), Number(hit.dataset.end));
  };

  function finish(choice: DraftChoice) {
    if (done.current) return;
    done.current = true;
    run(x => {
      const who = [plan.memberId];
      const asked = proof && availableSources(x).find(c => c.id === proof.source)?.member;
      if (choice === 'fix' && asked && asked !== plan.memberId) who.push(asked);
      const before = snapshot(x, who), had = x.feed!.bonusPhotos?.length ?? 0, ranks = trendsView(x, R).map(t => t.word);
      const posts = x.feed!.posts.length;
      const error = submitReview(x, R, uid, version, choice, choice === 'fix' ? proof : undefined, secret && choice === 'fix' ? 'selfie' : undefined);
      if (error) { done.current = false; setSay(error); return; }
      if (choice !== 'block') {
        const post = x.feed!.posts.length > posts ? x.feed!.posts[posts] : x.feed!.posts[x.feed!.posts.length - 1];
        if (post) post.settled = true; // 결과 화면이 최종 반응을 보여 주므로 피드도 같은 수로
        const after = snapshot(x, who);
        const values = before.map((v, i) => ({ label: v.label, from: v.value, to: after[i]!.value })).filter(v => v.from !== v.to);
        const now = trendsView(x, R).map(t => t.word);
        const bonus = x.feed!.bonusPhotos ?? [];
        const shown = cut ? (choice === 'fix' ? approvedRevision(cut.id)?.preview ?? cut.preview : cut.preview)
          : secret && choice === 'fix' ? personalPath('J14', 2) : null;
        // 고치지 않고 올라간 구절(결과가 나빴을 때 산호색 테두리)
        const flagged = choice === 'fix' || !plan.publish.fix ? [] : wrongPhrases(plan.original, plan.publish.fix);
        const feed = trendFeed(x, R);
        const trends = feed.map(t => ({ word: t.word, posts: t.posts, news: t.news, ids: x.members.filter(m => t.members.includes(m.name)).map(m => m.id) }));
        // 방금 올린 글이 딸린 낱말 줄은 순위가 그대로여도 밝게
        const mine = feed.find(t => t.items.some(i => i.kind === 'post' && i.id === post?.id))?.word;
        const rank = mine === undefined ? -1 : now.indexOf(mine);
        const trend = rank < 0 ? null : { word: mine!, from: ranks.indexOf(mine!) < 0 ? null : ranks.indexOf(mine!) + 1, to: rank + 1 };
        const outcome: ReviewOutcome = {
          flagged, trends, members: x.members.map(m => ({ name: m.name })),
          text: (choice === 'fix' ? plan.publish.fix : null) ?? plan.original, image: shown,
          member: plan.member, memberId: plan.memberId, fixed: choice === 'fix',
          asked: asked ? x.members.find(m => m.id === asked)?.name ?? null : null, askedId: asked ?? null,
          ok: !values.some(v => v.label === '여론' && v.to < v.from),
          likes: post?.likes ?? 0, lines: post?.lines.map(l => namedLine(x, l, post.at)) ?? [], values,
          fans: commentFans(x),
          streak: x.feed!.streak ?? 0, need: R.feed.review.streakPhotos,
          photo: bonus.length > had ? bonus[bonus.length - 1]! : null, trend,
        };
        showOutcome(outcome);
      }
      back();
    });
  }
  function hold() {
    run(x => {
      if (!holdReview(x, uid, { version, scroll: 0, proof, choice: proof ? 'fix' : undefined })) { setSay('원고가 바뀌었어요. 다시 확인해 주세요.'); return; }
      back();
    });
  }

  // 글쓴이 전신(배경 없는 그림이 있는 네 멤버만)
  const author = WRITERS.includes(plan.memberId) ? `roster/pixel/member/${plan.memberId}-base-A0.webp` : null;
  const revised = proof && cut ? approvedRevision(cut.id)?.preview : undefined;
  const deadline = plan.deadlineDay === s.day ? P.today : render(P.until, { n: String(plan.deadlineDay + 1) })!;
  // 고친 줄만 빛나게(원문에 없던 줄)
  const before = new Set(sentences(plan.original));
  return <div class={'wr rc' + (proof ? ' rc-done' : '') + (picked || drag ? ' rc-picking' : '') + (cut || secret ? ' has-photo' : '')} data-review={uid} style={{ '--pu-art': cssUrl('scene/portrait/practice-room.webp') }}>
    <div class="rc-top">
      <button class="rc-back" onClick={back}><svg class="pu-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg><b>{origin}</b></button>
      <h2 class="rc-title">{P.title}</h2>
    </div>
    {author && <img class="rc-writer" src={portraitUrl(author)} alt="" decoding="async" />}
    {(cut || secret) && <figure class={'rc-photo' + (proof && secret ? ' flip' : '') + (!proof && secret && !cut ? ' blur' : '')}>
      {cut ? <img src={portraitUrl(revised ?? cut.preview)} alt={cut.alt} />
        : proof ? <img src={portraitUrl(personalPath('J14', 2))} alt={P.publicPhoto} />
          : <><Mosaic src={portraitUrl(personalPath('J28', 0))} /><figcaption class="rc-private">{P.privatePhoto}</figcaption></>}
    </figure>}
    <div class={'rc-text' + (plan.original.length > 60 ? ' long' : '')}>
      <div class="rc-author"><SdFace id={plan.memberId} size={38} /><b class="pu-name" data-m={plan.memberId}>{shortName(plan.member)}</b><small class="pu-at">@{memberHandle(plan.memberId)}</small><small class="rc-until">{deadline}</small></div>
      {notice && <p role="status">{notice}</p>}
      {proof ? <div class="rc-fixed"><small class="rc-sr">{P.fixed}</small>{sentences(plan.publish.fix!).map((l, i) => <p key={i}><span class={before.has(l) ? '' : 'new'}>{l}</span></p>)}</div>
        : <div class="rc-lines">{lines.map((line) => <p key={line[0]!.index}>{bySentence(line).map((part, n) => <>{n > 0 && ' '}
          <span key={part[0]!.index} class={over !== undefined && sentenceOf[over] === sentenceOf[part[0]!.index] ? 'sent over' : 'sent'}>{part.map((p, i) => <>{i > 0 && ' '}
            <button key={p.index} data-phrase={p.index} data-end={p.end} data-word={p.index}
              onClick={() => { if (picked) drop(picked, p.index, p.end); }}>{p.text}</button></>)}</span></>)}</p>)}</div>}
    </div>
    <p class={'rc-say' + (say ? '' : ' rc-sr')} role="status">{say || (proof ? '' : picked ? P.picked : P.hint)}</p>
    {!proof && <div class="rc-cards">{cards.map((c, i) => {
      const moving = drag?.id === c.id;
      return <button key={c.id} class={'rc-card n' + i + (moving ? ' moving' : '')} data-source={c.id} aria-pressed={picked === c.id}
        style={moving ? { transform: `translate(${drag!.x}px, ${drag!.y}px) rotate(-3deg)` } : undefined}
        onPointerDown={(e) => down(e, c.id)} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { press.current = undefined; setDrag(undefined); setOver(undefined); }}
        onClick={() => { if (!press.current) pick(picked === c.id ? undefined : c.id); }}>
        <span class="rc-from">{c.from}</span>
        <span class="rc-memo">{c.memo}</span>
      </button>;
    })}</div>}
    <div class="rc-foot">
      <button class="rc-hold" onClick={hold}>{P.hold}</button>
      <button class="rc-block" onClick={() => finish('block')}>{P.block}</button>
      <small class="rc-sr">{secret ? P.latePrivate : P.late}</small>
      {proof ? <button class="rc-cta" data-confirm onClick={() => finish('fix')}>{P.post}</button>
        : <button class="rc-ok" aria-disabled={secret || undefined} onClick={() => { if (secret) setSay(P.needFix); else finish('ok'); }}>{secret ? P.post : P.asIs}</button>}
    </div>
  </div>;
}

/** 아직 못 보여 주는 사진: 26칸으로 줄여 큰 네모로 그림. */
function Mosaic({ src }: { src: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const c = ref.current?.getContext('2d');
      if (!c) return;
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      c.drawImage(img, (img.naturalWidth - side) / 2, 0, side, side, 0, 0, 26, 26);
    };
    img.src = src;
  }, [src]);
  return <canvas ref={ref} class="rc-mosaic" width={26} height={26} aria-hidden="true" />;
}

const sentences = (t: string) => t.split(/\n|(?<=[.?!…])\s+/).map((x) => x.trim()).filter(Boolean);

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
  return <dialog class="wr-sheet" ref={ref} aria-label={token ? '단서 대조' : '업무 기록'}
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
    <div class="wr-grip"><div class="wr-row"><b>{token?'단서 대조':'업무 기록'}</b><button aria-label="닫기" onClick={dismiss}>×</button></div></div>
    {token && <div class="wr-token">선택한 단어　<b>{token}</b></div>}
    <div class="wr-scroll">
      <div class="wr-tabs">{['전체','업무','멤버'].map((label,i)=><button key={i} aria-pressed={filter===i} onClick={()=>{show();setFilter(i);}}>{label}</button>)}
        <button onClick={()=>{show();setArchive(!archive);setFilter(0);}}>{archive?'기록 보기':'출처 찾기'}　›</button></div>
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
          <small>{archive?'출처　/　구절을 골라 기록하세요':'업무 기록　/　색인'}</small>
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
