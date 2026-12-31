import { SALE, firstDeposit } from './six-stories';
import {dailyCosts} from './fixed-cost';
import { crowdGain } from './crowd';
import { monthSnapshot } from './career-history';
import { issueOffers, completeAssignment, preparationOf, postProject, projectsFor, firstPaid, lessonFees } from './personal-settlement';
import { recordReview, personalChat } from './review';
// 월말 노트북(con-05-opening §4). 월말(아이돌 유형 판정과 같은 날)에 보고서를 만들어 st.reports에 쌓는다.
// 탭: 회사 장부 · 정산서(데뷔 뒤) · 대표 보고 · 이달의 아이돌 · 목표 장부.
// 숨김: 대표 성향 이름 · 관계 숫자 · 기질 · 포텐은 글에 넣지 않는다. 성향은 대표의 첫 질문으로만 드러남(manager-company §15-1).
// 숫자는 config/rules.json notebook(가안), 글 · 분류 · 목표는 data/notebook.json(가안).
import nbJson from '../../data/notebook.json';
import tasksJson from '../../data/tasks.json';
import type { Rules } from './config';
import { buildEvent, type Effects } from './effects';
import { noteBreakdown, runCompanyMonth } from './company';
import { applyEvent, type Delta } from './events';
import { note } from './story-mark';
import { observationLine, type IdolChange } from './idol';
import { ensureLedger, freshLedger, revenueOf, sumOf, won } from './ledger';
import { skillLevel } from './manager';
import { trainFeeMult } from './pressure-state';
import type {
  CeoStyle, Deduction, GameState, MonthReport, ReportLine, ReportLineKey, SettleSheet, SettleTrack,
} from './model';
import { autoSubmit, buildTopics, checkSpinFound } from './month-report';
import { hashStr } from './rng';
import { render } from '../text/josa';

export type GoalKind = 'debut' | 'incident' | 'black' | 'stat' | 'plusStreak' | 'noBreakdown' | 'tier' | 'activity' | 'none';
export interface GoalDef { id: string; label: string; kind: GoalKind; phase: 'pre' | 'post'; tier?: string }
const NB = nbJson as unknown as {
  goals: GoalDef[];
  ceoQuestion: Record<CeoStyle, string[]>;
  ceoReply: Record<'up' | 'flat' | 'down', string[]>;
  lineTitle: Record<ReportLineKey, string>;
  react: Record<'minus' | 'longMinus' | 'firstBlack' | 'blackChat' | 'fixed' | 'covered' | 'found', string>;
};
export const CEO_STYLES: CeoStyle[] = ['실리', '인정', '명분'];
/** 성향 → 맨 먼저 보는 줄(§15-1). */
const MAIN_LINE: Record<CeoStyle, ReportLineKey> = { 실리: 'money', 인정: 'people', 명분: 'face' };
const TRAIN = new Set((tasksJson as unknown as { tasks: { id: string; area: string }[] }).tasks.filter((t) => t.area === '실력').map((t) => t.id));

const pick = <T>(list: T[], key: string): T => list[hashStr(key) % list.length]!;
const nameOf = (st: GameState, id: string) => st.members.find((m) => m.id === id)?.name ?? '';
const say = (tpl: string, name: string) => render(tpl, { 이름: name }) ?? tpl.replace(/\{[^}]*\}/g, '');
const isStyle = (x: string): x is CeoStyle => (CEO_STYLES as string[]).includes(x);
export const ceoStyleOf = (st: GameState): CeoStyle => (isStyle(st.company.ceoStyle) ? st.company.ceoStyle : '실리');

/** 새 게임 때 대표 성향(숨김). 난수 상태(st.rng)를 쓰지 않고 시드 해시로 → 다른 뽑기 순서가 바뀌지 않음. */
export function seedCeoStyle(seed: number): CeoStyle {
  return CEO_STYLES[hashStr(`ceo:${seed}`) % CEO_STYLES.length]!;
}

