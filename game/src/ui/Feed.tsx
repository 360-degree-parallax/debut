import {draftCuts,takeText} from '../core/free-eight';
import {publishEight} from '../core/feed';
import { officialHandle } from './pulse/ids';
import {OfficialPhoto} from './pulse/Stories';
import { BuzzBoard } from './pulse/BuzzBoard';
import { WordReview } from './pulse/WordReview';
import { Snapshot, Verified } from './pulse/PostMedia';
import { unreadMail } from './badges';
import feedUi from '../../data/feed-ui.json';
// 브리핑 탭(DEC-080 · DEC-087 · U11): 피드 하나 + 종류 칩(전체 · 메일 · 기사 · PULSE · BUZZ). 글은 data/feed-ui.json(자리글, Codex). 엔진은 core/feed.ts, 화면은 view 함수 결과만 그림.
// 숨김 값(팬 계정 마음 · 관계 숫자)은 여기서 쓰지 않음. 좋아요 · 추천 수는 게임 성적이라 보임(멤버별 순위표는 없음).
// 한 화면(DEC-082): 칸 버튼 · 머리 줄은 고정, 목록만 안에서 스크롤.
import { TutorialLock } from './TutorialLock';
import { featureOpen, unlockDay } from '../core/opening';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  TROLL_LABEL, fansView, feedOpen, feedUnread, hotView, mailMeta, moments, officialLeft, officialPreview, pulseView, reviewMail, scheduledOfficial, tasksView, timeOpen,
  type HotView, type PostView, type SrcView, type TaskView, type TimeId, type ToneId, type TrollChoice,
} from '../core/feed';
import type { GameState, Message } from '../core/model';
import { act, R } from '../game';
import WR from '../../data/world-rival.json';
import { rivalReplies } from '../core/life/rival-post';
import { rivalBoard, type Move } from '../core/life/nova';
import { fixedOfT, tutPostThought } from '../core/tutscene';
import './feed.css';
import { Money, Num } from './num';
import { cutById, type Cut } from '../core/pulsePhotos';
import { render } from '../text/josa';
import { PulseApp } from './pulse/Pulse';
import { requestLinkAlbum } from './shell-nav';
import { PostBody, ReactIcon, Rel } from './post-body';
export { PostBody, ReactIcon, Rel };

type Run = (f: (s: GameState) => unknown) => void;

type Chip = 'all' | 'mail' | 'news' | 'pulse' | 'buzz';
type Kind = 'mail' | 'news' | 'system' | 'pulse' | 'task' | 'buzz';
interface Item { key: string; kind: Kind; at: number; unread: boolean; urgent: boolean; cls?: string; node: ComponentChildren }
const CHIPS: [Chip, string][] = [['all', '전체'], ['mail', '메일'], ['news', '기사'], ['pulse', 'PULSE'], ['buzz', 'BUZZ']];
const KIND_LABEL: Record<Kind, string> = { mail: '메일', news: '기사', system: '알림', pulse: 'PULSE', task: 'PULSE', buzz: 'BUZZ' };
const CHIP_OF: Record<Kind, Chip> = { mail: 'mail', system: 'mail', news: 'news', pulse: 'pulse', task: 'pulse', buzz: 'buzz' };
const RV = feedUi.review;
const PW = feedUi.pulse.write;

