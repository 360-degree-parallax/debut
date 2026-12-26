// DEC-117 흐름(새 저장 opening.flow 'fixed4'만): NHF 선데뷔 · 평가 장면 · 아침 창 하나 · DAY 6 섭외 제안. 옛 저장은 그대로.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { activityNight, ensureActivity, rivalDebutNews } from '../src/core/activity';
import { endDay } from '../src/core/day';
import { ensureFeed, feedNight } from '../src/core/feed';
import { fwPick } from '../src/core/firstweek';
import { castVisible, ensureFixedOffer, offer4Card } from '../src/core/fixed-offer';
import { ensureHand } from '../src/core/hand';
import { MORNING_ORDER, evalView, morningKinds, pickMorning, type MorningKind } from '../src/core/morning';
import { CORE_SKILLS, type GameState } from '../src/core/model';
import { castStage, closeEval, closeWeekReport, confirmTeam, finishPrologue, newOpeningGame, openEval, teamSize, togglePick } from '../src/core/opening';
import { fixedRival } from '../src/core/rival';
import { deserialize, serialize } from '../src/core/save';
import { act, newStoryGame } from '../src/game';
import first from '../data/first-cast.json';

const NOVA = first.rivalPlan.groups.find((g) => g.id === 'nova')!;
const S = R.opening.fixed4Schedule;
const newSave = (seed = 7): GameState => {
  const st = newStoryGame(seed);
  act.nameCompany(st, '온결엔터');
  expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
  return st;
};
const oldSave = (seed = 7): GameState => {
  const st = newOpeningGame(seed, R, F);
  finishPrologue(st, '한결', 'f', 'nerve', R);
  for (const c of st.opening!.select!.cands.slice(0, R.opening.debutTeamSize)) togglePick(st, c.member.id, R);
  expect(confirmTeam(st, R, F).error).toBeNull();
  return st;
};
/** 밤 → 다음 아침(게임 층 act.endDay: 손패 · 소식 포함). 아침 브리핑 줄은 lines에 모음. */
const pass = (st: GameState, lines: string[] = []) => { st.phase = 'night'; act.endDay(st); lines.push(...st.briefing); };
const rig = (st: GameState, v: number) => { for (const m of st.members) for (const k of [...CORE_SKILLS, 'stage'] as const) { m.skills[k] = v; m.potential.ceiling[k] = Math.max(v, m.potential.ceiling[k]); } };
const clearUrgent = (st: GameState) => { for (const i of st.incidents) if (i.status === 'open') i.status = 'done'; if (st.chat) st.chat.call = null; };
const skipTo = (st: GameState, day: number, lines: string[] = []) => {
  for (let i = 0; st.day < day; i++) {
    expect(i).toBeLessThan(200);
    clearUrgent(st);
    if (st.opening?.weekReport && !st.opening.weekReport.closed) closeWeekReport(st);
    pass(st, lines);
  }
};

