// 저녁에 저절로 생기는 만남. 일정을 잡거나 사람을 고르지 않아도 멤버 한 명과 마주치고, 비주얼노벨 장면으로 열린다.
// 장면 · 효과 · 하루 한 번 제한은 찾아간 만남(place.ts → chooseLife 「visit」)과 같은 길이라 두 번 들어가지 않는다.
// 주간표의 저녁 일정(산책 · 고민 듣기)으로 이미 만난 날과 다른 만남이 있던 날에는 생기지 않는다. 난수를 쓰지 않는다.
import {RULES,type Rules} from '../config'
import {book,selected,share,val,week,type State} from './shared'
import {chooseLife} from './index'
import {isAskThread} from './ask'
import {isInviteThread,lastShared,metAlready} from './invite'
import {visitDays} from './outing'
import {pickEvent,sceneNow,visitOption} from './place'

/** 만난 지 며칠이 지나야 하나 · 한 주에 몇 번까지 */
export interface DropRules{gap:number;perWeek:number}
/** 사람과 보낸 저녁으로 세는 주간표 일정 */
const MEET_TASKS=['slot_walk','slot_talk']

/** 오늘 저녁 마주칠 멤버. 오래 못 본 사람이 먼저다. */
export function dropMember(s:State,R:Rules):string|undefined{
 const b=s.teamOps,W=R.worldPlace.drop
 if(s.phase!=='night'||b?.personal===s.day||b?.numbers.dropDay===s.day||b?.invite)return
 if(b&&val(b,'dropWeek')===week(s)&&val(b,'dropCount')>=W.perWeek)return
 if(s.chat?.threads.some(t=>t.status==='wait'&&(isAskThread(t)||isInviteThread(t))))return
 if(s.members.some(m=>s.day-lastShared(s,m.id)<W.gap))return
 return s.members.map((m,i)=>({id:m.id,last:lastShared(s,m.id),i:(i+s.day)%s.members.length}))
  .filter(({id})=>{const o=visitOption(s,id,R);return !!o?.rate&&!!pickEvent(s,book(s),id,o.place,R)})
  .sort((x,y)=>x.last-y.last||x.i-y.i)[0]?.id
}
export function startDrop(s:State,R:Rules):boolean{
 const id=dropMember(s,R)
 if(!id||!chooseLife(s,id,'visit',R))return false
 const b=book(s),n=val(b,'dropWeek')===week(s)?val(b,'dropCount'):0
 Object.assign(b.numbers,{dropDay:s.day,dropWeek:week(s),dropCount:n+1})
 b.text.dropWho=id
 return true
}
/** 지금 열려 있는 만남. 다시 불러와도 같은 자리에서 이어진다. */
export function dropScene(s:State,R:Rules=RULES){
 const b=s.teamOps,id=b?.text.dropWho
 if(!b||!id||s.phase!=='night'||b.numbers.dropDay!==s.day||b.numbers.dropEnd===s.day||!selected(s,id))return
 const v=sceneNow(s,b,id)
 const got={...R.worldPlace.effects[v?.place??''],...(v?.pick===1?R.worldPlace.ask:v?.pick===2?R.worldPlace.talk:{})}
 return v&&{id,place:v.place,rel:Object.keys(got) as ('chemi'|'rapport'|'guard')[],lines:v.scene.scene,picked:v.pick===1?v.scene:v.pick===2?v.talk:undefined,
  choices:[{id:'placeAsk',label:v.scene.label},{id:'placeTalk',label:v.talk.label}]}
}
export const answerDrop=(s:State,R:Rules,choice:string)=>{const v=dropScene(s,R);return !!v&&!v.picked&&chooseLife(s,v.id,choice,R)}
export function endDrop(s:State){if(!dropScene(s)?.picked)return false;book(s).numbers.dropEnd=s.day;return true}

/** 저녁 일정으로 멤버와 시간을 보냈으면 그날의 만남으로 한 번 센다(효과는 일정 쪽에서 이미 들어갔다). */
export function countEvening(s:State,R:Rules,task:string,who:readonly string[]){
 const id=who[0]
 if(!id||!MEET_TASKS.includes(task)||s.opening?.flow!=='fixed4'||!selected(s,id))return
 const b=book(s)
 if(b.personal===s.day)return
 b.personal=s.day
 b.text['visitDays'+id]=[...visitDays(s,id,R),s.day].join(',')
 metAlready(s,id);share(s,id)
}
