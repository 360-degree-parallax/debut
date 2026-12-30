// 탈퇴 장치(DEC-093, con-05-activity §5-1). 화면 · 브라우저 API를 쓰지 않는다.
// 의욕 또는 멘탈이 바닥 + 라포 낮음이 오래 가면 → 신호 세 번(채팅 조용 · 연습 빠짐 · BUZZ 표정) → 「할 얘기 있어요」.
// 붙잡기 1 대화(맞는 답 = 휴식 · 약속 · 역할 바꾸기) → 2 돈(계약 조건, 가드는 그대로 · 다음엔 더 약함) → 못 잡으면 나감.
// 방출 버튼 없음: 멤버를 내보내는 함수는 여기 붙잡기 흐름 안에서만 부른다.
import { teamSize } from './opening';
import type { Rules } from './config';
import { note } from './story-mark';
import { addSignal, feedOpen } from './feed';
import { ensureChat } from './chat';
import { forceIncident } from './incidents';
import { addMemory } from './memory';
import { skillLevel } from './manager';
import { CORE_SKILLS, type GameState, type Member } from './model';
import { removeMember } from './setup';
import { noteAlumni } from './alumni';
import { noteSign } from './exit-watch';
import { absentToday } from './absence';
import { CARE_TEXT, leaveRift, teamStays } from './team-care';
import {
  L, LIFE_TEXT, apply, brief, ensureLife, lifeRng, nameOf, newsLine, say,
  type ExitCase, type LifeState, type MoneyKind,
} from './life';

const T = () => LIFE_TEXT.exit;
/** 떠난다는 뜻이 있는 글은 고정 네 사람 판의 글로 */
const line = (st: GameState, k: 'talkWin' | 'talkLose' | 'moneyIntro' | 'moneyWin' | 'moneyLose'): string => (teamStays(st) ? CARE_TEXT : T())[k];
const MONEY_KINDS: MoneyKind[] = ['share', 'rest', 'solo'];

/** 이번 위기가 「할 얘기 있어요」까지 걸리는 날수: 약속을 깼거나 돈으로 잡았던 멤버는 더 빨리 옴. */
export function exitNeedDays(st: GameState, id: string, R: Rules): number {
  const E = L(R).exit;
  const weak = st.life?.weak[id] ?? 0;
  return Math.max(E.minDays, Math.round(E.days * Math.pow(E.weakFactor, weak)));
}

/** 바닥 구간 + 라포 낮음(오늘 밤 기준). */
export function atBottom(st: GameState, m: Member, R: Rules): boolean {
  const E = L(R).exit;
  const rel = st.rel.mgr[m.id];
  return (m.state.motivation < E.bottom || m.state.mental < E.bottom) && !!rel && rel.rapport < E.rapportBelow;
}

const coreAvg = (m: Member) => CORE_SKILLS.reduce((a, k) => a + m.skills[k], 0) / CORE_SKILLS.length;

/** 이유(글 키) 둘: 멤버 상태에서. 숫자는 글로 안 나감. */
export function exitReasons(st: GameState, m: Member, R: Rules): string[] {
  const E = L(R).exit;
  const rel = st.rel.mgr[m.id];
  const out: [string, number][] = [];
  if (m.state.stamina < 35) out.push(['tired', 35 - m.state.stamina]);
  if (m.state.mental < E.bottom) out.push(['worn', E.bottom - m.state.mental + 5]);
  if (m.state.motivation < E.bottom) out.push(['empty', E.bottom - m.state.motivation + 5]);
  const lowest = st.members.reduce((a, b) => (coreAvg(b) < coreAvg(a) ? b : a), m);
  if (st.members.length > 1 && lowest.id === m.id) out.push(['behind', 8]);
  if (rel && rel.guard >= 60) out.push(['distrust', rel.guard - 55]);
  if (rel) out.push(['unheard', Math.max(1, E.rapportBelow - rel.rapport)]);
  out.sort((a, b) => b[1] - a[1]);
  const keys: string[] = [];
  for (const [k] of out) if (!keys.includes(k) && keys.length < 2) keys.push(k);
  return keys;
}

