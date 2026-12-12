// DEC-128 훈련만 하는 판 막기: ① 돈 압박(잔고 마이너스 → 대표 경고 → 연습실 비용 오름 + 돈 되는 일 카드) ② 멤버 지루함(훈련만 이어지면 의욕 −, 불만 톡).
// 새 저장(opening.flow 'fixed4')만. 파산 · 판 끝내기 없음. 값은 rules pressure(가안), 글은 data/pressure.json(자리글). 화면 · 브라우저 API 없음.
// 숨김 값(라포 · 가드 · 케미 · 기질 · 포텐)은 안 읽음. 보이는 값: 잔고 · 의욕 · 업무 기록.
import tasksJson from '../../data/tasks.json';
import { ensureChat } from './chat';
import type { Rules } from './config';
import { applyEvent, type Delta } from './events';
import type { GameState } from './model';
import { ensureHand } from './hand';
import { PRESSURE_TEXT, debtStage, ensurePressure, pressureOn } from './pressure-state';
import { hashStr } from './rng';
import { dormBoredomBonus } from './dorm-state';
import { forecastBucket, SIGNPOST_TEXT } from './signpost-state';
import { render } from '../text/josa';

export * from './pressure-state';

const AREA = new Map((tasksJson as unknown as { tasks: { id: string; area: string }[] }).tasks.map((t) => [t.id, t.area]));
const TRAIN_AREA = '실력';
const FED_AREAS = new Set(['현장', '대외', '여론']); // 지루함이 풀리는 업무 영역(현장 · 팬 · 홍보 · 예능 섭외)

const pickBy = (xs: string[], key: string) => xs[hashStr(key) % xs.length] ?? '';

/** LINK 톡 한 통(밤 21시 이후 도착). more = 같은 통에 이어 붙는 줄(DEC-131: 대표가 두 줄로 말할 때). */
export function say(st: GameState, room: string, tpl: string, from: string, text: string, members: string[], key: string, more: string[] = []): void {
  const ch = ensureChat(st);
  const at = st.day * 1440 + Math.max(st.minute, 21 * 60);
  const nm = st.members.find((m) => m.id === members[0])?.name ?? '';
  const lines = [text, ...more].map((x) => ({ at, from, text: render(x, { 이름: nm }) ?? x }));
  ch.threads.push({
    id: `c${st.day}.${ch.seq++}:${tpl}:${key}`, kind: room === 'ceo' ? 'outsider' : 'member', room, tpl, members, at,
    lines, turn: -1, status: 'read', read: false, chosen: [], vars: {},
  });
}

/**
 * 밤마다(날짜가 넘어가기 전, 그날 비용을 낸 뒤): 잔고가 마이너스인 밤 수를 셈. 0 이상이면 처음부터.
 * debtDaysWarn 이상이면 대표 경고 한 번, debtDaysLimitTraining 이상이면 둘째 단계(한 번 알림).
 */
export function debtNight(st: GameState, R: Rules): void {
  if (!pressureOn(st)) return;
  const P = R.pressure, s = ensurePressure(st);
  if (st.company.balance >= 0) { s.debtDays = 0; s.warned = false; s.limited = false; return; }
  s.debtDays += 1;
  if (!s.warned && s.debtDays >= P.debtDaysWarn) {
    s.warned = true;
    say(st, 'ceo', 'debt-warn', 'ceo', pickBy(PRESSURE_TEXT.debt.warn, `warn${st.day}`), [], 'warn');
  }
  if (!s.limited && s.debtDays >= P.debtDaysLimitTraining) {
    s.limited = true;
    say(st, 'ceo', 'debt-limit', 'ceo', pickBy(PRESSURE_TEXT.debt.limit, `limit${st.day}`), [], 'limit');
  }
}

/** 오늘(밤) 한 일을 멤버별로: 'train' 연습 업무만 · 'fed' 현장 · 대외 · 홍보 업무가 있음. processed id = d{날}:{업무}.{방식}:{멤버+멤버}:{큐}. */
function todayKinds(st: GameState): Record<string, 'train' | 'fed'> {
  const out: Record<string, 'train' | 'fed'> = {};
  const pre = `d${st.day}:`;
  for (const p of st.processed) {
    if (!p.startsWith(pre)) continue;
    const [, taskAppr, members] = p.split(':');
    const task = taskAppr?.split('.')[0] ?? '';
    const area = AREA.get(task) ?? (task === 'practice_group' ? TRAIN_AREA : '');
    const ids = (members ?? '').split('+').filter(Boolean);
    const ids2 = ids.length ? ids : ['*'];
    for (const id of ids2) {
      const who = id === '*' ? st.members.map((m) => m.id) : [id];
      for (const w of who) {
        if (FED_AREAS.has(area)) out[w] = 'fed';
        else if (area === TRAIN_AREA && out[w] !== 'fed') out[w] = 'train';
      }
    }
  }
  return out;
}

