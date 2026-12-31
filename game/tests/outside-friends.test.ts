// 팀 밖 사람과의 만남: 첫 만남 → 다시 만남 → 수습 → 먼저 온 연락 → 두 번째 일 → 대답 → 지킨 약속. 실제 이벤트를 하루씩 넘기며 눌러서 본다
import { describe, expect, it } from 'vitest';
import days from '../data/event-days.json';
import json from '../data/outside.json';
import { act, R } from '../src/game';
import { byRank, deliverEvents, dueScenes, eventReplies, eventView, ready } from '../src/core/event-run';
import type { GameState } from '../src/core/model';
import { hasLink, mark, OUTSIDE, outsideStage, paceOk } from '../src/core/outside';
import { deserialize, serialize } from '../src/core/save';
import { DB, read, write } from '../src/core/stat';
import { debuted } from '../src/dev/saves';
import { guestHalf } from '../src/ui/guest-art';
import { linkContact } from '../src/ui/link-contacts';
import { hasArt } from '../src/art';

const base = debuted();
const at = (week: number): GameState => { const s = structuredClone(base); s.day = s.company.debutDay! + (week - 13) * 7; s.phase = 'night'; s.minute = 23 * 60; s.inbox = []; return s; };
const FAM = { T05: 'kw', T10: 'ed', T12: 'se' } as const;
type Who = keyof typeof FAM;
interface Step { ev: string; ans: string; day: number; who: string }
const isScene = (id: string) => id.startsWith('e.') && DB.events[id]?.kind === '장면';
/** 하루씩 넘기며 whos의 일만 겪는다. 답은 이벤트 이름(kw1)이나 뒷부분(6)으로 정하고, 없으면 첫 답 */
function live(s: GameState, answers: Record<string, string>, weeks: number, whos: Who[]): Step[] {
  const seen: Step[] = [], mine = (id: string) => whos.some((w) => DB.events[id]?.bond?.who === w);
  const want = (ev: string) => answers[ev.slice(2)] ?? answers[ev.replace(/^e\.[a-z]+/, '')];
  for (const end = s.day + weeks * 7; s.day < end; s.day++) {
    s.phase = 'night'; s.minute = 23 * 60; deliverEvents(s, R);
    for (const t of s.chat?.threads ?? []) for (let i = 0; i < 5 && t.tpl.startsWith('ev:e.') && t.status === 'wait'; i++) {
      const ev = s.story!.runs[t.tpl.slice(3)]!.ev, opts = eventReplies(s, t), o = opts.find((x) => x.id === want(ev)) ?? opts[0]!;
      if (mine(ev)) seen.push({ ev, ans: o.id, day: s.day, who: DB.events[ev]!.bond!.who });
      act.chat.reply(s, t.id, o.id);
    }
    for (let id: string | undefined, n = 0; n < 9 && (id = [...new Set([...dueScenes(s), ...Object.keys(days.scenes)])].find((x) => isScene(x) && mine(x) && ready(s, x))); n++) {
      act.tut.start(s, id);
      for (let i = 0; i < 9; i++) {
        const v = eventView(s, R, id); if (!v?.choice || v.choice.picked) break;
        const ev = s.story!.runs[id]!.ev, o = v.choice.options.find((x) => x.id === want(ev)) ?? v.choice.options[0]!;
        seen.push({ ev, ans: o.id, day: s.day, who: DB.events[ev]!.bond!.who }); act.tut.choose(s, id, o.id);
      }
      act.tut.done(s, id);
    }
  }
  return seen;
}
const keys = (x: Step[]) => x.map((k) => k.ev.replace(/^e\.[a-z]+/, '') + '=' + k.ans);
const from = (who: Who) => (who === 'T12' ? 64 : 22);
const lover = (s: GameState) => read(s, 'team', 'v.lover');
const run = (who: Who, answers: Record<string, string>, weeks = 24) => { const s = at(from(who)), seen = live(s, answers, weeks, [who]); return { s, seen, k: keys(seen) }; };
/** 오세빈은 갈림길의 첫 장면(e.sb1)에서 만나고, 두 사람은 1번에서 만난다 */
const MET: Record<Who, [string, string, string, string, string]> = { T05: ['kw1', 'kw2', 'own', 'mine', 'kwc'], T10: ['ed1', 'ed2', 'free', 'num', 'edc'], T12: ['sb1', 'se1', 'rest', 'more', 'sec'] };

