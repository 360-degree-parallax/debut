import { openConcertDesk } from './big/concert-nav';
import stageText from '../../data/big-stage.json';
// POST(메일) 탭 「메일 + 큰 그림」(DEC-200): 왼쪽 메일 목록 · 가운데 큰 그림 · 오른쪽 주고받은 메일.
// 값은 모두 core/post.ts · core/post-book.ts(실제 상태), 글은 data/post-ui.json. 숨김 값 · 성공 확률은 쓰지 않는다.
// 검수 요청은 여기 없음(PULSE). 돈 · 인기는 「잘되면」 받을 값이고, 실제로는 일정을 마친 뒤 들어온다.
import { useEffect, useState } from 'preact/hooks';
import { castingMail, bookedMember } from '../core/personal-settlement';
import { castingBrief } from '../core/project-casting';
import { memberCard } from './act/kit';
import { activeBrand } from '../core/project-brand';
import { SCENES } from '../core/activity-scenes';
import { OfferCard } from './Review';
import './report-a.css';
import type { ComponentChildren } from 'preact';
import { F, R } from '../game';
import { calOf, weekday } from '../core/calendar';
import type { GameState, Message } from '../core/model';
import { PT, markRowRead, needsSync, offerDetail, postRows, sendReply, sortRows, syncPost, type PostRow } from '../core/post';
import { postChecks as checks, pending, stories } from '../core/personal-pulse';
import { decidePersonal } from '../core/feed';
import { question, questionId, planOf, sameCallDay, workAction, workLine } from '../core/call-work';
import { LinkMailPrompt } from './LinkShare';
import { PxFace, dotTile } from './pixel';
import { portraitUrl } from './Face';
import { M, OfferThread, daysLeft, fill, tone } from './post-thread';
import { declineText, fitOpen } from '../core/offer-fit';
import { OfferFit } from './OfferFit';
import './post.css';

type Run = (f: (s: GameState) => unknown) => void;
// 큰 그림 가장자리: 점이 촘촘해지며 바탕으로 사라짐(DEC-267). 무늬는 한 번만 만듦
const NIGHT = '#150d28';
const FADES = {
  '--mx-fade-l': dotTile(28, 4, NIGHT, (x) => (28 - x) / 28),
  '--mx-fade-r': dotTile(36, 4, NIGHT, (x) => (x + 1) / 36),
  '--mx-fade-t': dotTile(4, 26, NIGHT, (_, y) => 1.1 - y / 24),
};
/** 보낸 이 네모 칸: 첫 팀은 SD 얼굴, 그 밖은 글자. */
const Sender = ({ row }: { row: Pick<PostRow, 'face' | 'senderName'> }) => row.face ? <PxFace id={row.face} />
  : <i class="mx-av" aria-hidden="true" style={{ '--c': tone(row.senderName) }}>{row.senderName.slice(0, 1)}</i>;
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
/** 하단 POST 탭 배지: 회신 필요 = 행동 숫자, 아니면 안 읽은 점(같은 제안은 한 번만). */
export { postTabBadge } from './badges';

/** 고른 메일의 큰 그림 파일(data/post-ui.json art). */
export function mailArt(s: GameState, row: PostRow | undefined) {
  const A = PT.art;
  const pick = (code: string) => 'activity-cards/' + code + '.webp';
  if (!row) return pick(A.mail);
  if (row.kind === 'casting') {
    const mail = castingMail(s), job = mail?.offers[Number(row.id.split(':')[2])];
    return job ? memberCard(bookedMember(s, mail!.rep.month, row.id.endsWith(':1')) ?? castingBrief(s, mail!.rep.month, job.id).request) : pick(A.mail);
  }
  if (row.kind !== 'offer') return pick(row.face ? (A.byMember.pr_fan as Record<string, string>)[row.face] ?? A.mail : A.mail);
  const card = s.hand?.cards.find((c) => c.uid === row.id), rec = s.post?.cases[row.id];
  const task = card?.task ?? rec?.task ?? '', who = (card?.members ?? rec?.members ?? [])[0] ?? '';
  return pick((A.byMember as Record<string, Record<string, string>>)[task]?.[who] ?? (A.byTask as Record<string, string>)[task] ?? A.default);
}

