import {useCallback,useEffect,useRef,useState} from 'preact/hooks';
/** 화면 안의 실제 크기(게임 안쪽 px). 크기가 바뀌면 다시 잰다.
 *  다른 화면에 다녀오면 칸이 새로 생기므로 그때마다 새 칸을 잡는다. 가려진 동안의 0은 받지 않는다 */
export function useBox<T extends HTMLElement>(){
  const [box,setBox]=useState<{w:number;h:number}|null>(null),stop=useRef<()=>void>(undefined);
  const ref=useCallback((el:T|null)=>{
    stop.current?.();stop.current=undefined;
    if(!el)return;
    const read=()=>{const w=el.clientWidth,h=el.clientHeight;if(w&&h)setBox(b=>b?.w===w&&b.h===h?b:{w,h})};
    read();
    const o=new ResizeObserver(read);
    o.observe(el);stop.current=()=>o.disconnect();
  },[]);
  useEffect(()=>()=>stop.current?.(),[]);
  return {ref,box};
}
