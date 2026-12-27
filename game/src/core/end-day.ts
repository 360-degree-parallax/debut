// 「하루를 마칠까요?」 목록: 오늘 남은 일과, 그대로 두면 어떻게 되는지. 읽기만 한다(화면은 이 목록이 비면 바로 마침).
import { isPosterThread } from './poster-photo';
import TEXT from '../../data/home-a.json';
import {isUrgentLink,urgentHeld} from './urgent-link';
import type {GameState} from './model';
import {arrived} from './chat';
import {weekReview} from './week-review';
import {dueReviews} from './wordReview';
import {incidentDef} from './incidents';
import {storyWait} from './story-wait';

export interface EndDayItem {
  kind:'link'|'review'|'cards'|'incident';
  key:string; title:string; note:string;
  /** 행의 버튼 글(답장 · 검수). 없으면 오늘 여기서 할 수 있는 일이 없음 */
  action?:'답장'|'검수';
  /** 답장할 방 · 검수할 게시물 */
  target?:string;
  /** 넘길 수 없음: 처리해야 하루를 마칠 수 있다 */
  must?:boolean;
}
const name=(s:GameState,id:string)=>s.members.find(m=>m.id===id)?.name;

/** reviewRequired = 게시물 검수를 마쳐야 하루가 끝나는 판(본편). */
export function endDayItems(s:GameState,reviewRequired:boolean):EndDayItem[]{
  const out:EndDayItem[]=[];
  const waits=(s.chat?.threads??[]).filter(t=>t.status==='wait'&&t.kind!=='group'&&t.kind!=='call'&&!isPosterThread(t)&&!urgentHeld(t)&&arrived(s,t));
  const story=storyWait(s)?.room;
  const rooms=new Set(waits.map(t=>t.room));
  if(story)rooms.add(story);
  for(const room of rooms){
    const who=name(s,room);
    // 급한 톡만 남은 방: 멤버가 대신 정하지 않고 카드 기한까지 기다린다(DEC-227)
    const mine=waits.filter(t=>t.room===room), urgent=mine.every(isUrgentLink);
    const last=urgent&&mine.every(t=>(s.hand?.cards.find(c=>c.uid===t.vars?.card)?.expires??s.day)<=s.day);
    out.push({kind:'link',key:'link:'+room,title:'LINK 답장 대기 · '+(who??(room==='group'?'단톡':'업무 연락')),
      note:room===story?'답해야 하루를 마칠 수 있어요':urgent?(last?TEXT.urgent.endLast:TEXT.urgent.endLater):who?'그대로 두면 멤버가 스스로 결정해요':'답장을 기다리는 연락이에요',action:'답장',target:room,...(room===story?{must:true}:{})});
  }
  for(const t of dueReviews(s))out.push({kind:'review',key:t.uid,
    title:'PULSE 검수 · '+(name(s,t.member)??'멤버')+' 게시물'+(t.heldReview?' (보류 중)':''),
    note:reviewRequired?'검수해야 하루를 마칠 수 있어요':'그대로 두면 원문으로 공개돼요',
    action:'검수',target:t.uid,must:reviewRequired});
  const {cards}=weekReview(s);
  if(cards.length)out.push({kind:'cards',key:'cards',title:'사용하지 않은 카드 '+cards.length+'장',note:'오늘이 지나면 사라져요'});
  // 하루를 마치면 남은 사건은 모두 기본 답으로 정해진다(core/day.ts endDay)
  for(const i of s.incidents.filter(i=>i.status==='open')){
    const who=i.members[0]?name(s,i.members[0]):undefined;
    out.push({kind:'incident',key:i.uid,title:(incidentDef(i.id)?.title??'답변 요청')+(who?' · '+who:''),
      note:who?'그대로 두면 멤버가 알아서 정해요':'그대로 두면 알아서 정해져요'});
  }
  // 꼭 해야 하루를 마칠 수 있는 것이 맨 위
  return out.sort((a,b)=>+!!b.must-+!!a.must);
}
