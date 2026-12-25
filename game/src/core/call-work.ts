import type {GameState} from './model';
import type {PostRow} from './post';
import type {ChatCall} from './chat-model';

export const scriptId='lk:l01:c';
export const questionId='call:l01:question';
export const earlyAnswer={id:'goggles',label:'고글은 내가 챙겨 갈게.'};
export interface QuestionWork {
  at:number;
  prop:boolean;
  plan:'prop'|'draft'|'sent'|'first'|'relay'|'declined';
  sentDay?:number;
  rehearsed?:number;
}
export const question=(s:GameState)=>s.link?.ev.l01?.question;
export function onPause(c:ChatCall){
  return c.script===scriptId && c.status==='live' && c.cursor===2;
}
export function startQuestion(at:number,id:string):QuestionWork{
  return {at,prop:id===earlyAnswer.id,plan:id==='1'?'draft':id==='2'?'relay':'prop'};
}
export const sameCallDay = (w:QuestionWork, day:number) => day === Math.floor(w.at/1440);
export function planOf(s:GameState,w:QuestionWork){
  if(w.plan==='sent' && s.day>w.sentDay!)return sameCallDay(w,w.sentDay!)?'first':'declined';
  return w.plan;
}
export function workLine(s:GameState,w:QuestionWork){
  const p=planOf(s,w);
  return {
    prop:'촬영 소품에 수영 고글 추가',
    draft:'작가에게 팀 소개 순서 변경 요청',
    sent:'소개 순서 변경 요청 발송 · 회신 대기',
    first:'작가 회신 도착 · 오프닝에서 단체 인사',
    declined:'소개 순서 변경 불가 · 현장 소개 결정',
    relay:'재연 직후 도하가 멤버 소개'
  }[p];
}
export function workAction(s:GameState,action:'draft'|'send'|'relay'){
  const w=question(s);
  if(!w||w.rehearsed!=null)return false;
  const plan=planOf(s,w);
  if(action==='draft'&&plan==='prop')w.plan='draft';
  else if(action==='send'&&plan==='draft'){w.plan='sent';w.sentDay=s.day;}
  else if(action==='relay'&&plan==='declined')w.plan='relay';
  else return false;
  return true;
}
export function rehearsal(s:GameState,task:string){
  const w=question(s);
  if(!w||w.rehearsed!=null||!['practice_group','train_team4'].includes(task)||!s.members.some(m=>m.id==='T03'))return;
  const plan=planOf(s,w);
  if(plan!=='relay'&&plan!=='first')return;
  w.plan=plan;w.rehearsed=s.day;
  return plan==='relay'?'재연 직후 도하가 옆 멤버에게 마이크 전달':'오프닝 단체 인사 합동 리허설';
}
export function questionRow(s:GameState):PostRow|undefined{
  const w=question(s);
  if(!w||w.plan==='prop'||(w.plan==='relay'&&w.sentDay==null))return;
  const p=planOf(s,w),need=p==='draft'||p==='declined';
  const at=w.sentDay==null?w.at:(w.sentDay+(p==='sent'?0:1))*1440;
  return {id:questionId,kind:'note',title:'촬영 질문지 · 팀 소개 순서',senderName:'방송 작가',senderKind:'outside',
    face:null,state:need?'need':p==='sent'?'info':'done',bucket:need?'need':'done',at,deadline:null,unread:false,summary:workLine(s,w),msgs:[]};
}
