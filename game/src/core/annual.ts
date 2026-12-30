// 연례 행사(DEC-093, con-05-activity §8-1): 명절 운동대회(설 · 추석) · 복면 노래 예능. 연말 시상식은 activity.ts.
// 리듬 입력 · 클릭 미니게임 없음: 판정은 고른 멤버 + 숨은 값(체력 · 의욕 · 보컬) + 따로 난수.
// 화면은 annualView 등 글 · 공개 값만 쓴다(보컬 실력 · 말수 기질 · 새어 나갈 확률은 안 나감).
// 날짜: 게임 해 = activity award.yearDays(364일, 0일 = 1월 초로 봄). 설 · 추석 날짜는 rules life.sports.days(가안, RES-090 시기 구조).
import { orderMeals } from './four-stories';
import type { Rules } from './config';
import { addSignal, feedOpen } from './feed';
import type { Delta } from './events';
import { note } from './story-mark';
import { forceIncident } from './incidents';
import { clamp, type GameState, type Member } from './model';
import {
  L, LIFE_TEXT, apply, brief, debutedNow, ensureLife, lifeRng, nameOf, newsLine, say,
  type LifeState, type MaskedShow, type Medal, type SportsEvent,
} from './life';

const S = () => LIFE_TEXT.sports;
const M = () => LIFE_TEXT.masked;
const yearDays = (R: Rules) => R.activity.award.yearDays;

// ── 명절 운동대회 ───────────────────────────────────
/** 그 해의 대회 날(설 · 추석). 해마다 두 번. */
export function sportsDaysOf(year: number, R: Rules): { day: number; idx: number }[] {
  return L(R).sports.days.map((d, idx) => ({ day: year * yearDays(R) + d, idx }));
}
/** day 이후(포함) 가장 가까운 대회 날. */
export function nextSportsDay(day: number, R: Rules): { day: number; idx: number; year: number } {
  for (let y = Math.floor(day / yearDays(R)); ; y++) {
    const hit = sportsDaysOf(y, R).find((x) => x.day >= day);
    if (hit) return { ...hit, year: y };
  }
}

function sportsNight(st: GameState, life: LifeState, R: Rules): void {
  const X = L(R).sports;
  // 초대: 대회 leadDays일 전 밤(다음 아침에 보임). 데뷔 뒤 · 멤버 minTeam명 이상
  const nx = nextSportsDay(st.day + 1, R);
  if (nx.day - X.leadDays === st.day + 1 && debutedNow(st) && st.members.length >= X.minTeam) {
    const key = `${nx.year}.${nx.idx}`;
    if (!life.sports.some((e) => e.key === key)) {
      const name = S().names[nx.idx] ?? S().names[0]!;
      const skip = lifeRng(st, 'sports', key).next() < X.skipChance;
      life.sports.push({ key, name, day: nx.day, status: skip ? 'skipped' : 'invited', members: [], rounds: [], medal: null, hurt: [], seen: skip });
      if (skip) brief(st, say(st, S().skipped, undefined, { 특집: name }));
    }
  }
  for (const e of life.sports) {
    if (e.status === 'invited' && st.day >= e.day - 1) { e.status = 'declined'; e.seen = true; brief(st, say(st, S().decline, undefined, { 특집: e.name })); }
    if (e.status === 'picked' && st.day === e.day) runSports(st, e, R);
  }
  if (life.sports.length > 12) life.sports.splice(0, life.sports.length - 12);
}

export type PickError = '없음' | '단계' | '인원' | '없는 멤버';

