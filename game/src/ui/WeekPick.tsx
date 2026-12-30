import {policyName,policyInfo,wantsTalk} from '../core/recovery';
import {broadcastStatus} from '../core/broadcast';
// 활동 고르기(DEC-196): 탭 · 큰 그림 카드 · 오른쪽에 고른 활동의 변화와 멤버별 능력 · 점수 · 등급.
// 숫자는 「평소대로 했을 때」(성공 가정, core/week-preview.ts). 팬 방송 판정은 현재 상태 기준 별도 표시.
import {gradeLabel} from './practice-result';
import {useMemo,useState} from 'preact/hooks';
import {R,F} from '../game';
import type {GameState} from '../core/model';
import type {StudioState,Job} from '../core/studio';
import {BLOCKS,actArt,actOf,assignBlock,blockOptions,blockView,careWho,clearBlock,halfViews,type PickOpts} from '../core/week-blocks';
import {bundle} from '../core/week-grid';
import {taskDef,taskChance} from '../core/tasks';
import {Grade,PxFace} from './pixel';
import {previewBefore,previewWeek} from '../core/week-preview';
import {CareSide} from './CarePick';
import {art,colorOf,roomBg} from './WeekBlocks';
import {DayLights,type Pick} from './DayLights';
import type {Preset} from '../core/member-practice';
import {Back,UI,say} from './week-lights';
import {DUO_PRACTICE_TEXT,burstToday,duoSplits} from '../core/duo-practice';
import {dayStart} from '../core/week-recommend';
import {dayFacts,headline,memberRow,skillGain,signed,type Delta,type Headline} from './week-delta';

/** 실패하면 여론이 내려갈 수 있는 일인가(업무 정의의 실패 효과) */
const risky=(j:Job|null)=>!!j&&bundle(j).some(x=>((taskDef(x.task)?.fail['group.opinion'] as number|undefined)??0)<0);

