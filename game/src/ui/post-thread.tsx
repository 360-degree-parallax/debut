// POST 「메일 + 큰 그림」(DEC-200)의 오른쪽 주고받은 메일: 제안 한 건. 답장 초안 → 보냄 → 읽음 → 답장 쓰는 중 → 확정.
// 확정(core/post-book.bookOffer)은 「쓰는 중」이 끝날 때 한 번만 함. 그 전에 나가거나 취소하면 아무것도 바뀌지 않음.
import { useEffect, useRef, useState } from 'preact/hooks';
import { R } from '../game';
import type { GameState } from '../core/model';
import { bookOffer, bookSlots, bookedView, replyDrafts, type ReplyDraft, type SlotId } from '../core/post-book';
import { offerMail } from '../core/offer-fit';
import { PT, minutesText, type OfferDetail } from '../core/post';
import { prepPicks, setPrep, shootView, SP, type ShootView } from '../core/shoot-partner';
import { signed } from '../core/settle-fmt';
import { render } from '../text/josa';

type Run = (f: (s: GameState) => unknown) => void;
export const M = PT.mail;
export const fill = (tpl: string, vars: Record<string, string>) => render(tpl, vars) ?? tpl;
/** 보낸 이 동그라미 색(목록과 메일이 같음). */
// 보라 · 라일락 · 파랑 · 분홍 안에서(DEC-209 어두운 톤). 정해진 담당끼리는 겹치지 않고, 그 밖의 이름은 글자로 고름
const TONES = ['#7142CA', '#3F63C9', '#B04A86', '#8E66D9', '#2F7FB8', '#C85C9E', '#5650B8', '#9A45B5', '#4C74D9', '#A8559C', '#6C58C4', '#3A6FA8'];
const KNOWN = [...Object.values(PT.sender.area), PT.sender.system, PT.sender.default, PT.sender.outside];
export const tone = (name: string) => {
  const at = KNOWN.indexOf(name);
  return TONES[(at >= 0 ? at : [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 0)) % TONES.length]!;
};
export const daysLeft = (s: GameState, last: number) => last <= s.day ? M.lastDay : fill(M.daysLeft, { n: String(last - s.day) });

export function Gain({ d }: { d: Pick<ReplyDraft, 'money' | 'popularity'> }) {
  return <span class="mx-gain">
    {d.money != null && <span class="is-money">{M.money} <b>{signed(d.money)}</b></span>}
    {d.popularity != null && <span class="is-pop">{M.pop} <b>+{d.popularity}</b></span>}
  </span>;
}

/** 기획 #371: 지난번에 보낸 사진을 이어 쓰는 준비. 촬영이 시작될 때까지 바꿀 수 있고, 고른 것만으로는 돈도 기록도 바뀌지 않음. */
function ShootPrep({ s, run, uid, v }: { s: GameState; run: Run; uid: string; v: ShootView }) {
  if (!v.follow || v.locked) return null;
  const names = (pick: string) => pick.split('+').map((id) => s.members.find((m) => m.id === id)?.name ?? '').join(' · ');
  return <article class="mx-card" data-shoot-prep={v.follow}><div class="mx-body">
    <p class="mx-when">{SP.prep.label}</p>
    <div class="mx-prep" role="group" aria-label={v.follow === 'pair' ? SP.prep.pair : SP.prep.label}>
      {v.follow === 'pair' && <small>{SP.prep.pair}</small>}
      {prepPicks(v.follow).map((p) => <button type="button" key={p} data-prep-pick={p} aria-pressed={v.pick === p} onClick={() => run((x) => setPrep(x, uid, p))}>
        {v.follow === 'pair' ? names(p) : v.follow === 'solo' ? SP.prep.solo : SP.prep.group}</button>)}
      {v.follow === 'solo' && <small>{fill(SP.prep.quote, { n: String(v.minutes), 결과: signed(-v.cost) })}</small>}
    </div>
  </div></article>;
}

