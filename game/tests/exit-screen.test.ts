// 이탈 화면 「출입증」(07-ideation/exit-pass): 결과 → 화면 · 그림 표 · 남았을 때 카드 없음 · 표에 없는 멤버 · 이유 둘 · 잔고 부족.
import { describe, expect, it } from 'vitest';
import ART from '../data/exit-art.json';
import BIG from '../data/big-stage.json';
import { RULES, TEST_FIXTURE as F, type Rules } from '../src/core/config';
import { devOpenExit, exitMoney, exitTalk, exitView } from '../src/core/exit';
import { newGame } from '../src/core/setup';
import type { GameState } from '../src/core/model';
import { exitPicture, exitStep, headTail, said, twoLines } from '../src/ui/exit-screen';
import { momentSnapOf, momentsForChange } from '../src/ui/moment-watch';

const IDS = ['T01', 'T02', 'T03', 'T20'];
const SLOTS = ['badge', 'talk', 'stay', 'money'] as const;
/** 표가 이미 자리를 정해 둔 새 그림(화면 전체로 쓰지 않음) */
const PLACED = ['T01 talk', 'T02 talk', 'T02 stay'];
const all = () => true;
/** 나중에 올 새 파일은 없고 표의 그림은 있음 */
const IN_TABLE = new Set(Object.values(ART.members).flatMap((r) => Object.values(r).map((a) => a.src)));
const noNew = (p: string) => !/art\/story\/exit-/.test(p) || IN_TABLE.has(p);
const withExit = (f: (e: Rules['life']['exit']) => void): Rules => { const r = structuredClone(RULES); f(r.life.exit); return r; };
const WIN = withExit((e) => { e.talk = { ...e.talk, fit: 1, near: 1, wrong: 1, max: 1 }; });
const LOSE = withExit((e) => { e.talk = { ...e.talk, fit: 0, near: 0, wrong: 0, perAptPoint: 0, perMindLevel: 0 }; });
const PAID = { ...LOSE, life: { ...LOSE.life, exit: { ...LOSE.life.exit, money: { ...LOSE.life.exit.money, chance: 1, perHold: 0 } } } } as Rules;
const REFUSE = { ...LOSE, life: { ...LOSE.life, exit: { ...LOSE.life.exit, money: { ...LOSE.life.exit.money, chance: 0 } } } } as Rules;

const open = () => { const s = newGame(5, F.memberIds, RULES, F); s.day = 100; s.company.debutDay = 0; s.company.balance = 10_000_000; expect(devOpenExit(s, RULES)).toBe(true); return s; };
const view = (s: GameState) => exitView(s, RULES)!;

describe('이탈 화면의 차례', () => {
  it('① 반납 → ② 이유와 답 → ③ 계약 조건', () => {
    const s = open();
    expect(exitStep(view(s), false)).toBe('night');
    expect(exitStep(view(s), true)).toBe('answer');
    exitTalk(s, 'endure', LOSE);
    expect(exitStep(view(s), false)).toBe('money'); // 저장 뒤 다시 열어도 ③부터
  });

  it('네 결과가 각각의 화면으로: 말로 남음 · 돈으로 남음 · 돈으로도 떠남 · 붙잡지 않음', () => {
    const run = (R: Rules, money?: string) => {
      const s = open();
      exitTalk(s, 'endure', money ? R : WIN);
      if (money) expect(exitMoney(s, money, R)).toBeNull();
      return { s, v: view(s), step: exitStep(view(s), true) };
    };
    expect(run(WIN).step).toBe('stay');
    expect(run(PAID, 'share').step).toBe('paid');
    const refused = run(REFUSE, 'share'), let_ = run(REFUSE, 'let');
    expect([refused.step, let_.step]).toEqual(['gone', 'gone']);
    // 떠남: 돈으로도 못 잡았을 때만 「돈 얘기가 아니에요.」가 앞에 붙음
    expect(refused.v.lines).toHaveLength(3);
    expect(said(refused.v.lines.at(-2)!)).toBe('돈 얘기가 아니에요.');
    expect(let_.v.lines).toHaveLength(2);
    // 고리 수 = 떠나기 전 인원(떠난 멤버는 이미 빠져 있음)
    expect(let_.s.members.length + 1).toBe(open().members.length);
  });

  it('남거나 떠나도 이름 카드 · 연출 · 축하 진동이 없음', () => {
    for (const [R, money] of [[WIN], [PAID, 'share'], [REFUSE, 'let']] as [Rules, string?][]) {
      const s = open();
      const a = momentSnapOf(s);
      exitTalk(s, 'endure', R);
      if (money) exitMoney(s, money, R);
      const m = momentsForChange(a, momentSnapOf(s));
      expect(view(s).result).not.toBeNull();
      expect(m).toEqual({ fx: [], haptic: null });
    }
  });
});

