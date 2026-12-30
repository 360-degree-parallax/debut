import type { GameState } from './model';
import type { Rules } from './config';
import { skillLevel } from './manager';
import { anniversary } from './group-level';
import { hashStr } from './rng';

export const prefix = 'e.cFour';
type Meal = {
  key: string; day: number; orders: number; applicants: number; late: number;
  choices: string[]; price: number; refunds?: Record<string,number>; crew?: number;
};
export type Ad = {
  month:number; extra:boolean; shoot:number; fee:number; partnerFee:number;
  signed?:number; status:'pending'|'solo'|'duo'|'lost'|'declined'; response?:number;
};
export interface FourStories {
  shows?: number[];
  meal?: Meal;
  ad?: Ad;
}
const state = (s:GameState):FourStories => s.four ??= {};
const cast = (s:GameState,...ids:string[]) => ids.every(id=>s.members.some(m=>m.id===id));
const seen = (s:GameState,k:string) => s.story?.seen[prefix+k] !== undefined;
const draw = (s:GameState,key:string) => hashStr((s.activity?.seed ?? 0)+':four:'+key) % 100;

// NHF의 주간 활동 여부를 같은 주에 고정한다. 실제 음방 출연이 있어야 만난다.
export function sharedShow(s:GameState,show:string) {
  const n=s.activity?.nova;
  if(!show || !n || s.day<n.debut || !['신동혁','염재오','채이든'].every(x=>n.members.includes(x))) return;
  const week=Math.floor((s.day-n.debut)/7);
  if(week>=4 && draw(s,'nhf:'+week)>=55) return;
  const list=state(s).shows ??= [];
  if(list.at(-1)!==s.day) list.push(s.day);
  if(list.length>8) list.shift();
}

// 운동대회 신청을 받을 때 팀 팬 수로 최초 신청과 마감 후 대기 인원을 한 번 산정한다.
export function orderMeals(s:GameState,key:string,day:number,coreFans:number) {
  if(seen(s,'Meal') || !cast(s,'T01','T02','T03','T20')) return;
  const orders=80, applicants=Math.min(orders,6+Math.ceil(coreFans/100));
  const choices:string[]=[];
  if(applicants*2<=orders) choices.push('a');
  if(draw(s,key+'neighbor')<85) choices.push('b');
  if(draw(s,key+'late')<85) choices.push('c');
  const late=Math.min(orders-applicants,Math.floor(draw(s,key+'count')/12));
  state(s).meal={key,day,orders,applicants,choices,late,price:12000};
}

export function fourReady(s:GameState,R:Rules,id:string) {
  const debut=s.company.debutDay;
  if(debut==null || s.day<debut) return false;
  const k=id.slice(prefix.length), d=s.four, ad=d?.ad, meal=d?.meal;
  const read=s.story?.seen ?? {};
  const choice=(scene:string,c:string)=>read[prefix+scene+'#main='+c];
  if(k==='Album') {
    const date=anniversary(s,R)!;
    return s.day>=date-1 && s.day<=date;
  }
  if(k.startsWith('Dance')) {
    const show=d?.shows?.at(-1);
    if(show!==s.day) return false;
    if(k==='Dance') return true;
    const c=k[5]!, day=choice('Dance',c);
    if(day===undefined) return false;
    return k.endsWith('1') ? show===day : show>day && seen(s,'Dance'+c+'1');
  }
  if(k.startsWith('Meal') && meal) {
    const e=s.life?.sports.find(x=>x.key===meal.key);
    if(!e?.members.includes('T20')) return false;
    if(k==='Meal') return s.day===meal.day-1 && e.status==='picked' && meal.applicants>6 &&
      meal.applicants<meal.orders && meal.choices.length>=2;
    const c=k[4]!;
    return s.day>=meal.day && e.status==='done' && choice('Meal',c)!==undefined &&
      k.endsWith(c==='c' && !meal.late?'2':'1');
  }
  if(!ad || !k.startsWith('Ad')) return false;
  switch(k){
    case 'Ad': return ad.status==='pending' && s.day<ad.shoot;
    case 'Ada1': return ad.status==='solo' && s.day>ad.response! && s.day<ad.shoot;
    case 'Adb1': return ad.status==='duo' && s.day>=ad.shoot-1;
    case 'Adb2': return ad.status==='lost' && !!s.studio?.receipts.some(x=>x.task==='field_shoot' && x.day===s.day && x.day>ad.response!);
    case 'Adc1': return ad.status==='declined' && s.day>=ad.response!+2;
    default: return false;
  }
}

export function fourChoice(s:GameState,R:Rules,id:string,c:string) {
  const d=s.four;
  if(!d) return;
  if(id===prefix+'Meal' && d.meal){
    const m=d.meal, surplus=m.orders-m.applicants;
    m.crew=c==='b'?0:surplus-(c==='a'?m.applicants:m.late);
    if(c==='b'){
      const each=surplus*(m.price-1500)/4;
      m.refunds=Object.fromEntries(['T01','T02','T03','T20'].map(x=>[x,each]));
      s.log.push({day:s.day,minute:s.minute,eventId:id,text:'도시락 '+surplus+'개 인계 · 사비 환급 1인 '+each.toLocaleString('ko-KR')+'원'});
    }
  }
  const ad=d.ad;
  if(id===prefix+'Ad' && ad?.status==='pending'){
    ad.response=s.day;
    const ok=ad.partnerFee>0 && draw(s,'deal:'+ad.month)<35+skillLevel(s,'negotiate',R)*15;
    ad.status=c==='c'?'declined':c==='a'?'solo':ok?'duo':'lost';
  }
}

function count(n:number) {
  return ['','열','스물','서른','마흔','쉰','예순','일흔','여든'][Math.floor(n/10)]!+
    ['','한','두','세','네','다섯','여섯','일곱','여덟','아홉'][n%10]!;
}
export function fourText(s:GameState,text:string) {
  const m=s.four?.meal;
  return !m || !text.includes('〔') ? text : text.replaceAll('〔신청〕',count(m.applicants)).replaceAll('〔잔여〕',count(m.orders-m.applicants));
}
