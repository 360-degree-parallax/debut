import { LinkMailPrompt } from './LinkShare';
import {postGroups,labels,type Focus} from "../core/post-filter";
import {postChecks as checks,pending,stories} from '../core/personal-pulse';
import {decidePersonal} from '../core/feed';
import { useBack } from './navigation';
import { useTabs, Field } from './kit';
// POST(메일) 탭: 메일함 · 제안 상세 · 일정 조정 · 확정서(회신 확인) 4화면. 값은 모두 core/post.ts(실제 상태)에서, 글은 data/post-ui.json(Codex 몫 초안).
// 숨김 값은 쓰지 않는다. 열람과 처리는 따로(열어도 회신 필요는 그대로). 회신은 core/post.ts sendReply 한 곳으로만 일정 · 기록을 바꾼다.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { F, R } from '../game';
import { hasArt } from '../art';
import { calOf, weekday } from '../core/calendar';
import { useWide } from './link-wide';
import { cutById } from '../core/pulsePhotos';
import { reviewPlan, reviewMail } from '../core/feed';
import type { GameState, Message } from '../core/model';
import { backdropOf } from '../core/offer-card';
import {
  PT, timetable as offerTimes, applyPlan, deadlineGroups, filterRows, markRowRead, minutesText, needsSync, offerDetail, planOffer, postCounts, postRows, replyText, sendReply, syncPost,
  type Applied, type MoveOpt, type PostFilter, type PostRow, type Reply, type SenderKind, type SettleLines, type TimeRow,
} from '../core/post';
import { participants } from '../core/studio';
import { render } from '../text/josa';
import { badgeOf, type Badge } from './badges';
import { BodySprite } from './BodySprite';
import { portraitUrl } from './Face';
import './post.css';
import { WordReview } from './pulse/WordReview';

type Run = (f: (s: GameState) => unknown) => void;
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const fill = (tpl: string, vars: Record<string, string>) => render(tpl, vars) ?? tpl;

/** 하단 POST 탭 배지: 회신 필요 = 행동 숫자, 아니면 안 읽은 점(같은 제안은 한 번만). */
export { postTabBadge } from './badges';

type View = { t: 'list' } | { t: 'detail'; id: string } | { t: 'adjust'; id: string } | { t: 'confirm'; id: string; mode: 'accept' | 'hold' | 'decline' };
interface Sent { id: string; mode: 'accept' | 'hold' | 'decline'; text: string; applied: Applied | null }

