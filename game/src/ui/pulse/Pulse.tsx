import { memberImg } from '../member-art';
import { AnswerMark, answerLabel, cardOf as doneCardOf, justAnswered, replyOf, valueRows } from '../incident-done';
import { EmptyPreview } from '../EmptyPreview';
import { LinkShare } from '../LinkShare';
import { shortIn, shortName } from './short-name';
import {greetingDay} from '../../core/weekly-prologue';
import {SeriesDoor} from '../Series';
import '../social-reader.css';
import {footage} from '../../core/ending';
import {endingPhoto} from '../../core/feed';
import {BuzzClip} from '../PublicMotion';
import {fanArt,OfficialPhoto,scraps} from './Stories';
import { scoopArt } from '../StoryArt';
import { cssUrl } from '../Face';
import { Card, commentFans, memberArt, TrendDesk, TrollDesk } from './Desks';
import {fanRecord,lineAuthor,toggleScrap} from '../../core/pulseStories';
import {pulseView} from '../../core/feed';
import {PersonalPulse,personalPhotos,personalPath} from "./PersonalPulse";
import { Season } from '../PublicMotion';
import { dateOf } from '../../core/bonds';
import { LivePhoto } from './LivePhoto';
import { useBack } from '../navigation';
import { RosterPixel } from '../RosterPixel';
import { readScoop, scoopList } from '../../core/scoop';
import { ScoopDetail, ScoopList } from './Scoop';
import { Snapshot, Verified, photoIds } from './PostMedia';
import {portraitUrl} from '../Face';
import {Pulse08} from '../FirstWeek08';
import {pulseReadable} from '../../core/feed';
// PULSE 하단 탭 화면(DEC-199): 글 · 팬 커뮤니티 · 기사 한 줄기 + 실시간 트렌드. 글은 data/feed-ui.json pulse(자리글, Codex).
// 엔진(core/feed.ts)의 view 함수 결과만 그림. 숨김 값 · 팬 성장 숫자는 쓰지 않음. 매니저는 좋아요 · 댓글을 달지 않음(반응은 읽기만).
// 전체 화면 상세(글 · 팬 계정 · 검수 · 공식 글 · 사진첩)는 피드 위에 겹쳐 올림 — 피드는 그대로 남아 있어 뒤로 가면 탭 · 스크롤 자리가 그대로.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import feedUi from '../../../data/feed-ui.json';
import { privateDraft, archivedPersonal, fanProfile, feedUnread, feedView, reviewPlan, officialLeft, scheduledOfficial, tasksView, type FanProfile, type PostView, type TaskView } from '../../core/feed';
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
import { PostSheet, ReactIcon, TaskCard } from '../Feed';
import { fanDirectory, publicFanPost } from './fan-profile';
import { groupProfile } from './group-profile';
import { BuzzDetail } from './BuzzBoard';
import {WeekAudience} from "./WeekAudience";
import { streamItems, trendFeed, type StreamItem, type Trend } from '../../core/pulse-stream';
import { buzzRecords, sourceName } from '../../core/buzzNotes';
import { incidentDef, optionOpen } from '../../core/incidents';
import { pressHint } from '../../core/press';
import { needText } from '../../core/manager';
import { money } from '../num';
import UI from '../../../data/pulse-ui.json';
import { useShellRequest } from '../shell-nav';
import ROOM from '../../../data/meeting-room.json';
import { fandomNameDue, TUT } from '../../core/fixed4';
import { cleanName } from '../../core/naming';
import './pulse.css';
import './pulse-dark.css';
import './pulse-pages.css';
import './pulse-px.css';
import { FaceSlot, PulseFace, type Who } from './PulseFace';
import { anonHandle, memberHandle, newsHandle, officialHandle, postHandle } from './ids';
import { WordReview } from './WordReview';
import { bustArt } from '../new-art';
import { isScene, scenePos } from '../scene-focus';

type Run = (f: (s: GameState) => unknown) => void;
const FIRST_ART = ['T01', 'T02', 'T03', 'T20'];
type Choose = (inc: GameState['incidents'][number], opt: string) => void;
const P = feedUi.pulse;
type Screen = {t:'buzz';id:string} | { t: 'article'; id: string } | { t: 'post'; id: string } | { t: 'fan'; id: string } | { t: 'review'; uid: string } | { t: 'troll'; uid: string } | { t: 'write' } | { t: 'album'; cut?: Cut } | { t: 'profile'; member?: string } | { t: 'saved' } | { t: 'trend'; word: string };

const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const agoOf = (now: number, at: number) => { const h = Math.floor((now - at) / 60); return h < 1 ? '방금' : h < 24 ? `${h}시간 전` : `${Math.floor(h / 24)}일 전`; };

/**
 * PULSE 하단 탭(DEC-199): BUZZ · SCOOP 메뉴 없이 한 줄기. 위에는 급한 기사 · 올리기 전 검수 · 대응 줄, 왼쪽 글, 오른쪽 트렌드.
 * 전체 화면 상세는 피드 위에 겹쳐 올림 — 피드는 그대로 남아 있어 뒤로 가면 스크롤 자리가 그대로. 기사는 소셜 기능이 잠겨 있어도 열림.
 */
