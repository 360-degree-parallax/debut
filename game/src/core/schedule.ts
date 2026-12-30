import data from '../../config/schedule.json';
import type {GameState,SlotId,TaskOrder} from './model';
import type {TaskDef,Approach} from './tasks';
import type {Effects} from './effects';

type Rule={name:string;slots:string;best:string;variant?:boolean;hint?:string;arity?:0|1|2;skill?:string;limit?:number;success?:Effects;fail?:Effects;always?:Effects};
export const schedule:Record<string,Rule>=data as Record<string,Rule>;
export const periods:SlotId[]=['am','pm','eve'];
export const allowed=(id:string,h:SlotId)=>{
  const code=schedule[id]?.slots;
  if(!code)return true;
  if(id==='care_leave'||id==='concert_door'||code.includes('/'))return code.split('/').some(x=>x.startsWith(String(periods.indexOf(h)+1)));
  return code.includes(String(periods.indexOf(h)+1));
};
export const span=(id:string)=>id==='care_leave'?3:id==='concert_door'||schedule[id]?.slots.includes('/')?2:1;
export const additions:TaskDef[]=Object.entries(schedule).flatMap(([id,c])=>{
  if(!c.skill)return [];
  const {name,skill}=c;
  const approaches:Approach[]=(id==='slot_extra'?['vocal','dance','rap'] as const:['standard'] as const).map(k=>({
    id:k,label:k==='standard'?name:({vocal:'보컬',dance:'댄스',rap:'랩'})[k],
    mod:id==='slot_live'?-5:0,always:c.always,...(k==='standard'?{}:{grow:k})
  }));
  return [{id,name,area:'일정',minutes:120,arity:c.arity!,skill:skill==='-'||skill==='fixed'?'coach':skill,
    apt:skill==='press'?'talk':skill==='route'?'nerve':'head',nocheck:skill==='-'||skill==='fixed',
    approaches,success:c.success!,fail:c.fail!,text:{success:name+' 완료',great:name+' 완료',fail:name+' 아쉬운 결과',botch:name+' 아쉬운 결과'}}];
});
export type Ledger={history:{day:number;task:string;who:string[];good:boolean}[];stock:Record<string,number>;fatigue:Record<string,number>;day:number};
const personal=['slot_sleep','slot_walk'];
type Picked=Pick<TaskOrder,'task'|'members'|'approach'|'shortform'>;
export function blocked(s:GameState,j:Picked,before:Picked[]=[],day=s.day){
  const id=j.task,c=schedule[id],who=j.members[0],m=s.members.find(x=>x.id===who);
  const hist=s.schedule?.history??[],stock=s.schedule?.stock??{};
  const same=(a:string,ids:string[])=>id===a&&(!personal.includes(id)||ids[0]===who);
  const count=hist.filter(x=>Math.floor(x.day/7)===Math.floor(day/7)&&same(x.task,x.who)).length+before.filter(x=>same(x.task,x.members)).length;
  if(c?.limit&&count>=c.limit)return '이번 주 횟수를 다 썼어요.';
  const has=(...ids:string[])=>before.some(x=>ids.includes(x.task))||hist.some(x=>x.day===day&&ids.includes(x.task));
  for(const family of [['pr_fan','slot_live','slot_hello'],['care_dinner','slot_snack'],['care_talk','slot_talk'],['fan_meeting','concert_door'],['slot_sleep','slot_snack']])
    if(family.includes(id)&&has(...family))return '오늘은 한 가지만 고를 수 있어요.';
  if(['slot_sound','slot_listen'].includes(id)&&!s.memberWorks?.works.some(w=>['seed','meet','work','done'].includes(w.stage)))return '작업 중인 곡이 필요해요.';
  if(id==='slot_photo'&&!s.hand?.cards.some(x=>x.kind==='chance'&&x.expires>=day)&&!s.activity?.sched[day])return '공개 일정이 필요해요.';
  if(id==='slot_sleep'&&(!m||m.state.stamina>35))return '체력 35 이하일 때 가능해요.';
  if(id==='slot_meal'&&(!m||m.state.stamina>50))return '체력 50 이하일 때 가능해요.';
  if(id==='slot_check'&&!s.members.some(x=>x.state.stamina<50||x.state.mental<50))return '오늘은 모두 무리 없어요.';
  if(id==='slot_talk'&&(!m||m.state.mental>50))return '고민 신호가 없어요.';
  if(id==='slot_extra'&&(!before.some(x=>(x.task==='song_rehearsal'&&x.members.includes(who!)||x.task==='act_showcase_rehearsal'&&(!x.members.length||x.members.includes(who!))))||before.some(x=>x.task==='train_solo'&&x.members.includes(who!))))return '낮 리허설 참여자만 가능해요. 개인 연습과 겹칠 수 없어요.';
  if(id==='slot_edit'&&!stock.clip)return '미공개 촬영분이 필요해요.';
  if(id==='slot_letter'&&!stock.mail&&!has('slot_sign','fan_meeting','act_fansign'))return '읽을 팬레터가 없어요.';
  if(id==='slot_sign'&&s.activity?.sched[day]?.pm?.task==='act_fansign')return '같은 날 고정 팬사인회가 있어요.';
  if(id==='slot_audition'&&(stock.offer??-1)>=day)return '개인 제안이 이미 있어요.';
  if(id==='slot_demo'&&(stock.demo??0)>=2&&!has('prod_session'))return '데모를 먼저 녹음해 주세요.';
  if(id==='slot_sign'&&!s.calendar?.comebacks.some(x=>Math.floor(Number(x)/7)===Math.floor(day/7)))return '발매 주에 열 수 있어요.';
  if(['slot_local','slot_radio','slot_dance'].includes(id)&&!s.hand?.cards.some(x=>x.kind==='chance'&&x.expires>=day)&&!(id==='slot_dance'&&(stock.contact??-1)>=day))return '유효한 섭외 제안이 필요해요.';
  return '';
}
export function bonus(s:GameState,j:Picked){
  const p=s.schedule?.stock??{};
  if(j.task==='train_solo'&&j.approach==='vocal'&&p['warm'+j.members[0]]===s.day)return 6;
  if(['field_shoot','ad_small'].includes(j.task)&&(p.fit??-1)>=s.day)return 7;
  if(j.task==='prod_session'&&p.demo===2)return 8;
  return 0;
}
export function settle(s:GameState,j:Picked,good:boolean,def:TaskDef):{extra:Effects;note?:string}{
  const id=j.task,who=j.members[0]!,day=s.day;
  const l:Ledger=s.schedule??={history:[],stock:{},fatigue:{},day};
  if(l.day!==day){l.day=day;l.fatigue={};l.history=l.history.filter(x=>x.day>=day-7)}
  const p=l.stock,extra:Effects={};
  l.history.push({day,task:id,who:j.members,good});
  let note:string|undefined;
  switch(id){
    case 'slot_warm':p['warm'+who]=day;break;
    case 'train_solo':if(j.approach==='vocal')delete p['warm'+who];break;
    case 'slot_check':{const a=[...s.members].sort((a,b)=>a.state.stamina-b.state.stamina)[0];if(a)note=a.name+' · 체력 '+Math.round(a.state.stamina)+' · '+(a.state.stamina<30?'오후':'저녁')+' 휴식 권장';break}
    case 'slot_fit':p.fit=day+1;break;
    case 'slot_route':p.route=day;break;
    case 'slot_sound':p['sound'+who]=day;break;
    case 'prod_session':
      if(!good&&p['sound'+who]===day){extra['m.stamina']=5;extra['m.motivation']=1}
      delete p['sound'+who];if(p.demo===2)p.demo=0;break;
    case 'slot_dance':delete p.contact;if(good)p.contact=day+7;break;
    case 'slot_listen':note=good?'첫 후렴 반응이 좋다. 다음 리허설에서 동선을 맞춰 보자.':'첫 절의 호흡이 불안하다. 리허설에서 다시 맞춰 보자.';p.listen=good?1:2;break;
    case 'song_rehearsal':if(p.listen){note=p.listen===1?'후렴 동선 점검':'첫 절 호흡 점검';delete p.listen}break;
    case 'slot_audition':if(good){p.offer=(Math.floor(day/7)+2)*7-1;p['audition'+who]=p.offer;note='다음 주 개인 일정 제안 도착 예정'}break;
    case 'field_escort':if(p.offer&&day>p.offer-7&&p['audition'+who]===p.offer&&p.offer>=day){delete p['audition'+who];delete p.offer}break;
    case 'act_fansign':case 'slot_sign':case 'fan_meeting':if(p.mailWeek!==Math.floor(day/7)){p.mail=Math.min(2,(p.mail??0)+1);p.mailWeek=Math.floor(day/7)}break;
    case 'train_variety':
      // 네 명이 같은 숏폼을 촬영해도 편집할 원본은 하루 한 편만 생긴다.
      if(j.shortform&&good&&p.clipDay!==day){p.clip=Math.min(2,(p.clip??0)+1);p.clipDay=day}
      break;
    case 'field_shoot':if(good)p.clip=Math.min(2,(p.clip??0)+1);delete p.fit;break;
    case 'ad_small':delete p.fit;break;
    case 'slot_edit':p.clip=Math.max(0,(p.clip??0)-1);break;
    case 'slot_letter':p.mail=Math.max(0,(p.mail??0)-1);break;
    case 'slot_review':p.review=day;break;
    case 'ext_fee':if(!good&&p.review===day)extra['co.balance']=100000;delete p.review;break;
    case 'slot_live':case 'slot_extra':l.fatigue[who]=id==='slot_live'?3:4;break;
    case 'slot_demo':if(good)p.demo=(p.demo??0)+1;note='데모 조각 '+(p.demo??0)+'/2';break;
    case 'slot_talk':note='오늘은 해결책보다 충분히 쉬고 싶어 한다.';break;
  }
  if(p.route===day&&/^(field_|slot_local|slot_radio|slot_sign|fan_meeting|concert_door|overseas_offer)/.test(id)){
    const k=j.members.length?'m.stamina':'all.stamina';
    extra[k]=Math.min(3,Math.max(0,-((good?def.success:def.fail)[k]??def.approaches[0]?.always?.[k]??0)));delete p.route;
  }
  return {extra,note};
}

/** 선택 대화만 쉬고, 기한이 있는 답변과 필수 서사는 계속 받는다. */
export const sleeping=(s:GameState,id:string)=>s.phase==='night'&&!!s.schedule?.history.some(x=>x.day===s.day&&x.task==='slot_sleep'&&x.who.includes(id));
