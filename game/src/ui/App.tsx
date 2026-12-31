import { routed } from './backgrounds';
import { incidentFor } from '../core/incidents';
import { dialogueCut } from './StoryArt';
import { searchIntro, searchAnswer, searchDue } from '../core/taegeon-search';
import {DoorScene} from './DoorScene';
import {allows8} from '../core/free-eight';
import {carePages} from '../core/free-eight-copy';
import {syncContacts} from '../core/contact-queue';
import {deliverStory} from '../core/story-channels';
import {deliverEvents} from '../core/event-run';
import './night-result.css';
import { moveTab } from './tab-move';
import { answerLabel, cardOf, ChangeLines, changeLines, IncidentDone, justAnswered, replyOf } from './incident-done';
import {incidentRoute} from './incident-route';
import { GoPlace, IncidentTalk, optionNote } from './incident-place';
import { ReportTab } from './ReportTab';
import {storyPages} from './short-story';
import {finalChapter,finishChapter} from './FinalChapter';
import {LastDay} from './LastDay';
import {WeekPost} from './WeekBlocks';
import {retainSeries} from '../core/series';
import { useFanNotice } from './Milestones';
import {OneSong} from './OneSong';
import {bookmark} from '../core/one-song';
import {annualDue} from '../core/career-history';
import {GradFinale,YearFinale} from './Finale';
import {gradStep} from '../core/finale';
import { ringing, liveCall } from '../core/chat';
import { useNavigation } from './navigation';
import { calOf, weekday } from '../core/calendar';
import './perf'; // 큰 그림 지연 로딩 · 탭 가림 · 데이터 절약 클래스(한 번)
import {currentRepair} from '../core/fandom-repair';
import {FandomRepair} from './FandomRepair';
import {currentPromise} from '../core/fandom-promise';
import {FandomPromise} from './FandomPromise';
import {currentResponse} from '../core/fandom-response';
import {FandomResponse} from './FandomResponse';
import { ReviewResultHost } from './pulse/ReviewResult';
import {currentField} from '../core/personal-settlement';
import {ProjectField} from './ProjectField';
import {WeekendRoom} from './WeekendRoom';
import {firstWeekend} from '../core/first-week08';
import {week1Day} from '../core/weekly-prologue';
import {ReturnBar} from './ReturnBar';
import { pendingWork } from './work-summary';
import { rewardHint } from '../core/points';
// 화면 층: 엔진 상태를 읽어 그리기만 한다. 숨김 값(관계 숫자 · 기질 · 화법 · 포텐 · 로열 · 양심)은 여기서 쓰지 않음.
import { vnClock } from './vn-logic';
import { Component, type ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { queueMinutes } from '../core/day';
import { pressHint } from '../core/press';
import { dayHeld, dayStop, dueOf, incidentDef, optionOpen, type SceneLine } from '../core/incidents';
import { optionBlock } from '../core/shoot-partner';
import { optionHint } from '../core/hint';
import { Fx } from './Fx';
import { bgmSituation, situationOf } from './bgm';
import { RECORD_PHOTO } from '../core/first-takes';
import { DiceFX, PhotoReward } from './RevealFX';
import { chance } from '../core/judge';
import { gutText } from './HomeBits';
import { SKILL_NAME, needText, skillLevel } from '../core/manager';
import { type GameState, type Incident, type Message, type ResultCard } from '../core/model';
import { saveStore, blocked, failed, limited } from './save-store';
import { AREAS, TASKS, approachLock, approachOpen, taskChance, taskDef, taskMinutes, type TaskDef } from '../core/tasks';
import { act, enterMain, newStoryGame, newTestGame, R, F } from '../game';
import {beforeReply,dueLink} from '../core/link-follow';
import { castStage, featureOpen, inOpening, openWeekReport, tipsLeft, unlockDay, isFixed4, closedFlowError, openEval } from '../core/opening';
import { MORNING, morningAskLine, morningKinds, pickMorning, type MorningKind } from '../core/morning';
import { castVisible } from '../core/fixed-offer';
import { SIGNPOST_TEXT } from '../core/signpost-state';
import { linkOpen } from '../core/chat';
import { fixedIntroView } from '../core/fixed4';
import { tutPick, tutPending } from '../core/tutscene';
import { wearFrom } from './wear';
import { OutfitNotice } from './OutfitNotice';
import { fwPick, type FwTarget } from '../core/firstweek';
import { ResultBody } from './ResultCard';
import { Room } from './Chat';
import type { VnLine } from './vn-logic';
import { pendingActivity } from '../core/activity';
import { pendingScene } from '../core/activity-scenes';
import { openReport } from '../core/notebook';
import { DayHand, useHandMode, type HomeLinks } from './DayHand';
import { canResume, runWeek } from './week-run';
import { HAND_DATA } from '../core/hand';
import { StatusBar } from './StatusBar';
import { TeamRecord, type RecordStart } from './record/TeamRecord';
import { clearReturn, setReturn } from './return-nav';
import { openConcertDesk } from './big/concert-nav';
import { LiveDay } from './LiveDay';
import { endLive, livePlay } from './live-play';
import { invite } from './record/money-view';
import { HOME_EVENT, sceneHeld, useScenePause } from './ScenePause';
import { feeMail } from '../core/pending';
import { given } from '../core/talk';
import { WeekendScene } from './PersonalWeekend';
import { PurchaseGate, gateDay } from './PurchaseGate';
import { canChooseSpeed } from '../core/edition';
import { isBlocked, offerPurchase, openBlocked, ownsFull, paidMode, release } from './edition-store';
import { WR } from './wallet-store';
import { INVITE_ROOM } from './InviteTalk';
import { LINK_ROOM_EVENT, LINK_ALBUM_EVENT, PULSE_POST_EVENT, askWeekPick, menuItems, requestShell, type MenuId } from './shell-nav';
import { weeklyStill, finishWeeklyStill } from './WeeklyStill';
import type { TeamWant } from './team-view';
import { onPairDoor } from './pair-door';
import { followBadge } from './badges';
import { useRealtimeDm, rtReturn } from './rt-store';
import { logScreen, playLogLoaded, playLogNewGame, screenOf, startPlayLog } from './playlog-store';
import { mailMeta } from '../core/feed';
import { BadgeMark } from './BadgeMark';
import { getWallet } from './wallet-store';
import { pulseTabBadge, type Badge } from './badges';
import { linkTabBadge } from './link-rooms';
import { TutorialLock } from './TutorialLock';
import { Coach, LightsCoach } from './Coach';
import { FirstWeekLights } from './FirstWeekLights';
import { pendingLife } from '../core/life-night';
import { songMeetingOpen } from '../core/song';
import { roleMeetingOpen } from '../core/team';
import { conceptMeetingOpen } from '../core/concept';
import { Clock, Dur, Num, money } from './num';
import { postLock, pulseLock } from '../core/first-week08';
import { postTabBadge } from './badges';
import { companyOffer } from '../core/company';
import { lazyComp, preloadIdle, preloadNow } from './lazy';
import { Offline, Halt } from './desk/Status';
import { loadGame, setLoader } from './desk/loader';
import deskText from '../../data/desk.json';
import { importSave } from '../core/save';
import { at, Btn, fs } from './act/kit';
import { levelUpDue, markLevelSeen } from '../core/desk';
import { noonDue, partyOf } from '../core/birthday';
import { urgentAsks } from '../core/urgent-link';

// 늦게 받는 화면(첫 로딩 줄이기). 탭 화면은 1순위, 창 · 장면은 2순위로 쉴 때 미리 받음.
// 개발 도구는 출시 빌드에서 통째로 빠짐(chunk도 안 만들어짐)
const DevPanel = import.meta.env.MODE !== 'release' ? lazyComp(() => import('../dev/DevPanel').then((m) => m.DevPanel), 0) : () => null;
const Chat = lazyComp(() => import('./Chat').then((m) => m.Chat), 1);
const IncomingCall = lazyComp(() => import('./Chat').then((m) => m.IncomingCall), 1);
const Post = lazyComp(() => import('./Post').then((m) => m.Post), 1);
const NewsPane = lazyComp(() => import('./Feed').then((m) => m.NewsPane), 1);
const MePane = lazyComp(() => import('./Me').then((m) => m.MePane), 1);
const Storefront = lazyComp(() => import('./Office').then((m) => m.Storefront), 1);
const EvalScene = lazyComp(() => import('./EvalScene').then((m) => m.EvalScene));
const MockEval = lazyComp(() => import('./road/Mock').then((m) => m.Mock));
const Casting = lazyComp(() => import('./Opening').then((m) => m.Casting));
const FirstDayTeam = lazyComp(() => import('./Opening').then((m) => m.FirstDayTeam));
const FixedIntro = lazyComp(() => import('./Opening').then((m) => m.FixedIntro));
const Prologue = lazyComp(() => import('./Opening').then((m) => m.Prologue));
const Prologue4 = lazyComp(() => import('./Opening').then((m) => m.Prologue4));
const Selection = lazyComp(() => import('./Opening').then((m) => m.Selection));
const WeekBook = lazyComp(() => import('./Opening').then((m) => m.WeekBook));
const TutPlay = lazyComp(() => import('./TutScene').then((m) => m.TutPlay));
const FirstWeek = lazyComp(() => import('./FirstWeek').then((m) => m.FirstWeek));
const VnStage = lazyComp(() => import('./VnStage').then((m) => m.VnStage));
const WorkLog = lazyComp(() => import('./record/WorkLog').then((m) => m.WorkLog));
const SavesScreen = lazyComp(() => import('./desk/Saves').then((m) => m.SavesScreen));
const LevelUp = lazyComp(() => import('./desk/LevelUp').then((m) => m.LevelUp));
const Birthday = lazyComp(() => import('./Birthday').then((m) => m.Birthday), 0);
const Confirm = lazyComp(() => import('./desk/shell').then((m) => m.Confirm), 0);
const MonthBook = lazyComp(() => import('./MonthBook').then((m) => m.MonthBook));
const ActivityOverlay = lazyComp(() => import('./Activity').then((m) => m.ActivityOverlay));
const CompanyScene = lazyComp(() => import('./Company').then((m) => m.CompanyScene));
const ConcertHost = lazyComp(() => import('./big/ConcertDesk').then((m) => m.ConcertHost));
const ConcertLive = lazyComp(() => import('./big/ConcertShow').then((m) => m.ConcertLive));
const ConcertRecap = lazyComp(() => import('./big/ConcertShow').then((m) => m.ConcertRecap));
const LifeOverlay = lazyComp(() => import('./Life').then((m) => m.LifeOverlay));
const PressNote = lazyComp(() => import('./Life').then((m) => m.PressNote));
const ConceptMeeting = lazyComp(() => import('./Team').then((m) => m.ConceptMeeting));
const RoleMeeting = lazyComp(() => import('./Team').then((m) => m.RoleMeeting));
const SongWork = lazyComp(() => import('./SongWork').then((m) => m.SongWork));
import { play, playIfQuiet } from './sfx';
import { playJingle } from './jingle';
import { useSfxWatch } from './sfx-watch';
import { FxStage } from './fx-stage';
import { PixelIcon, type PIXEL_ICONS } from './pixel';
import { OFFICE_BG, PRACTICE_BG } from './new-art';


// 개발자 도구: 주소 끝 ?dev 또는 #dev (Claude 아티팩트에서는 #dev만 전달됨). 출시 빌드(--mode release)에서는 통째로 빠짐
/** 개발 전용 `?freeze`: 시계를 멈춤(화면 검사용). 직접 `window.__debutClock.step(분)`으로만 흘림. 배포판엔 없음. */
const FREEZE = import.meta.env.MODE !== 'release' && new URLSearchParams(location.search).has('freeze');
const DEV = import.meta.env.MODE !== 'release' && (new URLSearchParams(location.search).has('dev') || location.hash === '#dev');
const WEEK = ['월', '화', '수', '목', '금', '토', '일'];

export const fmtDay = (s: GameState, d: number) => `DAY ${d + 1} (${WEEK[weekday(d, calOf(s, F))]})`;
export { fmtMan } from './num';
/** 움직임 줄이기 설정이면 연출 없이 바로. */
const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** 화면을 덮는 이야기 장면이 열려 있나 */
const storyOpen = (s: GameState) => !!pendingLife(s) || !!pendingActivity(s) || pendingScene(s);
/** 이미 보여 준 결과 카드(새로 생긴 카드만 주사위 연출). */
const seen = new Set<string>();
// 아래 탭 다섯(홈 A · POST 통합 인계, 2026-12-13): HOME · LINK · PULSE · POST · TEAM. 옛 수첩은 TEAM 안으로 옮김(DEC-201). 각 탭은 그 서비스의 첫 화면.
// 2026-12-16(UX 인계 02-shell): 여섯째 탭 STORE를 맨 끝에 붙임. 상단 스토어 입구는 없앰(하단 STORE 하나). 유료판은 STORE를 뺀 다섯 칸(DEC-202).
type Tab = 'today' | 'chat' | 'pulse' | 'mail' | 'me' | 'store';
const TABS: [Tab, string][] = [['today', 'HOME'], ['chat', 'LINK'], ['pulse', 'PULSE'], ['mail', 'POST'], ['me', 'TEAM'], ['store', 'STORE']];
/** 아래 탭 도트 아이콘(DEC-259, 장식) */
const TAB_ICON: Record<Tab, keyof typeof PIXEL_ICONS> = { today: 'home', chat: 'chat', pulse: 'pulse', mail: 'mail', me: 'team', store: 'shop' };
type Run = (f: (s: GameState) => unknown) => void;
type Choose = (inc: Incident, opt: string) => void;

/** 불러오기 실패 알림(한 번만 보여 줌). */
function freshGame(): GameState {
  // 개발 모드 전용 `?seed=숫자` — 화면 검사가 매번 같은 판에서 시작하게(무작위로 막힌 일정 칸 때문에 흔들리지 않게)
  const devSeed = import.meta.env.MODE !== 'release' ? Number(new URLSearchParams(location.search).get('seed')) : NaN;
  return Number.isFinite(devSeed) && devSeed > 0 ? newStoryGame(devSeed) : newStoryGame();
}

/** 안 보이는 탭 칸은 다시 그리지 않음(CSS로만 숨겨져 있어 시계가 흐를 때마다 헛그림). 안쪽 상태(스크롤 · 열린 방 · 안쪽 탭)는 그대로 두고, 다시 보이는 순간 최신으로 그림. kind = 같은 칸이 갈아 끼우는 화면 종류(바뀌면 바로 그림). */
class Keep extends Component<{ active: boolean; kind?: string; children?: ComponentChildren }> {
  shouldComponentUpdate(next: { active: boolean; kind?: string }) {
    return next.active || this.props.kind !== next.kind;
  }
  render() { return this.props.children; }
}

export function App() {
  const [store] = useState(() => saveStore());
  const [initial] = useState(() => store.read(g => DEV || !closedFlowError(g, R)));
  if (initial.note === blocked) return <Broken store={store} />;
  return <Game store={store} initial={initial} />;
}

/** 저장 셋을 모두 못 읽을 때: 다시 열기 · 받아 둔 파일 불러오기 · 지우고 새로 시작. */
function Broken({ store }: { store: ReturnType<typeof saveStore> }) {
  const B = deskText.broken;
  const [msg, setMsg] = useState('');
  const [ask, setAsk] = useState(false);
  const start = (g: GameState) => { store.replace(); const issue = store.write(g); if (issue) setMsg(issue); else location.reload(); };
  const pick = async (f: File | undefined) => {
    if (!f) return;
    try {
      const r = importSave(await f.text());
      if (!r.ok) return setMsg(r.error);
      const closed = DEV ? null : closedFlowError(r.state, R);
      if (closed) return setMsg(closed);
      start(r.state);
    } catch { setMsg(B.badFile); }
  };
  return <Halt kind="broken" title={B.title} sub={msg || B.sub} label={blocked}>
    <label class="ax-btn on dk-filebtn" style={{ ...at(716, 366, 238, 56), ...fs(18) }}>{B.file}<input type="file" accept=".txt,.json,text/plain,application/json" onChange={(e) => { const el = e.currentTarget; void pick(el.files?.[0]); el.value = ''; }} /></label>
    <Btn x={42} y={398} w={180} h={48} on={false} onClick={() => location.reload()}>{B.retry}</Btn>
    <Btn x={236} y={398} w={270} h={48} on={false} cls="dk-reset" onClick={() => setAsk(true)}>{B.reset}</Btn>
    {ask && <Confirm danger title={B.resetAsk} note={B.resetNote} yes={B.reset} no={deskText.save.no} onNo={() => setAsk(false)} onYes={() => { setAsk(false); start(freshGame()); }} />}
  </Halt>;
}

function Game({ store, initial }: { store: ReturnType<typeof saveStore>; initial: { state: GameState | null; note: string } }) {
  const loadedFresh = !initial.state;
  const [start] = useState(() => enterMain(initial.state ?? freshGame()));
  const st = useRef(start);
  const fans = useFanNotice(start);
  const [notice, setNotice] = useState(initial.note);
  const [warning, setWarning] = useState('');
  const muted = useRef(false);
  useState(() => startPlayLog(st.current, DEV, loadedFresh)); // 시험 플레이 기록(한 번)
  useState(() => { if (loadedFresh) preloadNow(); }); // 새 판은 첫 화면이 프롤로그라 바로 받음(빈칸 줄이기)
  // DEC-197: 「일이 있는 날」에 답하면(사건 창 · LINK 어디서든) 멈춘 그날의 남은 시간을 이어 감. 날짜는 안 넘어감
  const resumed = useRef('');
  useEffect(() => {
    const x = st.current;
    if (livePlay(x) || !dayHeld(x) || x.phase === 'night' || !canResume(x)) return;
    const key = x.day + ':' + x.minute + ':' + x.incidents.filter((i) => i.status !== 'open').length;
    if (resumed.current === key) return; // 같은 상태에서는 한 번만
    resumed.current = key;
    runWeek(run);
  });
  useEffect(() => { preloadIdle(); }, []); // 첫 화면 뒤 쉴 때 나머지 화면을 미리 받음(탭을 옮겨도 바로 열림)
  const [, setN] = useState(0);
  const [epoch, setEpoch] = useState(0); // 저장을 불러오면 화면을 새로 그림
  const [speed, setSpeed] = useState(1);
  // DEC-310: 오래 비운 사이 온 연락이 있으면 그 LINK 대화방에서 시작(뒤로 = HOME). 따로 만든 화면은 없음
  const [backRoom] = useState(() => { const room = initial.state && rtReturn(st.current); if (room) store.write(st.current); return room || null; });
  const [requestedTab, setTab] = useState<Tab>(backRoom ? 'chat' : 'today');
  const [bookPost,setBookPost]=useState<{id:string}|null>(null);
  const [teamWant, setTeamWant] = useState<TeamWant | null>(null); // 다른 화면에서 TEAM의 한 화면을 여는 요청(LINK 「프로필 보기」 등)
  const [chatWant, setChatWant] = useState<{ room: string; n: number; home?: boolean } | {gallery:true;n:number;team?:boolean;cut?:string} | null>(backRoom ? { room: backRoom, n: 1, home: true } : null);
  const [chatReset, setChatReset] = useState(0); // 하단 LINK 탭을 누를 때마다 늘림 → 방을 닫고 목록으로 // 첫 7일 대화 버튼이 열 채팅 방
  const [want, setWant] = useState<MorningKind | null>(null); // 홈 「오늘 할 일」 줄을 눌러 먼저 연 창(새 저장, DEC-117)
  const askShown = useRef(false); // 아침 창에 지난주 요청 결과 한 줄을 보여 줬나(DEC-122)
  // 저장: 누른 일은 바로, 시계가 흐를 때(0.25초마다)는 모아서 1.5초에 한 번 — 저장 글이 커서(수백 KB) 매번 쓰면 느림. 창을 닫거나 숨길 때도 씀.
  const dirty = useRef(false);
  const save = () => {
    const issue = store.write(st.current);
    dirty.current = issue === failed;
    if (!issue) muted.current = false;
    setWarning(issue === limited && muted.current ? '' : issue);
    return issue;
  };
  const redraw = (now = true) => {
    retainSeries(st.current);
    deliverStory(st.current,R);
    deliverEvents(st.current,R);
    syncContacts(st.current);
    fans.observe(st.current);
    st.current.lastReal = Date.now();
    if (now) save(); else dirty.current = true;
    setN((n) => n + 1);
  };
  useEffect(() => {
    const flush = () => { if (dirty.current) save(); };
    const id = setInterval(flush, 1500);
    const hide = () => { if (document.visibilityState === 'hidden') flush(); };
    addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', hide);
    return () => { clearInterval(id); removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', hide); };
  }, []);
  const run: Run = (f) => { f(st.current); redraw(); };
  /** 사건 선택: 판정은 엔진(act.choose)이 끝냄. 결과 창 없이 받은 곳에 남음(DEC-213). */
  const choose: Choose = (inc, opt) => { justAnswered(inc.uid); run((x) => { const r = act.choose(x, inc.uid, opt); if (r) for (const c of x.results.slice(-1)) seen.add(c.id); }); };

  // 실제 시계: 시험판은 게임 1시간 = 실제 3초(DEC-073). 창을 닫았다 열면 지난 만큼 따라잡음.
  useEffect(() => {
    const s = st.current;
    if (seen.size === 0) for (const c of s.results) seen.add(c.id); // 불러온 카드는 다시 굴리지 않음
    if (!FREEZE && s.phase === 'running' && s.lastReal && !storyOpen(s) && !ringing(s) && !(useHandMode(s) && pendingWork(s))) {
      const gameMin = Math.floor((Date.now() - s.lastReal) / (R.realMsPerGameHour / 60));
      if (gameMin > 0) act.tick(s,beforeReply(s,gameMin));
    }
    redraw();
    let acc = 0;
    let paused = FREEZE;
    if (import.meta.env.MODE !== 'release') {
      // 화면 검사용 손잡이: 멈춤 · 다시 흐름 · 분 단위로 직접 흘림
      (window as unknown as { __debutClock?: unknown }).__debutClock = {
        pause: () => { paused = true; },
        resume: () => { paused = false; },
        step: (min: number) => { act.tick(st.current,beforeReply(st.current,min)); redraw(st.current.phase !== 'running'); },
      };
    }
    const id = setInterval(() => {
      if (paused || beforeReply(st.current,1)===0 || st.current.phase !== 'running' || sceneHeld() || storyFront.current || storeFront.current || (useHandMode(st.current) && pendingWork(st.current))) return; // 결과를 보는 동안 · STORE를 보는 동안은 시계를 멈춤
      const wallet = getWallet();
      const rate = speed !== 1 ? speed : canChooseSpeed(wallet, release(), WR) ? wallet.speed ?? 1 : 1;
      acc += (250 * rate) / (R.realMsPerGameHour / 60);
      const whole = Math.floor(acc);
      if (whole > 0) {
        acc -= whole;
        act.tick(st.current,beforeReply(st.current,whole)); redraw(st.current.phase !== 'running');
      } // 일이 끝나면 바로 저장
    }, 250);
    return () => clearInterval(id);
  }, [speed]);

  // STORE는 하단 여섯째 탭(무료판). 지금은 코스튬 상점뿐이고 닫으면 원래 서비스로 돌아감.
  const storeOrigin = useRef<Tab>('today');
  const storyFront = useRef(false); // 이야기 장면을 읽거나 전화를 받는 동안에도 시계를 멈춤(뒤에서 일정이 돌거나 전화가 끼어들지 않게)
  const storyFirst = useRef(false); // 지금 보이는 창이 이야기 장면인가
  const storeFront = useRef(false); // STORE를 보는 동안 게임 시계는 멈춤(진입 전과 같은 시각으로 돌아오게)
  const openStore = () => {
    if (tabRef.current !== 'store') storeOrigin.current = tabRef.current;
    setTab('store');
    scrollTo(0, 0);
  };
  const closeStore = () => { setTab(storeOrigin.current); scrollTo(0, 0); };
  useRealtimeDm(st, redraw); // 실시간 선톡(DEC-152): 자리를 비운 사이 온 멤버 LINK
  const s = st.current;
  wearFrom(s); // DEC-234: 입힌 옷이 모든 상반신에 나오게(ui/wear.ts)
  const recorded=!!s.gallery?.[RECORD_PHOTO];
  const [feeUp,setFeeUp]=useState(0);
  useEffect(()=>{if(!feeUp)return;const t=setTimeout(()=>setFeeUp(0),2500);return ()=>clearTimeout(t)},[feeUp]);
  const [place,setPlace]=useState<string>();
  const placeFrom=useRef<Tab>('today');
  const previous=useRef({s,recorded,last:s.results.at(-1)});
  const latest=s.results.at(-1);
  const [reward,setReward]=useState<GameState|null>(null);
  useEffect(()=>{
    const prior=previous.current;
    if(prior.s!==s) setReward(null);
    else {
      if(recorded&&!prior.recorded) setReward(s);
      if(latest && latest!==prior.last) {
        const start=prior.last?s.results.lastIndexOf(prior.last)+1:0;
        const added=s.results.slice(start).filter(c=>c.work?.task==='ext_fee'&&c.roll);
        if(added.length){
          run(x=>feeMail(x,added.map(c=>c.id)));
          // 상단 자금이 오르는 움직임(DEC-213, 입금 알림 창 대신)
          const sum=added.flatMap(c=>c.changes).reduce((a,x)=>x.unit==='원'&&x.by>0?a+x.by:a,0);
          if(sum>0)setFeeUp(sum);
        }
      }
    }
    previous.current={s,recorded,last:latest};
  },[s,recorded,latest]);
  useEffect(()=>{const home=()=>{setTab('today');scrollTo(0,0)};addEventListener(HOME_EVENT,home);return ()=>removeEventListener(HOME_EVENT,home)},[]);
  useSfxWatch(s); // 상태가 바뀔 때 나는 소리(sfx-watch.ts)
  const chatLocked = !linkOpen(s, R);
  const mailLock = postLock(s);
  const pulseGate = pulseLock(s);
  // DEC-213: 급한 메일 · 기사는 POST · PULSE 화면에서 답함. 답하기 전에는 다른 탭을 막음
  const selected = place ? s.incidents.find(i=>i.uid===place) : undefined;
  const channel = selected && incidentDef(selected.id)?.channel;
  const {tab:placeTab,stale}=incidentRoute(selected,channel,!!mailLock,requestedTab);
  useEffect(()=>{if(stale)setPlace(current=>current===place?undefined:current)},[stale,place]);
  const placeInc = stale ? undefined : selected;
  const placeDone = !!placeInc && placeInc.status !== 'open';
  const placeChannel = placeInc && channel;
  const held = !!placeTab && !placeDone;
  const tabLocked = (t: Tab) => (held && t !== placeTab) || (t !== placeTab && ((t === 'pulse' && !!pulseGate) || (t === 'chat' && chatLocked) || (t === 'mail' && !!mailLock)));
  const tab = tabLocked(requestedTab) ? 'today' : requestedTab;
  const tabRef = useRef<Tab>(tab);
  tabRef.current = tab;
  storeFront.current = tab === 'store';
  useNavigation(tab);
  /** 첫 7일 대화 버튼: 조건은 누를 때 다시 확인된 목적지(core/firstweek.fwResolve). 이동만 함. */
  const goFw = (t: FwTarget) => {
    if ((t.tab === 'chat' && chatLocked) || (t.tab === 'news' && pulseGate)) return;
    if (t.room) setChatWant({ room: t.room, n: (chatWant?.n ?? 0) + 1 });
    setTab(t.tab === 'news' ? 'pulse' : t.tab); // 첫 7일 「소식」 단추 = 홈 A의 PULSE 탭
    scrollTo(0, 0);
    if (t.focus) setTimeout(() => document.querySelector(t.focus === 'casting' ? '.casting' : '.pane-today .choices:not(.fw-acts)')?.scrollIntoView({ block: 'start' }), 60);
  };
  /** 홈 소식 · 사건에서 연 LINK 방: 뒤로 가면 홈으로. */
  useEffect(() => {
    const openLink = (e: Event) => {
      const room = (e as CustomEvent<unknown>).detail;
      if (chatLocked || typeof room !== 'string' || !room) return;
      // 주말 약속 대화(DEC-238)를 LINK 밖에서 열면 뒤로 가기가 온 곳(HOME)으로
      const home = room === INVITE_ROOM && tabRef.current !== 'chat';
      setChatWant(current => ({ room, n: (current?.n ?? 0) + 1, home }));
      setTab('chat');
      scrollTo(0, 0);
    };
    window.addEventListener(LINK_ROOM_EVENT, openLink);
    return () => window.removeEventListener(LINK_ROOM_EVENT, openLink);
  }, [chatLocked]);
  // DEC-370 ① PULSE ↔ LINK 사진첩 「팀」 칸
  useEffect(() => {
    const openAlbum = (e: Event) => {
      if (chatLocked) return;
      const cut = (e as CustomEvent<string | undefined>).detail;
      setChatWant(current => ({ gallery: true, team: true, cut, n: (current?.n ?? 0) + 1 }));
      setTab('chat');
      scrollTo(0, 0);
    };
    const openPost = () => { if (!pulseGate) { setTab('pulse'); scrollTo(0, 0); } };
    window.addEventListener(LINK_ALBUM_EVENT, openAlbum);
    window.addEventListener(PULSE_POST_EVENT, openPost);
    return () => { window.removeEventListener(LINK_ALBUM_EVENT, openAlbum); window.removeEventListener(PULSE_POST_EVENT, openPost); };
  }, [chatLocked, !!pulseGate]);
  const goRoomHome = (room: string) => { if (chatLocked) return; setChatWant({ room, n: (chatWant?.n ?? 0) + 1, home: true }); setTab('chat'); scrollTo(0, 0); };

  const openTeam = (to: TeamWant['to'], id?: string) => {
    setTeamWant(w => ({ to, id, n: (w?.n ?? 0) + 1 }));
    setTab('me');
    scrollTo(0, 0);
  };
  /** 전체 메뉴: 주간표 · PULSE. 잠긴 줄은 여기서도 막음(딥링크 방지). */
  // DEC-225 「팀 기록」: 옛 업무 기록 · 최근 7일 · 목표 · 재화 · 통장의 입구가 모두 여기로
  const [record,setRecord]=useState<RecordStart>();
  // DEC-381 「할 일과 기록」(일정과 보고) · 전체 메뉴의 저장
  const [log,setLog]=useState(false);
  const [saves,setSaves]=useState(false);
  // DEC-369 장면에서 「두 사람 상세」로. 뒤로 가면 온 탭으로
  useEffect(() => onPairDoor((key) => { setRecord(undefined); setLog(false); const from = tabRef.current; openTeam('pair', key); setReturn('rel:pair', () => setTab(from)); }), []);
  const goMenu = (id: MenuId) => {
    if (id === 'save') { setSaves(true); return; }
    if (id === 'record' || id === 'cash') { setRecord(id === 'cash' ? 'money' : 'posters'); return; }
    if (menuItems(s).find((m) => m.id === id)?.locked) return;
    setTab(id === 'weekly' || id === 'front' ? 'today' : 'pulse');
    requestShell(id);
    scrollTo(0, 0);
  };
  /** 회사 통장의 목표 그림(DEC-376): 「회사 성장」으로 갔다가, 거기서 뒤로 가면 통장 */
  const openGrowth = () => {
    const from = tab;
    setRecord(undefined);
    openTeam('growth');
    setReturn('company:growth', () => { setTab(from); setRecord('money'); });
  };
  const screen = screenOf(s, tab);
  useEffect(() => logScreen(st.current, screen), [screen]);
  const sit = situationOf(s, !chatLocked, want);
  useEffect(() => bgmSituation(sit, s.day), [sit, s.day]); // 배경음: 상황 · 날짜가 바뀔 때만(탭을 옮겨도 곡은 그대로, 날마다 후보 곡을 돌림)
  const cpLeft = s.checkpoint.day - s.day;
  const open = s.incidents.filter((i) => i.status === 'open');
  const deadline=dueLink(s);
  const urgent = open.find((i) => i.blocking)??dayStop(s)??(deadline&&(s.phase==='night'||beforeReply(s,1)===0)?deadline:undefined);
  const count: Record<Tab, Badge> = { today: null, chat: chatLocked ? null : linkTabBadge(s), pulse: pulseTabBadge(s), mail: postTabBadge(s), me: followBadge(s), store: null };
  void open; void cpLeft;
  const resetTo = (g: GameState,manual=false) => { if(!manual)store.replace(); setNotice(''); setLog(false); setSaves(false); st.current = enterMain(g); seen.clear(); redraw(); setEpoch((n) => n + 1); };
  setLoader(resetTo);
  const startOver = () => { const g = newStoryGame(Date.now() % 1e9); playLogNewGame(g); resetTo(g); setTab('today'); scrollTo(0, 0); };
  // 개발자 도구는 화면 위에 떠 있는 서랍(한 화면 규칙 DEC-082를 깨지 않게)
  const saveMessage = (warning || notice) && (
    <section role="alert" style={{ position: 'fixed', top: 'max(8px, env(safe-area-inset-top))', left: '50%', transform: 'translateX(-50%)', zIndex: 10000, width: 'min(94vw, 400px)', boxSizing: 'border-box', background: '#242429', color: 'white', padding: '10px 14px', borderRadius: '12px', fontSize: '14px' }}>
      {warning || notice}
      <button style={{ display: 'block', minHeight: '44px', marginLeft: 'auto', color: 'inherit', background: 'transparent' }}
        onClick={() => {
          if (warning === failed) save();
          else if (warning) { muted.current = true; setWarning(''); }
          else setNotice('');
        }}>{warning === failed ? '다시 저장' : '확인'}</button>
    </section>
  );
  const dev = DEV && (
    <details class="devdock">
      <summary>DEV</summary>
      <DevPanel s={s} run={run} speed={speed} setSpeed={setSpeed} reset={() => { const g = newStoryGame(Date.now() % 1e9); playLogNewGame(g); resetTo(g); }} oldFlow={() => { const g = newStoryGame(Date.now() % 1e9, 'select'); playLogNewGame(g); resetTo(g); }} quick={() => { const g = newTestGame(Date.now() % 1e9); playLogNewGame(g); resetTo(g); }} quickFour={() => { const g = newTestGame(Date.now() % 1e9, ['T01', 'T02', 'T03', 'T20']); playLogNewGame(g); resetTo(g); }} />
    </details>
  );
  if (s.opening?.stage === 'prologue' || (s.firstWeek08?.free && !s.naming?.group && !(week1Day(s) && s.day === 0))) {
    return (
      <div class="wrap app solo-wrap">
        <main class="solo">{s.opening?.t4 ? <Prologue4 s={s} run={run} /> : <Prologue run={run} />}</main>
        {dev}{saveMessage}
      </div>
    );
  }
  if (s.opening?.stage === 'select') {
    return (
      <div class="wrap app solo-wrap">
        <header class="sbar"><span class="sb-note">DAY 1 · 출근 첫날</span></header>
        <main class="solo sel-main">{fwPick(s, R) ? <FirstWeek s={s} run={run} go={goFw} /> : <Selection s={s} run={run} />}</main>
        {dev}{saveMessage}
      </div>
    );
  }
  const report = openReport(s); // 월말 노트북: 닫을 때까지 다른 창보다 먼저
  const week1 = openWeekReport(s); // 7일째 대표 첫 주 보고
  // 새 저장(DEC-117): 한 아침에 창은 하나 — 급한 순(사건 · 전화 > 평가 > 보고서 > 장부 > 제안 > 회의), 나머지는 홈 「오늘 할 일」 줄. 옛 저장은 아래 예전 순서 그대로.
  const mk = isFixed4(s) ? morningKinds(s, !chatLocked) : null;
  const pick = mk ? pickMorning(mk, want) : null;
  const todo = pick ? pick.rows.map((k) => ({ key: k, text: k === 'mock' ? SIGNPOST_TEXT.mock.row : MORNING.rows[k as keyof typeof MORNING.rows], on: () => setWant(k) })) : [];
  if (want && mk && !mk.includes(want)) setTimeout(() => setWant(null));
  const field = currentField(s);
  const response = currentResponse(s);
  const showAppointments = tab==='today';
  const promise = showAppointments ? currentPromise(s) : undefined;
  const repair = showAppointments && !promise ? currentRepair(s) : undefined;
  const fieldModal = promise ? <Modal wide key={promise.key}><FandomPromise s={s} scene={promise} run={run}/></Modal> :
    repair ? <Modal wide key={repair.key}><FandomRepair s={s} scene={repair} run={run}/></Modal> :
    response ? <Modal wide key={response.key}><FandomResponse scene={response} s={s} run={run}/></Modal> : field && <ProjectField key={field.job.day} scene={field} run={run}/>;
  const canRecap = tab !== 'store' && !placeDone && !urgent && !pick?.modal && !fieldModal && !ringing(s) && !liveCall(s)
    && s.phase!=='running' && !isBlocked();
  const year = canRecap && annualDue(s) ? s.annual : undefined;
  const graduation = canRecap && !year ? gradStep(s,R) : undefined;
  // DEC-221 공연 당일 화면(한 번)
  const gig = s.concert?.plan;
  const concertDay = !!gig && gig.day === s.day && !gig.live && gig.rescue !== 'cancel';
  const anyModal = !!(s.encoreOpen || year || graduation || fieldModal || pick?.modal || report || week1 || roleMeetingOpen(s) || songMeetingOpen(s) || conceptMeetingOpen(s) || companyOffer(s) || placeDone || urgent || pendingLife(s) || pendingActivity(s) || pendingScene(s) || concertDay || isBlocked());
  storyFront.current = storyOpen(s) || !!fieldModal || pick?.modal === 'call';
  const lifeAct = pendingLife(s) ? <LifeOverlay s={s} run={run} /> : pendingActivity(s) || pendingScene(s) ? <ActivityOverlay s={s} run={run} /> : null;
  // DEC-122 ①: 아침 창이 떠 있는 동안 지난주 요청 결과를 그 창 위에 한 줄로. 창이 닫히면 「봤음」(카드 판 띠도 같이 접힘)
  // DEC-205: 전체 화면인 월말 평가 위에는 띄우지 않음(다음 아침 창에서 보임)
  const askLine = pick?.modal && !(pick.modal === 'evaluation' && openEval(s)?.month) ? morningAskLine(s) : null;
  if (askLine) askShown.current = true;
  const modalNow = pick?.modal ?? null;
  if (!modalNow && askShown.current) { askShown.current = false; setTimeout(() => run((x) => act.raising.seen(x))); }
  const performed = s.concert?.history.find(h=>h.viewed===false);
  const ready = canRecap && !anyModal && !performed && !(reward===s && recorded);
  const chapter = ready ? finalChapter(s) : undefined;
  const chapterPages = chapter && storyPages('final.'+chapter.key,chapter.lines,[],[],[],true);
  const still = !chapter && tab==='today' && ready ? weeklyStill(s) : undefined;
  const follow = ready && !chapter && !still && !log && !saves && !record && tab === 'today' ? searchDue(s) : undefined;
  const finishFollow = () => run(x => { if (x.taeFollow) x.taeFollow.seen = true; });
  const levelUp = !follow && ready && !chapter && !still && !log && !saves && !record && tab === 'today' && levelUpDue(s, R);
  // DEC-232 14:00: 그날 결과가 뜰 때. 급한 일 LINK가 있으면 그 답이 먼저
  const noonNow = !follow && ready && !chapter && !still && !levelUp && !log && !saves && !record && tab === 'today' && s.phase === 'night' && noonDue(s) && !urgentAsks(s).length;
  const finish = (index?:number) => {
    if(!chapter)return;
    run(x=>finishChapter(x,chapter.key,index));
    if(chapter.key==='preview')offerPurchase();
  };
  const finishStill = () => { if(still) run(x=>finishWeeklyStill(x,still.key)); };
  const closePlace = () => setPlace(undefined);
  // 톡 · 단톡은 LINK 탭 안에서(아래 탭이 보임). 끝내면 원래 있던 탭으로
  const talk = placeTab === 'chat' && tab === 'chat' && !placeInc?.story?.door ? placeInc : undefined;
  const endTalk = () => { setPlace(undefined); setTab(placeFrom.current); scrollTo(0, 0); };
  const goPlace = (inc: Incident) => {
    const channel = incidentFor(inc)!.channel;
    if (place !== inc.uid) placeFrom.current = tabRef.current;
    setPlace(inc.uid);
    if (channel === 'dm' || channel === 'group') setTab('chat');
    else if (channel === 'mail') { setBookPost({ id: 'inc:' + inc.uid }); setTab('mail'); }
    else setTab('pulse');
    scrollTo(0, 0);
  };
  const placeView = (inc: Incident | undefined) => {
    if (!inc) return null;
    const def = incidentFor(inc)!, answer = (i: Incident, o: string) => { setPlace(i.uid); choose(i, o); };
    if(inc.story?.door||inc.id.startsWith('door_')){
      const scene=<DoorScene key={inc.uid} s={s} inc={inc} choose={answer} close={closePlace}/>;
      return inc.id==='door_shoot'||inc.id==='door_mirror'?scene:<Modal wide>{scene}</Modal>;
    }
    if(inc.id==='sick'&&inc.chosen==='clinic'&&inc.page8&&!inc.page8.short){
      const page=carePages[inc.members[0]!]!, idx=inc.page8.visit;
      const lines=(idx===undefined?page.visit+'\n'+page.question:page.endings[idx]!).split('\n').map(text=>({who:'',text}));
      return <VnStage key={inc.uid+'/'+idx} state={s} label="병원" chapter="진료 대기" modal="wide" cast={[{id:inc.members[0]!,kind:'member'}]} lines={lines}
        onFinish={idx===undefined?undefined:endTalk} choices={idx!==undefined?undefined:<ol class="choices fw-acts">{page.answers.map((a,n)=><li key={n}><button class="choice k-go fw-go opt" onClick={()=>run(x=>{
          const p=x.incidents.find(i=>i.uid===inc.uid)?.page8;
          if(p&&p.visit===undefined)p.visit=n;
        })}>{a}</button></li>)}</ol>} />;
    }
    if (def.channel === 'system' || (def.channel === 'mail' && mailLock)) return <IncidentScene key={inc.uid} s={s} inc={inc} choose={answer} close={closePlace} />;
    return inc.status === 'open' ? <GoPlace key={inc.uid} inc={inc} tab={tab} go={goPlace} /> : null;
  };
  const article = placeChannel === 'news' && placeInc ? s.inbox.find((m) => m.incident === placeInc.uid)?.id : undefined;
  // 읽던 이야기 장면은 전화가 와도 끝까지 두고, 전화는 그다음에 띄운다
  const keepStory = !!lifeAct && storyFirst.current && pick?.modal === 'call';
  storyFirst.current = !!lifeAct && (keepStory || !pick?.modal && !urgent);
  const fixedModal = !pick ? null
    : keepStory ? lifeAct
    : pick.modal === 'incident' && urgent ? placeView(urgent)
    : pick.modal === 'call' ? <IncomingCall s={s} run={run} onEnd={(room) => s.firstWeek08 && s.day===1 && s.phase==='night' && room==='T01' ? setTab('today') : goFw({ tab: 'chat', room, focus: null })} />
    : pick.modal === 'evaluation' ? <EvalScene s={s} run={run} />
    : pick.modal === 'mock' ? <MockEval s={s} run={run} />
    : pick.modal === 'report' && week1 ? (fwPick(s, R)?.modal ? <FirstWeek s={s} run={run} go={goFw} modal /> : tutPick(s, R, 'report') ? <TutPlay s={s} run={run} go={goFw} slot="report" modal /> : <Modal wide><WeekBook s={s} rep={week1} run={run} /></Modal>)
    : pick.modal === 'ledger' && report ? <Modal wide><MonthBook s={s} rep={report} run={run} /></Modal>
    : pick.modal === 'offer' ? <CompanyScene s={s} run={run} />
    : pick.modal === 'meeting' ? (roleMeetingOpen(s) ? <RoleMeeting s={s} run={run} /> : songMeetingOpen(s) ? <SongWork s={s} run={run} /> : <ConceptMeeting s={s} run={run} />)
    // LINK 답장 마감 직전이라 시계가 선 경우(blocking이 아니라 아침 창 목록엔 없음): 사건 카드를 띄워야 답하고 하루가 이어짐. 없으면 시계만 멈춘 채 아무 안내가 없음
    : urgent && !urgent.blocking ? placeView(urgent)
    : lifeAct ?? fieldModal;
  // DEC-374: 「하루 시작」 뒤 연습실 라이브. 끝난 하루를 보여 주는 동안 연락 · 장면 · 알림은 그 뒤에 뜬다
  const film = livePlay(s);
  if (film) return <div key={'live' + epoch} class="wrap app tab-today"><Offline save={save} /><LiveDay s={s} parts={film} run={run} close={() => run(endLive)} /></div>;
  return (
    <div key={epoch} class={`wrap app tab-${tab} ${feeUp ? 'fee-rise' : ''} ${tab === 'pulse' || tab === 'mail' ? 'tab-news' : ''}`}>
      <Offline save={save} />
      {log&&<WorkLog s={s} run={run} close={()=>setLog(false)} 
        openPost={mailLock?undefined:id=>{setRecord(undefined);setBookPost({id});setTab('mail')}}/>}
      {saves&&<SavesScreen s={s} dev={DEV} load={loadGame} reset={startOver} close={()=>setSaves(false)}/>}
      {levelUp&&<LevelUp s={s} close={()=>run(x=>markLevelSeen(x,R))}/>}
      {(noonNow || partyOf(s)?.open) && <Birthday s={s} run={run} />}
      <ReviewResultHost />
      <StatusBar resources={()=>setRecord('money')} s={s} storeOpen={tab === 'store'} go={goMenu} />
      {record&&<TeamRecord s={s} run={run} start={record} links={{
        close:()=>setRecord(undefined),
        openWeek:()=>{setRecord(undefined);goMenu('weekly')},
        openPick:(day,act)=>{setRecord(undefined);goMenu('weekly');askWeekPick({day,act})},
        openMember:id=>{setRecord(undefined);openTeam('member',id)},
        openProfile:id=>{setRecord(undefined);openTeam('member',id)},
        openGrowth,
        openLog:()=>setLog(true),
        openConcert:()=>{const from=tab;setRecord(undefined);setReturn('concert',()=>{setTab(from);setRecord('money')});openConcertDesk()},
        invest:()=>{setRecord(undefined);run(invite)},
      }}/>}
      {chapter?.key==='preview' && <LastDay s={s} label={chapter.title} lines={chapter.lines} done={()=>finish()} />}
      {chapter && chapterPages && chapter.key!=='preview' && <VnStage key={chapter.key} state={s} enter label={chapter.title} chapter={chapter.title}
        modal="wide" bg={chapter.key==='shoot'?PRACTICE_BG:OFFICE_BG}
        lines={chapterPages.lines} initialStep={chapterPages.resume(chapter.step)} initialSeen={chapterPages.resume(chapter.step)}
        onStep={step=>{(s.opening!.t4!.flags??={})['page:'+chapter.key]=String(chapterPages.save(step));dirty.current=true}}
        choices={chapter.options&&<ol class="choices fw-acts" aria-label="고르기">
          {chapter.options.map((o,i)=><li key={i}><button class="choice k-go fw-go" onClick={()=>finish(i)}>
            <span class="c-label">{o.label}</span></button></li>)}
        </ol>}
        onFinish={chapter.options?undefined:()=>finish()} />}
      {follow && <VnStage key="tae-follow" state={s} enter label="어제 라이브" chapter={follow[0]!}
        modal="wide" bg={PRACTICE_BG} lines={follow.slice(1).map(text=>({who:'',text}))}
        onFinish={finishFollow} onSkip={finishFollow} />}
      {still && <VnStage key={still.key} state={s} enter label={still.title} chapter={still.title}
        modal="wide" bg={['w10','w12'].includes(still.key)?OFFICE_BG:still.key==='w108'?'scene/portrait/backstage.webp':PRACTICE_BG}
        lines={still.lines} onFinish={finishStill} onSkip={finishStill} />}
      {reward===s&&recorded&&!anyModal&&!chatLocked&&canRecap&&<PhotoReward s={s} run={run} leave={album=>{
        setReward(null);
        if(album) {
          setChatWant({gallery:true,n:(chatWant?.n??0)+1});
          setTab('chat');
          scrollTo(0,0);
        }
      }}/>}
      <PurchaseGate s={s} />
      <main class="tabbed">
        {talk && <IncidentTalk key={talk.uid} s={s} inc={talk} choose={(i, o) => { setPlace(i.uid); choose(i, o); }} close={endTalk}
          goRoom={chatLocked ? undefined : (room) => goFw({ tab: 'chat', room, focus: null })} />}
        {!chatLocked && <Keep active={tab === 'chat' && !talk}><Chat active={tab==='chat' && !talk && !anyModal} s={s} run={run} choose={choose} want={chatWant} reset={chatReset} goHome={() => { setTab('today'); scrollTo(0, 0); }} goDay={() => { setTab('today'); scrollTo(0, 0); }} /></Keep>}
        {(!pulseGate || tab === 'mail' || placeTab === 'pulse') && <Keep active={tab === 'pulse' || tab === 'mail'} kind={tab === 'mail' ? 'mail' : 'pulse'}>
        {tab === 'mail'
          ? <Post request={bookPost} clear={()=>setBookPost(null)} s={s} run={run} item={(m) => <MailItem s={s} m={m} choose={choose} />} />
          : <NewsPane s={s} run={run} mode="pulse" choose={choose} article={article ? { id: article, held, leave: placeDone ? endTalk : closePlace } : undefined} goPulse={() => { setTab('pulse'); scrollTo(0, 0); }} item={(m) => <MailItem s={s} m={m} choose={choose} />} />}
        </Keep>}
        <Keep active={tab === 'today'} kind="today">
        <WeekPost.Provider value={mailLock?undefined:id=>{setBookPost({id});setTab('mail')}}><Today s={s} run={run} choose={choose} goChat={() => { if (!chatLocked) setTab('chat'); }} goFw={goFw} goRoom={(room) => goFw({ tab: chatLocked ? 'today' : 'chat', room: chatLocked ? null : room, focus: null })} todo={todo} home={{ goMember: id => openTeam('member', id), goNote: (month=false) => month===true?setRecord('plan'):setLog(true), goRoom: goRoomHome, mailItem: (m) => <MailItem s={s} m={m} choose={choose} /> }} /></WeekPost.Provider>
        </Keep>
        <aside>
          <Keep active={tab === 'me'}><MePane want={teamWant} openBank={()=>setRecord('money')} openPlan={()=>setRecord('plan')} openWeek={()=>goMenu('weekly')} openLog={()=>setLog(true)} openOfficeWeek={()=>{goMenu('weekly');setReturn('weekly',()=>openTeam('company'))}} goHome={()=>setTab('today')} openPost={mailLock ? undefined : id=>{setBookPost({id});setTab('mail')}} goRoom={chatLocked ? undefined : (id) => { setChatWant({ room: id, n: (chatWant?.n ?? 0) + 1 }); setTab('chat'); scrollTo(0, 0); }} s={s} run={run} dev={DEV} load={(g:GameState,manual=false) => { playLogLoaded(g); resetTo(g,manual); setTab('today'); }} reset={startOver} /></Keep>
          {tab === 'store' && <Storefront s={s} run={run} close={closeStore} />}
        </aside>
      </main>
      {!!feeUp && <p class="fee-up" aria-hidden="true">+{money(feeUp)}</p>}
      {dev}{saveMessage}
      {!(s.firstWeek08&&s.day<2)&&<Coach s={s} run={run} />}
      <LightsCoach s={s} run={run} />
      <FirstWeekLights s={s} run={run} />
      {tab!=='today'&&tab!=='store'&&tab!=='chat'&&tab!=='pulse'&&tab!=='me'&&tab!=='mail'&&<ReturnBar s={s} home={()=>setTab('today')}/>}
      <nav class="mtabs" aria-label="화면">
        {TABS.filter(([t]) => t !== 'store' || !paidMode()).map(([t, label]) => {
          const locked = tabLocked(t);
          const complete = t==='today' && (tab==='chat'||tab==='pulse'||tab==='me'||tab==='mail') &&
            s.studio?.started===s.day && (s.phase==='night'||!!pendingWork(s));
          return (
            <button key={t} data-tab={t} class={tab === t ? 'on' : ''} aria-current={tab === t ? 'page' : undefined} disabled={locked} onClick={() => moveTab(() => { clearReturn(); if (placeDone) setPlace(undefined); if (t === 'store') { if (tab !== 'store') openStore(); return; } if (t === 'today') requestShell('home'); if (t === 'chat') setChatReset((n) => n + 1); setTab(t); scrollTo(0, 0); })}>
              <PixelIcon name={TAB_ICON[t]} class="mt-ico" />{label}
              {complete ? <small class="home-complete">완료</small> : t === 'pulse' && pulseGate ? <small class="tutorial-lock">{pulseGate === 'day2' ? 'DAY 2' : '연습 후'}</small> : t === 'mail' && mailLock ? <small class="tutorial-lock">{mailLock === 'day2' ? 'DAY 2' : '배치 후'}</small> : locked && !held ? (s.opening?.t4?.script ? <small class="tutorial-lock">초대 후</small> : <TutorialLock day={unlockDay(s, 'link', R)} />) : <BadgeMark b={count[t]} />}
            </button>
          );
        })}
        <ReportTab />
      </nav>
      <FxStage s={s} />
      <OutfitNotice s={s} quiet={!anyModal && !tutPending(s, R)} />
      {!anyModal && <ConcertHost s={s} run={run} />}
      {fans.banner}
      {askLine && <p class="morning-ask" role="status">{askLine}</p>}
       {s.chat?.call?.status==='done'&&s.chat.call.receipt ? <IncomingCall s={s} run={run} onNote={()=>setLog(true)}/> : s.encoreOpen && bookmark(s) ? <OneSong s={s} run={run} leave={()=>run(act.leaveEncore)}/> : year ? <YearFinale s={s} run={run} done={()=>run(act.finishYear)}/> : graduation && graduation!=='song' ? <GradFinale s={s} run={run} step={graduation}/>
        : performed ? <ConcertRecap key={performed.day} s={s} run={run} r={performed}/> : placeDone ? placeView(placeInc) : pick ? fixedModal : report
        ? <Modal wide>
            <MonthBook s={s} rep={report} run={run} />
          </Modal>
        : week1
        ? (fwPick(s, R)?.modal ? <FirstWeek s={s} run={run} go={goFw} modal /> : tutPick(s, R, 'report') ? <TutPlay s={s} run={run} go={goFw} slot="report" modal /> : <Modal wide><WeekBook s={s} rep={week1} run={run} /></Modal>)
        : roleMeetingOpen(s)
        ? <RoleMeeting s={s} run={run} />
        : songMeetingOpen(s)
        ? <SongWork s={s} run={run} />
        : conceptMeetingOpen(s)
        ? <ConceptMeeting s={s} run={run} />
        : companyOffer(s)
        ? <CompanyScene s={s} run={run} />
        : urgent
        ? placeView(urgent)
        : pendingLife(s) ? <LifeOverlay s={s} run={run} />
        : concertDay ? <ConcertLive s={s} run={run} />
        : pendingActivity(s) || pendingScene(s) ? <ActivityOverlay s={s} run={run} /> : fieldModal ?? (!chatLocked && <IncomingCall s={s} run={run} onEnd={(room) => s.firstWeek08 && s.day===1 && s.phase==='night' && room==='T01' ? setTab('today') : goFw({ tab: 'chat', room, focus: null })} />)}
    </div>
  );
}

const nameOf = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? '시스템';

/** 현장 사건: VN 장면에서 고르고(DEC-194) 그 자리에서 답 · 관계 연출(DEC-195) · 바뀐 값 한 줄. 누르면 넘어감. */
function IncidentScene({ s, inc, choose, close }: { s: GameState; inc: Incident; choose: Choose; close: () => void }) {
  const def = incidentFor(inc)!;
  const done = inc.status !== 'open';
  const m = s.inbox.find((x) => x.incident === inc.uid);
  const who = s.members.find((x) => x.id === inc.members[0]);
  const reply = replyOf(s, inc), card = cardOf(s, inc);
  const said = (xs: SceneLine[] = []): VnLine[] => xs.map((l) => ({ who: l.who, name: l.name ?? s.members.find((x) => x.id === l.who)?.name ?? '', text: l.text }));
  const picked = done ? def.options.find((o) => o.id === inc.chosen)?.after : undefined;
  const cast = [...new Set([who?.id, ...[...(def.scene ?? []), ...def.options.flatMap((o) => o.after ?? [])].map((l) => l.who)])].filter((id): id is string => s.members.some((x) => x.id === id));
  const lines: VnLine[] = inc.taeSearch ? searchIntro.map(text=>({who:'',text})) : inc.page8?(m?.text??def.title).split('\n').map(text=>({who:'',text})):[{ who: '', text: m?.text ?? def.title }, ...said(def.scene)];
  if (done) {
    lines.push({ who: 'manager', name: '', text: answerLabel(inc) }, ...said(picked));
    if (inc.taeSearch && inc.status === 'done') {
      for (const text of searchAnswer(inc.chosen)?.after ?? []) lines.push({ who: '', text, storyCut: dialogueCut('tae.' + inc.chosen, text) });
    }
    if (reply && who) lines.push({ who: who.id, name: who.name, text: reply.text });
    const rel = (card?.rel ?? []).map((d) => ({ ...d, name: given(s.members.find((x) => x.id === d.id)?.name ?? '') }));
    if (rel.length) lines.push({ who: '', text: '', kind: 'result', rel });
    const rows = changeLines(s, card?.changes ?? []);
    if (rows.length) lines.push({ who: '', kind: 'note', text: rows.map((r) => (r.who !== '나' && rows.filter((x) => x.who && x.who !== '나').length > 1 ? r.who + ' ' : '') + r.text).join(' · ') });
  }
  return <VnStage state={s} label={def.title} chapter={def.title} modal="wide" bg={routed('INC/'+inc.id,s.minute) ?? PRACTICE_BG}
    attrs={{ 'data-inc-place': '', 'data-inc-done': inc.status }}
    cast={cast.map((id) => ({ id, kind: 'member' as const }))} lines={lines} onFinish={done ? close : undefined}
    choices={done ? undefined : <ol class="choices fw-acts" aria-label="고르기">
      {def.options.filter((o) => allows8(s,inc,o.id,R)&&(!inc.page8||o.id!=='hold')&&!optionBlock(s, o, R)?.hide).map((o) => { const note = optionNote(s, inc, o); return <li key={o.id}>
        <button class="choice k-go fw-go opt" disabled={!optionOpen(s, o, R)} onClick={() => choose(inc, o.id)}>
          <span class="c-body"><span class="c-label">{o.label}</span>{note && <span class="c-sub">{note}</span>}</span></button></li>; })}
    </ol>} />;
}

function Modal({ urgent, wide, onClose, children }: { urgent?: boolean; wide?: boolean; onClose?: () => void; children: preact.ComponentChildren }) {
  useEffect(() => { playIfQuiet('open', 150); }, []); // 창이 뜰 때(다른 소리가 이미 났으면 양보)
  const root = useRef<HTMLDivElement>(null);
  // 닫기가 없는 창(보고서 · 결산)에서 뒤로 가기: 페이지를 벗어나지 않고 「잠시 멈춤」. 안에 장면이 있으면 장면 쪽이 먼저 받음
  const hold = useScenePause(root, { home: false, close: onClose, depth: 10 });
  return (
    <div ref={root} class={`modal ${urgent ? 'urgent' : ''} ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true">
      <div class="modal-card">{children}</div>
      {hold.dialog}
    </div>
  );
}

/** 메일 · 기사 · 알림 한 건의 안쪽(보낸 이 · 글 · 칩 · 사건 선택지). 업무폰 목록과 브리핑 피드가 같이 씀. */
export function MailItem({ s, m, choose, meta }: { s: GameState; m: Message; choose: Choose; meta?: ReturnType<typeof mailMeta> }) {
  const [pending,setPending]=useState<string>();
  const [scene,setScene]=useState(false);
  const mm = meta ?? mailMeta(s, m);
  const inc = m.incident ? s.incidents.find((i) => i.uid === m.incident) : undefined;
  const selected=inc && pending && m.channel==='news' && incidentFor(inc)?.options.find(o=>o.id===pending);
  const hint=inc && selected ? pressHint(s,inc.id,R) : null;
  return (
    <>
      <div class="who">{nameOf(s, m.from)} <span class="muted">{fmtDay(s, m.day)} <Clock min={m.minute} /></span></div>
      <div class="bubble">{m.text}</div>
      {(mm.record || mm.answer || mm.src) && (
        <div class="rel">
          {mm.record && <span class="chip">사내 기록</span>}
          {mm.src && <span class="chip src">업무 · {mm.src.label} · DAY {mm.src.day + 1}</span>}
          {mm.answer === 'need' && <span class="chip need">답 필요</span>}
          {mm.answer === 'done' && <span class="chip">답함</span>}
          {mm.answer === 'expired' && <span class="chip">시한 지남</span>}
          {mm.deadline !== null && <span class="chip">기한 {fmtDay(s, Math.floor(mm.deadline / 1440))} <Clock min={mm.deadline % 1440} /></span>}
        </div>
      )}
      {inc && incidentFor(inc)?.channel === 'system' ? <>
        <button class="opt" onClick={()=>setScene(true)}><span>{incidentFor(inc)!.title}　›</span></button>
        {scene && <IncidentScene s={s} inc={inc} choose={choose} close={()=>setScene(false)} />}
      </> : inc && inc.status === 'open' && (selected ?
        <div class="sc-confirm">
          <strong>{selected.label}</strong>
          {hint && <p>{hint.lines.find(l=>l.id===pending)?.text}</p>}
          {hint && pending==='cover' && <p>{hint.money
            ? '회사 잔고 '+(s.company.balance/10000).toLocaleString('ko-KR')+'만 원 → '+((s.company.balance-hint.cost)/10000).toLocaleString('ko-KR')+'만 원'
            : '회사 잔고가 부족해 인맥을 씁니다. 회사 신임이 줄어듭니다.'}</p>}
          <Fx text={optionHint(s,selected,inc.members,R)} />
          <div><button onClick={()=>setPending(undefined)}>다시 선택</button>
          <button disabled={!optionOpen(s,selected,R)} onClick={()=>choose(inc,selected.id)}>대응 확정</button></div>
        </div> :
        <Options s={s} inc={inc} choose={m.channel==='news'?(_,id)=>setPending(id):choose} compact blind={m.channel==='mail'} />)}
      {inc && inc.status !== 'open' && incidentFor(inc)?.channel !== 'system' && <IncidentDone s={s} inc={inc} />}
      {m.id.startsWith('fee:') && <FeeRows s={s} id={m.id.slice(4)} />}
    </>
  );
}

function FeeRows({ s, id }: { s: GameState; id: string }) {
  const c = s.results.find((x) => x.id === id);
  return c ? <ChangeLines s={s} changes={c.changes} /> : null;
}

function Options({ s, inc, choose, compact, blind }: { s: GameState; inc: Incident; choose: Choose; compact?: boolean; /** 고르기 전에는 무엇이 오르는지 보이지 않음(DEC-213) */ blind?: boolean }) {
  const def = incidentFor(inc)!;
  return (
    <div class={`opts ${compact ? 'compact' : ''}`}>
      {def.options.map((o) => {
        const open = optionOpen(s, o, R);
        const p = o.check ? chance(s, { ...o.check, members: inc.members }, R) : null;
        return (
          <button key={o.id} class="opt" disabled={!open} onClick={() => choose(inc, o.id)}>
            <span class="opt-main"><span>{o.label}</span>{blind ? open && optionNote(s, inc, o) && <small>{optionNote(s, inc, o)}</small> : <><Fx text={optionHint(s, o, inc.members, R)} />{rewardHint(o)&&<small class="st-reward">{rewardHint(o)}</small>}</>}</span>
            {!blind && open && p !== null && <span class="pct">{SKILL_NAME[o.check!.skill]} 판정 {gutText(p)}</span>}
            {!open && <span class="lock">{needText(o.need)}</span>}
          </button>
        );
      })}
    </div>
  );
}

// ── 오늘 ───────────────────────────────────────────
function Today({ s, run, choose, goChat, goFw, goRoom, todo, home }: { s: GameState; run: Run; choose: Choose; goChat: () => void; goFw: (t: FwTarget) => void; goRoom: (room: string | null) => void; todo: { key: string; text: string; on: () => void }[]; home: HomeLinks }) {
  // 확인 전 주말 장면이 있으면 그것부터(효과는 이미 반영됨). 첫 주말(DAY 6 · 7)도 그날 바로 — 다음 날까지 남으면 닫을 수 없음
  if (s.pendingScene) return <section class="today pane pane-today is-scene"><WeekendScene s={s} run={run} /></section>;
  if(firstWeekend(s)){
    const weekend=s.firstWeek08?.weekend;
    const slot=weekend?.day===s.day&&weekend.pm?'night':'morning';
    if(tutPick(s,R,slot))return <section class="today pane pane-today is-scene"><TutPlay s={s} run={run} go={goFw} slot={slot}/></section>;
    return <section class="today pane pane-today is-scene"><div class="scene wf2 is-home"><WeekendRoom s={s} run={run} openRoom={home.goRoom}/></div></section>;
  }
  const open = s.incidents.filter((i) => i.status === 'open');
  const light = open.filter((i) => !i.blocking); // 급한 사건은 화면 가운데 모달로
  const today = s.results.filter((c) => c.day === s.day).slice().reverse();
  const extraCards = today.filter(c=>!c.work || s.phase!=='night');
  const showResults = (s.phase !== 'morning' && s.phase !== 'queue') || today.length > 0;
  // 하루 업무 카드(DEC-078) · 장면 화면(DEC-080): 업무 큐가 열린 뒤 활동기 하루는 글 + 선택지 장면
  // 창업 첫날(DEC-081): 셀렉을 마친 날은 인사만 하고 마침
  if (inOpening(s) && s.opening.stage === 'play' && !featureOpen(s, 'queue', R) && (s.phase === 'morning' || s.phase === 'queue')) {
    return <section class="today pane pane-today is-scene"><FirstWeek s={s} run={run} go={goFw} /><FirstDayTeam s={s} run={run} /></section>; // 팀 소개 카드(DEC-100 P0-1)
  }
  if (fixedIntroView(s)) return <section class="today pane pane-today is-scene"><FixedIntro s={s} run={run} /></section>; // 첫 출근 · 단체 인사(DEC-114)
  if (useHandMode(s)) {
    return (
      <section class="today pane pane-today is-scene">
        <FirstWeek s={s} run={run} go={goFw} />
        <TutPlay s={s} run={run} go={goFw} slot={s.phase === 'night' ? 'night' : 'morning'} />
        <DayHand s={s} run={run} goChat={goChat} goRoom={goRoom} todo={todo} home={home} after={<>
          {castVisible(s, R) && s.phase !== 'running' && <Casting s={s} run={run} />}
          {extraCards.length > 0 && s.phase !== 'night' && ( // 밤에는 메뉴 「업무 기록」에 있음(DEC-213)
            <details class="more-results">
              <summary>{HAND_DATA.home.resultMore} ({extraCards.length})</summary>
              {extraCards.map((c) => <Card key={c.id} c={c} s={s} />)}
            </details>
          )}
        </>} />
      </section>
    );
  }
  return (
    <section class="today pane pane-today">
      {light.length > 0 && (
        <div class="incidents">
          {light.map((inc) => <IncidentCard key={inc.uid} s={s} inc={inc} choose={choose} />)}
        </div>
      )}
      {(s.phase === 'morning' || s.phase === 'queue') && <Planner s={s} run={run} />}
      {castStage(s, R) && s.phase !== 'running' && <Casting s={s} run={run} />}
      {s.phase === 'running' && s.running && <Running s={s} />}
      {s.phase === 'night' && (
        <>
          <h2>밤 정산</h2>
          {open.length > 0 && <p class="hint">밤까지 답하지 않으면 멤버가 직접 결정해요.</p>}
          <button class="primary" onClick={() => gateDay(s, run, (x) => act.endDay(x))}>하루 마치기</button>
        </>
      )}
      {showResults && (
        <>
          <h2>오늘 결과 <span class="muted">{today.length}건</span></h2>
          {today.length === 0 ? <p class="muted">오늘 완료한 업무가 없어요.</p> : today.map((c) => <Card key={c.id} c={c} s={s} />)}
        </>
      )}
    </section>
  );
}

function IncidentCard({ s, inc, choose }: { s: GameState; inc: Incident; choose: Choose }) {
  const def = incidentFor(inc)!;
  const msg = s.inbox.find((m) => m.incident === inc.uid);
  const dl = dueOf(s, inc) - s.day * 1440;
  // DEC-197 「일이 있는 날」: 하루 진행이 이 일에서 멈춤. 고르면 남은 시간을 이어 감
  const stopped = dayStop(s)?.uid === inc.uid;
  const today = dayHeld(s) && !inc.blocking; // 그날 끝까지 기다리는 일
  const hhmm = (m: number) => vnClock({ day: 0, minute: m }).split(' · ')[1];
  const head = (
    <>
      {inc.blocking && <p class="stop">급한 연락이 와서 시간이 멈췄어요. 답장하면 다시 흘러요.</p>}
      <div class="inc-head"><b>{def.title}</b>{inc.members.length > 0 && <span class="muted"> — {inc.members.map((id) => nameOf(s, id)).join(' · ')}</span>}
        <span class="muted small"> · {today ? '오늘 안' : <>{dl >= 1440 ? '내일' : <Clock min={dl} />}까지</>}</span></div>
    </>
  );
  return (
    <div class={`inc ${inc.blocking ? 'urgent' : ''}`}>
      {head}
      <p class="inc-text">{msg?.text}</p>
      <PressNote s={s} inc={inc} />
      <Options s={s} inc={inc} choose={choose} />
    </div>
  );
}

function Planner({ s, run }: { s: GameState; run: Run }) {
  const [area, setArea] = useState(AREAS[0]!);
  const [taskId, setTaskId] = useState<string>(TASKS.find((t) => t.area === AREAS[0])!.id);
  const [apprId, setApprId] = useState<string | null>(null);
  const [pick, setPick] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const t = taskDef(taskId)!;
  const apprOpen = featureOpen(s, 'approach', R); // 첫 주: 방식 고르기는 셋째 날부터, 그 전엔 기본 방식
  const effAppr = apprOpen ? apprId : (t.approaches.find((a) => approachOpen(s, a, R))?.id ?? null);
  const appr = t.approaches.find((a) => a.id === effAppr) ?? null;
  const used = queueMinutes(s) + (s.minute - R.dayStartMinute); // 캐스팅에 쓴 시간 포함
  const toggle = (id: string) => { setErr(null); setPick((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-Math.max(1, t.arity)))); };
  const chooseTask = (x: TaskDef) => { setTaskId(x.id); setApprId(null); setPick((p) => (x.arity ? p.slice(-x.arity) : [])); setErr(null); };
  const ready = appr && pick.length === t.arity;
  const add = () => run((x) => { const e = act.enqueue(x, taskId, effAppr!, pick); setErr(e); if (!e) setApprId(null); });
  const tips = tipsLeft(s, R);
  const brief = (
    <>
      <h2>아침 브리핑</h2>
      <ul class="brief">{s.briefing.map((b, i) => <li key={i}>{b}</li>)}</ul>
      {tips && <button class="ghost" onClick={() => run((x) => act.skipTips(x))}>안내 건너뛰기(모든 기능 열기)</button>}
    </>
  );
  if (!featureOpen(s, 'queue', R)) {
    return (
      <>
        {brief}
        <p class="hint">업무 큐는 내일 열린다. 오늘은 사람을 구하는 날.</p>
      </>
    );
  }

  return (
    <>
      {brief}

      <h2>업무 고르기 <span class="muted">오늘 <Dur min={used} /> / <Num value={R.workdayMinutes / 60} unit="시간" /></span></h2>
      <div class="tabs areas">
        {AREAS.map((a) => <button key={a} class={a === area ? 'on' : ''} onClick={() => { setArea(a); chooseTask(TASKS.find((x) => x.area === a)!); }}>{a}</button>)}
      </div>
      <div class="tasks">
        {TASKS.filter((x) => x.area === area).map((x) => (
          <button key={x.id} class={`task ${x.id === taskId ? 'on' : ''}`} onClick={() => chooseTask(x)}>
            <b>{x.name}</b>
            <span class="muted small"><Dur min={x.minutes} /> · {x.arity ? <>멤버 <Num value={x.arity} unit="명" /></> : '멤버 없이'} · {SKILL_NAME[x.skill]} <Num value={skillLevel(s, x.skill, R)} unit="단계" /></span>
          </button>
        ))}
      </div>

      {t.arity > 0 && (
        <>
          <h3>누구와</h3>
          <div class="row">
            {s.members.map((m) => <button key={m.id} class={pick.includes(m.id) ? 'on' : ''} onClick={() => toggle(m.id)}>{m.name}</button>)}
          </div>
        </>
      )}

      {apprOpen && <h3>어떻게</h3>}
      {apprOpen && <div class="approaches">
        {t.approaches.map((a) => {
          const openA = approachOpen(s, a, R);
          const p = taskChance(s, { task: t.id, approach: a.id, members: pick.length === t.arity ? pick : [] }, R);
          const min = taskMinutes({ task: t.id, approach: a.id });
          return (
            <button key={a.id} class={`appr ${a.id === apprId ? 'on' : ''}`} disabled={!openA} onClick={() => { setApprId(a.id); setErr(null); }}>
              <span>{a.label}</span>
              {openA
                ? <span class="pct">{gutText(p)} · <Dur min={min} /></span>
                : <span class="lock">{approachLock(s, a, R)}</span>}
            </button>
          );
        })}
      </div>}
      <p class="hint">
        {!appr ? '방식을 고르세요. 성공 가능성은 내 기술 단계 · 자질 · 멤버와의 사이로 정해진다.'
          : pick.length < t.arity ? `멤버를 ${t.arity - pick.length}명 더 고르세요.`
            : `${t.name}${apprOpen ? ' · ' + appr.label : ''}${pick.length ? ' — ' + pick.map((id) => nameOf(s, id)).join(' · ') : ''}. 「큐에 넣기」를 누르세요.`}
      </p>
      <button disabled={!ready} onClick={add}>큐에 넣기</button>
      {err && <p class="err">못 넣음: {ERR_TEXT[err] ?? err}</p>}

      <h2>오늘 큐 <span class="muted">{s.queue.length}건</span></h2>
      <ol class="queue">
        {s.queue.map((o) => {
          const d = taskDef(o.task)!;
          return (
            <li key={o.uid}>
              <b>{d.name}</b> · {d.approaches.find((a) => a.id === o.approach)?.label}
              {o.members.length > 0 && <> — {o.members.map((id) => nameOf(s, id)).join(' · ')}</>}
              <span class="muted small"> {apprOpen ? <>{gutText(taskChance(s, o, R))} · </> : ''}<Dur min={taskMinutes(o)} /></span>
              <button class="ghost" onClick={() => run((x) => act.dequeue(x, o.uid))}>빼기</button>
            </li>
          );
        })}
      </ol>
      <div class="row">
        <button class="primary" disabled={s.queue.length === 0} onClick={() => run((x) => act.start(x))}>업무 시작</button>
        {s.queue.length === 0 && <button class="ghost" onClick={() => gateDay(s, run, (x) => { act.start(x); act.endDay(x); })}>업무 없이 하루 쉬기</button>}
      </div>
    </>
  );
}

function Running({ s }: { s: GameState }) {
  const r = s.running!;
  const d = taskDef(r.order.task)!;
  const p = ((s.minute - r.startedAt) / Math.max(1, r.endsAt - r.startedAt)) * 100;
  return (
    <>
      <h2>진행 중</h2>
      <p>
        <b>{d.name}</b> · {d.approaches.find((a) => a.id === r.order.approach)?.label}
        {r.order.members.length > 0 && <> — {r.order.members.map((id) => nameOf(s, id)).join(' · ')}</>}
        <span class="muted"> · <Clock min={r.endsAt} /> 끝</span>
      </p>
      <div class="progress"><span style={{ width: `${Math.min(100, p)}%` }} /></div>
      <p class="muted small">남은 큐 {s.queue.length}건 · 기다리는 동안 업무폰에 연락이 온다.</p>
    </>
  );
}

const ERR_TEXT: Record<string, string> = {
  시간: '오늘 업무 시간(14시간)을 넘어요. 큐에서 하나를 빼세요.',
  인원: '이 업무의 인원 수와 고른 멤버 수가 달라요.',
  '중복 인원': '같은 멤버를 두 번 골랐어요.',
  단계: '업무가 이미 진행 중이에요.',
  잠김: '이 방식은 기술 단계가 모자라요.',
};


// ── 결과 카드 · 주사위 연출 ─────────────────────────
// 주사위 값은 엔진이 이미 굴린 것(c.roll). 화면은 숫자를 빠르게 바꾸다 그 값에 멈출 뿐, 난수를 만들지 않는다.
const DICE_MS = 900; // 사건 선택
const DICE_SHORT_MS = 450; // 업무 결과

/** 결과 카드. 처음 보는 카드면 짧은 주사위 연출 뒤 본문이 열림. */
function Card({ c, s }: { c: ResultCard; s: GameState }) {
  const [fresh] = useState(() => !seen.has(c.id) && c.work?.task!=='ext_fee');
  const [open, setOpen] = useState(!fresh || !c.roll || REDUCED);
  useEffect(() => { seen.add(c.id); }, []);
  return (
    <div class={`rcard ${fresh && !REDUCED ? 'enter' : ''} ${c.strong ? 'strong' : ''} ${open ? `g-${c.roll?.grade ?? 'none'}` : 'g-none'}`}>
      <div class="rc-head"><b>{c.title}</b>{c.approach && <span class="chip">{c.approach}</span>}<span class="muted small"><Clock min={c.minute} /></span></div>
      {c.roll && !open && <DiceFX roll={c.roll} ms={fresh ? (c.strong ? DICE_MS : DICE_SHORT_MS) : 0} onDone={() => setOpen(true)} />}
      {open && <CardBody c={c} s={s} />}
    </div>
  );
}

const CardBody = ResultBody;


// ── 나: 저장 파일 내보내기 · 불러오기(데이터 손실 대비, con-05-uxui §0-4) ──
