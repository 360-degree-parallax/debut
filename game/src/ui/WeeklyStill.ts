import type { GameState } from '../core/model';
import { firstTeam } from './StoryArt';

const scenes = {
  w08: { title: 'WEEK 08 · 연습실 앞', text: [
    '대표가 밀린 대관료를 보냈다고 하자마자 휴대폰이 울렸다.',
    '어, 들어왔어요. 그렇게 말하고 보니 두 사람이 나를 쳐다보고 있었다.',
    '내 통장에 들어왔다.',
    '……대표님. 저희 월급날이 언제라고요?',
  ], reveal: 2 },
  w10: { title: 'WEEK 10 · 촬영장', text: [
    '대표가 견적서에서 개인 사진 네 장에 줄을 그었다.',
    '단체로 찍은 걸 한 명씩 잘라 쓰면 어떻겠냐는데, 그걸 누가 자르는데요.',
    '그런데 막상 찍는 걸 보고 있자니 네 번쯤 자르는 수고야 얼마든지 할 수 있을 것 같았다.',
  ], reveal: 1 },
  w12: { title: 'WEEK 12 · 평가가 끝나고', text: [
    '회사에 돌아와 구직 사이트에서 내 이력서를 열었다.',
    '지원한 회사에만 공개. 이렇게 간단한 걸 가지고 한 달을 고민했다.',
    '퇴사 예정일을 누르니 이번 달 달력이 떴다.',
  ], reveal: 2 },
};

export function weeklyStill(s: GameState) {
  const o = s.opening;
  if (!s.firstWeek08?.free || o?.flow !== 'fixed4' || !o.t4) return;
  const morning = s.mode === 'active' && (s.phase === 'morning' || s.phase === 'queue');
  const key = morning && s.day === 49 ? 'w08'
    : morning && s.day === 63 && firstTeam(s.members.map(m => m.id)) ? 'w10'
    : (s.day === 83 || s.day === 84) && o.evals?.some(e => e.debut && e.day === 83 && e.seen) ? 'w12'
    : undefined;
  if (!key || o.t4.flags?.['main:'+key]) return;
  const {title,text,reveal} = scenes[key];
  return {key,title,lines:text.map((line,i)=>({
    who: '', text: line, storyCut: i >= reveal ? key : undefined,
  }))};
}

export function finishWeeklyStill(s: GameState, key: string) {
  const t = s.opening?.t4;
  if (t && weeklyStill(s)?.key === key) (t.flags ??= {})['main:'+key] = '1';
}