/** 브리핑 탭 전체(U11): 메일 · 기사 · PULSE · BUZZ를 시간순 피드 하나로. 종류 칩으로 거르고, 급한 것 · 안 읽은 것은 맨 위. item = 메일 · 기사 한 건 그리기(App의 사건 선택지 그대로). */
export type NewsMode = 'pulse' | 'mail';
/** 홈 A 하단 탭: PULSE = PULSE · BUZZ 칩, 메일 = 메일 · 기사 칩. mode가 없으면 예전처럼 전체 칩 다섯. */
const MODE_CHIPS: Record<NewsMode, [Chip, string][]> = { pulse: [['pulse', 'PULSE'], ['buzz', 'BUZZ'], ['news', 'SCOOP']], mail: [['mail', '메일']] };
export function NewsPane({ s, run, item, choose, mode, goPulse, focus: focusProp, article }: { s: GameState; run: Run; item: (m: Message) => ComponentChildren; choose?: (inc: GameState['incidents'][number], opt: string) => void; mode?: NewsMode; goPulse?: () => void; /** DEC-213 급한 기사를 그 화면에서 답함 */ article?: { id: string; held: boolean; leave: () => void }; /** 검수 메일(POST) → PULSE: 이 검수 카드를 강조 · 스크롤(n이 바뀔 때마다 다시) */ focus?: { uid: string; n: number } | null }) {
  const chips = mode ? MODE_CHIPS[mode] : CHIPS;
  const [chip, setChip] = useState<Chip>(chips[0]![0]);
  const [sheet, setSheet] = useState(false);
  const [fans, setFans] = useState(false);
  const [focus, setFocus] = useState<string | null>(null); // 검수 요청 메일 → 그 카드(메일 읽음과 승인은 따로)
  useEffect(() => { setChip(chips[0]![0]); setFans(false); }, [mode]);
  const open = feedOpen(s, R);
  const socialLocked = !featureOpen(s, 'social', R);
  const u = feedUnread(s);
  const tasks = tasksView(s);
  const badge = s.feed?.badge ?? 0;
  const cur = mode ? (chips.some(([k]) => k === chip) ? chip : chips[0]![0]) : open || chip === 'all' || chip === 'mail' || chip === 'news' ? chip : 'all';
  // 칩마다 안 읽은 수: 메일 = 메일 · 알림 / 기사 / PULSE = 답할 일 + 팬 계정 변화 + 새 글 / BUZZ = 새 글(실제로 센 값만)
  const count: Record<Chip, number> = {
    all: 0, mail: unreadMail(s, ['mail', 'system']), news: unreadMail(s, ['news']),
    pulse: open ? tasks.length + badge + u.posts : 0, buzz: open ? u.buzz : 0,
  };
  count.all = count.mail + count.news + count.pulse + count.buzz;
  // 모두 읽음으로 지울 수 있는 것(답할 일 · 사건 연락은 안 지워짐)
  const clearable = (c: Chip) => (c === 'all' ? unreadMail(s, ['mail', 'system', 'news']) + (open ? u.posts + u.buzz : 0)
    : c === 'mail' ? unreadMail(s, ['mail', 'system']) : c === 'news' ? unreadMail(s, ['news']) : c === 'pulse' ? u.posts : u.buzz);
  // 보고 있는 PULSE · BUZZ 칩의 새 글은 바로 읽은 것으로(표시값만 바뀜)
  useEffect(() => {
    if (open && mode !== 'pulse' && cur === 'pulse') run((x) => act.feed.tab(x, cur));
  }, [cur, u.posts, u.buzz]);
  const go = (c: Chip) => { setChip(c); setFans(false); };
  const toReview = (uid: string) => { if (mode === 'mail') goPulse?.(); else go('pulse'); setFocus(uid); }; // 홈 A: 메일 탭 → PULSE 탭으로 옮겨 감
  useEffect(() => {
    if (!focus || cur !== 'pulse') return;
    const el = document.querySelector<HTMLElement>(`[data-task="${focus}"]`);
    if (el) el.scrollIntoView({ block: 'center' });
    const t = setTimeout(() => setFocus(null), 2400);
    return () => clearTimeout(t);
  }, [focus, cur]);
  const readAll = () => run((x) => {
    const chs: string[] = cur === 'all' ? ['mail', 'system', 'news'] : cur === 'mail' ? ['mail', 'system'] : cur === 'news' ? ['news'] : [];
    x.inbox.forEach((m) => { if (!m.incident && chs.includes(m.channel)) m.read = true; });
    if (open && (cur === 'all' || cur === 'pulse')) act.feed.tab(x, 'pulse');
    if (open && (cur === 'all' || cur === 'buzz')) act.feed.tab(x, 'buzz');
  });

  const now = s.day * 1440 + s.minute;
  const items: Item[] = [];
  for (const c of ['mail', 'system', 'news'] as const) {
    for (const m of s.inbox.filter((x) => x.channel === c).slice(-40)) {
      const rv = open && c === 'mail' ? reviewMail(s, m) : null;
      items.push({ key: `m:${m.id}`, kind: c, at: m.day * 1440 + m.minute, unread: !m.read, urgent: mailMeta(s, m).answer === 'need', node: <div class="bf-body">{item(m)}{rv && <ReviewLink rv={rv} go={() => toReview(rv.uid)} />}</div> });
    }
  }
  if (open) {
    for (const t of tasks) items.push({ key: `t:${t.uid}`, kind: 'task', at: now, unread: false, urgent: true, cls: focus === t.uid ? 'ftask-focus' : '', node: <TaskCard t={t} run={run} s={s} /> });
    for (const p of pulseView(s, R)) {
      items.push({ key: `p:${p.id}`, kind: 'pulse', at: p.at, unread: p.unread, urgent: false, cls: `post k-${p.kind}`, node: <PostBody p={p} setAlbum={(c) => requestLinkAlbum(c.id)} /> });
    }
    for (const h of hotView(s, R)) {
      items.push({ key: `b:${h.id}`, kind: 'buzz', at: h.at, unread: h.unread, urgent: false, node: <BuzzCard h={h} open={() => go('buzz')} /> });
    }
  }
  const shown = items.filter((i) => cur === 'all' || CHIP_OF[i.kind] === cur);
  const rank = (i: Item) => (i.urgent ? 0 : i.unread ? 1 : 2);
  shown.sort((a, b) => rank(a) - rank(b) || b.at - a.at);

  const left = officialLeft(s, R);
  if (mode === 'pulse') return <PulseApp s={s} run={run} focus={focusProp ?? (focus ? { uid: focus, n: 0 } : null)} open={open} choose={choose!} article={article} />; // PULSE 승인안(2026-12-13): 피드 · 팬 계정 · 멤버 글 검수 · 공식 글
  const body = fans ? <Fans s={s} run={run} back={() => setFans(false)} />
    : cur === 'buzz' ? <BuzzBoard s={s} run={run} />
    : (
      <div class="pulse">
        {cur === 'pulse' && (
          <div class="feed-sub">
            <button onClick={() => { setFans(true); if (badge) run((x) => act.feed.seen(x)); }}>팬 계정{badge > 0 && <b class="cn">{badge}</b>}</button>
          </div>
        )}
        <ul class="feed-list">
          {shown.length === 0 && <li class="muted small">{cur === 'pulse' ? '아직 올라온 글이 없다.' : '아직 연락이 없다.'}</li>}
          {shown.map((i) => (
            <li key={i.key} class={`bf bf-${i.kind} ${i.cls ?? ''}${i.unread ? ' new' : ''}${i.urgent ? ' urgent' : ''}`}>
              <div class="bf-top"><span class={`bf-badge b-${i.kind}`}>{KIND_LABEL[i.kind]}</span>{i.unread && <i class="bf-dot" aria-hidden="true" />}</div>
              {i.node}
            </li>
          ))}
        </ul>
      </div>
    );
  return (
    <section class="pane pane-news newspane" data-news={mode}>
      <div class="news-head">
        {(open || socialLocked) && mode !== 'mail' && (
          <button class="primary" disabled={!left} onClick={() => setSheet(true)}>
            올리기(오늘 {left}회 남음){!open ? <TutorialLock day={unlockDay(s, 'social', R)} /> : null}
          </button>
        )}
        <button class="ghost nh-read" disabled={clearable(cur) === 0} onClick={readAll}>모두 읽음</button>
      </div>
      {chips.length > 1 && <div class="bf-chips" role="tablist" aria-label="소식">
        {chips.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={cur === k} class={cur === k ? 'on' : ''} disabled={!open && (k === 'pulse' || k === 'buzz')} onClick={() => go(k)}>
            {label}{count[k] > 0 && <b class="cn">{count[k]}</b>}{!open && (k === 'pulse' || k === 'buzz') ? <TutorialLock day={unlockDay(s, 'social', R)} /> : null}
          </button>
        ))}
      </div>}
      <div class="seg-body">{body}</div>
      {sheet && <PostSheet s={s} run={run} close={() => setSheet(false)} />}
    </section>
  );
}

