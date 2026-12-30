import {weekTwoCut} from './WeekTwoArt';
import {useState} from 'preact/hooks';
import type {GameState} from '../core/model';
import {chooseMission,finishIntro,displayMission,missionById,type MissionWeek} from '../core/mission-flow';
import {draft,chooseRoute,ST} from '../core/studio';
import {backdropOf} from '../core/offer-card';
import {activityArt} from '../core/activity-art';
import {hasArt} from '../art';
import {calOf,weekday,careerCalendar,dayLabel} from '../core/calendar';
import {F,R} from '../game';
import {VnStage,type VnLine} from './VnStage';
import {portraitUrl} from './Face';
import scenes from '../../data/week2-intros.json';
import './weekly-mission.css';
import { faceArt } from './new-art';

type Props={s:GameState;run:(fn:(s:GameState)=>unknown)=>void;state:MissionWeek};
const scene=(id:string)=>scenes[id as keyof typeof scenes];
export function MissionPicker({s,state,run}:Props){
  const [pick,set]=useState('');
  const list=state.slate.ids.flatMap(id=>{const m=missionById(id);return m?[displayMission(m,state)]:[]});
  const chosen=list.find(m=>m.id===pick);
  return <section class="wm-picker" aria-label="이번 주 목표"><div>
    <header><strong>DEBUT<i>!</i></strong><span>{careerCalendar(s,R).label}</span></header>
    <div class="wm-body"><div class="wm-heading"><b>{dayLabel(s.day)}　{'월화수목금토일'[weekday(s.day,calOf(s,F))]}요일</b><h1>이번 주 목표 고르기</h1><small>한 가지만 골라 주세요.</small></div>
    {list.map((m,n)=>{
      const blocked=state.blocked.includes(m.id);
      const who=scene(m.id)?.who;
      const art=who?faceArt(who):m.task&&(activityArt(m.task,m.approach,hasArt)??backdropOf(m.task,hasArt));
      return <button key={m.id} disabled={blocked} class="wm-opt" aria-pressed={pick===m.id} data-mission={m.id} onClick={()=>set(m.id)}>
        {art?<img src={portraitUrl(art)} alt=""/>:<span class="wm-num">0{n+1}</span>}
        <span><strong>{m.name}</strong><small>{m.condition}</small>
          {blocked?<small>이번 주에 가능한 일정이 없어요</small>:<span class="wm-gains">{m.gains.map(g=><span>{g}<svg viewBox="0 0 9 11" aria-label="상승"><path d="M0 6 4.5 0 9 6H6V11H3V6Z"/></svg></span>)}</span>}
        </span><i aria-hidden="true">{pick===m.id?'✓':''}</i>
      </button>
    })}</div>
    <footer>{state.editing&&<button onClick={()=>run(x=>{x.studio!.mission!.editing=false})}>취소</button>}
      <button class="wm-apply" disabled={!chosen} onClick={()=>run(x=>chooseMission(x,pick,R))}>{chosen?chosen.name+' 선택하기':'목표 선택하기'}</button></footer>
  </div></section>
}
export function MissionVN({s,state,run}:Props){
  const a=scene(state.intro??'');
  const ids=s.members.map(m=>m.id);
  const lines:VnLine[]=a?a.lines.map(line=>{
    const [name,body]=line.split('|');
    const storyCut=weekTwoCut(state.intro,line,ids,s.firstWeek08?.video);
    return body?{storyCut,who:name==='나'?'manager':a.who,name,text:body}:{storyCut,who:'',text:line};
  }):[{who:'',text:ST.conflict},{who:'T01',name:'승재',text:ST.call.replace(/[“”]/g,'')}];
  const label=a?.title??'승재 · 녹화 시간 변경';
  const costs=[
    ['목요일로 촬영 이동','오늘 넷이 촬영','셋이 찍은 연습본은 미인정'],
    ['동행 완료 시 한 건 인정','다른 외부 일정 필요','매니저 동행 기록 없음'],
    ['목요일 오전은 촬영','목요일 일정 유지','목요일 일정 유지'],
    ['목요일에 단체 연습','오늘 단체 연습','넷이 함께 연습할 날 필요']
  ];
  // 목표를 둘 고르면 이야기가 잇달아 나온다. 이야기마다 새로 열어야 첫 줄부터 읽고 끝까지 넘어간다
  return <VnStage key={state.intro??'conflict'} state={s} class="wm-vn" label={label} chapter={label} clock={dayLabel(s.day)}
    bg={'scene/portrait/'+(a?.bg??'practice-room')+'.webp'} cast={[{id:a?.who??'T01',kind:'member'}]}
    lines={lines} initialStep={state.page} onStep={i=>run(x=>{x.studio!.mission!.page=i})}
    onFinish={a?()=>run(x=>finishIntro(x.studio!)):undefined}
    choices={a?undefined:<div class="wm-routes">{ST.routes.map((t,i)=><button onClick={()=>run(x=>{
      const next=draft(x,R);chooseRoute(x,next,i,R);delete next.mission!.page;x.studio=next;
    })}>{t}<small>{costs[s.studio!.goal]?.[i]??ST.costs[i]}</small></button>)}</div>}/>
}
