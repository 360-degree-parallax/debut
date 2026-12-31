// DEC-227 HOME 「답할 일」 칩: 급한 일은 그 방으로, 바깥 제안은 POST의 그 메일로. 첫 주 HOME · HOME 사진 · 하루 화면이 같은 목록을 씀.
import { useContext } from 'preact/hooks';
import TEXT from '../../data/home-a.json';
import { cardTitle } from '../core/hand';
import type { GameState } from '../core/model';
import { actionableOffers } from '../core/night-rhythm';
import { acceptUrgent, urgentCardsHere, urgentChipAsks, urgentTodayLine } from '../core/urgent-link';
import { R } from '../game';
type Run = (f: (s: GameState) => unknown) => void;
import { WeekPost } from './WeekBlocks';

export interface HomeChip { key: string; kind: 'talk' | 'post' | 'card'; label: string; /** 해가 지나가는 화면의 좁은 윗줄용 */ short: string; room?: string; dueToday?: boolean; open: () => void }

/** DEC-235 하루 화면의 작은 한 줄(오늘 일정 전 30분). 없으면 ''. */
export const urgentLine = (s: GameState) => urgentTodayLine(s, R);

/** run을 주면 LINK 없이 들어주는 급한 카드의 「들어주기」 칩도 함께(HOME은 대표 카드가 맡음). */
export function useHomeChips(s: GameState, goRoom: (room: string) => void, run?: Run): HomeChip[] {
  const openPost = useContext(WeekPost); // POST가 잠긴 때는 없음
  const talks: HomeChip[] = urgentChipAsks(s).map((t) => {
    const who = t.room === 'ceo' ? TEXT.urgent.ceo : s.members.find((m) => m.id === t.room)?.name.slice(1) ?? '';
    return { key: 'talk:' + t.room, kind: 'talk', room: t.room, open: () => goRoom(t.room),
      label: TEXT.urgent.chipTalk.replace('{이름}', who), short: TEXT.urgent.chipTalkShort.replace('{이름}', who) };
  });
  // 바깥 제안은 몇 개든 칩 하나: 누르면 기한이 가장 가까운 제안 메일
  const offers = openPost ? actionableOffers(s) : [];
  const first = offers[0];
  const due = offers.filter(c=>c.expires===s.day).length;
  const deadline = due ? '오늘까지 답할 제안 '+due+'건' : '';
  const posts: HomeChip[] = first ? [{ key: 'post', kind: 'post', dueToday: !!due,
    open: () => openPost!(first.uid),
    short: due ? TEXT.urgent.chipDueShort.replace('{n}', String(due)) : TEXT.urgent.chipPostMany.replace('{n}', String(offers.length)),
    label: deadline || (offers.length === 1 ? TEXT.urgent.chipPost.replace('{제목}', cardTitle(first)) : TEXT.urgent.chipPostMany.replace('{n}', String(offers.length))) }] : [];
  const cards: HomeChip[] = !run ? [] : urgentCardsHere(s, R).slice(0, 2).map((c) => {
    const label = TEXT.urgent.listenChip.replace('{제목}', cardTitle(c));
    return { key: 'card:' + c.uid, kind: 'card', label, short: label, open: () => run((x) => { acceptUrgent(x, R, c.uid); }) };
  });
  return [...talks, ...cards, ...posts];
}
