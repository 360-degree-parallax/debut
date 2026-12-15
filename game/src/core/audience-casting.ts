import type { GameState } from './model';

// Shortlist only. Eligibility, chance, cooldown and outcomes stay with the incident.
function leaders<T>(pool:T[],score:(entry:T)=>number){
 const best=Math.max(...pool.map(score));
 return best>0?pool.filter(entry=>score(entry)===best):pool;
}
export function risingMembers(s:GameState) {
 const now=s.audience?.days.find(d=>d.day===s.day-1);
 const prev=s.audience?.days.find(d=>d.day===s.day-2);
 if(!now?.readable||!prev?.readable)return s.members;
 return leaders(s.members,m=>(now.mentions[m.id]??0)-(prev.mentions[m.id]??0));
}
export function contrastPairs<T extends {a:string;b:string}>(s:GameState,pairs:T[]) {
 const now=s.audience?.days.find(d=>d.day===s.day-1);
 if(!now?.readable)return pairs;
 return leaders(pairs,p=>Math.abs((now.mentions[p.a]??0)-(now.mentions[p.b]??0)));
}