for (const who of Object.keys(FAM) as Who[]) describe(NAME(who), () => {
  const [first, again, good, bad, card] = MET[who], n = Number(who.slice(1));
  it('맡겨 두면 까닭을 듣고, 마음을 확인하고, 약속을 지킨다', () => {
    const { s, k } = run(who, { 6: 'same', 7: 'go' });
    expect(k.some((x) => x.startsWith('3a='))).toBe(true); expect(k.some((x) => x.startsWith('3b='))).toBe(false);
    expect(k).toContain('6=same'); expect(k.at(-1)).toBe('7=go'); expect(lover(s)).toBe(n); expect(hasLink(s, who)).toBe(true); expect(outsideStage(s, who)).toBe(2);
    expect(deserialize(serialize(s)).outside).toEqual(s.outside);
  });
  it('대신 정했으면 수습한 뒤에야 연락이 온다', () => {
    const { k } = run(who, { [again]: bad, '3b': 'later', '3c': 'mend', 6: 'friend' });
    const i = (x: string) => k.findIndex((y) => y.startsWith(x)); expect(i('3b=later')).toBeGreaterThan(-1); expect(i('3c=mend')).toBeGreaterThan(i('3b')); expect(i('4=')).toBeGreaterThan(i('3c')); expect(k.some((x) => x.startsWith('8='))).toBe(true);
  });
  it('수습을 끝내 미루면 사적인 연락도 초대도 없다', () => {
    const { k, s } = run(who, { [again]: bad, '3b': 'later', '3c': 'leave' }, 30); expect(k.at(-1)).toBe('3c=leave'); expect(lover(s)).toBe(0);
  });
  it('거리를 두겠다고 답하면 거기서 멈춘다', () => { expect(run(who, { 4: 'far' }, 30).k.at(-1)).toBe('4=far'); });
  it('연락처는 받아들인 때만 생기고, 한 번 거절해도 다시 만난 뒤 한 번 더 묻는다', () => {
    const no = run(who, { [first]: 'no', sb1: 'leave', [card]: 'no', [again]: good }), yes = run(who, { [first]: 'no', sb1: 'leave', [card]: 'card', [again]: good });
    expect(hasLink(no.s, who)).toBe(false); expect(no.k.some((x) => x.startsWith('4='))).toBe(false); expect(hasLink(yes.s, who)).toBe(true); expect(yes.k.some((x) => x.startsWith('4='))).toBe(true);
  });
  it('친구로 답하면 다시 고백하지 않는다. 내가 먼저 물으면 상대도 다시 대답한다', () => {
    const friend = run(who, { 6: 'friend' }, 34); expect(friend.k.filter((x) => /^6b?=/.test(x))).toEqual(['6=friend']); expect(lover(friend.s)).toBe(0);
    const turn = run(who, { 6: 'friend', 8: 'ask' }, 34); expect(turn.k.slice(-2)).toEqual(['8=ask', '7=go']); expect(lover(turn.s)).toBe(n);
  });
  it('나중에라고 답하면 정한 날이 지나야 다시 만난다', () => {
    const { seen } = run(who, { 6: 'later' }, 30), a = seen.find((x) => x.ans === 'later')!, b = seen.find((x) => x.ev.endsWith('6b'))!; expect(b.day - a.day).toBeGreaterThanOrEqual(json.pace.again);
  });
  it('약속을 놓치면 다시 잡고, 그만두면 친구로 돌아가는 것도 서로 묻는다', () => {
    expect(run(who, { 6: 'same', 7: 'miss' }, 30).k.at(-1)).toBe('7b=go');
    const { k, s } = run(who, { 6: 'same', 7: 'miss', '7b': 'end', 10: 'again' }, 34); expect(k.at(-1)).toBe('10=again'); expect(lover(s)).toBe(0);
  });
  it('이번 장면의 그림과 LINK 얼굴이 있다', () => { for (const p of [guestHalf(who)!, linkContact(who)!]) expect(hasArt(p), p).toBe(true); });
});
function NAME(who: Who) { return { T05: '지강우', T10: '채이든', T12: '오세빈' }[who]; }

