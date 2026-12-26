// 월말 「대표에게 보고」(DEC-217 · 새 모양 DEC-293): 손에 든 사진 세 장 → 대표의 질문 → 도장 → (정산서) → (정산 뒤 이야기 · 개인 활동) → (새 사원증).
// 월말 밤에 열리고, 닫아야 다음 날로 간다. 숨김 값(대표 성향 이름 · 신임 · 관계 숫자 · 점수)은 보여 주지 않는다.
// 꼭지 · 도장 규칙은 core/month-report.ts 그대로. 여기서는 「건넨 사진이 첫 번째(제목)」가 되게 순서만 정한다.
import { Stamp as Seal } from './Stamp';
import { useEffect, useRef, useState } from 'preact/hooks';
import './monthreport.css';
import REPORT from '../../data/month-report.json';
import type { GameState, MonthReport, ReportPick, ReportWay, TopicKind } from '../core/model';
import { act, R } from '../game';
import { REPORT_UI as U, repeatPicks, reportAudit, reportView, type TopicView } from '../core/month-report';
import { handOrder, shortLine } from '../core/report-board';
import { depositStories, reviewScenes, teamKeys } from '../core/review';
import { firstPaid } from '../core/personal-settlement';
import { IdolReveal } from './RevealFX';
import { reviewQueue } from './reveal-flow';
import { play } from './sfx';
import { halfFile } from './member-art';
import { portraitUrl } from './Face';
import { Ceo, RUI, Desk, Office, RT, Screen, at, fs, img, topicPic, u, useSmall } from './report-bits';
import { ReportSettle } from './ReportSettle';
import { ReportAttach } from './ReportAttach';
import { ReportCareer } from './ReportCareer';
import { ReportNews } from './ReportNews';

type Run = (f: (s: GameState) => unknown) => void;
const A = REPORT.audit;
type Step = 'pick' | 'ask' | 'stamp' | 'settle' | 'news' | 'career';

/** 도장 뒤에 차례로 지나는 화면. 그달에 있는 것만. */
function after(s: GameState, rep: MonthReport): Step[] {
  const out: Step[] = [];
  const rows = rep.sheets ?? [];
  if (rows.length) out.push('settle');
  const news = rows.length && (depositStories(s, rep).length || reviewScenes(s, rep.month).some((x) => x.key !== 'paid' && !teamKeys.has(x.key))
    || rows.some((r) => (r.done && r.paid > 0 && firstPaid(s, rep, r.member)) || s.processed.includes(`review:longWait:${rep.month}:${r.member}`)));
  if (news) out.push('news');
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
  const early = [...rows.map((r) => halfFile(r.member, 'base', 'A0')),
    s.career?.review?.month === rep.month ? RUI.card : undefined].filter((p): p is string => !!p).join('|');
  useEffect(() => { for (const p of early ? early.split('|') : []) { const im = new Image(); im.src = new URL(portraitUrl(p), document.baseURI).href; } }, [early]);

  const route = after(s, rep);
  const at0 = route.indexOf(step);
  const following = step === 'stamp' ? route[0] : at0 >= 0 ? route[at0 + 1] : undefined;
  const nextLabel = following ? RT.next : rows.length ? '유형 확인 후 닫기' : '노트북 닫기';
  const next = () => { play('tap'); if (following) setStep(following); else if (rows.length) setTypes(true); else close(); };
  // blocked: 아직 넘어갈 수 없을 때. 버튼은 흐리게 두고, 누르면 무엇이 남았는지 화면이 알려 줌
  const foot = (cls = 'rp-next', blocked?: () => void) => <div class={'rp-act mr-act ' + cls}>
    <button class="rp-btn rp-main primary wide" aria-disabled={blocked ? 'true' : undefined} title={blocked ? U.settleLocked : undefined} onClick={blocked ?? next}>{nextLabel}</button></div>;
  const chip = <button class="rp-btn rp-ghost rp-chip" onClick={() => { play('tap'); setAttach(true); }}><span>{U.attach}{rep.notes.length > 0 && <i aria-hidden="true" />}</span></button>;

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
      {step === 'career' && <ReportCareer s={s} run={run} next={next} label={nextLabel} />}
      {attach && <ReportAttach s={s} rep={rep} close={() => setAttach(false)} />}
    </div>
  );
}

