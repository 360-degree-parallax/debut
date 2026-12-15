import {useLayoutEffect,useRef,useState} from 'preact/hooks';

// A held pointer repeats dialogue only. The browser still emits click on release.
export function practiceHold(step:()=>void,onFirstRepeat?:()=>void){
  let pointer:number|undefined, timer:ReturnType<typeof setTimeout>|undefined;
  let suppress=false;
  function stop(){
    clearTimeout(timer);
    pointer=undefined;
  }
  function repeat(){
    if(!suppress)onFirstRepeat?.();
    suppress=true;
    timer=setTimeout(repeat,180);
    step();
  }
  return {
    start(id:number){
      stop();
      suppress=false;
      pointer=id;
      timer=setTimeout(repeat,350);
    },
    active:()=>pointer!==undefined,
    release(id:number){if(pointer===id)stop();},
    cancel(id?:number){
      if(pointer===undefined || (id!==undefined && id!==pointer))return;
      suppress=true;
      stop();
    },
    click(keyboard:boolean){
      if(!suppress || keyboard)step();
      suppress=false;
    }
  };
}

const hintKey='debut.practice.holdLearned';
const hintText='꾹 누르면 대사가 계속 넘어가요';
function needsHint(){
  try{return localStorage.getItem(hintKey)!=='1';}catch{return true;}
}

type Props={chat?:boolean;label:string;repeatable:boolean;next:()=>void;holding:{current:boolean}};
export function PracticeNext({chat,label,repeatable,next,holding}:Props){
  const [hint,setHint]=useState(()=>!chat && needsHint());
  const hintVisible=useRef(hint);
  const button=useRef<HTMLButtonElement>(null);
  const latest=useRef(next);
  latest.current=next;
  const state=useRef<ReturnType<typeof practiceHold>|null>(null);
  const hold=state.current??(state.current=practiceHold(()=>latest.current(),()=>{
    if(!hintVisible.current)return;
    hintVisible.current=false;
    setHint(false);
    try{localStorage.setItem(hintKey,'1');}catch{ /* Keep dismissal in memory. */ }
  }));
  useLayoutEffect(()=>{
    const el=button.current!;
    const cancel=()=>{hold.cancel();holding.current=false;};
    if(!repeatable)cancel();
    window.addEventListener('blur',cancel);
    document.addEventListener('visibilitychange',cancel);
    el.addEventListener('lostpointercapture',cancel);
    return ()=>{
      cancel();
      window.removeEventListener('blur',cancel);
      document.removeEventListener('visibilitychange',cancel);
      el.removeEventListener('lostpointercapture',cancel);
    };
  },[repeatable]);
  return <button ref={button} class={chat?"chat-opt night-next":"a2-next"} aria-label={label} aria-description={repeatable?hintText:undefined}
    onContextMenu={e=>e.preventDefault()}
    onPointerDown={e=>{
      if(!repeatable || !e.isPrimary || e.button!==0)return;
      e.currentTarget.setPointerCapture(e.pointerId);
      hold.start(e.pointerId);
      holding.current=true;
    }}
    onPointerMove={e=>{
      if(!hold.active())return;
      const b=e.currentTarget.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom){
        hold.cancel(e.pointerId);
        holding.current=hold.active();
      }
    }}
    onPointerCancel={e=>{hold.cancel(e.pointerId);holding.current=hold.active();}}
    onPointerUp={e=>{hold.release(e.pointerId);holding.current=hold.active();}}
    onClick={e=>hold.click(e.detail===0)}>
    {repeatable && hint && <span class="a2-hold-hint" aria-hidden="true">{hintText}</span>}
    {label}
    {chat && <small>{hintText}</small>}
  </button>;
}
