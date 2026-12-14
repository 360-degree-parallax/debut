import type { StandingCue } from '../core/tutscene';
import type { VnLine } from './vn-logic';

interface Profile { strength: number; speed: number; breath: number; side: number }
export const profiles: Record<string, Profile> = {
  T01: { strength: .7, speed: .85, breath: 6, side: -1 },
  T02: { strength: .94, speed: .94, breath: 7, side: 1 },
  T03: { strength: .92, speed: .9, breath: 7, side: -1 },
  T20: { strength: 1.12, speed: 1.15, breath: 8, side: 1 },
  ceo: { strength: 1, speed: .88, breath: 7, side: 1 },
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
  return { cue: 'idle' as const, start: -1 };
}

// 직전 자세에서 한 번 이어 주되 다음 호흡 주기에는 그 자세가 반복되지 않게 한다.
export function standingTrack(cue: StandingCue, who: string, height: number) {
  const p = profiles[who] ?? profiles.ceo!;
  const size = Math.min(1, height / 380);
  const amount = p.strength * size;
  const pose = (y = 0, x = 0, zoom = 1) =>
    `translate(${x * amount * p.side}px,${y * amount}px) scale(${zoom})`;
  const base = pose();
  const track = (ms: number, frames: string[], offsets: number[], hold = false) =>
    ({ duration: Math.round(ms / p.speed), frames, offsets, hold });
  switch (cue) {
    case 'idle': return track(4200, [base, pose(-p.breath * .72 / p.strength), base], [0,.43,1]);
    case 'talk': return track(460, [base, pose(-4), base], [0,.34,1]);
    case 'nod': return track(520, [base, pose(who === 'T02' ? 11 : 9), base], [0,.37,1]);
    case 'bounce': return track(580, [base, pose(-13), pose(1), base], [0,.29,.78,1]);
    case 'shock': return track(530, [base, pose(-17), base], [0,.24,1]);
    case 'flinch': return track(440, [base, pose(5,-4), base], [0,.28,1]);
    case 'shake': return track(570, [base, pose(0,-6), pose(0,4), base], [0,.26,.64,1]);
    // tilt는 이전 대본 키를 유지한다. 어깨까지 돌아가는 대신 살짝 옆으로 중심을 옮긴다.
    case 'tilt': return track(680, [base, base, pose(2,8), pose(1,6)], [0,.16,.74,1], true);
    case 'lean': return track(730, [base, pose(-2, 0, who === 'T02' ? 1.025 : 1.04)], [0,1], true);
    case 'sigh': return track(1170, [base, pose(11), pose(10), base], [0,.42,.57,1]);
    case 'laugh': return track(790, [base, pose(-10), base, pose(-5), base], [0,.19,.39,.57,1]);
    case 'freeze': return track(0, [], []);
  }
}
