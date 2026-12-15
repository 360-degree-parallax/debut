import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='../05-validation/week-audit/'
const seeds=JSON.parse(readFileSync(dir+'seeds.json'))
assert.equal(seeds.length,48)
// Automatic 06/18 credit. One day's cap, empty opening, immediate spend when online.
function days(n,cap,away=[]){
  let bank=0
  for(let half=0;half<200;half++){
    bank=Math.min(cap,bank+cap/2)
    if(away.includes(half))continue
    n-=bank
    bank=0
    if(n<=0)return 1+Math.floor(half/2)
  }
  throw Error('unfinished')
}
for(const [n,cap] of [[280,20],[107,8]]){
  for(const k of [1,2])console.log(n,cap*k,[[],[0],[0,1],[0,1,2,3]].map(a=>days(n,cap*k,a)))
}
const rows=[]
for(const s of seeds){
  assert(s.debut!=null&&s.day===s.debut+672)
  const retry=(s.debut-83)/7
  assert(Number.isInteger(retry))
  const bonus=30*s.wins
  assert(s.wins<=s.ranks)
  for(const [name,base,n,cap,min] of [
    ['혼합',280,280+retry*2,20,720+4*retry],
    ['주간',107,Math.ceil((s.day-7)/7),8,720*(107+retry)/107]
  ]){
    const xp=n*100+bonus
    const lv=Math.min(30,1+Math.floor(29*xp/(base*102)))
    rows.push([s.seed,name,n,days(n,cap),days(n,cap*2),min.toFixed(1),xp,lv,s.balance,
      (s.rapport.reduce((a,b)=>a+b,0)/s.rapport.length).toFixed(2),s.day,lv===30?'표준':'축소',
      s.counts.reduce((a,b)=>a+b,0),s.optional.join('·'),s.miss])
  }
}
const header='시드|안|턴|무료 일|패스 일|분 추정|XP 가정|Lv|잔고 원|평균 rapport|2주년 경계 day|무대 가정|12주 정지¹|연습 후보 주²|자연 약속 누락'
writeFileSync(dir+'balance.md','# 48시드 대조표\n\n[조건과 계산법](README.md) · ¹ 양쪽 공통 정책 정지. ² 첫 주 1회 가정 포함, 정책 정지와 별도. 자연 약속 발생 0건.\n\n|'+header+'|\n|'+'---|'.repeat(header.split('|').length)+'\n'+rows.map(r=>'|'+r.join('|')+'|').join('\n')+'\n')
for(const name of ['혼합','주간']){
  const a=rows.filter(r=>r[1]===name)
  console.log(name,a.filter(r=>r[7]===30).length,a.filter(r=>r[2]>280||r[2]===111).map(r=>r[0]),[...new Set(a.map(r=>r[7]))])
}
// A shared 0..100 scale removes the different weight each win has at 107 and 280.
for(const pct of [0,0.02,0.03]){
  const reached=seeds.filter(s=>1+0.30*s.wins/96>=1+pct)
  console.log('normalized threshold',pct,'Lv30',reached.length)
}