// ── 밤: 바닥 날 세기 · 신호 · 사건 · 약속 · 계약 조건 ───────────
export function exitNight(st: GameState, R: Rules): void {
  const life = ensureLife(st);
  const E = L(R).exit;
  if (!debutOrPlay(st)) return;
  const gap = life.lastExit !== undefined && st.day < life.lastExit + (E.teamGap ?? 0);
  for (const m of st.members) {
    const id = m.id;
    if (st.day < (life.calm?.[id] ?? 0)) { life.low[id] = 0; life.signals[id] = 0; continue; } // 붙잡은 뒤 쉬는 기간: 세지 않음
    if (atBottom(st, m, R)) life.low[id] = (life.low[id] ?? 0) + 1;
    else life.low[id] = Math.max(0, (life.low[id] ?? 0) - E.recoverPerDay);
    if (!life.low[id]) { life.signals[id] = 0; continue; }
    if (life.exit) continue; // 한 번에 한 명
    const need = exitNeedDays(st, id, R);
    const n = life.signals[id] ?? 0;
    // 팀 간격 안: 다음 신호(다 보냈으면 대화) 바로 앞에서 멈춤 — 간격이 끝나면 그 자리부터 이어짐
    if (gap) {
      const next = n < E.signalAt.length ? need * E.signalAt[n]! : need;
      life.low[id] = Math.min(life.low[id]!, Math.max(0, Math.ceil(next) - 1));
      continue;
    }
    if (n < E.signalAt.length && life.low[id]! >= need * E.signalAt[n]!) { sendSignal(st, life, m, n, R); continue; }
    // 신호를 다 보냈는데도 그대로면(놓침) → 「할 얘기 있어요」
    if (n >= E.signalAt.length && life.low[id]! >= need && st.members.length > 1) openExit(st, life, m, R);
  }
  checkPromises(st, life, R);
  chargeContracts(st, life, R);
}

/** 창업 판은 연습생기부터(데뷔 전에도 나갈 수 있음), 빠른 시작 판은 늘. 셀렉 전엔 없음. */
const debutOrPlay = (st: GameState) => !st.opening || st.opening.stage === 'play' || st.opening.stage === 'done';

function sendSignal(st: GameState, life: LifeState, m: Member, n: number, R: Rules): void {
  life.signals[m.id] = n + 1;
  noteSign(life, m.id, n, st.day);
  const S = T().signals;
  if (n === 0) {
    // ① 채팅이 조용해짐: 매니저 톡에 짧은 답 + 읽음 표시만. 채팅 엔진의 「서운함」 말투 표시도 켬
    const ch = ensureChat(st);
    const at = st.day * 1440 + Math.min(st.minute, 1380);
    const short = S.chat[lifeRng(st, 'sig', m.id, st.day).int(0, S.chat.length - 1)]!;
    ch.threads.push({
      id: `life:quiet:${st.day}:${m.id}`, kind: 'member', room: m.id, tpl: 'life_quiet', members: [m.id], at,
      lines: [{ at, from: 'manager', text: '오늘 하루 어땠어?' }, { at: at + 30, from: m.id, text: short }, { at: at + 31, from: 'system', text: S.chatNote, kind: 'note' }],
      turn: -1, status: 'read', read: false, chosen: [], vars: {},
    });
    ch.sulk[m.id] = true;
  } else if (n === 1) {
    if (!absentToday(st, m.id)) brief(st, say(st, S.practice, m.id)); // ② 연습 빠짐(아침 브리핑). 같은 날 트레이너 메일로 이미 전한 불참은 다시 전하지 않는다. 신호는 그대로 남는다
  } else {
    if (feedOpen(st, R)) addSignal(st, R, 'exit_face', [m.id]); // ③ BUZZ 「요즘 OO 표정」
    brief(st, say(st, S.buzzNote, m.id));
  }
}

function openExit(st: GameState, life: LifeState, m: Member, R: Rules): void {
  life.exit = { member: m.id, name: m.name, day: st.day + 1, reasons: exitReasons(st, m, R), step: 'talk', talk: null, money: null, result: null, lines: [] };
  brief(st, say(st, T().openBrief, m.id));
}

/** 개발자 도구: 첫 멤버가 신호를 다 보낸 상태로 「할 얘기 있어요」를 바로 엶. */
export function devOpenExit(st: GameState, R: Rules): boolean {
  const life = ensureLife(st);
  const m = st.members[0];
  if (!m || life.exit || st.members.length < 2) return false;
  m.state.motivation = Math.min(m.state.motivation, L(R).exit.bottom - 5);
  life.low[m.id] = exitNeedDays(st, m.id, R);
  life.signals[m.id] = L(R).exit.signalAt.length;
  openExit(st, life, m, R);
  return true;
}

// ── 붙잡기 ─────────────────────────────────────────
export type ExitError = '없음' | '단계' | '없는 답' | '잔고';

