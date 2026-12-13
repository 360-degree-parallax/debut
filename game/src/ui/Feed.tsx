import { SignalIcon } from './SignalIcon';
import { RosterPixel } from './RosterPixel';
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
  DRAFT_LABEL, TROLL_LABEL, fansView, feedOpen, feedUnread, hotView, mailMeta, moments, officialLeft, officialPreview, pulseView, reviewMail, scheduledOfficial, tasksView, timeOpen, trendsView,
  type DraftChoice, type HotView, type PostView, type SrcView, type TaskView, type TimeId, type ToneId, type TrollChoice,
} from '../core/feed';
import type { GameState, Message } from '../core/model';
import { act, R } from '../game';
import { fixedOfT, tutPostThought } from '../core/tutscene';
import './feed.css';
import { Album } from './pulse/Album';
import { Money, Num } from './num';
import { store } from './pulse/store';
import { address, cutById, cuts, type Cut } from '../core/pulsePhotos';
import { render } from '../text/josa';
import { PulseApp } from './pulse/Pulse';

type Run = (f: (s: GameState) => unknown) => void;


type Chip = 'all' | 'mail' | 'news' | 'pulse' | 'buzz';
type Kind = 'mail' | 'news' | 'system' | 'pulse' | 'task' | 'buzz';
interface Item { key: string; kind: Kind; at: number; unread: boolean; urgent: boolean; cls?: string; node: ComponentChildren }
const CHIPS: [Chip, string][] = [['all', '전체'], ['mail', '메일'], ['news', '기사'], ['pulse', 'PULSE'], ['buzz', 'BUZZ']];
const KIND_LABEL: Record<Kind, string> = { mail: '메일', news: '기사', system: '알림', pulse: 'PULSE', task: 'PULSE', buzz: 'BUZZ' };
const CHIP_OF: Record<Kind, Chip> = { mail: 'mail', system: 'mail', news: 'news', pulse: 'pulse', task: 'pulse', buzz: 'buzz' };
const UI = feedUi.sheet;
const RV = feedUi.review;
const PW = feedUi.pulse.write;

