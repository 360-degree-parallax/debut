import { earn } from './exchange';
// 월말 결재 보고서(DEC-137). 이달 일 중 꼭지 후보를 만들고, 플레이어가 3개를 골라(첫 꼭지 = 제목) 「있는 그대로 / 좋게 포장」으로 올린다.
// 대표 답은 도장 + 붉은 펜 메모 한 줄. 포장은 바로 점수가 오르지만 다음 달 월말에 들통날 수 있다(확률 · 신임 변화는 숨김).
// 값은 config/rules.json notebook.reportPick · reportScore · reportSpin(가안), 글은 data/month-report.json(Codex).
// 엔진: 화면 · 브라우저 API 없음. 난수는 시드 해시(checkFuses와 같은 방식) → 다른 뽑기 순서를 바꾸지 않음.
import dataJson from '../../data/month-report.json';
import NB from '../../data/notebook.json';
import type { Rules } from './config';
import { applyEvent } from './events';
import { note } from './story-mark';
import type { IdolChange } from './idol';
import type {
  GameState, Ledger, MonthReport, ReportLine, ReportPick, ReportStamp, ReportWay, TopicCand, TopicKind, TopicTone,
} from './model';
import { hashStr } from './rng';

type TopicText = { name: string; good: string; flat: string; bad: string; spin: string };
const D = dataJson as unknown as {
  ui: Record<string, string>;
  stamp: Record<ReportStamp, string>;
  carryHead: string;
  topics: Record<TopicKind, TopicText>;
  memo: Record<ReportStamp | 'found', string[]>;
};
export const REPORT_UI = D.ui;

/** 꼭지 종류. 늘 있는 것(money · practice · member · fan)과 이달에 일이 있을 때만 생기는 것. */
export const TOPIC_KINDS: TopicKind[] = ['money', 'practice', 'member', 'fan', 'incident', 'activity', 'goal', 'growth'];

const pick = <T>(list: T[], key: string): T => list[hashStr(key) % list.length]!;
const isDebuted = (st: GameState) => typeof st.company.debutDay === 'number' && st.day >= st.company.debutDay;
const toneOf = (score: number): TopicTone => (score > 0 ? 'good' : score < 0 ? 'bad' : 'flat');

/** 이달 꼭지 후보를 만든다(월말 보고서를 만들 때 한 번). 후보는 최대 candidatesMax개, 늘 있는 것이 먼저 빠지지 않게 일 있는 것을 먼저 채움. */
export function buildTopics(st: GameState, R: Rules, rep: MonthReport, L: Ledger, changes: IdolChange[]): TopicCand[] {
  const from = L.from;
  const lines = rep.ceo.lines;
  const line = (k: ReportLine['key']) => lines.find((l) => l.key === k);
  const mk = (kind: TopicKind, tone: TopicTone, fact: string | null = null): TopicCand => ({ kind, tone, spinnable: tone !== 'good', fact });
  const found: TopicCand[] = [];
  // 일 있는 것
  const inc = st.incidents.filter((i) => i.day >= from && i.day <= rep.day && (i.status === 'done' || i.status === 'expired'));
  if (inc.length) found.push(mk('incident', inc.some((i) => i.status === 'expired') ? 'bad' : 'flat'));
  const ranks = (st.activity?.ranks ?? []).filter((r) => r.day >= from && r.day <= rep.day);
  if (ranks.length) {
    const best = ranks.reduce((a, r) => (r.rank < a.rank ? r : a));
    found.push(mk('activity', best.win || best.nominee ? 'good' : best.rank > Math.ceil(best.teams / 2) ? 'bad' : 'flat'));
  }
  // 지금 장부에 없는 옛 목표 id는 무시(DEC-382)
  if (Object.entries(st.goals ?? {}).some(([id, d]) => d >= from && NB.goals.some((g) => g.id === id))) found.push(mk('goal', 'good'));
  if (changes.some((c) => JSON.stringify(c.before) !== JSON.stringify(c.after))) found.push(mk('growth', 'good'));
  // 늘 있는 것
  const always: TopicCand[] = [];
  const m = line('money'), p = line('people'), f = line('face');
  always.push(mk('money', toneOf(m?.score ?? 0), m?.text ?? null));
  always.push(mk('practice', (L.out['레슨'] ?? 0) > 0 ? 'good' : 'flat'));
  const sick = inc.filter(i=>i.id==='sick').length;
  const absences = inc.filter(i=>i.id==='skip_practice').length;
  const events = [sick && '몸이 안 좋다는 연락 '+sick+'건', absences && '연습 불참 관련 메일 '+absences+'건'].filter(Boolean);
  always.push(mk('member', toneOf(p?.score ?? 0),events.length ? events.join(' · ') : null));
  if (isDebuted(st)) always.push(mk('fan', toneOf(f?.score ?? 0), f?.text ?? null));
  const max = R.notebook.reportPick.candidatesMax;
  const pool=[...found,...always]
  if(st.opening?.flow==='fixed4'){
    if(!pool.some(t=>t.kind==='goal'))pool.push(mk('goal','flat',(dataJson as {audit:{goal:string}}).audit.goal))
    pool.sort((a,b)=>Number(['money','goal','practice','member','growth'].includes(b.kind))-Number(['money','goal','practice','member','growth'].includes(a.kind)))
  }
  const take = pool.slice(0, max);
  return take.sort((a, b) => TOPIC_KINDS.indexOf(a.kind) - TOPIC_KINDS.indexOf(b.kind));
}

