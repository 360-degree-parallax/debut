import {useLayoutEffect,useState} from 'preact/hooks';
import {createPortal} from 'preact/compat';

export function Spotlight({target,label}:{target:string;label:string}){
  const [box,setBox]=useState<DOMRect>();
  const [closed,close]=useState(false);
  useLayoutEffect(()=>{
    const el=document.querySelector<HTMLElement>(target);
    if(!el||closed)return;
    el.scrollIntoView({block:'nearest'});
    const update=()=>{
      const r=el.getBoundingClientRect();
      const prompt=el.matches('.a2-choices')?el.previousElementSibling?.getBoundingClientRect():null;
      const log=el.closest('.a2-log')?.getBoundingClientRect();
      if(!log)return setBox(r);
      const top=Math.max(prompt?.top??r.top,log.top);
      setBox(new DOMRect(log.left,top,log.width,Math.max(0,Math.min(log.bottom,r.bottom)-top)));
    };
    const observer=new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener('scroll',update,true);
    window.addEventListener('resize',update);
    update();
    return ()=>{
      observer.disconnect();
      window.removeEventListener('scroll',update,true);
      window.removeEventListener('resize',update);
    };
  },[target,closed]);
  if(!box?.height||!box.width||closed||box.bottom<0||box.top>innerHeight)return null;
  return createPortal(<div class="tutorial-focus" style={{left:box.left-3,top:box.top-3,width:box.width+6,height:box.height+6}}>
    <button class={box.top>80?'above':'below'} style={{left:Math.max(8,Math.min(innerWidth-252,box.left+box.width/2-122))-box.left+3}} onClick={()=>close(true)}>{label}　·　안내 닫기 ×</button>
  </div>,document.body);
}
