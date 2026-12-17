import { GroupLevel } from './GroupLevel';
import {PhotoHome} from './PhotoHome';
import {HomeRoom} from './HomeRoom';
import {weeklyProgress} from '../core/studio';
import { useBack } from './navigation';
import { Sheet as ModalSheet, Card, Notice } from './kit';
// 첫 팀의 주간표는 HOME 06, 다른 편성과 손패는 기존 홈 A를 쓴다.
// 값 계산은 home-view.ts, 이 파일은 그리기와 화면 안 이동(상세 화면 · 바텀시트)만. 엔진 상태는 받은 것만 읽고, 일정을 바꾸는 일은 호출하는 쪽(DayHand)이 준 함수로만 한다.
// 바텀시트는 둘뿐: 재화 · 능력치 보기, 일정 넣기 확인. 소식 상세는 전체 화면(뒤로 있음). 숨김 값은 받지도 내지도 않음.
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { calOf, weekday } from '../core/calendar';
import { points } from '../core/points';
import { PRESSURE_TEXT } from '../core/pressure-state';
import { RECOG_TEXT, nextDoor } from '../core/recognition-state';
import { todayGoal } from '../core/today';
import { WordReview } from './pulse/WordReview';
import { pulseView, reviewMail } from '../core/feed';
import type { GameState, Message } from '../core/model';
import { effectLines, settleView } from '../core/offer-card';
import { taskMinutes } from '../core/tasks';
import { durationText } from '../core/offer-card';
import { F, R } from '../game';
import { BadgeMark } from './BadgeMark';
import { followBadge } from './badges';
import { FaceCrop, MainBar, PickHead } from './DayParts';
import { StatusBand } from './HomeBits';
import { HT, type HeroView, type NewsItem, type ResView, type SchedSlot } from './home-view';
import { portraitUrl } from './Face';
import { DDay, Money, Num } from './num';
import { PostBody } from './post-body';
import { ForecastTag } from './Signpost';
import { chatTotal } from '../core/wallet';
import { attendBadge, pendingReward, useWallet } from './wallet-store';
import { GiftIcon } from './GiftIcon';
import { requestMePage } from './me-nav';
import { rewardAlertsOn, useShellRequest } from './shell-nav';
import { VigorChip } from './VigorGate';

import './home.css';
import {headerLevel,weekTitle,exactWon} from './week-header';
import {linkOpen} from '../core/chat';

function ChatChip() {
  const wallet = useWallet();
  const count = chatTotal(wallet).toLocaleString('ko-KR');
  const detail = '유상 '+wallet.chat+'장 · 무상 '+wallet.chatFree+'장';
  return <span class="ticket-count" title={detail} aria-label={'LINK 대화권 '+count+'장 · '+detail}>
    <Ico d="M2 5H22V10Q18 12 22 14V19H2V14Q6 12 2 10ZM16 6V9M16 10V14M16 15V18"/>
    <b>{count}</b>장
  </span>;
}

type Run = (f: (s: GameState) => unknown) => void;
const WD = ['월', '화', '수', '목', '금', '토', '일'];

/** 작은 선 아이콘(시안 모양, currentColor). */
const Ico = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const ICON = {
  note: 'M4 3H20V21H4ZM2 8H6M2 16H6M14 3V11L16 9L18 11V3',
  fans: 'M4 21V18Q4 14 12 14T20 18V21M8 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0',
  money: 'M3 7H21V19H3ZM7 7V4H17V7M16 12H21V15H16Z',
  arrow: 'M4 12H20M13 5L20 12L13 19',
};

// ── 바텀시트(공통) ───────────────────────────────────────
export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: ComponentChildren }) {
  return (
    <ModalSheet class="hm-sheet" label={label} onDismiss={onClose}>
      <header class="hm-sheet-head"><b>{label}</b><button type="button" class="hm-x" aria-label={HT.res.close} onClick={onClose}>×</button></header>
      <div class="hm-sheet-body">{children}</div>
    </ModalSheet>
  );
}

