// PULSE 공식 글로 하는 순위 대응(2026-12-27 사용자 채택 PULSE A+B). 효과와 조건은 rival.ts의 저녁 행동 그대로이고,
// 여기서는 그 행동과 그날의 공식 글을 한 번에 처리한다. 글 = data/world-rival.json post(초안).
import script from '../../../data/world-rival.json'
import type {Rules} from '../config'
import {officialLeft,officialPreview,postOfficial,timeOpen,type TimeId} from '../feed'
import {fixedRival} from '../rival'
import {render} from '../../text/josa'
import {given} from '../talk'
import {note} from '../story-mark'
import {chooseLife} from './index'
import {rivalOpen,type Move} from './nova'
import {rivalCost,rivalMoves} from './rival'
import type {State} from './shared'
export interface RivalReply{id:Move;name:string;text:string;effect:string}
/** 사진에 나온 멤버가 저녁을 함께 쓴다. 단체 사진이면 체력이 가장 많은 멤버 */
export const replyWho=(s:State,photo:string)=>s.members.find(m=>m.id===photo||photo.split(':').includes(m.id))??[...s.members].sort((a,b)=>b.state.stamina-a.state.stamina)[0]
/** 이번 주에 고를 수 있는 대응. 데뷔 전 · 낮 · 이미 고른 주는 빈 목록 */
export function rivalReplies(s:State,R:Rules,photo:string):{spent:boolean;list:RivalReply[]}{
 const who=replyWho(s,photo),fx=fixedRival(s,R)
 if(!who||!fx||!rivalOpen(s)||s.phase!=='night')return {spent:false,list:[]}
 const vars={라이벌:fx.name,그룹:s.group.name}
 return {spent:s.teamOps?.personal===s.day,list:rivalMoves(s,R).map(id=>({id,name:render(script.post[id].name,vars)??'',text:render(script.post[id].text,vars)??'',effect:rivalCost(s,R,id,given(who.name)).join(' · ').replace('이번 주 순위 점수','순위 점수')}))}
}
/** 공식 글을 올리고 그 대응을 적용한다. 하나라도 할 수 없으면 아무것도 바꾸지 않고 이유를 돌려준다. */
export function replyRival(s:State,R:Rules,photo:string,id:Move,time:TimeId):string|null{
 const {spent,list}=rivalReplies(s,R,photo),pick=list.find(x=>x.id===id),who=replyWho(s,photo)
 if(!pick||!who||spent)return '지금은 할 수 없는 대응'
 if(!officialLeft(s,R)||!timeOpen(s,R,time)||officialPreview(s,R,photo,'plain')===null)return '지금은 올릴 수 없는 글'
 const err=postOfficial(s,R,photo,'plain',time,pick.text)
 if(err)return err
 note(s,R,'PULSE/rival',id,'pick');note(s,R,'PULSE/rival')
 chooseLife(s,who.id,id,R)
 return null
}
