// PULSE 하단 탭 화면(승인안 2026-12-13): 피드 · 팬 계정 · 멤버 글 검수 · 공식 글. 글은 data/feed-ui.json pulse(자리글, Codex).
// 엔진(core/feed.ts)의 view 함수 결과만 그림. 숨김 값 · 팬 성장 숫자는 쓰지 않음. 매니저는 좋아요 · 댓글을 달지 않음(반응은 읽기만).
// 전체 화면 상세(글 · 팬 계정 · 검수 · 공식 글 · 사진첩)는 피드 위에 겹쳐 올림 — 피드는 그대로 남아 있어 뒤로 가면 탭 · 스크롤 자리가 그대로.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import feedUi from '../../../data/feed-ui.json';
import { fanProfile, fansView, feedNotice, feedUnread, feedView, officialLeft, reviewPlan, scheduledOfficial, tasksView, type DraftChoice, type FanProfile, type FeedNotice, type PostView, type TaskView } from '../../core/feed';
import { unlockDay } from '../../core/opening';
import { unreadMail } from '../badges';
import { TutorialLock } from '../TutorialLock';
import { cutById, cuts, type Cut } from '../../core/pulsePhotos';
import type { GameState, Message } from '../../core/model';
import { act, R } from '../../game';
import { render } from '../../text/josa';
import { Pfp } from '../Pfp';
import { Num } from '../num';
import { Album } from './Album';
import { store } from './store';
import { Buzz, HeartIcon, PostSheet, ReactIcon, TaskCard } from '../Feed';
import './pulse.css';

type Run = (f: (s: GameState) => unknown) => void;
const P = feedUi.pulse;
type Top = 'pulse' | 'buzz' | 'scoop';
type Screen = { t: 'post'; id: string } | { t: 'fan'; id: string } | { t: 'review'; uid: string } | { t: 'write' } | { t: 'album'; cut?: Cut } | { t: 'hub' } | { t: 'group' } | { t: 'fans' };
const TOPS: Top[] = ['pulse', 'buzz', 'scoop'];
const TOP_LABEL: Record<Top, string> = { pulse: 'PULSE', buzz: 'BUZZ', scoop: 'SCOOP' };

const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/**
 * PULSE 하단 탭(2026-12-13 통합): 윗줄 PULSE / BUZZ / SCOOP 한 줄(탭 · 좌우 스와이프). 피드부터 열고, BUZZ = 인기글 · 실시간 키워드, SCOOP = 기사.
 * 그룹 프로필 · 관심 팬 · 사진첩 · 글쓰기는 윗줄 55px 아이콘으로. 탭마다 스크롤 자리 · 읽음 · 안 읽은 수를 따로 지킴(PULSE를 열어도 BUZZ · 기사는 안 읽음 처리 안 함).
 * 기사(SCOOP)는 소셜 기능이 잠겨 있어도 열림.
 */
