// LINK 사진첩 상태(DOM 없음). 그림 정의(어떤 장면이 있는지)는 ui/gallery-defs.ts, 여기는 「무엇을 언제 얻었나 · 하트」만.
// 최초 획득 시각은 한 번만 적고 다시 재생 · 다시 불러오기로 덮지 않는다. 슬롯마다 GameState가 따로라 하트가 다른 저장으로 새지 않는다.
import type { GameState } from './model';

/** 얻음 기록. 이미 있으면 그대로(최초 시점 유지). 새로 얻었으면 true. */
export function acquire(st: GameState, id: string, at: number): boolean {
  const g = (st.gallery ??= {});
  if (g[id]) return false;
  g[id] = { at, heart: false };
  return true;
}

/** 하트 켜기 · 끄기. 얻지 않은 장면은 무시. 바뀐 뒤 값을 돌려줌. */
export function toggleHeart(st: GameState, id: string): boolean {
  const e = st.gallery?.[id];
  if (!e) return false;
  e.heart = !e.heart;
  return e.heart;
}

export const hasHeart = (st: GameState, id: string): boolean => !!st.gallery?.[id]?.heart;

export const GROUP_SHOT='story:first-team';
export function collectPractice(s:GameState,task:string,at:number){
  if(!['train_team4','practice_group'].includes(task) ||
    !['T01','T02','T03','T20'].every(id=>s.members.some(m=>m.id===id)))return false;
  return acquire(s,GROUP_SHOT,at);
}
export function restorePractice(s:GameState){
  if(s.gallery?.[GROUP_SHOT])return false;
  const receipt=s.studio?.receipts.find(r=>['train_team4','practice_group'].includes(r.task));
  const take=Object.values(s.firstTakes??{}).map(x=>x.practice).find(x=>x && ['train_team4','practice_group'].includes(x.task));
  if(take)return collectPractice(s,take.task,take.day*1440+take.minute);
  return !!receipt && collectPractice(s,receipt.task,receipt.day*1440);
}
