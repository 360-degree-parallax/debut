// 시험 플레이 기록(core/playlog.ts · game.ts setPlayLogSink · tools/playlog-report.mjs).
import { afterEach, describe, expect, it } from 'vitest';
import { act, newTestGame, setPlayLogSink } from '../src/game';
import { SLOTS } from '../src/core/hand';
import type { GameState } from '../src/core/model';
import { exportPlayLog, logState, newPlayLog, parsePlayLog, pushEntry, type PlayLog } from '../src/core/playlog';

type Node = { readFileSync: (f: string, e: string) => string; writeFileSync: (f: string, d: string) => void };
const node = async <T>(m: string) => (await import(/* @vite-ignore */ ['node', m].join(':'))) as T;
const ENV = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const FIXTURE = 'fixtures/playlog-sample.json';

/** newTestGame을 act로 n일 돌리며 기록(가짜 시계: 행동마다 7초, 하루 끝 40초). */
function playLogged(days: number, dev = false): { st: GameState; log: PlayLog } {
  const st = newTestGame(20261211);
  const log = newPlayLog(st.rng, 0);
  let now = 0;
  logState(log, st, now, 'new', 'start', [], {}, dev);
  setPlayLogSink((s, c) => { now += c.path === 'endDay' ? 40_000 : 7_000; logState(log, s, now, c.path === 'endDay' ? 'day' : 'act', c.path, c.args, c.extra, dev); });
  for (let d = 0; d < days; d++) {
    logState(log, st, (now += 3_000), 'screen', 'tab:today', [], {}, dev);
    for (const slot of SLOTS) {
      const card = st.hand?.cards.find((c) => !Object.values(st.hand!.slots).some((p) => p?.type === 'card' && p.card === c.uid));
      if (card && slot === 'pm') act.hand.place(st, slot, card.uid);
      else act.hand.fixed(st, slot, { type: 'practice' });
    }
    act.hand.start(st);
    act.finishAll(st);
    for (const inc of st.incidents.filter((i) => i.status === 'open')) act.choose(st, inc.uid, 'x-없는-선택지'); // 막힘도 기록됨
    logState(log, st, (now += 5_000), 'screen', 'tab:me', [], {}, dev);
    act.endDay(st);
  }
  setPlayLogSink(null);
  return { st, log };
}

afterEach(() => setPlayLogSink(null));

describe('플레이 기록 형식', () => {
  it('고리 버퍼: cap을 넘으면 오래된 줄부터 버리고 순번은 이어짐', () => {
    const log = newPlayLog(1, 0, 5);
    for (let i = 0; i < 12; i++) pushEntry(log, { s: i, d: 0, m: 0, p: 'trainee', k: 'act', a: `a${i}` });
    expect(log.entries).toHaveLength(5);
    expect(log.dropped).toBe(7);
    expect(log.entries.map((e) => e.i)).toEqual([7, 8, 9, 10, 11]);
    expect(log.entries[0]!.x).toBeUndefined(); // 빈 칸은 저장하지 않음
  });
  it('기본 cap 3000 · 되읽기(parse)도 cap을 지킴', () => {
    const log = newPlayLog(1, 0);
    expect(log.cap).toBe(3000);
    for (let i = 0; i < 3050; i++) pushEntry(log, { s: 0, d: 0, m: 0, p: 'gap', k: 'act', a: 'x' });
    expect(log.entries).toHaveLength(3000);
    const back = parsePlayLog(JSON.stringify(log))!;
    expect(back.entries).toHaveLength(3000);
    expect(back.next).toBe(3050);
    expect(parsePlayLog('{"game":"OTHER"}')).toBeNull();
    expect(parsePlayLog('망가진 글')).toBeNull();
  });
  it('내보내기: 기본은 dev 칸을 빼고, dev 옵션이면 남김', () => {
    const { log } = playLogged(2, true);
    expect(log.entries.some((e) => e.dev)).toBe(true);
    const plain = JSON.parse(exportPlayLog(log, { now: 1 }));
    expect(plain).toMatchObject({ game: 'DEBUT', kind: 'playlog', format: 1, dev: false, exported: 1 });
    expect(plain.entries.some((e: object) => 'dev' in e)).toBe(false);
    expect(JSON.stringify(plain)).not.toMatch(/"trust"|"ceo"|"album"|"rng"/);
    const withDev = JSON.parse(exportPlayLog(log, { dev: true }));
    expect(withDev.dev).toBe(true);
    expect(withDev.entries.some((e: { dev?: { trust?: number } }) => typeof e.dev?.trust === 'number')).toBe(true);
  });
});

