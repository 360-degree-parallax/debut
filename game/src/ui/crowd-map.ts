// 관객 소리의 순수 판정: 어느 자리에 어떤 관객이 있는지. 화면에 이미 보이는 값(공연장 계단 · 매진 정도 · 팬 수)만 읽는다.
export const CROWD_NAMES = ['small', 'mid', 'big', 'win', 'call', 'warm', 'few'] as const;
export type CrowdName = (typeof CROWD_NAMES)[number];

/** 소리별 크기 차이(dB). 파일은 모두 -16 LUFS로 같고, 여기서 자리의 크기를 만든다. 가안(귀로 듣고 정함). */
export const CROWD_DB: Record<CrowdName, number> = { few: -4, small: -2, mid: -0.5, warm: -1.5, call: -1, big: 1, win: 3 };

/** 콘서트 객석: 공연장 계단(1~5)이 크기를 정하고, 자리가 비면 한 단계 작게 · 드문 박수. */
export function concertCrowd(tier: number, band: 'high' | 'mid' | 'low'): CrowdName {
  if (band === 'low') return tier >= 4 ? 'small' : 'few';
  const size = tier >= 4 ? 2 : tier >= 2 ? 1 : 0;
  return (['small', 'mid', 'big'] as const)[Math.max(0, size - (band === 'mid' ? 1 : 0))]!;
}
/** 음악방송 객석: 팬 수에 따라. 방송국 객석이라 큰 공연장 소리는 쓰지 않음. */
export const showCrowd = (fans: number): CrowdName => (fans >= 15000 ? 'mid' : 'small');