/**
 * 밤마다(날짜가 넘어가기 전, 하루 모드): 멤버마다 연습만 한 날을 셈 — 현장 · 대외 · 홍보 업무가 있으면 0으로, 쉬는 · 돌보는 날은 그대로.
 * boredomDays 이상이면 의욕 −boredomDrop(보이는 변화 줄로 나옴) + 불만 톡(처음 한 번, 이후 boredomEvery일마다).
 */
export function boredomNight(st: GameState, R: Rules): void {
  if (!pressureOn(st) || st.mode !== 'active') return;
  const P = R.pressure, s = ensurePressure(st);
  const kinds = todayKinds(st);
  const deltas: Delta[] = [];
  for (const m of st.members) {
    const k = kinds[m.id];
    if (k === 'fed') { s.bored[m.id] = 0; delete s.told[m.id]; continue; }
    if (k === 'train') s.bored[m.id] = (s.bored[m.id] ?? 0) + 1;
    const n = s.bored[m.id] ?? 0;
    if (n < P.boredomDays + dormBoredomBonus(st, R)) continue; // DEC-129 ④ 숙소가 좋으면 지루함이 늦게 옴
    deltas.push({ kind: 'state', member: m.id, stat: 'motivation', by: -P.boredomDrop });
    const last = s.told[m.id];
    if (last === undefined || st.day - last >= P.boredomEvery) {
      s.told[m.id] = st.day;
      // DEC-131: 인기 예보가 ↓인 동안은 「밖에 나가 보고 싶다」 줄을 every번 중 한 번 섞음(해시로 고름)
      const out = forecastBucket(st, R) === 'down' && hashStr(`out${st.day}${m.id}`) % Math.max(1, R.signpost.boredOut.every) === 0;
      say(st, m.id, 'bored', m.id, out ? pickBy(SIGNPOST_TEXT.boredOut, `boredOut${st.day}${m.id}`) : pickBy(PRESSURE_TEXT.bored, `bored${st.day}${m.id}`), [m.id], m.id);
    }
  }
  if (deltas.length) applyEvent(st, { id: `bored:d${st.day}`, day: st.day, minute: st.minute, kind: 'pressure', deltas, contacts: [], memories: [] }, R);
}


/** 개발자 도구(시험 전용, DEC-128): goal = 데뷔 평가를 목표로(홈 줄에 인기 기준) · eval = 인기 부족으로 연장되는 평가 장면 · warn = 대표 경고 · limit = 둘째 단계(비용 ↑ · 돈 되는 일 카드) · bored = 불만 톡. */
export function devPressure(st: GameState, R: Rules, kind: 'goal' | 'eval' | 'warn' | 'limit' | 'bored'): void {
  const P = R.pressure, s = ensurePressure(st);
  const o = st.opening;
  if (kind === 'goal' && o) { o.step = R.opening.checkpoints.length - 1; st.group.popularity = 12; }
  else if (kind === 'eval' && o) {
    const def = R.opening.checkpoints[R.opening.checkpoints.length - 1]!;
    const stageV = { value: 4, target: R.opening.debutStage.popularity, pass: false };
    (o.evals ??= []).push({ step: R.opening.checkpoints.length - 1, name: def.name, day: st.day, pass: false, avg: def.target + 3, target: def.target, debut: true, extension: { days: R.opening.extension.days, trust: R.opening.extension.trustPenalty, n: 1, short: 0 }, stage: stageV, seen: false });
  } else if (kind === 'warn') { st.company.balance = -2_000_000; s.debtDays = P.debtDaysWarn - 1; s.warned = false; s.limited = false; debtNight(st, R); }
  else if (kind === 'limit') { st.company.balance = -2_000_000; s.debtDays = P.debtDaysLimitTraining - 1; s.limited = false; debtNight(st, R); if (st.hand) { st.hand.day = -1; st.hand.cards = []; ensureHand(st, R); } }
  else if (kind === 'bored' && st.members[0]) {
    const m = st.members[0]; s.bored[m.id] = P.boredomDays - 1; delete s.told[m.id];
    st.processed.push(`d${st.day}:train_solo.vocal:${m.id}:dev`);
    st.mode = 'active'; boredomNight(st, R);
  }
  const now = st.day * 1440 + st.minute; // 시험: 만든 톡이 바로 도착해 있게
  for (const t of st.chat?.threads ?? []) if ((t.tpl === 'debt-warn' || t.tpl === 'debt-limit' || t.tpl === 'bored') && t.at > now) { const d = now - t.at; t.at = now; for (const l of t.lines) l.at += d; }
}
