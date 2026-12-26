// 첫 팀 개인 이야기(P1-02). 관심사 → 고민 → 첫 작품 → 갈등 → 개입 → 결과 → 데뷔 뒤 회상. 한 저녁에 한 장씩.
// 기존 저장: story 0~3과 outcome(첫 작품)은 그대로 읽고, 3에서 갈등으로 이어진다.
import script from '../../../data/world-story.json'
import type {Rules} from '../config'
import {type Feature,type State,type Book,change,note,val,selected,type Action} from './shared'
import type {Delta} from '../events'
type Lines=readonly string[]
interface Path{choose:Lines;finish:Lines;clash:{link:Lines;scene:Lines};help:{link:Lines;scene:Lines;options:readonly {label:string;scene:Lines}[]};result:readonly Lines[];recall:Lines}
interface Story{later:Lines;hear:{link:Lines;scene:Lines};choose:{link:Lines};finishLink:Lines;resultLink:Lines;recallLink:Lines;paths:readonly Path[]}
export interface WorldStoryRules{
 /** 장마다 열리는 가장 이른 날(회상은 데뷔 뒤 날 수) · 앞 장을 본 뒤 기다리는 날 · 연락 주간 상한과 다시 묻는 간격 */
 days:number[];gaps:number[];link:{perWeek:number;again:number}
}
export const CHAPTERS=['관심사','고민','첫 작품','갈등','개입','결과','회상'] as const
const goals:Record<string,[string,string,string]>={
 T01:['후렴을 혼자 불러 보고 싶어요.','라이브 독창','화음 편곡'],
 T02:['제가 만든 동작을 무대에 올려 보고 싶어요.','안무 제작','댄스 브레이크'],
 T03:['카메라 앞에서 제가 직접 장면을 짜 보고 싶어요.','영상 연출','화보 기획'],
 T20:['제 얘기를 가사로 써도 될까요?','작사','랩 합동 무대']
}
export const story=(id:string)=>(script.members as unknown as Record<string,Story|undefined>)[id]
export const step=(b:Book,id:string)=>val(b,'story'+id)
export const pathOf=(b:Book,id:string)=>b.text['story'+id]===goals[id]?.[2]?1:0
/** 다음 장이 열리는 날. 데뷔를 기다리면 undefined */
export function opensAt(s:State,b:Book,id:string,R:Rules):number|undefined{
 const n=step(b,id),W=R.worldStory,next=b.numbers['nextstory'+id]??0
 if(n>=CHAPTERS.length)return
 if(n<6)return Math.max(W.days[n]!,next)
 return s.company.debutDay==null?undefined:Math.max(s.company.debutDay+W.days[6]!,next)
}
export const ready=(s:State,b:Book,id:string,R:Rules)=>{const at=opensAt(s,b,id,R);return !!goals[id]&&!!s.rel.mgr[id]&&at!==undefined&&s.day>=at}
/** 이번 장에서 고를 수 있는 것(운영 창과 LINK 공통) */
export function storyChoices(s:State,b:Book,id:string,R:Rules):{id:string;label:string}[]{
 if(!ready(s,b,id,R))return []
 const g=goals[id]!,p=story(id)!.paths[pathOf(b,id)]!
 switch(step(b,id)){
  case 0:return [{id:'hear',label:'목표를 들어 본다'}]
  case 1:return [1,2].map(n=>({id:'path'+n,label:g[n]+' 제안'}))
  case 2:return [{id:'finish',label:'준비한 결과를 본다'}]
  case 3:return [{id:'clash',label:'무슨 일인지 들어 본다'}]
  case 4:return p.help.options.map((o,i)=>({id:'help'+(i+1),label:o.label}))
  case 5:return [{id:'result',label:'무대를 함께 본다'}]
  default:return [{id:'recall',label:'그때 이야기를 한다'}]
 }
}
/** 마지막으로 본 장면. 저장에는 단계와 선택만 남기고 글은 원고에서 읽는다. */
export function lastScene(b:Book,id:string):Lines{
 const n=step(b,id),t=story(id)
 if(!t||!n)return []
 const p=t.paths[pathOf(b,id)]!,h=Math.max(0,val(b,'help'+id)-1)
 return n===1?t.hear.scene:n===2?p.choose:n===3?p.finish:n===4?p.clash.scene:n===5?[...p.help.scene,'나: '+p.help.options[h]!.label,...p.help.options[h]!.scene]:n===6?p.result[h]!:p.recall
}
const refuse=(s:State,id:string)=>s.rel.mgr[id]!.rapport<30||selected(s,id)!.state.stamina<45
export const pathBlocked=(s:State,id:string,key:string)=>key==='path2'&&refuse(s,id)
function play(s:State,b:Book,id:string,key:string,R:Rules){
 const m=selected(s,id)!,g=goals[id]!,k='story'+id,n=step(b,id),solo=b.text[k]!==g[2]
 if(pathBlocked(s,id,key)){note(s,b,m.name+' · 아직 그 방향은 부담스러워요. 다음에 다시 얘기해요.');return}
 const deltas:Delta[]=[],state=(stat:'stamina'|'mental'|'motivation',by:number)=>deltas.push({kind:'state',member:id,stat,by})
 const mgr=(axis:'chemi'|'rapport'|'guard',by:number)=>deltas.push({kind:'mgr',member:id,axis,by})
 const skill=()=>deltas.push({kind:'skill',member:id,skill:solo?'stage':'comm',by:1})
 let line=''
 if(key==='hear')line=g[0]
 else if(key==='path1'||key==='path2'){b.text[k]=g[key==='path1'?1:2]!;line=b.text[k]+' 준비 시작'}
 else if(key==='finish'){b.text['outcome'+id]=b.text[k]+(solo?' 첫 개인 작품 완성':' 팀 프로젝트 공개');line=b.text['outcome'+id]!;skill()}
 else if(key==='clash'){line=b.text[k]+' · 생각처럼 되지 않는 일이 생겼다.';state('mental',-4)}
 else if(key==='help1'||key==='help2'){
  b.numbers['help'+id]=key==='help1'?1:2;line=b.text[k]+' · 어떻게 할지 같이 정했다.'
  if(key==='help1'){mgr('rapport',3);mgr('guard',-3);state('mental',4)}else{state('motivation',8);state('mental',4);state('stamina',-4)}
 }else if(key==='result'){b.text['final'+id]=b.text[k]+(solo?' 무대를 끝까지 해냈다.':' 무대를 다 같이 완성했다.');line=b.text['final'+id]!;skill();state('motivation',5)}
 else {line=b.text[k]+' 때를 함께 떠올렸다.';mgr('chemi',2);state('motivation',4)}
 b.numbers[k]=n+1;b.numbers['nextstory'+id]=s.day+(R.worldStory.gaps[n+1]??0)
 if(deltas.length)change(s,R,k,deltas)
 note(s,b,m.name+' · '+line)
}
export const prose=(lines:Lines)=>lines.map(x=>x.replace(/^(\S+): /,'$1　')).join('\n')
export const feature:Feature={title:'개인 목표',view(s,b,m,R){
 const id=m.id,g=goals[id]
 if(!g||!s.rel.mgr[id])return {detail:'다음 면담을 기다립니다.',actions:[]}
 const n=step(b,id),at=opensAt(s,b,id,R),scene=prose(lastScene(b,id))
 const head=m.name+' · '+(n?(b.text['final'+id]??b.text['outcome'+id]??b.text['story'+id]??g[0]):g[0])+'\n'+
  (n>=CHAPTERS.length?'이야기를 모두 나눴어요.':(n+1)+'/'+CHAPTERS.length+' '+CHAPTERS[n]+' · '+(at===undefined?'데뷔한 뒤에 이어집니다.':s.day>=at?'지금 이야기할 수 있어요.':'D'+(at+1)+'부터 이어집니다.'))
 const actions:Action[]=storyChoices(s,b,id,R).map(o=>({...o,personal:true,run:()=>play(s,b,id,o.id,R)}))
 const now=n===4&&actions.length?'\n\n'+prose(story(id)!.paths[pathOf(b,id)]!.help.scene):''
 return {detail:head+(scene?'\n\n'+scene:'')+now,actions}
}}