/** 초대에 답: 멤버 1~pickMax명(빈 배열 = 이번엔 쉼). */
export function answerSports(st: GameState, key: string, members: string[], R: Rules): PickError | null {
  const e = st.life?.sports.find((x) => x.key === key);
  if (!e) return '없음';
  if (e.status !== 'invited') return '단계';
  if (!members.length) { e.status = 'declined'; e.seen = true; note(st, R, 'LIFE/sports', 'no', 'invite'); note(st, R, 'LIFE/sports'); return null; }
  if (members.length > L(R).sports.pickMax) return '인원';
  if (members.some((id) => !st.members.some((m) => m.id === id))) return '없는 멤버';
  e.members = [...new Set(members)];
  e.status = 'picked';
  if (members.includes('T20') && st.activity) {
    const fans=st.members.reduce((n,m)=>n+(st.activity!.core[m.id] ?? 0),0)*R.activity.fans.perCore;
    orderMeals(st,key,e.day,Math.round(fans));
  }
  note(st, R, 'LIFE/sports', 'go', 'invite'); note(st, R, 'LIFE/sports');
  return null;
}

/** 한 판 점수: 체력 · 의욕 + 그날 운(숨김). 실력 숫자는 안 씀. */
export function sportsScore(m: Member, luck: number, R: Rules): number {
  const W = L(R).sports.weight;
  return m.state.stamina * W.stamina + m.state.motivation * W.motivation + luck;
}

export function runSports(st: GameState, e: SportsEvent, R: Rules): void {
  const X = L(R).sports;
  const team = e.members.map((id) => st.members.find((m) => m.id === id)).filter((m): m is Member => !!m);
  e.status = 'done';
  e.seen = false;
  if (!team.length) { e.medal = null; return; }
  const rng = lifeRng(st, 'sportsRun', e.key);
  e.rounds = X.rounds.map((need) => Math.max(...team.map((m) => sportsScore(m, (rng.next() - 0.5) * X.luck, R))) >= need);
  const wins = e.rounds.filter(Boolean).length;
  const medal: Medal = wins === 3 ? 'gold' : wins === 2 ? 'silver' : wins === 1 ? 'bronze' : 'last';
  e.medal = medal;
  const id = `life:sports:${e.key}`;
  if (medal === 'last') {
    apply(st, R, id, 'sports_last', team.map((m) => ({ kind: 'state' as const, member: m.id, stat: 'motivation' as const, by: X.last.motivation })));
    if (feedOpen(st, R)) addSignal(st, R, 'sports_last', [team[0]!.id]);
  } else {
    const G = X.medal[medal];
    apply(st, R, id, 'sports_medal', [
      { kind: 'group', key: 'fandom', by: G.fandom }, { kind: 'group', key: 'popularity', by: G.popularity },
      ...team.map((m) => ({ kind: 'state' as const, member: m.id, stat: 'motivation' as const, by: G.motivation })),
    ]);
    if (feedOpen(st, R)) addSignal(st, R, 'sports_medal', [team[0]!.id]);
    newsLine(st, `sports:${e.key}`, say(st, S().news, team[0]!.id, { 메달: S().medal[medal] }));
  }
  // 다침(그늘): 체력이 낮은 멤버를 내보내면 크게, 아니면 조금
  for (const m of team) {
    const p = m.state.stamina < X.injury.stamina ? X.injury.chance : X.injury.base;
    if (lifeRng(st, 'hurt', e.key, m.id).next() >= p) continue;
    e.hurt.push(m.id);
    apply(st, R, `${id}:hurt:${m.id}`, 'sports_hurt', [{ kind: 'state', member: m.id, stat: 'stamina', by: X.injury.staminaHit }]);
    forceIncident(st, 'sports_injury', [m.id]);
    if (feedOpen(st, R)) addSignal(st, R, 'sports_hurt', [m.id]);
  }
}

// ── 복면 노래 예능 ───────────────────────────────────
const gapNow = (st: GameState) => st.activity?.phase === 'gap' || (st.mode === 'offseason' && debutedNow(st));
const activeShow = (life: LifeState) => life.masked.find((x) => x.status === 'offer' || x.status === 'picked' || x.status === 'recorded');