// ── 사진 ──────────────────────────────────────────
const toneOf = (rep: MonthReport, kind: TopicKind) => rep.topics!.find((t) => t.kind === kind)!.tone;
const title = (rep: MonthReport) => (rep.month === 1 ? RT.titleFirst : RT.title.replace('{n}', String(rep.month)));

/** 사진 카드 속: 그림 + 아래 어둠 + 꼭지 이름 · 한 줄. */
function Card({ rep, kind, name, text }: { rep: MonthReport; kind: TopicKind; name: string; text?: string }) {
  const a = topicPic(kind, toneOf(rep, kind));
  return <>
    <i class="rp-pic" style={{ backgroundImage: img(a.src), backgroundPosition: a.pos }} />
    <span class="rp-cap"><b>{name}</b>{text && <span>{text}</span>}</span>
  </>;
}

interface PickProps {
  s: GameState; rep: MonthReport; topics: TopicView[]; count: number; picks: ReportPick[]; setPicks: (p: ReportPick[]) => void;
  carry: string | null; chip: preact.ComponentChildren; go: () => void;
}

/** 손에 든 사진(시안 a2): 이달 꼭지가 부채꼴로. 누르면 올라오고 다시 누르면 내려감. */
function Pick({ s, rep, topics, count, picks, setPicks, chip, go }: PickProps) {
  const small = useSmall();
  const full = picks.length >= count;
  const hasPrev = (s.reports ?? []).some((r) => r !== rep && r.submit);
  const toggle = (kind: TopicKind) => {
    if (picks.some((p) => p.kind === kind)) { play('tap'); setPicks(picks.filter((p) => p.kind !== kind)); return; }
    if (!full) { play('tap'); setPicks([...picks, { kind, way: 'plain' }]); }
  };
  const setWay = (kind: TopicKind, way: ReportWay) => setPicks(picks.map((p) => (p.kind === kind ? { ...p, way } : p)));
  const n = topics.length;
  const L = small ? { W: 720, w: 130, h: 218, step: 116, y: 94, up: 24, bend: 4, ways: 168 } : { W: 1040, w: 176, h: 232, step: 146, y: 122, up: 32, bend: 5, ways: 164 };
  const x0 = (L.W - ((n - 1) * L.step + L.w)) / 2;
  const spot = (i: number, on: boolean) => {
    const d = i - (n - 1) / 2;
    return { x: x0 + i * L.step, y: L.y - (on ? L.up : 0) + d * d * L.bend, r: d * 3.4 };
  };
  // 포장 고르기는 고른 사진 바로 아래. 이웃끼리 겹치면 옆으로 조금 밀어냄
  const ways = topics.flatMap((t, i) => {
    const p = picks.find((v) => v.kind === t.kind);
    if (!p || !t.spinnable) return [];
    const c = spot(i, true);
    return [{ p, x: c.x + L.w / 2 - Math.sin((c.r * Math.PI) / 180) * (L.h / 2), y: c.y + L.h + 2 }];
  });
  ways.forEach((w, k) => { if (k) w.x = Math.max(w.x, ways[k - 1]!.x + L.ways + 4); });
  for (let k = ways.length - 1; k >= 0; k--) ways[k]!.x = Math.min(ways[k]!.x, k === ways.length - 1 ? L.W - L.ways / 2 - 8 : ways[k + 1]!.x - L.ways - 4);

  return (
    <Screen cls="rp-pick mr-pick" label={U.pickHead!} bg={<Desk />}>
      <h2 class="rp-title" style={{ ...at(small ? 18 : 32, small ? 12 : 20), fontSize: fs(24) }}>{title(rep)}</h2>
      <p class="rp-lead" style={{ ...at(small ? 18 : 32, small ? 44 : 58), fontSize: fs(16) }}>{U.pickHead}</p>
      <div style={{ ...at(small ? 634 : 940, small ? 8 : 12, small ? 74 : 80, 44), height: 'max(calc(var(--u) * 44), 44px)' }} class="rp-place">{chip}</div>
      {topics.map((t, i) => {
        const p = picks.find((v) => v.kind === t.kind), c = spot(i, !!p);
        const text = p?.way === 'spin' ? t.spinText : t.text;
        return <button key={t.kind} class={`rp-btn rp-photo rp-hand mr-card-btn${p ? ' on' : ''}`} aria-pressed={!!p} disabled={!p && full} data-topic={t.kind}
          style={at(c.x, c.y, L.w, L.h, c.r)} onClick={() => toggle(t.kind)}>
          <Card rep={rep} kind={t.kind} name={t.name} text={shortLine(text, toneOf(rep, t.kind), p?.way === 'spin')} /></button>;
      })}
      {ways.map((w) => <div key={'w' + w.p.kind} class="rp-ways mr-ways" role="radiogroup" aria-label={U.wayHead} style={{ left: u(w.x), top: u(w.y), width: u(L.ways) }}>
        {(['plain', 'spin'] as const).map((v) => <button key={v} class={'rp-btn ' + (w.p.way === v ? 'on' : '')} role="radio" aria-checked={w.p.way === v} onClick={() => setWay(w.p.kind, v)}>{U[v]}</button>)}
      </div>)}
      {hasPrev && <div class="rp-place" style={{ ...at(small ? 12 : 28, small ? 360 : 418, small ? 120 : 140), height: 'max(calc(var(--u) * 44), 44px)' }}><button class="rp-btn rp-ghost" onClick={() => { play('tap'); setPicks(repeatPicks(s, rep, R)); }}>{U.repeat}</button></div>}
      <div class="rp-act mr-act rp-place" style={{ ...at(small ? 478 : 768, small ? 358 : 418, small ? 230 : 240), height: 'max(calc(var(--u) * 46), 44px)' }}>
        <button class="rp-btn rp-main primary wide" disabled={picks.length !== count} onClick={go}>{RT.go}<span class="rp-count">{picks.length} / {count}</span></button>
      </div>
    </Screen>
  );
}

