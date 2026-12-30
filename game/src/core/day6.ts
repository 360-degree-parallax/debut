import {weekly,lunchDay} from './weekly-prologue';
import { RULES } from './config';
import { note } from './story-mark';
import lunch from '../../data/day6.json';
import type { GameState } from './model';
import { firstWeekend } from './first-week08';
import { shortIntro } from './tutorial-b';

export const saturday = lunch;
export const pollId = 'intro:d6.lunch';
export const lunchThread = (s: GameState) => s.chat?.threads.find(t => t.id === pollId);

export function saturdayMorning(s: GameState) {
  const w = s.firstWeek08?.weekend;
  return s.day === lunchDay(s) && s.phase === 'morning' && s.mode === 'active' && (weekly(s)||(shortIntro(s)&&firstWeekend(s))) && !(w?.day === s.day && w.am);
}

// 일반 답장 대기열에 넣지 않는다. 오전을 그냥 보내도 미응답 처리나 보상이 없다.
export function startLunch(s: GameState) {
  if (!saturdayMorning(s) || !s.chat || lunchThread(s)) return;
  const at = s.day * 1440 + s.minute;
  s.chat.threads.push({
    id:pollId, tpl:pollId, room:'group', kind:'group', members:s.members.map(m=>m.id),
    at, turn:-1, status:'done', read:false, chosen:[], vars:{},
    lines:[
      ...lunch.before.map(l=>({...l,at})),
      {from:'system', kind:'note', text:lunch.question, meta:pollId, at},
      {...lunch.after,at}
    ]
  });
}

export function voteLunch(s: GameState, id: string) {
  const t = lunchThread(s);
  const menu = lunch.options.find(o=>o.id===id);
  if (!t || !menu || !saturdayMorning(s) || t.chosen.length) return false;
  t.chosen.push(menu.id);
  note(s, RULES, 'FIRST/day6', menu.id);
  t.read = true;
  t.lines.push(...menu.lines.map(l=>({...l,at:t.at,meta:'lunch-reply'})));
  return true;
}
