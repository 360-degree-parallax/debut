// DEC-221 운동대회 · 가면 노래 · 떠나려는 멤버 · 회사 결정: 화면만 바꿈. 같은 씨앗 = 같은 값(중간 저장 · 옛 저장 포함), 그림 파일이 있음.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { airMasked, annualView, answerLeak, answerMasked, answerSports, devAnnual, devMaskedStage, devSportsEnd, pendingAnnual, recordMasked, runSports } from '../src/core/annual';
import { devOpenExit, exitMoney, exitTalk, exitView } from '../src/core/exit';
import { ensureLife } from '../src/core/life';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import type { GameState } from '../src/core/model';

const SRC = import.meta.glob(['../src/ui/big/{Exit,Masked,Sports}.tsx', '../src/ui/Company.tsx'], { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;
const FILES = Object.keys(import.meta.glob(['../public/art/{story,link-live,cards}/**/*.webp', '../public/scene/**/*.webp'])).map((f) => f.replace('../public/', ''));
const game = (seed = 5) => { const s = newGame(seed, F.memberIds, R, F); s.day = 100; s.company.debutDay = 0; return s; };
const again = (s: GameState) => deserialize(serialize(s));
const values = (s: GameState) => ({ m: s.members.map((m) => m.state), g: s.group, c: s.company.balance, rel: s.rel.mgr });

describe('DEC-221 큰 무대와 위기', () => {
  it('운동대회: 고른 뒤 저장했다 열어도 결과가 같고, 보여 주기 시험 값은 효과를 더하지 않음', () => {
    const s = game(); devAnnual(s, 'sports', R);
    const e = ensureLife(s).sports.at(-1)!;
    expect(answerSports(s, e.key, [s.members[0]!.id, s.members[1]!.id], R)).toBeNull();
    const t = again(s);
    runSports(s, e, R); runSports(t, ensureLife(t).sports.at(-1)!, R);
    expect(values(t)).toEqual(values(s));
    expect(ensureLife(t).sports.at(-1)).toEqual(e);
    const before = JSON.stringify(values(s));
    for (const k of ['금', '은', '동', '꼴찌', '다침'] as const) devSportsEnd(s, k);
    expect(JSON.stringify(values(s))).toBe(before);
  });

  it('가면 노래: 녹화 · 샘 · 공개를 중간 저장으로 나눠도 같은 값', () => {
    const play = (save: boolean) => {
      let s = game(9); devAnnual(s, 'masked', R);
      const id = ensureLife(s).masked.at(-1)!.id;
      expect(answerMasked(s, id, [s.members[0]!.id], R)).toBeNull();
      const show = () => ensureLife(s).masked.find((x) => x.id === id)!;
      const pause = () => { if (save) s = again(s); };
      pause(); recordMasked(s, show(), R); pause();
      if (show().leak) { s.day = show().leak!.day; expect(answerLeak(s, id, 'tease', R)).toBe(true); pause(); }
      s.day = show().airDay!; airMasked(s, show(), R);
      return { v: values(s), x: show() };
    };
    expect(play(true)).toEqual(play(false));
  });

  it('가면 노래 시험 장면 셋이 화면 대기열에 뜸', () => {
    for (const [k, kind] of [['녹화', 'maskedRecord'], ['샘', 'maskedLeak'], ['공개', 'maskedAir']] as const) {
      const s = game(); devMaskedStage(s, k, R);
      const p = pendingAnnual(s)!;
      expect(p.kind).toBe(kind);
      expect(annualView(s, p, R).title).toBeTruthy();
    }
  });

  it('떠나려는 멤버: 답 다섯 모두 · 돈 단계 저장 뒤에도 같은 값 · 미루기는 없음', () => {
    const open = () => { const s = game(); expect(devOpenExit(s, R)).toBe(true); return s; };
    const talk = exitView(open(), R)!.talk;
    expect(talk).toHaveLength(5);
    for (const o of talk) {
      const a = open(), b = again(open());
      exitTalk(a, o.id, R); exitTalk(b, o.id, R);
      expect(values(b)).toEqual(values(a));
      if (a.life!.exit!.step !== 'money') continue;
      const c = again(a);
      exitMoney(a, 'let', R); exitMoney(c, 'let', R);
      expect(values(c)).toEqual(values(a));
      expect(exitView(c, R)!.result).toBe('leave');
    }
  });

  it('새 화면이 쓰는 그림이 모두 있음', () => {
    expect(Object.keys(SRC)).toHaveLength(4);
    const paths = [...Object.values(SRC).join('\n').matchAll(/'((?:art|scene)\/[\w/.-]+\.webp)'/g)].map((m) => m[1]!);
    expect(paths.length).toBeGreaterThan(5);
    for (const p of paths) expect(FILES, p).toContain(p);
    for (const id of ['T01', 'T02', 'T03', 'T20']) for (const p of [`art/story/settle-${id}.webp`, `art/link-live/${id}.webp`]) expect(FILES, p).toContain(p);
  });
});
