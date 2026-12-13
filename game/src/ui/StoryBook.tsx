import type { GameState } from '../core/model';
import { REL_LABEL } from '../core/labels';
import { profileOf } from '../core/profile';
import { taskDef } from '../core/tasks';
import type { VnLine } from './vn-logic';

export function notebookPages(s: GameState | undefined, lines: VnLine[], front: string, title: string) {
  const shown = new Set(lines.map(l => l.page));
  const ids = [...new Set([front, ...lines.map(l => l.focus || l.who).reverse()])];
  const people = ids.flatMap(id => {
    const m = s?.members.find(x => x.id === id);
    if (!m) return [];
    const p = profileOf(id);
    const rel = s?.rel.mgr[id];
    return [{
      key: id, title: '멤버 정보', sub: '관계', color: id === 'T20' ? '#ffbd5a' : id === 'T02' ? '#ff9bbb' : '#ffac7d',
      content: <><div class="sl-person"><b>{m.name}</b> {p?.birthday?.replace('-', '.')}　{p?.hobbies.join(', ')}</div>
        {rel && <div class="sl-stats">{(['chemi', 'rapport', 'guard'] as const).map(key =>
          <span key={key}>{REL_LABEL[key]} <strong>{Number(rel[key].toFixed(1))}</strong></span>)}</div>}</>
    }];
  });
  const tasks = [];
  if (shown.has('bought') || shown.has('receipt')) tasks.push({
    key: 'receipt', title: '인수인계', sub: '할 일', color: '#ffac7d',
    content: <><div><i class="sl-check">✓</i>화장실 휴지 구입</div><div>{shown.has('receipt') ? <><i class="sl-check empty"/>태건에게 영수증 받기</> : '태건이 아침에 사 왔다.'}</div></>
  });
  if (shown.has('schedule')) tasks.push({
    key: 'schedule', title: '오늘의 일정', sub: '시간표', color: '#a5e3ca',
    content: <>{(['am', 'pm'] as const).map(slot => {
      const hand = s?.hand?.day === s?.day ? s?.hand : null;
      const pick = hand?.slots[slot];
      const task = pick?.type === 'program' ? pick.task : pick?.type === 'card' ? hand?.cards.find(c => c.uid === pick.card)?.task : hand?.played[slot]?.task;
      const name = pick?.type === 'fixed' ? pick.label : pick?.type === 'rest' ? '휴식' : pick?.type === 'practice' ? '연습' : task ? taskDef(task)?.name : null;
      return <div key={slot}><time>{slot === 'am' ? '오전' : '오후'}</time>{name ?? '미정'}</div>;
    })}</>
  });
  if (shown.has('link')) tasks.push({
    key: 'link', title: '대표님', sub: 'LINK', color: '#b3b5ff',
    content: <>{lines.filter(l => l.page === 'link').map((l,i) => <div key={i}>{l.text}</div>)}</>
  });
  if (shown.has('memo')) people.unshift({
    key: 'memo', title: '안준희', sub: '멤버 메모', color: '#ffd186',
    content: <><div>어제 했던 후렴을 다시 맞춰 보고 싶어 함.</div><div>오전 일정 정할 때 참고</div></>
  });
  const page = lines[lines.length - 1]?.page;
  const key = page === 'bought' ? 'receipt' : page || front;
  const active = [...tasks, ...people].find(x => x.key === key) ?? people.find(x => x.key !== 'memo') ?? {
    key: 'scene', title: '장면 기록', sub: '대본', color: '#ffac7d',
    content: <><div>{title || '대화'}</div><div>지금까지의 대사 보기　›</div></>
  };
  return { tasks, people, active };
}
