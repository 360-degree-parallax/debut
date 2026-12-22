import type {GameState} from './model';

// DEC-189/190. Purchase status belongs to the storefront account, never to a save slot.
export const singlePurchase=true;
export const krPrice={regular:12800,launch:9800};
export function trialComplete(s:GameState):boolean{
  if(!singlePurchase||s.opening?.flow!=='fixed4'||!s.firstWeek08?.free)return false;
  const first=s.reports?.find(r=>r.month===1);
  if(first&&!first.closed)return false;
  if(s.opening.evals?.some(e=>e.day===27&&!e.seen))return false;
  // Older saves keep only the last few reports.
  return first?.closed===true||s.day>=28;
}
export interface StoryStore {
  // The native store verifies the account entitlement and provides its localized offer.
  status:()=>Promise<{owned:boolean;price?:string}>;
  purchase:()=>Promise<void>;
  restore:()=>Promise<void>;
}
export async function resolveStory(store:StoryStore,action:'status'|'purchase'|'restore'){
  if(action!=='status')await store[action]();
  return store.status();
}
