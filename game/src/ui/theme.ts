// 화면 테마(다크 · 라이트). 기기 설정이라 게임 저장이 아니라 localStorage `debut-theme`에 둔다.
// 첫 그림 전에는 index.html 안 짧은 스크립트가 같은 규칙으로 <html data-theme>를 붙임(깜빡임 없게). 규칙을 바꾸면 둘 다 고친다.
export type ThemeChoice = 'system' | 'dark' | 'light';
export type Theme = 'dark' | 'light';
export const THEME_KEY = 'debut-theme';
export const THEME_CHOICES: readonly [ThemeChoice, string][] = [['system', '시스템'], ['dark', '다크'], ['light', '라이트']];
/** 브라우저 주소창 색(<meta name="theme-color">) = 테마의 바탕(--t-bg) */
export const THEME_COLOR: Record<Theme, string> = { dark: '#0b0b0c', light: '#f3f3f1' };

type Store = Pick<Storage, 'getItem' | 'setItem'> & Partial<Pick<Storage, 'removeItem'>>;

/** 저장된 고르기. 한 번도 안 골랐거나 이상한 값이면 'light'(DEC-135: 라이트 기본). 'system'은 사용자가 직접 고른 값 */
export function readTheme(store: Store | null | undefined): ThemeChoice {
  try {
    const v = store?.getItem(THEME_KEY);
    return v === 'dark' || v === 'light' || v === 'system' ? v : 'light';
  } catch { return 'light'; }
}

/** 고르기 저장('system'도 키에 적어 둠: 안 고른 것과 구분). 저장이 막혀도 오류를 내지 않음 */
export function saveTheme(store: Store | null | undefined, choice: ThemeChoice): void {
  try {
    store?.setItem(THEME_KEY, choice);
  } catch { /* 사생활 보호 모드 등: 이번 창에서만 적용 */ }
}

/** 실제로 쓸 테마. 'system'은 기기가 밝은 화면을 원하면 라이트, 아니면 다크(게임 기본) */
export function resolveTheme(choice: ThemeChoice, prefersLight: boolean): Theme {
  return choice === 'system' ? (prefersLight ? 'light' : 'dark') : choice;
}

function prefersLight(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: light)').matches;
}

/** <html data-theme> · theme-color를 바꿈 */
export function applyTheme(choice: ThemeChoice): Theme {
  const t = resolveTheme(choice, prefersLight());
  if (typeof document === 'undefined') return t;
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[t]);
  return t;
}

/** 기기 설정이 바뀌면 'system'일 때만 따라감. 돌려주는 함수로 끊음 */
export function watchSystemTheme(getChoice: () => ThemeChoice): () => void {
  if (typeof matchMedia !== 'function') return () => {};
  const mq = matchMedia('(prefers-color-scheme: light)');
  const on = () => { if (getChoice() === 'system') applyTheme('system'); };
  mq.addEventListener?.('change', on);
  return () => mq.removeEventListener?.('change', on);
}
