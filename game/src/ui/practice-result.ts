import notes from '../../data/practice-notes.json';
import { practiceTags } from '../../config/rules.json';
import { SKILL_LABEL } from '../core/labels';
import type { Change, GameState } from '../core/model';
import { displayChange } from '../core/points';
import { RULES } from '../core/config';

export function growthTag(points: number) {
  const { steady, rapid } = practiceTags.value;
  const index = points >= rapid ? 2 : points >= steady ? 1 : 0;
  return { index, label: (['정체', '성장', '급성장'] as const)[index] };
}

export function practiceRows(id: string, members: Pick<GameState['members'][number], 'id'|'name'>[], changes: Change[]) {
  if (!/^d\d+:(practice_group|train_team4|train_joint|train_solo|train_variety|train_drill)[.:]/.test(id)) return [];
  return members.flatMap(m => {
    const stats = changes.flatMap<{change: Change; label: string; value: number; tag: ReturnType<typeof growthTag> | null; note: string}>(change => {
      if (!change.label.startsWith(m.name + ' ')) return [];
      const label = change.label.slice(m.name.length + 1);
      const skill = Object.values(SKILL_LABEL).find(k => k === label);
      const value = displayChange(change, RULES);
      if (!skill || change.from === undefined || change.by < 0) return [{ change, label, value, tag: null, note: '' }];
      const tag = growthTag(value);
      const key = [m.id, skill, tag.index].join(':');
      const note = notes.special[key as keyof typeof notes.special] ?? notes[skill][tag.index]!;
      return [{ change, label, value, tag, note }];
    });
    const top = stats.filter(x => x.tag).sort((a,b) => b.value - a.value)[0];
    return top ? [{ ...m, stats, top }] : [];
  });
}
