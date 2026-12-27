import days from '../../data/event-days.json';
import type { GameState } from '../core/model';
import { firstTeam } from './StoryArt';

const afterDebut = {
  1: 'w13',
  5: 'w17',
  22: 'w34',
  42: 'w54',
  56: 'w68',
  76: 'w88',
  84: 'w96',
  92: 'w104',
} as const;

function debutCut(s: GameState) {
  const debut = s.company?.debutDay;
  if (debut == null || s.day < debut || !firstTeam(s.members.map(m=>m.id))) return;
  const show = s.groupLevel?.graduation;
  if (show && s.day >= show.day && !s.encoreOpen && (!s.oneSong || s.oneSong.done)) return 'w108' as const;
  const elapsed = s.day - debut;
  if (elapsed === 0 || (s.phase !== 'morning' && s.phase !== 'queue')) return;
  const week = Math.floor(elapsed / 7) + 1;
  return week in afterDebut ? afterDebut[week as keyof typeof afterDebut] : undefined;
}

const scenes = {
  w13: { title: 'WEEK 13 · 대기실이 어디예요?', text: [
    '대기실을 물어봤더니 복도 끝에 의자 네 개가 있단다.',
    '분장 가방을 하나씩 무릎에 올린 채 거울 하나로 넷이 머리를 보고 있었다.',
  ], reveal: 1 },
  w17: { title: 'WEEK 17 · 구겨지면 안 돼서', text: [
    '태건이가 문구점에서 산 파일을 식탁에 크기 순으로 늘어놨다.',
    '봉투 끝이 조금 삐져나오자, 태건이는 바로 한 치수 큰 걸 꺼냈다.',
  ], reveal: 1 },
  w34: { title: 'WEEK 34 · 첫 소절만 들어 보세요', text: [
    '준희가 휴대폰을 내 쪽으로 밀었다.',
    '첫 소절이 한 번 더 흘러나왔다. 준희는 아까부터 내 얼굴만 보고 있었다.',
  ], reveal: 1 },
  w54: { title: 'WEEK 54 · 다섯 번째 의자', text: [
    '삼각대 다리를 다 펴고 일어났더니 애들이 의자를 하나 더 빌려 왔다.',
    '사진은 내가 찍어 주기로 했는데. 내 자리까지 다섯 개였다.',
  ], reveal: 1 },
  w68: { title: 'WEEK 68 · 이건 버리지 마세요', text: [
    '정리할 물건을 고르던 준희가 접이식 의자 앞에 쪼그려 앉았다.',
    '의자를 가져가려나 했더니 번호표만 조심조심 떼어 냈다.',
  ], reveal: 1 },
  w88: { title: 'WEEK 88 · 오늘 여기까지', text: [
    '영상을 한 번 더 돌려 보려는데 승재가 먼저 노트북을 덮었다.',
    '나머지 셋이 복도로 나가자 승재가 연습실 불을 껐다.',
  ], reveal: 1 },
  w96: { title: 'WEEK 96 · 저희가 짜 봤는데요', text: [
    '애들이 회의실을 한 시간만 비워 달라더니, 한 시간 반 만에 나를 불렀다.',
    '승재가 그린 동선 옆으로 태건이의 휴식표, 도하의 소개 메모, 준희가 첫 소절에 동그라미를 친 악보가 놓였다.',
  ], reveal: 1 },
  w104: { title: 'WEEK 104 · 음악 끊어 주세요', text: [
    '첫 박자부터 발소리가 두 번 났다.',
    '내가 정지 버튼을 찾기도 전에 손이 올라왔다. 네 사람이 일제히 멈췄다.',
  ], reveal: 1 },
  w108: { title: 'WEEK 108 · 다음 주에도 나오세요?', text: [
    '무대 옆에 남은 접이식 의자를 접으려는데, 먼저 나간 줄 알았던 준희가 돌아봤다.',
    '“매니저님, 다음 주에도 나오세요?”',
  ], reveal: 1 },
  w08: { title: 'WEEK 08 · 연습실 앞', text: [
    '대표가 밀린 대관료를 보냈다고 하자마자 휴대폰이 울렸다.',
    '“아 네, 들어왔어요!” …왜 두 분 다 저를.',
    '내 통장에 들어왔다.',
    '……대표님. 저희 월급날이 언제라고요?',
  ], reveal: 2 },
  w10: { title: 'WEEK 10 · 촬영장', text: [
    '대표가 견적서에서 개인 사진 네 장에 줄을 그었다.',
    '단체로 찍은 걸 한 명씩 잘라 쓰면 어떻겠냐는데, 그걸 누가 자르는데요.',
    '…막상 보니까 내가 잘라 갖고 싶은 것만 벌써 여섯 장.',
  ], reveal: 1 },
  w12: { title: 'WEEK 12 · 평가가 끝나고', text: [
    '회사에 돌아와 구직 사이트에서 내 이력서를 열었다.',
    '지원한 회사에만 공개. …나 이거 하나를 갖고 한 달을?',
    '퇴사 예정일을 눌렀다. 어, 이번 달부터 뜨네.',
  ], reveal: 2 },
};

/** 글만 나오는 주(DEC-361) */
const TEXT_ONLY: readonly string[] = ['w96'];
/** 게임에 연결된 본편 CG(art/story/<키>.webp). 구매 화면의 CG 수 검사가 씀. */
export const WEEKLY_STILL_KEYS = Object.keys(scenes).filter((key) => !TEXT_ONLY.includes(key));

// 툴에서 본편 장면의 날을 옮기면(event-days) 그림도 따라감
const dayOf = (id: 'w08' | 'w10') => (days.scenes as Record<string, { day?: number } | undefined>)[id]?.day ?? { w08: 49, w10: 63 }[id];

export function weeklyStill(s: GameState) {
  const o = s.opening;
  if (!s.firstWeek08?.free || o?.flow !== 'fixed4' || !o.t4) return;
  // Saves with a script play the full chapter and its LINK follow-up.
  if((o.t4.script||s.firstWeek08.edition) && (s.day===dayOf('w08')||s.day===dayOf('w10')))return;
  const morning = s.mode === 'active' && (s.phase === 'morning' || s.phase === 'queue');
  const key = morning && s.day === dayOf('w08') ? 'w08'
    : morning && s.day === dayOf('w10') && firstTeam(s.members.map(m => m.id)) ? 'w10'
    : !o.t4.flags?.['resume:seen'] && !o.t4.flags?.['main:w12'] && (s.day === 83 || s.day === 84) && o.evals?.some(e => e.debut && e.day === 83 && e.seen) ? 'w12'
    : debutCut(s);
  if (!key || o.t4.flags?.['main:'+key]) return;
  const {title,text,reveal} = scenes[key];
  const lines = key === 'w17' && !s.incidents?.some(i=>i.id==='fan_letter' && i.status==='done')
    ? [text[0]!, '첫 출입증을 넣어 둔 봉투가 구겨질까 봐, 태건이는 한 치수 큰 파일을 골랐다.']
    : text;
  return {key,title,lines:lines.map((line,i)=>({
    who: '', text: line, storyCut: i >= reveal && !TEXT_ONLY.includes(key) ? key : undefined,
  }))};
}

export function finishWeeklyStill(s: GameState, key: string) {
  const t = s.opening?.t4;
  if (t && weeklyStill(s)?.key === key) (t.flags ??= {})['main:'+key] = '1';
}
