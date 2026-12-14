import type { GameState } from '../core/model';

export type LogRow = {at:number; text:string; who?:string; task?:string; kind?:string};

// 자동 진행은 연습 대본이 있는 날에만 읽기 화면과 보조를 맞춘다.
export function hasPracticeScript(s: GameState) {
  const w=s.studio;
  if (!w || w.started!==s.day || !s.running) return false;
  const c=w.checkIn?.day===s.day ? w.checkIn : undefined;
  if (c?.cameraRow!==undefined) return w.jobs.length-s.queue.length-1 <= c.cameraRow;
  return !!c?.practiceV2 || (s.day===1 && s.firstWeek08?.day2==='training');
}

export function readingMs(text:string) {
  return Math.min(6500, Math.max(1800, 800 + Array.from(text.trim()).length * 90));
}

// 게임 시각이 같은 여러 문장도 한 번에 한 줄만 연다. 선택지와 보낸 답변은 즉시 표시.
export function readingPage(lines:LogRow[], minute:number, offset:number, enabled:boolean) {
  const due=lines.filter(l=>l.at<=minute).sort((a,b)=>a.at-b.at);
  const first=due.findIndex(l=>l.at===minute && !l.kind);
  const shown=enabled && first>=0 ? due.slice(0,first+offset+1) : due;
  const nextAt=lines.reduce((n,l)=>l.at>minute?Math.min(n,l.at):n,Infinity);
  return {shown,more:shown.length<due.length,nextAt};
}

// 한 판에서 화면이 사라지면 자동 진행도 멈춘다. 돌아왔을 때 지난 시간을 몰아서 넘기지 않는다.
const readers=new WeakMap<GameState,(minutes:number)=>number>();
export function bindReader(s:GameState, read:(minutes:number)=>number) {
  readers.set(s,read);
  return ()=>{ if (readers.get(s)===read) readers.delete(s); };
}
export function readableMinutes(s:GameState, minutes:number) {
  if (!hasPracticeScript(s)) return minutes;
  return readers.get(s)?.(minutes) ?? 0;
}
