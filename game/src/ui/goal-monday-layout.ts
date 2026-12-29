// 월요일 카드 고르기 · 주간 일정의 자리(DEC-338, 확정 시안 844×349). 화면을 재서 배율 k를 정하고, 그 안에서 px로 놓는다.
// 큰 화면은 고르게 키우고, 가로 · 세로로 남는 만큼 포스터와 카드를 늘린다. 844보다 좁으면 줄이지 않고 폭만 좁힌다(글 · 단추 크기 유지).
export interface Rect{x:number;y:number;w:number;h:number}
export interface Poster{w:number;fade:number;/** 어두운 막이 바뀌는 높이 */veil:[number,number,number,number]}
export interface Stage{
  k:number;w:number;h:number;narrow:boolean;
  pick:{poster:Poster;/** 글이 시작하는 높이 = 얼굴이 내려올 수 있는 끝 */text:number;tiles:(n:number)=>Rect[];/** 월~금 한 줄 */strip:Rect};
  week:{poster:Poster;x:number;day:(i:number)=>Rect;/** 하루 카드 안에서 글이 시작하는 높이 */label:number;bar:number};
}
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v)),mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const SIDE=24;
export function stageOf(boxW:number,boxH:number):Stage{
  const k=Math.max(1,Math.min(boxW/844,boxH/349)),w=boxW/k,h=boxH/k;
  const t=clamp((w-720)/124,0,1),wide=Math.max(0,w-844),tall=Math.max(0,h-349);
  // ① 카드 고르기
  const pw=mix(452,540,t)+wide*.62,tw=mix(252,258,t)+wide*.3,strip:Rect={x:SIDE,y:h-62,w:w-SIDE*2-mix(166,176,t),h:50},text=h-218;
  const tiles=(n:number):Rect[]=>{
    const top=54,gap=n>3?7:10,room=strip.y-10-top,th=Math.min(n>2?96:112,(room-gap*(n-1))/n),y=top+(room-th*n-gap*(n-1))/2;
    return Array.from({length:n},(_,i)=>({x:w-SIDE-tw,y:y+i*(th+gap),w:tw,h:th}));
  };
  // ② 주간 일정
  const x=mix(194,246,t)+wide*.14,gap=mix(8,11,t),cw=(w-SIDE-x-gap*4)/5,grow=Math.min(tall,Math.max(0,cw*1.95-204)),ch=204+grow+Math.min(0,h-349),y=56+(tall-grow)*.4;
  return {k,w,h,narrow:t<.6,
    pick:{poster:{w:pw,fade:mix(112,130,t),veil:[84,h-250,h-170,h-70]},text,tiles,strip},
    week:{poster:{w:x-34,fade:mix(78,96,t),veil:[60,h-226,h-150,h]},x,day:i=>({x:x+i*(cw+gap),y,w:cw,h:ch}),label:ch-93,bar:Math.min(mix(348,396,t)+wide*.3,460)}};
}
/** 요일 바꾸기의 자리: 위에서부터 요일 줄 · 분류 줄 · 카드 다섯 장. 아랫줄은 주간 일정과 같다 */
export interface PickArea{x:number;w:number;week:number;cats:number;top:number;h:number;gap:number;bar:number;narrow:boolean;/** n장을 펼 때 한 장의 폭 */width:(n:number)=>number}
export const PAGE=5;
export function pickOf(L:Stage):PickArea{
  const a=L.week.day(0),b=L.week.day(1),x=a.x,w=L.w-SIDE-x,gap=b.x-a.x-a.w,room=L.h-61-95,h=Math.min(room,a.w*2.4),down=(room-h)*.4;
  return {x,w,week:3,cats:50+down,top:95+down,h,gap,bar:L.week.bar-50,narrow:L.narrow,width:n=>n>=PAGE?a.w:Math.min((w-gap*(n-1))/n,a.w*1.32)};
}
const VEIL=[0,.02,.07,.17,.32,.5,.68,.83,.94,1];
/** 활동 카드의 막: 그림이 글 쪽으로 여러 단계에 걸쳐 분류 색으로 사라진다. top = 이름이 시작하는 높이 */
export const optVeil=(rgb:readonly number[],top:number,h:number)=>{const c=(m:number)=>rgb.map(v=>Math.min(255,Math.round(v*m))).join();
  return 'linear-gradient('+VEIL.map((o,i)=>`rgba(${c(.6)},${o}) ${Math.round(top-52+82*i/9)}px`).join(',')+`,rgb(${c(.78)}) ${h}px)`};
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
