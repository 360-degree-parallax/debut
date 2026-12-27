import { pinPlan } from './pin-plan';
// DEC-391: 첫 주 이야기를 하루 중간중간에. 순서 · 새로 고침 · 두 번 나오지 않음 · 옛 저장
import { expect, it } from 'vitest';
import { monday, openMonday, confirm, answerStops, walkBye, weekend, act, R } from './week1';
import { deserialize, serialize } from '../src/core/save';
import { beatView, tutPick, tutScene, tutSeen, tutView } from '../src/core/tutscene';
import { needsChoice } from '../src/core/week-auto';
import { noonHold, type LivePart } from '../src/ui/practice-live';
import type { GameState } from '../src/core/model';
pinPlan();

const read = (s: GameState, id: string) => { const v = tutView(s, R, tutScene(id)!); if (v.choice) expect(act.tut.choose(s, id, v.choice.options[0]!.id)).toBe(true); expect(act.tut.done(s, id), id).toBe(true); };
const text = (s: GameState, id: string) => { const v = tutView(s, R, tutScene(id)!); return [...v.lines, ...v.after].map((l) => l.text); };

it('이름을 지으면 첫 연습을 읽지 않고 월요일 일정으로 간다', () => {
  const s = monday();
  expect(s.firstWeek08?.free).toBe(true);
  expect(tutSeen(s, 'd1.first-practice')).toBe(false);
  expect(tutPick(s, R, 'morning')).toBeNull();
  expect(beatView(s, R, 'start')?.id).toBe('w1.first');
  expect(beatView(s, R, 'noon')?.id).toBe('d1.first-practice');
  expect(beatView(s, R, 'end')?.id).toBe('d1.night');
});

it('첫 연습은 세 곳으로 나뉘어도 빠지거나 겹치는 줄이 없다', () => {
  const s = monday();
  const start=text(s,'w1.first'), noon=beatView(s,R,'noon')!;
  expect(start.join()).toContain('파란색');
  expect(start.join()).not.toContain('저 또 안 나와요');
  expect(noon.lines.at(-1)?.text).toBe('이번엔 어땠어요?');
  expect(noon.choice!.options.map(o=>o.id)).toEqual(['yes','no']);
  expect(noon.choice!.options[0]!.lines.map(l=>l.text).join()).toContain('녹화 버튼');
  expect(noon.choice!.options[1]!.lines.map(l=>l.text).join()).toContain('오른발');
  expect(text(s, 'w1.fall').at(-1)).toBe('아니. 거기까진 좀 남겨 줘.');
  expect(text(s, 'd1.night')[0]).toBe('음악이 시작됐다.');
  expect(text(s, 'd2.office')[0]).toContain('얼마 지나지 않아 안준희가 들어왔다');
  expect(text(s, 'b.handover').join()).not.toContain('어제는 정신이');
  for (const id of ['w1.first', 'd2.morning', 'b.handover', 'b.mirror', 'w1.wrong']) expect(tutView(s, R, tutScene(id)!).chapter).toMatch(/^WEEK 01 · ./);
});

it('새로 고쳐 라이브가 사라져도 월요일 밤에 순서대로 한 번씩, 하루는 다 읽어야 넘어간다', () => {
  let s = monday(11);
  openMonday(s); confirm(s);
  act.week.run(s, () => true);
  expect(s.phase).toBe('night');
  s = deserialize(serialize(s));
  const seen: string[] = [];
  for (let k = 0; k < 30 && s.day === 0; k++) {
    const v = tutPick(s, R, 'night');
    if (v) { expect(needsChoice(s, R)).toBeTruthy(); seen.push(v.id); read(s, v.id); if (v.id === 'd1.dm') continue; }
    else { answerStops(s); act.week.next(s, 0); }
  }
  expect(seen).toEqual(['w1.first', 'd1.first-practice', 'd1.night', 'd1.leave', 'd1.dm', 'd1.group']);
  expect(s.inbox.some((m) => /story:(tripod|junhee|practice-end)/.test(m.id))).toBe(false);
  expect(s.day).toBe(1);
  expect(tutPick(s, R, 'morning')?.id).toBe('d2.morning');
});

it('한 주를 지나면 2주차 월요일 아침에 첫 주 이야기가 다시 나오지 않는다', () => {
  const s = monday(11);
  openMonday(s); confirm(s);
  for (let k = 0; k < 80 && s.day < 5; k++) {
    const v = tutPick(s, R, s.phase === 'night' ? 'night' : 'morning');
    if (v) { read(s, v.id); continue; }
    answerStops(s);
    if (s.phase === 'night') { if (s.day === 4) break; const d = s.day; act.week.next(s, d); if (s.day === d) act.endDay(s); }
    else act.week.run(s, () => true);
  }
  // 급한 일을 넘기는 도우미(answerStops)도 이야기를 읽으므로, 순서는 게임이 남긴 읽은 기록으로 본다
  const read1 = Object.keys(s.opening!.t4!.flags!).filter((k) => k.startsWith('s:')).map((k) => k.slice(2));
  expect(read1.slice(read1.indexOf('d1.group') + 1)).toEqual(['d2.morning', 'd2.office', 'b.ticket', 'w1.fall', 'b.handover', 'b.mirror', 'w1.wrong']);
  walkBye(s); weekend(s);
  expect(s.day).toBe(7);
  expect(tutPick(s, R, 'morning')).toBeNull();
  s.day = 14; s.phase = 'morning';
  expect(tutView(s, R, tutScene('d1.greet')!).lines).toHaveLength(38); // short-story의 생략 자리와 같은 줄 수
  expect(text(s, 'd1.greet').join()).not.toContain('아까부터 진태건이 자꾸 음악을 끊었다.'); // 목요일에 이미 봄
});

it('점심 이야기는 오전과 오후 사이, 온종일 한 칸이면 가운데에 낀다', () => {
  const part = (half: LivePart['half']): LivePart => ({ half, start: 480, end: 720, title: '', task: '', people: ['T01'], before: [{ who: 'T01', stage: 'start' }, { who: 'T01', stage: 'mid' }], after: [{ who: 'T01', stage: 'good' }], result: [], notes: [], gains: [] });
  expect(noonHold([part('am'), part('pm')])).toBeGreaterThan(5000);
  expect(noonHold([part('pm')])).toBe(0);
  expect(noonHold([part('am')])).toBe(Infinity);
  expect(noonHold([part('day')])).toBeGreaterThan(1000);
});

it('첫 출근 대화 · 선택 문장을 반복하지 않고 매니저가 직접 이름을 말한다',()=>{
  const s=monday();
  const story=(id:string)=>tutView(s,R,tutScene(id)!);
  expect(story('d1.pro-a').lines.at(-1)?.text).toBe('검은색 명조체로 가운데 정렬.');
  const choices=story('d1.pro-b').choice!.options;
  expect(choices.map(o=>o.lines[0]?.text)).toEqual(['…….','내가 봤지.']);
  const intro=story('d1.call-b').lines[0]!;
  expect(intro.who).toBe('manager');
  expect(intro.text).toContain(s.manager.name);
  expect(story('d1.group').lines.at(-1)?.who).toBe('');
  s.day=1;
  expect(story('d2.office').lines.at(-1)).toMatchObject({who:'manager',text:'오전에는 애들 연습곡 후렴 다시 맞춰 보려고 합니다.'});
});
