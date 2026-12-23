// DEC-227 HOME 「답할 일」 칩: 급한 일은 그 방으로, 바깥 제안은 POST의 그 메일로. 첫 주 HOME · HOME 사진 · 하루 화면이 같은 목록을 씀.
import { useContext } from 'preact/hooks';
import TEXT from '../../data/home-a.json';
import { cardTitle } from '../core/hand';
import type { GameState } from '../core/model';
import { offerCards, offerState } from '../core/post';
import { urgentAsks, inPlan } from '../core/urgent-link';
import { WeekPost } from './WeekBlocks';

export interface HomeChip { key: string; kind: 'talk' | 'post'; label: string; room?: string; open: () => void }

export function useHomeChips(s: GameState, goRoom: (room: string) => void): HomeChip[] {
  const openPost = useContext(WeekPost); // POST가 잠긴 때는 없음
  const talks: HomeChip[] = urgentAsks(s).map((t) => ({
    key: 'talk:' + t.room, kind: 'talk', room: t.room, open: () => goRoom(t.room),
    label: TEXT.urgent.chipTalk.replace('{이름}', t.room === 'ceo' ? TEXT.urgent.ceo : s.members.find((m) => m.id === t.room)?.name.slice(1) ?? ''),
  }));
  const posts: HomeChip[] = !openPost ? [] : offerCards(s)
    .filter((c) => !inPlan(s, c.uid) && offerState(s, { uid: c.uid, expires: c.expires, rec: s.post?.cases[c.uid], card: c }) === 'need')
    .map((c) => ({ key: 'post:' + c.uid, kind: 'post', label: TEXT.urgent.chipPost.replace('{제목}', cardTitle(c)), open: () => openPost(c.uid) }));
  return [...talks, ...posts];
}
