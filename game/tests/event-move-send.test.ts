// 자리 표에서 날을 옮긴 8~10주 장면의 메일 · 톡(story-channels.ts)이 옮긴 날을 따라가는지.
import { afterEach, describe, expect, it } from 'vitest';
import { R } from '../src/game';
import { deliverStory } from '../src/core/story-channels';
import { prepare } from '../src/dev/test-start';
import days from '../data/event-days.json';

const rows = days.scenes as Record<string, { day?: number }>;
const was = structuredClone(rows);
afterEach(() => { for (const k in was) rows[k] = structuredClone(was[k]!); });

/** 아직 아무것도 안 보낸 그날 저장에서 한 번 보내 보고, 온 메일 id */
function sent(scene: string, day: number, phase: 'morning' | 'night') {
  const s = prepare({ id: 'TUT/' + scene })!.s!;
  s.inbox = []; s.day = day; s.phase = phase;
  const flags = s.opening!.t4!.flags!;
  for (const k of Object.keys(flags)) if (/^((s|c):(w08|w09|w10)|sent:(question|estimate))/.test(k)) delete flags[k];
  if (phase === 'night') flags['s:' + scene] = '1';
  if (s.story) for (const k of Object.keys(s.story.seen)) if (/TUT\/(w09|w10)/.test(k)) delete s.story.seen[k];
  deliverStory(s, R);
  return s.inbox.map((m) => m.id).join(' ');
}

describe('옮긴 장면의 메일', () => {
  it.each([['w09', 56, 'morning', /interview/], ['w10', 63, 'morning', /estimate/]] as const)('%s: 원래 날에는 그대로', (scene, day, phase, id) => {
    expect(sent(scene, day, phase)).toMatch(id);
  });
  it.each([['w09', 56, 61, 'morning', /interview/], ['w09', 56, 80, 'morning', /interview/], ['w10', 63, 68, 'morning', /estimate/],
    ['w09', 56, 61, 'night', /shoes/], ['w10', 63, 68, 'night', /monitor/]] as const)('%s: %i → %i (%s)', (scene, from, to, phase, id) => {
    rows[scene]!.day = to; rows[scene + '.link']!.day = to;
    expect(sent(scene, from, phase)).not.toMatch(id);
    expect(sent(scene, to, phase)).toMatch(id);
  });
});
