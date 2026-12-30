// 자동 진행 시뮬(debut-sim · year-sim)은 지금은 새로 시작할 수 없는 옛 공개 모집 판의 후보로 돈다(DEC-133). 돈 · 사건 · 활동 순환을 지키는 검사다.
// 한 번에 30~100점(DEC-408)과 그에 맞춘 평가 기준은 고정 4인의 값이므로, 이 시뮬은 옛 판의 성장과 기준 그대로 돌린다.
// 고정 4인의 성장과 데뷔는 tests/gain-band.test.ts, 1년 비교는 tools/block-sim.mjs(결과는 DEC-408).
import { RULES as R } from '../src/core/config';
const OPEN = [45, 48, 50];
/** 옛 판의 성장 · 기준으로 돌리고 원래 값으로 되돌림(검사 파일들이 같은 rules를 나눠 씀) */
export function openTeam<A extends unknown[], T>(run: (...a: A) => T): (...a: A) => T {
  return (...a) => {
    // 공개 모집 판의 두 칸 일정에는 DEC-128 레슨비를 사용한다.
    const fee = R.pressure.trainFeeMult;
    R.pressure.trainFeeMult = 6;
    const cps = R.opening.checkpoints, ext = R.opening.extension, band = R.growth.band, crowd = R.recognition.crowd;
    R.opening.checkpoints = cps.map((c, i) => ({ ...c, target: OPEN[i]! }));
    R.opening.extension = { ...ext, ease: 2, easeMax: 8 };
    delete R.growth.band;
    delete R.recognition.crowd; // 인기 · 팬덤 폭(DEC-411)도 고정 4인의 값
    try { return run(...a); } finally { R.pressure.trainFeeMult = fee; R.opening.checkpoints = cps; R.opening.extension = ext; if (band) R.growth.band = band; if (crowd) R.recognition.crowd = crowd; }
  };
}
