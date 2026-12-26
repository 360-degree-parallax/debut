import {epilogue} from '../src/core/life/legacy'
import {ensureFeed} from '../src/core/feed'
import {split} from '../src/core/life/center'
import {response} from '../src/core/life/partners'
import {copyOpen} from '../src/core/plan-compare'
import {draft} from '../src/core/studio'
import {fit} from '../src/core/life/aptitude'
import {safeDraft} from '../src/core/life/delegate'
import {it,expect} from 'vitest'
import {act,newStoryGame,R} from '../src/game'
import {book,val} from '../src/core/life/shared'
import {chooseLife,lifeNight,views} from '../src/core/life/index'
import {serialize,deserialize} from '../src/core/save'
function start(){
 const s=newStoryGame(7)
 act.nameCompany(s,'온결');act.prologue(s,'한결','f','nerve')
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false)
 s.day=29;s.phase='night';return s
}

it('위임과 수동 복귀',()=>{
 const s=start(), b=book(s),m=s.members[0]!
 expect(chooseLife(s,m.id,'auto',R)).toBe(true)
 expect(chooseLife(s,m.id,'auto',R)).toBe(false)
 expect(deserialize(serialize(s)).teamOps?.numbers.delegate).toBe(1)
 expect(chooseLife(s,m.id,'manual',R)).toBe(true)
 expect(val(b,'delegate')).toBe(0)
})
it('위험 원고와 사진은 위임하지 않는다',()=>{
 expect(safeDraft({risky:false})).toBe(true)
 expect(safeDraft({risky:true})).toBe(false)
 expect(safeDraft({risky:false},'photo')).toBe(false)
 expect(safeDraft({risky:false,topic:'word:2'})).toBe(false)
})

it('트레이너 관찰과 훈련 적성',()=>{
 const s=start(), b=book(s),m=s.members[0]!
 expect(fit(s,'T02','practice_group')).toBe(1)
 chooseLife(s,'T02','observe',R)
 expect(fit(s,'T02','practice_group')).toBe(1.08)
 expect(fit(s,'T02','train_solo')).toBe(1)
 expect(chooseLife(s,'T01','observe',R)).toBe(false)
})
it('이전 편성이 없어도 원본과 난수 보존',()=>{
 const s=start(),w=draft(s,R),before=serialize(s)
 expect(copyOpen(s,w,R)).toEqual({next:w,count:0})
 expect(serialize(s)).toBe(before)
})

it('경쟁과 갈등',()=>{
 const s=start(), b=book(s),m=s.members[0]!
 expect(response(70,15)).toBe('경쟁')
 expect(response(70,50)).toBe('중재')
 const row=views(s,m.id,R).find(x=>x.title==='멤버 사이')!
 expect(row.actions.length).toBe(3)
 expect(chooseLife(s,m.id,row.actions[0]!.id,R)).toBe(true)
})

it('파트와 센터',()=>{
 const s=start(), b=book(s),m=s.members[0]!
 for(const ids of [[m.id],s.members.slice(0,2).map(x=>x.id)])expect(split(s.members.map(x=>x.id),ids).reduce((a,x)=>a+x,0)).toBe(100)
 expect(chooseLife(s,m.id,'lead',R)).toBe(true)
 expect(chooseLife(s,m.id,'open',R)).toBe(false)
})

it('장기 약속과 비밀',()=>{
 const s=start(), b=book(s),m=s.members[0]!
 chooseLife(s,m.id,'promise',R);chooseLife(s,m.id,'move',R)
 expect(chooseLife(s,m.id,'move',R)).toBe(false)
 const t=deserialize(serialize(s));t.day+=5;lifeNight(t,R)
 const saved=serialize(t);lifeNight(t,R);expect(serialize(t)).toBe(saved)
 expect(t.teamOps?.numbers['miss'+m.id]).toBe(t.day)
})

it('위기 회복',()=>{
 const s=start(), b=book(s),m=s.members[0]!
 s.company.balance=0;expect(chooseLife(s,m.id,'work',R)).toBe(true)
 expect(s.company.balance).toBe(80000);s.day++;expect(chooseLife(s,m.id,'work',R)).toBe(false)
})

