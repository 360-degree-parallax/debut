// 월요일 카드 고르기 · 주간 일정의 자리(DEC-338, 확정 시안 844×349). 화면을 재서 배율 k를 정하고, 그 안에서 px로 놓는다.
// 큰 화면은 고르게 키우고, 가로 · 세로로 남는 만큼 포스터와 카드를 늘린다. 844보다 좁으면 줄이지 않고 폭만 좁힌다(글 · 단추 크기 유지).
export interface Rect{x:number;y:number;w:number;h:number}
export interface Poster{w:number;fade:number;/** 어두운 막이 바뀌는 높이 */veil:[number,number,number,number]}
export interface Stage{
  k:number;w:number;h:number;narrow:boolean;
  pick:{poster:Poster;/** 글이 시작하는 높이 = 얼굴이 내려올 수 있는 끝 */text:number;tiles:(n:number)=>Rect[]};
  week:{poster:Poster;x:number;day:(i:number)=>Rect;/** 하루 카드 안에서 글이 시작하는 높이 */label:number;bar:number};
}
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v)),mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const SIDE=24;
export function stageOf(boxW:number,boxH:number):Stage{
  const k=Math.max(1,Math.min(boxW/844,boxH/349)),w=boxW/k,h=boxH/k;
  const t=clamp((w-720)/124,0,1),wide=Math.max(0,w-844),tall=Math.max(0,h-349);
  // ① 카드 고르기
  const pw=mix(452,540,t)+wide*.62,tw=mix(222,248,t)+wide*.3,text=h-196;
  const tiles=(n:number):Rect[]=>{
    const gap=n>2?9:14,top=n>2?54:70,room=h-top-(n>2?56:70),th=Math.min(n>2?150:172,(room-gap*(n-1))/n),y=top+(room-th*n-gap*(n-1))/2;
    return Array.from({length:n},(_,i)=>({x:w-SIDE-tw,y:y+i*(th+gap),w:tw,h:th}));
  };
  // ② 주간 일정
  const x=mix(194,246,t)+wide*.14,gap=mix(8,11,t),cw=(w-SIDE-x-gap*4)/5,grow=Math.min(tall,Math.max(0,cw*1.95-204)),ch=204+grow+Math.min(0,h-349),y=56+(tall-grow)*.4;
  return {k,w,h,narrow:t<.6,
    pick:{poster:{w:pw,fade:mix(112,130,t),veil:[84,h-250,h-170,h-70]},text,tiles},
    week:{poster:{w:x-34,fade:mix(78,96,t),veil:[60,h-226,h-150,h]},x,day:i=>({x:x+i*(cw+gap),y,w:cw,h:ch}),label:ch-93,bar:Math.min(mix(348,396,t)+wide*.3,460)}};
}
/** 요일 하나를 바꾸는 동안의 자리: 그 카드가 커지고 양옆에 앞뒤 후보가 선다. 이웃 요일은 가려지는 만큼 칸을 줄이고, 맨 끝 요일은 나머지 넷이 남은 폭을 나눠 갖는다 */
export interface Slot extends Rect{/** 그림을 왼쪽으로 민 만큼(카드 뒤로 들어간 것처럼 보이게) */cut:number;/** 요일 글자의 가운데 */mid:number}
export interface Deck{on:Rect;prev:Rect;next:Rect;days:Slot[]}
export const SLIVER=44;
export function deckOf(day:(i:number)=>Rect,b:number):Deck{
  const all=[0,1,2,3,4].map(day),r=all[b]!,first=all[0]!,last=all[4]!,end=last.x+last.w,gap=all[1]!.x-first.x-first.w,w=r.w+6;
  const x=Math.max(first.x+SLIVER,Math.min(end-SLIVER-w,r.x-3)),on={x,y:r.y-6,w,h:r.h+12},side={y:r.y+14,w:SLIVER,h:r.h-28},from=x-SLIVER,to=x+w+SLIVER;
  const edge=b===0||b===4,slim=(end-first.x-(to-from)-gap*4)/4,start=b?first.x:to+gap;
  const days=all.map((o,i):Slot=>{
    if(i===b)return {...on,cut:0,mid:x+w/2};
    if(edge){const at=start+(b?i:i-1)*(slim+gap);return {...o,x:at,w:slim,cut:0,mid:at+slim/2}}
    const left=i>b?Math.max(o.x,to):o.x,right=i<b?Math.min(o.x+o.w,from):o.x+o.w;
    return {...o,x:left,w:right-left,cut:left-o.x,mid:o.x+o.w/2};
  });
  return {on,prev:{x:from,...side},next:{x:x+w,...side},days};
}
const EASE=[1,.96,.85,.68,.5,.32,.15,.04,0];
/** a에서 b까지 부드럽게 사라지는 가림막(선 없이 그림을 잇는다) */
export const fadeMask=(a:number,b:number)=>'linear-gradient(97deg,'+EASE.map((o,i)=>`rgba(0,0,0,${o}) ${(a+(b-a)*i/8+21).toFixed(0)}px`).join(',')+')';
/** 여러 명의 자리: 얼굴 가운데 x · 가장 큰 사람의 정수리 y · 얼굴 크기 */
export interface Seat{x:number;y:number;f:number;z:number}
export function seats(n:number,cx:number,w:number,top:number,f:number):Seat[]{
  if(n<=1)return [{x:cx,y:top,f,z:1}];
  const step=n===2?w*.4:w/n;
  return Array.from({length:n},(_,i)=>({x:cx+(i-(n-1)/2)*step,y:top,f,z:1}));
}
/** 머리 높이는 키를 따른다(11cm에 얼굴의 0.4배, 그 이상은 막음). 작은 사람이 앞에 서야 큰 사람 어깨에 얼굴이 가리지 않는다 */
export function byHeight(list:readonly Seat[],cm:readonly (number|null|undefined)[]):Seat[]{
  const h=list.map((_,i)=>cm[i]??180),max=Math.max(...h),rank=[...new Set(h)].sort((a,b)=>b-a);
  return list.map((m,i)=>({...m,y:m.y+m.f*.4*Math.min(1,(max-h[i]!)/11),z:rank.indexOf(h[i]!)+1}));
}
