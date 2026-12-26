import {type Feature, type State, type Book, change, note, val, week, once, selected, type Action} from './shared'
import {photos,shotName} from '../album'
import {gameYearDays} from '../calendar'
export const feature:Feature={title:'기념일',night(s,b,R){
 const days=s.company.debutDay==null?0:s.day-s.company.debutDay+1
 const anniversaries=[s.day===99?'입사 100일':'',days===100?'데뷔 100일':'',days>0&&days%gameYearDays(R)===0?'데뷔 '+days/gameYearDays(R)+'주년':'']
 for(const title of anniversaries.filter(Boolean)){
 const p=photos(s).find(p=>p.day<s.day&&p.day>=0)
 const line=title+(p?' · D'+(p.day+1)+' '+shotName(s,p)+' 사진을 꺼냈다. '+s.members.filter(m=>p.ids.includes(m.id)).map(m=>m.name).join(' '):' · 오늘까지 함께 일한 날을 세어 봤다.')
 b.text['anniv'+title]=line;note(s,b,line)
 }
},view(s,b){
 const memories=Object.entries(b.text).filter(([k])=>k.startsWith('anniv')).map(([,v])=>v)
 return {detail:memories.join('\n')||'입사 100일과 데뷔 기념일에 추억이 남습니다.',actions:[]}
}}