describe('이탈 화면의 글', () => {
  it('이유가 둘이면 말만 둘, 잔고가 모자라면 그 조건만 막힘(긴 안내는 그대로 있음)', () => {
    const s = open();
    s.life!.exit!.reasons = ['behind', 'unheard'];
    expect(view(s).reasons.map(said)).toEqual(['제 자리가 없는 것 같아요. 다들 저보다 잘해요.', '말해도 달라지는 게 없을 것 같았어요. 그래서 말을 안 했어요.']);
    exitTalk(s, 'endure', LOSE);
    s.company.balance = RULES.life.exit.money.cost.rest;
    const blocked = view(s).money.filter((o) => o.block).map((o) => o.id);
    expect(blocked).toEqual(['share']);
    expect(view(s).money.find((o) => o.id === 'share')!.block).toBeTruthy();
  });

  it('첫 문장만 크게', () => {
    expect(headTail('안준희가 팀을 떠났다. 숙소 방 하나가 비었다.')).toEqual(['안준희가 팀을 떠났다.', '숙소 방 하나가 비었다.']);
    expect(headTail('한 문장.')).toEqual(['한 문장.', '']);
  });

  it('① 새 글: 네 멤버와 그 밖, 모두 초안 표시', () => {
    expect(Object.keys(BIG.exit.returnLines)).toEqual([...IDS, 'etc']);
    expect(BIG.exit._todo).toContain('codex');
  });
});

describe('이탈 화면의 그림', () => {
  it('떠나는 날 그림은 떠난 화면에만', () => {
    expect(exitPicture('T03', 'gone', all).src).toBe('art/story/exit-T03.webp');
    expect(exitPicture('T03', 'talk', all).src).toBe('activity-cards/T10.webp');
    for (const id of ['T01', 'T02', 'T20', 'T99']) expect(exitPicture(id, 'gone', all).src).toBeNull();
  });

  it('새 파일이 없으면 표의 그림, 웃는 사진(badge)은 이야기 자리에 쓰지 않음', () => {
    for (const id of IDS) for (const slot of SLOTS) expect(exitPicture(id, slot, noNew).src).toBe((ART.members as Record<string, Record<string, { src: string }>>)[id]![slot]!.src);
    for (const id of IDS) expect(exitPicture(id, 'talk', noNew).src).not.toBe(exitPicture(id, 'badge', noNew).src);
  });

  it('exit-{멤버} · exit-stay-{멤버}를 넣으면 ②③ · ④-가만 화면 전체 한 장', () => {
    for (const id of [...IDS, 'T99']) for (const [slot, name] of [['talk', 'exit'], ['stay', 'exit-stay']] as const) {
      if (PLACED.includes(`${id} ${slot}`) || (id === 'T03' && slot === 'talk')) expect(exitPicture(id, slot, all).full).toBe(false);
      else expect(exitPicture(id, slot, all)).toEqual({ src: `art/story/${name}-${id}.webp`, pos: '50% 0', full: true });
    }
    for (const slot of ['badge', 'money'] as const) expect(exitPicture('T01', slot, all).full).toBe(false);
  });

  it('표에 없는 멤버 · 없는 파일은 그림 없이(화면이 반신으로 대신)', () => {
    for (const slot of SLOTS) expect(exitPicture('T99', slot, noNew)).toMatchObject({ src: null, full: false });
    expect(exitPicture('T01', 'badge', () => false).src).toBeNull();
  });

  it('표의 그림 파일이 모두 있음', async () => {
    const fs = 'node:fs';
    const { existsSync } = await import(/* @vite-ignore */ fs);
    for (const row of Object.values(ART.members)) for (const a of Object.values(row)) expect(existsSync(`public/${a.src}`), a.src).toBe(true);
    expect(existsSync('public/art/manager-id.png')).toBe(true);
  });
  it('두 문장은 문장마다 한 줄, 한 문장이나 세 문장은 그대로', () => {
    expect(twoLines(BIG.exit.returnLines.T02)).toEqual(['이거 먼저 받으세요.', '안 그러면 도로 들고 가요.']);
    expect(twoLines(BIG.exit.returnLines.T03)).toHaveLength(1);
    expect(twoLines('하나. 둘. 셋.')).toEqual(['하나. 둘. 셋.']);
  });
});