/** 대화 성공 가능성(숨김 — 화면엔 안 보임). */
export function talkChance(st: GameState, ex: ExitCase, answer: string, R: Rules): number {
  const E = L(R).exit.talk;
  const opt = T().talk.find((o) => o.id === answer);
  if (!opt) return 0;
  const fits = ex.reasons.map((k) => T().reasons[k]?.fit);
  // 첫 팀은 데뷔 전 면담에서 멤버가 직접 말한 두 이유를 동등하게 인정한다.
  const prep = st.opening?.flow === 'fixed4' && st.company.debutDay == null;
  const matched = prep ? fits.includes(answer) : fits[0] === answer;
  const near = prep ? E.prepNear : E.near;
  const base = !opt.right ? E.wrong : matched ? E.fit : near;
  const p = base + ((st.manager.apt.talk ?? 50) - 50) * E.perAptPoint + skillLevel(st, 'mind', R) * E.perMindLevel;
  return Math.max(0, Math.min(E.max, p));
}

export function exitTalk(st: GameState, answer: string, R: Rules): ExitError | null {
  const life = ensureLife(st);
  const ex = life.exit;
  if (!ex) return '없음';
  if (ex.step !== 'talk') return '단계';
  if (!T().talk.some((o) => o.id === answer)) return '없는 답';
  const E = L(R).exit;
  ex.talk = answer;
  const ok = lifeRng(st, 'talk', ex.member, ex.day).next() < talkChance(st, ex, answer, R);
  const id = ex.member;
  if (ok) {
    apply(st, R, `life:exit:${ex.day}:${id}:talk`, 'exit_talk', [
      { kind: 'mgr', member: id, axis: 'rapport', by: E.talkWin.rapport },
      { kind: 'state', member: id, stat: 'motivation', by: E.talkWin.motivation },
      { kind: 'state', member: id, stat: 'mental', by: E.talkWin.mental },
    ]);
    if (answer === 'promise') life.promises.push({ member: id, day: st.day, due: st.day + E.promise.days, status: 'open' });
    addMemory(st, `life:exit:${ex.day}:${id}`, st.day, { owner: id, targets: ['manager'], targetType: 'manager', tag: '붙잡아_줌', importance: 3 });
    ex.lines.push(say(st, line(st, 'talkWin'), id));
    finish(st, life, ex, 'stay', R);
    if (feedOpen(st, R)) addSignal(st, R, 'exit_stay', [id]);
  } else {
    ex.lines.push(say(st, line(st, 'talkLose'), id));
    ex.step = 'money';
  }
  note(st, R, 'LIFE/exit', answer, 'talk');
  return null;
}

/** 돈(계약 조건) 칸: 걸 수 있는지(잔고). */
export function moneyBlock(st: GameState, kind: string, R: Rules): '잔고' | null {
  if (kind === 'let') return null;
  const cost = L(R).exit.money.cost[kind as MoneyKind] ?? 0;
  return st.company.balance < cost ? '잔고' : null;
}

export function exitMoney(st: GameState, kind: string, R: Rules): ExitError | null {
  const life = ensureLife(st);
  const ex = life.exit;
  if (!ex) return '없음';
  if (ex.step !== 'money') return '단계';
  if (kind !== 'let' && !MONEY_KINDS.includes(kind as MoneyKind)) return '없는 답';
  if (moneyBlock(st, kind, R)) return '잔고';
  ex.money = kind;
  note(st, R, 'LIFE/exit', kind, 'money');
  const id = ex.member;
  if (kind === 'let') { leave(st, life, ex, R); return null; }
  const M = L(R).exit.money;
  const p = M.chance - (life.holds[id] ?? 0) * M.perHold;
  if (lifeRng(st, 'money', id, ex.day).next() >= p) {
    ex.lines.push(say(st, line(st, 'moneyLose'), id));
    leave(st, life, ex, R);
    return null;
  }
  const k = kind as MoneyKind;
  // 계약 조건은 한 사람에 하나: 다시 바꾸면 앞 조건은 오늘로 끝나고 새 조건으로(겹쳐 빠지지 않음)
  for (const c of life.contracts) if (c.member === id && c.until > st.day) c.until = st.day;
  life.contracts.push({ member: id, kind: k, perMonth: M.cost[k], from: st.day, until: st.day + M.months * R.idol.monthDays });
  const stay = M.stay[k] ?? {};
  apply(st, R, `life:exit:${ex.day}:${id}:money`, 'exit_money', (Object.entries(stay) as [keyof typeof stay, number][]).map(([stat, by]) => ({ kind: 'state', member: id, stat, by })));
  // 마음은 안 돌아옴: 가드 · 라포는 그대로. 다음 위기엔 더 약함
  life.holds[id] = (life.holds[id] ?? 0) + 1;
  life.weak[id] = (life.weak[id] ?? 0) + 1;
  ex.lines.push(say(st, line(st, 'moneyWin'), id));
  finish(st, life, ex, 'money', R);
  return null;
}

