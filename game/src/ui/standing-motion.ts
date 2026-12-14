import type { StandingCue } from '../core/tutscene';
import type { VnLine } from './vn-logic';

interface Profile { strength: number; speed: number; turn: number; breath: number; side: number }
export const profiles: Record<string, Profile> = {
  T01: { strength: .7, speed: .85, turn: .67, breath: 6, side: -1 },
  T02: { strength: .94, speed: .94, turn: .55, breath: 7, side: 1 },
  T03: { strength: .92, speed: .9, turn: 1, breath: 7, side: -1 },
  T20: { strength: 1.12, speed: 1.15, turn: 1, breath: 8, side: 1 },
  ceo: { strength: 1, speed: .88, turn: .9, breath: 7, side: 1 },
};

// 대화 상대가 답할 때 접근과 기울기만 한 줄 더 유지한다.
export function standingBeat(lines: readonly VnLine[], front: string) {
  const i = lines.length - 1;
  const cur = lines[i];
  const prev = lines[i - 1];
  const subject = cur?.focus || cur?.who;
  if (subject === front && cur?.standingCue) return { cue: cur.standingCue, start: i };
  if (cur?.who === 'manager' && !cur.focus && (prev?.focus || prev?.who) === front &&
      (prev?.standingCue === 'tilt' || prev?.standingCue === 'lean')) {
    return { cue: prev.standingCue, start: i - 1 };
  }
  if (subject === front && prev?.who && prev.who !== subject && !cur?.speakerphone) {
    return { cue: 'talk' as const, start: i };
  }
  return { cue: 'idle' as const, start: -1 };
}

// 한 장의 위치·회전·배율만 바꾼다. 짧은 무대에서는 머리 위 여백에 맞춰 줄인다.
export function standingTrack(cue: StandingCue, who: string, height: number) {
  const p = profiles[who] ?? profiles.ceo!;
  const size = Math.min(1, height / 380);
  const amount = p.strength * size;
  const pose = (y = 0, x = 0, angle = 0, zoom = 1) =>
    `translate(${x * amount * p.side}px,${y * amount}px) rotate(${angle * p.turn * p.side}deg) scale(${zoom})`;
  const base = pose();
  const track = (ms: number, frames: string[], hold = false) =>
    ({ duration: Math.round(ms / p.speed), frames, hold });
  switch (cue) {
    case 'idle': return track(3600, [base, pose(-p.breath / p.strength, 2.6, .6), base]);
    case 'talk': return track(300, [base, pose(0, 0, 0, 1.03), base]);
    case 'nod': return track(450, [base, pose(who === 'T02' ? 18 : 14), pose(-2), base]);
    case 'bounce': return track(600, [base, pose(-20), base, pose(-13), base]);
    case 'shock': return track(420, [base, pose(-25, 0, 0, 1.035), pose(1, -4), pose(-2, 3), base]);
    case 'flinch': return track(350, [base, pose(4, -7, -1, .95), base]);
    case 'shake': return track(450, [base, pose(0,-12), pose(0,12), pose(0,-8), pose(0,6), base]);
    case 'tilt': return track(500, [base, pose(2, 3, 4)], true);
    case 'lean': return track(600, [base, pose(5, 0, who === 'T03' ? 2.5 : 0, who === 'T02' ? 1.06 : 1.09)], true);
    case 'sigh': return track(900, [base, pose(18, 1, 1), pose(15), base]);
    case 'laugh': return track(700, [base, pose(-16, 1, 1), pose(2), pose(-11), base, pose(-6), base]);
    case 'freeze': return track(0, []);
  }
}
