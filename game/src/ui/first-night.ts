import type { TutView } from '../core/tutscene';

// 방을 오갈 때 읽은 줄을 유지하되 새 게임의 연락처로 넘어가지 않도록 한다.
export const nightProgress = new WeakMap<object, { scene: string; count: number }>();

export function nightFrame(v: TutView, count: number) {
  const answer = v.choice?.options.find(o => o.id === v.choice?.picked);
  const messages = [...v.lines, ...(answer ? [{ who: 'manager', name: '나', text: answer.label }, ...answer.lines] : []),
    ...(!v.choice || answer ? v.after : [])];
  const shown = messages.slice(0, count);
  const pending = messages[count];
  const incoming = !!pending?.who && pending.who !== 'system' && pending.who !== 'manager';
  const registered = shown.some(l => l.who === 'system' && l.text.includes('연락처에 추가'));
  const title = v.id === 'd1.group' ? v.chapter : registered ? '안준희' : '알 수 없는 번호';
  const delay = Math.min(2100, 750 + (shown.at(-1)?.text.length ?? 0) * 40);
  return { shown, title, answer, incoming, delay, last: !pending };
}
