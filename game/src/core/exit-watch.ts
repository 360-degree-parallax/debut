// 이탈 신호를 평일 아침에 미리 알리는 규칙(#457). 신호가 나온 날과 본 기록만 다루고, 이탈 조건 · 확률 · 결과는 건드리지 않는다.
// 화면 · 브라우저 API를 쓰지 않는다. 글은 data/exit-watch-ui.json.
import type {Rules} from './config';
import type {GameState} from './model';
import type {LifeState} from './life';
import {openPlan} from './today-swap';
import {draft} from './studio';
import {assignBlock,halfViews} from './week-blocks';
import type {Half} from './week-grid';

export type SignKind='chat'|'practice'|'buzz';
const KINDS:SignKind[]=['chat','practice','buzz'];
/** night = 신호가 나온 밤(예전 저장은 모를 수 있음). 연습 불참과 소식은 그다음 아침에 전해진다 */
export interface Sign{kind:SignKind;night?:number;/** LINK에서 물은 말 · 돌아온 답 */ask?:string;word?:string}
export interface MemberSigns{id:string;signs:Sign[]}

/** 신호를 보낼 때 그날을 적는다. n = 앞서 보낸 신호 수. 첫 신호면 지난 위기의 기록을 새로 시작 */
export function noteSign(life:LifeState,id:string,n:number,day:number):void{
  const at=n?(life.signAt?.[id]??[]).slice(0,n):[];
  while(at.length<n)at.push(-1);
  (life.signAt??={})[id]=[...at,day];
  if(!n)(life.signSeen??={})[id]=0;
}
/** 지금 이어지는 신호가 있는 멤버. 풀린 멤버는 빠지고, 이미 이야기를 꺼냈으면 비어 있다 */
export function currentSigns(s:GameState):MemberSigns[]{
  const life=s.life;
  if(!life||life.exit)return [];
  return s.members.flatMap(({id})=>{
    const n=Math.min(life.signals[id]??0,KINDS.length);
    if(!n)return [];
    const signs=KINDS.slice(0,n).map((kind,i):Sign=>{
      const day=life.signAt?.[id]?.[i],known=day!==undefined&&day>=0?day:undefined;
      if(kind!=='chat')return {kind,...(known===undefined?{}:{night:known})};
      const mark='life:quiet:',t=s.chat?.threads.filter(x=>x.tpl==='life_quiet'&&x.room===id&&(known===undefined||x.id===`${mark}${known}:${id}`)).at(-1);
      const night=known??(t?Number(t.id.slice(mark.length).split(':')[0]):undefined);
      const ask=t?.lines.find(l=>l.from==='manager')?.text,word=t?.lines.find(l=>l.from===id)?.text;
      return {kind,...(night===undefined?{}:{night}),...(ask?{ask}:{}),...(word?{word}:{})};
    });
    return [{id,signs}];
  });
}
/** 아직 열어 보지 않은 신호가 있는 멤버. 새 신호가 생기면 다시 들어온다 */
export const newSigns=(s:GameState):MemberSigns[]=>currentSigns(s).filter(x=>x.signs.length>(s.life?.signSeen?.[x.id]??0));
export function seeSign(s:GameState,id:string):void{
  const now=currentSigns(s).find(x=>x.id===id);
  if(now)(s.life!.signSeen??={})[id]=now.signs.length;
}
/** 오늘 이 멤버를 챙길 수 있는 칸(오후 먼저)과 그 자리의 지금 일정. 없으면 null. 저장은 바꾸지 않는다 */
export function careRoom(s:GameState,R:Rules,id:string):{half:Exclude<Half,'eve'>;name:string}|null{
  const b=s.day%7;
  if(b>4)return null;
  const w=openPlan(draft(s,R)),halves=halfViews(s,w,R,b);
  for(const half of ['pm','am'] as const){
    const h=halves.find(x=>x.half===half)!;
    if(h.fixed||h.past)continue;
    if((['talk','clinic'] as const).some(act=>!assignBlock(s,w,R,b,act,undefined,undefined,undefined,{half,who:[id]}).error))return {half,name:h.job?h.name:''};
  }
  return null;
}
