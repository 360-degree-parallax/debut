// 팀 밖 사람의 이야기를 하루씩 넘기며 살아 보는 시험의 공통 부분
import { describe, expect, it } from 'vitest';
import days from '../data/event-days.json';
import json from '../data/outside.json';
import { act, R } from '../src/game';
import { deliverEvents, dueScenes, eventReplies, eventView, ready } from '../src/core/event-run';
import type { GameState } from '../src/core/model';
import { hasLink, outsideStage } from '../src/core/outside';
import { deserialize, serialize } from '../src/core/save';
import { DB, read } from '../src/core/stat';
import { debuted } from '../src/dev/saves';
import { guestHalf } from '../src/ui/guest-art';
import { linkContact } from '../src/ui/link-contacts';
import { hasArt } from '../src/art';

const base = debuted();
export const at = (week: number): GameState => { const s = structuredClone(base); s.day = s.company.debutDay! + (week - 13) * 7; s.phase = 'night'; s.minute = 23 * 60; s.inbox = []; return s; };
/** 사람 번호 → 이벤트 이름의 앞 글자 · 만나기 시작하는 주. 갈림길에서 먼저 만나는 네 사람은 [첫 장면, 가까워지는 답, 거절하는 답]도 적는다 */
export const FAM = {
  T05: ['kw', 22], T10: ['ed', 22], T12: ['se', 64, 'sb1', 'date', 'leave'],
  T04: ['yh', 27], T06: ['sd', 36], T09: ['jo', 46], T14: ['jy', 58],
  T07: ['jr', 32], T18: ['yj', 53, 'js1', 'down', 'keep'], T21: ['mj', 40, 'jh1', 'card', 'mail'], T24: ['bj', 50],
  T13: ['ws', 30], T17: ['ih', 40], T08: ['sk', 24], T23: ['ls', 64, 'sg1', 'voice', 'off'],
  T11: ['gw', 38], T15: ['ms', 28], T16: ['mh', 44], T19: ['gt', 52], T22: ['jn', 34],
} as const satisfies Record<string, readonly [string, number, string?, string?, string?]>;
export type Who = keyof typeof FAM;
export interface Step { ev: string; ans: string; day: number; who: string }
const isScene = (id: string) => id.startsWith('e.') && DB.events[id]?.kind === '장면';
/** 하루씩 넘기며 whos의 일만 겪는다. 답은 이벤트 이름(kw1)이나 뒷부분(6)으로 정하고, 없으면 첫 답 */
export function live(s: GameState, answers: Record<string, string>, weeks: number, whos: Who[]): Step[] {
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
const from = (who: Who) => FAM[who][1];
export const lover = (s: GameState) => read(s, 'team', 'v.lover');
/** 갈림길에서 같은 사람이 나오는 다른 이야기는 겪되 셈에서는 뺀다 */
const run = (who: Who, answers: Record<string, string>, weeks = 24) => { const [p, , first] = FAM[who] as readonly [string, number, string?], s = at(from(who)), seen = live(s, answers, weeks, [who]).filter((x) => x.ev.startsWith('e.' + p) || x.ev === 'e.' + first); return { s, seen, k: keys(seen) }; };
/** 앞의 세 사람은 다시 만날 때의 답 이름이 다르다 */
const AGAIN: Partial<Record<Who, [string, string, string]>> = { T05: ['kw2', 'own', 'mine'], T10: ['ed2', 'free', 'num'], T12: ['se1', 'rest', 'more'] };

/** 한 사람의 이야기를 처음부터 끝까지 살아 본다 */
export const person = (who: Who) => describe(String(DB.events['e.' + FAM[who][0] + 'c']!.bond!.who) + ' ' + FAM[who][0], () => {
  const [p, , first = p + '1', , no = 'no'] = FAM[who] as readonly [string, number, string?, string?, string?], n = Number(who.slice(1)), card = p + 'c', [again, good, bad] = AGAIN[who] ?? [p + '2', 'good', 'bad'];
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
    const never = run(who, { [first]: no, [card]: 'no', [again]: good }), yes = run(who, { [first]: no, [card]: 'card', [again]: good });
    expect(hasLink(never.s, who)).toBe(false); expect(never.k.some((x) => x.startsWith('4='))).toBe(false); expect(hasLink(yes.s, who)).toBe(true); expect(yes.k.some((x) => x.startsWith('4='))).toBe(true);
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
