import notes from '../../data/practice-notes.json';
import { practiceTags } from '../../config/rules.json';
import { SKILL_LABEL } from '../core/labels';
import type { Change, GameState } from '../core/model';
import { skillGrade } from '../core/grade';
import { displayChange, points } from '../core/points';
import { RULES } from '../core/config';

export function growthTag(points: number) {
  const { steady, rapid } = practiceTags.value;
  const index = points >= rapid ? 2 : points >= steady ? 1 : 0;
  return { index, label: (['정체', '성장', '급성장'] as const)[index] };
}

export function practiceRows(id: string, members: Pick<GameState['members'][number], 'id'|'name'|'skills'>[], changes: Change[]) {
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
    if (!top) return [];
    const skills = (Object.keys(SKILL_LABEL) as (keyof typeof SKILL_LABEL)[]).map(key => {
      const label = SKILL_LABEL[key];
      return { label, ...skillDetail(m.skills[key]), stat: stats.find(x => x.label === label) };
    });
    return [{ ...m, stats, top, skills }];
  });
}


export function skillDetail(value: number) {
  const edges = RULES.notebook.skillGrade;
  const grade = skillGrade(value, edges);
  const next = ({ D:'C', C:'B', B:'A', A:'S', S:null } as const)[grade];
  const start = grade === 'D' ? 0 : edges[grade];
  const score = points(value, RULES);
  return {
    score, grade, next,
    target: next ? points(edges[next], RULES) : null,
    progress: next ? Math.max(0, (value - start) / (edges[next] - start)) : 1,
  };
}

/** 전체 실력은 1000점 척도, 이번 증가는 끝부분에만 표시. */
export function practiceMeter(score: number, gain: number) {
  const max = points(100, RULES);
  const before = Math.max(0, score - Math.max(0, gain));
  return {
    width: Math.min(100, score * 100 / max),
    start: Math.min(100, before * 100 / max),
    previous: skillGrade(before / RULES.studio.pointScale, RULES.notebook.skillGrade),
  };
}