export function PulseApp({ s, run, focus, open, choose, article }: { s: GameState; run: Run; focus: { uid: string; n: number } | null; open: boolean; choose: Choose; article?: { id: string; held: boolean; leave: () => void } }) {
  const [stack, setStack] = useState<Screen[]>([]);
  const top = stack[stack.length - 1];
  const push = (x: Screen) => setStack((a) => [...a, x]);
  const pop = () => setStack((a) => a.slice(0, -1));
  const readable = open || pulseReadable(s, R);
  const left = open ? officialLeft(s, R) : 0;
  const u = feedUnread(s);
  const tasks = open ? tasksView(s) : [];
  const intro = !!s.firstWeek08 && s.firstWeek08.decision !== 'posted' &&
    (s.day===greetingDay(s) || (s.day>greetingDay(s)&&s.day>=7 && !!s.firstWeek08.draft));
  const drafts = tasks.filter((t) => t.kind === 'draft').sort((a, b) => a.deadlineDay! - b.deadlineDay!);
  const trolls = tasks.filter((t) => t.kind === 'troll');
  const all = streamItems(s, R, open);
  const trends = open ? trendFeed(s, R) : [];
  const urgent = scoopList(s).find((a) => a.pending);
  // 화면에서만: 위 알림에 뜬 기사는 줄에서 빼고, 가장 새 멤버 사진 글 하나를 맨 위에 둠(저장 · 엔진 순서는 그대로)
  const shown = all.filter((i) => !(urgent && i.kind === 'news' && i.id === urgent.message.id));
  const lead = shown.find((i) => i.kind === 'post' && i.post.kind === 'member' && !!postImage(i.post));
  const stream = lead ? [lead, ...shown.filter((i) => i !== lead)] : shown;

  // 전체 메뉴 「PULSE」(옛 BUZZ · SCOOP 자리): 겹친 화면을 닫고 첫 화면으로
  useShellRequest(['pulse'], () => setStack([]));
  // 메일 「검수하러 가기」 → 그 검수 화면
  useEffect(() => {
    if (!focus) return;
    const t = tasksView(s).find((x) => x.uid === focus.uid);
    setStack(t ? [{ t: t.kind === 'draft' ? 'review' : 'troll', uid: t.uid }] : []);
  }, [focus?.uid, focus?.n]);
  // 첫 화면을 보면 새 글은 읽은 것으로(표시값만). 기사는 열었을 때만 읽음.
  useEffect(() => { if (open) run((x) => act.feed.tab(x, 'pulse')); }, [open, u.posts]);
  // DEC-213: 급한 기사는 여기서 열고, 답할 때까지 뒤로 가기를 막음
  const here = !!article && top?.t === 'article' && top.id === article.id;
  useEffect(() => { if (article) { setStack([{ t: 'article', id: article.id }]); run((x) => readScoop(x, article.id)); } }, [article?.id]);
  const leave = here ? () => { pop(); article!.leave(); } : pop;
  useBack('pulse', !top ? undefined : here && article!.held ? () => {} : leave);

  const openArticle = (id: string) => { push({ t: 'article', id }); run((x) => readScoop(x, id)); };
  const openBuzz = (id: string) => push({ t: 'buzz', id });
  const openItem = (item: StreamItem) => item.kind === 'post' ? push({ t: 'post', id: item.id }) : item.kind === 'buzz' ? openBuzz(item.id) : openArticle(item.id);
  const toProfile = (p: PostView) => {
    if (p.kind === 'fan' && p.authorId) push({ t: 'fan', id: p.authorId });
    else push({ t: 'profile', member: p.kind === 'member' ? p.authorId ?? undefined : undefined });
  };
  const nav = { openFan:(id:string)=>push({t:'fan',id}), members: s.members, album: (cut: Cut) => push({ t: 'album', cut }), toProfile, openPost: (id: string) => push({ t: 'post', id }) };
  const badge = open ? s.feed?.badge ?? 0 : 0;

  return (
    <section class="pane pane-news newspane pu pl pxp" data-news="pulse" style={{ '--pu-art': cssUrl('scene/portrait/practice-room.webp') }}>
      <header class="pu-bar">
        <b class="pu-logo">PULSE</b>
        <span class="pu-bar-r">
          <button class="pu-saved" data-pulse-saved disabled={!open} onClick={() => setStack([{ t: 'saved' }])}><span class="pu-pill">{UI.saved}</span>{badge > 0 && <i class="pu-ibdot" aria-hidden="true" />}</button>
          <button class="pu-writebtn" data-pulse-write disabled={!(left > 0 || (open && (scheduledOfficial(s) || footage(s).length)))} onClick={() => setStack([{ t: 'write' }])}><span class="pu-pill">{UI.write}</span></button>
        </span>
      </header>
      <div class="pu-body">
        <div class="pu-cols">
          <div class="pu-scrollbox pu-stream">
            {urgent ? <button class="pu-strip hot" data-urgent={urgent.message.id} onClick={() => openArticle(urgent.message.id)}>
              <span class="pu-sq" aria-hidden="true">S</span>
              <span class="pu-strip-tx"><b>{urgent.title}</b><small>{render(UI.urgent.title, { time: untilText(s, urgent.incident!.deadline) })}</small></span>
              <em>{UI.urgent.open}</em>
            </button>
              : drafts[0] ? <ReviewStrip s={s} uid={drafts[0].uid} more={drafts.length - 1} open={() => push({ t: 'review', uid: drafts[0]!.uid })} />
              : trolls[0] && <button class="pu-strip" data-task={trolls[0].uid} onClick={() => push({ t: 'troll', uid: trolls[0]!.uid })}>
                <span class="pu-sq" aria-hidden="true">?</span>
                <span class="pu-strip-tx"><b>{render(P.notice.response, { n: String(trolls.length) })}</b></span>
                <em>{UI.urgent.open}</em>
              </button>}
            {!open && pulseReadable(s, R) && <Pulse08 s={s} run={run} />}
            {!readable && <p class="pu-empty pu-locked">{P.locked} <TutorialLock day={unlockDay(s, 'social', R)} /></p>}
            {open && !intro && <SeriesDoor s={s} run={run} channel="F" />}
            {open && intro && <Pulse08 s={s} run={run} />}
            {open && !intro && scheduledOfficial(s) && <button class="pu-strip quiet" onClick={() => push({ t: 'write' })}>{render(P.notice.scheduled, { 시각: clock(scheduledOfficial(s)!.minute) })}</button>}
            {open && fandomNameDue(s, R) && <FandomPick s={s} run={run} />}
            <ul class="feed-list pu-list">
              {stream.map((item) => <li key={item.kind + item.id} class="pu-item"><StreamRow item={item} s={s} run={run} open={() => openItem(item)} profile={toProfile} /></li>)}
              {!stream.length && readable && !intro && <li class="pu-empty">{P.empty.feed}</li>}
            </ul>
          </div>
          {open && trends.length > 0 && <aside class="pu-trends" aria-label={UI.trends}>
            <h3>{UI.trends}</h3>
            <ol class="pu-tl" style={{ '--rows': Math.min(5, trends.length) } as Record<string, number>}>{trends.slice(0, 5).map((t, i) => <li key={t.word}><button onClick={() => push({ t: 'trend', word: t.word })}>
                <em>{i + 1}</em><span><b>{shortIn(t.word, s.members)}</b><small>{trendCount(t)}</small></span><FaceSlot ids={s.members.filter((m) => t.members.includes(m.name)).map((m) => m.id)} />
              </button></li>)}</ol>
          </aside>}
        </div>
      </div>
      {top && (
        <div class={top.t === 'review' ? 'pu-layer full' : 'pu-layer'}>
          {top.t==='buzz' && <BuzzDetail key={top.id} id={top.id} s={s} run={run} close={pop}/>}
          {top.t === 'article' && <ArticleScreen key={top.id} id={top.id} s={s} run={run} choose={choose} back={here ? (article!.held ? undefined : leave) : pop} held={here} open={openItem} />}
          {stack.map((layer,i)=>layer.t==='post'&&<div class="gp-layer" key={'post'+i} hidden={layer!==top}>
            <PostScreen s={s} run={run} id={layer.id} nav={nav} back={pop}/>
          </div>)}
          {top.t === 'review' && <WordReview pulseEditor s={s} run={run} uid={top.uid} back={pop} />}
          {top.t === 'troll' && <Screen title={UI.troll.ask} head="PULSE" back={pop}>
            {tasks.filter((t) => t.uid === top.uid).map((t) => <TrollDesk key={t.uid} t={t} s={s} run={run} />)}
            {!tasks.some((t) => t.uid === top.uid) && <p class="pu-empty">{P.empty.feed}</p>}
          </Screen>}
          {top.t === 'write' && <PostSheet s={s} run={run} close={pop} />}
          {stack.map((layer,i) => layer.t === 'album' &&
            <div key={'album'+i} class="gp-layer" hidden={layer !== top}>
              <AlbumScreen s={s} cut={layer.cut} back={pop} openPost={nav.openPost}/>
            </div>)}
          {stack.map((layer,i) => layer.t === 'profile' &&
            <div key={'profile'+i} class="gp-layer" hidden={layer !== top}>
              <ProfileScreen s={s} nav={nav} back={pop} member={layer.member} album={() => push({ t: 'album' })}/>
            </div>)}
          {stack.map((layer,i) => layer.t === 'fan' &&
            <div key={'fan'+i} class="gp-layer" hidden={layer !== top}>
              <FanScreen s={s} run={run} nav={nav} back={pop} id={layer.id}/>
            </div>)}
          {stack.map((layer,i) => layer.t === 'saved' &&
            <div key={'saved'+i} class="gp-layer" hidden={layer !== top}>
              <SavedScreen s={s} run={run} nav={nav} back={pop} home={() => setStack([])} openArticle={openArticle} openBuzz={openBuzz}/>
            </div>)}
          {top.t === 'trend' && <Screen title={'#' + shortIn(top.word, s.members)} head="PULSE" back={pop}>
            <TrendDesk title={shortIn(top.word, s.members)} art={s.members.find((m) => top.word.includes(m.name.slice(1)))?.id && memberArt(s.members.find((m) => top.word.includes(m.name.slice(1)))!.id)}
              cards={(trends.find((t) => t.word === top.word)?.items ?? []).map((item) => ({ key: item.kind + item.id, ...cardOf(s, item), open: () => openItem(item) }))} />
          </Screen>}
        </div>
      )}
    </section>
  );
}