export function Post({ s, run, item, request, clear }: { request?: { id: string } | null; clear?: () => void; s: GameState; run: Run; item: (m: Message) => ComponentChildren }) {
  const dn = (d: number) => `${PT.time.dayN.replace('{n}', String(d + 1))} (${DAYS[weekday(d, calOf(s, F))]})`;
  useEffect(() => { if (needsSync(s)) run((x) => { syncPost(x); }); });
  const rows = sortRows(postRows(s, R, dn));
  // 확정한 메일은 다음 메일로 갈 때까지 제자리(목록 맨 아래로 튀지 않게)
  const [held, hold] = useState<{ id: string; at: number } | null>(null);
  const from = held ? rows.findIndex((r) => r.id === held.id) : -1;
  if (held && from >= 0) rows.splice(held.at, 0, ...rows.splice(from, 1));
  const [picked, pick] = useState('');
  const [stamp, setStamp] = useState('');
  const [sure, setSure] = useState('');
  const [fitting, setFitting] = useState('');
  const current = rows.find((r) => r.id === picked) ?? rows[0];
  // 처음 고른 메일은 확정 · 거절로 순서가 바뀌어도 그대로 보여 줌
  useEffect(() => { if (current && current.id !== picked) pick(current.id); });
  const open = (r: PostRow) => { pick(r.id); setSure(''); if (r.id !== held?.id) hold(null); if (r.unread) run((x) => markRowRead(x, r)); };
  useEffect(() => {
    if (!request) return;
    const row = rows.find((x) => x.id === request.id);
    if (row) open(row);
    clear?.();
  }, [request]);

  const next = () => {
    const to = rows.find((r) => r.id !== current?.id && r.bucket === 'need') ?? rows.find((r) => r.id !== current?.id);
    setStamp('');
    if (to) open(to);
  };
  const d = current?.kind === 'offer' ? offerDetail(s, R, current.id, dn) : null;
  const answerable = !!d && (d.state === 'need' || d.state === 'hold');
  const reply = (kind: 'hold' | 'decline') => {
    if (!d) return;
    if (kind === 'decline' && sure !== d.uid) return setSure(d.uid);
    run((x) => { sendReply(x, R, d.uid, kind === 'decline' ? { kind, text: declineText(x, R, d.uid) } : { kind }, dn); });
    setSure('');
    next();
  };
  const w = current?.id === questionId ? question(s) : null;
  const art = mailArt(s, current);

  return (
    <section class="pane pane-news post mx" data-post="list" style={FADES}>
      <img class="mx-art" key={art} src={portraitUrl(art)} data-art={art.slice(art.lastIndexOf('/') + 1).replace('.webp', '')} alt="" />
      {current && (stamp === current.id || d?.state === 'booked') && <strong class="mx-stamp" aria-hidden="true">{M.stamp}</strong>}
      <header class="po-top">
        <h1>{PT.top.title}</h1><span>{fill(M.count, { n: String(rows.length) })}</span>
        {answerable && <span class="mx-acts">
          <button type="button" class="px-btn" data-mx-later onClick={() => reply('hold')}>{M.later}</button>
          <button type="button" class="px-btn-no" data-mx-decline onClick={() => reply('decline')}>{sure === d.uid ? M.declineAgain : M.decline}</button>
        </span>}
      </header>
      <ul class="po-list">
        {rows.length === 0 && <li class="po-empty">{PT.empty.all}</li>}
        {rows.map((r) => {
          const due = r.bucket === 'need' && r.deadline !== null ? daysLeft(s, Math.floor(r.deadline / 1440)) : (PT.state as Record<string, string>)[r.state];
          return <li key={r.id}>
            <button type="button" class="po-row" aria-current={current?.id === r.id} data-state={r.state} data-unread={r.unread ? 'yes' : undefined} data-case={r.id} onClick={() => open(r)}>
              <Sender row={r} />
              <span class="po-main"><span class="po-sub">{r.senderName}</span><b>{r.title}</b><span class="po-tag" data-state={r.state}>{due}</span></span>
              {r.unread && <i class="po-dot" role="img" aria-label={PT.row.unread} />}
            </button>
          </li>;
        })}
      </ul>
      <div class="mx-thread" data-post-thread={current?.id} onClickCapture={() => { if (current?.unread) run((x) => markRowRead(x, current)); }}>
        {!current ? null
          : d ? <OfferThread key={d.uid} s={s} run={run} d={d} onDone={() => { setStamp(d.uid); hold({ id: d.uid, at: rows.findIndex((r) => r.id === d.uid) }); }} onNext={next} onFit={fitOpen(s, R, d.uid) ? () => setFitting(d.uid) : undefined} />
          : w ? <article class="mx-card op-book"><div class="mx-body">
              <small>남도하　/　촬영 질문지</small><h3>{workLine(s, w)}</h3>
              <p>받는 사람 · 방송 작가</p><p>질문지 마지막 장에 있는 팀 소개를 도하의 재연 앞으로 옮길 수 있을까요?</p>
              {planOf(s, w) === 'draft' && <p>{sameCallDay(w, s.day)
                ? '오늘 보내면 도하의 재연 전에 팀을 소개할 수 있어요.'
                : '질문지가 마감돼 순서는 바뀌지 않아요. 요청을 보내면 내일 회신 후 현장 소개를 정할 수 있어요.'}</p>}
              {planOf(s, w) === 'sent' && <p>내일 작가에게서 답장이 와요.</p>}
              {planOf(s, w) === 'first' && <p>변경 확정 · 단체 인사 → 도하 재연</p>}
              {planOf(s, w) === 'relay' && <p>도하 재연 → 멤버 소개</p>}
              {planOf(s, w) === 'draft' && <button type="button" class="mx-go ph-post" onClick={() => run((x) => workAction(x, 'send'))}>요청 보내기</button>}
              {planOf(s, w) === 'declined' && <button type="button" class="mx-go ph-post" onClick={() => run((x) => workAction(x, 'relay'))}>도하에게 현장 소개 맡기기</button>}
            </div></article>
          : current.kind === 'casting' ? <CastingMail key={current.id} s={s} run={run} row={current} />
          : <article class="mx-card" key={current.id}><header class="mx-head"><Sender row={current} /><span><h2>{current.title}</h2><small>{fill(M.to, { 이름: current.senderName })}</small></span></header>
              <div class="mx-body"><MailDetail run={run} s={s} row={current} item={item} /></div></article>}
      </div>
      {answerable && fitting === d.uid && fitOpen(s, R, d.uid) && <OfferFit key={d.uid} s={s} run={run} uid={d.uid} dn={dn} onBack={() => setFitting('')}
        onDone={() => { setFitting(''); setStamp(d.uid); hold({ id: d.uid, at: rows.findIndex((r) => r.id === d.uid) }); }} />}
    </section>
  );
}

