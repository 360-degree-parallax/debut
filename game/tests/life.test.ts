// DEC-093: 탈퇴 장치 · 기사 대응 · 연례 행사(명절 운동대회 · 연말 시상식 · 복면 노래 예능).
import { describe, expect, it } from 'vitest';
import { ensureActivity, activityNight } from '../src/core/activity';
import { answerLeak, answerMasked, annualView, pendingAnnual, runSports, sportsDaysOf, answerSports, recordMasked, airMasked } from '../src/core/annual';
import { RULES, TEST_FIXTURE as F, type Rules } from '../src/core/config';
import { exitMoney, exitNeedDays, exitTalk, exitView, closeExit, refillOpen } from '../src/core/exit';
import { forceIncident } from '../src/core/incidents';
import { LIFE_TEXT, ensureLife, type LifeRules } from '../src/core/life';
import { lifeNight, pendingLife } from '../src/core/life-night';
import type { GameState } from '../src/core/model';
import { castStage, routeBlock } from '../src/core/opening';
import { pressHint, pressOnIncident, resurface } from '../src/core/press';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import { act } from '../src/game';

const R = RULES;
const HIDDEN = /라포|가드|크랙|콤비|배틀|로열|케미|기질|화법|포텐|말수|보컬 실력|사실 여부|truth|숨김/;
const DIGIT = /[0-9]/;

/** life 값 일부만 바꾼 규칙(시험용). */
function withLife(patch: (l: LifeRules) => void): Rules {
  const life = JSON.parse(JSON.stringify(R.life)) as LifeRules;
  patch(life);
  return { ...R, life };
}
function game(seed = 7): GameState {
  const st = newGame(seed, F.memberIds, R, F);
  st.company.debutDay = 0;
  return st;
}
/** 한 멤버를 바닥 + 라포 낮음으로 붙잡아 두고 밤을 n번. */
function sink(st: GameState, id: string, n: number, RR: Rules = R) {
  for (let i = 0; i < n; i++) {
    const m = st.members.find((x) => x.id === id);
    if (m) { m.state.motivation = 10; m.state.mental = 15; st.rel.mgr[id]!.rapport = 30; }
    lifeNight(st, RR);
    st.day++;
  }
}

