import { expect, it } from 'vitest';
import { newStoryGame, R } from '../src/game';
import { tutScene, tutView, type StandingCue } from '../src/core/tutscene';
import { firstCeoCut } from '../src/ui/vn-logic';
import { profiles, standingBeat, standingTrack } from '../src/ui/standing-motion';
import { scenes } from '../data/tutorial-scenes.json';

const all: StandingCue[] = ['idle','talk','nod','bounce','shock','flinch','shake','tilt','lean','sigh','laugh','freeze'];

it('첫날 대면 장면과 두 선택 양쪽에 반응이 있고 간판·전신·이어폰과 채팅에는 없다', () => {
  const state = newStoryGame(12345);
  const active = scenes.filter(s => s.day === 0 && !['d1.dm','d1.group'].includes(s.id));
  expect(active).toHaveLength(12);
  const used = new Set<StandingCue>(['idle']);
  for (const {id} of active) {
    const v = tutView(state, R, tutScene(id)!);
    expect(v.lines.some(l => l.standingCue), id).toBe(true);
    for (const option of v.choice?.options ?? []) expect(option.lines.some(l => l.standingCue)).toBe(true);
    for (const [i, l] of [...v.lines,...v.after,...(v.choice?.options.flatMap(o => o.lines) ?? [])].entries()) {
      if (!l.standingCue) continue;
      expect(profiles[l.who]).toBeDefined();
      expect(['stairs','02-door','04-tape','05-earbud']).not.toContain(firstCeoCut(id,i));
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
    if (cue !== 'lean') for (const f of t.frames) expect(f).toContain('scale(1)');
    if (!t.hold) expect(t.frames.at(-1)).toBe(t.frames[0]);
  }
  expect(standingTrack('bounce','T20',380).duration).toBeLessThan(standingTrack('bounce','T02',380).duration);
});

it('도하가 가까이 묻는 자세는 매니저가 한 줄 답할 때만 이어진다', () => {
  const lines = tutScene('d1.meet')!.lines;
  expect(lines[36]?.text).toBe('누구 좋아하셨어요?');
  for (const end of [37,38]) expect(standingBeat(lines.slice(0,end),'T03')).toEqual({cue:'lean',start:36});
  expect(standingBeat(lines.slice(0,39),'T03').cue).toBe('idle');
  expect(standingBeat(lines.slice(0,6),'T20').cue).toBe('shock');
  expect(standingBeat(lines.slice(0,7),'T01').cue).toBe('tilt');
  expect(standingBeat(lines.slice(0,8),'T20').cue).toBe('sigh');
});