/** DEC-210 고르기 탭 여섯: 혼자 · 둘이 · 넷이(불빛 화면) · 콘텐츠 · 밖에서 · 챙기기(활동 카드, DEC-340) */
const tabOf=(cat:number,id:string)=>cat===0?0:cat===1?(id==='duo'?1:2):cat+1;
type Span='day'|'am'|'pm';
export function WeekPick({s,w,b,back,assign,clear,start,want,held,preset,whole,whom}:{/** 챙기기를 열 때 먼저 골라 둘 멤버 */whom?:string;/** 월요일 주간 일정: 하루에 하나만 넣는다(오전 · 오후 나누기와 한 칸짜리 챙기기 없음) */whole?:boolean;/** 멤버가 고른 연습에서 열었을 때 미리 놓아 둘 것(T1) */preset?:Preset;/** 정해진 날: 이름과 그림(고를 것이 없음) */held?:{title:string;image?:string};s:GameState;w:StudioState;b:number;back:()=>void;assign:Pick;/** 「비우기」(DEC-340). 이유가 있으면 그 글 */clear:(half?:'am'|'pm')=>string;/** 처음 열 탭 번호(DEC-219) */start?:number;/** 팀 기록 「이대로 넣기」가 미리 골라 둔 활동 */want?:string}){
  const label=BLOCKS[b]!.label;
  const view=blockView(s,w,R,b),halves=halfViews(s,w,R,b);
  // 나뉜 날을 다시 열면 챙기기가 든 칸(없으면 오후)부터
  const [span,setSpan]=useState<Span>(()=>preset?'day':view.mixed?(halves.find(h=>h.job&&actOf(h.act)?.care)??halves[1]!).half:'day');
  const half=span==='day'?undefined:span;
  const at=half&&halves.find(h=>h.half===half);
  const options=blockOptions(s,w,R,b,undefined,{half}).filter(o=>!whole||!o.act.care);
  const prev=at?at.act:view.act;
  // 반만 찬 날(미리 잡힌 오전)은 아직 안 고른 날로 봄 → 둘이부터
  const current=want&&options.some(o=>o.act.id===want&&!o.error)?want:(at?!!at.job:!view.empty)&&options.some(o=>o.act.id===prev&&!o.error)?prev:'';
  const [tab,setTab]=useState(()=>{
    if(preset)return preset.way==='pair'?1:0;
    if(start!==undefined&&(start<3||options.some(o=>o.act.cat===start-1)))return start;
    const at=options.find(o=>o.act.id===current);
    return at?tabOf(at.act.cat,at.act.id):options.some(o=>o.act.id==='duo'&&!o.error)?1:0;
  });
  const cat=Math.max(0,tab-1);
  const [chosen,choose]=useState(()=>current||options.find(o=>o.act.cat===cat&&!o.error)?.act.id||'dorm');
  const [error,setError]=useState('');
  const [help,setHelp]=useState(false);
  // 챙길 때의 체력: 오전 · 하루는 그날 아침, 오후는 오전 일을 마친 뒤. 처음에는 가장 낮은 멤버를 고름
  const rested=useMemo(()=>{
    const am=previewBefore(s,w,R,F,BLOCKS[b]!.days[0]),pm=structuredClone(am);
    const t=assignBlock(s,w,R,b,'talk',undefined,undefined,undefined,{half:'pm'});
    const noon=t.error?undefined:previewWeek(s,clearBlock(s,t.next,R,b,'pm').next,R,F).blocks[b]?.after;
    for(const m of pm.members)m.state.stamina=noon?.members.find(x=>x.id===m.id)?.stamina??m.state.stamina;
    return {am,pm};
  },[s,w,b,s.day,s.minute]);
  const [who,setWho]=useState<Record<number,string[]>>(()=>{
    const had=halves.find(h=>actOf(h.act)?.care)?.job?.members,at=span==='am'?rested.am:rested.pm;
    return {1:whom?[whom]:careWho(at,1),2:whom?[whom,...careWho(at,s.members.length).filter(x=>x!==whom)].slice(0,2):careWho(at,2),...(had?.length&&(!whom||had.includes(whom))?{[had.length]:had}:{})};
  });
  const rows=options.filter(o=>o.act.cat===cat);
  // 카드마다: 그 활동을 넣은 편집본으로 이 블록까지 이어 계산(앞 블록 결과 반영)
  const deltas=useMemo(()=>{
    const out:Record<string,Delta|null>={};
    if(tab<3)return out;
    for(const o of options.filter(o=>o.act.cat===cat)){
      if(o.error){out[o.act.id]=null;continue}
      if(o.act.care){out[o.act.id]=null;continue}
      const r=assignBlock(s,w,R,b,o.act.id,undefined,undefined,undefined,{half});
      out[o.act.id]=previewWeek(s,r.next,R,F).blocks[b]??null;
    }
    return out;
  },[s,w,b,cat,tab,span,s.day,s.minute]);
  const pick=rows.find(o=>o.act.id===chosen)??rows[0];
  const d=pick?deltas[pick.act.id]??null:null;
  const heads=rows.map(o=>{const x=deltas[o.act.id];return x?headline(x,o.act.cat):null});
  // 「가장 많이 올라요」: 연습 탭에서 실력이 혼자 가장 높을 때만
  const gains=rows.map(o=>{const x=deltas[o.act.id];return x?skillGain(x):0});
  const top=Math.max(0,...gains);
  const best=cat<2&&top>0&&gains.filter(g=>g===top).length===1&&gains.filter(g=>g>0).length>1?rows[gains.indexOf(top)]!.act.id:'';
  const stats:Headline[]=[];
  if(d&&pick){
    // 주간 일정의 요일 칸과 같은 값 · 같은 차례(드는 돈 포함)
    for(const f of dayFacts(d,5))stats.push({label:f.label,value:f.value,tone:f.down?'coral':['popularity','fandom','opinion'].includes(f.key)?'pink':'mint'});
  }
  // 챙기기는 늘 한 칸(기본 오후), 짧은 휴가는 늘 하루
  const care=tab===5&&pick?.act.care?pick.act:undefined;
  const base=halves[1]!.fixed&&!halves[0]!.fixed?'am':'pm';
  const real:Span=care?care.id==='leave'?'day':half??base:span;
  const [talkPick,setTalkPick]=useState<string[]>();
  const asked=halves.some(h=>h.act==='talk')?undefined:s.members.find(m=>wantsTalk(m,s.day));
  const opts:PickOpts={...(real==='day'?{}:{half:real}),...(care?{who:care.id==='talk'&&asked?(talkPick??[asked.id]):who[care.care!]}:{})};
  const careError=care?assignBlock(s,w,R,b,care.id,undefined,undefined,undefined,opts).error:'';
  const stamina=Object.fromEntries((real==='pm'?rested.pm:rested.am).members.map(m=>[m.id,m.state.stamina]));
  const [note,setNote]=useState('');
  const press=(x:Span)=>{
    setSpan(x);setError('');
    setNote(!care||care.id!=='leave'&&x!=='day'||care.id==='leave'&&x==='day'?'':say(care.id==='leave'?UI.dayOnly:UI.halfOnly,{일정:care.name}));
    if(tab===1&&x!=='day')open(0);
  };
  const filled=real==='day'?halves.some(h=>h.job&&!h.fixed&&!h.past):halves.some(h=>h.half===real&&h.job&&!h.fixed&&!h.past);
  const doClear=filled&&!whole?()=>setError(clear(real==='day'?undefined:real)):undefined;
  const putLabel=real==='day'?say(UI.put,{날:label}):say(UI.putHalf,{날:label,칸:UI.half[real]});
  const open=(i:number)=>{setTab(i);setError('');setNote('');if(i>2){const f=options.find(o=>o.act.cat===i-1&&!o.error)??options.find(o=>o.act.cat===i-1);if(f)choose(f.act.id)}};
  const duoHot=options.some(o=>o.act.id==='duo'&&!o.error)&&duoSplits(s).flat().some(([x,y])=>burstToday(dayStart(s,w,R,F,b).at,R,x,y));
  return <div class={'wkd wkd-pick wb wb-pick'+(!held&&tab<3?' is-lights':'')} style={roomBg()}>
    <header class="wkd-head">
      <button class="wb-back" aria-label="주간 일정" onClick={back}><Back/></button><h2>{label}요일</h2>
      {!held&&<>{!whole&&<div class="wkd-span" role="group" aria-label={label+'요일에 넣을 때'}>{(['day','am','pm'] as const).map(x=>{const h=halves.find(v=>v.half===x);
        return <button key={x} aria-pressed={real===x} disabled={!!h&&(h.fixed||h.past)||halves.every(v=>v.fixed)} onClick={()=>press(x)}>{UI.half[x]}{h?.name&&real!=='day'&&real!==x&&<small>{h.name}</small>}</button>})}</div>}
      <span class="wkd-space"/>
      <div class="wkd-tabs wb-tabs" role="tablist">{UI.tabs.map((c,i)=><button key={c} role="tab" aria-selected={tab===i} disabled={i>2&&!options.some(o=>o.act.cat===i-1)}
        aria-disabled={i===1&&!!half} onClick={()=>i===1&&half?setNote(DUO_PRACTICE_TEXT.lock.half):open(i)}>{c}{i===1&&duoHot&&!half&&<mark>{UI.boostShort}</mark>}</button>)}</div></>}
    </header>
    {held?<div class="wkc-held"><i class="wkd-opt" style={held.image?{'--wb-art':art(held.image)}:undefined}/><h3>{held.title}</h3><p>{UI.fixedDay}</p></div>:tab<3?<DayLights want={preset?.way==='solo'?'practice':want} preset={preset} key={tab} s={s} w={w} b={b} mode={tab as 0|1|2} assign={assign} half={half} putLabel={putLabel} clear={doClear} note={note}/>:
    <div class="wkd-body">
      {tab===5?<div class="wkc-grid">{([[UI.care.one,rows.filter(o=>o.act.care)],[UI.care.all,rows.filter(o=>!o.act.care)]] as const).filter(([,list])=>list.length).map(([title,list])=><div class="wkc-row" key={title} role="group" aria-label={title}>
          <h4>{title}</h4><div style={{'--n':Math.max(4,list.length)}}>{list.map(o=><button key={o.act.id} class={'wkd-opt wb-row'+(o.error?' is-locked':'')} aria-pressed={pick?.act.id===o.act.id} style={{'--wb-art':art(actArt(o.act,s,R))}}
            onClick={()=>{setError('');setNote('');choose(o.act.id)}}><b>{o.act.name}</b>{pick?.act.id===o.act.id&&<i aria-hidden="true">✓</i>}</button>)}</div></div>)}</div>
      :<div class={'wkd-grid wb-list-rows'+(rows.length>4?' is-scroll':'')}>{rows.map((o,i)=>{const h=heads[i];return <button key={o.act.id}
        class={'wkd-opt wb-row'+(o.error?' is-locked':'')} aria-pressed={pick?.act.id===o.act.id} style={{'--wb-art':art(actArt(o.act,s,R))}}
        onClick={()=>{setError('');choose(o.act.id)}}>
        {o.error?<span class="wkd-lockinfo"><b>{o.act.name}</b><small>{o.error.split('. 들어온')[0]}</small></span>
          :<><b>{o.act.name}</b>{h&&<em class={'tone-'+h.tone}><span>{h.label}</span>{h.value}</em>}</>}
        {pick?.act.id===o.act.id&&<i aria-hidden="true">✓</i>}
        {best===o.act.id&&<mark>가장 많이 올라요</mark>}
      </button>})}</div>}
      <div class="wkd-side wb-art" key={pick?.act.id}>
        {care?<CareSide s={s} w={w} b={b} act={care} opts={opts} stamina={stamina} choose={ids=>{setError('');if(care.id==='talk'&&asked)setTalkPick(ids);else setWho({...who,[ids.length]:ids})}}/>:<><h3>{pick?.act.name}{s.teamPolicy&&<button type="button" style={{fontSize:'0.7em',marginLeft:8}} onClick={()=>setHelp(!help)}>방침 · {policyName(s.teamPolicy.type)} ⓘ</button>}</h3>
        {pick?.error?<p class="wb-why">{pick.error}</p>:<>
          <div class="wkd-stats">{stats.map(x=><button key={x.label} onClick={()=>setHelp(!help)}><span>{x.label}</span><b class={'tone-'+x.tone}>{x.value}</b></button>)}
            {risky(pick?.job??null)&&<p class="wkd-risk">실패하면 여론 하락</p>}</div>
          {help&&<p class="wkd-help" role="status">{s.teamPolicy&&<>{policyInfo(s.teamPolicy.type)}<br/></>}평소대로(성공) 했을 때 이 칸에서 바뀌는 값이에요. 앞 요일 일정이 반영돼요. 대성공 · 실패면 달라져요.</p>}
          <ul class="wkd-rows">{d&&s.members.map(m=>{const r=memberRow(d,m.id);
            const fan=pick?.job&&bundle(pick.job).find(j=>j.task==='pr_fan'&&j.members.includes(m.id));
            const from=r&&gradeLabel(r.from),to=r&&gradeLabel(r.to);
            const stamina=Math.round((d.after.members.find(x=>x.id===m.id)?.stamina??0)-(d.before.members.find(x=>x.id===m.id)?.stamina??0));
            return <li key={m.id} class={r&&!r.core&&cat<2?'is-extra':''} style={{'--c':colorOf(m.id)}}>
              <PxFace id={m.id}/>
              <p><b>{m.name.slice(1)}</b><small>{fan?'현재 성공 '+taskChance(s,fan,R)+'%':r?r.label+(r.core?'':' · 평가 제외'):'체력'}</small></p>
              <u>{r?signed(r.by):stamina?signed(stamina):'—'}</u>
              <span class="wkd-grade">{fan&&broadcastStatus(m,s.day)?broadcastStatus(m,s.day).split(' · ').at(-1):r&&(from===to?<Grade g={from!}/>:<><Grade g={from!}/> → <Grade g={to!}/></>)}</span>
            </li>})}</ul>
        </>}
        </>}
        {(care||!d)&&<span class="wkd-space"/>}
        {note&&<p class="wkc-change" role="status">{note}</p>}
        {error&&<p class="wb-error" role="alert">{error}</p>}
        <div class="wkd-put">{doClear&&<button class="wkd-clear" onClick={doClear}>{UI.clear}</button>}
          <button class="wb-cta" disabled={!pick||(care?!!careError:!!pick.error)} onClick={()=>pick&&setError(assign(pick.act.id,undefined,undefined,opts))}>{putLabel}</button></div>
      </div>
    </div>}
  </div>;
}