/** 팬덤 이름(DEC-218): 데뷔 뒤 첫 PULSE의 팬 글에서 후보를 고르거나 직접 씀. 안 골라도 됨. */
function FandomPick({ s, run }: { s: GameState; run: Run }) {
  const [nm, setNm] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const F = ROOM.fandom, T = TUT.fandom;
  const fans = commentFans(s);
  const choose = (name: string) => {
    const c = cleanName(name, R);
    if (!c.ok) { setErr(c.error); return; }
    run((x) => { const e = act.t4.nameFandom(x, c.name); if (e) setErr(e); });
  };
  return <section class="pu-fandom" data-fandom>
    {F.posts.map((t, i) => { const f = fans[i % Math.max(1, fans.length)];
      return <article key={i} class="pu-say"><PulseFace who={{ kind: 'fan', id: f?.id ?? null, name: f?.nick }} />
        <span><span class="pu-l1"><b>{f?.nick}</b><small class="pu-at">{f?.id && fanRecord(f.id)?.handle ? '@' + fanRecord(f.id)!.handle : ''}</small></span><span class="pu-rowtext">{t}</span></span></article>; })}
    <p class="pu-fandom-ask">{F.ask}　{T.prompt}</p>
    <div class="pu-fandom-picks">{F.candidates.map((c) => <button type="button" key={c} data-cand={c} onClick={() => choose(c)}>{c}</button>)}</div>
    <form class="pu-fandom-own" onSubmit={(e) => { e.preventDefault(); choose(nm); }}>
      <input value={nm} maxLength={R.naming.maxLen + 4} placeholder={T.placeholder} aria-label={T.placeholder} onInput={(e) => { setNm(e.currentTarget.value); setErr(null); }} />
      <button type="submit" disabled={!nm.trim()}>{T.confirm}</button>
    </form>
    {err && <p class="pu-fandom-err" role="alert">{err}</p>}
  </section>;
}

interface Nav { openFan:(id:string)=>void; members: GameState['members']; album: (cut: Cut) => void; toProfile: (p: PostView) => void; openPost: (id: string) => void }

function untilText(s: GameState, deadline: number) {
  const left = Math.max(0, deadline - (s.day * 1440 + s.minute));
  return left < 60 ? `${left}분` : left < 1440 ? `${Math.floor(left / 60)}시간` : `${Math.floor(left / 1440)}일`;
}
const trendCount = (t: Trend) => [t.posts && render(UI.trendPosts, { n: String(t.posts) }), t.news && render(UI.trendNews, { n: String(t.news) })].filter(Boolean).join(' · ');

function ReviewStrip({ s, uid, more, open }: { s: GameState; uid: string; more: number; open: () => void }) {
  const d = reviewPlan(s, uid);
  if (!d) return null;
  return <button class="pu-strip review" data-task={uid} onClick={open}>
    <PulseFace who={{ kind: 'member', id: d.memberId }} />
    <span class="pu-strip-tx"><b>{render(UI.review.row, { name: shortName(d.member) })}</b>
      <small>{d.deadlineDay === s.day ? UI.review.today : render(UI.review.until, { n: String(d.deadlineDay + 1) })}{more > 0 && '　' + render(UI.review.rowMore, { n: String(more) })}</small></span>
    <em>{UI.review.open}</em>
  </button>;
}

const Mark = ({ on, toggle }: { on: boolean; toggle: () => void }) =>
  <button class="pu-mark" aria-pressed={on} aria-label={on ? '저장 취소' : '글 저장'} onClick={toggle}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v16l-6-4-6 4z" /></svg>
  </button>;

/** 트렌드 묶음 · 저장한 글의 카드 한 장. 사진 칸은 늘 정사각(사진이 없으면 글쓴이 프로필). */
function cardOf(s: GameState, item: StreamItem) {
  if (item.kind === 'news') {
    const art = newsArt(item.article);
    return { face: <PulseFace who={{ kind: 'news' }} />, name: item.article.byline ?? 'SCOOP', handle: newsHandle, text: item.article.title, cls: 'news', shot: art };
  }
  if (item.kind === 'buzz') return { face: <PulseFace who={{ kind: 'anon', id: item.buzz.id }} />, name: UI.anonName, handle: anonHandle(item.buzz.id), text: item.buzz.title };
  const p = item.post;
  return { face: <PulseFace who={whoOf(p)} />, name: p.kind === 'member' ? shortName(p.author) : p.author, handle: postHandle(s.group.name, p),
    member: p.kind === 'member' ? p.authorId ?? undefined : undefined, text: p.text || p.attachment || p.photo || '', shot: shotOf(s, p) };
}

const whoOf = (p: Pick<PostView, 'kind' | 'authorId' | 'author'>): Who =>
  p.kind === 'member' && p.authorId ? { kind: 'member', id: p.authorId } : p.kind === 'official' ? { kind: 'official' } : { kind: 'fan', id: p.authorId, name: p.author };

/** 글의 사진(정사각 칸에 담음). 없으면 undefined → 프로필 그림이 그 칸을 채움. */
function shotOf(s: GameState, p: PostView) {
  const path = postImage(p);
  if (path) return <img src={portraitUrl(path)} alt="" />;
  if (p.photo && p.material && p.material !== 'intro08') return <OfficialPhoto material={p.material} ids={photoIds(p, s.members)} label={p.photo} />;
  return undefined;
}

/** 기사 사진: 기사 그림 → 기사 속 멤버 → 장소. */
function newsArt(a: ReturnType<typeof scoopList>[number]) {
  const art = scoopArt(a.message.id);
  if (art) return <img src={portraitUrl(art)} alt="" />;
  if (a.member) return <img {...memberImg(portraitUrl(memberArt(a.member)), 'chest')} alt="" />;
  return <img src={portraitUrl('scene/portrait/' + a.scene + '.webp')} alt="" />;
}

