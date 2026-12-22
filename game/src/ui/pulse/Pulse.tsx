import { LinkShare } from '../LinkShare';
import {greetingDay} from '../../core/weekly-prologue';
import {SeriesDoor} from '../Series';
import { useWide } from '../link-wide';
import '../social-reader.css';
import {footage} from '../../core/ending';
import {endingPhoto} from '../../core/feed';
import {BuzzClip} from '../PublicMotion';
import {fanArt,OfficialPhoto,scraps} from './Stories';
import {fanRecord,lineAuthor,toggleScrap} from '../../core/pulseStories';
import {pulseView} from '../../core/feed';
import {WeekAudience} from "./WeekAudience";
import {PersonalPulse,personalPhotos,personalPath} from "./PersonalPulse";
import { Season } from '../PublicMotion';
import { dateOf } from '../../core/bonds';
import { LivePhoto } from './LivePhoto';
import { useBack } from '../navigation';
import { useTabs } from '../kit';
import { fanDirectory, publicFanPost } from './fan-profile';
import { groupProfile, profileTabs, type ProfileTab } from './group-profile';
import { RosterPixel } from '../RosterPixel';
import { readScoop, scoopList } from '../../core/scoop';
import { ScoopDetail, ScoopList } from './Scoop';
import { Snapshot, Verified, photoIds } from './PostMedia';
import {portraitUrl} from '../Face';
import {Pulse08} from '../FirstWeek08';
import {pulseReadable} from '../../core/feed';
// PULSE 하단 탭 화면(승인안 2026-12-13): 피드 · 팬 계정 · 멤버 글 검수 · 공식 글. 글은 data/feed-ui.json pulse(자리글, Codex).
// 엔진(core/feed.ts)의 view 함수 결과만 그림. 숨김 값 · 팬 성장 숫자는 쓰지 않음. 매니저는 좋아요 · 댓글을 달지 않음(반응은 읽기만).
// 전체 화면 상세(글 · 팬 계정 · 검수 · 공식 글 · 사진첩)는 피드 위에 겹쳐 올림 — 피드는 그대로 남아 있어 뒤로 가면 탭 · 스크롤 자리가 그대로.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import feedUi from '../../../data/feed-ui.json';
import { privateDraft, archivedPersonal, fanProfile, feedNotice, feedUnread, feedView, reviewPlan, officialLeft, scheduledOfficial, tasksView, type FanProfile, type FeedNotice, type PostView, type TaskView } from '../../core/feed';
import { unlockDay } from '../../core/opening';
import { unreadMail } from '../badges';
import { TutorialLock } from '../TutorialLock';
import { cutById, cuts, type Cut } from '../../core/pulsePhotos';
import type { GameState, Message } from '../../core/model';
import { act, R } from '../../game';
import { render } from '../../text/josa';
import { Pfp } from '../Pfp';
import { Num } from '../num';
import { albumPosts, firstProfiles } from './album-posts';
import { Album } from './Album';
import { store } from './store';
import { BuzzBoard, BuzzDetail } from './BuzzBoard';
import { HeartIcon, PostSheet, ReactIcon, TaskCard } from '../Feed';
import { useShellRequest } from '../shell-nav';
import './pulse.css';
import './pulse-light.css';
import { WordReview } from './WordReview';
import { bustArt } from '../new-art';

type Run = (f: (s: GameState) => unknown) => void;
const P = feedUi.pulse;
type Top = 'pulse' | 'buzz' | 'scoop';
type Screen = {t:'buzz';id:string} | { t: 'article'; id: string } | { t: 'post'; id: string } | { t: 'fan'; id: string } | { t: 'review'; uid: string } | { t: 'write' } | { t: 'album'; cut?: Cut } | { t: 'hub' } | { t: 'group'; member?: string } | { t: 'fans' };
const TOPS: Top[] = ['pulse', 'buzz', 'scoop'];
const TOP_LABEL: Record<Top, string> = { pulse: '피드', buzz: 'BUZZ', scoop: 'SCOOP' };

const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/**
 * PULSE 하단 탭(2026-12-13 통합): 윗줄 PULSE / BUZZ / SCOOP 한 줄(탭 · 좌우 스와이프). 피드부터 열고, BUZZ = 인기글 · 실시간 키워드, SCOOP = 기사.
 * 그룹 프로필 · 관심 팬 · 사진첩 · 글쓰기는 윗줄 55px 아이콘으로. 탭마다 스크롤 자리 · 읽음 · 안 읽은 수를 따로 지킴(PULSE를 열어도 BUZZ · 기사는 안 읽음 처리 안 함).
 * 기사(SCOOP)는 소셜 기능이 잠겨 있어도 열림.
 */
