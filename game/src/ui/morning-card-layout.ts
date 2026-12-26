// 아침 포토카드의 자리(DEC-338, 확정 시안 844×340 · 720×356). 화면을 재서 px로 정한다. 큰 화면은 고르게 키우고, 세로로 남는 만큼 카드를 길게.
export interface Box{x:number;y:number;w:number;h:number;/** 얼굴 크기(정수리~턱) */face:number;/** 카드 위로 나오는 머리 */pop:number}
export interface Layout{
  w:number;h:number;/** 글 · 단추 크기 배율 */k:number;mid:number;slant:number;
  am:Box;pm:Box;/** 하루짜리 일정 한 장 */day:Box;
  cards:(at:Box,n:number,on:number,pick:boolean,extra:number)=>Box[];
  bubble:(at:Box,boxes:Box[],on:number,left:boolean)=>Record<string,string>;
  extra:(at:Box,boxes:Box[])=>Record<string,string>;
}
const px=(v:number)=>+v.toFixed(1)+'px',clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
/** 시안의 배율과, 배율을 맞추고도 세로로 남는 길이 */
const scaleOf=(w:number,h:number)=>{const small=w<800,k=clamp(small?Math.min(w/720,h/340):Math.min(w/844,h/336),.88,1.62);return {small,k,tall:Math.max(0,h/k-(small?356:340))}};
/** 해가 지나는 길 */
export function arcOf(w:number,h:number){
  const {k,tall}=scaleOf(w,h),c=w/2,top=54*k+tall*k*.16,edge=top+58*k+tall*k*.16;
  const y=(x:number)=>top+(edge-top)*((x-c)/c)**2,n=30;
  const line=(a:number,b:number)=>Array.from({length:n+1},(_,i)=>{const x=a+(b-a)*i/n;return [x,y(x)] as const});
  return {y,road:'M'+line(0,w).map(([x,v])=>x.toFixed(1)+' '+v.toFixed(1)).join('L'),
    /** from~to 사이를 비스듬히 자른 칸. x0 = 그 칸 그림의 왼쪽 */
    clip:(from:number,to:number,x0:number,slant:number)=>`polygon(${[...line(from,to),[to<w?to-slant:w,h] as const,[from>0?from-slant:0,h] as const].map(([x,v])=>px(x-x0)+' '+px(v)).join(',')})`};
}
export function cardLayout(w:number,h:number):Layout{
  const {small,k,tall}=scaleOf(w,h),gap=(small?7:9)*k,sp=(small?20:26)*k,side=24*k,gw=(w-side*2-sp)/2,slant=26*k;
  const wide=(small?132:156)*k,B=h-(small?64:62)*k;
  const on=clamp((small?176:160)+tall*.6,0,250)*k,off=clamp((small?150:140)+tall*.52,0,218)*k,grow=clamp(1+tall/600,1,1.3);
  const face=(n:number,big:boolean)=>(n===2?big?small?62:68:small?48:54:big?small?64:70:small?50:54)*k*grow;
  const half=(x:number):Box=>({x,y:B-on,w:gw,h:on,face:0,pop:24*k});
  return {w,h,k,slant,mid:side+gw+sp/2+slant*.85,am:half(side),pm:half(side+gw+sp),day:{...half(side),w:w-side*2},
    cards:(at,n,pick,choose,extra)=>{
      if(!choose)return [{x:at.x,y:B-on,w:Math.min(at.w,Math.max(wide*2,at.w*.72)),h:on,face:face(1,true),pop:24*k}];
      const two=n+extra===2,big=two?Math.min(gw*.52,wide*1.2):wide,rest=n+extra<2?0:two?Math.min(big*.84,gw-big-gap):(gw-big-gap*2)/2;
      let x=at.x;
      return Array.from({length:n},(_,i)=>{
        const sel=i===pick,b:Box={x,y:B-(sel?on:off),w:sel?big:rest,h:sel?on:off,face:face(0,sel),pop:sel?24*k:0};
        x+=b.w+gap;return b;
      });
    },
    bubble:(at,boxes,i,left):Record<string,string>=>{
      const me=boxes[i],bottom=px(h-B+off+6*k);
      if(!me)return {};
      return left?{right:px(w-me.x+3),bottom,maxWidth:px(me.x-3-at.x)}:{left:px(me.x+me.w+5),bottom,maxWidth:px(at.x+gw-me.x-me.w-5)};
    },
    extra:(at,boxes)=>{const l=boxes.at(-1)!,x=l.x+l.w+gap;return {left:px(x),top:px(B-off),width:px(at.x+gw-x),height:px(off)}},
  };
}
