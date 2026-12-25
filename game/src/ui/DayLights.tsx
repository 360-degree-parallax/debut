// DEC-210 요일 고르기의 「혼자 · 둘이 · 넷이」(승인 그림 VB2). 처음 놓이는 짝 · 종목은 추천 계산(core/week-recommend).
// 숫자는 「평소대로 했을 때」의 변화. 성장 한계 · 성공 확률 · 콤비는 내지 않는다.
import {useMemo,useState} from 'preact/hooks';
import {R,F} from '../game';
import type {GameState} from '../core/model';
import type {StudioState} from '../core/studio';
import {ACTS,BLOCKS,FOCI,FOCUS_LABEL,assignBlock,blockView,effectOf,halfViews,type Focus,type PickOpts} from '../core/week-blocks';
import {burstToday,duoActOf,duoSplits,pairFocus,syncOf,type DuoPlan} from '../core/duo-practice';
import {bundle} from '../core/week-grid';
import {dayStart} from '../core/week-recommend';
import {previewWeek} from '../core/week-preview';
import {approachOf,taskDef} from '../core/tasks';
import {rankBand} from '../core/week-growth';
import {Grade} from './pixel';
import {points} from '../core/points';
import {CORE_SKILLS} from '../core/model';
import {colorOf} from './WeekBlocks';
import {Face,Lines,Stage,UI,given,say,type Tag} from './week-lights';
import type {Preset} from '../core/member-practice';
import {memoOf} from '../core/pair-practice';
import {memberRow,skillGain,staminaGain,signed,type Delta} from './week-delta';

export type Pick=(id:string,duo?:DuoPlan,focus?:Record<string,Focus>,opts?:PickOpts)=>string;
const TEAM=['joint','choreo','live','rehearsal'],SOLO=['practice','lesson','specialty','mock'];