export function PulseApp({ s, run, focus, open, item }: { s: GameState; run: Run; focus: { uid: string; n: number } | null; open: boolean; item: (m: Message) => ComponentChildren }) {
  const wide=useWide();
  const [expanded,expand]=useState(false);
  const [tab, setTab] = useState<Top>(pulseReadable(s,R) ? 'pulse' : 'scoop');
  const [scope,filter] = useState<'all'|'group'|'fav'|'saved'>('all');
  const positions=useRef({all:0,group:0,fav:0,saved:0});
  const [stack, setStack] = useState<Screen[]>([]);
  const scrolls = useRef<Record<Top, number>>({ pulse: 0, buzz: 0, scoop: 0 });
  const listRef = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number; ok: boolean } | null>(null);
  const top = stack[stack.length - 1];
  const push = (x: Screen) => setStack((a) => [...a, x]);
  const pop = () => setStack((a) => a.slice(0, -1));
  const left = open ? officialLeft(s, R) : 0;
  const badge = open ? s.feed?.badge ?? 0 : 0;
  const u = feedUnread(s);
  const tasks = open ? tasksView(s) : [];
  const intro = !!s.firstWeek08 && s.firstWeek08.decision !== 'posted' &&
    (s.day===greetingDay(s) || (s.day>greetingDay(s)&&s.day>=7 && !!s.firstWeek08.draft));
  const notice = open ? feedNotice(s, R) : null;
  const scoopN = unreadMail(s, ['news']);
  const count: Record<Top, number> = { pulse: open ? tasks.length + u.posts : 0, buzz: open ? u.buzz : 0, scoop: scoopN };
  const lockDay = unlockDay(s, 'social', R);
  const unlocked = (t: Top) => open || t === 'scoop' || (t === 'pulse' && pulseReadable(s,R));
  const go = (t: Top) => {
    if (!unlocked(t)) return;
    expand(false);
    setStack([]);
    if (t === tab) return;
    scrolls.current[tab] = listRef.current?.scrollTop ?? 0;
    setTab(t);
  };
  const channels=useTabs(TOPS.filter(unlocked),tab,go);
  // 전체 메뉴 「BUZZ」 · 「SCOOP」: 잠긴 채널은 열지 않고, 열린 채널은 겹친 화면을 닫고 그 채널로
  useShellRequest(['buzz','scoop'],(t)=>{ if(!unlocked(t)) return; setStack([]); go(t); });

  // 메일 「검수하러 가기」 → 이 탭의 피드 카드로(겹친 화면은 닫음)
  const [hl, setHl] = useState<string | null>(null);
  const [draftId,chooseDraft]=useState<string|null>(null);
  const tasksRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!focus) return;
    setStack([]); filter('all'); setTab('pulse'); setHl(focus.uid);chooseDraft(focus.uid);
    const w = setTimeout(() => { if(tasksRef.current) tasksRef.current.open=true; document.querySelector<HTMLElement>(`[data-task="${focus.uid}"]`)?.scrollIntoView({ block: 'center' }); }, 30);
    const t = setTimeout(() => setHl(null), 2400);
    return () => { clearTimeout(w); clearTimeout(t); };
  }, [focus?.uid, focus?.n]);
  // 보고 있는 탭의 새 글만 읽은 것으로(표시값만 바뀜). 다른 탭은 건드리지 않음
  useEffect(() => { if (open && tab === 'pulse') run((x) => act.feed.tab(x, 'pulse')); }, [open, tab, u.posts]);
  // 탭마다 스크롤 자리 되돌림
  useEffect(() => { if (listRef.current) listRef.current.scrollTop = scrolls.current[tab]; }, [tab]);
  const reader=wide && (tab==='scoop'||(tab==='buzz'&&open));
  useEffect(()=>expand(false),[tab,wide]);
  useBack('pulse',reader&&expanded?()=>expand(false):top ? pop : undefined);

  const toProfile = (p: PostView) => {
    if (p.kind === 'fan' && p.authorId) push({ t: 'fan', id: p.authorId });
    else push({ t: 'group', member: p.kind === 'member' ? p.authorId ?? undefined : undefined });
  };
  const openNotice = (n: FeedNotice) => {
    if (n.kind === 'review') push({ t: 'review', uid: n.uid });
    else if (n.kind === 'response') {
      if(tasksRef.current) tasksRef.current.open=true;
      document.querySelector<HTMLElement>(`[data-task="${n.uid}"]`)?.scrollIntoView({ block: 'center' });
    } else push({ t: 'write' });
  };
  const nav = { openFan:(id:string)=>push({t:'fan',id}), members: s.members, album: (cut: Cut) => push({ t: 'album', cut }), toProfile, openPost: (id: string) => push({ t: 'post', id }) };

  // 좌우 스와이프: 가로로 충분히 길고 세로보다 클 때만 · 가로 사진 고르기(data-noswipe) 위에서 시작하면 무시 → 세로 스크롤과 안 부딪힘
  const onStart = (e: TouchEvent) => {
    const t = e.touches[0];
    touch.current = t ? { x: t.clientX, y: t.clientY, ok: !(e.target as HTMLElement).closest('[data-noswipe], .pu-personal, input, textarea') } : null;
  };
  const onEnd = (e: TouchEvent) => {
    const st = touch.current; touch.current = null;
    const t = e.changedTouches[0];
    if (!st || !st.ok || !t) return;
    const dx = t.clientX - st.x, dy = t.clientY - st.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 2) return;
    const tabs = TOPS.filter(unlocked);
    const i = tabs.indexOf(tab) + (dx < 0 ? 1 : -1);
    if (i >= 0 && i < tabs.length) go(tabs[i]!);
  };

  const list=open&&tab==='pulse'?(scope==='saved'?scraps(s):feedView(s,R,scope)):[];
  const [picked, pick] = useState<Partial<Record<typeof scope,string>>>({});
  const selectedDraft=scope==='all'&&wide?tasks.find(t=>t.kind==='draft'&&(draftId===null||t.uid===draftId)):undefined;
  const current = list.find(p=>p.id===picked[scope]) ?? list[0];
  const inReader=top?.t==='buzz'||top?.t==='article';

  useEffect(()=>{if(tab==='pulse'&&listRef.current)listRef.current.scrollTop=positions.current[scope]},[scope,tab]);
  const scoop = tab === 'scoop' ? scoopList(s) : [];
  const article = (top?.t==='article'?scoop.find(a=>a.message.id===top.id):undefined) ?? (reader?scoop[0]:undefined);
  const openArticle = (id:string) => {
    setStack([{t:'article',id}]);
    run(x => readScoop(x,id));
  };
  return (
    <section class={`pane pane-news newspane pu pl t-${tab}${reader?' reading-wide':''}${reader&&expanded?' reading-full':''}`} data-news="pulse" data-pulse-tab={tab}>
      <header class="pu-bar">
        {reader?<span class="pu-bar-r"><button class="read-toggle" aria-pressed={expanded} onClick={()=>{
          if(!expanded&&article)openArticle(article.message.id);
          expand(!expanded);
        }}>{expanded?'목록 보기':'본문 확대'}</button></span>:<span class="pu-bar-r">
          <button class="pl-fans" disabled={!open} onClick={()=>setStack([{t:'fans'}])}>관심 팬</button>
          <button class="pu-ib" data-pulse-hub aria-label={P.bar.hub} disabled={!open} onClick={() => setStack([{ t: 'hub' }])}><PersonIcon />{badge > 0 && <i class="pu-ibdot" aria-hidden="true" />}</button>
          <button class="pu-ib" data-pulse-album aria-label={P.bar.album} disabled={!open} onClick={() => setStack([{ t: 'album' }])}><AlbumIcon /></button>
          <button class="pu-ib" data-pulse-write aria-label={P.bar.write} disabled={!(left > 0 || (open && (scheduledOfficial(s)||footage(s).length)))} onClick={() => setStack([{ t: 'write' }])}><span aria-hidden="true">＋ 공식 글</span></button>
        </span>}
      <div class="bf-chips pu-subtabs" role="tablist" aria-label="PULSE">
        {TOPS.map((k) => (
          <button key={k} {...channels.button(k)} disabled={!unlocked(k)} class={`t-${k}${tab === k ? ' on' : ''}`}>
            {TOP_LABEL[k]}{count[k] > 0 && <b class="cn">{count[k]}</b>}{!unlocked(k) ? <TutorialLock day={lockDay} /> : null}
          </button>
        ))}
      </div>
      </header>
      <div {...channels.panel()} class="seg-body pu-body" onTouchStart={onStart} onTouchEnd={onEnd}>
        {!open && tab==='pulse' && pulseReadable(s,R) ? <div class="pu-scrollbox"><Pulse08 s={s} run={run}/></div> : !open && tab !== 'scoop' ? <p class="pu-empty pu-locked">{P.locked} <TutorialLock day={lockDay} /></p>
          : tab === 'buzz' ? <div class="pu-scrollbox" ref={listRef} onScroll={(e) => { scrolls.current.buzz = (e.currentTarget as HTMLElement).scrollTop; }}><BuzzBoard split={reader} reset={()=>setStack([])} expanded={expanded} s={s} run={run} selected={top?.t==='buzz'?top.id:undefined} openPost={id=>setStack([{t:'buzz',id}])} /></div>
          : tab === 'scoop' ? (
            <div class={reader?'read-pair':'scoop-single'}>
            <div class="pulse">
              <div class="pu-scooptop">
                <b>{reader?'ENTERTAINMENT':'주요 소식'}</b>
                <button class="ghost nh-read" disabled={!scoopN} onClick={()=>run(x=>readScoop(x))}>{P.scoop.readAll}</button>
              </div>
              <div class="pu-scrollbox" ref={listRef} onScroll={(e) => { scrolls.current.scoop = (e.currentTarget as HTMLElement).scrollTop; }}>
                <ScoopList selected={article?.message.id} compact={reader} articles={scoop} open={openArticle} empty={P.scoop.empty}/>
              </div>
            </div>
            {reader&&<div key={article?.message.id} class="read-body" onClick={()=>{if(article&&!article.message.read)openArticle(article.message.id)}}>
              {article&&<ScoopDetail a={article}>{article.incident?item(article.message):<LinkShare s={s} run={run} share={{kind:'news',id:article.message.id}} title={article.title} />}</ScoopDetail>}
            </div>}
            </div>
          ) : (
            <div class="pl-feed">
              <div class="pulse">
                <div class="gp-tabs ot-scope" role="group" aria-label="피드 필터">
                  {(['all','group','fav','saved'] as const).map((k,i)=><button key={k} aria-pressed={scope===k} onClick={()=>{setStack([]);filter(k)}}>{['전체','우리 팀','관심 팬','스크랩'][i]}</button>)}
                </div>
                {scope==='all' && notice && notice.kind !== 'review' && !(intro && notice.kind==='write') && <Notice n={notice} open={() => openNotice(notice)} />}
                <div class="pu-scrollbox" ref={listRef} onScroll={(e) => { positions.current[scope] = scrolls.current.pulse = (e.currentTarget as HTMLElement).scrollTop; }}>
                  {open&&!intro&&<SeriesDoor s={s} run={run} channel="F"/>}
        {scope==="fav"&&<button class="pu-fanrow" onClick={()=>push({t:"fans"})}>관심 팬 관리　›</button>}
                  {intro && <Pulse08 s={s} run={run}/>}

                  <ul class="feed-list pu-list">
                    {scope==='all'&&tasks.length>0&&<li><details class="pl-tasks" ref={tasksRef} open={tasks.some(t=>t.kind==='draft')||notice?.kind==='response'||!list.length}>
                      <summary>처리할 업무 {tasks.length}건　·　{tasks[0]?.kind==='draft'?'멤버 글 검수':'응답 대기'}</summary>
                      <ul>{tasks.map((t) => wide&&t.kind==='draft'?<DraftPick key={t.uid} t={t} s={s} selected={selectedDraft===t} choose={()=>chooseDraft(t.uid)}/>:<TaskRow key={t.uid} t={t} s={s} run={run} focused={hl === t.uid} open={() => push({ t: 'review', uid: t.uid })} />)}</ul></details></li>}
                    <PostList list={list} selected={selectedDraft?undefined:current?.id} select={id=>{chooseDraft('');pick({...picked,[scope]:id})}} empty={scope==='saved'?'게시물에서 스크랩한 글이 여기에 모여요.':scope==='fav'?P.empty.fav:scope==='all'&&(intro||tasks.length)?'':P.empty.feed} nav={nav} />
                  </ul>
                </div>
              </div>
              <div class="pl-detail">
                {selectedDraft?<ul class="review-reader"><TaskRow t={selectedDraft} s={s} run={run} focused={false} open={()=>push({t:'review',uid:selectedDraft.uid})}/></ul>:current ? <PostScreen key={current.id} s={s} run={run} id={current.id} nav={nav} /> :
                  <p class="pu-empty">{scope==='saved'?'스크랩한 글을 선택하면 여기서 다시 읽을 수 있어요.':scope==='fav'?'관심 팬의 글을 선택하면 여기서 볼 수 있어요.':'목록에서 글을 선택하면 내용과 반응을 볼 수 있어요.'}</p>}
              </div>
            </div>
          )}
      </div>
      {top && !(reader&&inReader) && (
        <div class="pu-layer">
          {top.t==='buzz' && <BuzzDetail key={top.id} id={top.id} s={s} run={run} close={pop}/>}
          {top.t === 'article' && <Screen key={top.id} title="SCOOP" back={pop}>
            {article ? <ScoopDetail a={article}>{article.incident?item(article.message):<LinkShare s={s} run={run} share={{kind:'news',id:article.message.id}} title={article.title} />}</ScoopDetail> : P.scoop.empty}
          </Screen>}
          {stack.map((layer,i)=>layer.t==='post'&&<div class="gp-layer" key={'post'+i} hidden={layer!==top}>
            <PostScreen s={s} run={run} id={layer.id} nav={nav} back={pop}/>
          </div>)}
          {top.t === 'review' && <WordReview pulseEditor s={s} run={run} uid={top.uid} back={pop} />}
          {top.t === 'write' && <PostSheet s={s} run={run} close={pop} />}
          {stack.map((layer,i) => layer.t === 'album' &&
            <div key={'album'+i} class="gp-layer" hidden={layer !== top}>
              <AlbumScreen s={s} cut={layer.cut} back={pop} openPost={nav.openPost}/>
            </div>)}
          {top.t === 'hub' && <HubScreen s={s} back={pop} go={push} />}
          {/* 상세 글·사진첩을 닫아도 프로필의 필터와 스크롤 위치를 유지한다. */}
          {stack.map((layer,i) => layer.t === 'group' &&
            <div key={i} class="gp-layer" hidden={layer !== top}>
              <GroupScreen s={s} nav={nav} back={pop} initial={layer.member}/>
            </div>)}
          {stack.map((layer,i) => (layer.t === 'fans' || layer.t === 'fan') &&
            <div key={'fan'+i} class="gp-layer fp-layer" hidden={layer !== top}>
              <FansScreen s={s} run={run} nav={nav} back={pop} initial={layer.t==='fan'?layer.id:undefined}/>
            </div>).reverse()}
        </div>
      )}
    </section>
  );
}