const GLYPH: Record<SenderKind, string> = {
  company: 'M4 21V4h10v17M14 9h6v12M7 8h4M7 12h4M7 16h4', // 건물
  outside: 'M3 11l15-6v14L3 13zM6 13l1 6h3l-1-5', // 확성기
  member: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4.4 3.6-7 8-7s8 2.6 8 7', // 사람
  system: 'M6 17V11a6 6 0 1112 0v6l2 2H4zM10 21h4', // 종
};
function Sym({ kind, big }: { kind: SenderKind; big?: boolean }) {
  return (
    <span class={`po-sym k-${kind}${big ? ' big' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d={GLYPH[kind]} /></svg>
    </span>
  );
}
const Back = ({ onClick, label }: { onClick: () => void; label: string }) => <button type="button" class="po-back" aria-label={label} onClick={onClick}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>;

function Money({ l }: { l: SettleLines }) {
  const D = PT.detail;
  if (l.note) return <p class="po-note-line">{l.note}</p>;
  return (
    <dl class="po-money">
      {l.income && <div><dt>{D.income}</dt><dd class="up">{l.income}</dd></div>}
      {l.cost && <div><dt>{D.cost}</dt><dd class="down">{l.cost}</dd></div>}
      {l.net && <div class="po-net"><dt>{D.net}</dt><dd data-tone={l.net.tone}>{l.net.text}</dd></div>}
    </dl>
  );
}
function Rows({ rows, label }: { rows: TimeRow[]; label?: string }) {
  return (
    <ol class="po-rows" aria-label={label}>
      {rows.map((r, i) => <li key={i} data-tag={r.tag}><time>{r.time}</time><span><b>{r.name}</b><small>{[r.who, minutesText(r.minutes)].filter(Boolean).join(' · ')}</small></span></li>)}
    </ol>
  );
}

import {question,questionId,planOf,workAction,workLine} from '../core/call-work';
export function Post({ s, run, item,request,clear }: { request?:{id:string}|null;clear?:()=>void; s: GameState; run: Run; item: (m: Message) => ComponentChildren }) {
  const wide=useWide();
  const [expanded,expand]=useState(false);
  const [reviewing,setReviewing]=useState(false);
  useEffect(()=>expand(false),[wide]);
  useBack('mail',expanded?()=>expand(false):undefined,3);
  const [view, setView] = useState<View>({ t: 'list' });
  const list = useRef<HTMLUListElement>(null);
  const listTop = useRef(0);
  useLayoutEffect(() => {
    if (view.t === 'list' && list.current) list.current.scrollTop = listTop.current;
  }, [view.t]);
  const [filter, setFilter] = useState<PostFilter>('all');
  const [focus,setFocus]=useState<Focus|null>(null);
  const filters=useTabs<PostFilter>(['all','need','done'],filter,f=>{toList();setFocus(null);setFilter(f)});
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState('');
  useBack('mail',searching && view.t==='list' ? ()=>{setSearching(false); setQ('');} : undefined);
  const [pick, setPick] = useState<MoveOpt | null>(null);
  const [sent, setSent] = useState<Sent | null>(null);
  const [err, setErr] = useState('');
  const dn = (d: number) => `${PT.time.dayN.replace('{n}', String(d + 1))} (${DAYS[weekday(d, calOf(s, F))]})`;

  // 새로 보이는 제안은 기록으로 옮기고 · 지나간 제안은 상태를 정리(바꿀 것이 있을 때만 한 번)
  useEffect(() => { if (needsSync(s)) run((x) => { syncPost(x); }); });

  const rows = postRows(s, R, dn);
  const go = (v: View) => { setErr(''); setView(v); };
  const toList = () => { setReviewing(false);expand(false);setSent(null); setPick(null); go({ t: 'list' }); };
  const open = (r: PostRow) => {
    if (list.current) listTop.current = list.current.scrollTop;
    setSent(null);
    setPick(null);
    go({ t: 'detail', id: r.id });
    if (r.unread) run((x) => markRowRead(x, r));
  };

  useEffect(()=>{
    if(!request)return;
    const row=rows.find(x=>x.id===request.id);
    if(row)open(row);else toList();
    clear?.();
  },[request]);

  // ── 화면 ② 제안 · 메일 상세 ──
  const detail = (view:Exclude<View,{t:'list'}>,preview=false,embedded=false) => {
    const row = rows.find((r) => r.id === view.id);
    const id = view.id;
    const w=question(s);
    if(id===questionId&&row&&w){
      const phase=planOf(s,w);
      return <Shell embedded={embedded} preview={preview} title={row.title} onBack={toList} foot={
        phase==='draft'?<button class="po-btn main ph-post" onClick={()=>run(x=>workAction(x,'send'))}>요청 보내기</button>:
        phase==='declined'?<button class="po-btn main ph-post" onClick={()=>run(x=>workAction(x,'relay'))}>도하에게 현장 소개 맡기기</button>:undefined}>
        <section class="op-book"><article><small>남도하　/　촬영 질문지</small><h3>{workLine(s,w)}</h3>
          <p>수신 · 방송 작가</p><p>질문지 마지막 장에 있는 팀 소개를 도하의 재연 앞으로 옮길 수 있을까요?</p>
          {phase==='draft'&&<p>통화 당일에 질문지 편성이 마감돼요. 이후에는 현장에서 소개 순서를 조율할 수 있어요.</p>}
          {phase==='sent'&&<p>내일 회신이 도착해요.</p>}
          {phase==='first'&&<p>변경 확정 · 단체 인사 → 도하 재연</p>}
          {phase==='relay'&&<p>도하 재연 → 멤버 소개</p>}
        </article></section>
      </Shell>;
    }
    if (row?.state === 'need' && id.startsWith('rv:')) {
      return <WordReview s={s} run={run} uid={id.slice(3)} origin="POST" back={toList} />;
    }
    if (view.t === 'detail' && (!row || row.kind !== 'offer')) return <Shell embedded={embedded} preview={preview} onBack={toList} title={row?.title ?? ''}>{row ? <MailDetail run={run} s={s} row={row} item={item} /> : <p class="po-empty">{PT.detail.gone}</p>}</Shell>;
    const d = offerDetail(s, R, id, dn);
    if (!d) return <Shell embedded={embedded} preview={preview} onBack={toList} title=""><p class="po-empty">{PT.detail.gone}</p></Shell>;
    const open_ = d.state === 'need' || d.state === 'hold';

    if (view.t === 'detail') {
      const plan = open_ ? planOffer(s, R, id) : null;
      const ids = d.job ? participants(s, d.job) : [];
      const bg = d.job ? backdropOf(d.task, hasArt) : '';
      const startAccept = () => {
        const p = planOffer(s, R, id);
        if (p.state === 'gone') return setErr(PT.detail.gone);
        if (p.state === 'booked') return setErr(PT.detail.booked);
        if (p.state === 'blocked') return setErr(PT.detail.blocked);
        if (p.conflict) { setPick(p.moves[0]??null); return go({ t: 'adjust', id }); }
        go({ t: 'confirm', id, mode: 'accept' });
      };
      return (
        <Shell embedded={embedded} preview={preview} onBack={toList} title={wide?d.senderName+'　→　담당 매니저':PT.top.title}
          foot={open_ ? (
            <div class="po-acts">
              <button type="button" class="po-btn main" disabled={plan?.state === 'blocked' || plan?.state === 'booked'} onClick={startAccept}>{PT.detail.accept}</button>
              <button type="button" class="po-btn" onClick={() => go({ t: 'confirm', id, mode: 'hold' })}>{PT.detail.hold}</button>
              <button type="button" class="po-btn" onClick={() => go({ t: 'confirm', id, mode: 'decline' })}>{PT.detail.decline}</button>
            </div>
          ) : wide&&d.history.length>1?<details class="mail-history"><summary>최근 회신　<b>{(PT.state as Record<string,string>)[d.state]}</b><span>회신 이력　›</span></summary><History items={d.history}/></details>:undefined}>
          <p class="po-due" data-state={d.state}>{open_ ? <><span>{PT.detail.deadline}</span> <b>{d.deadlineText}</b></> : <b>{(PT.state as Record<string, string>)[d.state]}</b>}</p>
          <h2 class="po-title">{d.title}</h2>
          {!wide&&<p class="po-from"><Sym kind={d.senderKind} /> <span>{PT.detail.sender} · {d.senderName}</span></p>}
          {(!wide||expanded) && d.job && bg && hasArt(bg) && (
            <div class="po-art" style={{ backgroundImage: `url(${portraitUrl(bg)})` }} role="img" aria-label={d.title}>
              {ids.map((m) => <span key={m} class="po-sprite"><BodySprite id={m} /></span>)}
            </div>
          )}
          <dl class="po-facts">
            <div><dt>{PT.detail.when}</dt><dd>{minutesText(d.minutes)}</dd></div>
            <div><dt>{PT.detail.who}</dt><dd>{d.everyone ? PT.detail.everyone : d.who.join(' · ') || '—'}</dd></div>
          </dl>
          <div class="offer-copy"><p class="po-body">{d.reason}</p>
          {d.settle && <section class="po-sec" aria-label={PT.detail.settle}><h3>{PT.detail.settle}</h3><Money l={d.settle} /><p class="po-small">{PT.detail.netNote}</p></section>}
          {(!wide||open_) && d.history.length > 1 && <History items={d.history} />}
          {err && <p class="po-err" role="alert">{err}</p>}</div>
          {!open_ && d.state === 'expired' && <p class="po-small">{PT.detail.gone}</p>}
        </Shell>
      );
    }

    // ── 화면 ③ 일정 조정 ──
    if (view.t === 'adjust') {
      const plan = planOffer(s, R, id);
      if (plan.state !== 'ok' || !plan.conflict) return <Shell embedded={embedded} preview={preview} onBack={() => go({ t: 'detail', id })} title={PT.adjust.title}><p class="po-empty">{plan.state === 'ok' ? PT.detail.answered : PT.detail.gone}</p></Shell>;
      const moves = plan.moves;
      const sel = pick && moves.find((m) => m.jobIndex === pick.jobIndex && m.day === pick.day) ? pick : null;
      const times=plan.w?offerTimes(s,plan.w.jobs,undefined,R):[];
      const overlap=sel?times[sel.jobIndex]:plan.overlap?.row;
      const proposed=sel?applyPlan(s,R,id,sel):null;
      const start=proposed&&!('error' in proposed)?proposed.after.find(t=>t.tag==='new')?.time:'';
      const offerRow: TimeRow = { time: start??'', name: d.title, who: d.everyone ? PT.detail.everyone : d.who.join(' · '), minutes: d.minutes, tag: 'new' };
      return (
        <Shell embedded={embedded} preview={preview} onBack={() => go({ t: 'detail', id })} title={PT.adjust.title}
          foot={
            <div class="po-acts">
              {moves.length > 0 && <button type="button" class="po-btn main" disabled={!sel} onClick={() => go({ t: 'confirm', id, mode: 'accept' })}>{sel?.split?'불참 반영하고 수락':PT.adjust.go}</button>}
              <button type="button" class="po-btn" onClick={() => go({ t: 'confirm', id, mode: 'hold' })}>{PT.detail.hold}</button>
              <button type="button" class="po-btn" onClick={() => go({ t: 'confirm', id, mode: 'decline' })}>{PT.detail.decline}</button>
            </div>
          }>
          <p class="po-small">{moves.some(m=>m.split)?'개인 불참을 선택하면 다른 멤버는 연습을 계속해요.':PT.adjust.hint}</p>
          <section class="po-sec"><h3>{PT.adjust.overlap}</h3>
            <ol class="po-rows" aria-label={PT.adjust.overlap}>
              {overlap && <li data-tag="kept"><time>{overlap.time}</time><span><i class="po-lab">{PT.adjust.existing}</i><b>{overlap.name}</b><small>{[overlap.who, minutesText(overlap.minutes)].filter(Boolean).join(' · ')}</small></span></li>}
              <li data-tag="new"><time>{offerRow.time}</time><span><i class="po-lab">{PT.adjust.offer}</i><b>{offerRow.name}</b><small>{[offerRow.who, minutesText(offerRow.minutes)].filter(Boolean).join(' · ')}</small></span></li>
            </ol>
          </section>
          <section class="po-sec"><h3>{PT.adjust.move}</h3>
            {moves.length === 0 ? <p class="po-small">{PT.adjust.none}</p> : (
              <ul class="po-moves" role="radiogroup" aria-label={PT.adjust.move}>
                {moves.map((m: MoveOpt) => {
                  const on = !!sel && sel.day === m.day && sel.jobIndex === m.jobIndex;
                  return <li key={`${m.jobIndex}:${m.day}`}><button type="button" role="radio" aria-checked={on} class={on ? 'on' : ''} onClick={() => setPick(m)}><span>{m.split?'개인 불참':fill(PT.adjust.pick, { 날: dn(m.day) })}</span><small>{times[m.jobIndex]?.time} · {m.jobName}</small></button></li>;
                })}
              </ul>
            )}
          </section>
          {sel && <section class="po-sec"><h3>{PT.adjust.preview}</h3><p class="po-reply">{replyText(s, R, id, { kind: 'accept', move: sel }, dn)}</p></section>}
        </Shell>
      );
    }

    // ── 화면 ④ 확정서(회신 확인) ──
    const mode = view.mode;
    const reply: Reply = mode === 'accept' ? { kind: 'accept', move: pick } : { kind: mode };
    const done = sent && sent.id === id && sent.mode === mode ? sent : null;
    const plan = mode === 'accept' && !done ? applyPlan(s, R, id, pick) : null;
    const planErr = plan && 'error' in plan ? plan.error : '';
    const applied = done?.applied ?? (plan && !('error' in plan) ? plan : null);
    const text = done?.text ?? replyText(s, R, id, reply, dn);
    const submit = () => {
      let out: ReturnType<typeof sendReply> | null = null;
      run((x) => { out = sendReply(x, R, id, reply, dn); });
      const o = out as ReturnType<typeof sendReply> | null;
      if (o && o.ok) { setErr(''); setSent({ id, mode, text: o.text, applied: o.applied }); } else setErr(o && !o.ok ? o.error : PT.detail.gone);
    };
    const C = PT.confirm;
    const stamp = mode === 'accept' ? C.stampAccept : mode === 'hold' ? C.stampHold : C.stampDecline;
    const heading = mode === 'accept' ? C.sheetTitle : mode === 'hold' ? C.holdTitle : C.declineTitle;
    const hist = done ? (offerDetail(s, R, id, dn)?.history ?? d.history) : d.history;
    return (
      <Shell embedded={embedded} preview={preview} onBack={done ? () => go({t:'detail',id}) : () => go(mode === 'accept' && planOffer(s, R, id).conflict ? { t: 'adjust', id } : { t: 'detail', id })} title={C.title}
        foot={done ? <div class="po-acts"><button type="button" class="po-btn" onClick={()=>go({t:'detail',id})}>원문 보기</button><button type="button" class="po-btn main" onClick={toList}>{C.toList}</button></div> : (
          <div class="po-acts">
            <button type="button" class="po-btn main" disabled={!!planErr} onClick={submit}>{mode === 'accept' ? C.confirm : C.send}</button>
            <button type="button" class="po-btn" onClick={() => go(mode === 'accept' && planOffer(s, R, id).conflict ? { t: 'adjust', id } : { t: 'detail', id })}>{C.cancel}</button>
          </div>
        )}>
        <article class="po-sheet" data-sent={done ? 'yes' : undefined} data-mode={mode} aria-label={heading}>
          <div class="reply-plan">
          {mode === 'accept' && applied && (
            <section><h3>{C.timetable}</h3>
              {applied.moved && <p class="po-moved">{fill(C.moved, { 이름: applied.moved.name, 날: dn(applied.moved.day) })}</p>}
              <div class="po-ba"><div><small>{C.before}</small><Rows rows={applied.before} label={C.before} /></div><div><small>{C.after}</small><Rows rows={applied.after} label={C.after} /></div></div>
            </section>
          )}
            <History items={hist} light />
          </div>
          <div class="reply-copy">
          <header><span class="po-sheet-h">{heading}</span><span class="po-stamp" aria-hidden={done ? undefined : 'true'} data-on={done ? 'yes' : 'no'}>{stamp}</span></header>
          <h2>{d.title}</h2>
          {mode === 'accept' && d.settle && (
            <div class="po-sheet-net">
              {d.settle.net ? <><span>{C.net}</span><b data-tone={d.settle.net.tone}>{d.settle.net.text}</b></> : <b>{d.settle.note}</b>}
            </div>
          )}
          {applied?.changeText&&<p>{applied.changeText}</p>}
          {!done&&<section><h3>{C.preview}</h3><p class="po-reply">{text}</p></section>}
          {done && <p class="po-sent" role="status">{mode === 'accept' ? C.sentAccept : mode === 'hold' ? C.sentHold : C.sentDecline}</p>}
          {(planErr || err) && <p class="po-err" role="alert">{planErr || err}</p>}
          </div>
        </article>
      </Shell>
    );
  }

  // 편성 조정과 회신 확정은 원래의 독립 화면을 쓴다.
  if(view.t!=='list'&&(!wide||view.t!=='detail'))return detail(view);
  // ── 화면 ① 메일함 ──
  const groups=postGroups(rows,s.day,id=>planOffer(s,R,id).conflict);
  const shown=filterRows(groups[focus??filter],'all',q);
  const deadlines=deadlineGroups(shown);
  const current=wide?(view.t==='detail'?rows.find(r=>r.id===view.id):shown[0]):undefined;
  const review=current?.state==='need'&&current.id.startsWith('rv:');
  if(review&&reviewing&&view.t==='detail')return detail(view);
  const plan=review&&current?reviewPlan(s,current.id.slice(3)):null;
  const photo=plan&&cutById(plan.cutId);
  const read=()=>{if(current?.unread)run(x=>markRowRead(x,current))};
  const search=<div class="po-search"><Field compact type="search" value={q} placeholder={wide?'보낸 사람 · 제목 검색':PT.top.searchPh} label={PT.top.searchLabel} onInput={e=>{toList();setQ((e.target as HTMLInputElement).value)}} /></div>;
  return (
    <section class={'pane pane-news post'+(wide?' mail-reader':'')+(expanded?' reading-full':'')} data-post="list">
      <header class="po-top">
        <h1>{PT.top.title}</h1>
        {wide&&search}
        {wide&&<button class="read-toggle" disabled={!current&&!expanded} aria-pressed={expanded} onClick={()=>{if(!expanded)read();expand(!expanded)}}>{expanded?'목록 보기':'본문 확대'}</button>}
        {!wide&&<button type="button" class="po-ico" aria-label={PT.top.searchLabel} aria-expanded={searching} onClick={() => { setSearching(!searching); if (searching) setQ(''); }}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l5 5" /></svg>
        </button>}
      </header>
      <div class="mail-pair">
      <div class="mail-index">
      {!wide&&searching&&search}
      <nav class="po-filters" role="tablist" aria-label={PT.top.title}>
        {(['all', 'need', 'done'] as const).map((f) => (
          <button key={f} type="button" {...filters.button(f)} class={filter === f ? 'on' : ''}>{PT.filters[f]}<small>{groups[f].length}</small></button>
        ))}
      </nav>
      {filter!=='done'&&s.day>=7&&<div class="po-week" role="group" aria-label="회신 분류">
        {(Object.keys(labels) as Focus[]).map(k=><button type="button" key={k} aria-pressed={focus===k}
          onClick={()=>{toList();setFocus(focus===k?null:k)}}>{labels[k]} {groups[k].length}</button>)}
      </div>}
      <div class="ds-list-panel" {...filters.panel()}>
      <ul class="po-list" ref={list}>
        {shown.length === 0 && <li class="po-empty">{q ? PT.empty.search : focus ? labels[focus]+' 메일이 없어요.' : PT.empty[filter]}</li>}
        {shown.map((r) => {
          const day=deadlines.find(g=>g.ids[0]===r.id);
          return [day&&<li class="po-group" key={'due:'+day.day}>{fill(PT.row.groupDue,{날:dn(day.day),n:String(day.ids.length)})}</li>,
          <li key={r.id}>
            <button type="button" class="po-row" aria-current={current?.id===r.id} data-state={r.state} data-unread={r.unread ? 'yes' : undefined} data-case={r.id} onClick={() => open(r)}>
              <Sym kind={r.senderKind} />
              <span class="po-main">
                <span class="po-t">{r.unread && <i class="po-dot" role="img" aria-label={PT.row.unread} />}<b>{r.title}</b></span>
                <span class="po-sub">{r.senderName} · {r.summary}</span>
              </span>
              <span class="po-tag" data-state={r.state}>{(PT.state as Record<string, string>)[r.state]}</span>
            </button>
          </li>];
        })}
      </ul>
      </div>
      </div>
      {wide&&<div class="mail-body" key={current?.id} onClickCapture={read}>
        {!current?null:
          review?<article class="mail-draft">
            <small>{current.senderName}　→　담당 매니저</small>
            <h2>{current.title}</h2>
            <p class="po-due">{current.summary}</p>
            {plan&&<div>{photo&&<img src={photo.preview} alt={photo.alt}/>}{plan.original}</div>}
            <button class="po-btn main" onClick={()=>{expand(false);go({t:'detail',id:current.id});setReviewing(true)}}>원문 검수하기</button>
          </article>:detail({t:'detail',id:current.id},view.t==='list',true)}
      </div>}
      </div>
    </section>
  );
}

function Shell({ embedded,preview,onBack, title, foot, children }: { embedded?:boolean;preview?:boolean;onBack: () => void; title: string; foot?: ComponentChildren; children: ComponentChildren }) {
  useBack('mail',preview?undefined:onBack);
  return (
    <section class={embedded?'pane-news post':'pane pane-news post'} data-post="screen">
      <header class="po-bar">{!preview&&<Back onClick={onBack} label={PT.top.back} />}<b>{title}</b></header>
      <div class="po-scroll">{children}</div>
      {foot && <footer class="po-foot">{foot}</footer>}
    </section>
  );
}

function History({ items, light }: { items: { kind: string; day: number; minute: number; text: string }[]; light?: boolean }) {
  const H = PT.history as Record<string, string>;
  return (
    <section class={`po-sec po-hist${light ? ' light' : ''}`}><h3>{PT.detail.history}</h3>
      <ol>{items.map((h, i) => <li key={i}><b>{H[h.kind] ?? h.kind}</b><span>{h.text}</span></li>)}</ol>
    </section>
  );
}

/** 사건 메일 · 읽기 전용 메일 · 검수 요청: 기존 한 건 안쪽(MailItem)을 그대로 쓰고, 처리된 검수는 결과를 표시한다. */
function StoryMail({text}:{text:string}){
  const [,summary,...rows]=text.split('\n');
  return <div style={{whiteSpace:'pre-wrap',lineHeight:1.65}}>
    <p>{summary}</p>
    {rows.length>0&&<details><summary style={{cursor:'pointer'}}>기록 전문 보기</summary>{rows.join('\n')}</details>}
  </div>;
}

function MailDetail({ s, row, item, run }: { run: Run; s: GameState; row: PostRow; item: (m: Message) => ComponentChildren }) {
  const msgs = s.inbox.filter((m) => row.msgs.includes(m.id));
  const rv = msgs.map((m) => reviewMail(s, m)).find((x) => x);
  return (
    <div class="po-mail">
      <p class="po-due" data-state={row.state}><b>{(PT.state as Record<string, string>)[row.state]}</b>{row.summary && row.state === 'need' ? <span> · {row.summary}</span> : null}</p>
      <p class="po-from"><Sym kind={row.senderKind} /> <span>{PT.detail.sender} · {row.senderName}</span></p>
      {msgs.map((m) => <div key={m.id} class="po-msg">{m.id.startsWith('story:')?<StoryMail text={m.text}/>:item(m)}{m.id.startsWith('personal:')&&<PersonalReview s={s} id={m.id.slice(9)} run={run}/>}</div>)}
      {msgs.some(m=>m.channel==='mail'&&m.id.startsWith('story:')) && <LinkMailPrompt key={row.id} s={s} run={run} />}
      {rv?.result && <p class="po-small rv-done">{{expired:'기한이 지나 게시하지 않았어요.',ok:'원문 게시 완료',fix:'수정안 게시 완료',block:'게시하지 않음',auto:'기한이 지나 원문 자동 게시'}[rv.result]}</p>}
    </div>
  );
}

function PersonalReview({s,id,run}:{s:GameState;id:string;run:Run}){
  const [step,set]=useState(0);
  const check=checks[id];
  if(!check)return null;
  const [original,evidence,revised,caption]=check;
  const answer=s.feed?.personal?.private[id]?.answer;
  if(!pending(s,id))return <p class="po-small">{answer===1?'수정안 게시 완료':answer===0?'게시하지 않음':'검수 기한이 지나 게시하지 않았어요.'}</p>;
  return <section class="po-sec">
    <h3>{step===2?'수정안 미리보기':'첨부 확인'}</h3>
    <p class="po-reply">{step===2?<>{caption??stories[id]!.text}<br/>{revised}</>:original}</p>
    {step===1&&<p>{evidence}</p>}
    {step===0&&<button class="po-btn main" onClick={()=>set(1)}>자료 대조하기</button>}
    {step===1&&revised&&<button class="po-btn main" onClick={()=>set(2)}>수정본 확인</button>}
    {step===2&&<button class="po-btn main" onClick={()=>run(x=>decidePersonal(x,R,id,true))}>수정안 게시</button>}
    {step>0&&<button class="po-btn" onClick={()=>set(0)}>원본 보기</button>}
    <button class="po-btn" onClick={()=>run(x=>decidePersonal(x,R,id,false))}>게시하지 않기</button>
  </section>;
}