/** 지난달에 올린 포장이 들통났나. 월말마다 꼭지마다 foundPct% — 시드 해시로 정함. 들통나면 신임이 깎임. */
export function checkSpinFound(st: GameState, R: Rules, month: number): TopicKind[] {
  const prev = [...(st.reports ?? [])].reverse().find((r) => r.submit && !r.submit.checked);
  if (!prev?.submit) return [];
  prev.submit.checked = true;
  const S = R.notebook.reportSpin;
  const out: TopicKind[] = [];
  for (const pk of prev.submit.picks) {
    if (pk.way !== 'spin') continue;
    if (hashStr(`spin:${prev.day}:${pk.kind}:${st.rng}`) % 100 < S.foundPct) out.push(pk.kind);
  }
  if (out.length) applyEvent(st, { id: `m${month}:spinfound`, day: st.day, minute: st.minute, kind: 'ceo_report', deltas: [{ kind: 'company', key: 'trust', by: S.foundTrust * out.length }], contacts: [], memories: [] }, R);
  return out;
}

export type SubmitResult = { ok: true; stamp: ReportStamp } | { ok: false; error: string };

/** 고른 꼭지를 올린다. 정확히 count개 · 서로 다른 후보 · 포장은 포장할 수 있는 꼭지만. auto = 안 올리고 닫음. */
export function submitReport(st: GameState, R: Rules, picks: ReportPick[], auto = false): SubmitResult {
  const rep = st.reports?.find((r) => !r.closed);
  if (!rep?.topics) return { ok: false, error: 'no-report' };
  if (rep.submit) return { ok: false, error: 'already' };
  const P = R.notebook.reportPick, S = R.notebook.reportSpin, C = R.notebook.reportScore;
  if (picks.length !== P.count) return { ok: false, error: 'count' };
  if (new Set(picks.map((x) => x.kind)).size !== picks.length) return { ok: false, error: 'dup' };
  let total = 0, spun = 0;
  for (let i = 0; i < picks.length; i++) {
    const pk = picks[i]!;
    const cand = rep.topics.find((t) => t.kind === pk.kind);
    if (!cand) return { ok: false, error: 'unknown' };
    if (pk.way === 'spin' && !cand.spinnable) return { ok: false, error: 'spin' };
    const w = P.positionWeight[i] ?? 1;
    total += w * (C.tone[cand.tone] + (pk.way === 'spin' ? S.bonus : 0));
    if (pk.way === 'spin') spun++;
  }
  const found = rep.carry?.found.length ? rep.carry.found : [];
  let stamp: ReportStamp = total >= C.stampOk ? 'ok' : total <= C.stampNo ? 'no' : 'hold';
  if (found.length && S.foundCapHold && stamp === 'ok') stamp = 'hold';
  let memo = pick(found.length ? D.memo.found : D.memo[stamp], `memo:${rep.month}:${rep.day}:${stamp}:${found.length}`);
  if(st.opening?.flow==='fixed4'){
    const audit=reportAudit(rep,picks)
    stamp=audit.ok?'ok':'no'
    memo=audit.text
  }
  if (spun && S.nowTrust) applyEvent(st, { id: `m${rep.month}:spinnow`, day: st.day, minute: st.minute, kind: 'ceo_report', deltas: [{ kind: 'company', key: 'trust', by: S.nowTrust * spun }], contacts: [], memories: [] }, R);
  if (!auto) earn(st,'ceo','work');
  rep.submit = { picks: picks.map((x) => ({ kind: x.kind, way: x.way })), stamp, memo };
  if (!auto) for (const way of new Set(picks.map((x) => x.way))) note(st, R, 'MONTH/report', way, 'way');
  note(st, R, 'MONTH/report');
  return { ok: true, stamp };
}

