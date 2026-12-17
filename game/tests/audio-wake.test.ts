// 숨었다 돌아온 뒤 소리 되살리기(audio-wake.ts): 브라우저 없이 가짜 컨텍스트 · 가짜 타이머로.
import { describe, expect, it } from 'vitest';
import { createWaker, guardAudio, ticking, type CtxLike, type Guarded } from '../src/ui/audio-wake';

/** 가짜 AudioContext: running이면 tick()마다 시계가 흐름. stuck이면 resume해도 그대로(iOS 고장 흉내). */
function fakeCtx(state = 'running', stuck = false) {
  const c = {
    state, currentTime: 0, stuck, resumes: 0, suspends: 0,
    resume() { c.resumes++; if (!c.stuck) c.state = 'running'; return Promise.resolve(); },
    suspend() { c.suspends++; c.state = 'suspended'; return Promise.resolve(); },
    tick(sec: number) { if (c.state === 'running' && !c.stuck) c.currentTime += sec; },
  };
  return c;
}
/** 타이머를 손으로 돌림: run()이 쌓인 콜백을 하나씩 실행(그 안에서 새로 건 것은 다음 run에). */
function clock(ctx?: { tick(sec: number): void }) {
  let q: { f: () => void; ms: number }[] = [];
  return {
    later: (f: () => void, ms: number) => { q.push({ f, ms }); },
    run() { const now = q; q = []; for (const t of now) { ctx?.tick(t.ms / 1000); t.f(); } },
    get size() { return q.length; },
  };
}
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('audio-wake', () => {
  it('시계가 잰 시간의 절반 이상 흘러야 running으로 봄', () => {
    expect(ticking('running', 0, 0.3, 500)).toBe(true);
    expect(ticking('running', 0, 0.1, 500)).toBe(false);
    expect(ticking('interrupted', 0, 1, 500)).toBe(false);
  });

  it('돌아와서 깨우면 소리가 나는 컨텍스트는 그대로 둠(다음 탭에 새로 만들지 않음)', async () => {
    const c = fakeCtx('suspended');
    const t = clock(c);
    const w = createWaker(500, t.later);
    w.wake(c);
    await flush();
    expect(c.state).toBe('running');
    t.run(); t.run();
    expect(w.broken).toBe(false);
    expect(w.touch(c)).toBe(false);
  });

  it('running이라면서 시계가 멈춘 컨텍스트(iOS)는 멈췄다 켜 보고, 그래도 안 흐르면 다음 탭에 새로 만듦', async () => {
    const c = fakeCtx('running', true);
    const t = clock(c);
    const w = createWaker(500, t.later);
    w.wake(c);
    await flush();
    expect(c.suspends).toBe(1);
    expect(c.resumes).toBe(1);
    t.run(); t.run();
    expect(w.broken).toBe(true);
    expect(w.touch(c)).toBe(true);
    w.reset();
    expect(w.broken).toBe(false);
  });

  it("'interrupted'는 재지 않고 바로 새로 만듦, 탭에서 resume이 안 먹은 suspended도 다음 탭에 새로 만듦", () => {
    const w = createWaker(500, clock().later);
    expect(w.touch(fakeCtx('interrupted', true))).toBe(true);
    const c = fakeCtx('suspended', true);
    const t = clock(c);
    const w2 = createWaker(500, t.later);
    expect(w2.touch(c)).toBe(false);
    expect(c.resumes).toBe(1);
    t.run(); t.run();
    expect(w2.touch(c)).toBe(true);
  });

  it('재는 중에 다시 가려지면(reset) 고장으로 표시하지 않음', () => {
    const c = fakeCtx('running', true);
    const t = clock(c);
    const w = createWaker(500, t.later);
    w.wake(c);
    w.reset();
    t.run(); t.run();
    expect(w.broken).toBe(false);
  });

  it('guardAudio: 가려지면 멈추고, 돌아오면 깨우고, 고장이면 탭 안에서 새로 만든 뒤 손길 처리', async () => {
    const win = new EventTarget();
    const doc = Object.assign(new EventTarget(), { hidden: false });
    let ctx: ReturnType<typeof fakeCtx> = fakeCtx('running', true);
    const log: string[] = [];
    let on = true;
    const g: Guarded = {
      ctx: () => ctx as CtxLike,
      wanted: () => on,
      rebuild: () => { log.push('rebuild'); ctx = fakeCtx('running'); },
      hide: () => log.push('hide'),
      show: () => log.push('show'),
      gesture: () => log.push('gesture'),
    };
    const t = clock({ tick: (s) => ctx.tick(s) });
    const w = guardAudio(g, createWaker(500, t.later), { win, doc });

    win.dispatchEvent(new Event('pageshow')); // 처음 열 때의 pageshow는 복귀가 아님
    expect(log).toEqual([]);
    doc.hidden = true; doc.dispatchEvent(new Event('visibilitychange'));
    win.dispatchEvent(new Event('pagehide')); // 두 번 알려도 한 번만 멈춤
    doc.hidden = false; doc.dispatchEvent(new Event('visibilitychange'));
    expect(log).toEqual(['hide', 'show']);
    await flush();
    t.run(); t.run();
    expect(w.broken).toBe(true);

    win.dispatchEvent(new Event('pointerdown'));
    expect(log).toEqual(['hide', 'show', 'rebuild', 'gesture']);
    expect(w.broken).toBe(false);
    win.dispatchEvent(new Event('touchend')); // 새 컨텍스트는 멀쩡 → 다시 만들지 않음
    expect(log.filter((x) => x === 'rebuild')).toHaveLength(1);

    // 꺼 둔 소리는 깨우지도 새로 만들지도 않음
    on = false;
    ctx = fakeCtx('interrupted', true);
    win.dispatchEvent(new Event('pointerdown'));
    expect(log.filter((x) => x === 'rebuild')).toHaveLength(1);
  });

  it('bfcache에서 돌아온 pageshow(persisted)도 복귀로 봄', () => {
    const win = new EventTarget();
    const doc = Object.assign(new EventTarget(), { hidden: false });
    const c = fakeCtx('suspended');
    let shown = 0;
    guardAudio({ ctx: () => c, wanted: () => true, rebuild: () => {}, hide: () => {}, show: () => { shown++; } }, createWaker(500, clock().later), { win, doc });
    win.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
    expect(shown).toBe(1);
    expect(c.resumes).toBe(1);
  });
});
