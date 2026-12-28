// 저장 내보내기 · 가져오기(save.ts exportSave · importSave).
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { endDay } from '../src/core/day';
import { SAVE_VERSION } from '../src/core/model';
import { hashStr } from '../src/core/rng';
import { EXPORT_FORMAT, exportSave, importSave, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';

const game = (seed = 12) => { const st = newGame(seed, F.memberIds, R, F); for (let i = 0; i < 5; i++) endDay(st, R, F); return st; };
const hangul = /[가-힣]/;

describe('저장 내보내기', () => {
  it('내보내기 → 가져오기 = 같은 판 · 고친 흔적 없음', () => {
    const st = game();
    const text = exportSave(st);
    const env = JSON.parse(text);
    expect(env).toMatchObject({ game: 'DEBUT', format: EXPORT_FORMAT, version: SAVE_VERSION });
    expect(env.sum).toMatch(/^[0-9a-f]{8}$/);
    const r = importSave(text);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.edited).toBe(false);
    expect(r.notes).toEqual([]);
    expect(serialize(r.state)).toBe(serialize(st));
    // 가져온 판으로 이어 돌려도 같은 결과
    const a = r.state; endDay(a, R, F); endDay(st, R, F);
    expect(serialize(a)).toBe(serialize(st));
  });

  it('손으로 고치면 edited 표시(막지는 않음)', () => {
    const env = JSON.parse(exportSave(game()));
    env.state.company.balance = 999_999_999;
    const r = importSave(JSON.stringify(env));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.edited).toBe(true);
    expect(r.state.company.balance).toBe(999_999_999);
    expect(r.notes.join(' ')).toContain('고친');
  });

  it('옛 버전(3판) 저장도 변환해서 받음 — 봉투 있음 · 브라우저 저장 그대로 둘 다', () => {
    const old = JSON.parse(serialize(game(4)));
    for (const k of ['ledger', 'reports', 'settle', 'goals', 'opening', 'otherCompany', 'calendar', 'hand', 'ops']) delete old[k];
    delete old.company.debutDay;
    old.version = 3;
    const raw = importSave(JSON.stringify(old));
    expect(raw.ok).toBe(true);
    if (!raw.ok) return;
    expect(raw.from).toBe(3);
    expect(raw.state.version).toBe(SAVE_VERSION);
    expect(raw.state.company.debutDay).toBe(0);
    expect(raw.notes[0]).toContain('3판');
    // 봉투에 담긴 옛 저장(옛 판에서 내보낸 것처럼)
    const env = { game: 'DEBUT', format: 1, version: 3, sum: hashStr(JSON.stringify(old)).toString(16).padStart(8, '0'), state: old };
    const r = importSave(JSON.stringify(env));
    expect(r.ok && r.edited).toBe(false);
    expect(r.ok && r.state.version).toBe(SAVE_VERSION);
    endDay((r as { state: ReturnType<typeof game> }).state, R, F); // 이어서 돈다
  });

  it('망가진 글은 한국어 오류로 거절', () => {
    const good = exportSave(game());
    const env = JSON.parse(good);
    const cases: [string, string][] = [
      ['', '비어'],
      ['   ', '비어'],
      [good.slice(0, good.length / 2), '읽을 수 없'],
      ['[1,2,3]', '아닙니다'],
      ['"hello"', '아닙니다'],
      [JSON.stringify({ ...env, game: 'OTHER' }), '아닙니다'],
      [JSON.stringify({ ...env, format: EXPORT_FORMAT + 1 }), '새 판'],
      [JSON.stringify({ ...env, state: null }), '내용이 없'],
      [JSON.stringify({ ...env, state: { ...env.state, version: SAVE_VERSION + 1 } }), '새 버전'],
      [JSON.stringify({ ...env, state: { ...env.state, version: 1 } }), '옛 버전'],
      [JSON.stringify({ ...env, state: { ...env.state, version: undefined } }), '버전이 없'],
      [JSON.stringify({ ...env, state: { ...env.state, members: 'x', day: -1 } }), '빠졌'],
      [JSON.stringify({ ...env, state: { ...env.state, company: { name: 'x' } } }), '회사'],
    ];
    for (const [text, want] of cases) {
      const r = importSave(text);
      expect(r.ok, text.slice(0, 40)).toBe(false);
      if (r.ok) continue;
      expect(r.error, text.slice(0, 40)).toContain(want);
      expect(r.error).toMatch(hangul);
    }
  });
});

it('빈 인물 ID와 중복 멤버, 소수 날짜가 있는 저장은 가져오기를 거절한다', () => {
  const st = game();
  const invalid = [
    { ...st, members: [{ ...st.members[0], id: ' ' }] },
    { ...st, members: [...st.members, st.members[0]] },
    { ...st, day: 2.5 },
  ];
  for (const value of invalid) expect(importSave(JSON.stringify(value)).ok).toBe(false);
});

it('직전 판의 저장을 가져와 재저장해도 인물과 잔액, 날짜가 유지된다', () => {
  const st = game();
  const previous = importSave(JSON.stringify({ ...st, version: SAVE_VERSION - 1 }));
  expect(previous.ok).toBe(true);
  if (!previous.ok) return;
  expect(previous.from).toBe(SAVE_VERSION - 1);
  expect(previous.state.version).toBe(SAVE_VERSION);
  const again = importSave(exportSave(previous.state));
  expect(again.ok && !again.edited && again.state).toEqual(st);
});
