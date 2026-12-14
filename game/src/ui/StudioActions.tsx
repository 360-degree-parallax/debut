import { useEffect, useRef, useState } from 'preact/hooks';
import { portraitUrl } from './Face';
import { bodyStillPath } from './bodyPath';

export const actions = {
  T01:['headphones','edit','doze','listen'],
  T02:['stretch','drink','breathe','bow'],
  T03:['hair','selfie','lean','wave'],
  T20:['collar','laces','knees','attention'],
} as const;
export type Actor = keyof typeof actions;
type Gesture = typeof actions[Actor][number];
type Point = [number,number];
type Active = {id:Actor; move:Gesture};
const duration = 1600;

// 한 방에 한 사람만. 업무·방 변경 시 앞선 동작과 대기 시간을 버린다.
export function useStudioActions(candidates: Actor[], tired: string[], room: string, paused: boolean) {
  const [active, set] = useState<Active>();
  const previous = useRef('');
  const pool = candidates.join(',');
  const low = tired.join(',');
  useEffect(() => { set(undefined); }, [room,paused,pool]);
  useEffect(() => {
    if (paused || !pool) return;
    if (active) {
      const timer = setTimeout(()=>set(undefined),duration);
      return ()=>clearTimeout(timer);
    }
    const timer = setInterval(()=>{
      if (document.hidden) return;
      const ids = pool.split(',') as Actor[];
      const options = ids.filter(id=>ids.length===1 || id!==previous.current);
      const id = options[Math.floor(Math.random()*options.length)]!;
      previous.current=id;
      const fatigue=low.split(',').includes(id);
      const index=Math.random()<(fatigue ? .7 : .12) ? 2 : Math.random()<.5 ? 0 : 1;
      set({id,move:actions[id][index]});
    },8000+Math.random()*12000);
    return ()=>clearInterval(timer);
  },[pool,low,room,paused,active]);
  return { active:!paused && active && candidates.includes(active.id) ? active : undefined,
    greet(id:string) { const actor=candidates.find(a=>a===id); if(actor && !paused)set({id:actor,move:actions[actor][3]}); } };
}

