// 여섯 가지 플레이. 고른 답의 난수는 모두 같고, 여기 적은 것만 다르다.
// goals 주간 목표 우선순위(앞부터) · acts 요일 칸에 먼저 넣을 활동(앞부터 돌아가며) · swap 그 활동으로 바꾸는 날 수 · reply 안 답해도 되는 LINK에 그날 답할 확률(거르면 다음 날 다시)
// offer 바깥 제안 메일을 수락할 확률(그 주에 넣을 자리가 있을 때)
// first 밤에 LINK를 먼저 보낼 확률 · life 생활 대화를 고를 확률
const ACTS = { train: ['practice', 'lesson', 'joint', 'choreo', 'live', 'specialty'], work: ['escort', 'photo', 'adshoot', 'open', 'fanlive', 'camera', 'letter', 'studio'], bond: ['meal', 'talk', 'dinner', 'trip', 'duo', 'mediate'] };
const base = { goals: null, acts: [], swap: 0, reply: 0.6, first: 0.3, life: 0.4, offer: 0.4 };
export const WAYS = {
  normal: { ...base, name: '일반', how: '추천 목표와 추천 일정을 그대로 씀. 안 읽은 LINK는 날마다 열 번에 여섯 번꼴로 답함' },
  train: { ...base, offer: 0.2, name: '훈련 중심', how: '연습 목표를 먼저 고르고 나흘을 연습 활동으로 채움', goals: ['vocal', 'dance', 'rap', 'joint', 'practice', 'rehearsal', 'song', 'concept'], acts: ACTS.train, swap: 4 },
  work: { ...base, offer: 0.9, name: '활동 · 수익 중심', how: '섭외 · 촬영 목표를 먼저 고르고 나흘을 외부 일과 콘텐츠로 채움', goals: ['ad', 'big-ad', 'fee', 'overseas', 'escort', 'field', 'meeting', 'solo-show', 'shoot', 'fan-stage', 'variety', 'camera', 'group-video'], acts: ACTS.work, swap: 4 },
  bond: { ...base, name: '관계 중심', how: '면담 · 식사 목표를 먼저 고르고 사흘을 돌봄 활동으로 채움. 밤마다 먼저 연락함', goals: ['listen', 'meal', 'mediate', 'joint', 'rest'], acts: ACTS.bond, swap: 3, first: 0.8, life: 0.9 },
  reply: { ...base, name: 'LINK 적극 답변', how: '일반과 같고, 답할 수 있는 LINK에 모두 답함', reply: 1 },
  quiet: { ...base, name: 'LINK 최소 답변', how: '일반과 같고, 답해야 하루가 끝나는 LINK에만 답함', reply: 0 },
};
/** 108주 평균에는 넣지 않는 실험용 방식: 월말 · 데뷔 평가가 현장 일 위주로도 되는지 본다 */
export const TRIALS = { field: { ...base, offer: 0.9, name: '현장 중심 월말', how: '주말을 뺀 닷새를 모두 외부 일과 콘텐츠로 채움', goals: WAYS.work.goals, acts: ACTS.work, swap: 5 } };
export const ANY = { ...WAYS, ...TRIALS };
/** 체력이 이보다 낮은 멤버가 있으면 어느 방식이든 회복 목표와 쉬는 활동을 먼저 고른다 */
export const TIRED = 35;
export const SEEDS = Array.from({ length: 100 }, (_, i) => 1001 + i * 37);