describe('탈퇴 장치', () => {
  it('신호 세 번(채팅 조용 · 연습 빠짐 · BUZZ 표정)이 먼저 오고, 그 뒤에야 「할 얘기 있어요」', () => {
    const st = game();
    const id = st.members[0]!.id;
    const need = exitNeedDays(st, id, R);
    expect(need).toBe(R.life.exit.days);
    const seen: number[] = [];
    for (let d = 1; d <= need; d++) {
      sink(st, id, 1);
      seen.push(st.life!.signals[id] ?? 0);
      if (d < need) expect(st.life!.exit, `${d}일째`).toBeNull();
    }
    expect(Math.max(...seen)).toBe(3);
    const firstExit = seen.indexOf(3);
    expect(firstExit).toBeLessThan(need - 1); // 세 번째 신호 뒤에 사건
    expect(st.life!.exit?.member).toBe(id);
    expect(pendingLife(st)).toEqual({ kind: 'exit' });
    // 신호가 실제로 남음: 채팅방 조용한 줄 · 브리핑 줄 · BUZZ 신호
    expect(st.chat!.threads.some((t) => t.room === id && t.tpl === 'life_quiet')).toBe(true);
    expect(st.chat!.sulk[id]).toBe(true);
    expect(st.feed?.signals.some((s) => s.kind === 'exit_face' && s.members.includes(id))).toBe(true);
  });

  it('바닥이 아니면 쌓이지 않음 · 라포가 높으면 오래 바닥이어도 안 옴', () => {
    const st = game();
    const id = st.members[0]!.id;
    for (let i = 0; i < 40; i++) {
      const m = st.members[0]!;
      m.state.motivation = 10; m.state.mental = 15;
      st.rel.mgr[id]!.rapport = 70;
      lifeNight(st, R); st.day++;
    }
    expect(st.life!.exit).toBeNull();
    expect(st.life!.signals[id] ?? 0).toBe(0);
  });

  it('대화: 맞는 답이면 남고 라포 ↑ · 약속은 기록되고, 어기면 다음 위기가 더 빨리 옴', () => {
    const RR = withLife((l) => { l.exit.talk = { ...l.exit.talk, fit: 1, near: 1, max: 1 }; });
    const st = game();
    const id = st.members[0]!.id;
    sink(st, id, R.life.exit.days + 1, RR);
    expect(st.life!.exit).not.toBeNull();
    const rap = st.rel.mgr[id]!.rapport;
    expect(exitTalk(st, 'promise', RR)).toBeNull();
    expect(st.life!.exit!.result).toBe('stay');
    expect(st.rel.mgr[id]!.rapport).toBeGreaterThan(rap);
    expect(st.members.some((m) => m.id === id)).toBe(true);
    expect(st.life!.promises).toHaveLength(1);
    expect(closeExit(st)).toBe(true);
    // 약속한 날까지 그대로 바닥 → 깨짐 · 기억 · 다음 위기 날수 ↓
    const before = exitNeedDays(st, id, RR);
    sink(st, id, R.life.exit.promise.days + 1, RR);
    expect(st.life!.promises[0]!.status).toBe('broken');
    expect(st.memories.some((m) => m.owner === id && m.tag === '약속_깨짐')).toBe(true);
    expect(exitNeedDays(st, id, RR)).toBeLessThan(before);
  });

  it('약속을 지키면 기억 「약속_지킴」 · 위기 날수 그대로', () => {
    const RR = withLife((l) => { l.exit.talk = { ...l.exit.talk, fit: 1, near: 1, max: 1 }; });
    const st = game();
    const id = st.members[0]!.id;
    sink(st, id, R.life.exit.days + 1, RR);
    exitTalk(st, 'promise', RR);
    closeExit(st);
    for (let i = 0; i <= R.life.exit.promise.days; i++) {
      const m = st.members[0]!; m.state.motivation = 70; m.state.mental = 70;
      lifeNight(st, RR); st.day++;
    }
    expect(st.life!.promises[0]!.status).toBe('kept');
    expect(st.memories.some((m) => m.owner === id && m.tag === '약속_지킴')).toBe(true);
    expect(exitNeedDays(st, id, RR)).toBe(R.life.exit.days);
  });

  it('대화가 안 되면 돈(계약 조건): 남지만 가드 · 라포는 그대로, 장부에서 매달 빠지고 다음엔 더 약함', () => {
    const RR = withLife((l) => { l.exit.talk = { ...l.exit.talk, fit: 0, near: 0, wrong: 0, perAptPoint: 0, perMindLevel: 0 }; l.exit.money.chance = 1; });
    const st = game();
    const id = st.members[1]!.id;
    sink(st, id, R.life.exit.days + 1, RR);
    expect(exitTalk(st, 'endure', RR)).toBeNull();
    expect(st.life!.exit!.step).toBe('money');
    const guard = st.rel.mgr[id]!.guard, rap = st.rel.mgr[id]!.rapport;
    expect(exitMoney(st, 'share', RR)).toBeNull();
    expect(st.life!.exit!.result).toBe('money');
    expect(st.rel.mgr[id]!.guard).toBe(guard);
    expect(st.rel.mgr[id]!.rapport).toBe(rap);
    expect(st.life!.contracts).toHaveLength(1);
    expect(exitNeedDays(st, id, RR)).toBeLessThan(R.life.exit.days);
    closeExit(st);
    const bal = st.company.balance;
    lifeNight(st, RR);
    expect(st.company.balance).toBeLessThan(bal);
    expect(st.ledger!.out['계약 조건']).toBeGreaterThan(0);
  });

  it('못 잡으면 정말 나감: 팀 ↓ · 기사 · 남은 멤버 관계 사건 · 보충 캐스팅이 열림(방출 버튼은 없음)', () => {
    const RR = withLife((l) => { l.exit.talk = { ...l.exit.talk, fit: 0, near: 0, wrong: 0, perAptPoint: 0, perMindLevel: 0 }; });
    const st = game();
    st.opening = { stage: 'done', pools: { street: ['x'], audition: [], released: [] }, offers: [], joined: {}, skipTips: true, step: 0, extensions: 0 };
    const id = st.members[2]!.id;
    const n = st.members.length;
    sink(st, id, R.life.exit.days + 1, RR);
    exitTalk(st, 'dream', RR);
    expect(exitMoney(st, 'let', RR)).toBeNull();
    expect(st.members).toHaveLength(n - 1);
    expect(st.rel.mgr[id]).toBeUndefined();
    expect(st.life!.left.map((x) => x.member)).toContain(id);
    expect(st.incidents.some((i) => i.id === 'exit_after' && i.status === 'open')).toBe(true);
    expect(st.inbox.some((m) => m.channel === 'news' && m.id.startsWith('life:exit'))).toBe(true);
    expect(refillOpen(st, R)).toBe(true);
    expect(castStage(st, R)).toBe(true);
    expect(routeBlock(st, 'street', R)).not.toBe('닫힘');
    expect(Object.keys(act.life).some((k) => /kick|fire|release|방출/.test(k))).toBe(false);
  });

  it('탈퇴 대화 화면 글에 숫자 · 숨김 값 이름이 없음', () => {
    const st = game();
    const id = st.members[0]!.id;
    sink(st, id, R.life.exit.days + 1);
    const v = exitView(st, R)!;
    const text = [v.title, v.open, ...v.reasons, ...v.talk.map((o) => o.label), ...v.lines].join('\n');
    expect(text).not.toMatch(DIGIT);
    expect(text).not.toMatch(HIDDEN);
    expect(v.reasons.length).toBeGreaterThan(0);
  });
});

