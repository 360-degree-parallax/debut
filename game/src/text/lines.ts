// 업무 결과 글. ① 결과 문장(data/tasks.json의 등급별 text) ② 합동 연습이 틀어졌을 때 단톡 관찰 한 줄. 매번 같은 인사 톡은 없앰(2026-12-12).
import type { Rules } from '../core/config';
import { fillText } from '../core/incidents';
import { pairKey, type GameState, type Message } from '../core/model';
import type { TaskResult } from '../core/tasks';

export function resultText(st: GameState, r: TaskResult): string {
  return fillText(st, r.def.text[r.roll.grade] ?? '업무를 마쳤다.', r.order.members);
}

/** 업무 결과에 따른 메시지. 정해진 인사 톡(「연습 끝났어요」 「오늘은 잘 안 되네요」 같은 매번 같은 말)은 보내지 않음
 *  — 사용자 2026-12-12 「루틴한 말은 톡으로 안 해도 될 듯」. 의미 있는 연락은 LINK 선연락(chatAfterSlot) · 사건이 맡음. */
export function memberMessages(st: GameState, r: TaskResult, R: Rules): Message[] {
  const out: Message[] = [];
  const good = r.roll.grade === 'great' || r.roll.grade === 'success';
  // 합동 연습이 틀어지고 크랙이 보통 이상이면 단톡이 조용해짐(시스템 관찰 한 줄)
  if (r.def.id === 'train_joint' && !good) {
    const [a, b] = r.order.members as [string, string];
    const rel = st.rel.pairs[pairKey(a, b)];
    if (rel && rel.crack >= R.guardCrackBands.mid) {
      out.push({ id: `${r.event.id}#group`, day: st.day, minute: st.minute + 30, channel: 'group', from: 'system', to: 'group', text: '단톡방이 한동안 조용하다.', read: false });
    }
  }
  return out;
}