/** PULSE 글 한 건의 안쪽(보낸 이 · 사진 · 글 · 반응). */

/** BUZZ 한 건: 누르면 BUZZ 칩(트렌드 · 핫게 순위)으로. */
function BuzzCard({ h, open }: { h: HotView; open: () => void }) {
  return (
    <button class="bf-buzzbtn" onClick={open}>
      <span class="bf-btitle"><span class={`htag t-${h.tag}`}>{h.tag}</span>{h.title}</span>
      <span class="bf-bup">추천 <b><Num value={h.up} /></b> ›</span>
      <Rel members={h.members} src={h.src} />
    </button>
  );
}

/** 반응 줄 아이콘(글자 대신 아이콘 + 숫자, DEC-135 P2). 글자색을 따라감. 이름은 옆 칸 aria-label. */

/** 검수 · 악플 대응 카드. 악플은 대응 → 멤버에게 알릴지 두 단계. */
export function TaskCard({ s, t, run }: { s: GameState; t: TaskView; run: Run }) {
  const [resp, setResp] = useState<TrollChoice | null>(null);
  const [editing, setEditing] = useState(false);
  if (t.kind === 'draft') {
    return editing ? <WordReview s={s} run={run} uid={t.uid} back={() => setEditing(false)} /> :
      <button onClick={() => setEditing(true)}>{t.member} · 멤버 글 검토</button>;
  }
  const cost = R.feed.troll.legalCost;
  return (
    <div class="ftask urgent">
      <div class="post-head"><b>{t.why} 대응 — {t.member}</b></div>
      <p class="ptext">{t.text}</p>
      {!resp ? (
        <div class="ftask-opts pu-choices row">
          {(['ignore', 'notice', 'legal'] as TrollChoice[]).map((c) => (
            <button key={c} class="pu-choice" data-troll={c} disabled={c === 'legal' && s.company.balance < cost} onClick={() => setResp(c)}>
              {TROLL_LABEL[c]}{c === 'legal' ? <> <Money v={cost} /></> : ''}
            </button>
          ))}
        </div>
      ) : (
        <>
          <p class="small">「{TROLL_LABEL[resp]}」 — {t.member}에게 알릴까?</p>
          <div class="ftask-opts pu-choices row">
            <button class="pu-choice" onClick={() => run((x) => act.feed.troll(x, t.uid, resp, true))}>알린다</button>
            <button class="pu-choice" onClick={() => run((x) => act.feed.troll(x, t.uid, resp, false))}>알리지 않는다</button>
            <button class="ghost" onClick={() => setResp(null)}>다시 고르기</button>
          </div>
        </>
      )}
    </div>
  );
}

