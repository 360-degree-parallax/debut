// 화면 테마: 흑백 하나(사용자 확정 2026-12-13). 다크 · 라이트 고르기는 없앴다.
// 옛 localStorage `debut-theme` 값은 읽지 않고 무시한다. 첫 그림 전에는 index.html 안 짧은 스크립트가 같은 값을 붙임(깜빡임 없게).
export type Theme = 'mono';
export const THEME_KEY = 'debut-theme'; // 옛 키: 이제 쓰지 않음(저장된 값은 무시)
/** 브라우저 주소창 색(<meta name="theme-color">) = 바탕(--t-bg) */
export const THEME_COLOR = '#0a0a0a';

/** <html data-theme> · theme-color를 붙임. 늘 같은 흑백 */
export function applyTheme(): Theme {
  if (typeof document === 'undefined') return 'mono';
  document.documentElement.dataset.theme = 'mono';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR);
  return 'mono';
}
