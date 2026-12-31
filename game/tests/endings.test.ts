// 결말: 판정 · 마지막 질문 · 결과와 후일담 · 옛 저장. 기록과 실적은 work-log.test.ts. 사건은 실제 이벤트를 눌러서 만든다(값을 넣는 시험은 「넣은 값」이라고 적는다)
import { describe, expect, it } from 'vitest';
import days from '../data/event-days.json';
import { act, R } from '../src/game';
import { deliverEvents, dueScenes, eventReplies, eventView, ready } from '../src/core/event-run';
import { answerPath, gradStep, stayBlank, takePhoto, toPhoto, toStage, turnPath } from '../src/core/finale';
import type { GameState } from '../src/core/model';
import { closest, fixEnd, fourLines, mineText, nextEnd, teamLines } from '../src/core/path-end';
import { END, judge, resolve, resultOf, type EndingTable, type Need } from '../src/core/path-judge';
import { owes, pathOf, recordEvent, type Field } from '../src/core/path';
import { deserialize, serialize } from '../src/core/save';
import { DB, storyOf, write } from '../src/core/stat';
import { note } from '../src/core/story-mark';
import { storyWeek } from '../src/core/story-week';
import { debuted } from '../src/dev/saves';

const base = debuted();
/** 데뷔한 날부터 센 주차의 월요일 아침 */
const at = (week: number, from = base): GameState => { const s = structuredClone(from); s.day = s.company.debutDay! + (week - 13) * 7; s.day += (7 - (s.day % 7)) % 7; s.phase = 'night'; s.minute = 23 * 60; s.inbox = []; return s; };
const table = (x: Partial<EndingTable>): EndingTable => ({ ...END, ...x });
/** 이 판에서 이야기 사건만 차례로 겪는다. 화면과 같은 함수로 열고 고른다 */
function live(s: GameState, answers: Record<string, string>, until = 107): GameState {
  const seen: string[] = [];
  for (let week = storyWeek(s); week <= until; week = storyWeek(s)) {
    s.phase = 'night'; s.minute = 23 * 60; deliverEvents(s, R);
    for (const t of s.chat?.threads ?? []) for (let i = 0; i < 5 && t.tpl.startsWith('ev:e.') && t.status === 'wait'; i++) { const opts = eventReplies(s, t), want = answers[s.story!.runs[t.tpl.slice(3)]!.ev]; act.chat.reply(s, t.id, (opts.find((o) => o.id === want) ?? opts[0]!).id); }
    for (let id: string | undefined, n = 0; n < 9 && (id = stagesOf(s)[0]); n++) {
      act.tut.start(s, id);
      for (let i = 0; i < 9; i++) { const v = eventView(s, R, id); if (!v?.choice || v.choice.picked) break; const ev = s.story!.runs[id]!.ev, o = v.choice.options.find((x) => x.id === answers[ev]) ?? v.choice.options[0]!; seen.push(`${ev}=${o.id}`); act.tut.choose(s, id, o.id); }
      act.tut.done(s, id);
    }
    s.day += 7;
  }
  return Object.assign(s, { walked: seen });
}
const stagesOf = (s: GameState) => [...new Set([...dueScenes(s), ...Object.keys(days.scenes).filter((id) => id.startsWith('e.') && DB.events[id]?.kind === '장면' && ready(s, id))])];

