import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { blankRole } from '../src/core/team';
import type { GameState } from '../src/core/model';

/** 역할 · 콘셉트 계획이 있는 시험 판. 센터 = 첫 멤버, 보컬 메인 = 첫 멤버, 댄스 메인 = 둘째. */
export function teamGame(seed = 7, comeback = 40): GameState {
  const s = newGame(seed, F.memberIds, R, F);
  const t = (s.team ??= { roles: {}, set: true, roleOpen: false, setDay: 0, meeting: null, plans: [], subTold: [] });
  s.members.forEach((m, i) => {
    t.roles[m.id] = { ...blankRole(), center: i === 0, parts: { vocal: i === 0 ? '메인' : '서브', dance: i === 1 ? '메인' : i === 2 ? '리드' : '서브', rap: '서브' } };
  });
  t.plans.push({ album: { name: '시험 앨범', theme: '여름', visual: 'v1', sound: '댄스 팝' }, comeback, day: 0, concept: 'x', title: 'mass', fit: 0.5, repeat: false, wanted: false, how: 'ceo' });
  return s;
}
export { R, F };