// ── 대표의 질문(시안 b2) ────────────────────────────

/** 대표가 가운데 위, 고른 세 장이 손에. 한 장을 누르면 올라오고 「건네기」(위로 끌어도 건넴). */
function Ask({ s, rep, topics, picks, back, hand }: { s: GameState; rep: MonthReport; topics: TopicView[]; picks: ReportPick[]; back: () => void; hand: (k: TopicKind) => void }) {
  const small = useSmall();
  const [lit, setLit] = useState<TopicKind>();
  const [sent, setSent] = useState(false);
  const [drag, setDrag] = useState<{ kind: TopicKind; dx: number; dy: number }>();
  const from = useRef<{ x: number; y: number; moved: boolean }>({ x: 0, y: 0, moved: false });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  // 필요한 카드 = 그 카드를 빼면 대표가 받지 않는 것. 손에 없으면 같은 화면에서 알리고, 다시 고르거나 그대로 냄
  const missing = s.opening?.flow === 'fixed4' ? topics.filter((t) => !picks.some((p) => p.kind === t.kind)
    && !reportAudit(rep, topics.filter((o) => o.kind !== t.kind).map((o) => ({ kind: o.kind, way: 'plain' as const }))).ok) : [];
  const [warn, setWarn] = useState(0); // 알림을 띄운 때. 0 = 안 띄움
  const give = (k: TopicKind) => { if (sent) return; setLit(k);
    if (missing.length && (!warn || performance.now() - warn < 400)) { if (!warn) { play('tap'); setWarn(performance.now()); } return; }
    setSent(true); play('tap'); timer.current = setTimeout(() => hand(k), 420); };
  const L = small ? { ceo: [198, -10, 320], q: [16, 24, 206], w: 160, h: 180, step: 168, x0: 72, y: 214, up: 16 }
    : { ceo: [300, -14, 440], q: [32, 40, 300], w: 188, h: 204, step: 196, x0: 236, y: 264, up: 20 };
  const x0 = L.x0 + (3 - picks.length) * (L.step / 2);
  return (
    <Screen cls="rp-ask" label={rep.ceo.question} bg={<Office />}>
      <Ceo x={L.ceo[0]!} y={L.ceo[1]!} w={L.ceo[2]!} />
      <div class="mr-ask" style={at(L.q[0]!, L.q[1]!, L.q[2]!)}>
        <h2 class="rp-q" style={{ fontSize: fs(warn ? 20 : 26) }}>{rep.ceo.question}</h2>
        {warn > 0 && <p class="mr-need" role="status" data-need={missing.map((t) => t.kind).join(' ')} style={{ fontSize: fs(16) }}>{A.need.replace('{cards}', missing.map((t) => t.name).join(' + '))}</p>}
      </div>
      {picks.map((p, i) => {
        const t = topics.find((v) => v.kind === p.kind)!, tone = toneOf(rep, p.kind), on = lit === p.kind;
        const text = p.way === 'spin' ? t.spinText : t.text;
        const d = drag?.kind === p.kind ? drag : null;
        const tilt = (i - (picks.length - 1) / 2) * 5;
        return <button key={p.kind} class={`rp-btn rp-photo rp-ans${on ? ' on' : ''}${tone === 'bad' && p.way !== 'spin' ? ' bad' : ''}${d ? ' drag' : ''}`} aria-pressed={on} disabled={sent}
          style={{ ...at(x0 + i * L.step, L.y - (on ? L.up : 0), L.w, L.h), transform: `translate(${d?.dx ?? 0}px,${d?.dy ?? 0}px) rotate(${tilt}deg)` }}
          onPointerDown={(e) => { from.current = { x: e.clientX, y: e.clientY, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => {
            if (sent || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
            const dx = e.clientX - from.current.x, dy = e.clientY - from.current.y;
            if (!from.current.moved && Math.hypot(dx, dy) < 8) return;
            from.current.moved = true; setDrag({ kind: p.kind, dx, dy });
          }}
          onPointerUp={(e) => { if (from.current.moved && e.clientY - from.current.y < -60) give(p.kind); setDrag(undefined); }}
          onPointerCancel={() => setDrag(undefined)}
          onClick={(e) => { if (from.current.moved && e.detail) return; if (!sent) { play('tap'); setLit(p.kind); } }}>
          <Card rep={rep} kind={p.kind} name={t.name} text={shortLine(text, tone, p.way === 'spin')} /></button>;
      })}
      <div class="rp-place" style={{ ...(warn ? at(small ? 580 : 848, small ? 296 : 362, small ? 128 : 160) : at(small ? 592 : 20, small ? 10 : 418, small ? 116 : 130)), height: 'max(calc(var(--u) * 44), 44px)' }}><button class="rp-btn rp-ghost" disabled={sent} onClick={back}>{U.clear}</button></div>
      <div class="rp-act mr-act rp-place" style={{ ...at(small ? 580 : 848, small ? 350 : 416, small ? 128 : 160), height: 'max(calc(var(--u) * 48), 44px)' }}>
        <button class="rp-btn rp-main primary wide" disabled={!lit || sent} onClick={() => lit && give(lit)}>{warn ? RT.anyway : RT.give}</button>
      </div>
    </Screen>
  );
}

const total = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

/** 저장한 메모에서 금액 줄(「시작 …」)을 떼고, 부족액 문장은 다음 줄로 */
const memoLines = (memo: string) => {
  const head = memo.split(` ${A.sum.start} `)[0]!, at = head.indexOf(A.gap.split('{n}')[0]!.trim());
  return at > 0 ? [head.slice(0, at).trim(), head.slice(at)] : [head];
};

// ── 도장(시안 c2) ──────────────────────────────────
function Stamp({ s, rep, chip, children }: { s: GameState; rep: MonthReport; chip: preact.ComponentChildren; children: preact.ComponentChildren }) {
  const small = useSmall();
  const view = reportView(rep, R);
  const sub = view?.submitted;
  const L = small ? { ceo: [352, 0, 360], main: [96, 44, 220, 290], back: [[14, 104, 160, 214], [238, 104, 160, 214]], seal: [232, 42, 104], say: [412, 212, 296] }
    : { ceo: [520, 16, 500], main: [140, 46, 300, 360], back: [[30, 130, 220, 270], [330, 130, 220, 270]], seal: [330, 64, 150], say: [590, 262, 418] };
  return (
    <Screen cls={`rp-stampview st-${sub?.stamp ?? 'none'}`} label={(sub ? U.stamped : U.title)!} bg={<Office />}>
      <Ceo x={L.ceo[0]!} y={L.ceo[1]!} w={L.ceo[2]!} />
      {sub?.lines.slice(1).map((l, i) => {
        const [x, y, w, h] = L.back[i]!;
        return <article key={l.kind} class="rp-photo small" style={at(x!, y!, w!, h!, i ? 8 : -8)}><Card rep={rep} kind={l.kind} name={l.name} /></article>;
      })}
      {sub?.lines.slice(0, 1).map((l) => <article key={l.kind} class="rp-photo big placed" style={at(L.main[0]!, L.main[1]!, L.main[2]!, L.main[3]!, -1.5)}>
        <Card rep={rep} kind={l.kind} name={l.name} text={l.text} /></article>)}
      {!sub && <ol class="rp-ceolines" style={at(32, 72, small ? 360 : 470)}>{rep.ceo.lines.map((l) => <li key={l.key} style={{ fontSize: fs(18) }}><b>{l.title}</b> {l.text}</li>)}</ol>}
      {sub && <Seal kind={sub.stamp} class="mr-stamp" style={{ ...at(L.seal[0]!, L.seal[1]!, L.seal[2]!, L.seal[2]!), fontSize: u(L.seal[2]! * 0.28) }} label={sub.stampLabel}>{sub.stampLabel}</Seal>}
      <div class={'rp-memo mr-memo' + (sub && s.opening?.flow === 'fixed4' ? ' mr-has-sum' : '')} style={{ left: u(L.say[0]!), bottom: u(small ? 62 : 74), width: u(L.say[2]!), maxHeight: u(small ? 250 : 280) }} role="status">
        {view?.carryHead && <p class="rp-carry" style={{ fontSize: fs(17) }}>{view.carryHead}</p>}
        {sub ? s.opening?.flow === 'fixed4' ? <>
          {/* 저장한 메모 끝의 금액 줄은 아래 표로 보임 */}
          {memoLines(sub.memo).map((t) => <p key={t} style={{ fontSize: fs(16) }}>{t}</p>)}
          <table class="mr-sum" style={{ fontSize: fs(14) }}><tbody>{([['start', rep.book.start], ['in', total(rep.book.in)], ['out', total(rep.book.out)], ['end', rep.book.end]] as const)
            .map(([k, n]) => <tr key={k}><th scope="row">{A.sum[k]}</th><td>{n.toLocaleString('ko-KR')}{A.sum.unit}</td></tr>)}</tbody></table>
        </> : <p style={{ overflowWrap: 'anywhere', fontSize: fs(small ? 20 : 26) }}>{sub.memo}</p>
          : <><p style={{ fontSize: fs(22) }}>{rep.ceo.question}</p><p style={{ fontSize: fs(17) }}>{rep.ceo.reply}</p></>}
      </div>
      <div class="rp-place" style={{ ...at(12, 8, 80), height: 'max(calc(var(--u) * 44), 44px)' }}>{chip}</div>
      {children}
    </Screen>
  );
}