describe('1. 라이벌 NHF가 우리보다 먼저(새 저장)', () => {
  it('값은 규칙 표에 있고 우리 데뷔 평가(day 83)보다 앞이다', () => {
    expect(S.novaDebutDay).toBe(48);
    expect(S.novaDebutDay).toBeLessThan(R.opening.checkpoints.at(-1)!.day);
    const st = newSave();
    const fx = fixedRival(st, R)!;
    expect(fx.ids).toEqual(NOVA.members);
    expect(fx.members).toHaveLength(5);
    expect(fx.name).toBe('NHF');
    expect(fx.debut).toBe(48);
    expect(fixedRival(oldSave(), R)).toBeNull();
  });

  it('데뷔 소식은 NHF 데뷔 날에 한 번만 — 우리 데뷔 전이어도, 다시 불러도', () => {
    const st = newSave();
    st.day = 47;
    expect(rivalDebutNews(st, R)).toBe(false);
    expect(st.inbox.some((m) => m.id.endsWith(':act:nova'))).toBe(false);
    st.day = 48;
    activityNight(st, R, F);
    expect(st.activity).toBeFalsy(); // 우리 활동은 데뷔 뒤에만
    expect(st.inbox.filter((m) => m.id.endsWith(':act:nova'))).toHaveLength(1);
    const back = deserialize(serialize(st));
    activityNight(back, R, F);
    activityNight(back, R, F);
    expect(back.inbox.filter((m) => m.id.endsWith(':act:nova'))).toHaveLength(1);
    back.day = 49;
    activityNight(back, R, F);
    expect(back.inbox.filter((m) => m.id.endsWith(':act:nova'))).toHaveLength(1);
  });

  it('우리가 데뷔한 뒤 활동 상태의 NHF는 정해진 명단 · 정해진 날, 순위표에 이미 들어와 있다', () => {
    const st = newSave();
    st.company.debutDay = 84;
    st.day = 84;
    st.calendar = { comebacks: [98], day0Weekday: F.calendar.day0Weekday };
    const a = ensureActivity(st, R, F)!;
    expect(a.nova.debut).toBe(48);
    expect(a.nova.members).toEqual(fixedRival(st, R)!.members);
    expect(a.nova.debut).toBeLessThan(st.company.debutDay);
  });

  it('PULSE 라이벌(feed)도 NHF · 같은 날 데뷔 신호 한 번', () => {
    const st = newSave();
    st.day = 10;
    ensureFeed(st, R);
    st.day = 47;
    feedNight(st, R);
    expect(st.feed!.rival!.name).toBe('NHF');
    expect(st.feed!.rival!.debuted).toBeNull();
    st.day = 48;
    feedNight(st, R);
    expect(st.feed!.rival!.debuted).toBe(48);
    const n = st.inbox.length;
    feedNight(st, R);
    expect(st.feed!.rival!.debuted).toBe(48);
    expect(st.inbox.filter((m) => m.id === 'feed:news:rival_debut:d48')).toHaveLength(1);
    expect(st.inbox.length).toBeGreaterThanOrEqual(n);
  });

  it('옛 저장은 예전 그대로: 우리 데뷔 14일 뒤 · feed 라이벌 20일', () => {
    const st = oldSave();
    st.day = 48;
    activityNight(st, R, F);
    expect(st.inbox.some((m) => m.id.endsWith(':act:nova'))).toBe(false);
    st.company.debutDay = 90;
    st.day = 90;
    st.calendar = { comebacks: [104], day0Weekday: F.calendar.day0Weekday };
    const a = ensureActivity(st, R, F)!;
    expect(a.nova.debut).toBe(104);
    st.day = 10;
    ensureFeed(st, R);
    feedNight(st, R);
    expect(st.feed?.rival?.name).not.toBe('NHF');
  });
});