const WAY: Record<string, { pick: string; answers: Record<string, string> }> = {
  A2: { pick: 'A', answers: { 'e.tg1': 'self', 'e.tg2': 'ask', 'e.tg5': 'cover' } },
  C3: { pick: 'C', answers: { 'e.tg2': 'tell', 'e.tg5': 'yield', 'e.tg8': 'keep' } },
  B3: { pick: 'B', answers: { 'e.dh2': 'hum', 'e.dh3': 'names', 'e.jh1': 'card', 'e.jh2': 'split', 'e.dh5a': 'sell', 'e.dh5s': 'breath' } },
  X4: { pick: 'X4', answers: { 'e.dh2': 'sing', 'e.dh3': 'names', 'e.jh1': 'card', 'e.jh2': 'split', 'e.dh5a': 'joint', 'e.dh7': 'all' } },
  E4: { pick: 'E', answers: { 'e.ph1': 'borrow', 'e.ph2': 'borrow', 'e.ph3': 'borrow', 'e.ph4': 'ask' } },
  X6: { pick: 'X6', answers: { 'e.ph1': 'none', 'e.ph2': 'own', 'e.ph3': 'own', 'e.js1': 'down', 'e.ph4': 'rest', 'e.ph4r': 'js', 'e.ph5': 'add' } },
};
/** 평소 업무로 분야를 채운다(넣은 값): 구간마다 기준만큼 */
const fill = (s: GameState, f: Field, spans = 4) => { for (let i = 0; i < spans; i++) pathOf(s).sum[`${f}.${i}`] = END.fields.find((x) => x.id === f)!.need; };
const ending = (id: string, seed = 1): GameState => { const s = at(13); s.rng = seed * 7919; if (s.story) s.story.rng = s.rng; live(s, WAY[id]!.answers); return s; };
const first = (id: string, want: string): GameState => { for (let i = 1; i < 30; i++) { const s = ending(id, i); if (s.path?.works[want]) return s; } throw new Error(want); };
const played: Record<string, GameState> = {};
/** 팀 밖 사람과 사귀게 된 판이면 그 사람은 비워 둔다(후일담 시험이 따로 넣는다) */
const game = (id: string) => single(structuredClone(played[id] ??= id === 'B3' ? first('B3', 'sold.first') : ending(id)));
function single(s: GameState) { write(s, R, 'team', 'v.lover', 0); return s; }

describe('여섯 결말은 실제 이벤트의 답으로 갈린다', () => {
  for (const [id, { pick }] of Object.entries(WAY)) it(id, () => {
    const s = game(id); fill(s, resultOf(id)!.group === 'X' ? 'A' : resultOf(id)!.group as Field);
    const j = judge(s);
    expect(j.out.find((x) => x.id === id)?.miss ?? []).toEqual([]);
    expect(resolve(s, pick)?.id).toBe(id);
    expect([...j.offers, ...Object.values(j.fields)].map((v) => v.id)).toContain(id);
    // 조건을 하나만 빼면 그 결말이 되지 않는다
    resultOf(id)!.need.forEach((n: Need) => {
      const t = structuredClone(s), p = t.path!;
      if ('work' in n) delete p.works[n.work];
      else if ('field' in n) { p.sum = {}; for (const w in p.works) if (END.works[w]!.field === n.field) p.works[w]!.week = 1; }
      else if ('tag' in n) { p.tags = {}; const l = Object.keys(p.works).filter((w) => END.works[w]!.tag === n.tag); for (const w of l.slice(n.min - 1)) delete p.works[w]; }
      expect(judge(t).out.find((x) => x.id === id)?.miss, n.t).toContain(n.t);
    });
  });
  it('같은 갈림길의 두 결말은 함께 생기지 않는다', () => {
    for (const [a, b] of [['A2', 'C3'], ['B3', 'X4'], ['E4', 'X6']] as const) for (const id of [a, b]) {
      const s = game(id); for (const f of END.fields) fill(s, f.id, 5);
      expect(judge(s).out.map((x) => x.id)).toContain(id === a ? b : a);
    }
  });
  it('2위로 끝난 곡은 「다른 팀의 1위」가 되지 않는다', () => {
    const s = first('B3', 'sold.second'); fill(s, 'B');
    expect(judge(s).out.find((x) => x.id === 'B3')?.miss).toEqual(['넘긴 곡이 나와 1위를 함']);
  });
  it('숨소리까지 넘기면 1위가 될 확률이 오르지만 정해진 것은 아니다', () => {
    const wins = (how: string) => [...Array(20).keys()].filter((i) => { const s = at(74); s.path = undefined; storyOf(s).rng = (i + 1) * 104729; note(s, R, 'e.dh5s', how); note(s, R, 'e.dh5s'); s.day += 12 * 7; act.tut.start(s, 'e.dh6'); act.tut.done(s, 'e.dh6'); return !!(s as GameState).path?.works['sold.first']; }).length;
    const a = wins('breath'), b = wins('bare'); expect(a).toBeGreaterThan(b); expect(a).toBeLessThan(20); expect(b).toBeGreaterThan(0);
  });
  it('양보한 뒤에 다음 무대를 잡아 줘도 첫 무대는 돌아오지 않는다', () => {
    const s = at(13); live(s, { ...WAY.C3!.answers, 'e.tg8': 'give' }); fill(s, 'A');
    expect(owes(s, 'solo')).toBe(false); expect(s.path!.works['solo.gave']!.fixed).toBeDefined(); expect(s.path!.works['solo.done']).toBeUndefined();
    expect(judge(s).out.map((x) => x.id)).toContain('A2');
    fill(s, 'C'); expect(resolve(s, 'C')?.id).toBe('C3');
    expect(teamLines(s, 'C3').some((x) => x.text.includes('둘째 주 토요일'))).toBe(true);
    expect(teamLines(game('C3'), 'C3').some((x) => x.text.includes('둘째 주 토요일'))).toBe(false);
  });
  it('미리 묻지 않고 명단을 보냈으면 대신 가 줄 사람이 없다', () => {
    const s = at(13); live(s, { 'e.tg2': 'tell', 'e.tg5': 'cover', 'e.tg5b': 'pay' });
    expect(s.path!.works.cover).toBeUndefined(); expect(s.path!.works['solo.done']).toBeDefined(); fill(s, 'A');
    expect(judge(s).out.find((x) => x.id === 'A2')!.miss).toEqual(['표승재가 촬영을 대신 맡음']);
  });
  it('네 마디의 확인이 없으면 팔기 전에 멈춘다', () => {
    const s = at(13); live(s, { 'e.jh1': 'card', 'e.jh2': 'whole', 'e.dh5b': 'hold' });
    expect(s.path!.works['song.hold']).toBeDefined(); expect(s.path!.works['song.sold']).toBeUndefined(); expect(s.path!.works['song.joint']).toBeUndefined();
  });
});