/** §15-1: 신임 변화 = 성향 줄 × main + 다른 두 줄 × other. */
export function ceoTrustChange(style: CeoStyle, scores: Partial<Record<ReportLineKey, number>>, R: Rules): number {
  const W = R.notebook.ceoWeights;
  let t = 0;
  for (const k of ['money', 'people', 'face'] as const) t += (scores[k] ?? 0) * (k === MAIN_LINE[style] ? W.main : W.other);
  return Math.round(t * 10) / 10;
}

export const isDebuted = (st: GameState) => typeof st.company.debutDay === 'number' && st.day >= st.company.debutDay;
export const openReport = (st: GameState): MonthReport | undefined => st.reports?.find((r) => !r.closed);

function ensureSettle(st: GameState, id: string): SettleTrack {
  st.settle ??= {};
  return (st.settle[id] ??= { pnl: 0, months: 0, minus: 0, black: false, fuse: 0 });
}

function apply(st: GameState, id: string, kind: string, deltas: Delta[], R: Rules) {
  applyEvent(st, { id, day: st.day, minute: st.minute, kind, deltas, contacts: [], memories: [] }, R);
}
function applyEff(st: GameState, id: string, kind: string, eff: Effects, members: string[], R: Rules) {
  applyEvent(st, buildEvent(st, { id, day: st.day, minute: st.minute, kind }, eff, { members, scale: 1 }, R), R);
}

// ── 매일 밤: 고정비 · 레슨 ─────────────────────────
/** 그날 연습 업무를 한 멤버(활동기 업무 기록에서). */
function trainedToday(st: GameState): string[] {
  const out = new Set<string>();
  const pre = `d${st.day}:`;
  for (const p of st.processed) {
    if (!p.startsWith(pre)) continue;
    const [, taskAppr, members] = p.split(':');
    const task = taskAppr?.split('.')[0];
    if (task && TRAIN.has(task) && members) for (const id of members.split('+')) if (id) out.add(id);
  }
  return [...out];
}

/** endDay가 날짜를 넘기기 전에 부름. 체급 고정비(§15-4) + 레슨. */
export function chargeDaily(st: GameState, R: Rules): void {
  completeAssignment(st);
  ensureLedger(st);
  const N = R.notebook;
  const deltas: Delta[] = [];
  const cuts = st.ops?.cuts ?? {}; // 구조조정(company.ts)
  for (const [cat, v0] of Object.entries(dailyCosts(st,R))) {
    const v = Math.round(v0 * (cuts[cat] ?? 1));
    if (v) deltas.push({ kind: 'company', key: 'balance', by: -v, cat });
  }
  const trained = trainedToday(st);
  const fee = N.lessonPerMemberDay * trainFeeMult(st, R);
  const lessons = trained.length * fee;
  if (lessons && !st.processed.includes(`fx${st.day}`)) {
    st.processed.push(`lessonFee:${st.day}:${fee}:${trained.join('+')}`);
  } // DEC-128: 마이너스가 길면 연습실 비용 ↑
  if (lessons) deltas.push({ kind: 'company', key: 'balance', by: -lessons, cat: '레슨' });
  if (deltas.length) apply(st, `fx${st.day}`, 'fixed_cost', deltas, R);
  if (isDebuted(st)) noteBreakdown(st, R); // 목표 「아무도 무너지지 않기」
}

// ── 정산서(§15-2) ──────────────────────────────────
function sheetResult(s: SettleSheet): number {
  return s.share - s.deductions.filter((d) => !d.fixed).reduce((a, d) => a + d.amount, 0) - s.carried;
}