interface Nav { openFan:(id:string)=>void; members: GameState['members']; album: (cut: Cut) => void; toProfile: (p: PostView) => void; openPost: (id: string) => void }

function Notice({ n, open }: { n: FeedNotice; open: () => void }) {
  const NT = P.notice;
  const text = n.kind === 'review' ? render(NT.review, { n: String(n.n) })
    : n.kind === 'response' ? render(NT.response, { n: String(n.n) })
    : n.kind === 'scheduled' ? render(NT.scheduled, { 시각: clock(n.minute) })
    : n.kind === 'write' ? NT.write : NT.rest;
  const act2 = n.kind !== 'rest';
  return (
    <button class={`pu-notice k-${n.kind}`} disabled={!act2} onClick={open}>
      <i class="pu-dot" aria-hidden="true" /><span>{text}</span>{act2 && <span class="pu-chev" aria-hidden="true">›</span>}
    </button>
  );
}

function PostList({ list, empty, nav, selected, select }: { selected?:string; select?:(id:string)=>void; list: PostView[]; empty: string; nav: Nav }) {
  if (!list.length) return empty ? <li class="pu-empty">{empty}</li> : null;
  return <>{list.map((p) => <li key={p.id} class="bf pu-item">{select ? <FeedSummary p={p} active={p.id===selected} choose={()=>select(p.id)} members={nav.members}/> : <PostRow p={p} nav={nav} />}</li>)}</>;
}