describe('2. 월말 평가 장면(새 저장)', () => {
  const O = R.opening;
  it('첫 월말 통과: 다음 아침 평가 카드 · 공개 값만 · 닫으면 사라짐', () => {
    const st = newSave();
    rig(st, 80);
    const lines: string[] = [];
    skipTo(st, O.checkpoints[0]!.day, lines);
    const e = openEval(st)!;
    expect(e).toBeTruthy();
    expect(e.pass).toBe(true);
    expect(e.debut).toBe(false);
    expect(e.extension).toBeNull();
    expect(lines.join('\n')).not.toContain('연습생 본업 평균'); // 조용한 한 줄 대신 카드
    const v = evalView(e);
    expect(v.stamp).toBe('통과');
    expect(v.rows.map((r) => r.value)).toEqual([String(O.checkpoints[0]!.target), e.avg.toFixed(1)]);
    expect(JSON.stringify(v)).not.toMatch(/신임|trust|라포|가드/);
    expect(morningKinds(st, true)).toContain('evaluation');
    expect(closeEval(st)).toBe(true);
    expect(openEval(st)).toBeNull();
    expect(closeEval(st)).toBe(false);
    expect(deserialize(serialize(st)).opening!.evals).toHaveLength(1);
  });

  it('월말 미달은 미달 도장(연장 없음, 월말은 대표 신임 변화 없이 기록만)', () => {
    const st = newSave();
    rig(st, 5);
    skipTo(st, O.checkpoints[0]!.day);
    const e = openEval(st)!;
    expect(e.pass).toBe(false);
    expect(e.extension).toBeNull();
    expect(evalView(e).stamp).toBe('미달');
  });

  it('데뷔 평가 미달: 연장 장면(28일) + 대표 신임 −, 한 줄 대신 카드', () => {
    const st = newSave();
    rig(st, 5);
    const lines: string[] = [];
    skipTo(st, O.checkpoints[2]!.day - 1, lines);
    for (const e of st.opening!.evals!) e.seen = true;
    const trust = st.company.trust;
    clearUrgent(st);
    pass(st, lines);
    const e = openEval(st)!;
    expect(e.debut).toBe(true);
    expect(e.pass).toBe(false);
    expect(e.extension).toMatchObject({ days: O.extension.days, n: 1 });
    expect(st.opening!.extensions).toBe(1);
    expect(st.company.trust).toBeLessThan(trust);
    expect(lines.join('\n')).not.toContain('한 달을 더 준다');
    const v = evalView(e);
    expect(v.extension!.days).toContain(String(O.extension.days));
    expect(JSON.stringify(v)).not.toContain(String(O.extension.trustPenalty * 1000));
    expect(st.checkpoint.day).toBe(O.checkpoints[2]!.day + O.extension.days);
  });

  it('데뷔 통과는 판정을 먼저 확정하고, 완료 확인을 기다리는 평가를 한 번만 연다', () => {
    const st = newSave();
    rig(st, 90);
    st.group.popularity = 60;
    skipTo(st, O.checkpoints[2]!.day);
    expect(st.opening!.stage).toBe('done');
    expect(st.company.debutDay).toBe(O.checkpoints[2]!.day);
    const pending = st.opening!.evals!.filter(e => e.debut);
    expect(pending).toHaveLength(1);
    expect(pending[0]).toMatchObject({ debut: true, pass: true, seen: false, extension: null });
    // 지난 월말 평가를 읽은 저장처럼 만든 후 데뷔 확인만 남긴다.
    for (const e of st.opening!.evals!) if (!e.debut) e.seen = true;
    const back = deserialize(serialize(st));
    expect(openEval(back)).toMatchObject({ debut: true, pass: true, seen: false });
    const before = { day: back.company.debutDay, trust: back.company.trust, balance: back.company.balance };
    expect(closeEval(back)).toBe(true);
    expect(closeEval(back)).toBe(false);
    const saved = deserialize(serialize(back));
    expect(openEval(saved)).toBeNull();
    expect({ day: saved.company.debutDay, trust: saved.company.trust, balance: saved.company.balance }).toEqual(before);
  });

  it('옛 저장은 평가 카드가 없고 한 줄 그대로', () => {
    const st = oldSave();
    for (const m of st.members) for (const k of CORE_SKILLS) m.skills[k] = 5;
    const lines: string[] = [];
    while (st.day < O.checkpoints[0]!.day) { clearUrgent(st); if (st.opening?.weekReport && !st.opening.weekReport.closed) closeWeekReport(st); pass(st, lines); }
    expect(openEval(st)).toBeNull();
    expect(st.opening!.evals).toBeUndefined();
    expect(lines.join('\n')).toContain('연습생 본업 평균');
  });
});

describe('3. 아침 창 하나(우선순위)', () => {
  const ALL: MorningKind[] = ['meeting', 'offer', 'ledger', 'report', 'mock', 'evaluation', 'call', 'incident'];
  it('순서: 사건 > 전화 > 평가 > 모의 평가(DEC-131) > 보고서 > 장부 > 제안 > 회의', () => {
    expect([...MORNING_ORDER]).toEqual(['incident', 'call', 'evaluation', 'mock', 'report', 'ledger', 'offer', 'meeting']);
    let left = [...ALL];
    for (const k of MORNING_ORDER) {
      const p = pickMorning(left);
      expect(p.modal).toBe(k);
      left = left.filter((x) => x !== k);
    }
    expect(pickMorning([])).toEqual({ modal: null, rows: [] });
  });
  it('나머지는 줄(급한 순), 사건 · 전화는 줄로 내려가지 않음', () => {
    expect(pickMorning(['report', 'ledger', 'offer'])).toEqual({ modal: 'report', rows: ['ledger', 'offer'] });
    expect(pickMorning(['evaluation', 'ledger', 'meeting'])).toEqual({ modal: 'evaluation', rows: ['ledger', 'meeting'] });
    expect(pickMorning(['incident', 'call', 'offer'])).toEqual({ modal: 'incident', rows: ['offer'] });
    expect(pickMorning(['call'])).toEqual({ modal: 'call', rows: [] });
  });
  it('줄을 눌러 먼저 열기: 열려 있을 때만, 급한 사건이 있으면 사건이 먼저', () => {
    expect(pickMorning(['report', 'ledger', 'offer'], 'offer')).toEqual({ modal: 'offer', rows: ['report', 'ledger'] });
    expect(pickMorning(['report'], 'offer')).toEqual({ modal: 'report', rows: [] }); // 이미 없어진 것을 원하면 무시
    expect(pickMorning(['incident', 'offer'], 'offer').modal).toBe('incident');
  });
  it('월말 아침: 평가 카드 → 노트북이 줄로(평가를 닫으면 노트북이 창)', () => {
    const st = newSave();
    rig(st, 80);
    skipTo(st, R.opening.checkpoints[0]!.day);
    clearUrgent(st);
    const kinds = morningKinds(st, true);
    expect(kinds).toContain('evaluation');
    expect(kinds).toContain('ledger');
    expect(pickMorning(kinds)).toEqual({ modal: 'evaluation', rows: ['ledger'] });
    closeEval(st);
    expect(pickMorning(morningKinds(st, true))).toEqual({ modal: 'ledger', rows: [] });
  });
});