function buildSheets(st: GameState, R: Rules, month: number, L: NonNullable<GameState['ledger']>): SettleSheet[] {
  const N = R.notebook, D = N.deductions;
  const n = Math.max(1, st.members.length);
  const jobs = projectsFor(st, month).filter(j=>{
    const ad=st.four?.ad;
    return !ad || ad.month!==month-1 || ad.extra!==j.extra || ad.status==='pending' ||
      st.processed.includes('personal:work:'+ad.shoot);
  });
  const sale = L.in[SALE] ?? 0;
  const revenue = revenueOf(L) - sale - jobs.reduce((sum,j)=>sum+j.fee,0);
  const fees = lessonFees(st,L.from,L.out['레슨'] ?? 0);
  const neg = skillLevel(st, 'negotiate', R);
  return st.members.map((m) => {
    const T = ensureSettle(st, m.id);
    const items: Deduction[] = [];
    const add = (id: string, label: string, amount: number, suspect = false, need = 0) => {
      const a = Math.round(amount);
      if (a > 0) items.push({ id, label, amount: a, suspect, flagged: suspect && neg >= need, fixed: false });
    };
    if (T.months === 0) add('album', '데뷔 앨범 제작비', D.debutAlbum);
    const prep = preparationOf(m.id);
    if (!T.months && prep) add('preparation', prep.label, prep.amount);
    const solo = jobs.filter(j=>j.member===m.id);
    for(const j of solo) add(j.extra?'project_extra':'project',j.expense,j.cost);
    add('lesson', '개인 레슨', (fees.get(m.id) ?? 0) * D.lessonShare);
    add('dorm', '숙소', ((L.out['숙소'] ?? 0) / n) * D.dormShare);
    add('costume', '의상', D.costume);
    for (const x of N.suspects) add(`s_${x.id}`, x.label, x.amount, true, x.need);
    const s: SettleSheet = {
      member: m.id, revenue, share: Math.round((revenue / n + (m.id === 'T02' ? sale : 0)) * N.split.member) + solo.reduce((sum,j)=>sum+Math.round(j.fee*N.split.member),0), deductions: items,
      carried: Math.max(0, -T.pnl), result: 0, paid: 0, choice: null, done: false, notes: [],
    };
    s.result = sheetResult(s);
    return s;
  });
}

/** 정산서를 마감: 흑자면 입금(잔고 −), 마이너스면 다음 달로. 멤버 반응. */
function finalizeSheet(st: GameState, rep: MonthReport, s: SettleSheet, R: Rules): void {
  if (s.done) return;
  const X = R.notebook.settleReact;
  const T = ensureSettle(st, s.member);
  const nm = nameOf(st, s.member);
  const id = `m${rep.month}:settle:${s.member}`;
  s.result = sheetResult(s);
  T.months += 1;
  if (s.result > 0) {
    s.paid = s.result;
    T.pnl = 0;
    T.minus = 0;
    apply(st, `${id}:pay`, 'settle_pay', [{ kind: 'company', key: 'balance', by: -s.paid, cat: '정산 입금' }], R);
    if (!T.black) {
      T.black = true;
      applyEff(st, `${id}:black`, 'settle_black', { 'm.loyal': X.firstBlackLoyal }, [s.member], R);
      s.notes.push(say(NB.react.firstBlack, nm));
      const chat = personalChat(s.member);
      if (chat) st.inbox.push({id:id+':dm',day:st.day,minute:st.minute,channel:'dm',
        from:s.member,to:'manager',text:chat,read:false});
    }
  } else {
    T.pnl = s.result;
    if (s.result < 0) {
      T.minus += 1;
      applyEff(st, `${id}:minus`, 'settle_minus', { 'm.motivation': X.minusMotivation }, [s.member], R);
      s.notes.push(say(NB.react.minus, nm));
      if (!T.black && T.minus === X.longMinusMonths + 1) st.processed.push(`review:longWait:${rep.month}:${s.member}`);
      if (T.minus > X.longMinusMonths) {
        // 기억은 멤버당 한 번(같은 event id) · 로열 −는 그 뒤로도 달마다
        applyEff(st, `${id}:long`, 'settle_long_minus', { 'm.loyal': X.longMinusLoyal }, [s.member], R);
        applyEff(st, `settle-minus:${s.member}`, 'settle_long_minus', { 'cmem:정산_마이너스:2:u': 1 }, [s.member], R);
        s.notes.push(say(NB.react.longMinus, nm));
      }
    }
  }
  s.done = true;
}

