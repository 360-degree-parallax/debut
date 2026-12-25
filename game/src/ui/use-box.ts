import {useLayoutEffect,useRef,useState} from 'preact/hooks';
/** 화면 안의 실제 크기(게임 안쪽 px). 크기가 바뀌면 다시 잰다 */
export function useBox<T extends HTMLElement>(){
  const ref=useRef<T>(null),[box,setBox]=useState<{w:number;h:number}|null>(null);
  useLayoutEffect(()=>{
    const el=ref.current;
    if(!el)return;
    const read=()=>setBox(b=>b?.w===el.clientWidth&&b.h===el.clientHeight?b:{w:el.clientWidth,h:el.clientHeight});
    read();
    const o=new ResizeObserver(read);
    o.observe(el);
    return ()=>o.disconnect();
  },[]);
  return {ref,box};
}