// ── 윗줄 ─────────────────────────────────────────────────
function DDayText({ r }: { r: ResView['dday'] }) {
  if (r.kind === 'debut') return <em class="hm-dd"><DDay n={r.n} /></em>;
  if (r.kind === 'goal') return <em class="hm-dd">{r.done ? HT.res.goalDone.replace('{평가}', r.name) : <DDay n={r.n} />}</em>;
  return <em class="hm-dd">{`${r.year}년차`}</em>;
}

/** 윗줄 전체 메뉴(UX 인계 02-shell): 주간표 · 수첩 · BUZZ · SCOOP · 출석으로 바로 감. 스토어는 하단 STORE 탭 하나만(윗줄 중복 입구 없앰). 오늘 받을 보상이 있으면 점. */
function MenuBtn({ onMenu, alert }: { onMenu: () => void; alert: boolean }) {
  const pending = alert && !!attendBadge(useWallet());
  return (
    <button type="button" class="hm-menu" data-home-menu aria-haspopup="dialog" aria-label={pending ? '전체 메뉴 · 오늘 받을 보상' : '전체 메뉴'} onClick={onMenu}>
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
      메뉴{pending && <i />}
    </button>
  );
}

/** HOME 「오늘 받을 보상」 안내: 첫 접속 자동 창 대신(사용자 확정 2026-12-16). 누르면 출석 달력. 다 받았거나 튜토리얼 중이면 안 보임. */
function RewardNotice({ s }: { s: GameState }) {
  const n = pendingReward(useWallet());
  if (!n || !rewardAlertsOn(s)) return null;
  return (
    <button type="button" class="hm-reward fl-surface" data-home-reward onClick={() => requestMePage('attend')}>
      <GiftIcon /><span>오늘 받을 보상</span><b>+{n}장</b><span aria-hidden="true">›</span>
    </button>
  );
}

export function HomeHeader({s,res,onNote,onRes,onMenu,inNote}: {
  s:GameState; res:ResView; onNote:()=>void; onRes:()=>void; onMenu:()=>void; inNote:boolean;
}) {
  const level=headerLevel(s,R);
  const wd = WD[weekday(s.day, calOf(s,F))];
  return (
    <header class="sbar hm-head ux-head">
      <div class="hm-top">
        <span class="hm-day" data-game-day={s.day+1}><b>{weekTitle(s)}</b><span>{wd}요일</span></span>
        <MenuBtn onMenu={onMenu} alert={rewardAlertsOn(s)} />
        <button type="button" class="hm-note" data-home-note aria-pressed={inNote} onClick={onNote}>
          <Ico d={ICON.note}/>{HT.header.notebook}<BadgeMark b={followBadge(s)}/>
        </button>
      </div>
      <div class="hm-stats">
        <button type="button" class="hm-res" data-home-res aria-haspopup="dialog" aria-label={HT.header.resTitle + " · " + HT.header.resHint} title={HT.header.resHint} onClick={onRes}>
          {level==null?<DDayText r={res.dday}/>:<strong aria-label={'그룹 레벨 '+level}>Lv. {level}</strong>}
          <span title={HT.res.balance}><Ico d={ICON.money}/><Money v={res.balance}/></span>
        </button>
        <VigorChip/><ChatChip/>
      </div>
    </header>
  );
}

/** 목표 줄: 본업 평균 · 기준 · 인기 · 다음 문(옛 홈의 「오늘 브리핑」 카드 안에 있던 값). 공개 값만. */
function GoalLines({ s }: { s: GameState }) {
  const goal = todayGoal(s, R);
  const door = nextDoor(s, R);
  const popLine = goal.pop !== null && goal.popTarget !== null;
  if (goal.avg === null && !popLine && !door) return null;
  return (
    <Card class="hm-goal">
      {goal.avg !== null && goal.target !== null && <p>본업 평균 <b>{points(goal.avg, R)}</b> / 기준 {points(goal.target, R)}</p>}
      {popLine && <p>{PRESSURE_TEXT.goal.pop} <b>{goal.pop}</b> / {goal.popTarget}</p>}
      {door && <p>{RECOG_TEXT.bar.replace('{문}', door.name)} <span class="st-meter" aria-label={`${door.filled} / ${door.total}`}>{Array.from({ length: door.total }, (_, i) => <i key={i} class={i < door.filled ? 'filled' : ''} />)}</span></p>}
      {goal.pop !== null && <ForecastTag s={s} />}
    </Card>
  );
}