// 같은 달에 받은 사람끼리는 먼저 누른 쪽에 불이익이 생기지 않게 전원 확정 뒤 비교한다.
function finishReview(st: GameState, rep: MonthReport, R: Rules) {
  recordReview(st,rep);
  const rows = rep.sheets;
  if (!rows?.length || rows.some(r=>!r.done)) return;
  const newcomers = rows.filter(r=>firstPaid(st,rep,r.member));
  const waiting = rows.filter(r=>!st.settle?.[r.member]?.black);
  if (newcomers.length===1 && waiting.length===rows.length-1) {
    const id = newcomers[0]!.member;
    for (const other of waiting) applyEff(st,`m${rep.month}:settle:${id}:solo:${other.member}`,
      'settle_solo',{'pair.crack':R.notebook.settleReact.soloBlackCrack,'pmem:혼자_흑자:2':1},[id,other.member],R);
  }
  if (newcomers.length && !waiting.length) {
    const id = `m${rep.month}:settle:team`;
    if (!st.inbox.some(m=>m.id===id)) st.inbox.push({id,day:st.day,minute:st.minute,channel:'group',
      from:newcomers[0]!.member,to:'group',text:'우리 이제 다 첫 정산 받았네. 오늘 저녁 다 같이 먹자!',read:false});
  }
}

/** 바로잡기 · 덮기. 의심 항목이 보이는(표시된) 정산서만 고를 수 있음. auto = 답하지 않고 닫음. */
export function chooseSettle(st: GameState, member: string, choice: 'fix' | 'cover', R: Rules, auto = false): boolean {
  const rep = openReport(st);
  const s = rep?.sheets?.find((x) => x.member === member);
  if (!rep || !s || s.done) return false;
  const flagged = s.deductions.filter((d) => d.flagged && !d.fixed);
  if (flagged.length === 0) return false;
  const nm = nameOf(st, member);
  const id = `m${rep.month}:settle:${member}`;
  if (choice === 'fix') {
    const amount = flagged.reduce((a, d) => a + d.amount, 0);
    for (const d of flagged) d.fixed = true;
    // 돈 −1 · 사람 +1 · 체면 0 → 대표 성향대로(§15-2 3번)
    const trust = ceoTrustChange(ceoStyleOf(st), { money: -1, people: 1, face: 0 }, R);
    const deltas: Delta[] = [{ kind: 'company', key: 'balance', by: -amount, cat: '정산 바로잡기' }, { kind: 'loyal', member, by: R.notebook.settleReact.fixLoyal }];
    if (trust) deltas.push({ kind: 'company', key: 'trust', by: trust });
    apply(st, `${id}:fix`, 'settle_fix', deltas, R);
    s.notes.push(say(NB.react.fixed, nm));
  } else {
    ensureSettle(st, member).fuse += 1; // 뇌관: 나중에 멤버가 알아낼 수 있음
    s.notes.push(NB.react.covered);
  }
  s.choice = choice;
  if (!auto) note(st, R, 'SETTLE/sheet', choice, 'ask');
  note(st, R, 'SETTLE/sheet');
  finalizeSheet(st, rep, s, R);
  finishReview(st, rep, R);
  rep.goals = goalsNow(st, R, rep.day); // 첫 흑자 등
  return true;
}

