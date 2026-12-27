import { RULES } from './config';
import { note } from './story-mark';
import type {GameState,TaskOrder,Grade} from './model';

export type Prep = {kind:'duo'|'solo'; day:number; show:string; cycle:number};
export type Air = Omit<Prep,'kind'> & {label:string};
export type EndingRecord = Omit<Prep,'kind'> & {kind:Prep['kind']|'keep'} & {prepared:number; ok:boolean; published?:string; filmBuzz?:string; aired?:'duo'|'single'; /** DEC-204 준희가 아닌 멤버가 잡힌 방송(준비 기록은 방송에 안 쓰임) */ who?:string; shot?:'first'|'single'|'duo'; buzz?:string};
export const prepName={duo:'준희·태건 엔딩 리허설',solo:'태건 개인 영상 촬영'};
export const sameAir=(a:Omit<Air,'label'>,b:Omit<Air,'label'>)=>a.day===b.day && a.cycle===b.cycle && a.show===b.show;
export function broadcasts(s:GameState):Air[]{
 const a=s.activity;
 if(!a||!a.sched||a.phase!=='live'||!s.members.some(m=>m.id==='T20'))return [];
 return Object.entries(a.sched).flatMap(([key,day])=>[day.am,day.pm].flatMap(item=>
  item?.show && ['act_live','act_prerec'].includes(item.task) && +key>=s.day
    ?[{day:+key,cycle:a.cycle,show:item.show,label:item.label}]:[]
 )).sort((x,y)=>x.day-y.day);
}
export function targets(s:GameState){
 const monday=s.day-s.day%7+(s.day%7>=5?7:0);
 return broadcasts(s).filter(x=>x.day>s.day && x.day>=monday && x.day<monday+7 &&
   !s.endingRecords?.some(y=>sameAir(x,y)));
}
export function matchesPrep(j:Pick<TaskOrder,'task'|'approach'|'members'|'ending'>){
 return j.ending?.kind==='duo'?j.task==='train_joint'&&j.approach==='free'&&j.members.join()==='T20,T02':
   j.ending?.kind==='solo'&&j.task==='train_solo'&&j.approach==='dance'&&j.members.join()==='T02';
}
export function prepBlock(s:GameState,j:Pick<TaskOrder,'task'|'approach'|'members'|'ending'>){
 const p=j.ending;
 if(!p)return '';
 if(!matchesPrep(j)||!targets(s).some(a=>sameAir(a,p)))return '방송 준비 기한이나 출연진이 바뀌었어요.';
 const fixed=s.activity?.sched[s.day];
 if(fixed?.rest||fixed?.am||fixed?.pm||s.day%7>=5)return '고정 일정이 있는 날은 준비할 수 없어요.';
 if(j.members.some(id=>!s.members.some(m=>m.id===id)))return '참여할 멤버가 없어요.';
 return '';
}
export function recordPrep(s:GameState,j:TaskOrder,grade:Grade){
 if(!j.ending||prepBlock(s,j))return;
 const ok=grade==='success'||grade==='great';
 (s.endingRecords??=[]).push({...j.ending,prepared:s.day,ok});
 note(s,RULES,'SHOW/ending',j.ending.kind,'pick');note(s,RULES,'SHOW/ending');
 return prepName[j.ending.kind]+(ok?j.ending.kind==='duo'?' 완료 · 방송 대기':' 완료 · PULSE 보관 중':' 미완료');
}
export function footage(s:GameState){
 return s.endingRecords?.filter(e=>e.kind==='solo'&&e.ok&&!e.published)??[];
}
export function markReference(s:GameState,id:string,line:number,air:Air){
 const notes=s.feed?.buzzNotes;
 const n=notes?.find(x=>x.id===id&&x.line===line);
 if(!n||n.stage===false||!targets(s).some(x=>sameAir(x,air)))return;
 const remove=n.air&&sameAir(n.air,air);
 for(const other of notes??[])if(other.air&&sameAir(other.air,air))delete other.air;
 if(!remove)n.air={...air};
}