describe('4. DAY 6 선배 방문 + 첫 섭외 제안(새 저장)', () => {
  it('4명이면 캐스팅 길이 안 보임(옛 저장은 지금 그대로)', () => {
    const st = newSave();
    expect(teamSize(st, R)).toBe(4);
    expect(st.members).toHaveLength(4);
    expect(castVisible(st, R)).toBe(false);
    expect(castVisible(oldSave(), R)).toBe(castStage(oldSave(), R)); // 옛 저장은 팀이 차도 지금 규칙 그대로
  });

  it('day 5 아침 손패에 기회 카드 한 장(시한 둘째 주까지) · 다시 불러도 한 장', () => {
    const st = newSave();
    skipTo(st, S.offerDay - 1);
    clearUrgent(st);
    pass(st);
    expect(st.day).toBe(S.offerDay);
    expect(st.hand!.day).toBe(S.offerDay);
    const card = offer4Card(st)!;
    expect(card).toBeTruthy();
    expect(card).toMatchObject({ kind: 'chance', task: S.offerTask, approach: S.offerApproach });
    expect(card.expires).toBe(S.offerDay + S.offerLifeDays - 1);
    expect(card.expires).toBeGreaterThanOrEqual(R.opening.weekReport.day + 6); // 둘째 주(day 7~13) 안에서 받을 수 있음
    expect(card.reason).not.toBe('');
    expect(st.hand!.cards.length).toBeLessThanOrEqual(R.hand.draw.max);
    expect(ensureFixedOffer(st, R)).toBe(false);
    const back = deserialize(serialize(st));
    ensureHand(back, R);
    expect(ensureFixedOffer(back, R)).toBe(false);
    expect(back.hand!.cards.filter((c) => c.task === S.offerTask && c.expires >= S.offerDay)).toHaveLength(1);
  });

  it('둘째 주(day 8)에도 카드가 남아 칸에 넣을 수 있다', () => {
    const st = newSave();
    skipTo(st, S.offerDay);
    const uid = offer4Card(st)!.uid;
    skipTo(st, 8);
    expect(st.hand!.cards.some((c) => c.uid === uid)).toBe(true);
    expect(act.hand.place(st, 'am', uid)).toBe(true);
  });

  it('day 5 첫 7일 대화는 선배 방문(캐스팅 아님) + 제안 확인 버튼', () => {
    const st = newSave();
    skipTo(st, S.offerDay);
    clearUrgent(st);
    const v = fwPick(st, R)!;
    expect(v.scene).toBe('day6-casting');
    expect(v.variant).toBe('fixed4-visit');
    expect(v.actions.map((a) => a.go)).toEqual(['offer']);
    expect(v.lines.every((l) => l.who === 'senior')).toBe(true);
  });

  it('옛 저장은 그 날 보장 카드 · 선배 방문 변형이 없다', () => {
    const st = oldSave();
    for (const m of st.members) for (const k of CORE_SKILLS) m.skills[k] = 90;
    expect(ensureFixedOffer(st, R)).toBe(false);
    expect(st.opening!.offer4 ?? null).toBeNull();
  });
});
