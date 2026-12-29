import { expect, it } from 'vitest';
import { newStoryGame, R } from '../src/game';
import { tutScene, tutView, type StandingCue } from '../src/core/tutscene';
import { firstCeoCut } from '../src/ui/vn-logic';
import { profiles, standingBeat, standingTrack } from '../src/ui/standing-motion';
import { scenes } from '../data/tutorial-scenes.json';

const all: StandingCue[] = ['idle','talk','nod','bounce','shock','flinch','shake','tilt','lean','sigh','laugh','freeze'];

it('첫날 대면 장면과 두 선택 양쪽에 반응이 있고 간판·양말과 채팅에는 없다', () => {
  const state = newStoryGame(12345);
  const active = scenes.filter(s => s.day === 0 && !['d1.dm','d1.group'].includes(s.id));
  expect(active).toHaveLength(12);
  const used = new Set<StandingCue>(['idle']);
  for (const {id} of active) {
    const v = tutView(state, R, tutScene(id)!);
    if (id === 'd1.call-b') {
      expect(v.lines.map(l => l.who)).toEqual(['manager','']);
      expect(v.lines.some(l => l.standingCue)).toBe(false);
    } else expect(v.lines.some(l => l.standingCue), id).toBe(true);
    for (const option of v.choice?.options ?? []) expect(option.lines.some(l => l.standingCue)).toBe(true);
    for (const [i, l] of [...v.lines,...v.after,...(v.choice?.options.flatMap(o => o.lines) ?? [])].entries()) {
      if (!l.standingCue) continue;
      expect(profiles[l.who]).toBeDefined();
      expect(['stairs','02-door','04-tape']).not.toContain(firstCeoCut(id,l.n??i));
      used.add(l.standingCue);
    }
  }
  expect([...used].sort()).toEqual([...all].sort());
  for (const id of ['d1.dm','d1.group']) expect(JSON.stringify(tutScene(id))).not.toContain('standingCue');
  expect(tutScene('d2.office')!.lines.slice(0,61).some(l => l.standingCue)).toBe(true);
});

it('태건과 준희의 박자가 다르며 다섯 인물의 모든 동작은 유효하다', () => {
  expect(Object.keys(profiles)).toHaveLength(5);
  for (const who of Object.keys(profiles)) for (const cue of all) {
    const t = standingTrack(cue, who, 320);
    expect(t.frames.length === 0).toBe(cue === 'freeze');
    expect(t.frames.join('')).not.toMatch(/NaN|Infinity|rotate/);
    expect(t.offsets).toHaveLength(t.frames.length);
    expect([...t.offsets].sort((a,b) => a-b)).toEqual(t.offsets);
    for (const f of t.frames) expect(f).toMatch(/^translateY\(-?\d+(?:\.\d+)?px\)$/);
    if (!t.hold) expect(t.frames.at(-1)).toBe(t.frames[0]);
  }
  expect(standingTrack('bounce','T20',380).duration).toBeLessThan(standingTrack('bounce','T02',380).duration);
});

it('도하가 몸을 낮춘 자세는 매니저가 한 줄 답할 때만 이어진다', () => {
  const lines = tutScene('d1.meet')!.lines;
  expect(lines[36]?.text).toBe('누구 좋아하셨어요?');
  for (const end of [37,38]) expect(standingBeat(lines.slice(0,end),'T03')).toEqual({cue:'lean',start:36});
  expect(standingBeat(lines.slice(0,39),'T03').cue).toBe('idle');
  expect(standingBeat(lines.slice(0,6),'T20').cue).toBe('shock');
  expect(standingBeat(lines.slice(0,7),'T01').cue).toBe('tilt');
  expect(standingBeat(lines.slice(0,8),'T20').cue).toBe('sigh');
});

it('반문과 답을 기다리는 자세는 서로 다른 높이에 머물고 작은 화면에서는 이동 폭이 줄어든다', () => {
  for (const who of Object.keys(profiles)) {
    const y = (cue: StandingCue, height: number, i: number) =>
      parseFloat(standingTrack(cue, who, height).frames.at(i)!.slice('translateY('.length));
    expect(y('tilt', 380, -1)).toBeLessThan(0);
    expect(y('lean', 380, -1)).toBeGreaterThan(0);
    expect(y('shock', 380, 1)).toBeLessThan(y('bounce', 380, 1));
    expect(y('shock', 240, 1)).toBeGreaterThan(y('shock', 380, 1));
  }
});
