// 실패한 일이 멤버에게 남는 부담과 회복(#511 recovery.ts에서 개인 기억만 옮김). 화면 · 브라우저 API를 쓰지 않는다.
// 무대 · 연습 · 둘이 연습의 실패가 그 멤버의 기억으로 남고, 쉬기 · 면담 · 개인 연습으로 준비되면 다음 성공 때 풀린다. 값은 config/recovery.json, 글은 data/team-care.json.
import rules from '../../config/recovery.json';
import text from '../../data/team-care.json';
import type {GameState,Member} from './model';
import type {TaskResult} from './tasks';
import {render} from '../text/josa';

const T=text.recovery;
export type Domain='stage'|'practice'|'conflict';
export type Style='quiet'|'practice'|'talk';
/** source = 실패한 그 사건 id(GameEvent.id) */
export interface Trace{day:number;source:string;until:number;style:Style;partner?:string;ready:boolean}
export function domain(task:string):Domain|undefined{
  if(['act_live','act_showcase','act_prerec'].includes(task))return 'stage';
  if(task==='train_joint')return 'conflict';
  if(['train_solo','train_variety','train_team4','train_drill','train_open'].includes(task))return 'practice';
}
export function reaction(m:Member):Style{
  const {swing,talk,grit}=m.temper;
  return m.state.mental<rules.mental||swing>Math.max(talk,grit)?'quiet':grit>talk?'practice':'talk';
}
export function active(m:Member,d:Domain,day:number):Trace|undefined{
  const x=m.recovery?.[d];
  return x&&x.until>=day?x:undefined;
}
/** 성공 가능성에 더할 값(%p). 부담이 남은 멤버는 빼고 준비된 멤버는 더해 평균 낸다 */
export function adjustment(s:GameState,task:string,ids:readonly string[]):number{
  const d=domain(task);
  if(!d)return 0;
  const people=s.members.filter(m=>d==='stage'||ids.includes(m.id));
  const sum=people.reduce((n,m)=>{
    const b=active(m,d,s.day);
    return !b||b.partner&&!ids.includes(b.partner)?n:n+(b.ready?rules.ready:-rules.pressure);
  },0);
  return sum/Math.max(1,people.length);
}
/** 단체 무대가 어긋났을 때 먼저 챙길 멤버: 멘탈이 가장 낮은 사람 */
export const stageMember=(s:GameState):Member|undefined=>[...s.members].sort((a,b)=>a.state.mental-b.state.mental||a.skills.stage-b.skills.stage)[0];
// 주간표의 둘이 연습은 각자 판정한다. 대실패일 때만 두 사람의 마찰로 기록한다.
export function incidentOrder(r:TaskResult):{task:string;members:string[]}{
  const {task,members,duoSync}=r.order;
  if(task==='train_solo'&&duoSync&&!duoSync.video&&r.roll.grade==='botch')return {task:'train_joint',members:[...members,duoSync.with]};
  return {task,members};
}
const say=(line:string,m:Member)=>render(line,{이름:m.name})??line;
/** 끝난 업무 하나를 기억에 반영하고 결과에 붙일 줄을 돌려준다 */
export function recoveryStep(s:GameState,r:TaskResult):string[]{
  const {task,members}=incidentOrder(r),d=domain(task),duo=r.order.duoSync;
  const paired=task==='train_solo'&&duo&&!duo.video?duo.with:undefined;
  const bad=r.roll.grade==='botch'||r.roll.grade==='fail',out:string[]=[];
  const actors=d==='stage'?[stageMember(s)?.id]:members;
  for(const m of s.members){
    if(bad){
      if(!d||!actors.includes(m.id))continue;
      const style=reaction(m),partner=d==='conflict'?members.find(id=>id!==m.id):undefined;
      (m.recovery??={})[d]={day:s.day,source:r.event.id,until:s.day+rules.days,style,ready:false,...(partner?{partner}:{})};
      const want=style==='quiet'?T.want.rest:style==='talk'?T.want.talk:d==='practice'?T.want.same:T.want.solo;
      out.push(say(T.burden[d],m)+' '+want);
      continue;
    }
    for(const kind of ['stage','practice','conflict'] as const){
      const b=active(m,kind,s.day);
      if(!b)continue;
      const pair=!b.partner||members.includes(b.partner),involved=members.includes(m.id);
      const over=()=>{delete m.recovery![kind];out.push(say(T.over[kind],m));};
      if(kind==='conflict'&&paired&&b.partner===paired&&involved){if(b.day<s.day)over();continue}
      if(kind===d&&(involved||d==='stage')&&pair){over();continue}
      const support=b.style==='quiet'?task==='rest_dorm'||involved&&(task==='rest_one'||task==='care_leave'):
        involved&&(b.style==='talk'?task==='care_talk':task==='train_solo'&&!paired);
      const linked=r.order.card&&s.followups?.list.some(f=>f.sourceEventId===b.source&&f.card===r.order.card);
      if(!b.ready&&(support||linked||task==='rel_mediate'&&kind==='conflict'&&involved&&pair)){
        b.ready=true;b.until=s.day+rules.days;out.push(say(T.ready,m));
      }
    }
  }
  return out;
}
