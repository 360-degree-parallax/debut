// 툴이 여는 「다 보면」 · 답 지표 칸은 게임이 적는 것이어야 한다. 안 적는 것은 check-db의 DEAF에 있다.
import { describe, expect, it } from 'vitest';
import { waiting } from '../src/core/personal-pulse';
// @ts-ignore 툴의 자료
import { events } from '../tools/event-tool/build.mjs';
// @ts-ignore 툴과 함께 쓰는 규칙
import { check, DEAF } from '../tools/event-tool/check-db.mjs';

type Any = any;
/** 게임에 이은 종류. 새 종류가 생기면 game 코드에 note를 넣고 여기에 더하거나, DEAF에 넣는다 */
const LINKED = 'TUT LINK FIRST STORY FINAL EVAL SEEN DOOR ASIDE WEEKEND BYE BDAY MONTH SETTLE END CALL BOND 집 W PAIR STUDIO SJ CHAT STATUS JUNK TALK WEEK2 DAILY CASUAL LINKLIFE FREETALK CARE DREAM MEMO VOW MEET SPOT URGENT MEMORY FOLLOW EVE CONTACT FIRST-TALK SERIES INC JOB CAST PHOTO TOGETHER CHOICE SONG TEAM SHOW STAGE FANSIGN AFTER SHOOT WORK LIFE ALUMNI COMPANY CAREER DORM PP PULSE REPLY PROMISE REPAIR TASK POST DRAFT TROLL CLIP OFFER ACT GROW FIELD WEEK'.split(' ');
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
    expect([...waiting].filter((id) => !deaf(`PP/${id}#main`))).toEqual([]);
  });

  it('닫은 칸의 지표와 조건은 저장할 때 걸린다', () => {
    const fx = [{ stat: 'popularity', who: 'team', op: '+', a: 1 }], old = Object.fromEntries(live.map((e) => [e.id, e.beats.flatMap((b: Any) => b.ask ?? []).map((o: Any) => o.id)]));
    const run = (marks: Any) => check({ stats: {}, marks, events: {}, maps: {}, start: {} }, {}, old).map((x: Any) => x.text);
    expect(run({ 'PRIZE/v_awards#main': { fx: { '': fx } } })).toEqual([expect.stringContaining('다 보면')]);
    expect(run({ 'FIRST/day6#main': { fx: { cutlet: fx } } })).toEqual([expect.stringContaining('이 답')]);
    expect(run({ 'DAILY/D0#main': { if: { ev: 'PRIZE/v_awards' } } })).toEqual([expect.stringContaining('본 것')]);
    expect(run({ 'DAILY/D0#main': { if: { ev: 'FIRST/day6', ans: 'kimchi' } } })).toEqual([expect.stringContaining('이 답')]);
    expect(run({ 'FIRST/day6#main': { fx: { '': fx } } })).toEqual([]);
  });
});