/** 재화 · 능력치 보기 시트: 목표 · 팬덤 · 자금 · 행동력 · 대화권 · 기력 · 멤버 실력. 보기만(값을 바꾸는 단추는 행동력 · 대화권 칩이 원래 하던 것뿐). */
export function ResSheet({ s, res, onClose, extra }: { s: GameState; res: ResView; onClose: () => void; extra?: ComponentChildren }) {
  const cells = Math.ceil(res.energy / 25);
  return (
    <Sheet label={HT.header.resTitle} onClose={onClose}>
      <dl class="hm-res-list" data-res-sheet>
        <div><dt>{HT.res.goal}</dt><dd><DDayText r={res.dday} />{res.dday.kind === 'goal' ? <small>{res.dday.name}</small> : <small>{s.checkpoint.name}</small>}</dd></div>
        <div><dt>{HT.res.fans}</dt><dd><Num value={res.fans} /></dd></div>
        <div><dt>{HT.res.balance}</dt><dd>{exactWon(res.balance)}</dd></div>
        <div><dt>{HT.res.vigor}</dt><dd><VigorChip /></dd></div>
        <div><dt>{HT.res.chat}</dt><dd>{!linkOpen(s,R)&&<small>LINK 잠김</small>}<button class="sb-ct" aria-label="대화권 상점 열기" onClick={()=>requestMePage('shop')}><ChatChip /></button></dd></div>
        <div><dt>{HT.res.energy}</dt><dd><span class="hm-bars" aria-label={`${HT.res.energy} ${res.energy}`}>{[0, 1, 2, 3].map((i) => <i key={i} class={i < cells ? 'on' : ''} />)}</span><small>{HT.res.energyNote}</small></dd></div>
      </dl>
      <h3 class="hm-sub">{HT.res.team}</h3>
      <StatusBand s={s} />
      <GoalLines s={s} />
      {extra}
    </Sheet>
  );
}

// ── 대표 사건 ────────────────────────────────────────────
export function HeroCard({ hero, onOpen }: { hero: HeroView; onOpen: () => void }) {
  if(hero.kind==='offer')return <button type="button" class="hm-hero k-offer hm-proposal" data-hero="offer" onClick={onOpen}>
    <span class="hm-proposal-meta"><span>{hero.stamp}</span><small>{hero.kicker}</small></span>
    <b>{hero.title}</b>
    {hero.net&&<span class="hm-proposal-value">{hero.net}</span>}
    <i aria-label={HT.hero.enter}><Ico d={ICON.arrow}/></i>
  </button>;
  const live = hero.kind === 'incident';
  return (
    <button type="button" class={`hm-hero k-${hero.kind}`} data-hero={hero.kind} onClick={onOpen} style={hero.art ? { backgroundImage: `url("${portraitUrl(hero.art)}")` } : undefined}>
      {hero.stamp && <span class="hm-stamp">{hero.stamp}</span>}
      {hero.kicker && <small>{hero.kicker}</small>}
      <b>{hero.title}</b>
      <span class="hm-hero-foot">
        <span>{hero.net ?? ''}</span>
        {live && <i aria-label={HT.hero.enter}><Ico d={ICON.arrow} /></i>}
      </span>
    </button>
  );
}

