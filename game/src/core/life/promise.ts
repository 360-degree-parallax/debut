import {withJosa} from '../../text/josa'
import {remember} from './memo'
import {type Feature, type State, type Book, change, note, val, week, once, selected, type Action} from './shared'
export const feature:Feature={title:'개인 약속',night(s,b,R){
 for(const m of s.members){
 const id=m.id,k='due'+id
 if(b.numbers[k]!==undefined&&s.day>=val(b,k)){
 delete b.numbers[k];b.numbers['miss'+id]=s.day;remember(s,b,id,'broken')
 change(s,R,'broken'+id,[{kind:'mgr',member:id,axis:'rapport',by:-5}])
 note(s,b,withJosa(m.name,'과/와')+'의 약속을 놓쳤다.')
 }
 const recall='recall'+id
 if(b.numbers[recall]!==undefined&&s.day>=val(b,recall)){
 delete b.numbers[recall]
 if(b.text['secret'+id]==='비공개'){remember(s,b,id,'secret')
 change(s,R,'confidential'+id,[{kind:'mgr',member:id,axis:'rapport',by:2},{kind:'mgr',member:id,axis:'guard',by:-3}])}
 note(s,b,withJosa(m.name,'이/가')+' 지난번에 시간을 내 줘서 고마웠다고 전했다.')
 }
 }
},view(s,b,m,R){
 const id=m.id,k='due'+id,delay='delay'+id,kept='kept'+id
 const due=b.numbers[k]
 const actions:Action[]=[]
 if(due===undefined&&b.numbers['recall'+id]===undefined)actions.push({id:'promise',label:'사흘 안에 따로 만나기',run(){
 b.numbers[k]=s.day+3;delete b.numbers[delay];note(s,b,withJosa(m.name,'과/와')+' 약속을 잡았다.')
 }})
 if(due!==undefined&&s.day<=due){
 if(!b.numbers[delay]&&s.day<due)actions.push({id:'move',label:'이틀 미루기',run(){b.numbers[k]=due+2;b.numbers[delay]=1}})
 actions.push({id:'keep',label:'만나서 고민 듣기',personal:true,run(){
 delete b.numbers[k];b.numbers[kept]=val(b,kept)+1;b.numbers['recall'+id]=s.day+14;b.text['secret'+id]='비공개';remember(s,b,id,'kept')
 change(s,R,'keep'+id,[{kind:'mgr',member:id,axis:'rapport',by:4}]);note(s,b,withJosa(m.name,'과/와')+' 약속을 지켰다.')
 }})
 }
 if(b.text['secret'+id]==='비공개')actions.push({id:'disclose',label:'동의 없이 보고하기 · 신뢰 하락',run(){
 b.text['secret'+id]='공유됨';delete b.numbers['recall'+id];remember(s,b,id,'leak')
 change(s,R,'disclose'+id,[{kind:'mgr',member:id,axis:'rapport',by:-10},{kind:'mgr',member:id,axis:'guard',by:8}])
 note(s,b,'비밀을 지키지 못했다.')
 }})
 return {detail:m.name+' · 함께한 날 '+(s.rel.mgr[id]?.sharedDays??0)+'일 · 이행 '+val(b,kept)+'회'+(due===undefined?'':' · D'+(due+1)+'까지')+' · '+(b.text['secret'+id]??'기록 없음'),actions}
}}
