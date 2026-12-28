import type { GameState } from './model';
import { DB } from './stat';
import { closest } from './nearest.mjs';
import { weekRow, reach } from './reach';

/** 원래 조건의 피연산자만 바꾼다. OR, 날짜, 대화 이력 등은 각 호출부에서 그대로 판단한다. */
export function originalMin(s: GameState, id: string, who: string, stat: string, original: number): number {
  const beat = /^(DAILY|CASUAL)\//.test(id) ? id.split('/')[1] : 'main';
  const rule = DB.marks[id+'#'+beat]?.limits?.[stat];
  if (!rule) return original;
  if (rule.weeks) {
    // 승인한 주차에 한해 새 표에서 다시 찾는다. 동점·3점 초과·미관측은 원래 숫자.
    if (!rule.weeks[Math.floor(s.day/7)+1]) return rule.min;
    return closest(weekRow(s.day,who,stat),rule.min)?.value ?? rule.min;
  }
  const grade = rule.grade;
  return grade ? reach(s.day,{who,stat,grade,fallback:rule.min}) : rule.min;
}
