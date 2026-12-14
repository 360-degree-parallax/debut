import { fansOf } from './activity';
import type { GameState, TaskOrder } from './model';
import type { Rules } from './config';

export const workKinds = {
  field_shoot: '그룹 촬영', care_talk: '개인 면담', ext_meeting: '섭외 미팅',
  pr_fan: '팬 소통 방송', rest_dorm: '숙소 휴식', rest_one: '개인 휴식',
  rest_out: '단체 외출', sched_rest: '휴일 배정',
} as const;
export type WorkKind = keyof typeof workKinds;

// 결과를 다시 열어도 이후 일정에서 바뀐 수치가 섞이지 않게 공개 값만 저장한다.
export function readWork(s: GameState, order: TaskOrder, rules: Rules) {
  const fans = order.task === 'pr_fan' && s.activity ? fansOf(s.activity,s,rules) : null;
  const people = s.members.filter(m => !order.members.length || order.members.includes(m.id)).map(m => ({
    id: m.id, name: m.name, ...m.state, chemi: s.rel.mgr[m.id]?.chemi,
  }));
  return { balance: s.company.balance, fandom: s.group.fandom, people,
    fans: fans ? fans.core + fans.light : null };
}
export type WorkValues = ReturnType<typeof readWork>;
export interface WorkReceipt {
  task: string;
  before: WorkValues;
  after: WorkValues;
  viewed?: boolean;
}