/** 글에 붙은 그림 한 장(없으면 undefined). */
function postImage(p: PostView) {
  return p.reviewPhoto === 'selfie' ? personalPath('J14', 2) : p.personalId && personalPhotos[p.personalId] ? personalPath(p.personalId, 0) : cutById(p.cutId)?.preview;
}

/** 한 줄기의 한 칸: 왼쪽 정사각 사진 · 프로필 · 이름 · @아이디 · 글 · 반응. 카드 높이와 자리는 모두 같음. */
function StreamRow({ item, s, run, open, profile }: { item: StreamItem; s: GameState; run: Run; open: () => void; profile: (p: PostView) => void }) {
  const now = s.day * 1440 + s.minute;
  if (item.kind === 'news') {
    const a = item.article, id = a.message.id;
    return <article class="pu-row news" data-scoop={id}>
      <span class="pu-shot" onClick={open}>{newsArt(a)}</span>
      <span class="pu-avbox"><PulseFace who={{ kind: 'news' }} /></span>
      <button class="pu-rowbody" onClick={open}>
        <span class="pu-l1"><b class="pu-name">{a.byline ?? 'SCOOP'}</b>{a.pending && <em class="due">대응 필요</em>}{!a.message.read && <i class="unread" role="img" aria-label="안 읽음" />}</span>
        <span class="pu-at">@{newsHandle} · {a.category} · {agoOf(now, item.at)}</span>
        <span class="pu-rowtext">{a.title}</span>
      </button>
      <div class="pu-rowstats"><Mark on={s.feed?.savedNews?.includes(id) ?? false} toggle={() => run((x) => toggleSavedNews(x, id))} /></div>
    </article>;
  }
  if (item.kind === 'buzz') {
    const b = item.buzz;
    return <article class="pu-row anon" data-buzz={b.id}>
      <span class="pu-shot" onClick={open}><PulseFace who={{ kind: 'anon', id: b.id }} /></span>
      <span class="pu-avbox"><PulseFace who={{ kind: 'anon', id: b.id }} /></span>
      <button class="pu-rowbody" onClick={open}>
        <span class="pu-l1"><b class="pu-name">{UI.anonName}</b>{b.unread && <i class="unread" role="img" aria-label="안 읽음" />}</span>
        <span class="pu-at">@{anonHandle(b.id)} · {b.when}</span>
        <span class="pu-rowtext">{b.title}</span>
      </button>
      <div class="pu-rowstats"><span><ReactIcon kind="comment" />{b.replies.length}</span><span class="h"><ReactIcon kind="like" /><Num value={b.up} /></span></div>
    </article>;
  }
  const p = item.post;
  const linked = !p.byline || !!fanRecord(p.authorId ?? '');
  const handle = postHandle(s.group.name, p);
  return <article class={'pu-row k-' + p.kind} data-post={p.id}>
    <span class="pu-shot" onClick={open}>{shotOf(s, p) ?? <PulseFace who={whoOf(p)} />}</span>
    <button class="pu-avbox" disabled={!linked} aria-label={p.author + ' ' + P.post.profile} onClick={() => profile(p)}><PulseFace who={whoOf(p)} /></button>
    <button class="pu-rowbody" onClick={open}>
      <span class="pu-l1"><b class="pu-name" data-m={p.kind === 'member' ? p.authorId : undefined}>{p.kind === 'member' ? shortName(p.author) : p.author}</b>{p.kind === 'official' && <Verified />}</span>
      <span class="pu-at">{handle ? '@' + handle + ' · ' : ''}{p.when}</span>
      <span class="pu-rowtext">{p.text || p.attachment || p.photo}</span>
    </button>
    <div class="pu-rowstats"><span><ReactIcon kind="comment" /><Num value={p.comments} /></span><span class="h"><ReactIcon kind="like" /><Num value={p.likes} /></span>
      {p.quote && <span class="q">↻ {p.quote.author} 인용</span>}<Mark on={s.feed?.scraps?.includes(p.id) ?? false} toggle={() => run((x) => toggleScrap(x, p.id))} /></div>
  </article>;
}

