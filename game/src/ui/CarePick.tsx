import {wantsTalk} from '../core/recovery';
// DEC-340 「챙기기」 탭: 위 줄은 한 사람 곁에(면담 · 병원 · 식사 · 휴가 · 중재), 아래 줄은 다 같이 쉬기.
// 고른 뒤에는 그 멤버에게 바뀌는 값과 비용 한 줄, 나머지가 할 일 한 줄만 적는다. 숫자는 그 일 바로 앞 → 뒤(성공 가정, core/week-preview).
import {R,F} from '../game';
import type {GameState} from '../core/model';
import {jobCost,type StudioState} from '../core/studio';
import {assignBlock,clearBlock,halfViews,type BlockAct,type PickOpts} from '../core/week-blocks';
import {bundle} from '../core/week-grid';
import {previewWeek} from '../core/week-preview';
import {won} from '../core/ledger';
import {PxFace} from './pixel';
import {UI,given,say} from './week-lights';

const T=UI.care;
/** 얼굴 아래 체력을 분홍으로 적는 기준(보이기만 함. week-lights의 이름표와 같은 값) */
const LOW=40;

export function CareSide({s,w,b,act,opts,choose,stamina}:{s:GameState;w:StudioState;b:number;act:BlockAct;opts:PickOpts;choose:(ids:string[])=>void;/** 챙길 때의 체력 */stamina:Record<string,number>}){
  const r=assignBlock(s,w,R,b,act.id,undefined,undefined,undefined,opts);
  const own=r.error?undefined:halfViews(s,r.next,R,b).find(x=>x.act===act.id)?.job;
  const who=own?.members??opts.who??[];
  const fixed=act.id==='mediate',names=who.map(id=>given(s,id));
  const after=own?previewWeek(s,opts.half==='am'?clearBlock(s,r.next,R,b,'pm').next:r.next,R,F).blocks[b]?.after:undefined;
  const to=(id:string)=>Math.round(after?.members.find(m=>m.id===id)?.stamina??0);
  const cost=own?jobCost(s,own,R):0;
  const others=own?bundle(own).filter(j=>j.task==='train_solo').flatMap(j=>j.members):[];
  // 다른 칸이 바뀌면 넣기 전에 알림
  const other=opts.half==='am'?'pm':'am',at=UI.half[other];
  const pick=(st:StudioState)=>halfViews(s,st,R,b).find(x=>x.half===other)!;
  const was=pick(w),now=own?pick(r.next):was;
  const change=!own?'':act.id==='leave'
    ?halfViews(s,w,R,b).filter(x=>x.job&&!x.fixed&&x.act!=='practice'&&x.act!=='leave').map(x=>say(T.swapLeave,{칸:UI.half[x.half],일정:x.name})).slice(0,1).join('')
    :!was.job&&now.job?say(T.fill,{칸:at}):was.job&&was.act!==now.act?say(T.swap,{칸:at,일정:was.name}):'';
  const press=(id:string)=>{
    if(fixed||who.includes(id))return;
    choose(act.care===2?[...who.slice(-1),id]:[id]);
  };
  return <>
    <h3>{act.name}</h3>
    <div class="wkc-who" role="group" aria-label={act.name+' 함께할 멤버'}>{s.members.map(m=>{const v=Math.round(stamina[m.id]??m.state.stamina);
      return <button key={m.id} aria-pressed={who.includes(m.id)} disabled={fixed&&!who.includes(m.id)} aria-label={m.name+' '+UI.stamina+' '+v} onClick={()=>press(m.id)}>
        <PxFace id={m.id}/><span>{given(s,m.id)}</span><em class={v<LOW?'is-low':''}>{act.id==='talk'&&wantsTalk(m,s.day)?'희망':v}</em></button>})}</div>
    {r.error?<p class="wb-why" role="alert">{r.error}</p>:<>
      <p class="wkc-gain">{act.id==='clinic'||act.id==='leave'
        ?<>{say(T.stamina,{이름:names[0]??''})} <b>{Math.round(stamina[who[0]!]??0)} → {to(who[0]!)}</b></>
        :act.id==='talk'?say(T.talk,{이름:names[0]??''}):act.id==='meal'?T.meal:T.mediate}
        {cost>0&&<> · {T.cost} {won(cost)}</>}</p>
      {others.length>0&&<div class="wkc-rest">{others.map(id=><PxFace key={id} id={id}/>)}<span>{T.rest[others.length]}</span></div>}
      {change&&<p class="wkc-change">{change}</p>}
    </>}
  </>;
}
