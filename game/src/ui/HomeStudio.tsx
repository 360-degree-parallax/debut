import {Sheet,Button} from './kit';
import {cameraChoices,cameraLog} from '../core/day3-practice';
import {cameraSlot} from '../core/studio';
import {firstTeam,storyPath} from './StoryArt';
import {activityArt} from '../core/activity-art';
import {MissionPicker,MissionVN} from './WeeklyMission';
import {useLayoutEffect} from 'preact/hooks';
import {dilemma,route,weeklyProgress,firstJoint} from '../core/studio';
import {missionName,missionHint,needsSlate,prepareMissions,recommendMission,chooseMission} from '../core/mission-flow';
import {DuoHome} from './Duo';
import {nextAction} from "./week-goal";
import {shortIntro} from '../core/tutorial-b';
import {saveEdit} from '../core/week-plan';
import {forecast} from '../core/week-forecast';
import {dayJobs} from '../core/week-grid';
import {preflight} from '../core/preflight';
import {Preflight,skipNormal} from './Preflight';
import {timetable} from '../core/week-grid';
import {autoReason,needsChoice} from '../core/week-auto';
import {WeekendInvite,WeekendInviteSheet} from './PersonalWeekend';
import {runWeek} from './week-run';
import {MondayWeek} from './DayFlow';
import {dailyFrom,dailyWeek} from '../core/day-flow';
// 홈 A 주간표(Studio) 판: 오늘 일정 두 칸은 주간표의 오늘 일정(draft)에서, 제안 넣기 · 하루 시작은 주간표와 같은 엔진 함수(issue · launch)로.
// 주간 일정 전체 화면 안쪽은 기존 Studio 그대로(뒤로 있음). 화면 상태만 여기에 있고 규칙은 core/studio.ts.
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { hasArt } from '../art';
import type { GameState, Message } from '../core/model';
import { draft, issue, launch, dropToFit, dropText, FIT_ERROR } from '../core/studio';
import { taskMinutes } from '../core/tasks';
import { cameraBonus,tutGet } from '../core/tutscene';
import { act, R } from '../game';
import { HomeScreen, type HomeScreenProps } from './Home';
import { HT, ctaLabel, homeHero, homeNews, slotsFromJobs, type HeroView, type SchedSlot } from './home-view';
import { Studio } from './Studio';
import { TutScene } from './TutScene';
import { PRACTICE_BG } from './new-art';

type Run = (f: (s: GameState) => unknown) => void;
export interface HomeCommon {
  todo: { key: string; text: string; on: () => void }[];
  goNote: (month?:boolean) => void;
  goRoom: (room: string) => void;
  mailItem: (m: Message) => ComponentChildren;
  onPick: (id: string) => void;
  top?: ComponentChildren; bottom?: ComponentChildren;
  briefing: string[]; guide: string[];
}

