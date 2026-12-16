import {useState,useLayoutEffect,useRef} from 'preact/hooks';
import {R} from '../game';
import {targets,sameAir,prepName,footage,type Prep} from '../core/ending';
import {board,describe,prepOptions} from '../core/week-ac';
import {taskDef} from '../core/tasks';
import {buzzRecords} from '../core/buzzNotes';
import type {StudioState} from '../core/studio';
import type {GameState} from '../core/model';
import {publishEnding,officialLeft,scheduledOfficial} from '../core/feed';
import {BuzzClip} from './PublicMotion';
import './ending.css';

export function EndingPlan({s,w,put,back}:{s:GameState;w:StudioState;put:(w:StudioState)=>void;back:()=>void}){
 const root=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{root.current?.closest('.hm-detail-body')?.scrollTo(0,0)},[]);
 const airs=targets(s);
 const [day,setDay]=useState(airs.find(a=>s.feed?.buzzNotes?.some(n=>n.air&&sameAir(n.air,a)))?.day);
 const [kind,setKind]=useState<Prep['kind']|'keep'>('keep');
 const [key,setKey]=useState(-1);
 const air=airs.find(a=>a.day===day)??airs[0];
 if(!air)return <button onClick={back}>연결할 방송이 없어요 · 돌아가기</button>;
 const ref=buzzRecords(s,R).find(({note,post,expired})=>(post||expired)&&note.air&&sameAir(note.air,air))?.note;
 const options=kind==='keep'?[]:prepOptions(s,w,R,air,kind);
 const chosen=options.find(x=>x.cell.key===key)??options[0];
 const selected=board(s,w,R).find(c=>c.job?.ending&&sameAir(c.job.ending,air));
 return <div ref={root} class="wg wac ep-plan">
  <div class="ac-left">
    <div class="ac-row"><button onClick={back}>‹ 주간표</button><b>엔딩 준비</b></div>
    <div class="ep-list">{airs.map(a=><button key={a.day} aria-pressed={a.day===air.day} onClick={()=>{setDay(a.day);setKey(-1);setKind('keep')}}>{'월화수목금토일'[a.day%7]} · {a.label}</button>)}</div>
    {ref&&<small class="ep-quote">수첩　“{ref.quote}”</small>}
    <b>{selected?selected.label+' · '+prepName[selected.job!.ending!.kind]:'현재 · 준희 단독 엔딩'}</b>
    <div class="ep-list">{(['keep','duo','solo'] as const).map(k=><button key={k} aria-pressed={kind===k} onClick={()=>{setKind(k);setKey(-1)}}>{k==='keep'?'현재 일정 유지':prepName[k]}</button>)}</div>
  </div>
  <div class="ac-right">
    {kind==='keep'?<><strong>이번 주 편성을 그대로 둡니다.</strong><p>준비할 날은 방송 전날까지예요. 방송과 고정 일정이 있는 날은 제외해요.</p><button onClick={back}>그대로 두기</button></>:<>
     <strong>{kind==='duo'?'두 사람 엔딩을 요청해요.':'준희 단독 엔딩 · 태건의 댄스 연습 촬영'}</strong>
     <small>{kind==='duo'?'리허설·본방 모두 성공하면 두 사람이 잡혀요.':'촬영 성공 후 PULSE에 보관 · 공개 시 공식 발행 1회'}</small>
     {chosen?<><div class="ep-list">{options.map(o=><button key={o.cell.key} aria-pressed={o===chosen} onClick={()=>setKey(o.cell.key)}>{o.cell.label}</button>)}</div>
      <b>{chosen.cell.label}　{describe(s,chosen.cell.job)} → {prepName[kind]}</b>
      <small>{chosen.result.cost||'변경 비용 없음'} · 업무 기력 −{taskDef(kind==='duo'?'train_joint':'train_solo')!.energy}</small>
      {chosen.cell.job?.task==='train_variety'&&chosen.cell.job.approach==='camera'&&<small>이 칸의 카메라 연습이 빠져요.</small>}
      <button class="ac-go" onClick={()=>{put(chosen.result.next);back()}}>{chosen.cell.label} {chosen.cell.job?'교체':'배정'}</button>
     </>:<p>{selected?.job?.ending?.kind===kind?'이미 이 방송에 준비해 둔 일정이에요.':'방송 전까지 가능한 칸이 없어요. 출석과 고정 일정을 확인해 주세요.'}</p>}
    </>}
  </div>
 </div>
}

export function FilmDesk({s,run,close}:{s:GameState;run:(f:(s:GameState)=>void)=>void;close:()=>void}){
 const [index,pick]=useState(0);
 const items=footage(s),take=items[index]??items[0];
 if(!take)return null;
 const booked=!!scheduledOfficial(s);
 const ready=officialLeft(s,R)>0&&!booked;
 return <div class="ep-film">
  <div class="ep-list">{items.map((x,i)=><button aria-pressed={take===x} key={x.day} onClick={()=>pick(i)}>DAY {x.prepared+1} · 태건</button>)}</div>
  <div class="bz-body"><BuzzClip clip={{kind:'stage',shot:'film',ids:['T02']}}/></div>
  <strong>카메라를 찾은 태건이의 첫 번째 테이크 ✌</strong>
  <p>{booked?'오늘 공식 글이 예약돼 있어요.':ready?'지금 공식 계정에 공개합니다. 남은 발행 1회를 사용해요.':'오늘은 더 발행할 수 없어요.'}</p>
  <div class="ep-list"><button onClick={close}>보관하기</button><button disabled={!ready} onClick={()=>run(x=>{if(publishEnding(x,R,take))close()})}>지금 공개</button></div>
 </div>
}