/** DEC-220 섭외 메일: 참여일 → 멤버 → 단건 / 전속 → 확정 → 멤버 반응. 두 건이면 두 통. */
function CastingMail({ s, run, row }: { s: GameState; run: Run; row: PostRow }) {
  const mail = castingMail(s);
  const i = Number(row.id.split(':')[2]), offer = mail?.offers[i];
  if (!mail || !offer) return null;
  const lock = s.members.flatMap((m) => { const deal = activeBrand(s, mail.rep.month, m.id); return deal ? [{ m, deal }] : []; });
  return <article class="mx-card mx-casting"><header class="mx-head"><Sender row={row} /><span><h2>{row.title}</h2><small>{row.senderName}</small></span></header>
    <div class="mx-body">
      {row.state === 'need' && <p class="mx-due"><b>{SCENES.casting.due.replace('{n}', 'DAY ' + (mail.until + 1))}</b></p>}
      {lock.map(({ m, deal }) => <p key={m.id} class="rv-advice">{m.name} · 의류 전속 {deal.end === mail.rep.month ? '이번 달 만료' : deal.end + '개월 차 말까지'} · 다른 분야는 참여 가능</p>)}
      <OfferCard s={s} run={run} rep={mail.rep} offer={offer} extra={i === 1} />
    </div></article>;
}

/** 사건 메일 · 읽기 전용 메일: 기존 한 건 안쪽(MailItem)을 그대로 씀. */
function StoryMail({text}:{text:string}){
  const [,summary,...rows]=text.split('\n');
  return <div style={{whiteSpace:'pre-wrap',lineHeight:1.65}}>
    <p>{summary}</p>
    {rows.length>0&&<details><summary style={{cursor:'pointer'}}>기록 전문 보기</summary>{rows.join('\n')}</details>}
  </div>;
}

function MailDetail({ s, row, item, run }: { run: Run; s: GameState; row: PostRow; item: (m: Message) => ComponentChildren }) {
  const msgs = s.inbox.filter((m) => row.msgs.includes(m.id));
  return (
    <div class="po-mail">
      <p class="po-due" data-state={row.state}><b>{(PT.state as Record<string, string>)[row.state]}</b>{row.summary && row.state === 'need' ? <span> · {row.summary}</span> : null}</p>
      {msgs.map((m) => <div key={m.id} class="po-msg">{m.id.startsWith('story:')?<StoryMail text={m.text}/>:item(m)}{m.id.startsWith('personal:')&&<PersonalReview s={s} id={m.id.slice(9)} run={run}/>}</div>)}
      {msgs.some(m=>m.id.startsWith('concert:offer:')) && <button class="po-btn main" data-concert-door onClick={openConcertDesk}>{stageText.concert.open}</button>}
      {msgs.some(m=>m.channel==='mail'&&m.id.startsWith('story:')) && <LinkMailPrompt key={row.id} s={s} run={run} />}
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