/** 브리핑 탭 전체(U11): 메일 · 기사 · PULSE · BUZZ를 시간순 피드 하나로. 종류 칩으로 거르고, 급한 것 · 안 읽은 것은 맨 위. item = 메일 · 기사 한 건 그리기(App의 사건 선택지 그대로). */
export type NewsMode = 'pulse' | 'mail';
/** 홈 A 하단 탭: PULSE = PULSE · BUZZ 칩, 메일 = 메일 · 기사 칩. mode가 없으면 예전처럼 전체 칩 다섯. */
const MODE_CHIPS: Record<NewsMode, [Chip, string][]> = { pulse: [['pulse', 'PULSE'], ['buzz', 'BUZZ'], ['news', 'SCOOP']], mail: [['mail', '메일']] };
export function NewsPane({ s, run, item, mode, goPulse, focus: focusProp }: { s: GameState; run: Run; item: (m: Message) => ComponentChildren; mode?: NewsMode; goPulse?: () => void; /** 검수 메일(POST) → PULSE: 이 검수 카드를 강조 · 스크롤(n이 바뀔 때마다 다시) */ focus?: { uid: string; n: number } | null }) {
  const chips = mode ? MODE_CHIPS[mode] : CHIPS;
  const [chip, setChip] = useState<Chip>(chips[0]![0]);
  const [sheet, setSheet] = useState(false);
  const [fans, setFans] = useState(false);
  const [album, setAlbum] = useState<true | Cut | null>(null);
  const [focus, setFocus] = useState<string | null>(null); // 검수 요청 메일 → 그 카드(메일 읽음과 승인은 따로)
  useEffect(() => { setChip(chips[0]![0]); setFans(false); setAlbum(null); }, [mode]);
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
    if (open && mode !== 'pulse' && (cur === 'pulse' || cur === 'buzz')) run((x) => act.feed.tab(x, cur));
  }, [cur, u.posts, u.buzz]);
  const go = (c: Chip) => { setChip(c); setFans(false); setAlbum(null); };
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
      items.push({ key: `p:${p.id}`, kind: 'pulse', at: p.at, unread: p.unread, urgent: false, cls: `post k-${p.kind}`, node: <PostBody p={p} setAlbum={setAlbum} /> });
    }
    for (const h of hotView(s, R)) {
      items.push({ key: `b:${h.id}`, kind: 'buzz', at: h.at, unread: h.unread, urgent: false, node: <BuzzCard h={h} open={() => go('buzz')} /> });
    }
  }
  const shown = items.filter((i) => cur === 'all' || CHIP_OF[i.kind] === cur);
  const rank = (i: Item) => (i.urgent ? 0 : i.unread ? 1 : 2);
  shown.sort((a, b) => rank(a) - rank(b) || b.at - a.at);

  const left = officialLeft(s, R);
  if (mode === 'pulse') return <PulseApp s={s} run={run} focus={focusProp ?? (focus ? { uid: focus, n: 0 } : null)} open={open} item={item} />; // PULSE 승인안(2026-12-13): 피드 · 팬 계정 · 멤버 글 검수 · 공식 글
  const body = fans ? <Fans s={s} run={run} back={() => setFans(false)} />
    : album ? <Album cuts={cuts} history={s.feed?.photoShelf?.history} store={store} initial={album === true ? undefined : album} close={() => setAlbum(null)} />
    : cur === 'buzz' ? <Buzz s={s} />
    : (
      <div class="pulse">
        {cur === 'pulse' && (
          <div class="feed-sub">
            <button onClick={() => { setFans(true); if (badge) run((x) => act.feed.seen(x)); }}>팬 계정{badge > 0 && <b class="cn">{badge}</b>}</button>
            <button onClick={() => setAlbum(true)}>사진첩</button>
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
            올리기(남은 {left}){!open ? <TutorialLock day={unlockDay(s, 'social', R)} /> : null}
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
export function PostBody({ p, setAlbum }: { p: PostView; setAlbum: (c: Cut) => void }) {
  return (
    <>
      <div class="post-head"><b>{p.author}</b><span class="post-info"><span class="ptag">{p.kind === 'official' && <SignalIcon name="account-official" />}{p.tag}</span><span class="when">{p.when}</span></span></div>
      {p.photo && <div class="photo">{p.photo}</div>}
      <p class="ptext">{p.text}</p>
      {p.cutId && <PhotoAddress id={p.cutId} open={setAlbum} />}
      <Rel members={p.members} src={p.src} />
      {p.scheduled
        ? <div class="pcount muted">예약됨 — 올라가면 반응이 붙는다</div>
        : <div class="pcount"><span class="pr" aria-label="좋아요"><ReactIcon kind="like" /><b><Num value={p.likes} /></b></span><span class="pr" aria-label="댓글"><ReactIcon kind="comment" /><b><Num value={p.comments} /></b></span>{p.frozen && <span class="muted">마감</span>}</div>}
      {p.lines.length > 0 && <ul class="plines">{p.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}
      {p.similar > 0 && <div class="similar">비슷한 댓글 <Num value={p.similar} unit="개" /></div>}
    </>
  );
}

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
export function ReactIcon({ kind }: { kind: 'like' | 'comment' }) {
  return (
    <svg class="pr-i" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
      {kind === 'like'
        ? <path d="M5 7.5V14H2.5V7.5H5ZM5 7.5L8 2.5C9.3 2.5 10 3.4 10 4.5V6.5H13.2C13.9 6.5 14.4 7.1 14.2 7.8L13.1 12.6C12.9 13.4 12.3 14 11.5 14H5" />
        : <path d="M2.5 3.5H13.5V10.5H8L5 13.5V10.5H2.5V3.5Z" />}
    </svg>
  );
}

function PhotoAddress({id,open}:{id:string;open:(c:Cut)=>void}){
  const cut=cutById(id);
  if(!cut) return null;
  return <button class="pulse-address" onClick={()=>open(cut)}>
    {cut.paid?'소장컷':'무료'} · {address(cut)}
  </button>;
}

/** 검수 요청 메일 밑: 아직이면 그 카드로 가는 버튼, 이미 처리했으면 결과 한 줄. */
function ReviewLink({ rv, go }: { rv: ReturnType<typeof reviewMail> & {}; go: () => void }) {
  if (rv.open) return <div class="ftask-opts rv-go"><button class="primary" onClick={go}>{RV.go}</button></div>;
  const text = render(RV.result[rv.result ?? 'ok'], { 이름: rv.member });
  return <p class="small muted rv-done">{text}</p>;
}

/** 검수 · 악플 대응 카드. 악플은 대응 → 멤버에게 알릴지 두 단계. */
export function TaskCard({ s, t, run }: { s: GameState; t: TaskView; run: Run }) {
  const [resp, setResp] = useState<TrollChoice | null>(null);
  if (t.kind === 'draft') {
    return (
      <div class="ftask" data-task={t.uid}>
        <div class="post-head"><b>검수 요청 — {t.member}</b></div>
        <p class="ptext">「{t.text}」</p>
        {t.deadlineDay !== null && <p class="small ftask-deadline">{render(RV.deadline, { 날: String(t.deadlineDay + 1), 이름: t.member })}</p>}
        {t.cutId && <p>첨부 사진 · {cutById(t.cutId)?.title}　{cutById(t.cutId)?.alt}</p>}
        <div class="ftask-opts">
          {(['ok', 'fix', 'block'] as DraftChoice[]).map((c) => (
            <button key={c} onClick={() => run((x) => act.feed.review(x, t.uid, c))}>{DRAFT_LABEL[c]}</button>
          ))}
        </div>
      </div>
    );
  }
  const cost = R.feed.troll.legalCost;
  return (
    <div class="ftask urgent">
      <div class="post-head"><b>{t.why} 대응 — {t.member}</b></div>
      <p class="ptext">{t.text}</p>
      {!resp ? (
        <div class="ftask-opts">
          {(['ignore', 'notice', 'report', 'legal'] as TrollChoice[]).map((c) => (
            <button key={c} disabled={c === 'legal' && s.company.balance < cost} onClick={() => setResp(c)}>
              {TROLL_LABEL[c]}{c === 'legal' ? <> · <Money v={cost} /></> : ''}
            </button>
          ))}
        </div>
      ) : (
        <>
          <p class="small">「{TROLL_LABEL[resp]}」 — {t.member}에게 알릴까?</p>
          <div class="ftask-opts">
            <button onClick={() => run((x) => act.feed.troll(x, t.uid, resp, true))}>알린다</button>
            <button onClick={() => run((x) => act.feed.troll(x, t.uid, resp, false))}>알리지 않는다</button>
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
export function PostSheet({ s, run, close }: { s: GameState; run: Run; close: () => void }) {
  const [photo, setPhoto] = useState<string | null>(null);
  const [tone, setTone] = useState<ToneId | null>(null);
  const [time, setTime] = useState<TimeId | null>(null);
  const sent = useRef(false); // 두 번 눌림 막기(올린 뒤 화면이 닫히기 전 같은 틱의 연타)
  const ms = moments(s);
  const T = R.feed;
  const left = officialLeft(s, R);
  const script = !!fixedOfT(s)?.script; // 첫 주 대본 판: 올릴 글 미리보기 · 사진 속말 · 남은 시각만 · 「오늘은 보류」(Codex DAY 5)
  const mo = ms.find((m) => m.key === photo);
  const thought = script && mo ? tutPostThought(s, mo.member === null ? 'group' : mo.task ? 'task' : 'member') : null;
  const times = (Object.keys(T.times) as TimeId[]).filter((k) => !script || timeOpen(s, R, k));
  const tones = Object.keys(T.tone) as ToneId[];
  const ready = !!(photo && tone && time) && left > 0 && timeOpen(s, R, time);
  const text = photo && tone ? officialPreview(s, R, photo, tone) : null;
  const sc = scheduledOfficial(s);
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
    run((x) => { err = act.feed.post(x, photo!, tone!, time!); });
    if (err) sent.current = false; else close();
  };
  const group = s.group.name || '우리 팀';
  return (
    <div class="ps-wrap">
      <section class="postsheet pu-screen" role="dialog" aria-modal="true" aria-label={PW.title}>
        <header class="ps-head pu-top">
          <button class="pu-back" aria-label="뒤로" onClick={close}>‹</button>
          <b>{PW.title}</b><span class="ps-left">남은 {left}</span>
        </header>
        <div class="ps-body">
          {sc && (
            <p class="pu-reserved" role="status">{render(PW.scheduled, { 시각: clock(sc.minute) })}</p>
          )}
          {left === 0 && !sc && <p class="muted small">{PW.once}</p>}
          <div class="ps-group">
            <h3><SignalIcon name="media-photo" />{PW.photo}</h3>
            <div class="ps-opts">
              {ms.map((m) => <button key={m.key} class={`ps-opt${photo === m.key ? ' on' : ''}`} aria-pressed={photo === m.key} disabled={left === 0} onClick={() => setPhoto(m.key)}>{m.label}</button>)}
            </div>
            {thought && <p class="pf-thought">{thought}</p>}
          </div>
          <div class="ps-group">
            <h3>{PW.tone}</h3>
            <div class="ps-opts seg3">
              {tones.map((k) => <button key={k} class={`ps-opt${tone === k ? ' on' : ''}`} aria-pressed={tone === k} disabled={left === 0} onClick={() => setTone(k)}>{T.tone[k].label}</button>)}
            </div>
          </div>
          <div class="ps-group">
            <h3>{PW.time}</h3>
            <div class="ps-opts seg3">
              {times.map((k) => {
                const ok = timeOpen(s, R, k);
                return <button key={k} class={`ps-opt${time === k ? ' on' : ''}`} aria-pressed={time === k} disabled={!ok || left === 0} onClick={() => setTime(k)}>{T.times[k].label}{!ok && <small>{PW.past}</small>}</button>;
              })}
            </div>
          </div>
          <div class="ps-preview" aria-live="polite">
            <h3>{PW.live}</h3>
            <article class={`pu-post pu-live${photo ? '' : ' empty'}`}>
              <span class="pu-avbox"><span class="pu-av-o" aria-hidden="true"><HeartIcon /></span></span>
              <div class="pu-main">
                <div class="pu-who2"><b>{group} 공식</b><span class="pu-role">{feedUi.pulse.post.official}</span></div>
                <div class="pu-sub">{time ? T.times[time].label : '—'} · {tone ? T.tone[tone].label : '—'}</div>
                {mo && <div class="pu-photo">{mo.member ? <RosterPixel id={mo.member} kind="portrait" fallback={<span>{mo.label}</span>} /> : null}<span>{mo.label}</span></div>}
                {text ? <p class="pu-text">{text}</p> : <p class="pu-sub">{!photo && !tone && !time ? UI.previewEmpty : UI.needPick}</p>}
              </div>
            </article>
          </div>
          <p class="pu-sub ps-rule">{PW.photoRule}</p>
        </div>
        <footer class="ps-foot">
          {!ready && left > 0 && <p class="muted small">{PW.pick}</p>}
          <div class="ps-acts">
            <button class="ghost" onClick={close}>{script ? '오늘은 보류' : '그만두기'}</button>
            <button class="primary" data-reserve disabled={!ready} onClick={send}>{PW.reserve}</button>
          </div>
        </footer>
      </section>
    </div>
  );
}

function Fans({ s, run, back }: { s: GameState; run: Run; back: () => void }) {
  const fans = fansView(s, R);
  return (
    <div class="fans">
      <div class="feed-head"><button onClick={back}>← 피드</button><span class="muted small">즐겨찾기한 계정이 달라지면 알림 · 수첩에 남음</span></div>
      <ul class="feed-list">
        {fans.map((f) => (
          <li key={f.id} class="fan">
            <div class="post-head">
              <b>{f.nick}</b><span class="ptag">@{f.handle}</span>
              <button class={`fav ${f.fav ? 'on' : ''}`} aria-pressed={f.fav} onClick={() => run((x) => act.feed.fav(x, f.id))}>{f.fav ? '즐겨찾기 됨' : '즐겨찾기'}</button>
            </div>
            <div class="small">{f.status}</div>
            {f.last && <div class="small muted">최근 글: {f.last}</div>}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── BUZZ ──────────────────────────────────────────
export function Buzz({ s }: { s: GameState }) {
  const hot = hotView(s, R);
  const trends = trendsView(s, R);
  if (!hot.length && !trends.length) return <div class="buzz"><p class="muted small">아직 글이 없다.</p></div>;
  return (
    <div class="buzz">
      {trends.length > 0 && (
        <ul class="kw-row" aria-label="실시간 트렌드">
          <li class="kw-title">실시간</li>
          {trends.map((w, i) => <li key={w.word} class="kw"><b class="num">{i + 1}</b>{w.word}{w.members.length > 0 && <span class="kw-who">{w.members.join(' · ')}</span>}</li>)}
        </ul>
      )}
      {hot.length > 0 && (
        <>
          <h3 class="hot-title">핫게</h3>
          <table class="hot">
            <thead><tr><th class="num">#</th><th>말머리</th><th>제목</th><th class="num">추천</th></tr></thead>
            <tbody>
              {hot.map((h, i) => (
                <tr key={h.id}>
                  <td class="num">{i + 1}</td><td><span class={`htag t-${h.tag}`}>{h.tag}</span></td>
                  <td>{h.title}<Rel members={h.members} src={h.src} /></td><td class="num"><Num value={h.up} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p class="small muted buzz-note">팬들의 해석이라 사실과 다를 수 있다.</p>
        </>
      )}
    </div>
  );
}

/** 글이 가리키는 멤버 · 실제 근원(업무 결과 · 사건). 둘 다 없으면 아무것도 그리지 않음. */
export function Rel({ members, src }: { members: string[]; src: SrcView | null }) {
  if (!members.length && !src) return null;
  return (
    <div class="rel">
      {members.map((n) => <span key={n} class="chip">{n}</span>)}
      {src && <span class="chip src">{src.kind === 'task' ? '업무' : '사건'} · {src.label} · DAY {src.day + 1}</span>}
    </div>
  );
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
