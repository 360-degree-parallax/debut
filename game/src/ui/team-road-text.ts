import type { GameState } from '../core/model';
import { R } from '../game';
import { tierNow, RECOG_TEXT } from '../core/recognition-state';
/** 다음 인지도 문 한 줄(옛 TEAM 「그룹」 아래 줄과 같음) */
export function recognitionText(s: GameState): string {
  const next = R.recognition.gates[tierNow(s, R) + 1];
  return next ? '인기 ' + next.at + ' 달성 시　' + RECOG_TEXT.doors[next.id] : RECOG_TEXT.allOpen;
}
