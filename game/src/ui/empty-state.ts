// 빈 화면 「채워진 모습 미리 보기」(DEC-233)를 보일 때. 저장은 읽기만.
import type { GameState } from '../core/model';
import { roadCards } from './team-view';

/** 지나온 길에 카드가 하나도 없음(2주년 사진도 없음) */
export const noRoad = (s: GameState) => !roadCards(s).length && !(s.groupLevel?.graduation && s.finale?.photo);