/** 덮은 공제를 멤버가 알아냄(월말마다, 덮은 횟수 × 확률). 시드 해시로 정해 난수 순서를 건드리지 않음. */
function checkFuses(st: GameState, R: Rules, month: number): { member: string; text: string }[] {
  const X = R.notebook.settleReact;
  const out: { member: string; text: string }[] = [];
  for (const m of st.members) {
    const T = st.settle?.[m.id];
    if (!T || T.fuse <= 0) continue;
    if (hashStr(`fuse:${m.id}:${st.day}:${st.rng}`) % 100 >= T.fuse * X.fuseFindPct) continue;
    T.fuse = 0;
    applyEff(st, `m${month}:found:${m.id}`, 'settle_found', { 'm.guard': X.foundGuard, 'cmem:정산_숨김:3:u': 1 }, [m.id], R);
    out.push({ member: m.id, text: say(NB.react.found, m.name) });
  }
  return out;
}

// ── 대표 보고(§15-1) ───────────────────────────────
function ceoLines(st: GameState, R: Rules, book: MonthReport['book'], L: NonNullable<GameState['ledger']>): ReportLine[] {
  const C = R.notebook.ceoScore;
  const cap = (v: number) => Math.max(-C.max, Math.min(C.max, v));
  const net = sumOf(book.in) - sumOf(book.out);
  const fixedDay = sumOf(dailyCosts(st,R));
  const budget = isDebuted(st) ? 0 : -fixedDay * book.days; // 데뷔 전엔 고정비만큼 쓰는 것이 예산
  const money = cap(Math.round((net - budget) / C.moneyUnit));
  const avg = st.members.reduce((a, m) => a + (m.state.stamina + m.state.mental + m.state.motivation) / 3, 0) / Math.max(1, st.members.length);
  const danger = st.members.some((m) => Math.min(m.state.stamina, m.state.mental) < C.peopleDanger);
  const people = cap((avg >= C.peopleHigh ? 1 : avg < C.peopleLow ? -1 : 0) + (danger ? -1 : 0));
  const dp = st.group.popularity - L.start.popularity, df = st.group.fandom - L.start.fandom, dop = st.group.opinion - L.start.opinion;
  const d = dp + df + dop / 2;
  const face = cap((d >= C.faceBig ? 2 : d >= C.faceUp ? 1 : d < 0 ? -1 : 0) + (st.group.opinion < C.opinionLow ? -1 : 0));
  const f1 = (v: number) => { const r = Math.round(v * 10) / 10; return r === 0 ? '그대로' : `${r > 0 ? '+' : '−'}${Math.abs(r)}`; };
  const mood = avg >= C.peopleHigh ? '다들 버틸 만하다.' : avg < C.peopleLow ? '다들 지쳐 있다.' : '그럭저럭 버틴다.';
  return [
    { key: 'money', title: NB.lineTitle.money, text: `잔고 ${won(book.end)} · 이달 ${won(net, true)}`, score: money },
    { key: 'people', title: NB.lineTitle.people, text: mood + (danger ? ' 한 명은 많이 위태롭다.' : ''), score: people },
    { key: 'face', title: NB.lineTitle.face, text: `인기 ${f1(crowdGain(L.start.popularity, dp, 'popularity', R))} · 팬덤 ${f1(crowdGain(L.start.fandom, df, 'fandom', R))} · 여론 ${f1(dop)}`, score: face },
  ];
}

// ── 흑자 두 가지(DEC-094) ─────────────────────────
/** 흑자 두 가지를 함께 보여 줄 값(보이는 돈 숫자만): 이번(또는 마지막) 회사 월 손익 · 정산서가 흑자인 멤버 수. */
export function blackPair(st: GameState, day?: number): { companyNet: number | null; blackMembers: number; members: number } {
  const h = st.ops?.history ?? [];
  const rec = (day !== undefined ? h.find((x) => x.day === day) : undefined) ?? h.at(-1);
  const ids = st.members.map((m) => m.id);
  return { companyNet: rec ? rec.net : null, blackMembers: ids.filter((id) => st.settle?.[id]?.black).length, members: ids.length };
}

// ── 목표 장부(DEC-050) ────────────────────────────
export const GOALS: GoalDef[] = NB.goals;