function finish(st: GameState, life: LifeState, ex: ExitCase, result: NonNullable<ExitCase['result']>, R: Rules): void {
  ex.result = result;
  ex.step = 'done';
  life.low[ex.member] = 0;
  life.signals[ex.member] = 0;
  life.lastExit = st.day;
  if (result !== 'leave') (life.calm ??= {})[ex.member] = st.day + (L(R).exit.cooldown ?? 0);
  life.exits.push({ member: ex.member, name: ex.name, day: st.day, result });
  note(st, R, 'LIFE/exit');
}

/** 정말 나감: 팀에서 빠짐 · 팬 흔들림(BUZZ · 기사) · 남은 멤버 관계 사건 · 보충 캐스팅이 열림. */
function leave(st: GameState, life: LifeState, ex: ExitCase, R: Rules): void {
  const E = L(R).exit.leave;
  const id = ex.member;
  if (teamStays(st)) {
    ex.lines.push(say(st, CARE_TEXT.rift, id));
    leaveRift(st, R, id, ex.reasons[0] ?? '');
    return finish(st, life, ex, 'rift', R);
  }
  const name = nameOf(st, id) || ex.name;
  ex.lines.push(say(st, T().leave, id));
  if (feedOpen(st, R)) addSignal(st, R, 'exit_leave', [id]);
  newsLine(st, `exit:${ex.day}:${id}`, say(st, T().leaveNews, id));
  const others = st.members.filter((m) => m.id !== id).map((m) => m.id);
  apply(st, R, `life:exit:${ex.day}:${id}:leave`, 'exit_leave', [
    { kind: 'group', key: 'fandom', by: E.fandom }, { kind: 'group', key: 'popularity', by: E.popularity }, { kind: 'group', key: 'opinion', by: E.opinion },
    ...others.flatMap((o) => [{ kind: 'state' as const, member: o, stat: 'motivation' as const, by: E.teamMotivation }, { kind: 'state' as const, member: o, stat: 'mental' as const, by: E.teamMental }]),
  ]);
  const gone = st.members.find((m) => m.id === id);
  if (gone) noteAlumni(st, R, [gone], 'exit', others); // 떠난 멤버 근황(DEC-098): 숨은 갈 길은 떠나는 지금 값으로
  dropMember(st, id);
  life.left.push({ member: id, name, day: st.day });
  life.refill = true;
  finish(st, life, ex, 'leave', R);
  forceIncident(st, 'exit_after', []);
  brief(st, T().afterBrief);
}

/** 판에서 멤버를 뺌: 관계 · 유형(setup.removeMember) + 손패 · 큐 · 열린 사건 · 글 검수에서 그 멤버가 걸린 것. */
function dropMember(st: GameState, id: string): void {
  removeMember(st, id);
  if (st.hand) {
    st.hand.cards = st.hand.cards.filter((c) => !c.members.includes(id));
    for (const k of ['am', 'pm'] as const) {
      const s = st.hand.slots[k];
      if (s && ((s.type === 'rest' && s.member === id) || ((s.type === 'fixed' || s.type === 'program') && s.members.includes(id)))) st.hand.slots[k] = null;
      if (s?.type === 'card' && !st.hand.cards.some((c) => c.uid === s.card)) st.hand.slots[k] = null;
    }
  }
  st.queue = st.queue.filter((o) => !o.members.includes(id));
  for (const i of st.incidents) if (i.status === 'open' && i.members.includes(id)) { i.status = 'done'; i.chosen = null; }
  for (const t of st.feed?.tasks ?? []) if (t.status === 'open' && t.member === id) t.status = 'done';
  // 걸려 오던 전화도 함께 끝낸다. 남겨 두면 받을 상대가 없어 「받기」가 듣지 않고 자동 진행이 멈춘다
  const ch = st.chat, call = ch?.call;
  if (call?.member === id && ['ring', 'later', 'live'].includes(call.status)) {
    const t = ch!.threads.find((x) => x.id === call.thread);
    if (t && t.status !== 'done') { t.turn = -1; t.status = 'done'; }
    call.status = 'missed';
    delete call.waitingForLink;
  }
  if (ch?.callbacks) ch.callbacks = ch.callbacks.filter((c) => c.member !== id);
}

/** 탈퇴 장면을 닫음(결과를 본 뒤). */
export function closeExit(st: GameState): boolean {
  const life = st.life;
  if (!life?.exit || life.exit.step !== 'done') return false;
  life.exit = null;
  return true;
}