export function PulseApp({ s, run, focus, open, item }: { s: GameState; run: Run; focus: { uid: string; n: number } | null; open: boolean; item: (m: Message) => ComponentChildren }) {
  const [tab, setTab] = useState<Top>(open ? 'pulse' : 'scoop');
  const [stack, setStack] = useState<Screen[]>([]);
  const scrolls = useRef<Record<Top, number>>({ pulse: 0, buzz: 0, scoop: 0 });
  const listRef = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number; ok: boolean } | null>(null);
  const top = stack[stack.length - 1];
  const push = (x: Screen) => setStack((a) => [...a, x]);
  const pop = () => setStack((a) => a.slice(0, -1));
  const left = open ? officialLeft(s, R) : 0;
  const badge = s.feed?.badge ?? 0;
  const u = feedUnread(s);
  const tasks = open ? tasksView(s) : [];
  const notice = open ? feedNotice(s, R) : null;
  const scoopN = unreadMail(s, ['news']);
  const count: Record<Top, number> = { pulse: open ? tasks.length + u.posts : 0, buzz: open ? u.buzz : 0, scoop: scoopN };
  const lockDay = unlockDay(s, 'social', R);
  const go = (t: Top) => { if (t === tab) return; scrolls.current[tab] = listRef.current?.scrollTop ?? 0; setTab(t); };

  // 메일 「검수하러 가기」 → 이 탭의 피드 카드로(겹친 화면은 닫음)
  const [hl, setHl] = useState<string | null>(null);
  useEffect(() => {
    if (!focus) return;
    setStack([]); setTab('pulse'); setHl(focus.uid);
    const w = setTimeout(() => document.querySelector<HTMLElement>(`[data-task="${focus.uid}"]`)?.scrollIntoView({ block: 'center' }), 30);
    const t = setTimeout(() => setHl(null), 2400);
    return () => { clearTimeout(w); clearTimeout(t); };
  }, [focus?.uid, focus?.n]);
  // 보고 있는 탭의 새 글만 읽은 것으로(표시값만 바뀜). 다른 탭은 건드리지 않음
  useEffect(() => { if (open && tab === 'pulse') run((x) => act.feed.tab(x, 'pulse')); }, [open, tab, u.posts]);
  useEffect(() => { if (open && tab === 'buzz') run((x) => act.feed.tab(x, 'buzz')); }, [open, tab, u.buzz]);
  // 탭마다 스크롤 자리 되돌림
  useEffect(() => { if (listRef.current) listRef.current.scrollTop = scrolls.current[tab]; }, [tab]);
  useEffect(() => {
    if (!top) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && top.t !== 'write') pop(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [top]);

  const toProfile = (p: PostView) => {
    if (p.kind === 'fan' && p.authorId) push({ t: 'fan', id: p.authorId });
    else push({ t: 'group' });
  };
  const openNotice = (n: FeedNotice) => {
    if (n.kind === 'review') push({ t: 'review', uid: n.uid });
    else if (n.kind === 'response') document.querySelector<HTMLElement>(`[data-task="${n.uid}"]`)?.scrollIntoView({ block: 'center' });
    else push({ t: 'write' });
  };
  const nav = { toProfile, openPost: (id: string) => push({ t: 'post', id }) };

  // 좌우 스와이프: 가로로 충분히 길고 세로보다 클 때만 · 가로 사진 고르기(data-noswipe) 위에서 시작하면 무시 → 세로 스크롤과 안 부딪힘
  const onStart = (e: TouchEvent) => {
    const t = e.touches[0];
    touch.current = t ? { x: t.clientX, y: t.clientY, ok: !(e.target as HTMLElement).closest('[data-noswipe], input, textarea') } : null;
  };
  const onEnd = (e: TouchEvent) => {
    const st = touch.current; touch.current = null;
    const t = e.changedTouches[0];
    if (!st || !st.ok || !t) return;
    const dx = t.clientX - st.x, dy = t.clientY - st.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 2) return;
    const i = TOPS.indexOf(tab) + (dx < 0 ? 1 : -1);
    if (i >= 0 && i < TOPS.length) go(TOPS[i]!);
  };

  const scoop = s.inbox.filter((x) => x.channel === 'news').slice(-40).sort((a, b) => Number(a.read) - Number(b.read) || b.day * 1440 + b.minute - (a.day * 1440 + a.minute));
  return (
    <section class={`pane pane-news newspane pu t-${tab}`} data-news="pulse">
      <header class="pu-bar">
        <span class="pu-logo"><HeartIcon /><b>{P.title}</b></span>
        <span class="pu-bar-r">
          <button class="pu-ib" data-pulse-hub aria-label={P.bar.hub} disabled={!open} onClick={() => push({ t: 'hub' })}><PersonIcon />{badge > 0 && <i class="pu-ibdot" aria-hidden="true" />}</button>
          <button class="pu-ib" data-pulse-album aria-label={P.bar.album} disabled={!open} onClick={() => push({ t: 'album' })}><AlbumIcon /></button>
          <button class="pu-ib" data-pulse-write aria-label={P.bar.write} disabled={!(left > 0 || (open && scheduledOfficial(s)))} onClick={() => push({ t: 'write' })}><span aria-hidden="true">+</span></button>
        </span>
      </header>
      <div class="bf-chips pu-subtabs" role="tablist" aria-label="PULSE">
        {TOPS.map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} class={`t-${k}${tab === k ? ' on' : ''}`} onClick={() => go(k)}>
            {TOP_LABEL[k]}{count[k] > 0 && <b class="cn">{count[k]}</b>}{!open && k !== 'scoop' ? <TutorialLock day={lockDay} /> : null}
          </button>
        ))}
      </div>
      <div class="seg-body pu-body" onTouchStart={onStart} onTouchEnd={onEnd}>
        {!open && tab !== 'scoop' ? <p class="pu-empty pu-locked">{P.locked} <TutorialLock day={lockDay} /></p>
          : tab === 'buzz' ? <div class="pu-scrollbox" ref={listRef} onScroll={(e) => { scrolls.current.buzz = (e.currentTarget as HTMLElement).scrollTop; }}><Buzz s={s} /></div>
          : tab === 'scoop' ? (
            <div class="pulse">
              <div class="pu-scooptop"><button class="ghost nh-read" disabled={scoopN === 0} onClick={() => run((x) => { x.inbox.forEach((m) => { if (!m.incident && m.channel === 'news') m.read = true; }); })}>{P.scoop.readAll}</button></div>
              <div class="pu-scrollbox" ref={listRef} onScroll={(e) => { scrolls.current.scoop = (e.currentTarget as HTMLElement).scrollTop; }}>
                <ul class="feed-list pu-list">
                  {scoop.length === 0 && <li class="pu-empty">{P.scoop.empty}</li>}
                  {scoop.map((m) => <li key={m.id} class={`bf bf-news pu-item${m.read ? '' : ' new'}`}>{!m.read && <i class="bf-dot" aria-hidden="true" />}<div class="bf-body">{item(m)}</div></li>)}
                </ul>
              </div>
            </div>
          ) : (
            <div class="pulse">
              {notice && <Notice n={notice} open={() => openNotice(notice)} />}
              <div class="pu-scrollbox" ref={listRef} onScroll={(e) => { scrolls.current.pulse = (e.currentTarget as HTMLElement).scrollTop; }}>
                <ul class="feed-list pu-list">
                  {tasks.map((t) => <TaskRow key={t.uid} t={t} s={s} run={run} focused={hl === t.uid} open={() => push({ t: 'review', uid: t.uid })} />)}
                  <PostList list={feedView(s, R, 'all')} empty={P.empty.feed} nav={nav} />
                </ul>
              </div>
            </div>
          )}
      </div>
      {top && (
        <div class="pu-layer">
          {top.t === 'post' && <PostScreen s={s} id={top.id} nav={nav} back={pop} />}
          {top.t === 'fan' && <FanScreen s={s} run={run} id={top.id} nav={nav} back={pop} />}
          {top.t === 'review' && <ReviewScreen s={s} run={run} uid={top.uid} back={pop} />}
          {top.t === 'write' && <PostSheet s={s} run={run} close={pop} />}
          {top.t === 'album' && <AlbumScreen s={s} cut={top.cut} back={pop} />}
          {top.t === 'hub' && <HubScreen s={s} back={pop} go={push} />}
          {top.t === 'group' && <GroupScreen s={s} nav={nav} back={pop} />}
          {top.t === 'fans' && <FansScreen s={s} run={run} nav={nav} back={pop} openFan={(id) => push({ t: 'fan', id })} />}
        </div>
      )}
    </section>
  );
}