/** 목표 하나를 지금 이뤘는지(순수 판정). 데뷔 뒤 목표는 데뷔 전엔 늘 false. 문턱은 rules company.goalNeeds. */
export function goalMet(st: GameState, g: GoalDef, R: Rules): boolean {
  const debuted = isDebuted(st);
  if (g.phase === 'post' && !debuted) return false;
  const need = R.company.goalNeeds[g.id] ?? {};
  switch (g.kind) {
    case 'debut': return debuted;
    case 'incident': return st.incidents.some((i) => i.status === 'done');
    case 'black': return Object.values(st.settle ?? {}).some((t) => t.black);
    case 'stat': {
      const keys = ['popularity', 'fandom', 'opinion'] as const;
      return keys.some((k) => need[k] !== undefined) && keys.every((k) => need[k] === undefined || st.group[k] >= need[k]!);
    }
    case 'plusStreak': return (st.ops?.bestPlus ?? 0) >= (need.plusMonths ?? Infinity);
    case 'noBreakdown': {
      const since = Math.max(st.company.debutDay ?? 0, (st.ops?.lastBreak ?? -Infinity) + 1);
      return st.day - since >= (need.days ?? Infinity);
    }
    case 'tier': {
      const T = R.company.tiers;
      return !!g.tier && T.indexOf(st.company.tier) >= T.indexOf(g.tier) && T.indexOf(g.tier) >= 0;
    }
    case 'activity': { // 활동 기록(activity.ts, DEC-085): 음방 출연 · 1위 후보 · 1위 · 연말 시상
      const a = st.activity;
      if (!a) return false;
      if (g.id === 'music_show') return a.stats.shows > 0;
      if (g.id === 'first_nominee') return a.stats.nominees > 0;
      if (g.id === 'music_show_win') return a.stats.wins > 0;
      if (g.id === 'year_award') return a.awards.some((x) => x.prize !== null);
      return false;
    }
    default: return false;
  }
}

/** 지금 이룬 목표 id(처음 이룬 날 기록 포함). */
export function judgeGoals(st: GameState, R: Rules): Set<string> {
  st.goals ??= {};
  for (const g of GOALS) if (st.goals[g.id] === undefined && goalMet(st, g, R)) st.goals[g.id] = st.day;
  return new Set(Object.keys(st.goals));
}

/** 지금 목표 상태. 처음 이룬 날을 st.goals에 적고, 그날이 보고서 날이면 「이번 달」. 정산서를 고른 뒤 다시 부름. */
function goalsNow(st: GameState, R: Rules, repDay: number): MonthReport['goals'] {
  judgeGoals(st, R);
  const debuted = isDebuted(st);
  return GOALS.map((g) => {
    const at = st.goals![g.id];
    return { id: g.id, label: g.label, done: at !== undefined, locked: g.phase === 'post' && !debuted, fresh: at !== undefined && at >= repDay };
  });
}