// ── 도착한 소식 ──────────────────────────────────────────
export function NewsList({ items, onOpen, onMore }: { items: NewsItem[]; onOpen: (n: NewsItem) => void; onMore: () => void }) {
  return (
    <section class="hm-sec" aria-label={HT.news.title}>
      <div class="hm-sechead"><h2>{HT.news.title}</h2><button type="button" onClick={onMore}>{HT.news.more}<span aria-hidden="true"> ›</span></button></div>
      {items.length === 0 && <p class="hm-empty">{HT.news.empty}</p>}
      <ul class="hm-news">
        {items.map((n) => (
          <li key={n.key}>
            <button type="button" class={`hm-n k-${n.kind}`} data-news={n.kind} onClick={() => onOpen(n)}>
              {n.face ? <FaceCrop id={n.face} size={44} round /> : <span class="hm-av" aria-hidden="true">{n.label.slice(0, 1)}</span>}
              <span class="hm-n-body"><span class="hm-n-who"><b>{n.who}</b><small>{n.label}</small></span><span class="hm-n-text">{n.preview}</span></span>
              <span class="hm-n-side">{n.stamp && <small>{n.stamp}</small>}<BadgeMark b={n.badge} /></span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ── 오늘의 일정 ──────────────────────────────────────────
export function SchedTiles({ slots, onSlot, onWeekly }: { slots: SchedSlot[]; onSlot: (slot: SchedSlot) => void; onWeekly?: () => void }) {
  return (
    <section class="hm-sec" aria-label={HT.sched.title}>
      <div class="hm-sechead"><h2>{HT.sched.title}</h2>{onWeekly && <button type="button" data-home-weekly onClick={onWeekly}>{HT.sched.weekly}<span aria-hidden="true"> ›</span></button>}</div>
      <ul class="hm-slots">
        {slots.map((x) => (
          <li key={x.slot}>
            <button type="button" class={`hm-slot tile ${x.title ? 'filled' : 'empty'} ${x.locked ? 'locked' : ''}`} data-slot={x.slot} onClick={() => onSlot(x)} aria-label={`${x.name} ${x.time} ${x.title ?? HT.sched.emptySlot}${(x.entries?.length??0)>1?' 외 '+(x.entries!.length-1)+'건':''}`}>
              <span class="hm-slot-top"><span>{x.name} <span class="num">{x.time}</span></span>{x.focus && <i>{x.focus}</i>}</span>
              <b>{x.title ?? HT.sched.pickSlot}{(x.entries?.length??0)>1&&<small class="hm-extra"> 외 {x.entries!.length-1}건</small>}</b>
              {x.title ? (
                <span class="hm-slot-who">
                  <span class="hm-faces">{x.ids.slice(0, 4).map((id) => <FaceCrop key={id} id={id} size={28} round />)}</span>
                  <small>{x.who}</small>
                </span>
              ) : <small class="hm-slot-empty">{HT.sched.emptySlot}</small>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ── 상세 화면 ────────────────────────────────────────────
function Detail({ title, onBack, children }: { title: string; onBack: () => void; children: ComponentChildren }) {
  useBack('today',onBack);
  return (
    <div class="hm-detail" data-home-detail>
      <PickHead title={title} back={HT.detail.back} onBack={onBack} />
      <div class="hm-detail-body">{children}</div>
    </div>
  );
}

/** 제안 상세: 제목 · 기한 · 정산 · 효과. 「일정에 넣기」는 확인 시트를 거친다(상세를 여는 것만으로는 아무것도 바뀌지 않음). */
function OfferDetail({ s, hero, problem, onBack, onPut }: { s: GameState; hero: HeroView; problem: string; onBack: () => void; onPut: () => void }) {
  const job = hero.job!;
  const view = settleView(s, job, R);
  const fx = effectLines(s, job, R);
  return (
    <Detail title={HT.detail.offer} onBack={onBack}>
      <div class="hm-offer-art" style={hero.art ? { backgroundImage: `url("${portraitUrl(hero.art)}")` } : undefined}><span class="hm-stamp">{hero.stamp}</span></div>
      <h3 class="hm-offer-title">{hero.title}</h3>
      <p class="hm-offer-meta">{[hero.kicker, durationText(taskMinutes(job))].filter(Boolean).join(' · ')}</p>
      <ul class="hm-lines" aria-label={view.line.label}>{view.detail.map((l) => <li key={l.text} data-tone={l.tone}>{l.text}</li>)}</ul>
      <ul class="hm-lines">{fx.all.map((l) => <li key={l.text} data-tone={l.tone}>{l.text}</li>)}{fx.xp && <li>{fx.xp}</li>}</ul>
      {problem && <Notice tone="warning">{problem}</Notice>}
      <MainBar label={HT.detail.put} disabled={!!problem} onClick={onPut} />
    </Detail>
  );
}

export type HomeView = null | { t: 'weekly'; half?: SchedSlot['slot'] } | { t: 'offer' } | { t: 'mail'; id: string } | { t: 'pulse'; id: string } | { t: 'brief' };

export interface HomeScreenProps {
  s: GameState; run: Run;
  room?:{duo?:ComponentChildren;art:string[];preview:boolean;paused:boolean};
  cameraRequest?:()=>void;
  hero: HeroView; news: NewsItem[]; slots: SchedSlot[];
  /** 시작 단추: 글 · 눌렀을 때 */
  cta: { label: string; onClick?: () => void; disabled?: boolean; toWeekly?: boolean };
  /** 오늘 일정 칸을 눌렀을 때(카드 고르기). 없으면 주간 일정 화면을 엶 */
  onSlot?: (slot: SchedSlot) => void;
  /** 주간 일정 전체 화면(주간표) 안쪽 */
  cancelEdit?:()=>void;
  editRequest?:{half:'am'|'pm';index:number}|null;
  openWeek?:boolean;
  weekly?: (half?:SchedSlot['slot']) => ComponentChildren;
  onNote: (month?:boolean) => void;
  /** 오늘 아침 할 일 줄(창을 여는 것)을 눌렀을 때 */
  onTodo?: (key: string) => void;
  goRoom: (room: string) => void;
  mailItem: (m: Message) => ComponentChildren;
  /** 제안을 일정에 넣을 때 막는 이유(빈 글이면 넣을 수 있음) · 넣기(실패하면 이유) */
  problem: (hero: HeroView) => string;
  accept: (hero: HeroView) => string | null;
  /** 길어서 오늘 연습을 빼야 들어갈 때의 확인 글(없으면 보통 확인). */
  drop?: (hero: HeroView) => { title: string; body: string; ok: string; cancel: string } | null;
  /** 홈 아래에 붙는 것(안내 줄 · 링크 · 결과 등) */
  top?: ComponentChildren; bottom?: ComponentChildren;
  /** 아침 브리핑 줄 · 새로 열림 줄 */
  briefing: string[]; guide: string[];
  /** 옛 손패 홈(.wf-home): 튜토리얼 강조가 찾는 이름을 그대로 둠 */
  tile?: boolean;
}

export function HomeScreen(p: HomeScreenProps) {
  const { s, run, hero, news, slots } = p;
  const photo = !!p.room && !!p.weekly;
  const [board,showBoard] = useState(false);

  const weekFirst=!!p.weekly&&!!p.openWeek;
  useBack('today',board?()=>showBoard(false):undefined,0);
  const [view, setView] = useState<HomeView>(()=>weekFirst?{t:'weekly'}:null);
  const [sheet, setSheet] = useState<null | 'put' | 'am' | 'pm'>(null);
  const [err, setErr] = useState('');
  // 처음 들어올 때만 연다. 직접 HOME으로 돌아간 뒤에는 편성 변경으로 다시 열지 않는다.
  useLayoutEffect(() => {
    showBoard(false);
    setView(weekFirst?{t:'weekly'}:null);
    setSheet(null);
    setErr('');
  }, [s.day,weekFirst,s.firstWeek08?.day2,s.firstWeek08?.day3]);
  useEffect(()=>{if(p.editRequest)setView({t:'weekly'})},[p.editRequest]);
  useShellRequest(['home'],()=>{
    if(!photo || p.editRequest || sheet)return;
    showBoard(false);
    setView(null);
  });
  useShellRequest(['weekly'],()=>{ if(p.weekly) { setSheet(null); setView({t:'weekly'}); } }); // 전체 메뉴 「주간표」
  const back = () => { setView(null); setErr(''); };
  const homeScroll = useRef<HTMLDivElement>(null);
  const lastScroll = useRef(0);
  useLayoutEffect(() => {
    if (!view && homeScroll.current) homeScroll.current.scrollTop = lastScroll.current;
  },[view]);
  const openNews = (n: NewsItem) => {
    if (n.kind === 'todo' && n.todo) p.onTodo?.(n.todo);
    else if (n.kind === 'link' && n.room) p.goRoom(n.room);
    else if (n.kind === 'mail' && n.msg) setView({ t: 'mail', id: n.msg });
    else if (n.kind === 'pulse' && n.post) setView({ t: 'pulse', id: n.post });
  };
  const openHero = () => {
    if (hero.kind === 'offer') setView({ t: 'offer' });
    else if (hero.kind === 'incident') {
      if (hero.room) p.goRoom(hero.room);
      else if (hero.msg) setView({ t: 'mail', id: hero.msg });
    } else if (p.weekly) setView({ t: 'weekly' });
  };
  const headline=p.cameraRequest?<button class="hm-hero hm-camera" onClick={p.cameraRequest}>
            <small>대표　·　오늘까지</small><b>팀 소개 영상 좀 보내 줘.</b>
            <span>저번에 팀 한 번 보겠다고 한 데 있잖아. 일단 아는 매니저한테 먼저 좀 보여 주려고.</span>
            <span>애들 넷 나온 거. 잘 나온 거.</span><strong>받은 영상 확인하기　›</strong>
          </button>:<HeroCard hero={hero} onOpen={openHero} />;
  const openSlot=p.onSlot ?? ((x:SchedSlot) => (x.entries?.length??0)>1?setSheet(x.slot):setView({ t: 'weekly',half:x.slot }));
  const multi=slots.find(x=>x.slot===sheet);
  const dropAsk=sheet==='put'?p.drop?.(hero):null;
  const sheetEl = multi?<Sheet label={multi.name+' 일정'} onClose={()=>setSheet(null)}>
    <div class="hm-multi">{multi.entries?.map((e,i)=><div key={i}><small>{e.time}</small><b>{e.title}</b><span>{e.who}</span></div>)}</div>
    {p.weekly&&<button class="btn-primary" onClick={()=>{setSheet(null);setView({t:'weekly'})}}>주간 일정 보기　›</button>}
  </Sheet>:sheet === 'put' ? (
      <Sheet label={dropAsk?.title ?? HT.confirm.title} onClose={() => setSheet(null)}>
        <p class="hm-confirm" data-confirm-put>{err || (dropAsk ? dropAsk.body : HT.confirm.body.replace('{칸}', slots.find((x) => !x.title)?.name ?? slots[1]?.name ?? ''))}</p>
        <div class="hm-confirm-acts">
          <button type="button" class="btn-secondary" onClick={() => setSheet(null)}>{dropAsk?.cancel ?? HT.confirm.cancel}</button>
          <button type="button" class="btn-primary" disabled={!!p.problem(hero)} onClick={() => { const e = p.accept(hero); if (e) setErr(e); else { setSheet(null); setErr(''); setView(null); } }}>{dropAsk?.ok ?? HT.confirm.ok}</button>
        </div>
      </Sheet>
    ) : null;

  let body: ComponentChildren;
  if (view?.t === 'weekly') {
    body = <Detail title={HT.sched.weeklyHead} onBack={()=>{if(p.editRequest)p.cancelEdit?.();else back()}}>{p.weekly?.(view.half)}</Detail>;
  } else if (view?.t === 'offer' && hero.job) {
    body = <OfferDetail s={s} hero={hero} problem={p.problem(hero)} onBack={back} onPut={() => setSheet('put')} />;
  } else if (view?.t === 'mail') {
    const m = s.inbox.find((x) => x.id === view.id);
    const review = m && reviewMail(s,m);
    body = review ? <WordReview s={s} run={run} uid={review.uid} origin="HOME" back={back}/> :
      <Detail title={HT.detail.mail} onBack={back}><MailBody s={s} run={run} m={m} render={p.mailItem} /></Detail>;
  } else if (view?.t === 'pulse') {
    const post = pulseView(s, R, 30).find((x) => x.id === view.id);
    body = <Detail title={HT.detail.pulse} onBack={back}>{post ? <article class="hm-post bf"><PostBody p={post} setAlbum={() => undefined} /></article> : <p class="hm-empty">{HT.news.empty}</p>}</Detail>;
  } else if (view?.t === 'brief') {
    body = <Detail title={HT.detail.brief} onBack={back}><div class="hm-brief-lines">{p.briefing.map((l, i) => <p key={i}>{l}</p>)}</div></Detail>;
  } else if (photo && !board) {
    const weekly=()=>setView({t:'weekly'});
    body=<PhotoHome s={s} slots={slots} weekly={weekly} note={()=>p.onNote()} overview={()=>showBoard(true)}
      alert={!!p.cameraRequest||hero.kind==='offer'||hero.kind==='incident'||!!news.length}
      label={p.cta.label}
      disabled={p.cta.disabled} proceed={p.cta.toWeekly?weekly:p.cta.onClick??weekly}/>;
  } else {
    body = (
      <>
        {photo&&<button class="ph-return" onClick={()=>showBoard(false)}>‹　홈으로</button>}
        <div class={p.room?'hm-scroll h6':'hm-scroll'} ref={homeScroll} onScroll={e=>{lastScroll.current=e.currentTarget.scrollTop}}>
          {p.room&&<div class="op-quick"><button onClick={()=>p.onNote(true)}>월간 목표　›</button>
            {p.weekly&&<button onClick={()=>setView({t:'weekly'})}>주간표</button>}
            <button onClick={()=>p.onNote()}>수첩</button></div>}
          <GroupLevel s={s}/>
          <RewardNotice s={s} />
          {p.top}
          {s.studio?.mission?.selected&&s.day%7===4&&p.weekly&&!weeklyProgress(s.studio).reached&&<button class="hm-brief" onClick={()=>setView({t:'weekly'})}>남은 일정 보기　›</button>}
          {p.room?<HomeRoom key={s.day} s={s} {...p.room} paused={p.room.paused||!!sheet} slots={slots} weekly={()=>setView({t:'weekly'})} open={openSlot}
            urgent={p.cameraRequest||hero.kind==='incident'||hero.kind==='offer'?headline:null}/>:headline}
          {(news.length>0||!p.room)&&<NewsList items={news} onOpen={openNews} onMore={p.onNote} />}
          {p.briefing.length > 0 && <button type="button" class="hm-brief" onClick={() => setView({ t: 'brief' })}>{HT.news.briefLine}<span aria-hidden="true"> ›</span></button>}
          {p.guide.map((g) => <p key={g} class="guide"><span class="guide-tag">새로 열림</span>{g}</p>)}
          {!p.room&&<SchedTiles slots={slots} onSlot={openSlot} onWeekly={p.weekly ? () => setView({ t: 'weekly' }) : undefined} />}
          {p.bottom}
        </div>
        <MainBar label={p.cta.label} kind="go" disabled={p.cta.disabled} onClick={p.cta.toWeekly && p.weekly ? () => setView({ t: 'weekly' }) : p.cta.onClick ?? (() => undefined)} />
      </>
    );
  }
  return <div class={`home-a ${p.tile ? 'wf-home' : ''}`} data-home="a">{body}{sheetEl}</div>;
}

/** 메일 상세 안쪽: 열면 읽음(답장 · 수락은 안 함). 사건 선택지는 메일 칸 그대로. */
function MailBody({ s, run, m, render }: { s: GameState; run: Run; m: Message | undefined; render: (m: Message) => ComponentChildren }) {
  const id = m?.id;
  useEffect(() => { if (m && !m.read && !m.incident) run((x) => { const t = x.inbox.find((y) => y.id === id); if (t) t.read = true; }); }, [id]);
  return <div class="hm-mail bf-body">{m ? render(m) : <p class="hm-empty">{HT.news.empty}</p>}</div>;
}
