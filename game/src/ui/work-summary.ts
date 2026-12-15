import {followers,pulseReadable} from '../core/feed';
import type {Rules} from '../core/config';
import type { GameState, ResultCard } from '../core/model';
import { workKinds, type WorkKind } from '../core/work-receipt';

export function kindOf(c: ResultCard): WorkKind | undefined {
  const key = c.work?.task;
  return key && Object.hasOwn(workKinds, key) ? key as WorkKind : undefined;
}
export function completed(s: GameState) {
  return s.results.filter(c => c.day === s.day && (c.work || c.slot));
}
export function pendingWork(s: GameState) {
  return completed(s).find(c => kindOf(c) && !c.work?.viewed);
}
export function cashToday(s: GameState) {
  const entries = s.dailyCash?.day === s.day ? s.dailyCash.entries : [];
  const total = entries.reduce((sum, entry) => sum + entry.by, 0);
  return { entries, total, start: s.company.balance - total };
}
export const failed = (c: ResultCard) => c.roll?.grade === 'fail' || c.roll?.grade === 'botch';
export function epilogue(cards: ResultCard[]) {
  const c = cards.at(-1);
  if (!c) return '오늘은 조금 일찍 연습실 불을 껐다.';
  switch (kindOf(c)) {
    case 'care_talk': return '책상 위에 종이컵 두 개가 나란히 놓여 있었다.';
    case 'field_shoot': return failed(c) ? '촬영이 끝나고 한동안 아무도 차에서 내리지 않았다.' : '마지막으로 찍은 단체 사진을 한 번 더 열어 봤다.';
    case 'pr_fan': return '방송은 끝났는데, 다들 아직도 손을 흔들고 있었다.';
    case 'ext_meeting': return '받아 온 명함을 수첩 맨 뒷장에 끼워 뒀다.';
    case 'rest_dorm': return '오늘은 아무도 매니저를 찾지 않았다. 정말로.';
    default: return c.work?.task.match(/^(practice|train)/) ? '불을 끄려는데, 거울에 붙은 메모가 보였다.\n‘후렴 두 번째, 오른발부터. 잊지 말 것.’' : '수첩을 덮고 나서야 창밖이 어두워진 걸 알았다.';
  }
}

// 결과 장면 전용 대사. 실제로 참여한 멤버와 판정에 맞는 줄만 고른다.
export function workLines(c: ResultCard) {
  const people = c.work?.after.people ?? [];
  const has = (id: string) => people.some(m=>m.id === id);
  const lines: [string,string][] = [];
  switch (kindOf(c)) {
    case 'field_shoot':
      if (failed(c) && has('T20') && has('T03')) {
        lines.push(['안준희','……저만 눈 감았어요?'],['남도하','응. 너만.']);
      } else if (!failed(c) && has('T03')) lines.push(['남도하','이거 원본도 주시는 거죠?']);
      break;
    case 'care_talk':
      if (has('T02')) lines.push(['진태건',failed(c)?'저 괜찮아요. 진짜로요.':'저 사실 오늘 연습 빠지고 싶었어요.\n……그냥 한 번 말해 보고 싶어서요.']);
      break;
    case 'rest_dorm':
      if (has('T20') && has('T01')) lines.push(['안준희','저 다섯 시에 깨워 달라고 했잖아요.'],['표승재','깨웠어. 네가 내일 오랬어.']);
      break;
    case 'ext_meeting':
      if (!failed(c)) lines.push(['섭외 담당자','그럼 출연료는 말씀하신 대로 가시죠.']);
      break;
  }
  return lines;
}

export function followerChange(s:GameState,R:Rules){
  const prior=s.audience?.days.find(d=>d.day===s.day-1)?.followers;
  return prior==null||!pulseReadable(s,R)?null:followers(s,R)-prior;
}