describe('기사 대응', () => {
  const open = (st: GameState, id = 'rumor_article') => forceIncident(st, id, [st.members[0]!.id])!;

  it('기사 사건 셋은 선택지가 덮기 · 밝히기 · 기다리기로 같고, 시한이 지나면 기다리기', async () => {
    const { incidentDef } = await import('../src/core/incidents');
    for (const id of ['rumor_article', 'opinion_drop', 'live_slip']) {
      const d = incidentDef(id)!;
      expect(d.press, id).toBeTruthy();
      expect(d.options.map((o) => o.id)).toEqual(['cover', 'reveal', 'wait']);
      expect(d.default).toEqual({ fixed: 'wait' });
    }
  });

  it('덮기: 돈이 들고 멤버 가드 ↑ · 나중에 다시 터지면 더 크게(「덮었다」)', () => {
    const st = game();
    st.company.balance = 10_000_000;
    const id = st.members[0]!.id;
    const g = st.rel.mgr[id]!.guard;
    const inc = open(st);
    const c = pressOnIncident(st, R, inc, 'cover')!;
    expect(st.company.balance).toBe(10_000_000 - R.life.press.cover.cost);
    expect(st.rel.mgr[id]!.guard).toBeGreaterThan(g);
    const op = st.group.opinion;
    // 시한 전엔 안 터짐, 기간 안에서 확률 1이면 터짐
    const RR = withLife((l) => { l.press.resurface.chancePerDay = 1; });
    lifeNight(st, RR);
    expect(c.resurfaced).toBe(false);
    st.day += R.life.press.resurface.after;
    lifeNight(st, RR);
    expect(c.resurfaced).toBe(true);
    expect(op - st.group.opinion).toBeGreaterThanOrEqual(Math.abs(R.life.press.resurface.opinion) - 0.01);
    expect(st.inbox.some((m) => m.text.includes('덮었다'))).toBe(true);
  });

  it('덮기: 잔고가 모자라면 인맥(신임만)을 씀 — 손해 없는 길 없음', () => {
    const st = game();
    st.company.balance = 0;
    const tr = st.company.trust, mgr = JSON.stringify(st.manager);
    pressOnIncident(st, R, open(st), 'cover');
    expect(st.company.trust).toBeLessThan(tr);
    expect(JSON.stringify(st.manager)).toBe(mgr); // 매니저 기력은 없으므로 매니저 값은 그대로
  });

  it('밝히기: 사실이면 라이트(인기) ↓ · 코어(팬덤) ↑ · 라포 ↑, 아니면 해명이 바로 이김', () => {
    const T = withLife((l) => { l.press.truth = { scandal: 1, past: 1, slip: 1 }; });
    const st = game();
    const id = st.members[0]!.id;
    const p0 = st.group.popularity, f0 = st.group.fandom, r0 = st.rel.mgr[id]!.rapport;
    pressOnIncident(st, T, open(st), 'reveal');
    expect(st.group.popularity).toBeLessThan(p0);
    expect(st.group.fandom).toBeGreaterThan(f0);
    expect(st.rel.mgr[id]!.rapport).toBeGreaterThan(r0);
    const N = withLife((l) => { l.press.truth = { scandal: 0, past: 0, slip: 0 }; });
    const s2 = game();
    const o0 = s2.group.opinion;
    pressOnIncident(s2, N, open(s2), 'reveal');
    expect(s2.group.opinion).toBeGreaterThan(o0);
  });

  it('기다리기: 여론이 혼자 흘러감 — 사실이 아니면 가라앉고, 사실이면 커지되 팬덤이 크면 덜', () => {
    const run = (truth: number, fandom: number) => {
      const RR = withLife((l) => { l.press.truth = { scandal: truth, past: truth, slip: truth }; });
      const st = game();
      st.group.fandom = fandom;
      st.group.opinion = 50;
      pressOnIncident(st, RR, open(st), 'wait');
      for (let i = 0; i < R.life.press.wait.days; i++) { lifeNight(st, RR); st.day++; }
      return st.group.opinion - 50;
    };
    expect(run(0, 30)).toBeGreaterThan(0);
    expect(run(1, 10)).toBeLessThan(0);
    expect(run(1, 80)).toBeGreaterThan(run(1, 10));
  });

  it('사건 답 흐름(act.choose)으로도 이어짐 · 다시 터짐 글', () => {
    const st = game();
    const inc = open(st);
    act.choose(st, inc.uid, 'cover');
    const c = st.life!.press.find((x) => x.uid === inc.uid)!;
    expect(c.choice).toBe('cover');
    resurface(st, c, R);
    expect(st.life!.brief.join(' ')).toContain('덮었다');
  });

  it('기사 대응 안내 글에 숫자 · 숨김 값(사실 여부)이 없음', () => {
    const st = game();
    const h = pressHint(st, 'rumor_article', R)!;
    const text = [h.kind, ...h.lines.map((l) => l.text)].join('\n');
    expect(text).not.toMatch(DIGIT);
    expect(text).not.toMatch(HIDDEN);
    expect(pressHint(st, 'sick', R)).toBeNull();
  });
});

