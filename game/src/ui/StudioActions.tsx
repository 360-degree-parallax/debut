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
export const fitting = {T01:'adjust', T02:'cuff', T03:'smooth', T20:'zip'} as const;
// 화면 왼쪽 인물이 오른쪽을 바라보도록 그림만 반전한다. 버튼과 이름은 제자리에 둔다.
export const dormPairs = [
  ['T01','T02','show','agree'],
  ['T01','T03','listen','beat'],
  ['T01','T20','doze','wake'],
  ['T02','T03','drink','cheers'],
  ['T02','T20','stretch','copy'],
  ['T03','T20','selfie','pose'],
] as const;
type Pair = typeof dormPairs[number];
type Gesture = typeof actions[Actor][number] | typeof fitting[Actor] | Pair[2] | Pair[3];

export function eligiblePairs(ids: string[]) {
  return dormPairs.filter(([a,b])=>ids.includes(a) && ids.includes(b));
}

export function useDormPair(ids: Actor[], paused: boolean, day: number) {
  const pool = ids.join(',');
  const [pair,setPair] = useState<Pair>();
  const cursor = useRef(day);
  useEffect(()=>{
    setPair(undefined);
    const choices=eligiblePairs(pool.split(','));
    if(paused || !choices.length)return;
    cursor.current=day;
    let timer:ReturnType<typeof setTimeout>;
    const start=()=>{
      if(document.hidden)return;
      setPair(choices[cursor.current++ % choices.length]);
      timer=setTimeout(()=>{
        setPair(undefined);
        timer=setTimeout(start,9000+Math.random()*5000);
      },duration);
    };
    const reset=()=>{
      clearTimeout(timer);
      setPair(undefined);
      if(!document.hidden)timer=setTimeout(start,1200);
    };
    reset();
    document.addEventListener('visibilitychange',reset);
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',reset);};
  },[pool,paused,day]);
  if(paused || !pair || !ids.includes(pair[0]) || !ids.includes(pair[1]))return;
  return (id:string)=>{
    if(id!==pair[0] && id!==pair[1])return;
    const other=id===pair[0]?pair[1]:pair[0];
    return {id,move:id===pair[0]?pair[2]:pair[3],mirror:ids.indexOf(id)<ids.indexOf(other)};
  };
}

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
    case 'adjust':left=[24,32];right=[39,34];dy=frame<8?-1:0;nod=1;break;
    case 'cuff':left=[28,40];right=[31+(frame<8?0:3),39];nod=2;break;
    case 'smooth':left=[27,34+Math.min(frame,9)];right=[38,left[1]];nod=1;break;
    case 'zip':right=[32,43-Math.min(11,frame)];left=[29,44];nod=frame<9?2:0;break;
    case 'show':left=[14,34];dx=-2;break;
    case 'agree':nod=frame>5 && frame<10?3:0;dx=-3;break;
    case 'beat':left=[18,34+wave];right=[40,38-wave];nod=Math.sign(wave);break;
    case 'wake':left=[14,29+wave];dx=-3;break;
    case 'cheers':right=[27,34];left=[16,30];dx=-2;break;
    case 'copy':left=[28,32];right=[41,31];dx=frame<6?0:wave;nod=-1;break;
    case 'pose':left=[22,27];dx=-4;nod=frame<9?1:-1;break;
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
  if(move==='agree'||move==='beat'){
    const y=12+wave;
    line([7,y],[7,y+6],2,'#ffc580');box(3,y+5,4,3,'#ffc580');box(7,y,4,2,'#ffc580');
  }
  if(move==='cheers'){
    const [x,y]=handL;
    box(x-3,y-9,7,9,ink);box(x-2,y-8,5,6,'#b7eeed');box(x-2,y-6,5,2,'#5b869e');
  }
  if(move==='pose'){
    line([21,26],[19,22],3,ink);line([23,26],[25,22],3,ink);
    line([21,26],[19,22],1,skin);line([23,26],[25,22],1,skin);
  }
  if(move==='zip')box(handR[0],handR[1]+2,2,3,'#cdc3de');
  if(move==='adjust')box(handL[0]-2,handL[1]-1,4,5,'#554566');
  if(move==='cuff')box(handR[0]-1,handR[1]+1,2,3,'#e1d8e7');
  if(move==='edit'||move==='selfie'||move==='show'){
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
export function StudioAction({id,move,mirror=false}:{id:Actor;move:Gesture;mirror?:boolean}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const src=portraitUrl(bodyStillPath(id));
  const [ready,show]=useState(false);
  useEffect(()=>{
    const ctx=canvas.current?.getContext('2d');
    if(!ctx)return;
    ctx.setTransform(mirror?-1:1,0,0,1,mirror?64:0,0);
    ctx.imageSmoothingEnabled=false;
    const img=new Image();
    let timer:ReturnType<typeof setTimeout>, frame=0;
    const tick=()=>{draw(ctx,img,id,move,frame++);show(true);if(frame<16)timer=setTimeout(tick,100);};
    img.onload=tick;img.src=src;
    return ()=>{img.onload=null;clearTimeout(timer);};
  },[src,id,move,mirror]);
  return <picture class="st-body" data-gesture={move}>
    {!ready && <img src={src} alt=""/>}
    <canvas hidden={!ready} ref={canvas} width={64} height={64} style={{width:'100%',imageRendering:'pixelated'}}/>
  </picture>;
}
