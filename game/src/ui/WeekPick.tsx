// 활동 고르기(DEC-196): 탭 · 큰 그림 카드 · 오른쪽에 고른 활동의 변화와 멤버별 능력 · 점수 · 등급.
// 숫자는 「평소대로 했을 때」(성공 가정, core/week-preview.ts). 성장 한계 · 성공 확률은 내지 않는다.
import {useMemo,useState} from 'preact/hooks';
import {R,F} from '../game';
import type {GameState} from '../core/model';
import type {StudioState,Job} from '../core/studio';
import {BLOCKS,actArt,assignBlock,blockOptions,blockView} from '../core/week-blocks';
import {bundle} from '../core/week-grid';
import {taskDef} from '../core/tasks';
import {rankBand} from '../core/week-growth';
import {Grade} from './pixel';
import {previewWeek} from '../core/week-preview';
import {art,colorOf,face,roomBg} from './WeekBlocks';
import {DayLights,type Pick} from './DayLights';
import {Back,UI,say} from './week-lights';
import {burstToday,duoSplits} from '../core/duo-practice';
import {dayStart} from '../core/week-recommend';
import {headline,memberRow,popGain,fandomGain,opinionGain,skillGain,staminaGain,signed,type Delta,type Headline} from './week-delta';

/** 실패하면 여론이 내려갈 수 있는 일인가(업무 정의의 실패 효과) */
const risky=(j:Job|null)=>!!j&&bundle(j).some(x=>((taskDef(x.task)?.fail['group.opinion'] as number|undefined)??0)<0);

