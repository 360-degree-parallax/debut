// 툴이 여는 「다 보면」 · 답 지표 칸은 게임이 적는 것이어야 한다. 안 적는 것은 check-db의 DEAF에 있다.
import { describe, expect, it } from 'vitest';
import { waiting } from '../src/core/personal-pulse';
// @ts-ignore 툴의 자료
import { events } from '../tools/event-tool/build.mjs';
// @ts-ignore 툴과 함께 쓰는 규칙
import { check, DEAF } from '../tools/event-tool/check-db.mjs';

type Any = any;
/** 게임에 이은 종류. 새 종류가 생기면 game 코드에 note를 넣고 여기에 더하거나, DEAF에 넣는다 */
const LINKED = 'RECORD TIE FIT TUT LINK FIRST STORY FINAL EVAL SEEN DOOR ASIDE WEEKEND BYE BDAY MONTH SETTLE END CALL BOND 집 W PAIR STUDIO SJ CHAT STATUS JUNK TALK WEEK2 DAILY CASUAL LINKLIFE FREETALK CARE DREAM MEMO VOW MEET SPOT URGENT MEMORY FOLLOW EVE CONTACT FIRST-TALK SERIES INC JOB CAST PHOTO TOGETHER CHOICE SONG TEAM SHOW STAGE FANSIGN AFTER SHOOT WORK LIFE ALUMNI COMPANY CAREER DORM PP PULSE REPLY PROMISE REPAIR TASK POST DRAFT TROLL CLIP OFFER ACT GROW FIELD WEEK ALBUM SOLO PRIZE'.split(' ');
const kind = (id: string) => (/^[승태도준]\d\d$/.test(id) ? '집' : /^[A-Z]\d\d$/.test(id) ? 'W' : id.split('/')[0]!);
const live = (events as Any[]).filter((e) => !e.old);
/** 이벤트의 칸마다 DEAF와 견주는 글 */
const slots = (e: Any): string[] => [e.id + '#main', ...e.beats.flatMap((b: Any) => (b.ask ?? []).map((o: Any) => `${e.id}#${/^(TUT|INC)\//.test(e.id) ? 'main' : b.id}=${o.id}`))];
const deaf = (x: string) => DEAF.some((r: string) => new RegExp(r).test(x));

describe('툴이 여는 칸', () => {
  it('종류마다 게임에 이었거나 닫았다', () => {
    const open = new Set(live.filter((e) => !slots(e).every(deaf)).map((e) => kind(e.id)));
    expect([...open].sort()).toEqual([...LINKED].sort());
  });

  it('닫는 줄은 모두 지금 있는 칸을 가리킨다', () => {
    const all = live.flatMap(slots);
    expect(DEAF.filter((r: string) => !all.some((x) => new RegExp(r).test(x)))).toEqual([]);
    // 사진 대기 중에도 예전 저장의 검수 메일 두 건은 승인·반려를 기록한다.
    expect([...waiting].filter((id) => !deaf(`PP/${id}#main`)).sort()).toEqual(['D36', 'T44']);
    for (const id of waiting) expect(all).toContain(`PP/${id}#main`);
  });

  it('닫은 칸의 지표와 조건은 저장할 때 걸린다', () => {
    const fx = [{ stat: 'popularity', who: 'team', op: '+', a: 1 }], old = Object.fromEntries(live.map((e) => [e.id, e.beats.flatMap((b: Any) => b.ask ?? []).map((o: Any) => o.id)]));
    const run = (marks: Any) => check({ stats: {}, marks, events: {}, maps: {}, start: {} }, {}, old).map((x: Any) => x.text);
    for (const id of waiting) {
      const ev = 'PP/' + id;
      if (id === 'T44' || id === 'D36') continue;
      expect(run({ [ev + '#main']: { fx: { '': fx } } })).toEqual([expect.stringContaining('다 보면')]);
      expect(run({ 'DAILY/D0#main': { if: { ev } } })).toEqual([expect.stringContaining('본 것')]);
    }
    // 닫힌 원고에 답만 추가해도 게임이 답을 기록하기 전에는 지표와 조건을 열 수 없다.
    old['PP/S19'] = ['test-answer'];
    expect(run({ 'PP/S19#main': { fx: { 'test-answer': fx } } })).toEqual([expect.stringContaining('이 답')]);
    expect(run({ 'DAILY/D0#main': { if: { ev: 'PP/S19', ans: 'test-answer' } } })).toEqual([expect.stringContaining('이 답')]);
    expect(run({ 'FIRST/day6#main': { fx: { '': fx } }, 'PRIZE/v_awards#main': { fx: { '': fx } } })).toEqual([]);
    const all = live.flatMap(slots);
    for (const [ev, beat, ans] of [
      ['FIRST/day6', 'main', 'cutlet'], ['FIRST/day6', 'main', 'kimchi'],
      ['EVAL/month1', 'cut', 'four'], ['EVAL/month1', 'cut', 'photo'],
      ['LINK/d2-first', '통화', 'cover'], ['STAGE/seat', 'seat', 'none'], ['STAGE/seat', 'duo', 'both'],
      ['ALBUM/tracks', 'aim', 'pair'], ['SOLO/conflict', 'hard', 'move'], ['PRIZE/v_awards', 'rookie', '0'],
      ['PP/T44', 'main', '0'], ['PP/T44', 'main', '1'], ['PP/D36', 'main', '0'], ['PP/D36', 'main', '1'],
    ] as const) {
      const key = ev + '#' + beat;
      expect(all).toContain(key + '=' + ans);
      expect(run({ [key]: { fx: { [ans]: fx } }, 'DAILY/D0#main': { if: { ev, beat, ans } } })).toEqual([]);
    }
  });
});