describe('판정 차례', () => {
  const r = (id: string, group: string, kind: string, need: Need[] = [], x = {}) => ({ id, group, kind, order: +id.slice(1), title: id, hint: 'h', preview: 'p', lines: [{ text: 't' }], four: {}, need, ...x }) as never;
  const yes: Need[] = [], no: Need[] = [{ t: '없음', work: 'solo.done' }], s = at(100);
  it('강제 → 제안 → 먼저 볼 것 → 앞 번호 → 기본', () => {
    const t = table({ results: [r('X2', 'X', 'forced'), r('X1', 'X', 'forced', no), r('X3', 'X', 'offer'), r('D4', 'D', 'urgent'), r('D1', 'D', 'field'), r('D5', 'D', 'base'), r('A2', 'A', 'field'), r('A1', 'A', 'field'), r('F5', 'F', 'base', no, { instead: 'A5' }), r('A5', 'A', 'base', yes)] });
    const j = judge(s, t);
    expect([j.forced?.id, j.offers[0]?.id, j.fields.D?.id, j.fields.A?.id, j.fields.F?.id, j.fields.F?.rule]).toEqual(['X2', 'X3', 'D4', 'A1', 'A5', 'instead']);
    expect(resolve(s, 'A', t)?.id).toBe('X2');
    expect(j.out).toMatchObject([{ id: 'X1', miss: ['없음'] }, { id: 'F5', miss: ['없음'] }]);
    const free = table({ results: t.results.slice(1) }); expect([resolve(s, 'D', free)?.id, resolve(s, 'X3', free)?.id, resolve(s, 'E', free)]).toEqual(['D4', 'X3', undefined]);
  });
  it('판정은 저장을 바꾸지 않는다', () => { const g = game('X6'), was = serialize(g); judge(g); expect(serialize(g)).toBe(was); });
});