function FeedSummary({p,active,choose,members}:{p:PostView;active:boolean;choose:()=>void;members:Nav['members']}) {
  const cut=cutById(p.cutId);
  const path=p.reviewPhoto==='selfie'?personalPath('J14',2):
    p.personalId&&personalPhotos[p.personalId]?personalPath(p.personalId,0):cut?.preview;
  return <button class="pl-summary" data-post={p.id} aria-current={active} onClick={choose}>
    <Avatar p={p} size={38}/>
    <span class="pl-copy">
      <span class="pl-author"><b>{p.author}</b>{p.kind==='official'&&<Verified/>}<small>{p.when}</small></span>
      <span class="pl-text">{p.text||p.attachment||p.photo}</span>
      <span class="pl-stats"><ReactIcon kind="like"/><Num value={p.likes}/><ReactIcon kind="comment"/><Num value={p.comments}/>{p.quote&&<small>↻ {p.quote.author} 인용</small>}</span>
    </span>
    {path?<img class="pl-thumb" src={portraitUrl(path)} alt=""/>:
      p.photo&&p.material&&p.material!=='intro08'?<span class="pl-thumb"><OfficialPhoto material={p.material} ids={photoIds(p,members)} label={p.photo}/></span>:null}
  </button>;
}

/** 프사: 멤버 = 멤버 프사 · 공식 = 심전도 · 팬 = 이름 첫 글자. */
function Avatar({ p, size }: { p: { kind: 'official' | 'member' | 'fan'; authorId: string | null; author?: string; nick?: string }; size: number }) {
  if (p.kind === 'member' && p.authorId) return <Pfp who={p.authorId} size={size} name={p.author} />;
  if (p.kind === 'official') return <span class="pu-av-o" style={{ '--sz': `${size}px` }} aria-hidden="true"><HeartIcon /></span>;
  const icon=p.authorId&&fanArt(p.authorId,'icon');
  if(icon)return <img class="ot-avatar pu-av-f" style={{"--sz":size+"px"}} width={size} height={size} src={icon} alt=""/>;
  const nm = (p.nick ?? p.author ?? '?').trim();
  return <span class="pu-av-f" style={{ '--sz': `${size}px`, '--h': String(hue(p.authorId ?? nm)) }} aria-hidden="true">{Array.from(nm)[0]}</span>;
}
const hue = (k: string) => { let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

function Selfie() {
  const viewer=useRef<HTMLDialogElement>(null);
  const src=portraitUrl(personalPath('J14',2));
  return <div class="pu-personal">
    <button class="pu-frame" aria-label="안준희 셀카 크게 보기" onClick={()=>viewer.current?.showModal()}>
      <img class="wr-photo" src={src} alt="안준희 셀카"/>
    </button>
    <dialog ref={viewer} aria-label="안준희 셀카" onClick={()=>viewer.current?.close()}>
      <button class="pu-closephoto">닫기</button>
      <img src={src} alt="안준희 셀카"/>
    </dialog>
  </div>;
}

function PostMedia({p, nav}:{p:PostView; nav:Nav}){
  if (p.reviewPhoto === 'selfie') return <Selfie/>;
  const cut = cutById(p.cutId);
  if (cut?.frames?.length && !cut.paid) return <LivePhoto key={cut.id} cut={cut} album={()=>nav.album(cut)}/>;
  if (cut) return <button class="pu-cut" onClick={() => nav.album(cut)}>
    <img src={portraitUrl(cut.preview)} alt={p.author+' 사진'}/><span>{cut.paid ? '소장컷' : '무료'} · 사진첩 열기 ›</span>
  </button>;
  if(p.kind==='official'&&p.photo===endingPhoto)return <div class="bz-body"><BuzzClip clip={{kind:'stage',shot:'film',ids:['T02']}}/></div>;
  if (!p.photo) return null;
  const video=p.photo==='단체 연습 영상';
  if (p.kind !== 'official' || (!video && p.photo !== '프로필 4장')) {
    const ids = photoIds(p, nav.members);
    if(p.material&&p.material!=='intro08'&&ids.length)return <OfficialPhoto material={p.material} ids={ids} label={p.photo}/>;
    return ids.length ? <Snapshot ids={ids} label={p.photo}/> : <span class="pu-file">▧　{p.photo}</span>;
  }
  // 첫 인사 게시물은 당시 네 명을 유지한다. 게시 후 구성원이 달라져도 사진은 같다.
  return <div class={'pu-debut-media '+(video?'pu-rehearsal':'pu-profiles')}
    style={video?{backgroundImage:'url('+portraitUrl('scene/portrait/practice-room.webp')+')'}:undefined}>
    {firstProfiles.map(([id])=><img key={id} src={portraitUrl(bustArt(id))} alt=""/>)}
    <span>{p.photo}</span>
  </div>;
}

/** 글 한 건: 39px 프사 · 표시명 · 역할 / 핸들 · 시각 · 본문 · 원글 인용 · 반응 수 · 반응 보기. 카드 배경 없이 구분선만. */
function PostRow({ p, nav, detail }: { p: PostView; nav: Nav; detail?: boolean }) {
  const PT = P.post;
  return (
    <article class={`pu-post k-${p.kind}`} data-post={p.id}>
      <button disabled={!!p.byline&&!fanRecord(p.authorId??"")} class="pu-avbox" aria-label={`${p.author} ${PT.profile}`} onClick={() => nav.toProfile(p)}><Avatar p={p} size={39} /></button>
      <div class="pu-main">
        <button disabled={!!p.byline&&!fanRecord(p.authorId??"")} class="pu-who2" onClick={() => nav.toProfile(p)}>
          <span class="pu-l1"><b>{p.author}</b>{p.kind === 'official' ? <Verified/> : p.kind === 'member' && <span class="pu-role">{p.role}</span>}</span>
          <span class="pu-sub">{p.handle ? `@${p.handle} · ` : p.kind === 'member' && p.authorId ? `@${p.author.replace(/\s+/g, "")} · ` : ''}{p.when}</span>
        </button>
        {detail?<p class="pu-text">{p.text}</p>:<button class="pu-text ot-body" onClick={()=>nav.openPost(p.id)}>{p.text}</button>}
        {p.personalId&&personalPhotos[p.personalId]?<PersonalPulse key={p.id} id={p.personalId} fallback={p.attachment??p.author+" 사진"}/>:p.attachment&&<div class="pu-attachment">{p.attachment}</div>}
        <PostMedia p={p} nav={nav}/>
        {p.quote && <QuoteBox q={p.quote} open={() => nav.openPost(p.quote!.id)} />}
        {!detail && (p.attachment || p.byline || p.likes > 0 || p.comments > 0) && (
          <button class="pu-react" onClick={() => nav.openPost(p.id)} aria-label={`${PT.reactions} ${p.comments}`}>
            <span class="pr"><ReactIcon kind="like" /><b><Num value={p.likes} /></b></span>
            <span class="pr"><ReactIcon kind="comment" /><b><Num value={p.comments} /></b></span>
            <span class="pu-more">{PT.reactions}</span>
          </button>
        )}
      </div>
    </article>
  );
}

function QuoteBox({ q, open }: { q: NonNullable<PostView['quote']>; open: () => void }) {
  const cut = cutById(q.cutId);
  return (
    <button class="pu-quote" onClick={open} aria-label={`${P.post.quote} ${q.author}`}>
      {q.fan?<Avatar p={{kind:'fan',authorId:q.fan,nick:q.author}} size={38}/>:cut ? <img class="pu-qthumb" src={portraitUrl(cut.preview)} alt="" /> : <span class="pu-qthumb ph" aria-hidden="true">↗</span>}
      <span class="pu-qtext"><b>{q.author}</b><span>{q.text}</span></span>
    </button>
  );
}

/** 피드 맨 위 검수 · 대응 카드. 검수는 눌러서 전체 화면으로, 댓글 대응은 두 단계 그대로. */
function DraftPick({s,t,selected,choose}:{s:GameState;t:TaskView;selected:boolean;choose:()=>void}){
  const d=reviewPlan(s,t.uid);
  if(!d)return null;
  return <li><button class="draft-pick" data-task={t.uid} aria-pressed={selected} onClick={choose}>
    <Pfp who={d.memberId} name={d.member} size={32}/><b>{d.member}</b>
    <small>{d.deadlineDay===s.day?'오늘':'DAY '+(d.deadlineDay+1)} 밤까지</small>
  </button></li>;
}

function TaskRow({ t, s, run, focused, open }: { t: TaskView; s: GameState; run: Run; focused: boolean; open: () => void }) {
  const draft = t.kind === 'draft' ? reviewPlan(s,t.uid) : null;
  const held = draft && s.feed?.tasks.find(task => task.uid === t.uid)?.heldReview;
  return (
    <li class={`bf pu-item urgent${focused ? ' ftask-focus' : ''}`} data-task-row={t.uid}>
      {draft ? (
        <div class="ftask pu-draft" data-task={t.uid}>
          <div class="pu-draft-head">
            <Pfp who={draft.memberId} name={draft.member} size={40}/>
            <b>{draft.member}</b><span>{held ? '검수 보류 중' : '검수 요청'}</span>
            <small>{draft.deadlineDay === s.day ? '오늘' : 'DAY '+(draft.deadlineDay+1)} 밤까지</small>
          </div>
          <p class="pu-text">{draft.original}</p>
          <div class="pu-draft-bottom">
            <small class="ftask-deadline">{s.feed?.tasks.some(x=>x.uid===t.uid&&privateDraft(x)) ? "기한이 지나면 게시하지 않아요." : "기한이 지나면 원문이 올라가요."}</small>
            <div class="ftask-opts"><button class="primary pu-notice k-review" onClick={open}>{held ? '검수 이어서' : P.review.title} ›</button></div>
          </div>
        </div>
      ) : <div data-task={t.uid}><TaskCard t={t} s={s} run={run} /></div>}
    </li>
  );
}

/** 프로필 메뉴: 그룹 프로필 · 관심 팬. */
function HubScreen({ s, back, go }: { s: GameState; back: () => void; go: (x: Screen) => void }) {
  const H = P.hub;
  const n = (s.feed?.badge ?? 0);
  return (
    <Screen title={H.title} back={back}>
      <ul class="pu-menu">
        <li><button class="gp-entry" onClick={() => go({ t: 'group' })}>
          <GroupBanner s={s}/>
          <span class="gp-entry-info"><span><b>{s.group.name || '우리 팀'}</b><Verified/></span>
            <span class="pu-sub">{H.group}</span></span><span class="pu-chev" aria-hidden="true">›</span>
        </button></li>
        <li><button onClick={() => go({ t: 'fans' })}><b>{P.tabs.fav}</b><span class="pu-sub">{H.fans}</span>{n > 0 && <b class="cn">{n}</b>}<span class="pu-chev" aria-hidden="true">›</span></button></li>
      </ul>
    </Screen>
  );
}

function GroupBanner({s}:{s:GameState}) {
  return <span class="gp-banner" aria-hidden="true"
    style={{backgroundImage:'url('+portraitUrl('scene/portrait/dorm-rooftop.webp')+')'}}>
    <Season month={dateOf(s.day,R).month}/>
    {s.members.map(m => <RosterPixel key={m.id} id={m.id} kind="portrait" fallback={null}/>)}
  </span>;
}

function GroupScreen({ s, nav, back, initial }: { s: GameState; nav: Nav; back: () => void; initial?:string }) {
  const [member, setMember] = useState(initial);
  const [tab, setTab] = useState<ProfileTab>(initial ? '멤버' : '전체');
  const name = s.group.name || '우리 팀';
  const profile = groupProfile(s, R, tab, member);
  const pick = (next:ProfileTab, id?:string) => { setTab(next); setMember(id); };
  const author = s.members.find(m=>m.id === member);
  const empty = tab === '전체' ? P.empty.group : tab === '공식' ? '아직 공식 글이 없어요.'
    : tab === '인용' ? '우리 팀의 글을 인용하면 여기에 모여요.' : tab === '미디어' ? '공개한 사진과 영상이 여기에 모여요.'
    : author ? author.name+' 님이 아직 글을 올리지 않았어요.' : '아직 멤버가 올린 글이 없어요.';
  const localNav: Nav = {...nav, toProfile: p => {
    if (p.kind === 'fan') nav.toProfile(p);
    else if (p.kind === 'member') pick('멤버', p.authorId ?? undefined);
    else pick('공식');
  }};
  return <Screen title="공식 프로필" back={back}>
    <GroupBanner s={s}/>
    {s.day>=7&&<WeekAudience s={s} open={nav.openPost}/>}
    <div class="gp-info">
      <span class="gp-logo" aria-hidden="true">{Array.from(name)[0]}</span>
      <div class="gp-count"><Num value={profile.count}/>게시물</div>
      <div class="gp-count"><Num value={profile.followers}/>팔로워</div>
      <div class="gp-count"><Num value={s.members.length}/>멤버</div>
    </div>
    <div class="gp-name"><b>{name}</b><Verified/></div>
    <div class="pu-sub">{[s.company.name, s.naming?.fandomName && '팬덤 '+s.naming.fandomName].filter(Boolean).join('　·　')}</div>
    <div class="gp-members" role="group" aria-label="멤버별 글">
      {s.members.map(m => <button key={m.id} aria-pressed={member===m.id} onClick={()=>pick('멤버', member===m.id ? undefined : m.id)}>
        <Pfp who={m.id} name={m.name} size={44}/><span>{m.name}</span>
      </button>)}
    </div>
    <div class="gp-tabs" role="group" aria-label="게시물 종류">
      {profileTabs.map(k=><button key={k} aria-pressed={tab===k} onClick={()=>pick(k)}>{k}</button>)}
    </div>
    {tab === '미디어' && profile.list.length ? <div class="gp-media">
      {profile.list.map(p=>{
        const cut = cutById(p.cutId);
        const id=p.personalId;
        if(!cut && id && personalPhotos[id])return <button key={p.id} onClick={()=>nav.openPost(p.id)} aria-label={p.author+' · '+personalPhotos[id]![0]}>
          <img src={portraitUrl(personalPath(id,0))} alt={personalPhotos[id]![0]} loading="lazy"/>
        </button>;
        return <button key={p.id} onClick={()=>nav.openPost(p.id)} aria-label={p.author+' · '+(cut?.title ?? p.photo)}>
          {cut ? <img src={portraitUrl(cut.preview)} alt={cut.alt}/> : <PostMedia p={p} nav={nav}/>}
        </button>;
      })}
    </div> : <ul class="feed-list pu-list inline">
      <PostList list={profile.list} empty={empty} nav={localNav}/>
    </ul>}
  </Screen>;
}

const fanTabs = ['팬 계정', '관심 글', '변화'] as const;

function FansScreen({ s, run, nav, initial, back }: { s: GameState; run: Run; nav: Nav; initial?:string; back: () => void }) {
  const {accounts, favorites, changes} = fanDirectory(s,R);
  const [tab, setTab] = useState<typeof fanTabs[number]>('팬 계정');
  const recent=feedView(s,R,'fav',200).filter(p=>p.quote).slice(0,8);
  const badge = s.feed?.badge ?? 0;
  const [target,openFan]=useState(initial);
  const [query,search]=useState('');
  const [category,filter]=useState('전체');
  const filtered=accounts.filter(f=>(category==='전체'||(category==='관심 팬'?f.fav:f.type===category))&&
    (f.nick+' @'+f.handle).toLowerCase().includes(query.trim().toLowerCase()));
  const selected=filtered.find(f=>f.id===target)??filtered[0];
  return <div class="pl-directory"><Screen title={P.tabs.fav} back={back}>
    <div class="gp-tabs fp-tabs" role="group" aria-label="관심 팬 보기">
      {fanTabs.map(t => <button key={t} aria-pressed={tab===t} onClick={e=>{
        e.currentTarget.closest('.pu-scroll')?.scrollTo(0,0);
        setTab(t);
        if (t==='변화' && badge) run(x=>act.feed.seen(x));
      }}>{t}{t==='변화' && badge>0 && <b class="cn">{badge}</b>}</button>)}
    </div>
    {tab==='팬 계정' && <>
      <div class="pl-filter" data-noswipe>
        {['전체','관심 팬',...new Set(accounts.map(f=>f.type))].map(k=><button key={k} aria-pressed={category===k} onClick={()=>filter(k)}>{k}</button>)}
      </div>
      <input class="pl-search" aria-label="팬 계정 검색" placeholder="이름 또는 아이디 검색" value={query} onInput={e=>search(e.currentTarget.value)}/>
      <div class="fp-summary"><b>관심 등록 {favorites.length}명</b><span>상대에게 알려지지 않아요.</span></div>
      <ul class="feed-list pu-list inline">
        {filtered.map(f => <li key={f.id} class="fp-row" aria-current={selected?.id===f.id}>
          <button class="pu-fanrow" onClick={()=>openFan(f.id)}>
            <Avatar p={{kind:'fan',authorId:f.id,nick:f.nick}} size={44}/>
            <span class="pu-fantx">
              <span class="pu-l1"><b>{f.nick}</b><span class="pu-role">{f.type}</span></span>
              <span class="pu-sub">@{f.handle}</span>
              <span class="fp-status">{f.status}</span>
            </span>
          </button>
          <button class={'fp-star'+(f.fav?' pu-pill':'')} aria-label={f.nick+' 관심 등록'} aria-pressed={f.fav}
            onClick={()=>run(x=>act.feed.interest(x,f.id,!f.fav))}>
            <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 15 8.5 22 9.4 17 14.3 18.3 21.5 12 18 5.7 21.5 7 14.3 2 9.4 9 8.5Z" fill={f.fav?'currentColor':'none'} stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>
          </button>
        </li>)}
      </ul>
    </>}
    {tab==='관심 글' && <ul class="feed-list pu-list inline">
      <PostList list={feedView(s,R,'fav')} empty={favorites.length ? P.empty.fav : '팬 계정에서 별을 누르면 그 팬이 쓴 글이 여기에 모여요.'} nav={nav}/>
    </ul>}
    {tab==='변화' && <ul class="feed-list pu-list inline">
      {recent.map(p=><li key={p.id}><button class="pu-fanrow fp-note" onClick={()=>nav.openPost(p.id)}>
        <Avatar p={p} size={38}/><span class="pu-fantx"><b>{p.author} · {p.quote?.author} 인용</b><span class="pu-sub">{p.text}</span></span>
      </button></li>)}
      {!changes.length && !recent.length && <li class="pu-empty">관심 팬의 활동에 변화가 생기면 여기에 알려드려요.</li>}
      {changes.map(({account:f,day,text},i)=><li key={i}>
        <button class="pu-fanrow fp-note" onClick={()=>{openFan(f.id);filter("전체");search("");}}>
          <Avatar p={{kind:'fan',authorId:f.id,nick:f.nick}} size={38}/>
          <span class="pu-fantx"><span class="pu-sub">DAY {day+1} · @{f.handle}</span>{text}</span>
          <span aria-hidden="true">›</span>
        </button>
      </li>)}
    </ul>}
  </Screen>
    {selected?<FanScreen key={selected.id} s={s} run={run} id={selected.id} nav={nav}/>:
      <p class="pu-empty">조건에 맞는 계정이 없어요.</p>}
  </div>;
}

function Screen({ title, back, children, foot }: { title: string; back?: () => void; children: ComponentChildren; foot?: ComponentChildren }) {
  return (
    <section class="pu-screen" role={back?'dialog':'region'} aria-label={title}>
      <header class="pu-top">{back&&<button class="pu-back" aria-label="뒤로" onClick={back}>‹</button>}<b>{title}</b></header>
      <div class="pu-scroll" data-noswipe={back?true:undefined}>{children}</div>
      {foot && <footer class="pu-foot">{foot}</footer>}
    </section>
  );
}

/** 글 상세: 반응 보기 → 대표 댓글. 매니저는 좋아요 · 댓글을 달지 않음. */
function PostScreen({ s, run, id, nav, back }: { s: GameState; run:Run; id: string; nav: Nav; back?: () => void }) {
  const [quoted,setQuoted]=useState(false);
  const quotes=pulseView(s,R,200).filter(x=>!x.scheduled&&x.quote?.id===id);
  const saved=s.feed?.scraps?.includes(id)??false;
  const D = P.detail;
  const p = feedView(s, R, 'all', 200).find((x) => x.id === id) ?? archivedPersonal(s,R,id) ?? publicFanPost(s,R,id);
  return (
    <Screen title="게시물" back={back}>
      {!p ? <p class="pu-empty">{P.empty.feed}</p> : (
        <>
          <PostRow p={p} nav={nav} detail />
          <LinkShare s={s} run={run} share={{kind:'post',id}} title={p.text} />
          {p.quote?.fan&&<button class="ot-reply" onClick={()=>nav.openFan(p.quote!.fan!)}>{p.quote.author} 프로필 보기 ›</button>}
          <div class="pu-counts">
            <span class="pr"><ReactIcon kind="like" /><b><Num value={p.likes} /></b></span>
            <span class="pr"><ReactIcon kind="comment" /><b><Num value={p.comments} /></b></span>
          </div>
          <div class="gp-tabs ot-scope">
            <button aria-pressed={!quoted} onClick={()=>setQuoted(false)}>답글 {p.comments}</button>
            <button aria-pressed={quoted} onClick={()=>setQuoted(true)}>인용 {quotes.length}</button>
            <button aria-pressed={saved} onClick={()=>run(x=>toggleScrap(x,id))}>{saved?'스크랩 취소':'수첩 스크랩'}</button>
          </div>
          {quoted?<ul class="feed-list pu-list inline"><PostList list={quotes} empty="아직 인용한 글이 없어요." nav={nav}/></ul>:<>
          <h3 class="pu-h">{p.lines.length ? D.top : D.comments}</h3>
          {p.lines.length === 0 && <p class="pu-sub">{D.noComments}</p>}
          <ul class="pu-comments">
            {p.lines.map((l,i)=>{
              const fan=lineAuthor(s,l);
              return <li key={i} class={i===0?'top':''}>{fan?<><button class="ot-reply" onClick={()=>nav.openFan(fan.id)}><Avatar p={{kind:'fan',authorId:fan.id,nick:fan.nick}} size={30}/>{fan.nick}</button>{l.slice(l.indexOf('　')+1)}</>:l}</li>;
            })}
          </ul>
          {p.similar > 0 && <p class="pu-sub">+{p.similar}</p>}
          <p class="pu-sub pu-note">{D.note}</p></>}
        </>
      )}
    </Screen>
  );
}

/** 팬 계정: 가로 커버 + 겹친 76px 프사 · 비공개 관심 · 소개 · 첫 언급(실제 기록만) · 최근 글. */
function FanScreen({ s, run, id, nav, back }: { s: GameState; run: Run; id: string; nav: Nav; back?: () => void }) {
  const [view,change]=useState('글');
  const F = P.fan;
  const f: FanProfile | null = fanProfile(s, R, id);
  if (!f) return <Screen title="계정 기록" back={back}><p class="pu-empty">{P.empty.feed}</p></Screen>;
  const recentChange=s.feed?.notes?.slice().reverse().find(n=>n.fan===id);
  const cover=fanArt(f.id,'cover');
  const posts=pulseView(s,R,200).filter(p=>!p.scheduled&&(view==='답글'?p.lines.some(l=>lineAuthor(s,l)?.id===id):
    p.kind==='fan'&&p.authorId===id&&(view==='글'||(view==='인용'?p.quote:p.photo||p.cutId||p.attachment))));
  return (
    <Screen title="계정 기록" back={back}>
      <div class="pu-cover" style={{ '--h': String(hue(f.id)), backgroundImage:cover ? 'url('+cover+')' : undefined }} aria-hidden="true" />
      <div class="pu-fanhead">
        <span class="pu-av76"><Avatar p={{ kind: 'fan', authorId: f.id, nick: f.nick }} size={76} /></span>
        <button class={`pu-switch${f.interest ? ' on' : ''}`} role="switch" aria-checked={f.interest} onClick={() => run((x) => act.feed.interest(x, f.id, !f.interest))}>
          {f.interest ? '★ '+F.interestOn : '☆ 관심 등록'}
        </button>
      </div>
      <div class="fp-title"><h2 class="pu-fname">{f.nick}</h2><span class="pu-role">{f.type}</span></div>
      <p class="pu-sub">@{f.handle} · {f.status}</p>
      {f.bio && f.bio!=='—' && <p class="pu-text fp-bio">{f.bio}</p>}
      <p class="pu-sub pu-hint">{F.interestHint}</p>
      {(recentChange||f.first) && <div class="fp-first">
        <b>{recentChange?'관심 팬 변화':'보관 중인 가장 오래된 글'} · DAY {(recentChange?.day??f.first?.day??0)+1}</b>
        <p class="pu-text">{recentChange?.text??f.first?.text}</p>
      </div>}
      <div class="gp-tabs">{['글','사진','인용','답글'].map(k=><button key={k} aria-pressed={view===k} onClick={()=>change(k)}>{k}</button>)}</div>
      {posts.length === 0 ? <p class="pu-sub">{F.recentNone}</p> : (
        <ul class="feed-list pu-list inline"><PostList list={posts} empty={F.recentNone} nav={nav} /></ul>
      )}
    </Screen>
  );
}

function AlbumScreen({ s, cut, back, openPost }: { openPost:(id:string)=>void; s: GameState; cut?: Cut; back: () => void }) {
  return <section class="pu-screen pu-album"><Album photos={albumPosts(s,R)} openPost={openPost} cuts={cuts} history={s.feed?.photoShelf?.history} store={store} initial={cut} close={back} /></section>;
}

function PersonIcon() {
  return <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6" /><path d="M4.5 20c.8-4 3.7-6 7.5-6s6.7 2 7.5 6" /></svg>;
}

function AlbumIcon() {
  return <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5" /><circle cx="9" cy="10" r="1.8" /><path d="M3.5 17.5L9 13l4 3.5 3-2.5 4.5 3.5" /></svg>;
}
