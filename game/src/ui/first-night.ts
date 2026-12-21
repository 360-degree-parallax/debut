import { useLayoutEffect, useState } from 'preact/hooks';
import type { TutView } from '../core/tutscene';

// 본편 VN과 같은 저장 책갈피를 쓴다. page는 0부터, 화면의 count는 1부터 센다.
export function nightCount(v: TutView, mark?: { scene: string; page: number }) {
  const answer = v.choice?.options.find(o => o.id === v.choice?.picked);
  const start = answer ? v.lines.length + 1 : 1;
  const end = v.lines.length + (answer ? 1 + answer.lines.length : 0)
    + (v.choice && !answer ? 0 : v.after.length);
  if (!mark || mark.scene !== v.id || !Number.isSafeInteger(mark.page)) return start;
  return Math.max(start, Math.min(end, mark.page + 1));
}

export function nightFrame(v: TutView, count: number) {
  const answer = v.choice?.options.find(o => o.id === v.choice?.picked);
  const messages = [...v.lines, ...(answer ? [{ who: 'manager', name: '나', text: answer.label }, ...answer.lines] : []),
    ...(!v.choice || answer ? v.after : [])];
  const shown = messages.slice(0, count);
  const pending = messages[count];
  const incoming = !!pending?.who && pending.who !== 'system' && pending.who !== 'manager';
  const registered = shown.some(l => l.who === 'system' && l.text.includes('연락처에 추가'));
  const title = v.id === 'd1.group' ? v.chapter : registered ? '안준희' : '알 수 없는 번호';
  return { shown, title, answer, incoming, pending, last: !pending };
}

// 초대 전 멤버와 정정되기 전 연락처를 먼저 보여 주지 않는다.
export function firstNightContacts(frame: ReturnType<typeof nightFrame>): string[] {
  if(frame.title!=='안준희')return [];
  const received=new Set(['T20']);
  const contacts:Record<string,string>={'연락처 · 태건이형':'T02','연락처 · 도하형':'T03','연락처 · 승재형':'T01'};
  for(const line of frame.shown){
    const id=line.who==='T20'?contacts[line.text]:undefined;
    if(id)received.add(id);
  }
  return [...received];
}

// 한 문장씩 드러내되 긴 기다림을 피한다. 연락처 연달아 보내기와 삭제 개그는 짧은 호흡을 쓴다.
export function firstDmDelay(v: TutView, count: number, showTyping: boolean): number | null {
  if (v.id !== 'd1.dm') return null;
  const { pending, incoming, shown } = nightFrame(v, count);
  if (!pending) return null; // 유저 답장/단체 톡 열기는 자동 실행하지 않는다.
  const previous = shown.at(-1);
  const read = Math.min(180, (previous?.text.length ?? 0) * 5);
  if (!incoming) return pending.who === 'manager' ? 240 + read : 280 + read;
  if (!showTyping) return 180 + read;
  const brief = pending.text.startsWith('연락처 ·') || pending.text.length <= 5;
  return (brief ? 260 : 440) + Math.min(140, pending.text.length * 5) + read;
}

// 첫 주 LINK의 이미 도착한 대화와 이번에 읽을 대화를 분리한다.
// 진행 위치는 대화 객체에 연결하고, 저장된 선택이나 보상은 변경하지 않는다.
const readLines = new WeakMap<object,number>();
export function useLinkLines(owner:object|undefined, lines:string[], initial:number) {

  const [,refresh]=useState(0);
  const count=owner ? readLines.get(owner) ?? initial : lines.length;
  const more=count<lines.length;
  const next=()=>{
    if (!owner || !more || (readLines.get(owner) ?? 0) > count) return;
    readLines.set(owner,count+1);
    refresh(n=>n+1);
  };
  useLayoutEffect(()=>{if(owner)readLines.set(owner,count)},[owner,count]);
  // 금요일은 매니저가 메시지를 읽거나 보내는 버튼을 누른 순간 첫 줄을 표시한다.
  const beginPage=()=>{
    if(owner && !more)readLines.set(owner,count+1);
  };
  return {count,more,next,beginPage};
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