describe('명절 운동대회', () => {
  it('해마다 두 번(설 · 추석) · 초대가 녹화 전에 옴(데뷔 뒤)', () => {
    const RR = withLife((l) => { l.sports.skipChance = 0; });
    for (let y = 0; y < 3; y++) {
      const d = sportsDaysOf(y, R);
      expect(d).toHaveLength(2);
      for (const x of d) { expect(x.day).toBeGreaterThanOrEqual(y * 364); expect(x.day).toBeLessThan((y + 1) * 364); }
    }
    const st = game();
    for (let i = 0; i < 364; i++) {
      lifeNight(st, RR);
      const inv = st.life!.sports.find((e) => e.status === 'invited');
      if (inv) expect(inv.day - st.day).toBeGreaterThan(0);
      if (inv) answerSports(st, inv.key, [], RR); // 이번엔 쉼
      st.day++;
    }
    expect(st.life!.sports.filter((e) => e.key.startsWith('0.'))).toHaveLength(2);
  });

  it('메달이면 팬 · 의욕 ↑, 꼴찌면 의욕 ↓ — 실력 숫자가 아니라 체력 · 의욕 · 운', () => {
    const st = game();
    const a = st.members[0]!;
    a.state.stamina = 100; a.state.motivation = 100;
    const life = ensureLife(st);
    life.sports.push({ key: 't.0', name: '설 특집', day: st.day, status: 'invited', members: [], rounds: [], medal: null, hurt: [], seen: false });
    expect(answerSports(st, 't.0', [a.id], R)).toBeNull();
    const f0 = st.group.fandom;
    runSports(st, life.sports[0]!, R);
    expect(life.sports[0]!.medal).toBe('gold');
    expect(st.group.fandom).toBeGreaterThan(f0);
    for (const k of Object.keys(a.skills) as (keyof typeof a.skills)[]) a.skills[k] = 100; // 실력은 상관없음
    a.state.stamina = 0; a.state.motivation = 20;
    life.sports.push({ key: 't.1', name: '추석 특집', day: st.day, status: 'picked', members: [a.id], rounds: [], medal: null, hurt: [], seen: false });
    runSports(st, life.sports[1]!, R);
    expect(life.sports[1]!.medal).toBe('last');
    expect(a.state.motivation).toBeLessThan(20);
  });

  it('체력이 낮은 멤버를 내보내면 다칠 수 있음 → 부상 사건', () => {
    const RR = withLife((l) => { l.sports.injury.chance = 1; });
    const st = game();
    const a = st.members[0]!;
    a.state.stamina = 10;
    const life = ensureLife(st);
    life.sports.push({ key: 'h.0', name: '설 특집', day: st.day, status: 'picked', members: [a.id], rounds: [], medal: null, hurt: [], seen: false });
    runSports(st, life.sports[0]!, RR);
    expect(life.sports[0]!.hurt).toContain(a.id);
    expect(st.incidents.some((i) => i.id === 'sports_injury' && i.members.includes(a.id) && i.blocking)).toBe(true);
  });

  it('초대 · 결과 화면 글에 숨김 값이 없음(상태는 말로만)', () => {
    const st = game();
    const life = ensureLife(st);
    life.sports.push({ key: 'v.0', name: '설 특집', day: st.day + 5, status: 'invited', members: [], rounds: [], medal: null, hurt: [], seen: false });
    const sc = pendingAnnual(st)!;
    expect(sc.kind).toBe('sportsInvite');
    const v = annualView(st, sc, R);
    const text = [v.title, ...v.lines, v.hint ?? '', ...v.pick!.members.map((m) => m.note)].join('\n');
    expect(text).not.toMatch(HIDDEN);
    expect(v.pick!.members.map((m) => m.note).join('')).not.toMatch(DIGIT);
  });
});