function maskedNight(st: GameState, life: LifeState, R: Rules): void {
  const X = L(R).masked;
  // 섭외: 데뷔 뒤 공백기 · 진행 중인 섭외 없음 · 지난 섭외에서 minGap일
  const last = life.masked.at(-1)?.offerDay ?? null;
  if (debutedNow(st) && gapNow(st) && !activeShow(life) && st.members.length && (last === null || st.day + 1 - last >= X.minGap)
    && lifeRng(st, 'maskedOffer', st.day).next() < X.chancePerDay) {
    life.masked.push({ id: `mk${st.day + 1}`, offerDay: st.day + 1, status: 'offer', members: [], recordDay: null, airDay: null, results: [], leak: null, factor: 1, seen: [] });
  }
  for (const s of life.masked) {
    if (s.status === 'offer' && st.day >= s.offerDay + X.answerDays - 1) { s.status = 'expired'; brief(st, M().expired); }
    if (s.status === 'picked' && s.recordDay !== null && st.day === s.recordDay) recordMasked(st, s, R);
    if (s.status === 'recorded' && s.leak && s.leak.choice === null && s.airDay !== null && st.day >= s.airDay) answerLeak(st, s.id, 'ignore', R, true); // 답 없으면 모른 척
    if (s.status === 'recorded' && s.airDay !== null && st.day === s.airDay) airMasked(st, s, R);
  }
  if (life.masked.length > 8) life.masked.splice(0, life.masked.length - 8);
}

export function answerMasked(st: GameState, id: string, members: string[], R: Rules): PickError | null {
  const s = st.life?.masked.find((x) => x.id === id);
  if (!s) return '없음';
  if (s.status !== 'offer') return '단계';
  if (!members.length) { s.status = 'declined'; brief(st, M().decline); note(st, R, 'LIFE/masked', 'no', 'offer'); note(st, R, 'LIFE/masked'); return null; }
  if (members.length > L(R).masked.pickMax) return '인원';
  if (members.some((m) => !st.members.some((x) => x.id === m))) return '없는 멤버';
  s.members = [...new Set(members)];
  s.status = 'picked';
  s.recordDay = st.day + L(R).masked.leadDays;
  note(st, R, 'LIFE/masked', 'go', 'offer'); note(st, R, 'LIFE/masked');
  return null;
}

/** 라운드 판정: 보컬(숨김) + 운 ≥ 문턱이면 통과. 떨어진 라운드에서 가면을 벗음. */
export function recordMasked(st: GameState, s: MaskedShow, R: Rules): void {
  const X = L(R).masked;
  s.status = 'recorded';
  s.airDay = st.day + X.airLag;
  s.results = [];
  for (const id of s.members) {
    const m = st.members.find((x) => x.id === id);
    if (!m) continue;
    const rng = lifeRng(st, 'masked', s.id, id);
    let reached = 0;
    for (const need of X.rounds) {
      if (m.skills.vocal + (rng.next() - 0.5) * X.luck >= need) reached++;
      else break;
    }
    s.results.push({ member: id, reached, king: reached >= X.rounds.length });
  }
  // 비밀 유지: 녹화 뒤 정체가 샐 수 있음(말수 기질 숨김). 새면 공개 전 어느 밤에 BUZZ 글 → 대응 장면
  for (const id of s.members) {
    const m = st.members.find((x) => x.id === id);
    if (!m || s.leak) continue;
    const p = X.leak.base + Math.max(0, m.temper.talk - 50) * X.leak.perTalk;
    if (lifeRng(st, 'leak', s.id, id).next() < p) s.leak = { member: id, day: st.day + Math.max(1, Math.floor(X.airLag / 2)), choice: null };
  }
  brief(st, say(st, M().recorded, undefined, { 이름: s.members.map((id) => nameOf(st, id)).filter(Boolean).join(' · ') || '멤버' }));
}