// ── 월말 ──────────────────────────────────────────
/** endDay가 월말(아이돌 유형 판정 직후)에 부름. 같은 날 두 번 부르면 아무것도 안 함. */
import {chargeUpkeep} from './company-growth';
import {monthEndReview} from './manager-career';
export function buildMonthReport(st: GameState, R: Rules, changes: IdolChange[]): MonthReport | null {
  st.reports ??= [];
  if (st.reports.some((r) => r.day === st.day)) return null;
  const prev = openReport(st);
  if (prev) closeNotebook(st, R); // 못 닫고 넘어간 달(주간 모드 등)은 덮기로 마감
  const L = ensureLedger(st); // 이달 장부(아래에서 새 장부로 바꿔도 이 참조로 읽음)
  const month = Math.floor(st.day / R.idol.monthDays) + 1;
  chargeUpkeep(st,month,R);
  postProject(st,month,R);
  const opsNotes = runCompanyMonth(st, R, month, judgeGoals(st, R)); // 데뷔 뒤 수입 · 활동비 · 체급 · 구조조정(company.ts)
  const book: MonthReport['book'] = { out: { ...L.out }, in: { ...L.in }, start: L.start.balance, end: st.company.balance, days: Math.max(1, st.day - L.from) };
  const rep: MonthReport = {
    month, day: st.day, book, sheets: null, recap: monthSnapshot(st,L.from),
    ceo: { lines: [], trustBy: 0, question: '', reply: '' },
    idol: [], goals: [], notes: [], closed: false,
  };
  // 대표 보고: 점수 → 신임(성향 숨김). 질문 · 반응 글만 보임
  const style = ceoStyleOf(st);
  rep.ceo.lines = ceoLines(st, R, book, L);
  const scores = Object.fromEntries(rep.ceo.lines.map((l) => [l.key, l.score]));
  rep.ceo.trustBy = ceoTrustChange(style, scores, R);
  if (rep.ceo.trustBy) apply(st, `m${month}:ceo`, 'ceo_report', [{ kind: 'company', key: 'trust', by: rep.ceo.trustBy }], R);
  monthEndReview(st,R,month);
  rep.ceo.question = pick(NB.ceoQuestion[style], `q${month}:${st.day}`);
  const mood = rep.ceo.trustBy >= 0.5 ? 'up' : rep.ceo.trustBy <= -0.5 ? 'down' : 'flat';
  rep.ceo.reply = pick(NB.ceoReply[mood], `r${month}:${st.day}`);
  st.ledger = freshLedger(st); // 정산 입금 · 바로잡기는 다음 달 장부에 적힘
  // 정산서(데뷔 뒤). 덮은 공제가 들켰는지 먼저
  const found = checkFuses(st, R, month);
  const spinFound = checkSpinFound(st, R, month); // DEC-137 지난달 포장이 들통났나(숨김)
  if (spinFound.length) rep.carry = { found: spinFound };
  if (typeof st.company.debutDay === 'number' && st.company.debutDay < st.day) {
    rep.sheets = buildSheets(st, R, month, L);
    issueOffers(st,month);
    for (const s of rep.sheets) {
      for (const f of found) if (f.member === s.member) s.notes.push(f.text);
      if (!s.deductions.some((d) => d.flagged)) finalizeSheet(st, rep, s, R); // 고를 것이 없으면 바로 마감
    }
  } else rep.notes.push(...found.map((f) => f.text));
  rep.notes.push(...opsNotes);
  // 이달의 아이돌
  rep.idol = st.members.map((m) => {
    const c = changes.find((x) => x.member === m.id);
    const p = st.idol[m.id]?.profile ?? { main: null, sub: null, growth: null };
    return { member: m.id, before: c ? c.before : { ...p }, after: c ? c.after : { ...p }, note: observationLine(st, m.id, R) };
  });
  rep.goals = goalsNow(st, R, rep.day);
  rep.topics = buildTopics(st, R, rep, L, changes); // DEC-137 결재 보고서 꼭지 후보
  finishReview(st, rep, R);
  st.reports.push(rep);
  if (st.reports.length > R.notebook.keepReports) st.reports.splice(0, st.reports.length - R.notebook.keepReports);
  return rep;
}

/** 노트북 닫기. 답하지 않은 정산서는 덮기로 마감(화면은 답해야 닫기 버튼이 열림). */
export function closeNotebook(st: GameState, R: Rules): void {
  const rep = openReport(st);
  if (!rep) return;
  autoSubmit(st, R); // 안 올리고 닫은 달은 기본 꼭지로 올림
  for (const s of rep.sheets ?? []) if (!s.done) {
    if (!chooseSettle(st, s.member, 'cover', R, true)) finalizeSheet(st, rep, s, R);
  }
  rep.goals = goalsNow(st, R, rep.day);
  rep.closed = true;
  firstDeposit(st,rep);
}

/** 아직 답해야 할 정산서 수. */
export const pendingSheets = (rep: MonthReport | undefined) => rep?.sheets?.filter((s) => !s.done).length ?? 0;
