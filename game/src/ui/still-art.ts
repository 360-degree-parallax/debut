// 「그림 움직임 끄기」 설정: 켜면 기기의 움직임 줄이기와 상관없이 모든 일러스트를 정지 그림으로 보임.
// 화면 취향이라 게임 저장이 아니라 localStorage `debut-still-art`에 둠(테마 · 타이핑과 같음). 기본 꺼짐(= 기기 설정을 따름).
export const STILL_ART_KEY = 'debut-still-art';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const store = (): Store | null => { try { return localStorage; } catch { return null; } };

/** 저장된 고르기. 'on'만 켬 */
export function readStillArt(st: Store | null | undefined = store()): boolean {
  try { return st?.getItem(STILL_ART_KEY) === 'on'; } catch { return false; }
}
export function saveStillArt(on: boolean, st: Store | null | undefined = store()): void {
  try { if (on) st?.setItem(STILL_ART_KEY, 'on'); else st?.removeItem(STILL_ART_KEY); } catch { /* 이번 창에서만 */ }
  for (const f of [...subs]) f();
}
/** 정지 그림으로 보일지: 기기 움직임 줄이기 OR 이 설정 */
export const stillArtOn = (osReduce: boolean, setting: boolean): boolean => osReduce || setting;

const subs = new Set<() => void>();
/** 설정이 바뀌면 부름(같은 창 안). 돌려주는 함수로 해제. */
export function onStillArt(f: () => void): () => void { subs.add(f); return () => { subs.delete(f); }; }
