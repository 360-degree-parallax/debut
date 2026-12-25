import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import { tutScene, type TutView } from '../core/tutscene';

// 단체방 이름. 8일째에 이어 읽을 때는 장면 제목(chapter)이 주차 이름으로 바뀌므로 원문에서 읽는다.
const GROUP_ROOM = tutScene('d1.group')!.chapter!;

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
  const title = v.id === 'd1.group' ? GROUP_ROOM : registered ? '안준희' : '알 수 없는 번호';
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

export type Said={who:string;text:string};
export const spoken=(l:Said)=>!!l.who&&l.who!=='system'&&l.who!=='manager';
/** 다음 줄이 나올 때까지 기다리는 시간(DEC-354). 앞말을 읽는 시간 + 다음 말을 쓰는 시간. LINK의 모든 대화가 같은 빠르기를 쓴다. */
export function lineDelay(previous:Said|undefined, next:Said, showTyping=true): number {
  const read = Math.min(520, (previous?.text.length ?? 0) * 16);
  if (!next.who || next.who === 'system') return 850 + read; // 지문 · 알림
  if (next.who === 'manager') return 750 + read;
  if (!showTyping) return 650 + read;
  // 연락처를 연달아 보내는 대목과 짧은 대답은 조금 빠르게
  const brief = next.text.startsWith('연락처 ·') || next.text.length <= 5;
  return (brief ? 620 : 850) + Math.min(520, next.text.length * 18) + read;
}
// 첫 개인톡과 단체톡 초대. 유저 답장과 마지막 버튼은 자동 실행하지 않는다.
export function firstDmDelay(v: TutView, count: number, showTyping: boolean): number | null {
  const { pending, shown } = nightFrame(v, count);
  return pending ? lineDelay(shown.at(-1), pending, showTyping) : null;
}
/** 화면이 보이는 동안만 ms 뒤에 한 번 실행한다. ms가 null이면 멈춤. key가 바뀌면 다시 잰다. */
export function useAuto(ms:number|null, run:()=>void, key:unknown) {
  useEffect(() => {
    if (ms === null) return;
    let timer:number|undefined;
    const arm = () => {
      window.clearTimeout(timer);
      if (!document.hidden) timer=window.setTimeout(run,ms);
    };
    arm();
    document.addEventListener('visibilitychange',arm);
    return () => {window.clearTimeout(timer);document.removeEventListener('visibilitychange',arm)};
  }, [key, ms]);
}

// 첫 주 LINK의 이미 도착한 대화와 이번에 읽을 대화를 분리한다.
// 진행 위치는 대화 객체에 연결하고, 저장된 선택이나 보상은 변경하지 않는다.
const readLines = new WeakMap<object,number>();
export function useLinkLines(owner:object|undefined, lines:readonly Said[], initial:number, active=true) {

  const [,refresh]=useState(0);
  const count=owner ? readLines.get(owner) ?? initial : lines.length;
  const more=count<lines.length;
  const next=()=>{
    if (!owner || !more || (readLines.get(owner) ?? 0) > count) return;
    readLines.set(owner,count+1);
    refresh(n=>n+1);
  };
  useLayoutEffect(()=>{if(owner)readLines.set(owner,count)},[owner,count]);
  useAuto(active&&more ? lineDelay(lines[count-1],lines[count]!) : null, next, count);
  // 금요일은 매니저가 메시지를 읽거나 보내는 버튼을 누른 순간 첫 줄을 표시한다.
  const beginPage=()=>{
    if(owner && !more)readLines.set(owner,count+1);
  };
  return {count,more,next,beginPage,incoming:more&&spoken(lines[count]!)};
}

// 지문도 한 번에 하나씩 보이고, 사진에 딸린 선택지는 마지막 지문 뒤에 연다.
export function weekendLines(lines:readonly {from?:string;text:string}[], notes:Map<number,string[]>) {
  const positions:number[]=[];
  const text:Said[]=[];
  lines.forEach((line,i)=>{
    positions.push(text.length);
    text.push({who:line.from??'',text:line.text},...(notes.get(i)??[]).map(text=>({who:'',text})));
  });
  return {text,positions};
}