interface Nav { toProfile: (p: PostView) => void; openPost: (id: string) => void }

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

function PostList({ list, empty, nav }: { list: PostView[]; empty: string; nav: Nav }) {
  if (!list.length) return <li class="pu-empty">{empty}</li>;
  return <>{list.map((p) => <li key={p.id} class="bf pu-item"><PostRow p={p} nav={nav} /></li>)}</>;
}

/** 프사: 멤버 = 멤버 프사 · 공식 = 심전도 · 팬 = 이름 첫 글자. */
function Avatar({ p, size }: { p: { kind: 'official' | 'member' | 'fan'; authorId: string | null; author?: string; nick?: string }; size: number }) {
  if (p.kind === 'member' && p.authorId) return <Pfp who={p.authorId} size={size} name={p.author} />;
  if (p.kind === 'official') return <span class="pu-av-o" style={{ '--sz': `${size}px` }} aria-hidden="true"><HeartIcon /></span>;
  const nm = (p.nick ?? p.author ?? '?').trim();
  return <span class="pu-av-f" style={{ '--sz': `${size}px`, '--h': String(hue(p.authorId ?? nm)) }} aria-hidden="true">{Array.from(nm)[0]}</span>;
}
const hue = (k: string) => { let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

/** 글 한 건: 39px 프사 · 표시명 · 역할 / 핸들 · 시각 · 본문 · 원글 인용 · 반응 수 · 반응 보기. 카드 배경 없이 구분선만. */
function PostRow({ p, nav, detail }: { p: PostView; nav: Nav; detail?: boolean }) {
  const PT = P.post;
  return (
    <article class={`pu-post k-${p.kind}`} data-post={p.id}>
      <button class="pu-avbox" aria-label={`${p.author} ${PT.profile}`} onClick={() => nav.toProfile(p)}><Avatar p={p} size={39} /></button>
      <div class="pu-main">
        <button class="pu-who2" onClick={() => nav.toProfile(p)}>
          <span class="pu-l1"><b>{p.author}</b><span class="pu-role">{p.role}</span></span>
          <span class="pu-sub">{p.handle ? `@${p.handle} · ` : ''}{p.when}</span>
        </button>
        {p.photo && <div class="pu-photo"><span>{p.photo}</span></div>}
        <p class="pu-text">{p.text}</p>
        {p.quote && <QuoteBox q={p.quote} open={() => nav.openPost(p.quote!.id)} />}
        {!detail && (p.likes > 0 || p.comments > 0) && (
          <button class="pu-react" onClick={() => nav.openPost(p.id)} aria-label={`${PT.reactions} ${p.comments}`}>
            {p.likes > 0 && <span class="pr"><ReactIcon kind="like" /><b><Num value={p.likes} /></b></span>}
            {p.comments > 0 && <span class="pr"><ReactIcon kind="comment" /><b><Num value={p.comments} /></b></span>}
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
      {cut ? <img class="pu-qthumb" src={cut.preview} alt="" /> : <span class="pu-qthumb ph" aria-hidden="true" />}
      <span class="pu-qtext"><b>{q.author}</b><span>{q.text}</span></span>
    </button>
  );
}

/** 피드 맨 위 검수 · 대응 카드. 검수는 눌러서 전체 화면으로, 댓글 대응은 두 단계 그대로. */
function TaskRow({ t, s, run, focused, open }: { t: TaskView; s: GameState; run: Run; focused: boolean; open: () => void }) {
  return (
    <li class={`bf pu-item urgent${focused ? ' ftask-focus' : ''}`} data-task-row={t.uid}>
      {t.kind === 'draft' ? (
        <div class="ftask" data-task={t.uid}>
          <div class="pu-l1"><b>검수 요청 — {t.member}</b></div>
          <p class="pu-text">「{t.text}」</p>
          {t.deadlineDay !== null && <p class="pu-sub ftask-deadline">{render(feedUi.review.deadline, { 날: String(t.deadlineDay + 1), 이름: t.member })}</p>}
          <div class="ftask-opts"><button class="primary" onClick={open}>{P.review.title}</button></div>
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
        <li><button onClick={() => go({ t: 'group' })}><b>{s.group.name || '우리 팀'}</b><span class="pu-sub">{H.group}</span><span class="pu-chev" aria-hidden="true">›</span></button></li>
        <li><button onClick={() => go({ t: 'fans' })}><b>{P.tabs.fav}</b><span class="pu-sub">{H.fans}</span>{n > 0 && <b class="cn">{n}</b>}<span class="pu-chev" aria-hidden="true">›</span></button></li>
      </ul>
    </Screen>
  );
}

/** 그룹 프로필: 공식 · 멤버 글만. */
function GroupScreen({ s, nav, back }: { s: GameState; nav: Nav; back: () => void }) {
  return (
    <Screen title={s.group.name || '우리 팀'} back={back}>
      <ul class="feed-list pu-list inline"><PostList list={feedView(s, R, 'group')} empty={P.empty.group} nav={nav} /></ul>
    </Screen>
  );
}

/** 관심 팬: 팬 계정 8개(관심 표시) + 관심 팬 글. 열면 변화 알림을 본 것으로. */
function FansScreen({ s, run, nav, openFan, back }: { s: GameState; run: Run; nav: Nav; openFan: (id: string) => void; back: () => void }) {
  const fans = fansView(s, R);
  const any = fans.some((f) => f.fav);
  useEffect(() => { if (s.feed?.badge) run((x) => act.feed.seen(x)); }, []);
  return (
    <Screen title={P.tabs.fav} back={back}>
      <ul class="feed-list pu-list inline">
        <li class="pu-sec"><b>{P.fan.list}</b></li>
        {fans.map((f) => (
          <li key={f.id} class="bf pu-item pu-fanli">
            <button class="pu-fanrow" onClick={() => openFan(f.id)}>
              <Avatar p={{ kind: 'fan', authorId: f.id, nick: f.nick }} size={39} />
              <span class="pu-fantx"><span class="pu-l1"><b>{f.nick}</b><span class="pu-role">{f.type}</span></span><span class="pu-sub">@{f.handle} · {f.status}</span></span>
              {f.fav && <span class="pu-pill">{P.fan.interest}</span>}
            </button>
          </li>
        ))}
        {!any && <li class="pu-empty">{P.empty.favNone}</li>}
        {any && <li class="pu-sec"><b>{P.tabs.fav}</b></li>}
        {any && <PostList list={feedView(s, R, 'fav')} empty={P.empty.fav} nav={nav} />}
      </ul>
    </Screen>
  );
}

function Screen({ title, back, children, foot }: { title: string; back: () => void; children: ComponentChildren; foot?: ComponentChildren }) {
  return (
    <section class="pu-screen" role="dialog" aria-modal="true" aria-label={title}>
      <header class="pu-top"><button class="pu-back" aria-label="뒤로" onClick={back}>‹</button><b>{title}</b></header>
      <div class="pu-scroll">{children}</div>
      {foot && <footer class="pu-foot">{foot}</footer>}
    </section>
  );
}

/** 글 상세: 반응 보기 → 대표 댓글. 매니저는 좋아요 · 댓글을 달지 않음. */
function PostScreen({ s, id, nav, back }: { s: GameState; id: string; nav: Nav; back: () => void }) {
  const D = P.detail;
  const p = feedView(s, R, 'all', 200).find((x) => x.id === id);
  return (
    <Screen title={D.title} back={back}>
      {!p ? <p class="pu-empty">{P.empty.feed}</p> : (
        <>
          <PostRow p={p} nav={nav} detail />
          <div class="pu-counts">
            {p.likes > 0 && <span class="pr"><ReactIcon kind="like" /><b><Num value={p.likes} /></b></span>}
            {p.comments > 0 && <span class="pr"><ReactIcon kind="comment" /><b><Num value={p.comments} /></b></span>}
          </div>
          <h3 class="pu-h">{p.lines.length ? D.top : D.comments}</h3>
          {p.lines.length === 0 && <p class="pu-sub">{D.noComments}</p>}
          <ul class="pu-comments">
            {p.lines.map((l, i) => <li key={i} class={i === 0 ? 'top' : ''}>{l}</li>)}
          </ul>
          {p.similar > 0 && <p class="pu-sub">+{p.similar}</p>}
          <p class="pu-sub pu-note">{D.note}</p>
        </>
      )}
    </Screen>
  );
}

/** 팬 계정: 가로 커버 + 겹친 76px 프사 · 비공개 관심 · 소개 · 첫 언급(실제 기록만) · 최근 글. */
function FanScreen({ s, run, id, nav, back }: { s: GameState; run: Run; id: string; nav: Nav; back: () => void }) {
  const F = P.fan;
  const f: FanProfile | null = fanProfile(s, R, id);
  if (!f) return <Screen title={F.title} back={back}><p class="pu-empty">{P.empty.feed}</p></Screen>;
  const h = hue(f.id);
  return (
    <Screen title={F.title} back={back}>
      <div class="pu-cover" style={{ '--h': String(h) }} aria-hidden="true" />
      <div class="pu-fanhead">
        <span class="pu-av76"><Avatar p={{ kind: 'fan', authorId: f.id, nick: f.nick }} size={76} /></span>
        <button class={`pu-switch${f.interest ? ' on' : ''}`} role="switch" aria-checked={f.interest} onClick={() => run((x) => act.feed.interest(x, f.id, !f.interest))}>
          {f.interest ? F.interestOn : F.interest}
        </button>
      </div>
      <h2 class="pu-fname">{f.nick}</h2>
      <p class="pu-sub">@{f.handle} · {f.type} · {f.status}</p>
      <p class="pu-sub pu-hint">{F.interestHint}</p>
      {f.bio && <><h3 class="pu-h">{F.bio}</h3><p class="pu-text">{f.bio}</p></>}
      <h3 class="pu-h">{F.first}</h3>
      {f.first ? <p class="pu-text">DAY {f.first.day + 1} · {f.first.text}</p> : <p class="pu-sub">{F.firstNone}</p>}
      <h3 class="pu-h">{F.recent}</h3>
      {f.posts.length === 0 ? <p class="pu-sub">{F.recentNone}</p> : (
        <ul class="feed-list pu-list inline"><PostList list={f.posts} empty={F.recentNone} nav={nav} /></ul>
      )}
    </Screen>
  );
}

/**
 * 멤버 글 검수: 비공개 원문 · 사진 · 확인할 단서 · 그대로 / 수정해서 / 막기 · 공개될 문구 · 맨 아래 최종 확인.
 * 고르기만으로는 올라가지 않음 — 최종 확인을 눌러야 엔진(act.feed.review)이 한 번만 처리. 이미 처리한 검수는 빈 화면(다시 눌러도 두 번 안 됨).
 */
function ReviewScreen({ s, run, uid, back }: { s: GameState; run: Run; uid: string; back: () => void }) {
  const V = P.review;
  const plan = reviewPlan(s, uid);
  const [choice, setChoice] = useState<DraftChoice | null>(null);
  const [marked, setMarked] = useState<number[]>([]);
  const done = useRef(false);
  const cut = cutById(plan?.cutId);
  const confirm = () => {
    if (!choice || done.current || !plan) return;
    done.current = true;
    run((x) => act.feed.review(x, uid, choice));
    back();
  };
  if (!plan) return <Screen title={V.title} back={back}><p class="pu-empty">{V.done}</p></Screen>;
  const out = choice ? plan.publish[choice] : null;
  return (
    <Screen title={V.title} back={back} foot={(
      <>
        <p class="pu-sub">{V.note}</p>
        <button class="primary pu-cta" data-confirm disabled={!choice} onClick={confirm}>{choice ? V.confirm : V.confirmPick}</button>
      </>
    )}>
      <div class="pu-l1"><b>{plan.member}</b><span class="pu-role">{V.private}</span></div>
      <p class="pu-quotebox">「{plan.original}」</p>
      {plan.cutId && (
        <div class="pu-attach"><h3 class="pu-h">{V.photo}</h3>
          {cut ? <img class="pu-pic" src={cut.preview} alt={cut.alt} /> : null}
          {plan.photoNote && <p class="pu-sub">{plan.photoNote}</p>}
        </div>
      )}
      <p class="pu-sub ftask-deadline">{render(feedUi.review.deadline, { 날: String(plan.deadlineDay + 1), 이름: plan.member })}</p>
      <h3 class="pu-h">{V.clues}</h3>
      {plan.clues.length === 0 ? <p class="pu-sub">{V.cluesNone}</p> : (
        <>
          <ul class="pu-clues">
            {plan.clues.map((c, i) => {
              const on = marked.includes(i);
              return <li key={c}><button class={`pu-clue${on ? ' on' : ''}`} aria-pressed={on} onClick={() => setMarked(on ? marked.filter((x) => x !== i) : [...marked, i])}><i aria-hidden="true">{on ? '✓' : ''}</i>{c}</button></li>;
            })}
          </ul>
          <p class="pu-sub">{V.cluesHint}</p>
        </>
      )}
      <h3 class="pu-h">{V.pick}</h3>
      <div class="pu-seg" role="radiogroup" aria-label={V.pick}>
        {(['ok', 'fix', 'block'] as DraftChoice[]).map((c) => (
          <button key={c} role="radio" aria-checked={choice === c} class={choice === c ? 'on' : ''} onClick={() => setChoice(c)}>{V[c]}</button>
        ))}
      </div>
      <h3 class="pu-h">{V.publish}</h3>
      <div class="pu-publish" aria-live="polite">
        {!choice ? <span class="pu-sub">{V.pickFirst}</span> : out === null ? <span class="pu-sub">{V.blockText}</span> : <span>「{out}」</span>}
      </div>
    </Screen>
  );
}

function AlbumScreen({ s, cut, back }: { s: GameState; cut?: Cut; back: () => void }) {
  return <section class="pu-screen pu-album"><Album cuts={cuts} history={s.feed?.photoShelf?.history} store={store} initial={cut} close={back} /></section>;
}

function PersonIcon() {
  return <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6" /><path d="M4.5 20c.8-4 3.7-6 7.5-6s6.7 2 7.5 6" /></svg>;
}

function AlbumIcon() {
  return <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5" /><circle cx="9" cy="10" r="1.8" /><path d="M3.5 17.5L9 13l4 3.5 3-2.5 4.5 3.5" /></svg>;
}