/** 비밀이 샌 날 밤(대기열에 뜸)에 답. */
export function answerLeak(st: GameState, id: string, choice: 'hush' | 'ignore' | 'tease', R: Rules, auto = false): boolean {
  const s = st.life?.masked.find((x) => x.id === id);
  if (!s?.leak || s.leak.choice !== null || s.status !== 'recorded') return false;
  const K = L(R).masked.leak;
  s.leak.choice = choice;
  if (!auto) note(st, R, 'LIFE/masked', choice, 'leak');
  const who = s.leak.member;
  const key = `life:masked:${s.id}:leak`;
  if (choice === 'hush') { s.factor = K.hush.factor; apply(st, R, key, 'masked_hush', st.members.some((m) => m.id === who) ? [{ kind: 'mgr', member: who, axis: 'guard', by: K.hush.guard }] : []); }
  else if (choice === 'ignore') s.factor = K.ignore.factor;
  else { s.factor = K.tease.factor; apply(st, R, key, 'masked_tease', [{ kind: 'group', key: 'popularity', by: K.tease.popularity }, { kind: 'company', key: 'trust', by: K.tease.trust }]); }
  return true;
}
/** 샌 글이 오늘(또는 전에) 떴는지 — 화면 대기열. */
export const leakOpen = (st: GameState, s: MaskedShow) => s.status === 'recorded' && !!s.leak && s.leak.choice === null && st.day >= s.leak.day;

/** 공개 회차: 대중 인지(라이트 팬 = 인기) ↑ · BUZZ 화제 · 기사. 새었으면 효과가 줄어듦. */
export function airMasked(st: GameState, s: MaskedShow, R: Rules): void {
  const G = L(R).masked.gain;
  s.status = 'aired';
  const deltas: Delta[] = s.results.filter((r) => st.members.some((m) => m.id === r.member))
    .map((r) => ({ kind: 'group' as const, key: 'popularity' as const, by: (G.reveal + r.reached * G.popularityPerRound) * s.factor }));
  deltas.push({ kind: 'group', key: 'opinion', by: G.opinion * s.factor });
  apply(st, R, `life:masked:${s.id}:air`, 'masked_air', deltas);
  // 숨은 대중 인지(활동기 pub)도 조금
  const a = st.activity;
  if (a) for (const r of s.results) a.pub[r.member] = clamp((a.pub[r.member] ?? 0) + (G.reveal + r.reached * G.popularityPerRound) * s.factor);
  const top = [...s.results].sort((x, y) => y.reached - x.reached)[0];
  if (top) {
    if (feedOpen(st, R)) addSignal(st, R, 'masked_reveal', [top.member]);
    newsLine(st, `masked:${s.id}`, say(st, M().news, top.member, { 쇼: M().show }));
  }
}

// ── 밤 · 화면 대기열 ────────────────────────────────
export function annualNight(st: GameState, R: Rules): void {
  const life = ensureLife(st);
  sportsNight(st, life, R);
  maskedNight(st, life, R);
  // 샌 글: 그날 밤 BUZZ에 남김(장면은 다음 아침 대기열)
  for (const s of life.masked) {
    if (s.status === 'recorded' && s.leak && s.leak.choice === null && st.day + 1 === s.leak.day && feedOpen(st, R)) addSignal(st, R, 'masked_leak', [s.leak.member]);
  }
}

export type AnnualScene =
  | { kind: 'sportsInvite'; e: SportsEvent }
  | { kind: 'sportsResult'; e: SportsEvent }
  | { kind: 'maskedOffer'; s: MaskedShow }
  | { kind: 'maskedLeak'; s: MaskedShow }
  | { kind: 'maskedRecord'; s: MaskedShow }
  | { kind: 'maskedAir'; s: MaskedShow };