/** 심전도 선 아이콘(PULSE 로고 · 공식 계정 프사). */
export function HeartIcon() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12H6L10 3L14 21L18 12H22" /></svg>;
}

/**
 * 공식 글 화면(PULSE 승인안): 오늘 사진 · 말투 · 공개 시각을 고르면 아래 미리보기가 같이 바뀌고, 맨 아래 고정 버튼으로 예약.
 * 지난 시각은 못 고름 · 하루 한 번(남은 횟수 0이면 막힘) · 두 번 눌러도 한 번만(ref 잠금 + 엔진이 이미 올렸으면 거절).
 * 예약한 글은 시각 전에는 피드에 안 나옴(엔진). 사진 소장 · 유료 원본 규칙은 사진첩(pulse-photos.md) — 여기서 결제하지 않음.
 */
import {FilmDesk} from './EndingPlan';
import {footage} from '../core/ending';
export function PostSheet({ s, run, close }: { s: GameState; run: Run; close: () => void }) {
  const [film,showFilm]=useState(false);
  const [photo, setPhoto] = useState<string>('group');
  const [tone, setTone] = useState<ToneId>('plain');
  // 고를 수 있는 첫 시간을 미리 골라 둠
  const [time, setTime] = useState<TimeId | null>(() => (Object.keys(R.feed.times) as TimeId[]).find((k) => timeOpen(s, R, k)) ?? null);
  const sent = useRef(false); // 두 번 눌림 막기(올린 뒤 화면이 닫히기 전 같은 틱의 연타)
  const ms = moments(s,R);
  const T = R.feed;
  const left = officialLeft(s, R);
  const script = !!fixedOfT(s)?.script; // 첫 주 대본 판: 올릴 글 미리보기 · 사진 속말 · 남은 시각만 · 「오늘은 보류」(Codex DAY 5)

  const groupIds = s.members.map(m => m.id);
  const mo = ms.find((m) => m.key === photo) ?? ms[0];
  const thought = script && mo ? tutPostThought(s, mo.member === null ? 'group' : mo.task ? 'task' : 'member') : null;
  const times = (Object.keys(T.times) as TimeId[]).filter((k) => timeOpen(s, R, k));
  const tones = Object.keys(T.tone) as ToneId[];
  const canPost = !!(photo && tone && time) && left > 0 && timeOpen(s, R, time);
  // 데뷔 뒤 밤에는 말투 자리에서 이번 주 순위 대응을 고른다(PULSE B). 단추로 일상 글과 오간다
  const { spent, list: replies } = rivalReplies(s, R, mo?.key ?? 'group');
  const [respond, setRespond] = useState(!spent);
  const [move, setMove] = useState<Move>('own');
  const replying = respond && replies.length > 0;
  const reply = replying ? replies.find((x) => x.id === move) ?? replies[0]! : null;
  const board = rivalBoard(s, R);
  const text = reply ? reply.text : mo ? officialPreview(s, R, mo.key, tone) : null;
  const ready = canPost && !(reply && spent);
  const sc = scheduledOfficial(s);
  const reserved=s.feed?.posts.find(p=>p.id===sc?.id);
  const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [close]);
  const send = () => {
    if (!ready || sent.current) return;
    sent.current = true;
    let err: string | null = null;
    run((x) => { err = reply ? act.feed.rival(x, mo!.key, reply.id, time!) : act.feed.post(x, photo, tone, time!); });
    if (err) sent.current = false; else close();
  };
  const group = s.group.name || '우리 팀';
  const [desk,setDesk]=useState(false);
  const drafts=draftCuts(s).filter(t=>!t.code.startsWith('L'));
  if(desk&&drafts.length)return <div class="postsheet pu-screen"><header class="ps-head pu-top"><button onClick={()=>setDesk(false)}>‹ 공식 글</button>촬영본 · 보관만 하면 공개되지 않아요</header>
    <div class="desk8">{drafts.map(t=><article key={t.key}>DAY {t.day+1}<p>{takeText(t)}</p>
    <button disabled={!left||!!scheduledOfficial(s)} onClick={()=>{run(x=>{publishEight(x,R,t.key,'post')});close()}}>공식 계정에 올리기 · 1회</button>
    <button onClick={()=>{run(x=>{publishEight(x,R,t.key,'keep')});setDesk(false)}}>보관만 하기</button></article>)}</div></div>;
  if(film)return <div class="postsheet pu-screen"><header class="ps-head pu-top"><button onClick={()=>showFilm(false)}>‹ 공식 글</button>보관한 영상</header><FilmDesk s={s} run={run} close={close}/></div>;
  return (
    <div class="ps-wrap">
      <section class={'postsheet pu-screen' + (replying && !sc ? ' replying' : '')} role="dialog" aria-modal="true" aria-label={PW.title}>
        <header class="ps-head pu-top">
          <button class="pu-back" aria-label="뒤로" onClick={close}>‹</button>
          <b>PULSE</b><small class="pu-subtitle">{PW.title}</small>{!!footage(s).length&&<button class="ep-action" onClick={()=>showFilm(true)}>보관 영상 {footage(s).length}</button>}{!!drafts.length&&<button class="ep-action" onClick={()=>setDesk(true)}>촬영본 {drafts.length}</button>}{!sc && left > 0 && replies.length > 0 && <button type="button" class="ep-action" data-reply-toggle onClick={() => setRespond(!respond)}>{respond ? WR.board.normal : WR.board.respond}</button>}<span class="ps-left">{replying && board?.us && board.nova ? `${board.fresh ? WR.board.title : WR.board.last} · ${WR.board.us} ${board.us}위 · ${board.name} ${board.nova}위` : `오늘 ${left}회 남음`}</span>
        </header>
        <div class={sc?"ps-body pl-reserved":"ps-body"}>
          {sc && (
            <p class="pu-reserved" role="status">{render(PW.scheduled, { 시각: clock(sc.minute) })}</p>
          )}
          {left === 0 && !sc && <p class="pl-once">{PW.once}</p>}
          {sc?<article class="pu-live"><div class="pu-l1"><HeartIcon/><b>{group} 공식</b><Verified/><small class="pu-at">@{officialHandle(s.group.name)}</small></div>
            <p class="pu-text">{sc.text}</p>
            {reserved?.material&&reserved.photo&&<OfficialPhoto material={reserved.material} label={reserved.photo} ids={reserved.rx?.subjects?.photo??groupIds}/>}
            <p class="pu-sub">공개 전 · 나만 볼 수 있어요.</p>
          </article>:<>
          <div class="pl-options">
            <div class="ps-group">
              <h3><em>01</em> 오늘의 사진</h3>
              <div class="ps-opts ps-grid">
                {ms.map(m => <button key={m.key} class={'ps-opt'+(mo?.key === m.key ? ' on' : '')}
                  aria-pressed={mo?.key === m.key} aria-label={m.label} disabled={!left}
                  onClick={() => setPhoto(m.key)}>
                  <OfficialPhoto material={m.key} ids={m.member ? [m.member] : groupIds} label={m.label}/>
                  <span>{m.key==="group"?"단체 사진":m.label}</span>
                </button>)}
              </div>
            </div>
            <div class="ps-group pl-tone">
              <h3><em>02</em> {replying ? WR.board.respond : PW.tone}</h3>
              <div class="ps-opts">
                {replying ? replies.map((x) => <button key={x.id} data-reply={x.id} class={'ps-opt' + (reply!.id === x.id ? ' on' : '')} aria-pressed={reply!.id === x.id} disabled={!left || spent} onClick={() => setMove(x.id)}>{x.name}<small>{x.effect}</small></button>) : tones.map(k=><button key={k} class={'ps-opt'+(tone===k?' on':'')} aria-pressed={tone===k} disabled={!left} onClick={()=>setTone(k)}>{mo ? officialPreview(s, R, mo.key, k) : T.tone[k].label}</button>)}
              </div>
              {replying && spent && <p class="pu-sub">{WR.board.spent}</p>}
            </div>
          </div>
          {mo && <article class="pu-live" aria-live="polite">
            <small class="pl-eyebrow">PUBLIC PREVIEW</small>
            <div class="pu-l1"><HeartIcon/><b>{group} 공식</b><Verified/><small class="pu-at">@{officialHandle(s.group.name)}</small>{time&&<small>{clock(T.times[time].minute)}</small>}</div>
            <p class="pu-text">{text}</p>
            <OfficialPhoto key={mo.key} material={mo.key} ids={mo.member ? [mo.member] : groupIds} label={mo.label}/>
            {thought && <p class="pf-thought">{thought}</p>}
          </article>}</>}
        </div>
        {!sc&&<footer class="ps-foot">
          <div class="ps-group">
            <h3>{PW.time}</h3>
            <div class="ps-opts seg3">
              {times.map((k) => {
                const ok = timeOpen(s, R, k);
                return <button key={k} class={`ps-opt${time === k ? ' on' : ''}`} aria-pressed={time === k} disabled={!ok || left === 0} onClick={() => setTime(k)}>{T.times[k].label} {clock(T.times[k].minute)}{!ok && <small>{PW.past}</small>}</button>;
              })}
            </div>
          </div>
          {ready&&mo&&tone&&time&&<div class="ot-summary"><b>{clock(T.times[time].minute)}</b>{mo.label} · {T.tone[tone].label}</div>}
          {times.length===0&&<p class="pu-sub">오늘 예약 가능한 시각이 지났어요.</p>}
          <div class="ps-acts">
            <button class="ghost" onClick={close}>{script ? '오늘은 보류' : '그만두기'}</button>
            <button class="primary" data-reserve disabled={!ready} onClick={send}>{time?clock(T.times[time].minute)+' ':''}{PW.reserve}</button>
          </div>
        </footer>}
      </section>
    </div>
  );
}

