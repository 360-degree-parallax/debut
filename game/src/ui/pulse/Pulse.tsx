import {allows8,draftCuts,now8,takeText} from '../../core/free-eight';
import {cuts as sceneCuts} from '../../core/free-eight-copy';
import { memberImg } from '../member-art';
import { StageReference } from '../StageReference';
import { AnswerMark, answerLabel, cardOf as doneCardOf, justAnswered, replyOf, valueRows } from '../incident-done';
import { EmptyPreview } from '../EmptyPreview';
import { PulseHome } from './PulseHome';
import { AccountScreen, FollowPanel } from './Account';
import { ArticleDetail, PostDetail, type DetailNav } from './PostDetail';
import { A, faceOfPost, newsPicture, PostLine, postImage, thumbOf } from './parts';
import './pulse-account.css';
import { shortIn, shortName } from './short-name';
import {greetingDay} from '../../core/weekly-prologue';
import {SeriesDoor} from '../Series';
import '../social-reader.css';
import {footage} from '../../core/ending';
import { cssUrl } from '../Face';
import {scraps} from './Stories';
import { Card, commentFans, memberArt, TrendDesk, TrollDesk } from './Desks';
import { fanRecord } from '../../core/pulseStories';
import { useBack } from '../navigation';
import { readScoop, scoopList } from '../../core/scoop';
import {portraitUrl} from '../Face';
import {Pulse08} from '../FirstWeek08';
import {pulseReadable} from '../../core/feed';
// PULSE 하단 탭 화면(DEC-199): 글 · 팬 커뮤니티 · 기사 한 줄기 + 실시간 트렌드. 글은 data/feed-ui.json pulse(자리글, Codex).
// 엔진(core/feed.ts)의 view 함수 결과만 그림. 숨김 값 · 팬 성장 숫자는 쓰지 않음. 매니저는 좋아요 · 댓글을 달지 않음(반응은 읽기만).
// 전체 화면 상세(글 · 팬 계정 · 검수 · 공식 글 · 사진첩)는 피드 위에 겹쳐 올림 — 피드는 그대로 남아 있어 뒤로 가면 탭 · 스크롤 자리가 그대로.
import { useEffect, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import feedUi from '../../../data/feed-ui.json';
import { feedUnread, feedView, reviewPlan, officialLeft, scheduledOfficial, tasksView } from '../../core/feed';
import { unlockDay } from '../../core/opening';
import { TutorialLock } from '../TutorialLock';
import type { Cut } from '../../core/pulsePhotos';
import type { GameState } from '../../core/model';
import { act, R } from '../../game';
import { render } from '../../text/josa';
import { Pfp } from '../Pfp';
import { PostSheet } from '../Feed';
import { fanDirectory } from './fan-profile';
import { BuzzDetail } from './BuzzBoard';
import { streamItems, trendFeed, type StreamItem } from '../../core/pulse-stream';
import { buzzRecords, sourceName } from '../../core/buzzNotes';
import { incidentDef, optionOpen } from '../../core/incidents';
import { pressHint } from '../../core/press';
import { needText } from '../../core/manager';
import { money } from '../num';
import UI from '../../../data/pulse-ui.json';
import { PULSE_POST_EVENT, requestLinkAlbum, takePulsePost, useShellRequest } from '../shell-nav';
import ROOM from '../../../data/meeting-room.json';
import { fandomNameDue, TUT } from '../../core/fixed4';
import { cleanName } from '../../core/naming';
import './pulse.css';
import './pulse-dark.css';
import './pulse-pages.css';
import './pulse-px.css';
import { PulseFace } from './PulseFace';
import { anonHandle, newsHandle, postHandle } from './ids';
import { WordReview } from './WordReview';

type Run = (f: (s: GameState) => unknown) => void;
type Choose = (inc: GameState['incidents'][number], opt: string) => void;
const P = feedUi.pulse;
type Screen = {t:'buzz';id:string} | { t: 'article'; id: string } | { t: 'post'; id: string } | { t: 'account'; id: string } | { t: 'follow'; id: string; tab: number } | { t: 'review'; uid: string } | { t: 'troll'; uid: string } | { t: 'write' } | { t: 'saved' } | { t: 'trend'; word: string };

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
  // LINK 사진첩 「원문 보기」 → 그 글(DEC-370 ①)
  useEffect(() => {
    const take = () => { const id = takePulsePost(); if (id) setStack([{ t: 'post', id }]); };
    window.addEventListener(PULSE_POST_EVENT, take);
    take();
    return () => window.removeEventListener(PULSE_POST_EVENT, take);
  }, []);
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
  const openAccount = (id: string) => push({ t: 'account', id });
  const openPost = (id: string) => push({ t: 'post', id });
  const openFollow = (id: string, tab: number) => push({ t: 'follow', id, tab });
  // 사진첩 열기는 여기 한 곳
  const openAlbum = (cut?: Cut) => requestLinkAlbum(cut?.id); // DEC-370 ① 사진첩은 LINK 「팀」 칸
  const nav: DetailNav = { openAccount, openPost, album: openAlbum, openItem };
  // 팔로우 창만 열려 있으면 뒤 화면(첫 화면)이 비쳐 보임
  const overHome = stack.every((x) => x.t === 'follow') && stack.length > 0;
  const badge = open ? s.feed?.badge ?? 0 : 0;

  return (
    <section class="pane pane-news newspane pu pl pxp" data-news="pulse" style={{ '--pu-art': cssUrl('scene/portrait/practice-room.webp') }}>
      <PulseHome s={s} run={run} open={open} readable={readable} intro={intro} badge={badge} stream={stream} trends={trends}
        canWrite={left > 0 || (open && !!(scheduledOfficial(s) || footage(s).length || draftCuts(s).length))}
        openItem={openItem} openPost={openPost} openAccount={openAccount} openFollow={openFollow}
        openTrend={(word) => push({ t: 'trend', word })} openSaved={() => setStack([{ t: 'saved' }])} write={() => setStack([{ t: 'write' }])}
        strip={<>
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
        </>}
        extra={<>
            {!open && pulseReadable(s, R) && <Pulse08 s={s} run={run} />}
            {!readable && <p class="pu-empty pu-locked">{P.locked} <TutorialLock day={unlockDay(s, 'social', R)} /></p>}
            {open && !intro && <SeriesDoor s={s} run={run} channel="F" />}
            {open && intro && <Pulse08 s={s} run={run} />}
            {open && !intro && scheduledOfficial(s) && <button class="pu-strip quiet" onClick={() => push({ t: 'write' })}>{render(P.notice.scheduled, { 시각: clock(scheduledOfficial(s)!.minute) })}</button>}
            {open && fandomNameDue(s, R) && <FandomPick s={s} run={run} />}
        </>} />
      {top && (
        <div class={'pu-layer' + (top.t === 'review' ? ' full' : '') + (overHome ? ' pa-over' : '')}>
          {top.t === 'article' && <ArticleScreen key={top.id} id={top.id} s={s} run={run} choose={choose} back={here ? (article!.held ? undefined : leave) : pop} held={here} nav={nav} />}
          {stack.map((layer,i) => (layer.t === 'post' || layer.t === 'account' || layer.t === 'buzz') &&
            // 팔로우 창이 위에 있으면 바로 아래 화면은 어둡게 보이게 둠. 그 밖의 겹은 숨겨도 읽던 자리가 남음
            <div class="pa-layer" key={layer.t + i} data-off={layer !== top && !(top.t === 'follow' && i === stack.length - 2) ? '' : undefined}>
              {layer.t === 'post' ? <PostDetail s={s} run={run} id={layer.id} nav={nav} back={pop}/>
                : layer.t === 'buzz' ? <BuzzDetail s={s} run={run} id={layer.id} openPost={openPost} openAccount={openAccount} close={pop}/>
                : <AccountScreen s={s} run={run} id={layer.id} back={pop} openPost={openPost} openAccount={openAccount} openFollow={openFollow} album={() => openAlbum()}/>}
            </div>)}
          {top.t === 'follow' && <FollowPanel key={'follow' + stack.length} s={s} run={run} id={top.id} tab={top.tab} close={pop} openAccount={openAccount}
            pick={(tab) => setStack((a) => [...a.slice(0, -1), { ...top, tab }])} />}
          {top.t === 'review' && <WordReview pulseEditor s={s} run={run} uid={top.uid} back={pop} />}
          {top.t === 'troll' && <Screen title={UI.troll.ask} head="PULSE" back={pop}>
            {tasks.filter((t) => t.uid === top.uid).map((t) => <TrollDesk key={t.uid} t={t} s={s} run={run} />)}
            {!tasks.some((t) => t.uid === top.uid) && <p class="pu-empty">{P.empty.feed}</p>}
          </Screen>}
          {top.t === 'write' && <PostSheet s={s} run={run} close={pop} />}
          {stack.map((layer,i) => layer.t === 'saved' &&
            <div key={'saved'+i} class="gp-layer" hidden={layer !== top}>
              <SavedScreen s={s} run={run} openPost={openPost} openAccount={openAccount} back={pop} home={() => setStack([])} openArticle={openArticle} openBuzz={openBuzz}/>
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

function untilText(s: GameState, deadline: number) {
  const left = Math.max(0, deadline - (s.day * 1440 + s.minute));
  return left < 60 ? `${left}분` : left < 1440 ? `${Math.floor(left / 60)}시간` : `${Math.floor(left / 1440)}일`;
}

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

/** 트렌드 묶음 · 저장한 글의 카드 한 장. 사진 칸은 늘 정사각(사진이 없으면 글쓴이 프로필). */
function cardOf(s: GameState, item: StreamItem) {
  if (item.kind === 'news') {
    const art = newsArt(s, item.article);
    return { face: <PulseFace who={{ kind: 'news' }} />, name: item.article.byline ?? 'SCOOP', handle: newsHandle, text: item.article.title, cls: 'news', shot: art };
  }
  if (item.kind === 'buzz') return { face: <PulseFace who={{ kind: 'anon', id: item.buzz.id }} />, name: UI.anonName, handle: anonHandle(item.buzz.id), text: item.buzz.title };
  const p = item.post;
  return { face: <PulseFace who={faceOfPost(p)} />, name: p.kind === 'member' ? shortName(p.author) : p.author, handle: postHandle(s.group.name, p),
    member: p.kind === 'member' ? p.authorId ?? undefined : undefined, text: p.text || p.attachment || p.photo || '', shot: thumbOf(s, p) };
}


/** 기사 사진(트렌드 · 저장한 글 카드). */
function newsArt(s: GameState, a: ReturnType<typeof scoopList>[number]) {
  const art = newsPicture(s, a);
  return <img src={portraitUrl(art ?? 'scene/portrait/' + a.scene + '.webp')} alt="" />;
}

/** 기사 읽기. 대응이 필요하면 읽는 자리에서 카드로 고름(고르기 전에는 비용만). */
function ArticleScreen({ s, run, id, choose, back, held, nav }: { s: GameState; run: Run; id: string; choose: Choose; back?: () => void; held?: boolean; nav: DetailNav }) {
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
  const paper = <div class="pp-paper"><PulseFace who={{ kind: 'news' }} /><span><b>{a.byline ?? 'SCOOP'}</b><span class="pu-at">@{newsHandle}</span>
    <small class={inc?.status === 'open' ? 'due' : ''}>{inc?.status === 'open' ? render(UI.urgent.title, { time: untilText(s, inc!.deadline) }) : a.category + ' · ' + agoOf(s.day * 1440 + s.minute, a.message.day * 1440 + a.message.minute)}</small></span></div>;
  if (!urgent) return <ArticleDetail s={s} run={run} a={a} saved={saved} save={() => run((x) => toggleSavedNews(x, id))} back={back ?? (() => {})} nav={nav}
    answered={inc && <><Answered s={s} inc={inc} />{inc.page8?.take&&<SourceEight s={s} inc={inc}/>}</>} related={related} trendRelated={!!trend.length} />;
  return <Screen title="기사" head="PULSE" back={back}>
    <div class="pp-urgent" data-inc-place={held ? '' : undefined}>
      <div class="pp-place" style={{ '--pp-place': cssUrl('scene/portrait/ilshin-stairs-dusk.webp') } as Record<string, string>} aria-hidden="true" />
      <article class="pp-news">{paper}<div class="pp-title"><h2>{a.title}</h2>
        <button class="pp-mark" aria-pressed={saved} aria-label={saved ? UI.article.saved : UI.article.save} onClick={() => run((x) => toggleSavedNews(x, id))}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v16l-5-4-5 4z" /></svg></button></div>{a.body && <p>{a.body}</p>}{inc?.story?.report&&<details><summary>회사 확인 기록 · 발표 문안</summary>
        <p style={{whiteSpace:'pre-line'}}>{inc.story.report.check}</p><b>발표 문안</b><p>{inc.story.report.statement}</p></details>}
        {inc?.story?.outcome&&<p>{inc.story.outcome}</p>}{inc?.page8?.take&&<SourceEight s={s} inc={inc}/>}</article>
      <IncidentCards s={s} inc={inc!} choose={choose} />
      {inc!.status !== 'open' && <button type="button" class="px-btn-main pp-next" onClick={back}>다음</button>}
    </div>
  </Screen>;
}
/** 나중에 다시 연 기사: 내가 고른 답과 멤버 답장만. 바뀐 값은 고른 순간에만 보이고 여기 남기지 않음 */
function Answered({ s, inc }: { s: GameState; inc: GameState['incidents'][number] }) {
  const reply = replyOf(s, inc), label = answerLabel(inc).split(' — ').at(-1)!;
  if (!label && !reply) return null;
  return <div class="pp-said" data-inc-done={inc.status}>
    {label && <p class="pp-said-me">{label}</p>}
    {inc.story?.outcome&&<p class="pp-said-re">{inc.story.outcome}</p>}
    {inc.page8?.result&&<p class="pp-said-re">{inc.page8.result}</p>}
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
      const ok = optionOpen(s, o, R)&&allows8(s,inc,o.id,R);
      const spend = (o.check ? o.success : o.effects)?.['co.balance'] ?? 0;
      const [title, ...more] = o.label.split(' — ');
      const note = !ok ? needText(o.need) : press && o.id === 'cover' ? (press.money ? '비용 ' + money(press.cost) : '인맥 소모') : spend < 0 ? '비용 ' + money(-spend) : '';
      // 돈이 드는 카드만 한 번 더 확인
      const costs = !!(inc.page8||inc.story?.report)&&o.id==='reveal'||spend < 0 || !!(press?.money && o.id === 'cover');
      return <button key={o.id} class="pu-choice" data-opt={o.id} style={{ '--tilt': `${(i - 1) * 4}deg` }} disabled={!ok} aria-pressed={costs ? pick === o.id : undefined} onClick={() => costs ? set(o.id) : choose(inc, o.id)}>
        <b>{title}</b>{more.length > 0 && <span>{more.join(' — ')}</span>}{note && <small>{note}</small>}
      </button>;
    })}
    {pick && <button class="pu-confirm" onClick={() => choose(inc, pick)}>{(inc.page8||inc.story?.report)&&pick==='reveal'?'회사 문안으로 게시':'대응 확정'}</button>}
  </div>;
}

function toggleSavedNews(s: GameState, id: string) {
  if (!s.feed) return;
  const list = s.feed.savedNews ?? [];
  s.feed.savedNews = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

/** 저장한 글: 저장한 게시물 · 기사 · 담아 둔 문장 · 관심 팬. */
function SavedScreen({ s, run, openPost, openAccount, back, home, openArticle, openBuzz }: { s: GameState; run: Run; openPost: (id: string) => void; openAccount: (id: string) => void; back: () => void; home: () => void; openArticle: (id: string) => void; openBuzz: (id: string) => void }) {
  const [tab, setTab] = useState(0);
  const posts = scraps(s);
  const news = scoopList(s).filter((a) => s.feed?.savedNews?.includes(a.message.id));
  const lines = buzzRecords(s, R);
  const { favorites, accounts, changes } = fanDirectory(s, R);
  const badge = s.feed?.badge ?? 0;
  const [all, showAll] = useState(false);
  const cards = [
    ...(tab === 0 || tab === 1 ? posts.filter((p) => tab === 0 || postImage(p)).map((p) => <Card key={p.id} {...cardOf(s, { kind: 'post', id: p.id, at: p.at, post: p })} open={() => openPost(p.id)} />) : []),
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
    {(tab === 0 || tab === 2) && lines.some(({ note, post, expired }) => note.stage && (post || expired)) && <ul class="pd-refs">
      {lines.filter(({ note, post, expired }) => note.stage && (post || expired)).map(({ note }) => <li key={note.id + note.line} data-reference={note.id}>
        <p>“{note.quote}”</p><StageReference s={s} note={note} run={run} /></li>)}
    </ul>}
    {tab === 3 && <>
      <div class="fp-summary"><b>{A.following} {favorites.length}명</b><span>상대에게 알려지지 않아요.</span></div>
      {changes.slice(0, 6).map(({ account: f, day, text }, i) => <button key={'c' + i} class="pu-fanrow fp-note" onClick={() => openAccount(f.id)}>
        <PulseFace who={{ kind: 'fan', id: f.id, name: f.nick }} /><span class="pu-fantx"><span class="pu-sub">{f.nick} @{f.handle} · DAY {day + 1}</span>{text}</span></button>)}
      <ul class="feed-list pu-list inline">{(all || !favorites.length ? accounts : favorites).map((f) => <li key={f.id} class="fp-row">
        <button class="pu-fanrow" onClick={() => openAccount(f.id)}><PulseFace who={{ kind: 'fan', id: f.id, name: f.nick }} />
          <span class="pu-fantx"><span class="pu-l1"><b>{f.nick}</b><span class="pu-role">{f.type}</span></span><span class="pu-sub">@{f.handle} · {f.status}</span></span></button>
      </li>)}</ul>
      {favorites.length > 0 && <button class="pu-fanrow" onClick={() => showAll(!all)}>{all ? '팔로우한 팬만 보기' : '팬 계정 찾기'}　›</button>}
      <div class="pa pa-inline"><ul>{feedView(s, R, 'fav', 40).map((p) => <li key={p.id} class="pa-item"><PostLine s={s} p={p} open={openPost} profile={openAccount} /></li>)}
        {!feedView(s, R, 'fav', 1).length && <li class="pa-empty">{P.empty.fav}</li>}</ul></div>
    </>}
  </Screen>;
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


function SourceEight({s,inc}:{s:GameState;inc:GameState['incidents'][number]}){
 const t=s.filmBook?.takes.find(t=>t.key===inc.page8?.take);
 const c=t&&sceneCuts[t.code],post=s.feed?.posts.find(x=>x.id===t?.source);
 if(!t||!c)return null;
 return <><button class="source8" onClick={e=>(e.currentTarget.nextElementSibling as HTMLDialogElement).showModal()}>원본 · 답글 보기</button>
 <dialog class="desk8"><form method="dialog"><button>닫기</button></form>
 <article>DAY {t.day+1} · {t.code.startsWith('L')?'라이브 다시 보기':'촬영본'}<p>{takeText(t)}</p></article>
 {t.code.startsWith('L')&&<article>LINK · {s.members.find(m=>m.id===c.who)?.name}<p>{c.direct.replaceAll('|','\n')}</p></article>}
 {post?.lines.map((line,j)=>(post.replyAt?.[j]??post.at)<=now8(s)&&<p key={j}>{line}</p>)}
 {t.code.startsWith('L')&&<article>회사 문안 미리보기<p>{c.next}</p></article>}
 {inc.page8?.result&&<p>{inc.page8.result}</p>}</dialog></>;
}
