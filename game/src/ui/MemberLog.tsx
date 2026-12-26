// 멤버의 활동 이력(DEC-381: TEAM 멤버에서 여는 판). 옛 수첩 멤버 쪽에 있던 것 가운데 TEAM 멤버 화면에 없는 것.
import text from '../../data/desk.json';
import { SKILL_GROUPS, type GameState } from '../core/model';
import { R } from '../game';
import { SharedScenes } from './BookPages';
import { Sheet } from './kit';
import { MemberHistory, TypeBadges } from './Notebook';
import { memberDetail } from './notebook-view';

export function MemberLog({ s, id, close }: { s: GameState; id: string; close: () => void }) {
  const d = memberDetail(s, id, R, SKILL_GROUPS);
  if (!d) return null;
  const label = text.log.member.replace('{name}', d.card.name);
  return <Sheet class="ml-sheet" label={label} onDismiss={close}>
    <header><b>{label}</b><button type="button" class="ml-x" onClick={close}>{text.book.close}</button></header>
    <div class="nb nb-detail ml-body">
      <TypeBadges c={d.card} />
      <MemberHistory s={s} id={id} />
      <SharedScenes s={s} pair={id} />
    </div>
  </Sheet>;
}
