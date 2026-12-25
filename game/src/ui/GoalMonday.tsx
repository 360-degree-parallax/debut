// 월요일 목표 카드(DEC-338): 카드 한 장 = 이번 주 목표 하나. 고르면 아래 월~금이 바로 바뀌고, 「이 목표로 시작」 한 번으로 한 주가 정해진다.
// 규칙은 core/week-theme.ts. 화면은 고른 것을 보여 주고 저장만 부른다. 가로 전용.
import {useMemo,useRef,useState} from 'preact/hooks';
import {F,R} from '../game';
import type {GameState} from '../core/model';
import {draft} from '../core/studio';
import {CARD_MAX,THEME_TEXT as T,goTheme,goalOf,goalPlan,lessonSpend,planDays,startTheme,themeTitle,whyText} from '../core/week-theme';
import {actArt,actOf,BLOCKS} from '../core/week-blocks';
import {evalClock,todayGoal} from '../core/today';
import {tryStartDay} from './edition-store';
import {act} from '../game';
import {MenuButton} from './SunHome';
import {art,roomBg} from './WeekBlocks';
import {say} from './week-lights';
import {won} from '../core/ledger';
import './week-blocks.css';
import './week-px.css';
import './goal-monday.css';

type Run=(f:(x:GameState)=>void)=>void;
/** 확정까지 한 번에. 이야기가 붙은 목표는 이야기를 보고 난 뒤 이어서 부른다. */
export function runTheme(run:Run){
  run(x=>{if(goTheme(x,R))act.week.run(x,d=>tryStartDay(d),{morning:true})});
}
export function GoalMonday({s,run}:{s:GameState;run:Run}){
  const w=draft(s,R),m=w.mission!,cards=m.cards!;
  const [pick,setPick]=useState(()=>Math.max(0,cards.findIndex(c=>c.id===m.selected)));
  const [page,setPage]=useState(()=>pick>=CARD_MAX?1:0);
  const [error,setError]=useState('');
  const once=useRef(false);
  const plans=useMemo(()=>cards.map(c=>goalPlan(s,w,R,F,c)),[s.day,cards]);
  // 바로 전에 보던 추천과 달라진 날만 표시
  const [from,setFrom]=useState<string[]>([]);
  const extra=cards.length>CARD_MAX,shown=extra&&page?cards.slice(CARD_MAX):cards.slice(0,CARD_MAX);
  const card=cards[pick]!,plan=plans[pick]!,goal=goalOf(card.id)!;
  const view=todayGoal(s,R),clock=evalClock(s,R,view),spend=lessonSpend(plan.next,R);
  const fixed=planDays(s,w,R).map((d,b)=>d.fixed&&d.name?say(T.fixed,{날:BLOCKS[b]!.label,일정:d.name}):'').filter(Boolean);
  const choose=(i:number)=>{if(i===pick)return;setFrom(plan.days.map(d=>d.name));setPick(i);setError('')};
  const turn=()=>{const to=page?0:1;setPage(to);choose(to?CARD_MAX:0)};
  const start=(go:boolean)=>{
    if(once.current)return;
    once.current=true;let e='';
    run(x=>{e=startTheme(x,R,F,card.id,go)});
    if(e){once.current=false;setError(e);return}
    if(go)runTheme(run);
  };
  return <section class="wkd gm" style={roomBg()} aria-label={T.title} data-goals={cards.length}>
    <header class="gm-head"><small>{say(T.week,{n:w.week+1})}</small><h2>{T.title}</h2>
      <p>{!view.done&&view.target!=null&&<b>{say(T.clock,{평가:clock.skillDebut?'데뷔 평가':'월말 평가',n:clock.skillLeft})}</b>}<span>{fixed.join(' · ')||T.noFixed}</span></p>
      <MenuButton s={s}/>
    </header>
    <div class={'gm-cards'+(shown.length<2?' is-one':'')} role="radiogroup" aria-label={T.title} style={{'--n':shown.length}}>{shown.map(c=>{
      const i=cards.indexOf(c),g=goalOf(c.id)!;
      return <button key={c.id} type="button" role="radio" aria-checked={i===pick} class="gm-card" data-goal={c.id} onClick={()=>choose(i)}>
        <i class="gm-art" aria-hidden="true" style={{backgroundImage:art('activity-cards/'+g.art+'.webp')}}/>
        <small>{g.line}</small><b>{themeTitle(s,c.id,c.next)}</b><span>{whyText(c)}</span></button>;
    })}</div>
    <div class="gm-plan">
      <ol aria-label={T.days} aria-live="polite">{plan.days.map((d,b)=>{
        const a=actOf(d.act);
        return <li key={BLOCKS[b]!.id} data-act={d.act} class={from.length&&from[b]!==d.name?'is-new':d.fixed?'is-fixed':''}>
          {d.name&&<i aria-hidden="true" style={{backgroundImage:art(a?.name===d.name?actArt(a,s,R):'activity-cards/'+goal.art+'.webp')}}/>}<small>{BLOCKS[b]!.label}</small><b>{d.name||T.blank}</b></li>;
      })}</ol>
      <div class="gm-foot">
        <p><span>{T.done}</span> <b>{goal.done}</b>{spend>0&&<small>{T.cost+' '+won(spend)}</small>}</p>
        {error&&<p class="gm-error" role="alert">{error}</p>}
        {extra&&<button type="button" class="gm-sub" data-more onClick={turn}>{page?T.less:T.more}</button>}
        {m.editing?<button type="button" class="gm-sub" onClick={()=>run(x=>{if(x.studio?.mission)x.studio.mission.editing=false})}>{T.back}</button>
          :<button type="button" class="gm-sub" data-direct onClick={()=>start(false)}>{T.direct}</button>}
        <button type="button" class="wb-cta gm-go" data-start onClick={()=>start(!m.editing)}>{m.editing?T.change:T.start}</button>
      </div>
    </div>
  </section>;
}