export function StudioHome({ s, run, c }: { s: GameState; run: Run; c: HomeCommon }) {
  const [bonus,readBonus]=useState<string|null>(null);
  const [showPractice, setShowPractice] = useState(false);
  const [cameraKey,askCamera]=useState('');
  const [confirm,show]=useState(false);
  const [invite,openInvite]=useState(false); // 금요일 주말 약속 제안 창(버튼에서 바로 답함)
  const [editor,setEditor]=useState<{day?:number;index:number;half:'am'|'pm'}|null>(null);
  const w = draft(s, R);
  const init=needsSlate(s,w);
  useLayoutEffect(()=>{if(init)run(x=>{prepareMissions(x,R);const w=x.studio,pick=w&&recommendMission(x,w,R);if(pick&&!w.mission?.selected)chooseMission(x,pick,R)})},[init,s.day]);
  const m=w.mission;
  if(init)return null;
  if(m?.intro||m&&dilemma(s,w,R)&&route(w)<0)return <MissionVN s={s} state={m} run={run}/>;
  if(m?.editing)return <MissionPicker s={s} state={m} run={run}/>;
  // DEC-210: 2주차부터 월요일은 하루씩 고르는 일주일 화면. 주간 목표는 그 화면 메뉴에서.
  if(dailyFrom(s.day)&&s.day%7===0&&s.phase==='morning'&&m&&!w.plan&&!w.receipts.length&&s.firstWeek08)return <MondayWeek s={s} run={run}/>;
  const jobs = w.jobs;
  const camera=s.day===2&&s.firstWeek08?.day3;
  const openFiles=()=>run(x=>{if(x.day===2&&x.firstWeek08?.day3==='request')x.firstWeek08.day3='files'});
  const side=shortIntro(s)&&s.day>0&&s.day<5&&jobs.some(j=>j.task==='train_team4'||j.task==='practice_group')
    ? tutGet(s,R,s.day===1?'b.mirror':'b.ticket'):null;
  const pm=s.day===1&&s.firstWeek08?.day2==='plan';
  const slots = pm?slotsFromJobs({...s,minute:R.dayStartMinute},R,[...(w.actual?.[1]??[]),...jobs],taskMinutes)
    :slotsFromJobs(s, R, jobs, taskMinutes);
  const room=firstTeam(s.members.map(m=>m.id));
  const required=room&&s.firstWeek08&&s.day===1&&!jobs.length&&!pm?firstJoint(s,R)?.job:undefined;
  const recommended=required?[required]:undefined;
  const displayed=recommended?slotsFromJobs(s,R,recommended,taskMinutes):slots;
  const agenda=timetable(recommended??(pm?[...(w.actual?.[1]??[]),...jobs]:jobs),R);
  const art=displayed.map(slot=>{
    const j=agenda.find(row=>row.half===slot.slot)?.job;
    if(j?.task==='train_team4'||j?.task==='practice_group')return storyPath(slot.slot==='am'?'w1-10':'w1-16');
    return (j&&activityArt(j.task,j.approach,hasArt))||PRACTICE_BG;
  });
  const hero = homeHero(s, R, jobs.map((j) => j.card ?? ''), slots, hasArt);
  const news = homeNews(s, R, hero, c.todo, 3);
  const notice = issue(s, w, R);
  const practice = s.day === 0 && jobs[0]?.task === 'train_team4' ? tutGet(s, R, 'd1.rehearsal') : null;
  const key=preflight(s,w,R).key;
  const startDay = (film?:boolean) => {
    if(cameraSlot(s,w,R)&&film===undefined){askCamera(key);return}
    askCamera('');
    run((x) => {
      const ww = draft(x, R);
      if(film!==undefined&&preflight(x,ww,R).key!==cameraKey)return;
      if (launch(x, ww, R, true, film)) {
        if (practice) act.tut.done(x, practice.id);
        act.start(x);
      }
    });
    setShowPractice(false);
  };
  if (showPractice && practice) return <TutScene s={s} v={practice} run={run} keep onEnd={startDay} />;
  const start=()=>{
    if(camera==='request'){openFiles();return}
    if(practice){setShowPractice(true);return}
    if(skipNormal()&&preflight(s,w,R).state==='normal'&&!forecast(s,w,R).warnings.length)startDay();
    else show(true);
  };
  const problem = (h: HeroView): string => {
    const job = h.job;
    if (!job) return '';
    if (jobs.some((j) => j.card === job.card)) return HT.confirm.dup;
    const next = pm?{...job,half:'pm' as const}:job;
    const e = issue(s, { ...w, jobs: [...jobs, next] }, R);
    return e === FIT_ERROR && dropToFit(s, w, next, R) ? '' : e; // 연습을 빼면 들어가면 확인 창으로 안내(DEC-171 ③)
  };
  // _todo: codex 문구 — 글은 data/studio.json dropPractice
  const drop = (h: HeroView) => {
    const job = h.job;
    const next = job && (pm?{...job,half:'pm' as const}:job);
    const r = next && issue(s, { ...w, jobs: [...jobs, next] }, R) === FIT_ERROR ? dropToFit(s, w, next, R) : null;
    return r && next ? dropText(next, r.dropped) : null;
  };
  const accept = (h: HeroView): string | null => {
    const job = h.job;
    if (!job) return null;
    let err: string | null = null;
    run((x) => {
      const ww = draft(x, R);
      if (ww.jobs.some((j) => j.card === job.card)) { err = HT.confirm.dup; return; } // 수락 중복: 한 번만 넣음
      const add = pm?{...job,half:'pm' as const}:job;
      let next = { ...ww, jobs: [...ww.jobs, add] };
      if (issue(x, next, R) === FIT_ERROR) { const r = dropToFit(x, ww, add, R); if (r) next = { ...ww, jobs: r.jobs }; } // 확인한 뒤에만 불리는 길
      const e = issue(x, next, R); // 마감 · 충돌을 넣는 순간 다시 검사
      if (e) { err = e; return; }
      err = saveEdit(x,ww,next,R)||null;
    });
    return err;
  };
  const weeklyAction=room&&(s.firstWeek08?.free||s.day>=7)?nextAction(w):null;
  const wait=!autoReason(s,R)&&s.phase==='morning'?needsChoice(s,R):'';
  const today=wait==='invite'?{label:'주말 약속 제안에 답해 주세요',onClick:()=>openInvite(true)}
    :!wait&&!autoReason(s,R)&&s.phase==='morning'&&(jobs.length||dailyWeek(s)&&s.day%7===4)
      // DEC-197: 확정한 주는 오늘 하루만 진행해 밤에서 멈춤(비워 둔 금요일은 쉬는 날)
      ?{label:'오늘 일정 시작',onClick:dailyWeek(s)?()=>runWeek(run):start}:null;
  const props: HomeScreenProps = {
    s, run, hero, news, slots:displayed,room:room?{duo:!notice&&<DuoHome compact s={s} jobs={jobs}/>,art,preview:!!recommended,paused:confirm||!!bonus}:undefined,openWeek:!room&&camera!=='request'&&camera!=='files',
    cameraRequest:camera==='request'?openFiles:undefined,
    cta: today??(weeklyAction?{label:weeklyAction,toWeekly:weeklyAction==='주간 일정 편성하기',onClick:start}:camera==='request'?{label:'받은 영상 확인하기',onClick:openFiles}:!jobs.length || !!(s.firstWeek08&&s.day===0&&notice) ? { label: '주간 일정 편성하기', toWeekly: true } : { label: pm?'오후 일정 시작':s.day===1&&shortIntro(s)?'오전 연습 시작':ctaLabel(slots), onClick: start }),
    editRequest:editor,cancelEdit:()=>{setEditor(null);show(true)},
    weekly: half => <Studio key={editor?'edit'+editor.index:'grid'} initialHalf={editor?.half??half} initialIndex={editor?.index} initialDay={editor?.day}
      review={start} finishEdit={editor?()=>{setEditor(null);show(true)}:undefined} s={s} run={run} onPick={c.onPick} />,
    onNote: c.goNote, onTodo: (k) => c.todo.find((t) => t.key === k)?.on(), goRoom: c.goRoom, mailItem: c.mailItem,
    problem, accept, drop, top: <>{wait==='invite'&&<WeekendInvite s={s} run={run}/>}{!weeklyAction&&m?.selected&&<div class="wm-info"><b>{missionName(w)}</b>{missionHint(w)}{s.day%7===4&&!weeklyProgress(w).reached&&<small> · 오늘 마감</small>}</div>}{c.top}{!room&&!notice&&<DuoHome s={s} jobs={jobs}/>}{camera==='plan'&&<div class="hm-files">
      <b>팀 소개 영상</b><small>개인 영상 11개 수신　·　네 명이 함께 나온 영상 0개</small>
      {!s.opening?.t4?.flags?.['c:d3.files.solo']&&<button onClick={()=>readBonus('d3.files')}>승재 개인 영상 보기　›</button>}
    </div>}</>, bottom: <>{c.bottom}
      {side&&<button class="bk-row" onClick={()=>readBonus(side.id)}>번외 · {side.chapter}　›</button>}</>, briefing: c.briefing, guide: c.guide,
  };
  return <><HomeScreen {...props} />
    {invite&&<WeekendInviteSheet s={s} run={run} onClose={()=>openInvite(false)}/>}
    {camera==='plan'&&bonus==='d3.files'&&<TutScene s={s} v={cameraBonus(s,R)} modal run={run} keep onEnd={()=>readBonus(null)} />}
    {side&&side.id===bonus&&<TutScene s={s} v={side} modal run={run} replay={()=>readBonus(null)}/>}
    {cameraKey&&cameraKey===key&&cameraSlot(s,w,R)&&<Sheet class="pf42" label="단체 인사" onDismiss={()=>askCamera('')}>
      <h2>단체 인사</h2>
      <div class="pf-inner">
        {cameraLog(s,0).slice(-6).map(l=><p>{l.who&&<b>{l.who}　</b>}{l.text}</p>)}
        <div class="st-call">{[false,true].map(film=><Button onClick={()=>startDay(film)}>{film?cameraChoices().yes:cameraChoices().no}</Button>)}</div>
      </div>
      <button onClick={()=>askCamera('')}>일정으로 돌아가기</button>
    </Sheet>}
    {confirm&&<Preflight s={s} close={()=>show(false)} edit={i=>{
      const {index,day}=typeof i==="number"?{index:i,day:s.day%7}:i;
      const row=timetable(dayJobs(w,day),R)[index];show(false);
      setEditor({day,index,half:row?.half??'am'});
    }} start={key=>{
      const current=preflight(s,draft(s,R),R);
      if(current.key!==key||current.reason){show(true);return}
      show(false);if(practice)setShowPractice(true);else startDay();
    }}/>}</>;
}

