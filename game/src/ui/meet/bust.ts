import { lineBust } from '../vn-expression';
import { cardArt } from '../team-view';

/** 새 화풍 상반신이 있는 사람(첫 팀 · 대표)은 VN 표정 그림, 그 밖은 멤버 카드 그림. 옛 도트 상반신은 쓰지 않음. */
const DRAWN = ['T01', 'T02', 'T03', 'T20', 'ceo'];
export const bust = (id: string, mood = 'neutral'): string => (DRAWN.includes(id) ? lineBust(id, mood)?.src : undefined) ?? cardArt(id);