describe('여러 사람', () => {
  it('하루에 한 명, 같은 사람은 정한 날이 지나야 다시 나온다', () => {
    const s = at(22), seen = live(s, { 6: 'friend' }, 60, ['T05', 'T10', 'T12']), by = new Map<number, Set<string>>();
    for (const x of seen) by.set(x.day, (by.get(x.day) ?? new Set()).add(x.who));
    expect(Math.max(...[...by.values()].map((x) => x.size))).toBe(json.pace.perDay);
    for (const who of Object.keys(FAM)) { const d = [...new Set(seen.filter((x) => x.who === who).map((x) => x.day))]; expect(d.length).toBeGreaterThan(5); for (let i = 1; i < d.length; i++) expect(d[i]! - d[i - 1]!).toBeGreaterThanOrEqual(json.pace.same); }
  });
  it('같은 밤에 겹치면 이어지는 만남이 첫 만남보다 먼저다', () => {
    const ids = Object.keys(days.scenes).filter((x) => /^e\.(kw|ed|se)/.test(x)).sort(byRank), i = (x: string) => ids.indexOf('e.' + x);
    expect(i('kw3b')).toBeLessThan(i('ed7')); expect(i('ed7')).toBeLessThan(i('kw6')); expect(i('kw6')).toBeLessThan(i('ed1')); expect(i('se10')).toBeLessThan(i('kw1'));
  });
  it('만나는 사람이 있으면 두 번째 사람에게 바로 답할 수 없고, 먼저 정리해야 한다', () => {
    const s = at(22); live(s, { 6: 'same' }, 12, ['T05']); expect(lover(s)).toBe(5);
    const two = structuredClone(s), seen = live(two, { ed6: 'same' }, 14, ['T10']); expect(lover(two)).toBe(5); expect(seen.some((x) => x.ans === 'same')).toBe(false);
    const k = live(s, { ed6: 'part', kw9: 'end', ed6b: 'same', kw10: 'again' }, 24, ['T05', 'T10']).map((x) => `${x.ev}=${x.ans}`);
    expect(k.indexOf('e.kw9=end')).toBeGreaterThan(k.indexOf('e.ed6=part')); expect(k.indexOf('e.ed6b=same')).toBeGreaterThan(k.indexOf('e.kw9=end')); expect(k).toContain('e.kw10=again');
    expect(lover(s)).toBe(10); expect(read(s, 'team', 'v.part')).toBe(0);
  });
  it('마음을 바꿔 계속 만나기로 하면 아무도 바뀌지 않는다', () => {
    const s = at(22); live(s, { 6: 'same' }, 12, ['T05']); const k = live(s, { ed6: 'part', kw9: 'stay' }, 24, ['T05', 'T10']).map((x) => x.ev); expect(lover(s)).toBe(5); expect(k).not.toContain('e.ed6b');
  });
  it('이미 팀에 있는 옛 저장에서는 같은 사람이 밖에서 나오지 않는다', () => { const s = at(22); s.members[3]!.id = 'T05'; expect(live(s, {}, 10, ['T05'])).toEqual([]); });
  it('간격은 자료의 값을 따르고 지표는 저장에 남는다', () => {
    const s = at(22); mark(s, 'T05'); expect(paceOk(s, 'T05')).toBe(false); expect(paceOk(s, 'T10')).toBe(false); s.day++; expect(paceOk(s, 'T10')).toBe(true); expect(paceOk(s, 'T05')).toBe(false);
    s.day += json.pace.same; expect(paceOk(s, 'T05')).toBe(true); mark(s, 'T05', 'later'); s.day += json.pace.same; expect(paceOk(s, 'T05')).toBe(false); s.day += json.pace.again; expect(paceOk(s, 'T05')).toBe(true);
    write(s, R, 'team', 'v.lover', 5); expect(read(deserialize(serialize(s)), 'team', 'v.lover')).toBe(5);
  });
  it('스무 명 모두 상반신 그림과 얼굴 자리가 있다', () => { for (const [id, x] of Object.entries(OUTSIDE)) { expect(hasArt(guestHalf(id)!), id).toBe(true); const [cx, top, chin] = x.face as [number, number, number]; expect(cx > 300 && cx < 740 && top < chin && chin < 520, id).toBe(true); } });
});

// 갈림길과 팀 밖 사람들의 답은 어느 것을 골라도 상대(멤버 · 팀 · 돈) 쪽 수치와 매니저 능력치가 함께 움직인다(DEC-476)
it('모든 답에 상대 수치와 매니저 능력치가 붙어 있다', () => {
  const lanes = ['갈림길', '팀 밖 사람들'], from = Object.entries(days.scenes).filter(([, r]) => lanes.includes((r as { lane?: string }).lane ?? '')).map(([id]) => id);
  const all = new Set(from), bare: string[] = [];
  for (const id of all) for (const c of DB.events[id]?.cmds ?? []) {
    if (c.c === 'if') for (const a of c.arms) if (a.go) all.add(a.go);
    if (c.c === 'ask') for (const o of c.opts) {
      if (o.go) all.add(o.go);
      const fx = o.fx ?? [];
      if (!fx.some((f) => f.who === 'manager') || !fx.some((f) => f.who !== 'manager')) bare.push(`${id} ${o.id}`);
    }
  }
  expect(all.size).toBeGreaterThan(60); expect(bare).toEqual([]);
});
