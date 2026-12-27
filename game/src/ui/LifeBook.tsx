import {riskLine} from '../core/life/bond'
import {preview} from '../core/life/rubric'
import {useState} from 'preact/hooks'
import {chooseLife,views} from '../core/life/index'
import type {GameState} from '../core/model'
import {R} from '../game'
export function LifeBook({s,run}:{s:GameState;run:(f:(x:GameState)=>unknown)=>void}){
 const [open,show]=useState(false),[who,pick]=useState(''),[tab,set]=useState(0)
 const id=s.members.find(m=>m.id===who)?.id??s.members[0]?.id
 if(!id||s.opening?.flow!=='fixed4')return null
 const all=open?views(s,id,R).filter(x=>!x.moved):[],v=all[tab]
 return <><button type="button" class="life-open" onClick={()=>show(true)}>운영</button>
 {open&&<dialog class="life-box" ref={d=>{if(d&&!d.open)d.showModal()}} onCancel={()=>show(false)}>
 <header><b>팀 운영 · D{s.day+1}</b><button onClick={()=>show(false)}>닫기</button></header>
 <div class="life-grid"><nav>{all.map((a,i)=><button key={a.title} aria-pressed={i===tab} onClick={()=>set(i)}>{a.title}</button>)}<button aria-pressed={!v} onClick={()=>set(-1)}>지난 기록</button></nav>
 <section key={tab}>{v?<><div>{s.members.map(m=><button key={m.id} aria-pressed={m.id===id} onClick={()=>pick(m.id)}>{m.name}</button>)}</div>
 <p>{preview(s,R)}{s.opening?.stage==='play'&&v.title!=='멤버 사이'?'\n'+riskLine(s,R):''}</p><h3>{v.title}</h3><p>{v.window??v.detail}</p>
 {v.actions.filter(a=>!a.moved).map(a=><button key={a.id} disabled={a.personal&&s.teamOps?.personal===s.day} onClick={()=>run(x=>chooseLife(x,id,a.id,R))}>{a.label}{a.personal?' · 저녁 사용':''}</button>)}
 <p role="status">{s.teamOps?.journal[0]}</p></>:s.teamOps?.journal.length?s.teamOps.journal.map((l,i)=><p key={i}>{l}</p>):'아직 기록이 없습니다.'}</section></div></dialog>}
 </>}
