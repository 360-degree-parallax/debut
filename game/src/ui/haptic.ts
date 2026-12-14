// 진동(햅틱): navigator.vibrate 패턴(연출 기획안 §4). 화면 전용 — 게임 상태 · 규칙과 무관. 어떤 호출도 던지지 않음.
// 일반 버튼(누름 · 탭 이동)에는 진동 없음. 지원하지 않는 기기(아이폰 사파리 등) · 자동화 브라우저(webdriver) · 숨은 탭 · 꺼짐이면 조용히 끝.
// 설정은 localStorage(debut-haptic), 기본 켬. 소리 설정과 따로.
export const HAPTIC_NAMES = ['tok', 'tokTok', 'long', 'heartbeat', 'celebrate', 'phone'] as const;
export type HapticName = (typeof HAPTIC_NAMES)[number];

/** 패턴(ms: 울림 · 쉼 · 울림 …). 짝수 칸이 울림. */
export const HAPTIC_PATTERN: Record<HapticName, readonly number[]> = {
  tok: [10], // 톡: 선택지 · 시간표에 넣기
  tokTok: [12, 60, 12], // 톡톡: 결과 성공 · 보상
  long: [40], // 길게: 실패 · 경고
  heartbeat: [30, 120, 30, 400, 30, 120, 30], // 두근: 발표 직전
  celebrate: [15, 40, 15, 40, 80], // 축하: S 등급
  phone: [200, 100, 200], // 전화
};

const KEY = 'debut-haptic';
let mem = true; // 저장소를 못 쓰는 환경의 임시 값

export function hapticOn(): boolean {
  try { const v = localStorage.getItem(KEY); return v === null ? true : v !== '0'; } catch { return mem; }
}
export function setHaptic(on: boolean): void {
  mem = on;
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* 저장소 없음 */ }
}

/** 이 환경에서 진동을 낼 수 있나(순수하게 시험하려고 환경을 받음). */
export function canVibrate(nav: { vibrate?: unknown; webdriver?: boolean } | undefined, hidden = false): boolean {
  return !!nav && typeof nav.vibrate === 'function' && !nav.webdriver && !hidden;
}

/** 진동 하나. 꺼져 있거나 지원 안 하면 아무 일 없음. */
export function haptic(name: HapticName): boolean {
  try {
    if (typeof navigator === 'undefined') return false;
    if (!canVibrate(navigator, typeof document !== 'undefined' && document.hidden)) return false;
    if (!hapticOn()) return false;
    const p = HAPTIC_PATTERN[name];
    if (!p) return false;
    return navigator.vibrate([...p]);
  } catch { return false; }
}
