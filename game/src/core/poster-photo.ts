// DEC-377 실력이 첫 월말 평가 기준에 닿은 멤버가 자기 LINK 방에 사진 한 장을 보냄. 꾸미기 전용: 능력치 · 돈 · 관계 없음.
// 하루가 끝날 때 한 명씩(멤버 순서). 사진첩 기록(grantPosters가 적던 자리)이 「이미 받음」의 기준이라 저장 형식은 그대로.
import TEXT from '../../data/poster-photo.json';
import type { Rules } from './config';
import type { GameState } from './model';
import type { ChatThread } from './chat-model';
import { absNow, chatOpen, ensureChat, isClosed, roomTail } from './chat';
import { acquire } from './gallery';
import { pendingPosters, posterId } from './team-record';

/** 사진 말풍선 아래 줄 */
export const posterSaved: string = TEXT.saved;
export interface PosterText { alt: string; lines: string[]; replies: { text: string; back: string[] }[] }
export interface PosterStageText { note: string; photos: Record<string, PosterText> }
export const posterText = (stage: string): PosterStageText | undefined =>
  (TEXT as unknown as Record<string, PosterStageText | undefined>)[stage];

export const isPosterThread = (t: ChatThread) => !!t.life?.startsWith('poster:');
/** 대화 id = 'poster:멤버:단계' = 사진첩 id */
const textOf = (t: ChatThread) => {
  const [, member, stage] = t.life!.split(':');
  return posterText(stage!)?.photos[member!];
};

/** 오늘 저녁 몫. 오늘 이미 보냈거나 보낼 사람이 없으면 아무것도 안 함. */
export function posterEvening(s: GameState, R: Rules): boolean {
  if (!chatOpen(s, R)) return false;
  if (Object.entries(s.gallery ?? {}).some(([id, e]) => id.startsWith('poster:') && Math.floor(e.at / 1440) === s.day)) return false;
  const next = pendingPosters(s, R).find((e) => !isClosed(s, e.member) && posterText(e.stage)?.photos[e.member]);
  if (!next) return false;
  const stage = posterText(next.stage)!, text = stage.photos[next.member]!, room = next.member;
  const ch = ensureChat(s), id = posterId(next.member, next.stage);
  const at = Math.max(absNow(s), roomTail(s, room));
  acquire(s, id, s.day * 1440 + s.minute);
  ch.threads.push({
    id, tpl: id, life: id, room, kind: 'life', members: [], at, turn: 0, status: 'wait', read: false, chosen: [], vars: {},
    lines: [
      { at, from: 'system', kind: 'note', text: stage.note },
      // 말 다음에 사진: 낮은 가로 화면에서도 사진과 「사진첩에 저장됐어요」가 맨 아래에 온전히 보인다(시안 1번)
      ...text.lines.map((line) => ({ at, from: room, text: line })),
      { at, from: room, kind: 'photo', text: '', meta: text.alt },
    ],
  });
  return true;
}

export function posterOptions(t: ChatThread): { id: string; label: string; line: boolean }[] {
  return (textOf(t)?.replies ?? []).map((r, i) => ({ id: 'poster' + i, label: r.text, line: false }));
}
export function replyPoster(t: ChatThread, option: string, at: number): boolean {
  const r = textOf(t)?.replies[Number(option.slice(6))];
  if (!r) return false;
  t.read = true; t.chosen.push(option); t.turn = -1; t.status = 'done';
  t.lines.push({ at, from: 'manager', text: r.text }, ...r.back.map((text) => ({ at, from: t.room, text })));
  return true;
}
