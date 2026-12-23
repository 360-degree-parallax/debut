// 월말 「대표에게 보고」(DEC-217): 책상 위 사진 세 장 → 대표의 질문 → 도장 → (정산서) → (정산 뒤 이야기 · 개인 활동) → (새 사원증).
// 월말 밤에 열리고, 닫아야 다음 날로 간다. 숨김 값(대표 성향 이름 · 신임 · 관계 숫자 · 점수)은 보여 주지 않는다.
// 꼭지 · 도장 규칙은 core/month-report.ts 그대로. 여기서는 「건넨 사진이 첫 번째(제목)」가 되게 순서만 정한다.
import { Stamp as Seal } from './Stamp';
import { useEffect, useRef, useState } from 'preact/hooks';
import './monthreport.css';
import type { GameState, MonthReport, ReportPick, ReportWay, TopicKind } from '../core/model';
import { act, R } from '../game';
import { hasArt } from '../art';
import { REPORT_UI as U, repeatPicks, reportView, type TopicView } from '../core/month-report';
import { handOrder, shortLine, topicArt } from '../core/report-board';
import { depositStories, reviewScenes, teamKeys } from '../core/review';
import { firstPaid, offersFor } from '../core/personal-settlement';
import { IdolReveal } from './RevealFX';
import { reviewQueue } from './reveal-flow';
import { play } from './sfx';
import { depositArt } from './StoryArt';
import { portraitUrl } from './Face';
import { Desk, RUI, RT, Screen, at, fs, img, u } from './report-bits';
import { ReportSettle } from './ReportSettle';
import { ReportAttach } from './ReportAttach';
import { ReportCareer } from './ReportCareer';
import { ReportNews, ReportOffer } from './ReportNews';

type Run = (f: (s: GameState) => unknown) => void;
type Step = 'pick' | 'ask' | 'stamp' | 'settle' | 'news' | 'offer' | 'career';

/** 도장 뒤에 차례로 지나는 화면. 그달에 있는 것만. */
function after(s: GameState, rep: MonthReport): Step[] {
  const out: Step[] = [];
  const rows = rep.sheets ?? [];
  if (rows.length) out.push('settle');
  const news = rows.length && (depositStories(s, rep).length || reviewScenes(s, rep.month).some((x) => x.key !== 'paid' && !teamKeys.has(x.key))
    || rows.some((r) => (r.done && r.paid > 0 && firstPaid(s, rep, r.member)) || s.processed.includes(`review:longWait:${rep.month}:${r.member}`)));
  if (news) out.push('news');
  if (rows.length && offersFor(s, rep.month).length) out.push('offer');
  if (s.career?.review?.month === rep.month) out.push('career');
  return out;
}

export function MonthBook({ s, rep, run }: { s: GameState; rep: MonthReport; run: Run }) {
  const view = reportView(rep, R);
  const sub = view?.submitted ?? null;
  const [step, setStep] = useState<Step>(!view || sub ? 'stamp' : 'pick');
  const [picks, setPicks] = useState<ReportPick[]>([]);
  const [attach, setAttach] = useState(false);
  const [showTypes, setTypes] = useState(false);
  const rows = reviewQueue(rep);
  const close = () => run((x) => act.closeNotebook(x));
  useEffect(() => { play('page'); }, []);
  // 정산 화면 · 새 사원증 그림은 앞 화면(도장)이 떠 있는 동안 미리 받음: 늦게 와서 기둥이 빈 칸으로 보이지 않게
  const early = [...rows.flatMap((r) => [depositArt(r.member, 'paid'), depositArt(r.member, 'settle')]),
    s.career?.review?.month === rep.month ? RUI.card : undefined].filter((p): p is string => !!p).join('|');
  useEffect(() => { for (const p of early ? early.split('|') : []) { const im = new Image(); im.src = new URL(portraitUrl(p), document.baseURI).href; } }, [early]);

  const route = after(s, rep);
  const at0 = route.indexOf(step);
  const following = step === 'stamp' ? route[0] : at0 >= 0 ? route[at0 + 1] : undefined;
  const nextLabel = following ? RT.next : rows.length ? '유형 확인 후 닫기' : '노트북 닫기';
  const next = () => { play('tap'); if (following) setStep(following); else if (rows.length) setTypes(true); else close(); };
  // blocked: 아직 넘어갈 수 없을 때. 버튼은 흐리게 두고, 누르면 무엇이 남았는지 화면이 알려 줌
  const foot = (cls = 'rp-next', blocked?: () => void) => <div class={'rp-act mr-act ' + cls}>
    <button class="rp-btn primary wide" aria-disabled={blocked ? 'true' : undefined} title={blocked ? U.settleLocked : undefined} onClick={blocked ?? next}>{nextLabel}</button></div>;
  const chip = <button class="rp-btn rp-chip" onClick={() => { play('tap'); setAttach(true); }}><span>{U.attach}{rep.notes.length > 0 && <i aria-hidden="true" />}</span></button>;

  return (
    <div class="mbook mr rp" aria-label={U.title}>
      {showTypes && rows.length > 0 && <IdolReveal s={s} rows={rows} finish={close} />}
      {step === 'pick' && view && <Pick s={s} rep={rep} topics={view.topics} count={view.count} picks={picks} setPicks={setPicks}
        carry={view.carryHead} chip={chip} go={() => { play('page'); setStep('ask'); }} />}
      {step === 'ask' && view && <Ask s={s} rep={rep} topics={view.topics} picks={picks} back={() => setStep('pick')}
        hand={(kind) => { run((x) => { const r = act.submitReport(x, handOrder(picks, kind)); if (r.ok) play('moment'); return r; }); setStep('stamp'); }} />}
      {step === 'stamp' && <Stamp s={s} rep={rep} chip={chip}>{foot()}</Stamp>}
      {step === 'settle' && <ReportSettle s={s} rep={rep} run={run} chip={chip} foot={foot} />}
      {step === 'news' && <ReportNews s={s} rep={rep} next={next} label={nextLabel} />}
      {step === 'offer' && <ReportOffer s={s} rep={rep} run={run}>{foot('rp-bar')}</ReportOffer>}
      {step === 'career' && <ReportCareer s={s} run={run} next={next} label={nextLabel} />}
      {attach && <ReportAttach s={s} rep={rep} close={() => setAttach(false)} />}
    </div>
  );
}