describe('연말 시상식', () => {
  it('상 3종(신인상 · 인기상 · 본상) · 첫 해는 신인상, 그 뒤 본상 · 못 받으면 멤버 반응 글', () => {
    const big = (st: GameState) => {
      st.day = R.activity.award.day + (st.company.debutDay! < 300 ? 364 : 0);
      const a = ensureActivity(st, R, F)!;
      a.year = { year: Math.floor(st.day / 364), nominee: 20, win: 10, shows: 40, top10: 8, fans: 50000 };
      st.group.popularity = 100;
      for (const m of st.members) a.core[m.id] = 300; // 큰 팬덤(인기상 문턱을 넉넉히 넘게, DEC-094 값 기준)
      activityNight(st, R, F);
      return a.awards.flatMap((x) => x.prizes ?? []);
    };
    const rookie = game();
    rookie.company.debutDay = 300;
    const r1 = big(rookie);
    expect(r1).toContain('신인상');
    expect(r1).toContain('인기상');
    expect(r1).not.toContain('본상');
    const vet = game();
    vet.company.debutDay = 0;
    const r2 = big(vet);
    expect(r2).toContain('본상');
    expect(r2).toContain('인기상');
    expect(new Set([...r1, ...r2])).toEqual(new Set(LIFE_TEXT.awards.kinds));
    const s2 = game();
    s2.company.debutDay = 300;
    s2.day = R.activity.award.day;
    const b = ensureActivity(s2, R, F)!;
    b.year = { year: 0, nominee: 0, win: 0, shows: 0, top10: 0, fans: 0 };
    s2.group.popularity = 0;
    activityNight(s2, R, F);
    expect(b.awards.every((x) => !x.prize && (x.prizes ?? []).length === 0)).toBe(true);
    const lines = b.awards.flatMap((x) => x.lines ?? []);
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.join('\n')).not.toMatch(HIDDEN);
  });
});

