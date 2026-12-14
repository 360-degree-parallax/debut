import type { StandingCue } from '../core/tutscene';
import type { VnLine } from './vn-logic';

interface Profile { strength: number; speed: number; breath: number }
export const profiles: Record<string, Profile> = {
  T01: { strength: .7, speed: .85, breath: 6 },
  T02: { strength: .94, speed: .94, breath: 7 },
  T03: { strength: .92, speed: .9, breath: 7 },
  T20: { strength: 1.12, speed: 1.15, breath: 8 },
  ceo: { strength: 1, speed: .88, breath: 7 },
};

// 대화 상대가 답할 때 질문을 건넨 높이만 한 줄 더 유지한다.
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
  // 스탠딩 원화의 가로 위치, 크기와 각도는 고정한다.
  const pose = (y = 0) => `translateY(${y * amount}px)`;
  const base = pose();
  const track = (ms: number, frames: string[], offsets: number[], hold = false) =>
    ({ duration: Math.round(ms / p.speed), frames, offsets, hold });
  switch (cue) {
    case 'idle': return track(4200, [base, pose(-p.breath * .72 / p.strength), base], [0,.43,1]);
    case 'talk': return track(460, [base, pose(-6), base], [0,.34,1]);
    case 'nod': return track(520, [base, pose(who === 'T02' ? 15 : 12), base], [0,.37,1]);
    case 'bounce': return track(590, [base, pose(-18), pose(2), base], [0,.29,.78,1]);
    case 'shock': return track(550, [base, pose(-23), base], [0,.24,1]);
    case 'flinch': return track(440, [base, pose(8), base], [0,.28,1]);
    case 'shake': return track(560, [base, pose(-9), pose(4), base], [0,.24,.61,1]);
    // 기존 대본 키 유지. 반문은 뜸을 들여 올라가고, 대답을 기다릴 때는 천천히 낮춘다.
    case 'tilt': return track(680, [base, base, pose(-11), pose(-8)], [0,.16,.74,1], true);
    case 'lean': return track(730, [base, pose(12)], [0,1], true);
    case 'sigh': return track(1170, [base, pose(15), pose(14), base], [0,.42,.57,1]);
    case 'laugh': return track(790, [base, pose(-14), base, pose(-8), base], [0,.19,.39,.57,1]);
    case 'freeze': return track(0, [], []);
  }
}