/** 지금 보여 줄 장면 하나(순서: 비밀 유지 → 초대 → 섭외 → 결과). */
export function pendingAnnual(st: GameState): AnnualScene | null {
  const life = st.life;
  if (!life) return null;
  const leak = life.masked.find((s) => leakOpen(st, s));
  if (leak) return { kind: 'maskedLeak', s: leak };
  const inv = life.sports.find((e) => e.status === 'invited' && st.day < e.day);
  if (inv) return { kind: 'sportsInvite', e: inv };
  const off = life.masked.find((s) => s.status === 'offer' && st.day >= s.offerDay);
  if (off) return { kind: 'maskedOffer', s: off };
  const res = life.sports.find((e) => e.status === 'done' && !e.seen);
  if (res) return { kind: 'sportsResult', e: res };
  const rec = life.masked.find((s) => (s.status === 'recorded' || s.status === 'aired') && !s.seen.includes('record'));
  if (rec) return { kind: 'maskedRecord', s: rec };
  const air = life.masked.find((s) => s.status === 'aired' && !s.seen.includes('air'));
  if (air) return { kind: 'maskedAir', s: air };
  return null;
}
export function seenAnnual(st: GameState, sc: AnnualScene): void {
  if (sc.kind === 'sportsResult') sc.e.seen = true;
  if (sc.kind === 'maskedRecord') sc.s.seen.push('record');
  if (sc.kind === 'maskedAir') sc.s.seen.push('air');
}

// ── 화면용 글(숨김 값 없음) ───────────────────────────
export interface AnnualView { title: string; kicker: string; lines: string[]; hint: string | null; pick: { max: number; members: { id: string; name: string; note: string }[] } | null; choices: { id: string; label: string }[] }

const band = (v: number) => (v >= 60 ? '넉넉' : v >= 35 ? '보통' : '바닥');

export function annualView(st: GameState, sc: AnnualScene, R: Rules): AnnualView {
  const X = S(), K = M();
  if (sc.kind === 'sportsInvite') {
    return {
      title: `${sc.e.name} ${X.show}`, kicker: `초대 · 녹화까지 ${Math.max(0, sc.e.day - st.day)}일`,
      lines: [say(st, X.invite, undefined, { 특집: sc.e.name, 대회: X.show })], hint: X.pickHint,
      pick: { max: L(R).sports.pickMax, members: st.members.map((m) => ({ id: m.id, name: m.name, note: `체력 ${band(m.state.stamina)} · 의욕 ${band(m.state.motivation)}` })) },
      choices: [{ id: 'go', label: '참가 신청' }, { id: 'no', label: '이번 대회 불참' }],
    };
  }
  if (sc.kind === 'sportsResult') {
    const e = sc.e;
    const lines = e.rounds.map((w, i) => say(st, w ? X.roundWin : X.roundLose, undefined, { 종목: X.events[i] ?? '종목' }));
    if (e.medal) lines.push(say(st, X.result, undefined, { 특집: e.name, 메달: X.medal[e.medal] }), e.medal === 'last' ? X.lastLine : X.medalLine);
    for (const id of e.hurt) lines.push(say(st, X.hurt, id));
    return { title: `${e.name} ${X.show}`, kicker: e.members.map((id) => nameOf(st, id)).filter(Boolean).join(' · '), lines, hint: null, pick: null, choices: [{ id: 'ok', label: '확인' }] };
  }
  if (sc.kind === 'maskedOffer') {
    return {
      title: K.show, kicker: '섭외', lines: [say(st, K.offer, undefined, { 쇼: K.show })], hint: K.pickHint,
      pick: { max: L(R).masked.pickMax, members: st.members.map((m) => ({ id: m.id, name: m.name, note: '' })) },
      choices: [{ id: 'go', label: '출연 멤버 선택' }, { id: 'no', label: '출연 거절' }],
    };
  }
  if (sc.kind === 'maskedLeak') {
    return { title: K.show, kicker: '비밀 유지', lines: [say(st, K.leak, sc.s.leak!.member, { 쇼: K.show })], hint: null, pick: null, choices: K.leakChoices.map((c) => ({ id: c.id, label: c.label })) };
  }
  const s = sc.s;
  const lines: string[] = [];
  for (const r of s.results) {
    const nm = nameOf(st, r.member) || '멤버';
    const rs = K.rounds.slice(0, r.reached).map((rd) => say(st, K.pass, undefined, { 라운드: rd }));
    lines.push(`${nm} — ${[...rs, r.king ? K.king : say(st, K.out, undefined, { 라운드: K.rounds[r.reached] ?? K.rounds.at(-1)! })].join(' ')}`);
  }
  if (sc.kind === 'maskedRecord') return { title: K.show, kicker: '녹화', lines, hint: null, pick: null, choices: [{ id: 'ok', label: '확인' }] };
  const top = [...s.results].sort((x, y) => y.reached - x.reached)[0];
  const spoiled = s.factor < 1 && s.leak?.choice !== 'hush';
  return {
    title: K.show, kicker: '공개 회차', hint: null, pick: null, choices: [{ id: 'ok', label: '확인' }],
    lines: [spoiled ? K.revealSpoiled : say(st, K.reveal, top?.member, { 쇼: K.show }), ...lines],
  };
}

