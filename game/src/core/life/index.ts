import {feature as legacy} from './legacy'
import {feature as memory} from './memory'
import {feature as seasons} from './seasons'
import {feature as career} from './career'
import {feature as tips} from './tips'
import {feature as rival} from './rival'
import {feature as stories} from './stories'
import {feature as outing} from './outing'
import {feature as rescue} from './rescue'
import {feature as promise} from './promise'
import {feature as center} from './center'
import {feature as partners} from './partners'
import {feature as aptitude} from './aptitude'
import {feature as delegate} from './delegate'
import {book,share,type State,type Feature,type Book,selected} from './shared'
import type {Rules} from '../config'
// 부를 때 모은다. 기능 파일과 게임 코드가 서로 불러와서, 먼저 읽힌 파일에 따라 목록에 빈 자리가 생길 수 있다
export const features=():Feature[]=>[
 delegate,
 aptitude,
 partners,
 center,
 promise,
 rescue,
 outing,
 stories,
 rival,
 tips,
 career,
 seasons,
 memory,
 legacy,
 // features
]
export function lifeNight(s:State,R:Rules){
 if(s.opening?.flow!=='fixed4'||!s.members.length)return
 const b=book(s)
 if(b.numbers.closed===s.day)return
 b.numbers.closed=s.day
 for(const f of features())f.night?.(s,b,R)
}
export function views(s:State,id:string,R:Rules){
 const m=selected(s,id)
 const b:Book=s.teamOps??{numbers:{},text:{},journal:[]}
 return m?features().map(f=>({title:f.title,...f.view(s,b,m,R)})):[]
}
export function chooseLife(s:State,id:string,key:string,R:Rules){
 return s.phase==='night'&&runLife(s,id,key,R)
}
/** 밤이 아닌 때도 쓰는 같은 처리(주말에 같이 가기). 하루 한 번 제한과 효과는 여기 하나뿐이다. */
export function runLife(s:State,id:string,key:string,R:Rules){
 if(s.opening?.flow!=='fixed4'||!selected(s,id))return false
 const b=book(s)
 const a=views(s,id,R).flatMap(v=>v.actions).find(x=>x.id===key)
 if(!a||a.personal&&b.personal===s.day)return false
 a.run()
 if(a.personal){
  b.personal=s.day
  const rel=s.rel.mgr[id]
  // 거절당한 제안(path2)과 못 만난 방문은 함께한 날로 세지 않는다
  if(rel&&(key!=='path2'||b.numbers['story'+id]===2)&&(key!=='visit'||b.text['visitDays'+id]?.split(',').at(-1)===String(s.day))&&['visit','keep','hear','path1','path2','finish','clash','help1','help2','result','recall'].includes(key)){
   share(s,id)
   if(key==='keep')rel.promisesKept=(rel.promisesKept??0)+1
   if(key==='finish')rel.personalGoal=true
  }
 }
 return true
}