it('저녁과 독립 일정',()=>{
 const s=start(), b=book(s),m=s.members[0]!
 s.day=33;for(const x of s.members)x.state.stamina=90
 lifeNight(s,R);expect(b.journal.join()).toContain('카페')
 const prior=b.journal.length;lifeNight(s,R);expect(b.journal.length).toBe(prior)
})

it('개인 목표와 다음 선택',()=>{
 const s=start(), b=book(s),m=s.members[0]!
 for(const member of s.members)for(const path of [1,2]){
 const x=structuredClone(s);x.rel.mgr[member.id]!.rapport=80;x.members.forEach(z=>z.state.stamina=90)
 chooseLife(x,member.id,'hear',R);x.day+=3;chooseLife(x,member.id,'path'+path,R);x.day+=7
 expect(chooseLife(x,member.id,'finish',R)).toBe(true)
 expect(x.teamOps?.text['outcome'+member.id]).toContain(path===1?'개인':'팀')
 }
})

it('원본 게시물과 경쟁 대응',()=>{
 const s=start(), b=book(s),m=s.members[0]!
 expect(chooseLife(s,m.id,'cover',R)).toBe(false)
 const fs=ensureFeed(s,R)
 fs.posts.unshift({id:'original',author:m.id,at:1,text:'첫 무대',kind:'official',photo:null,likes:3,comments:0,signal:null,lines:[]})
 expect(chooseLife(s,m.id,'cover',R)).toBe(true);s.day++
 expect(chooseLife(s,m.id,'cover',R)).toBe(false)
})

it('정보와 위험 단서',()=>{
 const s=start(), b=book(s),m=s.members[0]!
 s.rel.mgr[m.id]!.rapport=10;expect(chooseLife(s,m.id,'interview',R)).toBe(false)
 expect(chooseLife(s,m.id,'coach',R)).toBe(true);expect(b.text['tip'+m.id]).toBeTruthy()
})

it('전문 분야와 개인 자금',()=>{
 const s=start(), b=book(s),m=s.members[0]!
 const cash=s.company.balance;s.day=34;lifeNight(s,R);lifeNight(s,R)
 expect(val(b,'wallet')).toBe(50000);chooseLife(s,m.id,'vacation',R)
 expect(val(b,'wallet')).toBe(30000);expect(s.company.balance).toBe(cash)
})

it('활동 주기 목표',()=>{
 const s=start(), b=book(s),m=s.members[0]!
 expect(chooseLife(s,m.id,'milestone',R)).toBe(false)
 s.company.debutDay=1
 s.activity={...s.activity!,ranks:[],cycle:2};s.group.fandom=15
 expect(chooseLife(s,m.id,'milestone',R)).toBe(true);s.day++
 expect(chooseLife(s,m.id,'milestone',R)).toBe(false)
 s.activity.cycle=3;s.company.balance=300000
 expect(chooseLife(s,m.id,'milestone',R)).toBe(true);expect(s.company.balance).toBe(0)
})

it('기념일과 사진 기록',()=>{
 const s=start(), b=book(s),m=s.members[0]!
 s.day=99;s.seen=undefined;s.lights=undefined;lifeNight(s,R)
 expect(b.text['anniv입사 100일']).not.toContain('사진')
 expect(b.text['anniv입사 100일']).toContain('함께')
})

it('그룹과 개인 결산',()=>{
 const s=start(), b=book(s),m=s.members[0]!
 const result=epilogue(s)
 b.text['outcome'+m.id]='개인 프로젝트';expect(epilogue(s)[0]).toBe(result[0])
 expect(epilogue(s)[1]).not.toBe(result[1])
 b.numbers.wallet=100;b.numbers['due'+m.id]=100
 expect(start().teamOps?.numbers.wallet).toBeUndefined()
 expect(start().teamOps?.numbers['due'+m.id]).toBeUndefined()
})