// ── 개발자 도구 ─────────────────────────────────────
/** 운동대회 초대 · 복면 예능 섭외를 지금 띄움(화면 검사용). */
export function devAnnual(st: GameState, kind: 'sports' | 'masked', R: Rules): void {
  const life = ensureLife(st);
  if (kind === 'sports') {
    const key = `dev.${st.day}`;
    if (!life.sports.some((e) => e.key === key)) life.sports.push({ key, name: S().names[0]!, day: st.day + L(R).sports.leadDays, status: 'invited', members: [], rounds: [], medal: null, hurt: [], seen: false });
  } else if (!activeShow(life)) {
    life.masked.push({ id: `mkdev${st.day}`, offerDay: st.day, status: 'offer', members: [], recordDay: null, airDay: null, results: [], leak: null, factor: 1, seen: [] });
  }
}
/** 개발자 도구(화면 시험): 정해진 끝의 운동대회 결과 하나(효과는 더하지 않음). */
export function devSportsEnd(st: GameState, end: '금' | '은' | '동' | '꼴찌' | '다침'): void {
  const wins = { 금: 3, 은: 2, 동: 1, 꼴찌: 0, 다침: 1 }[end];
  const medal = wins === 3 ? 'gold' : wins === 2 ? 'silver' : wins === 1 ? 'bronze' : 'last';
  const members = st.members.slice(1, 3).map((m) => m.id);
  const life = ensureLife(st);
  life.sports = life.sports.filter((e) => !e.key.startsWith('dev'));
  life.sports.push({ key: `dev.end.${st.day}`, name: S().names[0]!, day: st.day, status: 'done', members, rounds: [0, 1, 2].map((i) => i < wins), medal, hurt: end === '다침' ? members.slice(0, 1) : [], seen: false });
}
/** 개발자 도구(화면 시험): 녹화 · 정체가 샘 · 공개 회차 장면을 바로 띄움. */
export function devMaskedStage(st: GameState, kind: '녹화' | '샘' | '공개', R: Rules): void {
  const life = ensureLife(st);
  life.masked = life.masked.filter((x) => !x.id.startsWith('mkdev'));
  const [a, b] = st.members.map((m) => m.id);
  const s: MaskedShow = { id: `mkdev${st.day}`, offerDay: st.day, status: 'recorded', members: [a!, b!], recordDay: st.day, airDay: st.day + L(R).masked.airLag, results: [{ member: a!, reached: 4, king: true }, { member: b!, reached: 1, king: false }], leak: null, factor: 1, seen: [] };
  if (kind === '샘') { s.leak = { member: a!, day: st.day, choice: null }; s.seen = ['record']; }
  if (kind === '공개') { s.status = 'aired'; s.seen = ['record']; }
  life.masked.push(s);
}