describe('복면 노래 예능', () => {
  const RR = withLife((l) => { l.masked.chancePerDay = 1; l.masked.leak.base = 0; l.masked.leak.perTalk = 0; });

  it('공백기에 섭외 → 고름 → 녹화(보컬로 라운드) → 공개 회차: 인기 ↑ · BUZZ 화제', () => {
    const st = game();
    st.activity = null;
    st.mode = 'offseason';
    lifeNight(st, RR);
    st.day++;
    const sc = pendingAnnual(st)!;
    expect(sc.kind).toBe('maskedOffer');
    const show = st.life!.masked[0]!;
    const singer = st.members[0]!;
    singer.skills.vocal = 95;
    expect(answerMasked(st, show.id, [singer.id], RR)).toBeNull();
    for (let i = 0; i < RR.life.masked.leadDays; i++) { lifeNight(st, RR); st.day++; }
    lifeNight(st, RR); // 녹화 날 밤
    expect(show.status).toBe('recorded');
    expect(show.results[0]!.reached).toBeGreaterThan(0);
    const p0 = st.group.popularity;
    st.day = show.airDay!;
    lifeNight(st, RR);
    expect(show.status).toBe('aired');
    expect(st.group.popularity).toBeGreaterThan(p0);
    expect(st.feed?.signals.some((s) => s.kind === 'masked_reveal')).toBe(true);
    expect(st.inbox.some((m) => m.id.startsWith('life:masked'))).toBe(true);
  });

  it('비밀이 새면 장면이 뜨고, 답에 따라 공개 효과가 줄어듦', () => {
    const L2 = withLife((l) => { l.masked.leak.base = 1; });
    const st = game();
    const life = ensureLife(st);
    const id = st.members[0]!.id;
    life.masked.push({ id: 'mk1', offerDay: st.day, status: 'offer', members: [], recordDay: null, airDay: null, results: [], leak: null, factor: 1, seen: [] });
    answerMasked(st, 'mk1', [id], L2);
    const s = life.masked[0]!;
    recordMasked(st, s, L2);
    expect(s.leak).not.toBeNull();
    st.day = s.leak!.day;
    expect(pendingAnnual(st)?.kind).toBe('maskedLeak');
    expect(answerLeak(st, 'mk1', 'tease', L2)).toBe(true);
    expect(s.factor).toBe(R.life.masked.leak.tease.factor);
    const p0 = st.group.popularity;
    airMasked(st, s, L2);
    const spoiled = st.group.popularity - p0;
    // 안 샌 판과 비교
    const s2 = game();
    const l2 = ensureLife(s2);
    l2.masked.push({ ...s, id: 'mk2', status: 'recorded', leak: null, factor: 1, seen: [] });
    const q0 = s2.group.popularity;
    airMasked(s2, l2.masked[0]!, L2);
    expect(s2.group.popularity - q0).toBeGreaterThan(spoiled);
  });

  it('섭외 · 녹화 · 공개 화면 글에 숫자(라운드 번호 말고) · 숨김 값이 없음', () => {
    const st = game();
    const life = ensureLife(st);
    life.masked.push({ id: 'mk9', offerDay: st.day, status: 'aired', members: [st.members[0]!.id], recordDay: st.day, airDay: st.day, results: [{ member: st.members[0]!.id, reached: 2, king: false }], leak: null, factor: 1, seen: [] });
    for (const kind of ['maskedRecord', 'maskedAir'] as const) {
      const sc = pendingAnnual(st)!;
      expect(sc.kind).toBe(kind);
      const v = annualView(st, sc, R);
      const text = [v.title, ...v.lines].join('\n').replace(/[0-9]라운드/g, '');
      expect(text).not.toMatch(DIGIT);
      expect(text).not.toMatch(HIDDEN);
      act.life.seen(st, sc);
    }
  });
});

describe('저장', () => {
  it('life 칸이 저장 · 불러오기를 거쳐도 같음(저장 6판 선택 칸)', () => {
    const st = game();
    sink(st, st.members[0]!.id, 10);
    const back = deserialize(serialize(st));
    expect(back.life).toEqual(st.life);
    const old = game();
    delete old.life;
    expect(deserialize(serialize(old)).life ?? null).toBeNull();
  });
});