/** 짝이 평가 평균을 올리는 몫 */
function share(d:Delta,ids:string[]){
  const avg=(m:Delta['after']['members'][number])=>CORE_SKILLS.reduce((a,k)=>a+m.skills[k],0)/CORE_SKILLS.length;
  const sum=ids.reduce((n,id)=>{const a=d.after.members.find(m=>m.id===id),b=d.before.members.find(m=>m.id===id);return n+(a&&b?avg(a)-avg(b):0)},0);
  return points(sum/Math.max(1,d.after.members.length),R);
}
/** apply: 주간 블록 대신 다른 방식으로 넣는 날(첫 주 수요일)의 미리보기 편집본 */
export type Apply=(duo?:DuoPlan)=>ReturnType<typeof assignBlock>;
export function DayLights({s,w,b,mode,assign,apply,first:firstPlan,preset,want,half,putLabel,clear,note}:{/** 멤버가 고른 연습(T1): 이 사람 · 종목을 놓아 둔 채로 시작 */preset?:Preset;/** 잠긴 탭을 누른 까닭 */note?:string;want?:string;/** 한 칸만(DEC-318) */half?:'am'|'pm';putLabel?:string;/** 이미 넣은 날에만 */clear?:()=>void;s:GameState;w:StudioState;b:number;mode:0|1|2;assign:Pick;apply?:Apply;/** 처음 골라 둘 짝(없으면 추천) */first?:DuoPlan}){
  const label=BLOCKS[b]!.label;
  const start=useMemo(()=>dayStart(s,w,R,F,b),[s,w,b,s.day,s.minute]);
  // 이미 고른 날을 다시 열면 고른 짝 · 종목에서 시작
  const saved=useMemo(()=>{
    const at=half&&halfViews(s,w,R,b).find(x=>x.half===half),job=at?at.job:blockView(s,w,R,b).job,jobs=job?bundle(job):[];
    const focus=Object.fromEntries(jobs.flatMap(j=>j.task==='train_solo'&&j.approach!=='weak'?[[j.members[0]!,j.approach as Focus]]:[]));
    let duo:DuoPlan|undefined;
    if(job&&duoActOf(job)==='duo')duoSplits(s).forEach((pairs,split)=>{
      if(pairs.every(([a,c])=>jobs.some(j=>j.members[0]===a&&j.duoSync?.with===c)))duo={split,focus:pairs.map(([a])=>focus[a]??'vocal') as [Focus,Focus]};
    });
    const view=blockView(s,w,R,b);
    return {act:at?at.act:view.empty?'':view.act,focus,duo,lesson:jobs.find(j=>j.task==='lesson_ext')?.members[0]};
  },[b,half]);
  const [act,setAct]=useState(()=>{const list=mode===2?TEAM:SOLO;return want&&list.includes(want)?want:list.includes(saved.act)?saved.act:list[0]!});
  const [plan,setPlan]=useState<DuoPlan|undefined>(()=>{
    // 불러온 짝 말고 다른 짝의 종목은 이미 고른 것을 그대로 둔다
    const to=preset?.plan,kept=saved.duo;
    return to&&kept?.split===to.split?{split:to.split,focus:duoSplits(s)[to.split]!.map((p,i)=>p.includes(preset!.who)?to.focus[i]:kept.focus[i]) as [Focus,Focus]}:to??kept??firstPlan??start.duo;
  });
  const [focus]=useState<Record<string,Focus>>(()=>({...start.focus,...saved.focus,...(preset?.way==='solo'?{[preset.who]:preset.focus}:{})}));
  const [first,setFirst]=useState('');
  const [pupil,setPupil]=useState(saved.lesson);
  const lesson=mode===0&&act==='lesson',opts:PickOpts={half,...(lesson&&pupil?{who:[pupil]}:{})};
  const [error,setError]=useState('');
  const id=mode===1?'duo':act;
  const run=(x:string)=>apply?apply(mode===1?plan:undefined):assignBlock(s,w,R,b,x,undefined,mode===1?plan:undefined,mode===0?focus:start.focus,opts);
  const r=useMemo(()=>run(id),[s,w,b,id,plan,focus,mode,half,pupil]);
  const d=useMemo(()=>r.error?null:previewWeek(s,r.next,R,F).blocks[b]??null,[r]);
  const pairs=mode===1&&plan?duoSplits(s)[plan.split]??[]:[];
  const boosted=(a:string,c:string)=>burstToday(start.at,R,a,c);
  const gainOf=(m:string)=>{
    const row=d&&memberRow(d,m);
    if(!row)return '';
    const from=rankBand(row.from,R).grade,to=rankBand(row.to,R).grade;
    const [pre,post]=say(UI.grade,{결과:'\u0001'}).split('\u0001');
    return <>{row.label} {signed(row.by)}{from!==to&&<> · {pre}<Grade g={to}/>{post}</>}</>;
  };
  const taught=lesson&&!r.error?halfViews(s,r.next,R,b).flatMap(x=>x.job?bundle(x.job):[]).find(j=>j.task==='lesson_ext')?.members[0]:undefined;
  const tags=Object.fromEntries(s.members.map(m=>[m.id,{sub:gainOf(m.id),tone:'on',picked:first===m.id||taught===m.id} as Tag]));
  const face=mode===1&&plan?(x:string)=>{
    if(!first){setFirst(x);return}
    if(first===x){setFirst('');return}
    const split=duoSplits(s).findIndex(ps=>ps.some(p=>p.includes(first)&&p.includes(x)));
    setFirst('');setError('');
    if(split<0||!plan||split===plan.split)return;
    // 새 짝에는 그 짝의 추천 종목
    setPlan({split,focus:duoSplits(s)[split]!.map(p=>preset?.way==='pair'&&p.includes(preset.who)?preset.focus:pairFocus(start.at,R,...p)) as [Focus,Focus]});
  }:lesson?(x:string)=>{setPupil(x);setError('')}:undefined;
  const list=(mode===2?TEAM:SOLO).flatMap(x=>{const a=ACTS.find(a=>a.id===x)!;return !a.show||a.show(s,R)?[a]:[]});
  // 팀워크가 오르는 일인지(크기는 숨김 값이라 내지 않음), 아니면 그 활동이 키우는 것
  const job=mode===2&&!r.error?ACTS.find(a=>a.id===act)!.build({s,R,day:BLOCKS[b]!.days[0],half:'am',focus:start.focus,nth:b}):null;
  const teamwork=!!job&&bundle(job).some(x=>{const t=taskDef(x.task);return Object.entries({...t?.success,...(t&&approachOf(t,x.approach)?.always)}).some(([k,v])=>/combi$/.test(k)&&Number(v)>0)});
  const groups=mode===1?pairs.map(p=>[...p]):mode===2?[s.members.map(m=>m.id)]:[];
  const skill=d?skillGain(d):0,stamina=d?staminaGain(d):0;
  // 둘이: 보이는 두 몫의 합이 전체와 같게(반올림 차이는 마지막 짝에)
  const shown=d&&mode===1?pairs.map(p=>share(d,[...p])):[];
  if(shown.length>1)shown[shown.length-1]=skill-shown.slice(0,-1).reduce((a,n)=>a+n,0);
  const variants=mode!==1&&<div class="wl-variants" role="radiogroup" aria-label={UI.tabs[mode]}>{list.map(a=>
    <button key={a.id} role="radio" aria-checked={act===a.id} onClick={()=>{setAct(a.id);setError('')}}>{a.name}</button>)}</div>;
  return <div class={'wl-pick is-mode'+mode}>
    <Stage s={s} tags={tags} onFace={face}>{groups.length>0&&!r.error&&<Lines s={s} groups={groups}/>}</Stage>
    {mode===0&&variants}
    <div class="wl-bottom">
      {mode===1&&pairs.map(([a,c],i)=>{const n=syncOf(start.at,R,a,c),hot=boosted(a,c),max=R.duoPractice.max;
        return <section key={a+c} class={'wl-panel wl-pair'+(hot?' is-hot':'')} aria-label={given(s,a)+' · '+given(s,c)}>
          <span class="wl-two"><Face id={a}/><Face id={c}/></span>
          <p><b>{given(s,a)} · {given(s,c)}</b>{d&&<em>{signed(shown[i]!)}</em>}</p>
          <span class="wl-gauge" style={{'--a':colorOf(a),'--b':colorOf(c)}} role="img" aria-label={say(UI.sync,{n,max})}>{Array.from({length:max},(_,k)=><i key={k} class={k<n?'is-full':k===n?'is-next':''}/>)}
            {hot&&<strong><span class="wl-long">{UI.boost}</span><span class="wl-short">{UI.boostShort}</span></strong>}</span>
          {/* 종목은 그날 아침에 고름(DEC-319). 아침 화면이 없는 첫 주 수요일만 여기서 */}
          {apply?<span class="wl-chips" role="radiogroup" aria-label={given(s,a)+' · '+given(s,c)}>{FOCI.map(f=><button key={f} role="radio" aria-checked={plan!.focus[i]===f}
            onClick={()=>{const next=[...plan!.focus] as [Focus,Focus];next[i]=f;setPlan({split:plan!.split,focus:next});setError('')}}>{FOCUS_LABEL[f]}</button>)}</span>
            :<small class="wl-chips wl-rec">{FOCUS_LABEL[plan!.focus[i]!]}{[a,c].map(x=>memoOf(s,x,plan!.focus[i]!,w)).filter(Boolean).map(t=><i key={t} class="wl-memo" data-memo>{t}</i>)}</small>}
        </section>})}
      {mode===0&&s.members.map(m=><section key={m.id} class="wl-panel wl-one" aria-label={m.name}>
        <p><Face id={m.id}/><b>{m.name.slice(1)}</b></p>
        <small>{gainOf(m.id)}</small>{act==='practice'&&memoOf(s,m.id,focus[m.id]!,w)&&<i class="wl-memo" data-memo>{memoOf(s,m.id,focus[m.id]!,w)}</i>}
      </section>)}
      {mode===2&&<section class="wl-panel wl-team">{variants}
        {!r.error&&<p><span class="wl-four">{s.members.map(m=><Face key={m.id} id={m.id}/>)}</span><b>{UI.team}</b><em class={teamwork?'is-team':''}>{teamwork?UI.teamwork:effectOf(s,R,job).gain}</em></p>}</section>}
      <div class="wl-go">
        <p>{d&&<><span>{UI.skill} <b class="tone-mint">{signed(skill)}</b></span>{stamina!==0&&<span>{UI.stamina} <b class={stamina<0?'tone-coral':'tone-mint'}>{signed(stamina)}</b></span>}</>}</p>
        <div class="wkd-put">{clear&&<button class="wkd-clear" onClick={clear}>{UI.clear}</button>}
          <button class="wb-cta" disabled={!!r.error} onClick={()=>setError(assign(id,mode===1?plan:undefined,mode===0?focus:start.focus,opts))}>{putLabel??say(UI.put,{날:label})}</button></div>
      </div>
    </div>
    {(r.error||error||note)?<p class="wl-hint wb-error" role="alert">{error||r.error||note}</p>:(mode===1||lesson)&&<p class="wl-hint">{lesson?UI.lessonHint:first?say(UI.hintPick,{이름:given(s,first)}):UI.hint}</p>}
  </div>;
}
