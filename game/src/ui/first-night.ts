import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { TutView } from '../core/tutscene';

// 방을 오갈 때 읽은 줄을 유지하되 새 게임의 연락처로 넘어가지 않도록 한다.
export const nightProgress = new WeakMap<object, { scene: string; count: number }>();

export function nightFrame(v: TutView, count: number) {
  const answer = v.choice?.options.find(o => o.id === v.choice?.picked);
  const messages = [...v.lines, ...(answer ? [{ who: 'manager', name: '나', text: answer.label }, ...answer.lines] : []),
    ...(!v.choice || answer ? v.after : [])];
  const shown = messages.slice(0, count);
  const pending = messages[count];
  const incoming = !!pending?.who && pending.who !== 'system' && pending.who !== 'manager';
  const registered = shown.some(l => l.who === 'system' && l.text.includes('연락처에 추가'));
  const title = v.id === 'd1.group' ? v.chapter : registered ? '안준희' : '알 수 없는 번호';
  const delay = lineDelay(shown.at(-1)?.text ?? '');
  return { shown, title, answer, incoming, delay, last: !pending };
}

// 첫 주 LINK의 이미 도착한 대화와 이번에 읽을 대화를 분리한다.
// 진행 위치는 대화 객체에 연결하고, 저장된 선택이나 보상은 변경하지 않는다.
const readLines = new WeakMap<object,number>();
export const lineDelay = (text:string) => Math.min(2100,750+text.length*40);

export function useLinkLines(owner:object|undefined, lines:string[], initial:number, log:{current:HTMLElement|null}) {
  const holding=useRef(false);
  const [,refresh]=useState(0);
  const count=owner ? readLines.get(owner) ?? initial : lines.length;
  const more=count<lines.length;
  const next=()=>{
    if (!owner || !more || (readLines.get(owner) ?? 0) > count) return;
    readLines.set(owner,count+1);
    refresh(n=>n+1);
  };
  const delay=lineDelay(lines[count-1]??'');
  useLayoutEffect(()=>{
    if(!owner)return;
    readLines.set(owner,count);
    if(!more)return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule=()=>{
      clearTimeout(timer);
      if(!document.hidden)timer=setTimeout(()=>holding.current || !log.current?.getClientRects().length ? schedule() : next(),delay);
    };
    schedule();
    document.addEventListener('visibilitychange',schedule);
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',schedule);};
  },[owner,count,more,delay]);
  // 금요일은 매니저가 메시지를 읽거나 보내는 버튼을 누른 순간 첫 줄을 표시한다.
  const beginPage=()=>{
    if(owner && !more)readLines.set(owner,count+1);
  };
  return {count,more,next,holding,beginPage};
}

// 지문도 한 번에 하나씩 보이고, 사진에 딸린 선택지는 마지막 지문 뒤에 연다.
export function weekendLines(lines:readonly {text:string}[], notes:Map<number,string[]>) {
  const positions:number[]=[];
  const text:string[]=[];
  lines.forEach((line,i)=>{
    positions.push(text.length);
    text.push(line.text,...(notes.get(i)??[]));
  });
  return {text,positions};
}