function Fans({ s, run, back }: { s: GameState; run: Run; back: () => void }) {
  const fans = fansView(s, R);
  return (
    <div class="fans">
      <div class="feed-head"><button onClick={back}>← 피드</button><span class="muted small">팔로우한 계정이 달라지면 알림 · 할 일과 기록에 남음</span></div>
      <ul class="feed-list">
        {fans.map((f) => (
          <li key={f.id} class="fan">
            <div class="post-head">
              <b>{f.nick}</b><span class="ptag">@{f.handle}</span>
              <button class={`fav ${f.fav ? 'on' : ''}`} aria-pressed={f.fav} onClick={() => run((x) => act.feed.fav(x, f.id))}>{f.fav ? '팔로잉' : '팔로우'}</button>
            </div>
            <div class="small">{f.status}</div>
            {f.last && <div class="small muted">최근 글: {f.last}</div>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** 검수 요청 메일 밑: 아직이면 그 카드로 가는 버튼, 이미 처리했으면 결과 한 줄. */
function ReviewLink({ rv, go }: { rv: ReturnType<typeof reviewMail> & {}; go: () => void }) {
  if (rv.open) return <div class="ftask-opts rv-go"><button class="primary" onClick={go}>{RV.go}</button></div>;
  const text = rv.result==='expired'?'기한이 지나 게시하지 않았어요.':render(RV.result[rv.result ?? 'ok'], { 이름: rv.member });
  return <p class="small muted rv-done">{text}</p>;
}

/** 수첩 한 칸: 즐겨찾기 팬 계정 변화. */
export function FeedNotes({ s }: { s: GameState }) {
  const notes = (s.feed?.notes ?? []).slice(-6).reverse();
  if (!notes.length) return null;
  return (
    <>
      <h2>팬 계정 메모</h2>
      <ul class="oneliners">{notes.map((n, i) => <li key={i}><span class="muted small">DAY {n.day + 1}</span><br />{n.text}</li>)}</ul>
    </>
  );
}