/** 기본 꼭지(안 올리고 닫을 때 · 「지난달처럼」을 채울 때): 후보 순서대로 있는 그대로. */
function fillPicks(rep: MonthReport, R: Rules, base: ReportPick[]): ReportPick[] {
  const n = R.notebook.reportPick.count;
  const out = base.slice(0, n);
  for (const t of rep.topics ?? []) { if (out.length >= n) break; if (!out.some((x) => x.kind === t.kind)) out.push({ kind: t.kind, way: 'plain' }); }
  return out;
}
export const defaultPicks = (rep: MonthReport, R: Rules): ReportPick[] => fillPicks(rep, R, []);

/** 「지난달처럼」: 지난달에 올린 종류 · 방식을 이번 후보에서 되도록 그대로. 없는 꼭지는 빠지고 남은 자리는 기본으로. */
export function repeatPicks(st: GameState, rep: MonthReport, R: Rules): ReportPick[] {
  const prev = [...(st.reports ?? [])].reverse().find((r) => r !== rep && r.submit);
  const now = rep.topics ?? [];
  const base = (prev?.submit?.picks ?? [])
    .filter((x) => now.some((t) => t.kind === x.kind))
    .map((x) => ({ kind: x.kind, way: (x.way === 'spin' && !now.find((t) => t.kind === x.kind)!.spinnable ? 'plain' : x.way) as ReportWay }));
  return fillPicks(rep, R, base);
}

/** 못 올리고 닫은 달: 기본 꼭지로 올림(주간 모드 · 개발 도구). 도장은 찍힘. */
export function autoSubmit(st: GameState, R: Rules): void {
  const rep = st.reports?.find((r) => !r.closed);
  if (rep?.topics && !rep.submit) submitReport(st, R, defaultPicks(rep, R), true);
}

// ── 화면용(숨김 값 없음) ───────────────────────────
export interface TopicView { kind: TopicKind; name: string; text: string; spinText: string; spinnable: boolean; fact: string | null }
export interface ReportView {
  topics: TopicView[];
  count: number;
  carryHead: string | null; // 지난달 포장이 들통났을 때만
  submitted: null | { stamp: ReportStamp; stampLabel: string; memo: string; lines: { kind: TopicKind; name: string; text: string; way: ReportWay }[] };
}
const textOf = (c: TopicCand, way: ReportWay) => (way === 'spin' && c.spinnable ? D.topics[c.kind].spin : c.kind==='member' && c.fact ? c.fact : D.topics[c.kind][c.tone]);

export function reportView(rep: MonthReport, R: Rules): ReportView | null {
  if (!rep.topics) return null;
  const topics = rep.topics.map((c) => ({ kind: c.kind, name: D.topics[c.kind].name, text: textOf(c, 'plain'), spinText: textOf(c, 'spin'), spinnable: c.spinnable, fact: c.fact }));
  const sub = rep.submit;
  return {
    topics, count: R.notebook.reportPick.count,
    carryHead: rep.carry?.found.length ? D.carryHead : null,
    submitted: sub ? {
      stamp: sub.stamp, stampLabel: D.stamp[sub.stamp], memo: sub.memo,
      lines: sub.picks.map((pk) => { const c = rep.topics!.find((t) => t.kind === pk.kind)!; return { kind: pk.kind, name: D.topics[pk.kind].name, text: textOf(c, pk.way), way: pk.way }; }),
    } : null,
  };
}

export function reportAudit(rep:MonthReport,picks:ReportPick[]){
 const q=rep.ceo.question
 const kind:TopicKind=/돈|얼마|잔액|예산|수입|비용/.test(q)?'money':/몸|멤버|아이들|애들/.test(q)?'member':/목표|계획|일정/.test(q)?'goal':'growth'
 const need=rep.topics?.some(t=>t.kind===kind)?kind:rep.topics?.some(t=>t.kind==='practice')?'practice':rep.topics?.[0]?.kind
 const sum=(o:Record<string,number>)=>Object.values(o).reduce((a,b)=>a+b,0)
 const out=sum(rep.book.out),income=sum(rep.book.in),left=rep.book.end
 const gap=Math.max(0,Math.ceil(out*7/Math.max(1,rep.book.days))-left)
 const missing=[...new Set([need,...(gap?['money','goal'] as const:[])])].filter((k):k is TopicKind=>!!k&&!!rep.topics?.some(t=>t.kind===k)&&!picks.some(p=>p.kind===k))
 const ok=missing.length===0
 const A=dataJson.audit,won=(n:number)=>n.toLocaleString()
 // 화면(MonthBook)은 「 시작 」 앞까지를 메모로, 뒤 금액은 표로 보임
 const text=(ok?A.ok:A.need.replace('{cards}',missing.map(k=>A.names[k]).join(' + ')))+(gap?A.gap.replace('{n}',won(gap)):'')+' '+([['start',rep.book.start],['in',income],['out',out],['end',left]] as const).map(([k,n])=>`${A.sum[k]} ${won(n)}`).join(' / ')+A.sum.unit
 return {ok,text}
}
