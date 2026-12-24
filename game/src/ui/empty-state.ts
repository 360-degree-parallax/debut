// 빈 화면 「채워진 모습 미리 보기」(DEC-233)를 보일 때. 저장은 읽기만.
import { R } from '../game';
import type { GameState } from '../core/model';
import { libraryFor } from '../core/series';
import { availableSong } from '../core/one-song';
import { roadCards } from './team-view';

/** 지나온 길에 카드가 하나도 없음(2주년 사진도 없음) */
export const noRoad = (s: GameState) => !roadCards(s).length && !(s.groupLevel?.graduation && s.finale?.photo);

/** 장면 목록에 다시 볼 것이 하나도 없음: 본 장면 · 이야기 서랍 · 노래 모두 없음 */
export const noScripts = (s: GameState) => !s.book?.seen.length && !libraryFor(s).length && !s.oneSong?.done && !availableSong(s, R);