/**
 * 옛 손패 홈(활동기 고정 일정 · 특별 훈련 · 공백기 주간 · 개발 판)도 같은 홈 A 모양으로. 오늘 일정 칸은 손패 칸(slots), 칸을 누르면 카드 고르기(onSlot), 아래 버튼은 하루 시작(onStart).
 * 들어온 제안(주간표 전용)은 대표 사건에 올리지 않는다 — 사건 · 다음 일정 · 목표만.
 */
export function HandHome({ s, run, c, slots, booked, onSlot, onStart }: { s: GameState; run: Run; c: HomeCommon; slots: SchedSlot[]; booked: string[]; onSlot: (slot: SchedSlot) => void; onStart: () => void }) {
  const hero = homeHero(s, R, booked, slots, hasArt, false);
  const news = homeNews(s, R, hero, c.todo, 3);
  const props: HomeScreenProps = {
    s, run, hero, news, slots,
    cta: { label: ctaLabel(slots), onClick: onStart }, onSlot, tile: true,
    onNote: c.goNote, onTodo: (k) => c.todo.find((t) => t.key === k)?.on(), goRoom: c.goRoom, mailItem: c.mailItem,
    problem: () => '', accept: () => null, top: c.top, bottom: c.bottom, briefing: c.briefing, guide: c.guide,
  };
  return <HomeScreen {...props} />;
}
