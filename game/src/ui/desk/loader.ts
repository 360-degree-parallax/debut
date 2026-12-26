// 수첩(장면 안 포함)에서 저장을 불러올 때 App의 불러오기를 부름.
import type { GameState } from '../../core/model';
type Load = (g: GameState, manual?: boolean) => void;
let loader: Load | null = null;
export const setLoader = (f: Load) => { loader = f; };
export const loadGame: Load = (g, manual) => loader?.(g, manual);
