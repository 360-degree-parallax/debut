import notes from '../../data/practice-notes.json';
import { practiceTags } from '../../config/rules.json';
import { SKILL_LABEL } from '../core/labels';
import type { Change, GameState } from '../core/model';
import { gradeOfScore, gradeStep, nextGrade } from '../core/grade';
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


/** 화면 글의 등급(반 단계 「+」 포함). 색 · 다음 등급 · 상승 축하는 글자 등급을 쓴다. */
export const gradeLabel = (score: number) => gradeStep(score, RULES.notebook.skillGrade).label;

export function skillDetail(value: number) {
  const floors = RULES.notebook.skillGrade;
  const score = points(value, RULES);
  const grade = gradeOfScore(score, floors);
  const next = nextGrade(grade);
  const target = next ? floors[next] : null;
  return {
    score, grade, mark: gradeLabel(score), next, target,
    progress: next ? Math.max(0, (score - floors[grade]) / (floors[next] - floors[grade])) : 1,
  };
}

/** 전체 실력은 10000점 척도, 이번 증가는 끝부분에만 표시. */
export function practiceMeter(score: number, gain: number) {
  const max = points(100, RULES);
  const before = Math.max(0, score - Math.max(0, gain));
  return {
    width: Math.min(100, score * 100 / max),
    start: Math.min(100, before * 100 / max),
    previous: gradeOfScore(before, RULES.notebook.skillGrade),
  };
}