/** DEC-210 고르기 탭 여섯: 혼자 · 둘이 · 넷이(불빛 화면) · 콘텐츠 · 밖에서 · 쉬기(활동 카드) */
const tabOf=(cat:number,id:string)=>cat===0?0:cat===1?(id==='duo'?1:2):cat+1;
export function WeekPick({s,w,b,back,assign,start,want}:{s:GameState;w:StudioState;b:number;back:()=>void;assign:Pick;/** 처음 열 탭 번호(DEC-219) */start?:number;/** 팀 기록 「이대로 넣기」가 미리 골라 둔 활동 */want?:string}){
  const label=BLOCKS[b]!.label;
  const options=blockOptions(s,w,R,b);
  const prev=blockView(s,w,R,b).act;
  // 반만 찬 날(미리 잡힌 오전)은 아직 안 고른 날로 봄 → 둘이부터
  const current=want&&options.some(o=>o.act.id===want&&!o.error)?want:!blockView(s,w,R,b).empty&&options.some(o=>o.act.id===prev&&!o.error)?prev:'';
  const [tab,setTab]=useState(()=>{
    if(start!==undefined&&(start<3||options.some(o=>o.act.cat===start-1)))return start;
    const at=options.find(o=>o.act.id===current);
    return at?tabOf(at.act.cat,at.act.id):options.some(o=>o.act.id==='duo'&&!o.error)?1:0;
  });
  const cat=Math.max(0,tab-1);
  const [chosen,choose]=useState(()=>current||options.find(o=>o.act.cat===cat&&!o.error)?.act.id||'dorm');
  const [error,setError]=useState('');
  const [help,setHelp]=useState(false);
  const rows=options.filter(o=>o.act.cat===cat);
  // 카드마다: 그 활동을 넣은 편집본으로 이 블록까지 이어 계산(앞 블록 결과 반영)
  const deltas=useMemo(()=>{
    const out:Record<string,Delta|null>={};
    if(tab<3)return out;
    for(const o of options.filter(o=>o.act.cat===cat)){
      if(o.error){out[o.act.id]=null;continue}
      const r=assignBlock(s,w,R,b,o.act.id);
      out[o.act.id]=previewWeek(s,r.next,R,F).blocks[b]??null;
    }
    return out;
  },[s,w,b,cat,tab,s.day,s.minute]);
  const pick=rows.find(o=>o.act.id===chosen)??rows[0];
  const d=pick?deltas[pick.act.id]??null:null;
  const heads=rows.map(o=>{const x=deltas[o.act.id];return x?headline(x,o.act.cat):null});
  // 「가장 많이 올라요」: 연습 탭에서 실력이 혼자 가장 높을 때만
  const gains=rows.map(o=>{const x=deltas[o.act.id];return x?skillGain(x):0});
  const top=Math.max(0,...gains);
  const best=cat<2&&top>0&&gains.filter(g=>g===top).length===1&&gains.filter(g=>g>0).length>1?rows[gains.indexOf(top)]!.act.id:'';
  const stats:Headline[]=[];
  if(d&&pick){
    const add=(label:string,v:number,tone:Headline['tone'])=>{if(v)stats.push({label,value:signed(v),tone:v<0?'coral':tone})};
    if(cat>=2){add('인기',popGain(d),'pink');add('팬덤',fandomGain(d),'pink');add('여론',opinionGain(d),'pink');add('실력',skillGain(d),'mint')}
    else add('실력',skillGain(d),'mint');
    add('체력',staminaGain(d),'mint');
  }
  const money=pick?.cost.split(' · ').find(x=>x&&!x.startsWith('체력'));
  const open=(i:number)=>{setTab(i);setError('');if(i>2){const f=options.find(o=>o.act.cat===i-1&&!o.error)??options.find(o=>o.act.cat===i-1);if(f)choose(f.act.id)}};
  const duoHot=options.some(o=>o.act.id==='duo'&&!o.error)&&duoSplits(s).flat().some(([x,y])=>burstToday(dayStart(s,w,R,F,b).at,R,x,y));
  return <div class={'wkd wkd-pick wb wb-pick'+(tab<3?' is-lights':'')} style={roomBg()}>
    <header class="wkd-head">
      <button class="wb-back" aria-label="주간 일정" onClick={back}><Back/></button><h2>{label}요일</h2><span class="wkd-space"/>
      <div class="wkd-tabs wb-tabs" role="tablist">{UI.tabs.map((c,i)=><button key={c} role="tab" aria-selected={tab===i} disabled={i>2&&!options.some(o=>o.act.cat===i-1)}
        onClick={()=>open(i)}>{c}{i===1&&duoHot&&<mark>{UI.boostShort}</mark>}</button>)}</div>
    </header>
    {tab<3?<DayLights want={want} key={tab} s={s} w={w} b={b} mode={tab as 0|1|2} assign={assign}/>:
    <div class="wkd-body">
      <div class={'wkd-grid wb-list-rows'+(rows.length>4?' is-scroll':'')}>{rows.map((o,i)=>{const h=heads[i];return <button key={o.act.id}
        class={'wkd-opt wb-row'+(o.error?' is-locked':'')} aria-pressed={pick?.act.id===o.act.id} style={{'--wb-art':art(actArt(o.act,s,R))}}
        onClick={()=>{setError('');choose(o.act.id)}}>
        {o.error?<span class="wkd-lockinfo"><b>{o.act.name}</b><small>{o.error.split('. 들어온')[0]}</small></span>
          :<><b>{o.act.name}</b>{h&&<em class={'tone-'+h.tone}><span>{h.label}</span>{h.value}</em>}</>}
        {pick?.act.id===o.act.id&&<i aria-hidden="true">✓</i>}
        {best===o.act.id&&<mark>가장 많이 올라요</mark>}
      </button>})}</div>
      <div class="wkd-side wb-art" key={pick?.act.id}>
        <h3>{pick?.act.name}</h3>
        {pick?.error?<p class="wb-why">{pick.error}</p>:<>
          <div class="wkd-stats">{stats.map(x=><button key={x.label} onClick={()=>setHelp(!help)}><span>{x.label}</span><b class={'tone-'+x.tone}>{x.value}</b></button>)}
            {money&&<p><span>비용</span><b class="tone-coral">{money}</b></p>}
            {risky(pick?.job??null)&&<p class="wkd-risk">실패하면 여론 하락</p>}</div>
          {help&&<p class="wkd-help" role="status">평소대로(성공) 했을 때 이 칸에서 바뀌는 값이에요. 앞 요일 일정이 반영돼요. 대성공 · 실패면 달라져요.</p>}
          <ul class="wkd-rows">{d&&s.members.map(m=>{const r=memberRow(d,m.id);
            const from=r&&rankBand(r.from,R).grade,to=r&&rankBand(r.to,R).grade;
            const stamina=Math.round((d.after.members.find(x=>x.id===m.id)?.stamina??0)-(d.before.members.find(x=>x.id===m.id)?.stamina??0));
            return <li key={m.id} class={r&&!r.core&&cat<2?'is-extra':''} style={{'--c':colorOf(m.id)}}>
              <img alt="" src={face(m.id)}/>
              <p><b>{m.name.slice(1)}</b><small>{r?r.label+(r.core?'':' · 평가 제외'):'체력'}</small></p>
              <u>{r?signed(r.by):stamina?signed(stamina):'—'}</u>
              <span class="wkd-grade">{r&&(from===to?<Grade g={from!}/>:<><Grade g={from!}/> → <Grade g={to!}/></>)}</span>
            </li>})}</ul>
        </>}
        {!d&&<span class="wkd-space"/>}
        {error&&<p class="wb-error" role="alert">{error}</p>}
        <button class="wb-cta" disabled={!pick||!!pick.error} onClick={()=>pick&&setError(assign(pick.act.id))}>{say(UI.put,{날:label})}</button>
      </div>
    </div>}
  </div>;
}