/** 기사 읽기. 대응이 필요하면 읽는 자리에서 카드로 고름(고르기 전에는 비용만). */
function ArticleScreen({ s, run, id, choose, back, open, held }: { s: GameState; run: Run; id: string; choose: Choose; back?: () => void; held?: boolean; open: (item: StreamItem) => void }) {
  const a = scoopList(s).find((x) => x.message.id === id);
  const saved = s.feed?.savedNews?.includes(id) ?? false;
  if (!a) return <Screen title="기사" head="PULSE" back={back}><p class="pu-empty">{P.scoop.empty}</p></Screen>;
  const inc = a.incident;
  // 여기서 답했으면 카드가 남은 화면을 벗어날 때까지 유지
  const [wasOpen] = useState(() => inc?.status === 'open');
  const urgent = inc?.status === 'open' || !!(inc && (held || wasOpen));
  // 같은 트렌드에서 이어지는 글. 묶음이 없으면 다른 최근 기사
  const trend = urgent ? [] : (trendFeed(s, R).find((t) => t.items.some((i) => i.kind === 'news' && i.id === id))?.items ?? []).filter((i) => !(i.kind === 'news' && i.id === id));
  const related = urgent ? [] : (trend.length ? trend : streamItems(s, R, true).filter((i) => i.kind === 'news' && i.id !== id)).slice(0, 3);
  const save = <button class="pp-btn" aria-pressed={saved} onClick={() => run((x) => toggleSavedNews(x, id))}>{saved ? UI.article.saved : UI.article.save}</button>;
  const paper = <div class="pp-paper"><PulseFace who={{ kind: 'news' }} /><span><b>{a.byline ?? 'SCOOP'}</b><span class="pu-at">@{newsHandle}</span>
    <small class={inc?.status === 'open' ? 'due' : ''}>{inc?.status === 'open' ? render(UI.urgent.title, { time: untilText(s, inc!.deadline) }) : a.category + ' · ' + agoOf(s.day * 1440 + s.minute, a.message.day * 1440 + a.message.minute)}</small></span></div>;
  return <Screen title="기사" head="PULSE" back={back}>
    {urgent ? <div class="pp-urgent" data-inc-place={held ? '' : undefined}>
      <div class="pp-place" style={{ '--pp-place': cssUrl('scene/portrait/ilshin-stairs-dusk.webp') } as Record<string, string>} aria-hidden="true" />
      <article class="pp-news">{paper}<div class="pp-title"><h2>{a.title}</h2>
        <button class="pp-mark" aria-pressed={saved} aria-label={saved ? UI.article.saved : UI.article.save} onClick={() => run((x) => toggleSavedNews(x, id))}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v16l-5-4-5 4z" /></svg></button></div>{a.body && <p>{a.body}</p>}</article>
      <IncidentCards s={s} inc={inc!} choose={choose} />
      {inc!.status !== 'open' && <button type="button" class="px-btn-main pp-next" onClick={back}>다음</button>}
    </div> : <div class="pp-post">
      <figure class="pp-shot">{newsArt(a)}<figcaption class="pd-cap"><b>{a.byline ?? 'SCOOP'} <small class="pu-at">@{newsHandle}</small></b><span>{a.title}</span></figcaption></figure>
      <div class="pp-side">
        {paper}
        {a.body && <p class="pp-box">{a.body}</p>}
        {inc && <Answered s={s} inc={inc} />}
        <div class="pp-acts">{save}{!inc && <LinkShare s={s} run={run} share={{ kind: 'news', id }} title={a.title} />}</div>
        {related.map((item) => <Card key={item.kind + item.id} {...cardOf(s, item)} open={() => open(item)} />)}
      </div>
    </div>}
  </Screen>;
}
/** 나중에 다시 연 기사: 내가 고른 답과 멤버 답장만. 바뀐 값은 고른 순간에만 보이고 여기 남기지 않음 */
function Answered({ s, inc }: { s: GameState; inc: GameState['incidents'][number] }) {
  const reply = replyOf(s, inc), label = answerLabel(inc).split(' — ').at(-1)!;
  if (!label && !reply) return null;
  return <div class="pp-said" data-inc-done={inc.status}>
    {label && <p class="pp-said-me">{label}</p>}
    {inc.status === 'expired' && <small>시한 지나 멤버가 정함</small>}
    {reply && <p class="pp-said-re"><b>{s.members.find((m) => m.id === reply.from)?.name}</b>{reply.text}</p>}
  </div>;
}
/** 답한 뒤(DEC-213): 고른 카드는 모양 그대로 남고 나머지는 아래로 물러남. 바뀐 값은 옆에 크게. */
function Kept({ s, inc, options }: { s: GameState; inc: GameState['incidents'][number]; options: { id: string; face: ComponentChildren }[] }) {
  const [live] = useState(() => justAnswered.has(inc.uid));
  // 카드가 자리를 잡은 뒤에 두 불빛(연출이 카드 움직임을 덮지 않게)
  const [settled, setSettled] = useState(!live);
  useEffect(() => { if (!settled) { const t = setTimeout(() => setSettled(true), 800); return () => clearTimeout(t); } }, []);
  const c = doneCardOf(s, inc), reply = replyOf(s, inc);
  const at = Math.max(0, options.findIndex((o) => o.id === inc.chosen)), mid = (options.length - 1) / 2;
  const rows = c ? valueRows(s, c) : [];
  const who = inc.members.length > 1 ? 'group' : inc.members[0] ?? 'group';
  return <div class={'pu-kept' + (live ? ' live' : '')} data-inc-done={inc.status}>
    <div class="pu-kept-row">
      <div class="pu-card" style={{ '--from': at - mid } as Record<string, number>}>{options[at]!.face}</div>
      {rows.length > 0 && <ul class="pu-values">{rows.map((r) => <li key={r.who}>
        {r.id && <Pfp link who={r.id} size={28} />}{r.who && <b>{r.who}</b>}
        {r.items.map((x) => <span key={x.text} class={x.good === undefined ? '' : x.good ? 'up' : 'down'}>{x.text}</span>)}
      </li>)}</ul>}
    </div>
    {inc.status === 'expired' && <p class="pu-kept-note">시한 지나 멤버가 정함</p>}
    {reply && <p class="pu-kept-note"><b>{s.members.find((m) => m.id === reply.from)?.name}</b> {reply.text}</p>}
    {live && options.length > 1 && <div class="pu-gone" aria-hidden="true">{options.map((o, i) => <div key={o.id} class="pu-card" style={{ visibility: i === at ? 'hidden' : undefined, '--tilt': `${(i - mid) * 4}deg` } as Record<string, string | undefined>}>{o.face}</div>)}</div>}
    {settled && inc.status === 'done' && <AnswerMark s={s} inc={inc} room={who} mark={false} />}
  </div>;
}
export function IncidentCards({ s, inc, choose }: { s: GameState; inc: GameState['incidents'][number]; choose: Choose }) {
  const [pick, set] = useState<string>();
  const def = incidentDef(inc.id);
  if (!def) return null;
  const press = pressHint(s, inc.id, R);
  const face = (o: (typeof def.options)[number], fixed?: string) => {
    const [title, ...more] = o.label.split(' — ');
    const note = fixed !== undefined ? fixed : press && o.id === 'cover' ? (press.money ? '비용 ' + money(press.cost) : '인맥 소모') : ((o.check ? o.success : o.effects)?.['co.balance'] ?? 0) < 0 ? '비용 ' + money(-(o.check ? o.success : o.effects)!['co.balance']!) : '';
    return <><b>{title}</b>{more.length > 0 && <span>{more.join(' — ')}</span>}{note && <small>{note}</small>}</>;
  };
  // 남은 카드의 비용은 실제로 쓴 값으로(답한 뒤에는 다음 대응의 값이 달라짐)
  const spent = doneCardOf(s, inc)?.changes.find((x) => x.unit === '원' && x.by < 0)?.by;
  if (inc.status !== 'open') return <Kept s={s} inc={inc} options={def.options.map((o) => ({ id: o.id, face: face(o, o.id === inc.chosen ? (spent ? '비용 ' + money(-spent) : o.id === 'cover' ? '인맥 소모' : '') : undefined) }))} />;
  return <div class="pu-choices" role="group" aria-label={UI.urgent.ask}>
    <h3>{UI.urgent.ask}</h3>
    {def.options.map((o, i) => {
      const ok = optionOpen(s, o, R);
      const spend = (o.check ? o.success : o.effects)?.['co.balance'] ?? 0;
      const [title, ...more] = o.label.split(' — ');
      const note = !ok ? needText(o.need) : press && o.id === 'cover' ? (press.money ? '비용 ' + money(press.cost) : '인맥 소모') : spend < 0 ? '비용 ' + money(-spend) : '';
      // 돈이 드는 카드만 한 번 더 확인
      const costs = spend < 0 || !!(press?.money && o.id === 'cover');
      return <button key={o.id} class="pu-choice" data-opt={o.id} style={{ '--tilt': `${(i - 1) * 4}deg` }} disabled={!ok} aria-pressed={costs ? pick === o.id : undefined} onClick={() => costs ? set(o.id) : choose(inc, o.id)}>
        <b>{title}</b>{more.length > 0 && <span>{more.join(' — ')}</span>}{note && <small>{note}</small>}
      </button>;
    })}
    {pick && <button class="pu-confirm" onClick={() => choose(inc, pick)}>대응 확정</button>}
  </div>;
}