/** 보충 캐스팅이 탈퇴 빈자리로 열렸는지(데뷔 뒤 창업 판). 팀이 다 차면 닫힘. */
export function refillOpen(st: GameState, R: Rules): boolean {
  const life = st.life;
  if (!life?.refill || teamStays(st)) return false;
  if (st.members.length >= teamSize(st, R)) { life.refill = false; return false; }
  return true;
}

// ── 약속 · 계약 조건 ────────────────────────────────
function checkPromises(st: GameState, life: LifeState, R: Rules): void {
  const P = L(R).exit.promise;
  const E = L(R).exit;
  for (const p of life.promises) {
    if (p.status !== 'open' || st.day < p.due) continue;
    const m = st.members.find((x) => x.id === p.member);
    if (!m) { p.status = 'kept'; continue; }
    const ok = m.state.motivation >= E.bottom + P.margin && m.state.mental >= E.bottom + P.margin;
    p.status = ok ? 'kept' : 'broken';
    apply(st, R, `life:promise:${p.day}:${p.member}`, 'exit_promise', [{ kind: 'mgr', member: p.member, axis: 'rapport', by: ok ? P.keepRapport : P.breakRapport }, ...(ok && P.keepGuard ? [{ kind: 'mgr' as const, member: p.member, axis: 'guard' as const, by: P.keepGuard }] : [])]);
    addMemory(st, `life:promise:${p.day}:${p.member}`, st.day, { owner: p.member, targets: ['manager'], targetType: 'manager', tag: ok ? '약속_지킴' : '약속_깨짐', importance: 3 });
    if (!ok) life.weak[p.member] = (life.weak[p.member] ?? 0) + 1; // 다음 위기는 더 빨리
    brief(st, say(st, ok ? T().promiseKept : T().promiseBroke, p.member));
  }
}

/** 돈으로 바꾼 계약 조건: 날마다 월 비용 ÷ 한 달 날수(회사 장부 「계약 조건」). 끝나면 한 줄. */
function chargeContracts(st: GameState, life: LifeState, R: Rules): void {
  for (const c of life.contracts) {
    if (st.day < c.from || st.day >= c.until || !st.members.some((m) => m.id === c.member)) continue;
    // 일별 반올림 오차가 쌓이지 않도록 누적액의 차이만 차감한다.
    const elapsed = st.day - c.from;
    const due = (days: number) => Math.round(days * c.perMonth / R.idol.monthDays);
    const by = due(elapsed) - due(elapsed + 1);
    apply(st, R, `life:contract:${c.member}:${c.from}:${st.day}`, 'exit_contract', [{ kind: 'company', key: 'balance', by, cat: '계약 조건' }]);
    if (st.day === c.until - 1) brief(st, say(st, T().contractEnd, c.member));
  }
}

// ── 화면용(숨김 값 없음) ─────────────────────────────
export interface ExitView {
  name: string;
  title: string;
  open: string;
  reasons: string[]; // 멤버 말(글)
  step: ExitCase['step'];
  talk: { id: string; label: string }[];
  money: { id: string; label: string; cost: number | null; block: string | null }[];
  intro: string | null;
  lines: string[];
  result: ExitCase['result'];
  /** 팀을 떠나지 않는 판: 출입증을 돌려주는 첫 화면 없이 바로 이야기를 듣는다 */
  stays: boolean;
}
export function exitView(st: GameState, R: Rules): ExitView | null {
  const ex = st.life?.exit;
  if (!ex) return null;
  const X = T();
  const M = L(R).exit.money;
  return {
    name: ex.name, title: X.title, open: say(st, X.open, ex.member, { 이름: ex.name }),
    reasons: ex.reasons.map((k) => X.reasons[k]?.text ?? '').filter(Boolean),
    step: ex.step,
    talk: ex.step === 'talk' ? X.talk.map((o) => ({ id: o.id, label: teamStays(st) ? (CARE_TEXT.labels as Record<string, string>)[o.id] ?? o.label : o.label })) : [],
    money: ex.step === 'money'
      ? X.money.map((o) => ({ id: o.id, label: teamStays(st) && o.id === 'let' ? CARE_TEXT.later : o.label, cost: o.id === 'let' ? null : M.cost[o.id as MoneyKind] ?? null, block: moneyBlock(st, o.id, R) ? X.moneyBroke : null }))
      : [],
    intro: ex.step === 'money' ? line(st, 'moneyIntro') : null,
    lines: [...ex.lines],
    result: ex.result, stays: teamStays(st),
  };
}