// ── 사진 ──────────────────────────────────────────
const artOf = (s: GameState, rep: MonthReport, kind: TopicKind) => topicArt(s, rep, kind, rep.topics!.find((t) => t.kind === kind)!.tone, hasArt);
const toneOf = (rep: MonthReport, kind: TopicKind) => rep.topics!.find((t) => t.kind === kind)!.tone;
const photo = (src: string, pos: string) => ({ backgroundImage: `linear-gradient(transparent 38%,#120c24e8 88%),${img(src)}`, backgroundPosition: `center, ${pos}` });
/** 보고판 세 자리(시안 XA1x · XA2x). */
const SLOTS = [[54, 86, 268, 318], [338, 80, 196, 138], [341, 232, 196, 166]] as const;
const POOL_TILT = [5, -6, -4, 4, 6, -5];

interface PickProps {
  s: GameState; rep: MonthReport; topics: TopicView[]; count: number; picks: ReportPick[]; setPicks: (p: ReportPick[]) => void;
  carry: string | null; chip: preact.ComponentChildren; go: () => void;
}
const title = (rep: MonthReport) => (rep.month === 1 ? RT.titleFirst : RT.title.replace('{n}', String(rep.month)));

function Pick({ s, rep, topics, count, picks, setPicks, chip, go }: PickProps) {
  const full = picks.length >= count;
  const hasPrev = (s.reports ?? []).some((r) => r !== rep && r.submit);
  const [drag, setDrag] = useState<{ kind: TopicKind; dx: number; dy: number }>();
  const from = useRef<{ x: number; y: number; moved: boolean }>({ x: 0, y: 0, moved: false });
  const stage = useRef<HTMLDivElement>(null);
  const put = (kind: TopicKind) => { if (picks.length >= count || picks.some((p) => p.kind === kind)) return; play('tap'); setPicks([...picks, { kind, way: 'plain' }]); };
  const take = (kind: TopicKind) => { play('tap'); setPicks(picks.filter((p) => p.kind !== kind)); };
  const setWay = (kind: TopicKind, way: ReportWay) => setPicks(picks.map((p) => (p.kind === kind ? { ...p, way } : p)));
  const spins = (i: number) => !!picks[i] && topics.find((t) => t.kind === picks[i]!.kind)!.spinnable;
  // 포장할 수 있는 사진은 바로 아래에 고르개가 붙고, 그 아래 자리는 밀림
  const boxes = SLOTS.map((b) => [...b] as [number, number, number, number]);
  const ways: ([number, number] | null)[] = [null, null, null];
  if (spins(0)) { boxes[0]![3] = 272; ways[0] = [85, 364]; }
  if (spins(1)) { ways[1] = [337, 224]; boxes[2] = [343, 268, 196, 140]; }
  if (spins(2)) { const b = boxes[2]!; b[3] = spins(1) ? 116 : 126; ways[2] = [337, b[1] + b[3] + 8]; }
  const pool = topics.filter((t) => !picks.some((p) => p.kind === t.kind));
  const rowsN = Math.ceil(pool.length / 2);
  const ph = Math.min(176, (342 - (rowsN - 1) * 8) / Math.max(1, rowsN));
  const dropped = (x: number, y: number) => { const r = stage.current!.getBoundingClientRect(); return x >= r.left && x < r.left + r.width * (560 / 993) && y >= r.top && y < r.bottom; };

  return (
    <Screen cls="rp-pick mr-pick" label={U.pickHead!} bg={<Desk />}>
      <div ref={stage} class="rp-fill" />
      <div class="rp-board" style={at(34, 34, 520, 398, -1.6)} />
      <h2 class="rp-title" style={{ ...at(58, 44), fontSize: fs(23) }}>{title(rep)}</h2>
      <p class="rp-dots" style={at(384, 52)} aria-label={`${picks.length} / ${count}`}>{Array.from({ length: count }, (_, i) => <i key={i} class={i < picks.length ? 'on' : ''} />)}</p>
      <div style={{ ...at(452, 58, 76), height: 'max(calc(var(--u) * 44), 44px)', transform: 'translateY(-50%)' }} class="rp-place">{chip}</div>
      {Array.from({ length: count }, (_, i) => {
        const p = picks[i], [x, y, w, h] = boxes[i]!;
        if (!p) return <div key={'e' + i} class="rp-slot" style={at(x, y, w, h, -1.6)} />;
        const t = topics.find((v) => v.kind === p.kind)!, a = artOf(s, rep, p.kind), tone = toneOf(rep, p.kind);
        const text = p.way === 'spin' ? t.spinText : t.text;
        return <button key={p.kind} class={`rp-btn rp-photo placed mr-card-btn ${i ? 'small' : 'big'}`} aria-pressed="true" aria-label={`${t.name} ${text} 빼기`}
          style={{ ...at(x, y, w, h, -1.6), ...photo(a.src, a.pos) }} onClick={() => take(p.kind)}>
          <span class="rp-cap"><b>{t.name}</b><span>{i ? shortLine(text, tone, p.way === 'spin') : text}</span></span></button>;
      })}
      {ways.map((w, i) => w && <div key={'w' + picks[i]!.kind} class="rp-ways mr-ways" role="radiogroup" aria-label={U.wayHead} style={{ left: u(w[0] + 103), top: u(w[1]), height: u(38) }}>
        {(['plain', 'spin'] as const).map((v) => <button key={v} class={'rp-btn ' + (picks[i]!.way === v ? 'on' : '')} role="radio" aria-checked={picks[i]!.way === v} onClick={() => setWay(picks[i]!.kind, v)}>{U[v]}</button>)}
      </div>)}
      {pool.map((t, i) => {
        const a = artOf(s, rep, t.kind), d = drag?.kind === t.kind ? drag : null;
        const col = i % 2, row = Math.floor(i / 2);
        return <button key={t.kind} class={`rp-btn rp-photo pool mr-card-btn${d ? ' drag' : ''}`} aria-pressed="false" disabled={full}
          style={{ ...at(568 + col * 208, 22 + row * (ph + 8), 196, ph), ...photo(a.src, a.pos), transform: `translate(${d?.dx ?? 0}px,${d?.dy ?? 0}px) rotate(${POOL_TILT[i % 6]}deg)` }}
          onPointerDown={(e) => { if (full) return; from.current = { x: e.clientX, y: e.clientY, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            const dx = e.clientX - from.current.x, dy = e.clientY - from.current.y;
            if (!from.current.moved && Math.hypot(dx, dy) < 8) return;
            from.current.moved = true; setDrag({ kind: t.kind, dx, dy });
          }}
          onPointerUp={(e) => { if (from.current.moved && dropped(e.clientX, e.clientY)) put(t.kind); setDrag(undefined); }}
          onPointerCancel={() => setDrag(undefined)}
          onClick={(e) => { if (from.current.moved && e.detail) return; put(t.kind); }}>
          <span class="rp-cap"><b>{t.name}</b><span>{shortLine(t.text, toneOf(rep, t.kind))}</span></span></button>;
      })}
      {hasPrev && <div class="rp-place" style={at(590, 384, 140, 44)}><button class="rp-btn rp-ghost" onClick={() => { play('tap'); setPicks(repeatPicks(s, rep, R)); }}>{U.repeat}</button></div>}
      <div class="rp-act mr-act rp-place" style={at(752, 376, 214, 56)}>
        <button class="rp-btn primary wide" disabled={picks.length !== count} onClick={go}>{RT.go}<span class="rp-count">{picks.length} / {count}</span></button>
      </div>
    </Screen>
  );
}

// ── 대표의 질문(XB1x) ──────────────────────────────
const ceoSrc = (stamp?: 'ok' | 'hold' | 'no') => RUI.ceo[stamp ?? 'ask'];

function Ask({ s, rep, topics, picks, back, hand }: { s: GameState; rep: MonthReport; topics: TopicView[]; picks: ReportPick[]; back: () => void; hand: (k: TopicKind) => void }) {
  const [lit, setLit] = useState<TopicKind>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const give = (k: TopicKind) => { if (lit) return; setLit(k); play('tap'); timer.current = setTimeout(() => hand(k), 420); };
  return (
    <Screen cls="rp-ask" label={rep.ceo.question}
      bg={<div class="rp-office" style={{ backgroundImage: `linear-gradient(90deg,#120c24f2 0,#120c24b8 46%,#120c2459 75%,#120c2480),linear-gradient(#1a0f3a70,#120c24b0),${img(RUI.office)}` }} />}>
      <div class="rp-ceo" style={{ ...at(520, 10, 460, 449), backgroundImage: img(ceoSrc()) }} role="img" aria-label="대표" />
      <p class="rp-steps" style={at(42, 30)} aria-hidden="true"><i class="on" /><i /><i /></p>
      <div class="rp-place" style={{ ...at(236, 12, 130), height: "max(calc(var(--u) * 46), 44px)" }}><button class="rp-btn rp-ghost" disabled={!!lit} onClick={back}>{U.clear}</button></div>
      <h2 class="rp-q" style={{ ...at(40, 52, 520, 122), fontSize: fs(36) }}>{rep.ceo.question.split(/(?<=[?.!])\s+/).map((l) => <span key={l}>{l}</span>)}</h2>
      {picks.map((p, i) => {
        const t = topics.find((v) => v.kind === p.kind)!, a = artOf(s, rep, p.kind), tone = toneOf(rep, p.kind);
        const text = p.way === 'spin' ? t.spinText : t.text;
        return <button key={p.kind} class={`rp-btn rp-ans mr-card-btn${lit === p.kind ? ' on' : ''}${tone === 'bad' && p.way !== 'spin' ? ' bad' : ''}`} aria-pressed="false" disabled={!!lit}
          style={at(40, 182 + i * 88, 508, 76)} onClick={() => give(p.kind)}>
          <i style={{ backgroundImage: img(a.src), backgroundPosition: a.pos }} />
          <span class="rp-cap"><b>{t.name}</b><span>{shortLine(text, tone, p.way === 'spin')}</span></span></button>;
      })}
    </Screen>
  );
}

// ── 도장(XA2x) ────────────────────────────────────
function Stamp({ s, rep, chip, children }: { s: GameState; rep: MonthReport; chip: preact.ComponentChildren; children: preact.ComponentChildren }) {
  const view = reportView(rep, R);
  const sub = view?.submitted;
  return (
    <Screen cls={`rp-stampview st-${sub?.stamp ?? 'none'}`} label={(sub ? U.stamped : U.title)!} bg={<Desk />}>
      <div class="rp-board mr-sheet" style={at(34, 34, 520, 398, -1.6)} />
      <h2 class="rp-title" style={{ ...at(58, 44), fontSize: fs(23) }}>{title(rep)}</h2>
      <div style={{ ...at(452, 58, 76), height: 'max(calc(var(--u) * 44), 44px)', transform: 'translateY(-50%)' }} class="rp-place">{chip}</div>
      {sub?.lines.map((l, i) => {
        const [x, y, w, h] = SLOTS[i]!, a = artOf(s, rep, l.kind);
        return <article key={l.kind} class={`rp-photo placed ${i ? 'small' : 'big'}`} style={{ ...at(x, y, w, h, -1.6), ...photo(a.src, a.pos) }}>
          <span class="rp-cap"><b>{l.name}</b><span>{i ? shortLine(l.text, toneOf(rep, l.kind), l.way === 'spin') : l.text}</span></span></article>;
      })}
      {!sub && <ol class="rp-ceolines" style={at(58, 96, 470)}>{rep.ceo.lines.map((l) => <li key={l.key} style={{ fontSize: fs(19) }}><b>{l.title}</b> {l.text}</li>)}</ol>}
      {sub && <Seal kind={sub.stamp} class="mr-stamp" style={{ ...at(180, 92, 140, 140), fontSize: u(45) }} label={sub.stampLabel}>{sub.stampLabel}</Seal>}
      <div class="rp-ceo" style={{ ...at(586, 56, 403, 403), backgroundImage: img(ceoSrc(sub?.stamp)) }} role="img" aria-label="대표" />
      <div class="rp-memo mr-memo" style={{ left: u(560), bottom: 0, width: u(433), paddingLeft: u(40), paddingBottom: u(44) }} role="status">
        {view?.carryHead && <p class="rp-carry" style={{ fontSize: fs(17) }}>{view.carryHead}</p>}
        {sub ? <p style={{ fontSize: fs(33) }}>{sub.memo}</p>
          : <><p style={{ fontSize: fs(27) }}>{rep.ceo.question}</p><p style={{ fontSize: fs(19) }}>{rep.ceo.reply}</p></>}
      </div>
      {children}
    </Screen>
  );
}