describe('마지막 질문에서 도감까지', () => {
  const toPath = (s: GameState) => { s.company.debutDay = s.day - 28 * 24; s.day = s.company.debutDay + 28 * 24; for (let i = 0; i < 8 && gradStep(s, R) !== 'path'; i++) { const g = gradStep(s, R); if (g === 'road') toStage(s, R); else if (g === 'song') { s.encoreOpen = false; } else if (g === 'stage') toPhoto(s, R); else if (g === 'photo') takePhoto(s, R, 'together'); else break; } return s; };
  const end = () => { const s = game('A2'); fill(s, 'A'); return toPath(s); };
  it('정하면 한 번만 굳고, 화면마다 저장했다 열어도 이어진다', () => {
    let s = end(); expect(gradStep(s, R)).toBe('path'); answerPath(s, R, 'X4'); expect(s.path!.end).toBeUndefined(); // 갖추지 못한 것은 고를 수 없다
    answerPath(s, R, 'A'); const e = structuredClone(s.path!.end)!; expect(e).toMatchObject({ id: 'A2', rule: 'field', step: 'team' }); expect(e.proof).toHaveLength(4); expect(e.out.map((x) => x.id)).toContain('C3');
    const steps = []; for (let i = 0; i < 6 && gradStep(s, R) === 'path'; i++) { s = deserialize(serialize(s)); answerPath(s, R, 'E'); steps.push(s.path!.end!.step); turnPath(s, R); }
    expect(steps).toEqual(['team', 'four', 'mine']); expect(s.path!.end).toMatchObject({ id: 'A2', step: 'done' }); expect(gradStep(s, R)).toBe('date');
    stayBlank(s, R); expect(gradStep(s, R)).toBeUndefined(); expect(s.path!.end!.id).toBe('A2');
  });
  it('평소처럼 출근하면 예전 마무리로 간다', () => { const s = end(); answerPath(s, R); expect(gradStep(s, R)).toBe('date'); expect(s.path!.end).toBeUndefined(); });
  it('갖춘 결말이 없으면 질문 없이 예전 순서 그대로다', () => { const s = toPath(at(60)); expect(gradStep(s, R)).toBe('date'); });
  it('네 사람의 글이 서로 다르고, 후일담은 관계만 보고 고른다', () => {
    for (const id of Object.keys(WAY)) {
      const s = game(id); pathOf(s).end = { id, day: s.day, rule: 'field', proof: [], out: [], step: 'four' };
      const l = fourLines(s); expect(l.map((x) => x.id)).toEqual(['T01', 'T02', 'T03', 'T20'].filter((x) => l.some((y) => y.id === x))); expect(new Set(l.map((x) => x.text)).size).toBe(4); expect(teamLines(s).length).toBeGreaterThan(2);
    }
    const s = end(); s.rel.mgr.T03!.rapport = 90; answerPath(s, R, 'A'); expect(mineText(s)).toMatchObject({ id: 'T03', text: END.mine.T03!.near }); expect(s.path!.end!.id).toBe('A2');
    const far = end(); for (const m of far.members) far.rel.mgr[m.id]!.rapport = 5; far.outside = {}; answerPath(far, R, 'A'); expect(mineText(far)!.text).toBe(END.mine[mineText(far)!.id]!.far);
  });
});

describe('마지막 질문이 열리는 판', () => {
  it('만나는 사람이 있으면 후일담은 그 사람의 것이고, 팀 결과는 그대로다', () => {
    const s = game('A2'); fill(s, 'A'); const alone = resolve(s, 'A'); s.outside = {}; s.rel.mgr.T02!.rapport = 95; expect(closest(s)?.id).toBe('T02');
    write(s, R, 'team', 'v.lover', 21); expect(closest(s)).toEqual({ id: 'T21', near: true }); expect(resolve(s, 'A')).toEqual(alone);
  });
  it('후일담 글이 아직 없는 사람이면 그 화면을 건너뛴다', () => {
    const s = game('A2'); fill(s, 'A'); write(s, R, 'team', 'v.lover', 5); expect(fixEnd(s, 'A')).toBe(true); nextEnd(s); expect(s.path!.end!.step).toBe('four'); nextEnd(s); expect(s.path!.end!.step).toBe('done');
  });
  it('실적의 기준은 마지막 1에서 갈린다', () => {
    const s = game('A2'), need = END.fields.find((f) => f.id === 'A')!.need; s.path!.sum = {}; delete s.path!.works['ad1.done'];
    s.path!.works['solo.done']!.week = 107;
    pathOf(s).sum = { 'A.0': need, 'A.1': need, 'A.2': need, 'A.3': need - 1, 'A.4': 0 }; // 107주에 마친 무대가 1점, 앞의 세 기간이 3점
    const three = structuredClone(s), two = structuredClone(s); two.path!.sum['A.0'] = need - 1; two.path!.sum['A.1'] = need - 1;
    expect(judge(three).fields.A?.id).toBe('A2'); expect(judge(two).fields.A).toBeUndefined();
  });
});

it('옛 저장은 기록 없이 열리고, 앞의 일은 없던 일이 아니라 알 수 없는 것으로 남는다', () => {
  const s = at(60); delete s.path; const x = deserialize(serialize(s)); expect(x.path).toBeUndefined(); expect(judge(x).out.map((o) => o.id).sort()).toEqual(END.results.map((r) => r.id).sort()); expect(x.path).toBeUndefined();
  pathOf(x); expect(judge(x).out.every((o) => o.unknown)).toBe(true);
});