function toggleSavedNews(s: GameState, id: string) {
  if (!s.feed) return;
  const list = s.feed.savedNews ?? [];
  s.feed.savedNews = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

/** 저장한 글: 저장한 게시물 · 기사 · 담아 둔 문장 · 관심 팬. */
function SavedScreen({ s, run, nav, back, home, openArticle, openBuzz }: { s: GameState; run: Run; nav: Nav; back: () => void; home: () => void; openArticle: (id: string) => void; openBuzz: (id: string) => void }) {
  const [tab, setTab] = useState(0);
  const posts = scraps(s);
  const news = scoopList(s).filter((a) => s.feed?.savedNews?.includes(a.message.id));
  const lines = buzzRecords(s, R);
  const { favorites, accounts, changes } = fanDirectory(s, R);
  const badge = s.feed?.badge ?? 0;
  const [all, showAll] = useState(false);
  const cards = [
    ...(tab === 0 || tab === 1 ? posts.filter((p) => tab === 0 || postImage(p)).map((p) => <Card key={p.id} {...cardOf(s, { kind: 'post', id: p.id, at: p.at, post: p })} open={() => nav.openPost(p.id)} />) : []),
    ...(tab === 0 ? news.map((a) => <Card key={a.message.id} {...cardOf(s, { kind: 'news', id: a.message.id, at: a.message.day * 1440 + a.message.minute, article: a })} open={() => openArticle(a.message.id)} />) : []),
    ...(tab === 0 || tab === 2 ? lines.map(({ note, expired }) => <Card key={note.id + note.line} face={<PulseFace who={{ kind: 'anon', id: note.id }} />} handle={anonHandle(note.id)}
      name={sourceName[note.source] + (expired ? ' · 원문 열람 기간 지남' : '')} text={'“' + note.quote + '”'} disabled={expired} open={() => openBuzz(note.id)} />) : []),
  ];
  // 사진 카드는 한 칸, 글 카드는 반 칸
  const tall = tab === 2 ? 0 : posts.filter((p) => postImage(p)).length;
  const columns = tall + Math.ceil((cards.length - tall) / 2);
  const showTab = (i: number) => {
    setTab(i);
    if (i === 3 && badge) run((x) => act.feed.seen(x));
  };
  // DEC-233: 저장한 것이 하나도 없으면 미리 보기. 관심 팬은 비어 있어도 갈 수 있게 남김
  if (tab === 0 && !cards.length) return <EmptyPreview kind="saved" go={home} back={back}
    extra={<button class="ep-chip" type="button" data-empty-fans onClick={() => showTab(3)}>{UI.savedTabs[3]}{badge > 0 && <b>{badge}</b>}</button>} />;
  return <Screen title={UI.saved} head="PULSE" sub={UI.saved} back={back}>
    <div class="gp-tabs pd-tabs" role="group" aria-label={UI.saved}>{UI.savedTabs.map((k, i) => <button key={k} aria-pressed={tab === i} onClick={() => showTab(i)}><span>{k}{i === 3 && badge > 0 && <b class="cn">{badge}</b>}</span></button>)}</div>
    {tab < 3 && (cards.length ? <div class={'pd-wall' + (columns > 4 ? ' more' : '')}>{cards}</div>
      : <div class="pd-none">{s.members[0] && <img {...memberImg(portraitUrl(memberArt(s.members[0].id)), 'chest')} alt="" />}<p>{tab === 2 ? '담아 둔 문장이 없어요.' : tab === 1 ? '저장한 사진이 없어요.' : '게시물에서 저장한 글이 여기에 모여요.'}</p></div>)}
    {tab === 3 && <>
      <div class="fp-summary"><b>관심 등록 {favorites.length}명</b><span>상대에게 알려지지 않아요.</span></div>
      {changes.slice(0, 6).map(({ account: f, day, text }, i) => <button key={'c' + i} class="pu-fanrow fp-note" onClick={() => nav.openFan(f.id)}>
        <PulseFace who={{ kind: 'fan', id: f.id, name: f.nick }} /><span class="pu-fantx"><span class="pu-sub">{f.nick} @{f.handle} · DAY {day + 1}</span>{text}</span></button>)}
      <ul class="feed-list pu-list inline">{(all || !favorites.length ? accounts : favorites).map((f) => <li key={f.id} class="fp-row">
        <button class="pu-fanrow" onClick={() => nav.openFan(f.id)}><PulseFace who={{ kind: 'fan', id: f.id, name: f.nick }} />
          <span class="pu-fantx"><span class="pu-l1"><b>{f.nick}</b><span class="pu-role">{f.type}</span></span><span class="pu-sub">@{f.handle} · {f.status}</span></span></button>
      </li>)}</ul>
      {favorites.length > 0 && <button class="pu-fanrow" onClick={() => showAll(!all)}>{all ? '관심 팬만 보기' : '팬 계정 찾기'}　›</button>}
      <ul class="feed-list pu-list inline"><PostList list={feedView(s, R, 'fav', 40)} empty={P.empty.fav} nav={nav} team={s.group.name} /></ul>
    </>}
  </Screen>;
}

/** 멤버 · 팀 프로필: 사진(사진첩과 같은 소장 · 구매 · 복원 규칙) / 글. */
function ProfileScreen({ s, nav, back, member, album }: { s: GameState; nav: Nav; back: () => void; member?: string; album: () => void }) {
  const [who, setWho] = useState(member);
  const [tab, setTab] = useState<'photos' | 'texts'>('photos');
  const name = s.group.name || '우리 팀';
  const m = s.members.find((x) => x.id === who);
  const profile = groupProfile(s, R, who ? '멤버' : '전체', who);
  const media = groupProfile(s, R, '미디어', undefined).list.filter((p) => !who || p.authorId === who);
  const bonus = (s.feed?.bonusPhotos ?? []).filter((path) => !who || path.includes('/' + who));
  const collected = (s.feed?.photoShelf?.history.filter((id) => !who || cutById(id)?.member === who).length ?? 0) + bonus.length;
  const localNav: Nav = { ...nav, toProfile: (p) => { if (p.kind === 'fan') nav.toProfile(p); else setWho(p.kind === 'member' ? p.authorId ?? undefined : undefined); } };
  const tiles = [
    ...bonus.map((path) => <img key={path} src={portraitUrl(path)} alt={UI.profile.bonus} loading="lazy" style={isScene(path) ? { objectPosition: scenePos(path, 1) } : undefined} />),
    ...media.map((p) => {
      const cut = cutById(p.cutId);
      const id = p.personalId;
      if (!cut && id && personalPhotos[id]) return <button key={p.id} onClick={() => nav.openPost(p.id)} aria-label={p.author + ' · ' + personalPhotos[id]![0]}>
        <img src={portraitUrl(personalPath(id, 0))} alt={personalPhotos[id]![0]} loading="lazy" /></button>;
      return <button key={p.id} onClick={() => nav.openPost(p.id)} aria-label={p.author + ' · ' + (cut?.title ?? p.photo)}>
        {cut ? <img src={portraitUrl(cut.preview)} alt={cut.alt} /> : <PostMedia p={p} nav={nav} />}</button>;
    }),
  ];
  // 올라온 사진이 한 장도 없으면 게임에 있는 멤버 기본 그림을 보여 줌(장수에는 넣지 않음)
  const basics = (m ? [m.id] : s.members.map((x) => x.id)).flatMap((id) => FIRST_ART.includes(id)
    ? (m ? ['art/link-live/' + id + '.webp', 'art/story/' + id + '-0.webp', 'art/story/' + id + '-1.webp', 'art/story/bday-' + id + '.webp'] : ['art/link-live/' + id + '.webp', 'art/story/' + id + '-0.webp'])
    : ['roster/pixel/portrait/' + id + '.webp']);
  // 사진 벽: 올린 사진 + 모자라면 게임의 멤버 기본 그림(장수에는 넣지 않음). 칸 수에 맞춰 화면 높이를 빈칸 없이 채움
  const wall = [...tiles, ...basics.filter((path) => !bonus.includes(path)).slice(0, Math.max(0, 7 - tiles.length))
    .map((path) => <img key={path} src={portraitUrl(path)} alt={(m?.name ?? name) + ' 사진'} loading="lazy" style={isScene(path) ? { objectPosition: scenePos(path, 1) } : undefined} />)];
  return <Screen title={m?.name ?? name} head="PULSE" back={back}>
    <div class={'pu-wall pu-prof' + (tab === 'texts' ? ' texts' : '')}>
      <div class="pu-who">
        {m ? <PulseFace who={{ kind: 'member', id: m.id }} /> : <span class="gp-logo" aria-hidden="true">{Array.from(name)[0]}</span>}
        <h2>{m?.name ?? name}</h2>
        <p class="pu-at">@{m ? memberHandle(m.id) : officialHandle(s.group.name)}</p>
        <div class="gp-tabs" role="group" aria-label="보기">{(['photos', 'texts'] as const).map((k) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{UI.profile[k]}</button>)}</div>
        <p class="pu-count">{render(UI.profile.count, { n: String(media.length), m: String(collected) })!.replace(' · ', '\n')}</p>
        {!m && <p class="pu-count"><Num value={profile.followers} /> 팔로워 · 게시물 <Num value={profile.count} /></p>}
        <button class="pu-albumbtn" data-pulse-album onClick={album}>{UI.profile.album} ›</button>
        <div class="gp-members" role="group" aria-label="멤버">
          <button aria-pressed={!who} onClick={() => setWho(undefined)}><span class="gp-logo" aria-hidden="true">{Array.from(name)[0]}</span><span>{name}</span></button>
          {s.members.map((x) => <button key={x.id} aria-pressed={who === x.id} onClick={() => setWho(x.id)}><PulseFace who={{ kind: 'member', id: x.id }} /><span>{x.name}</span></button>)}
        </div>
      </div>
      {tab === 'photos' ? <div class={'pu-grid gp-media n' + Math.min(wall.length, 7)}>
        {wall}
      </div> : <div class="pu-texts">
        {!who && s.day >= 7 && <WeekAudience s={s} open={nav.openPost} />}
        <div class="pp-cards">{!profile.list.length && <p class="pu-empty">{m ? m.name + ' 님이 아직 글을 올리지 않았어요.' : P.empty.group}</p>}
          {profile.list.map((p) => <Card key={p.id} {...cardOf(s, { kind: 'post', id: p.id, at: p.at, post: p })} cls="pp-card" open={() => nav.openPost(p.id)} />)}</div>
      </div>}
    </div>
  </Screen>;
}

function PostList({ list, empty, nav, team }: { list: PostView[]; empty: string; nav: Nav; team: string | null }) {
  if (!list.length) return empty ? <li class="pu-empty">{empty}</li> : null;
  return <>{list.map((p) => <li key={p.id} class="bf pu-item"><PostRow p={p} nav={nav} team={team} /></li>)}</>;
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
    {firstProfiles.map(([id])=><img key={id} {...memberImg(portraitUrl(bustArt(id,'photo')), 'chest', { aspect: .6 })} alt=""/>)}
    <span>{p.photo}</span>
  </div>;
}

/** 글 한 건: 39px 프사 · 표시명 · 역할 / 핸들 · 시각 · 본문 · 원글 인용 · 반응 수 · 반응 보기. 카드 배경 없이 구분선만. */
function PostRow({ p, nav, detail, team }: { p: PostView; nav: Nav; detail?: boolean; team: string | null }) {
  const PT = P.post;
  const handle = postHandle(team, p);
  return (
    <article class={`pu-post k-${p.kind}`} data-post={p.id}>
      <button disabled={!!p.byline&&!fanRecord(p.authorId??"")} class="pu-avbox" aria-label={`${p.author} ${PT.profile}`} onClick={() => nav.toProfile(p)}><PulseFace who={whoOf(p)} /></button>
      <div class="pu-main">
        <button disabled={!!p.byline&&!fanRecord(p.authorId??"")} class="pu-who2" onClick={() => nav.toProfile(p)}>
          <span class="pu-l1"><b>{p.kind === 'member' ? shortName(p.author) : p.author}</b>{p.kind === 'official' ? <Verified/> : p.kind === 'member' && <span class="pu-role">{p.role}</span>}{handle && <small class="pu-at">@{handle}</small>}</span>
          <span class="pu-sub">{p.when}</span>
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
      {q.fan?<PulseFace who={{kind:'fan',id:q.fan,name:q.author}}/>:cut ? <img class="pu-qthumb" src={portraitUrl(cut.preview)} alt="" /> : <span class="pu-qthumb ph" aria-hidden="true">↗</span>}
      <span class="pu-qtext"><b>{q.author}{q.fan && fanRecord(q.fan)?.handle && <small class="pu-at">@{fanRecord(q.fan)!.handle}</small>}</b><span>{q.text}</span></span>
    </button>
  );
}

const Chevron = () => <svg class="pu-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>;

function Screen({ title, head, sub, back, children, foot }: { title: string; head?: string; sub?: string; back?: () => void; children: ComponentChildren; foot?: ComponentChildren }) {
  return (
    <section class="pu-screen" role={back?'dialog':'region'} aria-label={title}>
      <header class="pu-top">{back&&<button class="pu-back" aria-label="뒤로" onClick={back}><Chevron /></button>}<b>{head ?? title}</b>{sub && <small class="pu-subtitle">{sub}</small>}</header>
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
  if (!p) return <Screen title="게시물" head="PULSE" back={back}><p class="pu-empty">{P.empty.feed}</p></Screen>;
  const personal = p.personalId && personalPhotos[p.personalId] ? p.personalId : undefined;
  const picture = !!(personal || p.photo || p.reviewPhoto || cutById(p.cutId));
  const linked = !p.byline || !!fanRecord(p.authorId ?? '');
  const voices = commentFans(s).filter((f) => f.id !== p.authorId);
  const author = <button class="pp-who" disabled={!linked} aria-label={p.author + ' ' + P.post.profile} onClick={() => nav.toProfile(p)}>
    <PulseFace who={whoOf(p)} /><b class="pu-name" data-m={p.kind === 'member' ? p.authorId : undefined}>{p.kind === 'member' ? shortName(p.author) : p.author}</b>{p.kind === 'official' && <Verified />}<small>{postHandle(s.group.name, p) ? '@' + postHandle(s.group.name, p) + ' · ' : ''}{p.when}</small>
  </button>;
  return (
    <Screen title="게시물" head="PULSE" back={back}>
      <article class={'pp-post pu-post k-' + p.kind} data-post={p.id}>
        {picture ? <div class="pp-shot">
          <div class="pp-media">{personal ? <PersonalPulse key={p.id} id={personal} fallback={p.attachment ?? p.author + ' 사진'} /> : <PostMedia p={p} nav={nav} />}</div>
          <div class="pd-cap">{author}<p class="pu-text">{p.text}</p></div>
        </div> : <div class="pp-shot words">{author}<p class="pu-text">{p.text}</p>{p.attachment && <div class="pu-attachment">{p.attachment}</div>}</div>}
        <div class="pp-side">
          {p.quote && <QuoteBox q={p.quote} open={() => nav.openPost(p.quote!.id)} />}
          {p.quote?.fan && <button class="ot-reply" onClick={() => nav.openFan(p.quote!.fan!)}>{p.quote.author} 프로필 보기 ›</button>}
          <div class="pu-counts">
            <span class="pr"><ReactIcon kind="like" /><b><Num value={p.likes} /></b></span>
            <span class="pr"><ReactIcon kind="comment" /><b><Num value={p.comments} /></b></span>
          </div>
          <div class="gp-tabs ot-scope">
            <button aria-pressed={!quoted} onClick={() => setQuoted(false)}>답글 {p.comments}</button>
            <button aria-pressed={quoted} onClick={() => setQuoted(true)}>인용 {quotes.length}</button>
            <button class="pp-keep" aria-pressed={saved} onClick={() => run((x) => toggleScrap(x, id))}>{saved ? '저장 취소' : '글 저장'}</button>
          </div>
          {quoted ? <ul class="feed-list pu-list inline"><PostList list={quotes} empty="아직 인용한 글이 없어요." nav={nav} team={s.group.name} /></ul> : <>
            {p.lines.length === 0 && <p class="pu-sub">{D.noComments}</p>}
            <ul class="pu-comments">
              {p.lines.map((l, i) => {
                // 이름이 붙은 줄은 그 계정, 이름 없는 줄은 결과 화면과 같은 순서의 팬 계정
                const cut = l.indexOf('　'), named = lineAuthor(s, l, s.feed?.posts.find(row=>row.id===p.id)?.replyAt?.[i]??p.at);
                const fan = named ?? (cut > 0 ? undefined : voices[i % Math.max(1, voices.length)]);
                const nick = fan?.nick ?? (cut > 0 ? l.slice(0, cut) : UI.anonName);
                // 이름이 붙은 줄이 멤버 이름이면 그 멤버, 팬이면 팬 아이디. 모르는 사람은 지어내지 않음
                const member = !fan && cut > 0 ? s.members.find((m) => m.name === nick || shortName(m.name) === nick) : undefined;
                const at = fan ? fanRecord(fan.id)?.handle ?? fanProfile(s, R, fan.id)?.handle : member ? memberHandle(member.id) : cut > 0 ? undefined : anonHandle(p.id + i);
                const face = <><PulseFace who={member ? { kind: 'member', id: member.id } : { kind: 'fan', id: fan?.id ?? null, name: nick }} /><span class="pu-name">{nick}</span>{at && <small class="pu-at">@{at}</small>}</>;
                return <li key={i} class="pp-box">{fan ? <button class="ot-reply" onClick={() => nav.openFan(fan.id)}>{face}</button> : <b>{face}</b>}{cut > 0 ? l.slice(cut + 1) : l}</li>;
              })}
            </ul>
            {p.similar > 0 && <p class="pu-sub">+{p.similar}</p>}
            <p class="pu-sub pu-note">{D.note}</p></>}
          <div class="pp-acts"><LinkShare s={s} run={run} share={{ kind: 'post', id }} title={p.text} /></div>
        </div>
      </article>
    </Screen>
  );
}
function FanScreen({ s, run, id, nav, back }: { s: GameState; run: Run; id: string; nav: Nav; back?: () => void }) {
  const [view,change]=useState('글');
  const F = P.fan;
  const f: FanProfile | null = fanProfile(s, R, id);
  if (!f) return <Screen title="계정 기록" back={back}><p class="pu-empty">{P.empty.feed}</p></Screen>;
  const today = s.day;
  const H = UI.fanPage;
  const when = (day: number) => day >= today ? H.today : H.ago.replace('{n}', String(today - day));
  const changes = (s.feed?.notes ?? []).filter(n => n.fan === id).slice(-2).reverse();
  const cover=fanArt(f.id,'cover');
  const posts=pulseView(s,R,200).filter(p=>!p.scheduled&&(view==='답글'?p.lines.some(l=>lineAuthor(s,l)?.id===id):
    p.kind==='fan'&&p.authorId===id&&(view==='글'||(view==='인용'?p.quote:p.photo||p.cutId||p.attachment))));
  const timeline = [
    ...posts.map(post=>({at:post.at, node:<Card key={post.id} {...cardOf(s, { kind: 'post', id: post.id, at: post.at, post })} open={() => nav.openPost(post.id)} />})),
    ...(view==='글'?f.archive.map(row=>({at:row.at,node:<article class="pd-archive" key={'archive'+row.at}>
      <strong>{row.nick}</strong> <small class="pu-sub">{when(Math.floor(row.at/1440))}</small>
      <p class="pu-text">{row.text}</p>
    </article>})):[]),
  ].sort((a,b)=>b.at-a.at);
  return (
    <Screen title="계정 기록" head="PULSE" back={back}>
      <div class="pu-cover" style={{ '--h': String(hue(f.id)), backgroundImage:cover ? 'url('+cover+')' : undefined }} aria-hidden="true" />
      <div class="pd-fanpage">
        <div class="pd-profile">
          <span class="pu-av76"><PulseFace who={{ kind: 'fan', id: f.id, name: f.nick }} /></span>
          <h2 class="pu-fname">{f.nick}</h2>
          <p class="pu-sub">@{f.handle} · {f.type}</p>
          {f.bio && f.bio!=='—' && <p class="pu-text fp-bio">{f.bio}</p>}
          <button class={`pu-switch${f.interest ? ' on' : ''}`} role="switch" aria-checked={f.interest} title={F.interestHint} onClick={() => run((x) => act.feed.interest(x, f.id, !f.interest))}>
            <span>{f.interest ? '★ '+F.interestOn : '☆ 관심 등록'}</span>
          </button>
        </div>
        <div class="pd-history">
          <h3>{H.history}</h3>
          <ol>
            <li><small>{H.now}</small>{f.status}</li>
            {f.archive.length>1 && <li><small>{when(Math.floor(f.archive[0]!.at/1440))} · 프로필 변경</small>{f.nick}{f.bio && ' · '+f.bio}</li>}
            {changes.map((n, i) => <li key={i}><small>{when(n.day)}</small>{n.text}</li>)}
            {f.first && <li><small>첫 피드 글 · {when(f.first.day)}</small>{f.first.text}</li>}
          </ol>
        </div>
        <div class="pd-recent">
          <div class="gp-tabs">{['글','사진','인용','답글'].map(k=><button key={k} aria-pressed={view===k} onClick={()=>change(k)}><span>{k}</span></button>)}</div>
          <div class="pd-list">{timeline.length ? timeline.map(row=>row.node) : <p class="pu-sub">{F.recentNone}</p>}</div>
        </div>
      </div>
    </Screen>
  );
}

function AlbumScreen({ s, cut, back, openPost }: { openPost:(id:string)=>void; s: GameState; cut?: Cut; back: () => void }) {
  return <section class="pu-screen pu-album"><Album photos={albumPosts(s,R)} openPost={openPost} cuts={cuts} history={s.feed?.photoShelf?.history} store={store} initial={cut} close={back} /></section>;
}

