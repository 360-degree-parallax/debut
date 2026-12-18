// 관계 장면 B01~B18(bond-scenes.ts): 원화가 실제로 불리는지, 조건 · 순서 · 저장 · 사진첩.
// B09는 승인된 대기실 원화를 사용한다. B15는 원화 연동 보류.
import { describe, expect, it } from 'vitest';
import { BOND, bondClose, bondCutOf, bondNight, bondPick, bondView, ensureBond, todayJobs } from '../src/core/bond-scenes';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { lifeNight, pendingLife } from '../src/core/life-night';
import type { GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import { GALLERY, syncGallery } from '../src/ui/gallery-defs';
import cutsJson from '../../04-scenario/cg-bond-inventory.json';

const IDS = ['T01', 'T02', 'T03', 'T20'];
const ALL_CUTS = (cutsJson as { cuts: { id: string; file: string }[] }).cuts;
const HELD = ['B15'];
const CUTS = ALL_CUTS.filter((c) => !HELD.includes(c.id));
const FILES = new Set(Object.keys(import.meta.glob('../public/art/bond/*.webp')).map((f) => f.replace('../public/', '')));

function game(day = 20): GameState {
  const st = newGame(11, IDS, R, F);
  st.day = day;
  st.company.debutDay = 10;
  for (const id of IDS) Object.assign(st.rel.mgr[id]!, { chemi: 90, rapport: 90, guard: 0, stage: undefined });
  return st;
}
/** 오늘 끝낸 업무 기록 한 줄(activity.ts와 같은 모양) */
const did = (st: GameState, task: string, members: string[] = IDS) => st.processed.push(`d${st.day}:${task}.basic:${members.join('+')}:u${st.processed.length}`);
/** 띄운 장면을 끝까지: 선택이 있으면 첫 답 */
function finish(st: GameState, pick?: string): string {
  const v = bondView(st)!;
  if (!v.done) expect(bondPick(st, pick ?? v.choices[0]!.id)).toBe(true);
  const id = v.id;
  expect(bondClose(st)).toBe(true);
  return id;
}

describe('관계 장면 데이터', () => {
  it('보류한 두 장을 뺀 원화 23장이 전부 어떤 장면에서 불린다', () => {
    const used = new Set<string>();
    for (const s of BOND.scenes) if (s.cut) used.add(s.cut);
    for (const b of Object.values(BOND.drink.branches)) used.add(b.cut);
    for (const m of IDS) { used.add(BOND.chains[m]!.distance.cut); used.add(BOND.chains[m]!.repair.cut); }
    expect([...used].sort()).toEqual(CUTS.map((c) => c.id).sort());
    for (const c of ALL_CUTS) expect(FILES.has(c.file), c.file).toBe(true);
    for (const id of HELD) expect(BOND.scenes.find((x) => x.id === id)?.cut).toBeUndefined();
  });
  it('원화가 있는 장면은 cg 표시 줄이 있고, 업무 묶음 이름은 모두 정의돼 있다', () => {
    const groups = new Set(Object.keys(BOND.rules.groups));
    const lines = (l: [string, string, string?][]) => l.some((x) => x[2] === 'cg');
    for (const s of BOND.scenes) {
      expect(lines(s.lines), s.id).toBe(!!s.cut);
      for (const t of s.when.tasks ?? []) if (t.startsWith('@')) expect(groups.has(t.slice(1)), t).toBe(true);
    }
    for (const b of Object.values(BOND.drink.branches)) expect(lines(b.lines)).toBe(true);
    for (const m of IDS) {
      const c = BOND.chains[m]!;
      expect(lines(c.distance.lines) && lines(c.repair.lines), m).toBe(true);
      expect(c.start.choices).toHaveLength(3);
    }
  });
  it('B16-P 선택지와 B16 분기가 짝이 맞는다(편성표와 같음)', () => {
    expect(BOND.order.choices!.map((c) => c.id).sort()).toEqual(Object.keys(BOND.drink.branches).sort());
    expect(BOND.drink.branches['water']!.cut).toBe('B16-water');
    for (const k of ['americano', 'vanilla', 'peach']) expect(BOND.drink.branches[k]!.cut).toBe('B16-drinks');
  });
});

describe('관계 장면 판정', () => {
  it('그날 업무에 그 멤버가 없으면 띄우지 않고, 있으면 다음 아침에 한 장면', () => {
    const st = game();
    bondNight(st, R);
    expect(pendingLife(st)).toBeNull();
    did(st, 'train_solo', ['T01']);
    expect(todayJobs(st)).toEqual([{ task: 'train_solo', members: ['T01'] }]);
    lifeNight(st, R);
    const p = pendingLife(st);
    expect(p && p.kind).toBe('bond');
    expect(bondView(st)!.member).toBe('T01');
  });
  it('관계 단계가 모자라면 띄우지 않는다(DEC-176 단계)', () => {
    const st = game();
    for (const id of IDS) Object.assign(st.rel.mgr[id]!, { chemi: 0, rapport: 0, guard: 100 });
    did(st, 'train_team4');
    bondNight(st, R);
    expect(ensureBond(st).pending).toBeNull();
  });
  it('첫 주(DAY 8 전)에는 나오지 않는다', () => {
    const st = game(3);
    did(st, 'train_team4');
    bondNight(st, R);
    expect(ensureBond(st).pending).toBeNull();
  });
  it('원화 장면 뒤에는 cgGap일 동안 다음 원화 장면이 없다', () => {
    const st = game();
    did(st, 'train_team4');
    bondNight(st, R);
    finish(st);
    st.day += 1;
    did(st, 'train_team4');
    bondNight(st, R);
    // B16-P · B15(원화 없음)는 간격과 상관없이 나올 수 있으니 그건 넘김
    const p = ensureBond(st).pending;
    expect(p === null || p.id === 'B16-P' || !bondCutOf(p.id)).toBe(true);
  });
  it('선택지를 고르면 반응 줄이 이어지고, 닫으면 사진첩에 원화가 남는다', () => {
    const st = game();
    did(st, 'train_solo', ['T01']);
    bondNight(st, R);
    const v = bondView(st)!;
    expect(v.done).toBe(false);
    const before = v.lines.length;
    expect(bondPick(st, 'nope')).toBe(false);
    expect(bondPick(st, v.choices[1]!.id)).toBe(true);
    const after = bondView(st)!;
    expect(after.done).toBe(true);
    expect(after.lines.length).toBeGreaterThan(before);
    expect(after.lines.some((x) => x.cut === v.id)).toBe(true);
    expect(bondClose(st)).toBe(true);
    expect(st.gallery?.['bond:' + v.id]).toBeTruthy();
    expect(ensureBond(st).seen[v.id]!.pick).toBe(v.choices[1]!.id);
  });
  it('앞 장면(after)이 없으면 다음 장면은 건너뛴다(B03은 B02 뒤)', () => {
    const st = game();
    const b = ensureBond(st);
    b.seen['B01'] = { day: 1 };
    did(st, 'field_escort', ['T01']);
    bondNight(st, R);
    expect(b.pending?.id).not.toBe('B03');
  });
  it('데뷔 전에는 B07(첫 단독 대기실)이 나오지 않는다', () => {
    const st = game();
    st.company.debutDay = 99;
    const b = ensureBond(st);
    for (const s of BOND.scenes) if (s.id !== 'B07') b.seen[s.id] = { day: 0 };
    b.order = { pick: 'water', day: 0 }; b.seen['B16-P'] = { day: 0 }; b.seen['B16'] = { day: 0 };
    did(st, 'field_escort', ['T02']);
    bondNight(st, R);
    expect(b.pending).toBeNull();
    st.company.debutDay = 0;
    bondNight(st, R);
    expect(b.pending?.id).toBe('B07');
  });
});

describe('편성표대로 둔 B09 · B15', () => {
  it('B09는 대기실(방송 · 촬영) 업무 뒤 대기실 CG를 띄우고 사진첩에 남는다', () => {
    const st = game();
    const b = ensureBond(st);
    for (const s of BOND.scenes) if (s.id !== 'B09') b.seen[s.id] = { day: 0 };
    b.order = { pick: 'water', day: 0 }; b.seen['B16-P'] = { day: 0 }; b.seen['B16'] = { day: 0 };
    b.lastCg = st.day;
    did(st, 'field_shoot', ['T03']);
    bondNight(st, R);
    expect(b.pending).toBeNull();
    b.lastCg = 0;
    bondNight(st, R);
    expect(b.pending?.id).toBe('B09');
    const v = bondView(st)!;
    expect(v.lines[0]).toEqual({ line: ['T03', '저 사람이 범인이에요.', 'cg'], cut: 'B09' });
    expect(v.lines.every((x) => x.cut === 'B09')).toBe(true);
    const restored = deserialize(serialize(st))!;
    expect(bondView(restored)?.lines[0]?.cut).toBe('B09');
    expect(st.gallery?.['bond:B09']).toBeFalsy();
    expect(v.choices.map((c) => c.label)).toEqual(['그럼 아까 죽은 사람은 누구야?', '처음부터 다시 봐야겠다.', '너 진짜 얄밉다.']);
    finish(st);
    expect(st.gallery?.['bond:B09']).toBeTruthy();
    expect(GALLERY.find((x) => x.id === 'bond:B09')?.image).toBe('art/bond/B09.webp');
  });
  it('이전 저장에서 읽은 B09는 재생하지 않고 사진만 한 번 복원한다', () => {
    const st = game();
    const b = ensureBond(st);
    for (const s of BOND.scenes) b.seen[s.id] = { day: 12 };
    b.order = { pick: 'water', day: 0 }; b.seen['B16-P'] = { day: 0 }; b.seen['B16'] = { day: 0 };
    b.seen.B09 = { day: 12, pick: 'b' };
    did(st, 'field_shoot', ['T03']);
    bondNight(st, R);
    expect(b.pending).toBeNull();
    expect(st.gallery?.['bond:B09']).toBeFalsy();
    syncGallery(st);
    const art = st.gallery?.['bond:B09'];
    expect(art).toBeTruthy();
    syncGallery(st);
    expect(st.gallery?.['bond:B09']).toEqual(art);
    expect(b.seen.B09).toEqual({ day: 12, pick: 'b' });
  });
  it('B15는 도입만, 원화 없이 확인으로 닫는다', () => {
    const st = game();
    const b = ensureBond(st);
    for (const s of BOND.scenes) if (s.id !== 'B15') b.seen[s.id] = { day: 0 };
    b.order = { pick: 'water', day: 0 }; b.seen['B16-P'] = { day: 0 }; b.seen['B16'] = { day: 0 };
    did(st, 'train_team4');
    bondNight(st, R);
    expect(b.pending?.id).toBe('B15');
    const v = bondView(st)!;
    expect(v.done).toBe(true);
    expect(v.lines.some((x) => x.cut)).toBe(false);
    finish(st);
    expect(st.gallery?.['bond:B15']).toBeFalsy();
  });
});

describe('B16-P → B16 음료', () => {
  it('주문에서 고른 음료가 7일 뒤 연습 날 원화로 돌아온다', () => {
    const st = game();
    const b = ensureBond(st);
    for (const s of BOND.scenes) b.seen[s.id] = { day: 0 };
    did(st, 'field_shoot', ['T20']);
    bondNight(st, R);
    expect(b.pending?.id).toBe('B16-P');
    expect(bondView(st)!.lines.some((x) => x.cut)).toBe(false);
    finish(st, 'water');
    expect(b.order).toEqual({ pick: 'water', day: st.day });
    st.day += 3;
    did(st, 'train_team4');
    bondNight(st, R);
    expect(b.pending).toBeNull();
    st.day += 4;
    did(st, 'train_team4');
    bondNight(st, R);
    expect(b.pending?.id).toBe('B16');
    expect(bondView(st)!.lines.some((x) => x.cut === 'B16-water')).toBe(true);
    finish(st);
    expect(st.gallery?.['bond:B16-water']).toBeTruthy();
    expect(bondCutOf('B16', 'americano')).toBe('B16-drinks');
  });
});

describe('B17 · B18 줄기', () => {
  function chainGame() {
    const st = game(50);
    const b = ensureBond(st);
    for (const s of BOND.scenes) b.seen[s.id] = { day: 0 };
    b.order = { pick: 'americano', day: 0 }; b.seen['B16-P'] = { day: 0 }; b.seen['B16'] = { day: 0 };
    st.link = { ev: { l04: { start: 0, i: 9, due: 0, wait: null, picks: {}, done: true } }, lastStart: 0, today: { day: -1, n: 0, c: 0 } };
    st.processed.push('d3:train_joint.basic:T01+T20:x');
    return { st, b };
  }
  const night = (st: GameState, step = 2) => { st.day += step; did(st, 'train_team4'); bondNight(st, R); };

  it('LINK 약속 → 미룸 → 재확인에서 또 미룸 → B17 원화 → 수습 → B18 원화', () => {
    const { st, b } = chainGame();
    night(st, 0);
    expect(b.pending).toMatchObject({ id: 'B17-T20', step: 'start' });
    finish(st, 'whole'); // 전체 안무부터(준희 것을 미룸)
    expect(b.chain['T20']!.step).toBe('recheck');
    night(st);
    expect(b.pending?.step).toBe('recheck');
    finish(st, 'slip');
    night(st);
    expect(b.pending?.step).toBe('distance');
    expect(bondView(st)!.lines.some((x) => x.cut === 'B17-T20')).toBe(true);
    finish(st, 'act');
    expect(st.gallery?.['bond:B17-T20']).toBeTruthy();
    night(st, 1);
    expect(b.pending).toBeNull(); // 원화 간격
    night(st, 5);
    expect(b.pending?.step).toBe('repair');
    finish(st);
    expect(st.gallery?.['bond:B18-T20']).toBeTruthy();
    expect(b.chain['T20']!.step).toBe('done');
  });
  it('중간에 해결하면 거리감 없이 끝난다', () => {
    const { st, b } = chainGame();
    night(st, 0);
    finish(st, 'first');
    expect(b.chain['T20']!.step).toBe('closed');
    const { st: st2, b: b2 } = chainGame();
    night(st2, 0);
    finish(st2, 'whole');
    night(st2);
    finish(st2, 'fix');
    expect(b2.chain['T20']!.step).toBe('closed');
    night(st2); night(st2);
    expect(b2.pending).toBeNull();
  });
  it('LINK 약속이 없으면 줄기가 시작되지 않는다', () => {
    const { st, b } = chainGame();
    st.link = null;
    night(st, 0);
    expect(b.pending).toBeNull();
  });
});

describe('저장 · 사진첩', () => {
  it('띄운 장면과 고른 답이 저장 뒤에도 남고, 사진첩은 본 기록에서 복원된다', () => {
    const st = game();
    did(st, 'train_solo', ['T01']);
    bondNight(st, R);
    bondPick(st, bondView(st)!.choices[0]!.id);
    const back = deserialize(serialize(st));
    expect(bondView(back)!.done).toBe(true);
    bondClose(back);
    delete back.gallery;
    expect(syncGallery(back)).toBeGreaterThan(0);
    expect(back.gallery?.['bond:B01']).toBeTruthy();
  });
  it('사진첩 정의에 부르는 원화 23장이 모두 있다', () => {
    const ids = new Set(GALLERY.filter((d) => d.id.startsWith('bond:')).map((d) => d.id.slice(5)));
    expect([...ids].sort()).toEqual(CUTS.map((c) => c.id).sort());
  });
});
