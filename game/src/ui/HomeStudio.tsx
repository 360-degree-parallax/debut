import {GoalMonday,runTheme} from './GoalMonday';
import {eveNote} from '../core/evening';
import {prepareThemes,themesOpen} from '../core/week-theme';
import {Sheet,Button} from './kit';
import { acceptUrgent } from '../core/urgent-link';
import {cameraChoices,cameraLog} from '../core/day3-practice';
import {cameraSlot} from '../core/studio';
import {firstTeam} from './StoryArt';
import {MissionPicker,MissionVN} from './WeeklyMission';
import {useLayoutEffect} from 'preact/hooks';
import {dilemma,route,weeklyProgress,firstJoint} from '../core/studio';
import {missionName,missionHint,needsSlate,prepareMissions,recommendMission,chooseMission} from '../core/mission-flow';
import {DuoHome} from './Duo';
import {nextAction} from "./week-goal";
import {shortIntro} from '../core/tutorial-b';
import {previewCardEdit,saveEdit,WEEK_LOCKED} from '../core/week-plan';
import {forecast} from '../core/week-forecast';
import {dayJobs} from '../core/week-grid';
import {preflight} from '../core/preflight';
import {Preflight,skipNormal} from './Preflight';
import {timetable} from '../core/week-grid';
import {autoReason,needsChoice} from '../core/week-auto';
import {requestLinkRoom} from './shell-nav';
import {INVITE_ROOM} from './InviteTalk';
import {runWeek} from './week-run';
import {MondayWeek} from './DayFlow';
import {MorningDetail} from './MorningDetail';
import {morningOpen} from '../core/morning-detail';
import {morningNote} from '../core/member-practice';
import {dailyFrom,dailyWeek} from '../core/day-flow';
// 홈 A 주간표(Studio) 판: 오늘 일정 두 칸은 주간표의 오늘 일정(draft)에서, 제안 넣기 · 하루 시작은 주간표와 같은 엔진 함수(issue · launch)로.
// 주간 일정 전체 화면 안쪽은 기존 Studio 그대로(뒤로 있음). 화면 상태만 여기에 있고 규칙은 core/studio.ts.
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { hasArt } from '../art';
import type { GameState, Message } from '../core/model';
import { draft, issue, launch, dropText } from '../core/studio';
import { taskMinutes } from '../core/tasks';
import { cameraBonus,tutGet } from '../core/tutscene';
import { act, F, R } from '../game';
import { HomeScreen, type HomeScreenProps } from './Home';
import { HT, ctaLabel, homeHero, homeNews, slotsFromJobs, type HeroView } from './home-view';
import { Studio } from './Studio';
import { pendingLife } from '../core/life-night';
import { TutScene } from './TutScene';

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
  const [editor,setEditor]=useState<{day?:number;index:number;half:'am'|'pm'|'eve'}|null>(null);
  const w = draft(s, R);
  const init=needsSlate(s,w);
  useLayoutEffect(()=>{if(init)run(x=>{prepareMissions(x,R);prepareThemes(x,R,F);const w=x.studio;if(w?.mission?.cards?.length)return;const pick=w&&recommendMission(x,w,R);if(pick&&!w.mission?.selected)chooseMission(x,pick,R)})},[init,s.day]);
  // 이야기를 본 뒤에는 고른 목표로 바로 한 주를 시작한다(DEC-338)
  const go=!!w.mission?.go&&!w.mission.intro&&!w.plan;
  useLayoutEffect(()=>{if(go)runTheme(run)},[go]);
  const m=w.mission;
  if(init)return null;
  if(m?.intro||m&&dilemma(s,w,R)&&route(w)<0)return <MissionVN s={s} state={m} run={run}/>;
  // DEC-338: 월요일은 목표 카드. 첫 주 · 카드가 없는 주(옛 저장 · 후보 0)는 지금 주간 화면 그대로
  if(themesOpen(s,w))return <div class="home-a df-week" data-home="a"><GoalMonday s={s} run={run}/></div>;
  if(m?.editing)return <MissionPicker s={s} state={m} run={run}/>;
  // DEC-210: 2주차부터 월요일은 하루씩 고르는 일주일 화면. 주간 목표는 그 화면 메뉴에서.
  if(dailyFrom(s)&&s.day%7===0&&s.phase==='morning'&&m&&!w.plan&&!w.receipts.length&&s.firstWeek08)return <MondayWeek s={s} run={run}/>;
  // DEC-319: 확정한 주의 평일 아침은 그날 세부를 정하는 화면. 먼저 답할 일이 있으면 지금 HOME에서.
  // 금요일 주말 약속 제안은 이 화면의 단추로 답한다(옛 HOME으로 떨어지지 않게)
  if(morningOpen(s,R)&&!autoReason(s,R)&&['','invite'].includes(needsChoice(s,R)))return <MorningDetail s={s} run={run} goRoom={c.goRoom} note={eveNote(s,R)||morningNote(s,R)||undefined}/>;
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
  const booked = jobs.map((j) => j.card ?? ''), top = homeHero(s, R, booked, slots, hasArt);
  // 확정한 주에는 넣을 수 없는 제안을 올리지 않는다(누르면 「일정을 추가할 수 없어요」만 뜨던 칩)
  const shut = top.kind === 'offer' && !top.urgent && !!top.job && previewCardEdit(s, w, pm ? { ...top.job, half: 'pm' as const } : top.job, R).error === WEEK_LOCKED;
  const hero = shut ? homeHero(s, R, booked, slots, hasArt, false) : top;
  const news = homeNews(s, R, hero, c.todo, 3);
  const notice = issue(s, w, R);
  const practice = s.day === 0 && jobs[0]?.task === 'train_team4' ? tutGet(s, R, 'd1.rehearsal') : null;
  const key=preflight(s,w,R).key;
  const startDay = (film?:boolean) => {
    if(pendingLife(s))return; // 이야기 장면을 먼저 읽는다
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
    if (!job || h.urgent) return '';
    if (jobs.some((j) => j.card === job.card)) return HT.confirm.dup;
    const next = pm?{...job,half:'pm' as const}:job;
    return previewCardEdit(s,w,next,R).error;
  };
  const drop = (h: HeroView) => {
    if (!h.job || h.urgent) return null;
    const next=pm?{...h.job,half:'pm' as const}:h.job;
    const {dropped}=previewCardEdit(s,w,next,R);
    return dropped ? dropText(next,dropped) : null;
  };
  const accept = (h: HeroView): string | null => {
    const job = h.job;
    if (!job) return null;
    let err: string | null = null;
    if (h.urgent) { // DEC-235 들어주기: 일정 칸에 넣지 않음
      run((x) => { const r = acceptUrgent(x, R, job.card!); if ('error' in r) err = r.error; });
      return err;
    }
    run((x) => {
      const ww = draft(x, R);
      if (ww.jobs.some((j) => j.card === job.card)) { err = HT.confirm.dup; return; } // 수락 중복: 한 번만 넣음
      const add = pm?{...job,half:'pm' as const}:job;
      const {next,error}=previewCardEdit(x,ww,add,R);
      err = error || saveEdit(x,w,next,R) || null;
    });
    return err;
  };
  const weeklyAction=room&&(s.firstWeek08?.free||s.day>=7)?nextAction(w):null;
  const wait=!autoReason(s,R)&&s.phase==='morning'?needsChoice(s,R):'';
  const today=wait==='invite'?{label:'주말 약속 제안에 답해 주세요',onClick:()=>requestLinkRoom(INVITE_ROOM)}
    :!wait&&!autoReason(s,R)&&s.phase==='morning'&&(jobs.length||dailyWeek(s)&&s.day%7===4)
      // DEC-197: 확정한 주는 오늘 하루만 진행해 밤에서 멈춤(비워 둔 금요일은 쉬는 날)
      ?{label:'오늘 일정 시작',onClick:dailyWeek(s)?()=>runWeek(run):start}:null;
  const props: HomeScreenProps = {
    s, run, hero, news, slots:displayed,room,openWeek:!room&&camera!=='request'&&camera!=='files',
    cameraRequest:camera==='request'?openFiles:undefined,
    cta: today??(weeklyAction?{label:weeklyAction,toWeekly:weeklyAction==='주간 일정 편성하기',onClick:start}:camera==='request'?{label:'받은 영상 확인하기',onClick:openFiles}:!jobs.length || !!(s.firstWeek08&&s.day===0&&notice) ? { label: '주간 일정 편성하기', toWeekly: true } : { label: pm?'오후 일정 시작':s.day===1&&shortIntro(s)?'오전 연습 시작':ctaLabel(slots), onClick: start }),
    editRequest:editor,cancelEdit:()=>{setEditor(null);show(true)},
    weekly: half => <Studio key={editor?'edit'+editor.index:'grid'} initialHalf={editor?.half??half} initialIndex={editor?.index} initialDay={editor?.day}
      review={start} finishEdit={editor?()=>{setEditor(null);show(true)}:undefined} s={s} run={run} onPick={c.onPick} />,
    onNote: c.goNote, onTodo: (k) => c.todo.find((t) => t.key === k)?.on(), goRoom: c.goRoom, mailItem: c.mailItem,
    problem, accept, drop, top: <>{!weeklyAction&&m?.selected&&<div class="wm-info"><b>{missionName(w)}</b>{missionHint(w)}{s.day%7===4&&!weeklyProgress(w).reached&&<small> · 오늘 마감</small>}</div>}{c.top}{!room&&!notice&&<DuoHome s={s} jobs={jobs}/>}{camera==='plan'&&<div class="hm-files">
      <b>팀 소개 영상</b><small>개인 영상 11개 수신　·　네 명이 함께 나온 영상 0개</small>
      {!s.opening?.t4?.flags?.['c:d3.files.solo']&&<button onClick={()=>readBonus('d3.files')}>승재 개인 영상 보기　›</button>}
    </div>}</>, bottom: <>{c.bottom}
      {side&&<button class="bk-row" onClick={()=>readBonus(side.id)}>번외 · {side.chapter}　›</button>}</>, briefing: c.briefing, guide: c.guide,
  };
  return <><HomeScreen {...props} />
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