export interface Flight { uid: string; slot: SlotId; draft: ReplyDraft; step: 'sent' | 'typing' | 'done' }
const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function OfferThread({ s, run, d, onDone, onNext, onFit }: { s: GameState; run: Run; d: OfferDetail; onDone: (done: boolean) => void; onNext: () => void; onFit?: (() => void) | undefined }) {
  const [slot, setSlot] = useState<SlotId | null>(null);
  const [flight, setFlight] = useState<Flight | null>(null);
  const [error, setError] = useState('');
  const committed = useRef(false);
  const open = d.state === 'need' || d.state === 'hold';
  const slots = open ? bookSlots(s, R, d.uid) : [];
  const drafts = open && slot ? replyDrafts(s, R, d.uid) : [];
  const name = d.senderName;
  const shoot = shootView(s, R, d.uid);
  const body = shoot?.mail ?? offerMail(s, R, d.uid, d.reason) ?? d.reason;

  const commit = (f: Flight) => {
    if (committed.current) return;
    committed.current = true;
    let out: ReturnType<typeof bookOffer> | null = null;
    run((x) => { out = bookOffer(x, R, f.uid, f.slot, f.draft.approach, M.slots[f.slot]); });
    const o = out as ReturnType<typeof bookOffer> | null;
    if (o?.ok) { setFlight({ ...f, step: 'done' }); onDone(true); }
    else { committed.current = false; setFlight(null); setError(o && !o.ok ? o.error : PT.detail.gone); }
  };
  useEffect(() => {
    if (!flight || flight.step === 'done') return;
    const t = setTimeout(() => flight.step === 'sent' ? setFlight({ ...flight, step: 'typing' }) : commit(flight), flight.step === 'sent' ? 450 : 1000);
    return () => clearTimeout(t);
  }, [flight?.step]);
  // 낮은 화면: 새로 생긴 초안 · 답장이 접혀 있지 않게 아래 끝을 보이게 함
  const end = useRef<HTMLSpanElement>(null);
  const sealed = flight?.step === 'done' || d.state === 'booked';
  useEffect(() => { if (slot || flight || sealed) end.current?.scrollIntoView({ block: 'nearest' }); }, [slot, flight?.step, sealed]);
  const send = (draft: ReplyDraft) => {
    if (!slot || flight) return;
    setError('');
    const f: Flight = { uid: d.uid, slot, draft, step: 'sent' };
    if (still()) commit(f); else setFlight(f);
  };

  const done = flight?.step === 'done' || d.state === 'booked';
  // 날 단추는 한 줄. 「이번 주」 「다음 주」는 위에 한 번만 쓰고 단추에는 요일만(읽어 주는 이름은 전체)
  const weeks = new Map<string, typeof slots>();
  for (const x of slots) {
    const week = M.slots[x.id].slice(0, M.slots[x.id].lastIndexOf(' '));
    weeks.set(week, [...(weeks.get(week) ?? []), x]);
  }
  const people = d.everyone ? PT.detail.everyone : d.who.join(' · ');
  const meta = !people && d.reason.includes(minutesText(d.minutes)) ? '' : [minutesText(d.minutes), people].filter(Boolean).join(' · ');
  const head = <header class="mx-head">
    <i class="mx-av" aria-hidden="true" style={{ '--c': tone(name) }}>{name.slice(0, 1)}</i>
    <span><h2>{d.title}</h2><small>{fill(M.to, { 이름: name })}</small></span>
    {open && !done && <time>{daysLeft(s, d.expires)}</time>}
  </header>;

  if (flight || done) {
    const reply = d.history.filter((h) => h.kind === 'accept').at(-1)?.text ?? (flight ? fill(PT.reply.accept,{제목:d.title,일정:M.slots[flight.slot]}) : '');
    const confirm = d.history.filter((h) => h.kind === 'confirm').at(-1)?.text ?? fill(PT.reply.confirm, { 제목: d.title });
    const day=s.post?.cases[d.uid]?.slot?.day;
    const past=day!==undefined && (day<s.day || day===s.day && s.phase==='night');
    const kept = flight || past ? null : bookedView(s, R, d.uid);
    const when = day!==undefined ? 'DAY '+(day+1)+' ('+'월화수목금토일'[day%7]+')' : flight ? M.slots[flight.slot] : kept ? M.slots[kept.slot] : '';
    const gain = flight?.draft ?? kept;
    return <>
      <article class="mx-card is-past">{head}</article>
      {reply && <article class="mx-card is-mine"><small>{fill(M.from, { 이름: name })} · {flight?.step === 'sent' ? M.sent : M.read}</small><p>{reply}</p></article>}
      {flight?.step === 'typing' && <article class="mx-card is-typing">
        <button type="button" class="mx-skip" data-mx-skip onClick={() => commit(flight)}><span>{fill(M.typing, { 이름: name })}</span><i aria-hidden="true"><b /><b /><b /></i><small>{M.skip}</small></button>
        <button type="button" class="mx-cancel" onClick={() => setFlight(null)}>{M.cancel}</button>
      </article>}
      {done && <article class="mx-card is-confirm" data-mx-confirm>
        <small>{fill(M.to, { 이름: name })}{flight ? ' · ' + M.now : ''}</small>
        <p>{confirm}</p>
        <p class="mx-when">{[when, minutesText(d.minutes), d.everyone ? PT.detail.everyone : d.who.join(' · ')].filter(Boolean).join(' · ')}</p>
        {shoot?.done && <p data-shoot-done>{shoot.done}</p>}
        {!!shoot?.first.length && <p class="mx-when">{SP.prep.paired} {shoot.first.map((id) => s.members.find((m) => m.id === id)?.name ?? '').join(' · ')}</p>}
        {gain && !shoot?.done && <p class="mx-result"><small>{M.ifWell}</small><Gain d={gain} /></p>}
        <p class="mx-note">{past ? '예약일이 지난 일정이에요.' : PT.detail.netNote}</p>
        <button type="button" class="mx-go" onClick={onNext}>{M.next}</button>
      </article>}
      {done && shoot && <ShootPrep s={s} run={run} uid={d.uid} v={shoot} />}
      <span ref={end} />
    </>;
  }

  if (!open) return <><article class="mx-card">{head}
    <div class="mx-body"><p>{body}</p><p class="mx-state">{(PT.state as Record<string, string>)[d.state]}</p>
      <ol class="mx-hist">{d.history.slice(1).map((h, i) => <li key={i}>{h.text}</li>)}</ol></div></article></>;

  return <>
    <article class="mx-card">{head}
      <div class="mx-body">
        <p>{body}</p>
        {meta && <p class="mx-when">{meta}</p>}
        <div class="mx-days" role="group" aria-label={M.days}>
          {[...weeks].map(([week, list]) => <div class="mx-week" key={week} style={{ '--n': list.length }}>
            <small aria-hidden="true">{week}</small>
            {list.map((x) => <button type="button" key={x.id} data-mx-slot={x.id} aria-label={M.slots[x.id]} aria-pressed={slot === x.id} onClick={() => setSlot(x.id)}>{M.slots[x.id].slice(week.length + 1)}</button>)}
          </div>)}
          {!slots.length && <p class="mx-state">{M.noDay}</p>}
        </div>
        {onFit && <button type="button" data-fit-open onClick={onFit}>{PT.fit.open}</button>}
      </div>
    </article>
    {shoot && <ShootPrep s={s} run={run} uid={d.uid} v={shoot} />}
    {error && <p class="mx-error" role="alert">{error}</p>}
    {!slot && slots.length > 0 && <p class="mx-hole">{M.pickDay}</p>}
    {drafts.map((x) => <button type="button" key={x.approach} class="mx-draft" data-mx-draft={x.tone} onClick={() => send(x)}>
      <small><span>{fill(M.from, { 이름: name })}</span><em>{x.tone === 'safe' ? M.safe : M.bold} · {M.ifWell}</em></small>
      <span class="mx-say">{x.label}</span><Gain d={x} />
    </button>)}
    <span ref={end} />
  </>;
}