describe('act 기록(game.ts)', () => {
  it('행동마다 한 줄: 경로 · 고른 id · 보이는 값 · 결과 등급 · 막힘. 숨김 값은 dev 끄면 없음', () => {
    const { log } = playLogged(3);
    const acts = log.entries.filter((e) => e.k === 'act' || e.k === 'day');
    expect(acts.map((e) => e.a)).toEqual(expect.arrayContaining(['hand.fixed', 'hand.start', 'finishAll', 'endDay']));
    expect(log.entries.filter((e) => e.k === 'day')).toHaveLength(3);
    expect(log.entries.some((e) => e.a === 'tick')).toBe(false); // 시계는 안 적음
    const fixed = acts.find((e) => e.a === 'hand.fixed')!;
    expect(fixed.x).toEqual(['am', 'practice']);
    expect(Object.keys(fixed.r!).sort()).toEqual(['bal', 'en', 'n', 'open']);
    expect(acts.some((e) => Array.isArray(e.r?.g))).toBe(true); // 결과 카드 등급
    const placed = acts.find((e) => e.a === 'hand.place');
    if (placed) expect(typeof placed.r!.card).toBe('string');
    const bad = acts.find((e) => e.a === 'choose');
    if (bad) expect(bad.r!.err).toBe('no');
    for (const e of log.entries) expect(e.dev).toBeUndefined();
  });
  it('기록 함수가 없으면 게임 결과는 같음(기록이 판을 바꾸지 않음)', () => {
    const a = playLogged(2).st;
    const b = newTestGame(20261211);
    for (let d = 0; d < 2; d++) {
      for (const slot of SLOTS) {
        const card = b.hand?.cards.find((c) => !Object.values(b.hand!.slots).some((p) => p?.type === 'card' && p.card === c.uid));
        if (card && slot === 'pm') act.hand.place(b, slot, card.uid);
        else act.hand.fixed(b, slot, { type: 'practice' });
      }
      act.hand.start(b); act.finishAll(b);
      for (const inc of b.incidents.filter((i) => i.status === 'open')) act.choose(b, inc.uid, 'x-없는-선택지');
      act.endDay(b);
    }
    expect(b.rng).toBe(a.rng);
    expect(b.company.balance).toBe(a.company.balance);
  });
});

describe('tools/playlog-report.mjs', () => {
  it.skipIf(!ENV.PLAYLOG_FIXTURE)('fixture 다시 만들기(PLAYLOG_FIXTURE=1)', async () => {
    const fs = await node<Node>('fs');
    fs.writeFileSync(FIXTURE, exportPlayLog(playLogged(4).log, { now: 0 }) + '\n');
  });
  it('fixture를 읽어 표 여섯을 찍음', async () => {
    const cp = await node<{ execFileSync: (c: string, a: string[], o: object) => string }>('child_process');
    const out = cp.execFileSync('node', ['tools/playlog-report.mjs', FIXTURE], { encoding: 'utf8' });
    for (const h of ['## 기록 요약', '## 어디서 멈췄나', '## 단계별 시간', '## 화면별 방문', '## 고른 것 분포', '## 본 사건']) expect(out).toContain(h);
    expect(out).toMatch(/\| 플레이한 날 \| 5일 \(DAY 1 → DAY 5\) \|/);
    expect(out).toContain('| tab:today | 4 |');
    expect(out).toMatch(/\| hand\.fixed practice \| \d+ \|/);
    expect(out).toContain('| 숨김 값 포함 | 아니오 |');
  });
  it('fixture와 지금 형식이 맞음(숨김 값 없음 · 줄마다 필수 칸)', async () => {
    const fs = await node<Node>('fs');
    const log = JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));
    expect(log).toMatchObject({ game: 'DEBUT', kind: 'playlog', format: 1, dev: false });
    for (const e of log.entries) {
      expect(typeof e.i + typeof e.s + typeof e.d + typeof e.m + typeof e.p + typeof e.k + typeof e.a).toBe('numbernumbernumbernumberstringstringstring');
      expect(e.dev).toBeUndefined();
    }
  });
  it('기록이 아니면 1로 끝남', async () => {
    const cp = await node<{ execFileSync: (c: string, a: string[], o: object) => string }>('child_process');
    expect(() => cp.execFileSync('node', ['tools/playlog-report.mjs', 'package.json'], { encoding: 'utf8', stdio: 'pipe' })).toThrow();
  });
});
