import {useState} from 'preact/hooks'
import {R} from '../game'
import type {GameState} from '../core/model'
import {cashFlow} from '../core/cash-flow'
import {checkIn,exam,intimacy,names,visit,follow} from '../core/manager-desk'
export function ManagerDesk({s,run}:{s:GameState;run:(fn:(s:GameState)=>unknown)=>void}){
 const [open,set]=useState(false)
 const d=s.desk,room=d?.room,e=exam(s),money=cashFlow(s,R)
 const due=Object.entries(d?.cases??{}).filter(([,c])=>!c.closed&&s.day>=c.day)
 const invite=s.members.find(m=>s.rel.mgr[m.id]?.story?.invite!==undefined)
 const alert=invite||s.members.some(m=>!!checkIn(s,m.id))||due.length||room?.result==='협상'
 return <><button type="button" style={{background:'#203447',color:'white',borderRadius:12,padding:'8px',fontSize:13,flexShrink:0}} onClick={()=>set(true)}>{alert?'● ':''}수첩</button>
 {open&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={()=>set(false)} class="manager-notes">
 <style>{'.manager-notes{margin:auto;width:min(92vw,490px);max-height:82dvh;overflow:auto;padding:20px;border:none;border-radius:18px;background:#f8f6ee;color:#203447;font:14px/1.65 sans-serif;text-align:left;white-space:normal}.manager-notes::backdrop{background:#12233999}.manager-notes section{display:block;position:static;padding:12px 0;border-bottom:1px solid #ccc}.manager-notes button{display:inline-block;background:#205b54;color:white;padding:7px 10px;font:inherit;margin:4px 4px 0 0;border-radius:9px}.manager-notes button:disabled{opacity:.45}.manager-notes b{font-weight:700}'}</style>
 <button style={{float:'right'}} onClick={()=>set(false)}>닫기</button>
 <b>매니저 수첩 · D{s.day+1}</b>
 <section>평가 예상 {Math.floor(e.avg*100)} / {e.target*100}<br/>{e.detail}<br/>
 {['기본기 평균 · 개인별 약점 확인','기본기 30% · 라이브 35% · 호흡 35%','기본기 35% · 라이브 20% · 호흡 15% · 무대 30%'][Math.min(2,s.opening?.step??0)]}
 <br/>라이브는 보컬과 무대, 호흡은 안무와 멤버 조합으로 올려요. 5주부터 체력 60 이하 또는 숙련 55 이상이면 성장이 느려져요.</section>
 <section>잔액 {s.company.balance.toLocaleString()}원 · 이번 주 남은 고정비 {money.fixed.toLocaleString()}원 · 예약 {money.booked.toLocaleString()}원<br/><b>주말 예상 {money.remaining.toLocaleString()}원</b>{money.remaining<0?' · 유료 일정 조정 필요':''}</section>
 {d?.review&&<section>보완 심사 · D{d.review.due+1} / {Math.floor(exam(s,d.review.step).avg*100)}점 · {exam(s,d.review.step).detail} · 통과 시 대표 신뢰 +3, 미달 −2</section>}
 {room&&<section>연습실 · {room.result??('D'+(room.day+1)+' 정산 '+(room.cut?'절약안 · 2차 지표 '+Math.round(room.base*100)+'점 유지':'2차 지표 목표 '+Math.round((room.base+.9)*100)+'점'))}
 {room.result==='협상'&&<div>성과 약속 미달 · 다음 28일 계약<br/><button onClick={()=>run(x=>follow(x,'room','share',R))}>공동 +12만 / 성장 −6%</button><button disabled={s.company.balance<240000} onClick={()=>run(x=>follow(x,'room','own',R))}>전용 −24만 / 성장 +10%</button></div>}</section>}
 {due.map(([id])=><section key={id}>{s.members.find(m=>m.id===id)?.name} · 불참 후 회복 확인<br/><button onClick={()=>run(x=>follow(x,id,'rest',R))}>휴식 +20</button><button disabled={s.company.balance<30000} onClick={()=>run(x=>follow(x,id,'coach',R))}>상담 −3만 · 체력 +12 신뢰 +2</button></section>)}
 <section><b>{d?.used===s.day?'오늘의 개인 일정 완료':'저녁 자유 시간 · 하루 한 번'}</b>{invite&&<div>{invite.name} 산책 약속 · D{(s.rel.mgr[invite.id]!.story!.invite??0)+1}까지</div>}</section>
 {s.members.map(m=>{
 const r=s.rel.mgr[m.id];if(!r)return null
 const h=r.story,l=intimacy(r),sj=m.name.includes('승재')
 const btn=(id:string,label:string)=><button onClick={()=>run(x=>visit(x,m.id,id,R))}>{label}</button>
 return <section key={m.id}><b>{m.name} · {names[l]}</b> · 교류 {h?.days.length??0}일<br/>호감 {Math.floor(r.chemi)} / 신뢰 {Math.floor(r.rapport)} / 경계 {Math.floor(r.guard)}
 {d?.used!==s.day&&<div>{h?.invite!==undefined?btn('walk','약속대로 산책'):<>
 {!h?.days.includes(s.day)&&btn('hi','안부 묻기')}
 {s.company.balance>=20000&&s.day-(h?.last??-8)>=7&&btn('meal','식사 −2만')}
 {l>=3&&!invite&&s.day-(h?.planDay??-8)>=7&&btn('ask','다음 평일 산책 약속')}
 {checkIn(s,m.id)&&btn('role',checkIn(s,m.id)+' · 면담')}
 {sj&&!h?.sj&&l>=2&&s.day>=14&&m.state.stamina<=40&&btn('listen','“더 남아도 돼요?” · 들어주기')}
 {h?.sj===1&&s.day>=(h.since??0)+2&&btn('rest',sj?'그날의 불안 · 함께 쉬기':'함께 쉬며 그날의 이야기 이어가기')}
 {h?.sj===2&&s.day>=(h.since??0)+4&&r.rapport>=50&&r.guard<=40&&<>{btn('private','개인 연습 노트')}{btn('team','동의를 받고 팀과 연습')}</>}
 </>}</div>}</section>})}
 {d?.log.map((v,i)=><div key={i}>{v}</div>)}
 </dialog>}</>
}