// 원화의 머리·몸통·다리는 정수 좌표로 유지하고 팔꿈치와 손목을 따로 움직인다.
function draw(ctx:CanvasRenderingContext2D, img:HTMLImageElement, id:Actor, move:Gesture, frame:number) {
  const ink='#17121d', skin='#ffdac7', shade='#c88578';
  const white=id==='T01'||id==='T03';
  const sleeve=white?'#f7eff0':'#332a38';
  const t=Math.min(1,frame/4,(15-frame)/4);
  const wave=Math.round(Math.sin((frame-4)*1.35)*3);
  const mix=(a:number,b:number)=>Math.round(a+(b-a)*t);
  const point=(a:Point,b:Point):Point=>[mix(a[0],b[0]),mix(a[1],b[1])];
  const box=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  const line=([x,y]:Point,[u,v]:Point,w:number,c:string)=>{
    const n=Math.max(1,Math.abs(x-u),Math.abs(y-v)),r=w>>1;
    for(let k=0;k<=n;k++){
      const a=Math.round(x+(u-x)*k/n)-r,b=Math.round(y+(v-y)*k/n)-r;
      if(w<4)box(a,b,w,w,c);
      else { box(a+1,b,w-2,w,c);box(a,b+1,w,w-2,c); }
    }
  };
  let left:Point=[21,43], right:Point=[46,43], dx=0,dy=0,nod=0;
  switch(move){
    case 'headphones':left=[23,30];right=[41,30];nod=1;break;
    case 'edit':left=[27,39];right=[33,38+Math.sign(wave)];nod=2;break;
    case 'doze':nod=frame<10?5:-1;dx=frame<10?-2:0;break;
    case 'listen':left=[22,34];nod=-1;break;
    case 'stretch':left=[28,32];right=[41,31];dx=wave;nod=-1;break;
    case 'drink':right=[34,30];nod=-2;break;
    case 'breathe':left=[25,43];right=[40,43];dy=frame<8?-2:1;nod=1;break;
    case 'bow':nod=4;dy=2;left=[29,45];right=[35,45];break;
    case 'hair':right=[41+Math.sign(wave),24];dx=-1;break;
    case 'selfie':left=[15,31+Math.sign(wave)];dx=-2;nod=-1;break;
    case 'lean':dx=4;dy=1;left=[34,40];right=[29,38];break;
    case 'wave':right=[49+wave,27];nod=1;break;
    case 'collar':left=[28,33];right=[35,33];nod=1;break;
    case 'laces':dy=12;nod=4;dx=-4;left=[21,57];right=[25+Math.sign(wave),56];break;
    case 'knees':dy=6;nod=3;left=[22,51];right=[41,51];break;
    case 'attention':left=[23,46];right=[40,46];dy=-1;break;
  }
  dx=mix(0,dx);dy=mix(0,dy);nod=mix(0,nod);
  ctx.clearRect(0,0,64,64);
  if(!t){ctx.drawImage(img,0,0,64,64);return;}
  ctx.drawImage(img,0,47,64,17,0,47,64,17);
  box(26,42,13,6,ink);
  ctx.drawImage(img,24,30,17,17,24+Math.round(dx/2),30+dy,17,17);
  ctx.drawImage(img,0,0,64,32,dx,dy+nod,64,32);
  const handL=point([21,43],left),handR=point([45,43],right);
  function arm(side:number,hand:Point){
    const shoulder:Point=[32+side*8+Math.round(dx/2),35+dy];
    const elbow:Point=[Math.round((shoulder[0]+hand[0])/2)+side*3,Math.round((shoulder[1]+hand[1])/2)+3];
    line(shoulder,elbow,7,ink);line(elbow,hand,6,ink);
    line(shoulder,elbow,5,sleeve);line(elbow,hand,4,'#403443');
    line(shoulder,[elbow[0],elbow[1]-1],1,white?'#ddc3ce':'#f6f1ea');
    const [x,y]=hand;
    box(x-3,y-2,7,5,ink);box(x-2,y-3,5,7,ink);box(x-2,y-1,5,3,shade);box(x-1,y-2,3,5,shade);box(x-2,y-1,4,3,skin);box(x-1,y-2,3,3,skin);
  }
  arm(-1,handL);arm(1,handR);
  if(t<.6)return;
  if(move==='edit'||move==='selfie'){
    const x=handL[0]-2,y=handL[1]-8;
    box(x,y,7,10,ink);box(x+1,y+1,5,7,move==='edit'?'#88a4cb':'#83748f');
    if(move==='edit'){box(x+1,y+4,5,1,'#e2eeff');box(x+3+Math.sign(wave),y+2,1,5,'#fd966b');}
    else box(x+1,y+1,2,2,ink);
  }
  if(move==='drink'){
    line([32,28],[42,25],6,ink);line([32,28],[42,25],4,'#b7eeed');
    box(36,25,3,5,'#5b869e');box(31,27,3,2,'#e7f5ff');
  }
  if(move==='listen'||move==='headphones'){
    box(handL[0]-1,handL[1]-3,5,6,ink);box(handL[0],handL[1]-2,3,4,'#746474');
  }
  if(move==='laces') {line(handL,handR,1,'#fff4eb');box(21,56,3,1,'white');}
}
export function StudioAction({id,move}:{id:Actor;move:Gesture}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const src=portraitUrl(bodyStillPath(id));
  const [ready,show]=useState(false);
  useEffect(()=>{
    const ctx=canvas.current?.getContext('2d');
    if(!ctx)return;
    ctx.imageSmoothingEnabled=false;
    const img=new Image();
    let timer:ReturnType<typeof setTimeout>, frame=0;
    const tick=()=>{draw(ctx,img,id,move,frame++);show(true);if(frame<16)timer=setTimeout(tick,100);};
    img.onload=tick;img.src=src;
    return ()=>{img.onload=null;clearTimeout(timer);};
  },[src,id,move]);
  return <picture class="st-body" data-gesture={move}>
    {!ready && <img src={src} alt=""/>}
    <canvas hidden={!ready} ref={canvas} width={64} height={64} style={{width:'100%',imageRendering:'pixelated'}}/>
  </picture>;
}
