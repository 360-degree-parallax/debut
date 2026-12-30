import {withJosa} from '../../text/josa'
import {remember} from './memo'
import {type Feature, type State, type Book, change, gains, note, val, week, once, selected, type Action} from './shared'
export const feature:Feature={title:'개인 약속',night(s,b,R){
 for(const m of s.members){
 const id=m.id,k='due'+id
 // LINK에서 잡은 약속: 만날 시간을 묻는 LINK가 아직 못 갔으면 어긴 것으로 보지 않고 하루씩 미룬다. 끝내 못 가면 약속을 조용히 푼다
 if(b.numbers[k]!==undefined&&s.day>=val(b,k)&&b.numbers['byLink'+id]&&b.numbers['askDue'+id]!==b.numbers[k]){
 const slid=val(b,'slid'+id)+1
 if(slid>R.worldAsk.when.wait){delete b.numbers[k];delete b.numbers['slid'+id];delete b.numbers['byLink'+id]}
 else{b.numbers[k]=s.day+1;b.numbers['slid'+id]=slid}
 }
 else if(b.numbers[k]!==undefined&&s.day>=val(b,k)){
 delete b.numbers['slid'+id];delete b.numbers['byLink'+id]
 delete b.numbers[k];b.numbers['miss'+id]=s.day;remember(s,b,id,'broken')
 change(s,R,'broken'+id,gains(id,R.worldAsk.effects.broken))
 note(s,b,withJosa(m.name,'과/와')+'의 약속을 놓쳤다.')
 }
 const recall='recall'+id
 if(b.numbers[recall]!==undefined&&s.day>=val(b,recall)){
 delete b.numbers[recall]
 if(b.text['secret'+id]==='비공개'){remember(s,b,id,'secret')
 change(s,R,'confidential'+id,gains(id,R.worldAsk.effects.secret))}
 note(s,b,withJosa(m.name,'이/가')+' 지난번에 시간을 내 줘서 고마웠다고 전했다.')
 }
 }
},view(s,b,m,R){
 const id=m.id,k='due'+id,delay='delay'+id,kept='kept'+id
 const due=b.numbers[k]
 const actions:Action[]=[]
 if(due===undefined&&b.numbers['recall'+id]===undefined)actions.push({id:'promise',label:'사흘 안에 따로 만나기',run(){
 b.numbers[k]=s.day+3;delete b.numbers[delay];delete b.numbers['slid'+id];delete b.numbers['byLink'+id];note(s,b,withJosa(m.name,'과/와')+' 약속을 잡았다.')
 }})
 if(due!==undefined&&s.day<=due){
 if(!b.numbers[delay]&&s.day<due)actions.push({id:'move',label:'이틀 미루기',run(){b.numbers[k]=due+2;b.numbers[delay]=1}})
 actions.push({id:'keep',label:'만나서 고민 듣기',personal:true,run(){
 delete b.numbers[k];b.numbers[kept]=val(b,kept)+1;b.numbers['recall'+id]=s.day+14;b.text['secret'+id]='비공개';remember(s,b,id,'kept')
 change(s,R,'keep'+id,gains(id,R.worldAsk.effects.keep));note(s,b,withJosa(m.name,'과/와')+' 약속을 지켰다.')
 }})
 }
 if(b.text['secret'+id]==='비공개')actions.push({id:'disclose',label:'동의 없이 보고하기 · 신뢰 하락',run(){
 b.text['secret'+id]='공유됨';delete b.numbers['recall'+id];remember(s,b,id,'leak')
 change(s,R,'disclose'+id,gains(id,R.worldAsk.effects.leak))
 note(s,b,'비밀을 지키지 못했다.')
 }})
 return {detail:m.name+' · 함께한 날 '+(s.rel.mgr[id]?.sharedDays??0)+'일 · 이행 '+val(b,kept)+'회'+(due===undefined?'':' · D'+(due+1)+'까지')+' · '+(b.text['secret'+id]??'기록 없음'),actions}
}}
/** 옛 저장에서 기다리던 약속은 LINK로 시간을 물은 뒤에만 어긴 것으로 본다(저장 41 → 42) */
export function keepOldPromises(s:State){
 const n=s.teamOps?.numbers
 if(n)for(const k of Object.keys(n))if(/^dueT\d+$/.test(k)&&n[k]!==undefined)n['byLink'+k.slice(3)]=1
}
