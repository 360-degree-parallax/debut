import { SignalIcon } from './SignalIcon';
// 소식 탭(DEC-080 · DEC-087): 위 칸 버튼 메일 · 기사 · PULSE · BUZZ. 엔진은 core/feed.ts, 화면은 view 함수 결과만 그림.
// 숨김 값(팬 계정 마음 · 관계 숫자)은 여기서 쓰지 않음. 좋아요 · 추천 수는 게임 성적이라 보임(멤버별 순위표는 없음).
// 한 화면(DEC-082): 칸 버튼 · 머리 줄은 고정, 목록만 안에서 스크롤.
import { TutorialLock } from './TutorialLock';
import { featureOpen, unlockDay } from '../core/opening';
import { useEffect, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  DRAFT_LABEL, TROLL_LABEL, fansView, feedOpen, feedUnread, hotView, moments, officialLeft, officialPreview, pulseView, tasksView, timeOpen, trendsView,
  type DraftChoice, type SrcView, type TaskView, type TimeId, type ToneId, type TrollChoice,
} from '../core/feed';
import type { GameState } from '../core/model';
import { act, R } from '../game';
import { fixedOfT, tutPostThought } from '../core/tutscene';
import './feed.css';
import { Album } from './pulse/Album';
import { Money, Num } from './num';
import { BadgeMark } from './BadgeMark';
import { fansBadge, newsSegBadges, type Badge } from './badges';
import { store } from './pulse/store';
import { address, cutById, cuts, type Cut } from '../core/pulsePhotos';

type Run = (f: (s: GameState) => unknown) => void;
type Seg = 'mail' | 'news' | 'pulse' | 'buzz';
type Inbox = (chans: readonly ('mail' | 'news' | 'system')[]) => ComponentChildren;


const SEG_ICON: Record<Seg, string> = { mail: 'news-mail', news: 'news-article', pulse: 'news-pulse', buzz: 'news-buzz' };

/** 소식 탭 전체. inbox = 메일 · 기사 목록(App의 업무폰 목록을 그대로 씀). */
export function NewsPane({ s, run, inbox, }: { s: GameState; run: Run; inbox: Inbox }) {
  const [seg, setSeg] = useState<Seg>('mail');
  const open = feedOpen(s, R);
  const socialLocked = !featureOpen(s, 'social', R);
  const u = feedUnread(s);
  // 칸별 안 읽은 수: 메일 · 기사 = 받은 편지함의 안 읽은 것 · PULSE = 답할 일 + 팬 계정 변화 + 새 글 · BUZZ = 새 글(실제로 센 값만)
  const bd = newsSegBadges(s); // 답할 일 = 숫자, 새 소식만 = 점(ui/badges.ts)
  const segs: [Seg, string, Badge][] = [
    ['mail', '메일', bd.mail],
    ['news', '기사', bd.news],
    ...(open || socialLocked ? ([['pulse', 'PULSE', bd.pulse], ['buzz', 'BUZZ', bd.buzz]] as [Seg, string, Badge][]) : []),
  ];
  const cur = open || seg === 'mail' || seg === 'news' ? seg : 'mail';
  // 보고 있는 칸의 새 글은 바로 읽은 것으로(표시값만 바뀜)
  useEffect(() => {
    if (cur === 'pulse' || cur === 'buzz') run((x) => act.feed.tab(x, cur));
  }, [cur, u.posts, u.buzz]);
  return (
    <section class="pane pane-news newspane">
      <div class="seg" role="tablist" aria-label="소식">
        {segs.map(([k, label, b]) => (
          <button key={k} role="tab" aria-selected={cur === k} class={cur === k ? 'on' : ''} disabled={!open && (k === 'pulse' || k === 'buzz')} onClick={() => setSeg(k)}>
            <i class="pxi" data-i={SEG_ICON[k]} aria-hidden="true" />{label}{!open && (k === 'pulse' || k === 'buzz') ? <TutorialLock day={unlockDay(s, 'social', R)} /> : <BadgeMark b={b} />}
          </button>
        ))}
      </div>
      <div class="seg-body">
        {cur === 'mail' && inbox(['mail', 'system'])}
        {cur === 'news' && inbox(['news'])}
        {cur === 'pulse' && <Pulse s={s} run={run} />}
        {cur === 'buzz' && <Buzz s={s} />}
      </div>
    </section>
  );
}

// ── PULSE ─────────────────────────────────────────
function Pulse({ s, run }: { s: GameState; run: Run }) {
  const [mode, setMode] = useState<'list' | 'post' | 'fans'>('list');
  const [album, setAlbum] = useState<true | Cut | null>(null);
  if (album) return <Album cuts={cuts} history={s.feed?.photoShelf?.history} store={store}
    initial={album===true ? undefined : album} close={()=>setAlbum(null)} />;
  const left = officialLeft(s, R);
  const tasks = tasksView(s);
  const badge = s.feed?.badge ?? 0;
  if (mode === 'post') return <PostFlow s={s} run={run} done={() => setMode('list')} />;
  if (mode === 'fans') return <Fans s={s} run={run} back={() => setMode('list')} />;
  const posts = pulseView(s, R);
  return (
    <div class="pulse">
      <div class="feed-head">
        <button class="primary" disabled={!left} onClick={() => setMode('post')}>올리기(남은 {left})</button>
        <button onClick={() => { setMode('fans'); if (badge) run((x) => act.feed.seen(x)); }}>팬 계정<BadgeMark b={fansBadge(s)} /></button>
        <button onClick={()=>setAlbum(true)}>사진첩</button>
      </div>
      <ul class="feed-list">
        {tasks.map((t) => <li key={t.uid}><TaskCard t={t} run={run} s={s} /></li>)}
        {posts.length === 0 && <li class="muted small">아직 올라온 글이 없다.</li>}
        {posts.map((p) => (
          <li key={p.id} class={`post k-${p.kind}`}>
            <div class="post-head"><b>{p.author}</b><span class="ptag">{p.kind === 'official' && <SignalIcon name="account-official" />}{p.tag}</span><span class="when">{p.when}</span></div>
            {p.photo && <div class="photo">{p.photo}</div>}
            <p class="ptext">{p.text}</p>
            {p.cutId && <PhotoAddress id={p.cutId} open={setAlbum} />}
            <Rel members={p.members} src={p.src} />
            {p.scheduled
              ? <div class="pcount muted">예약됨 — 올라가면 반응이 붙는다</div>
              : <div class="pcount"><span>좋아요 <b><Num value={p.likes} /></b></span><span>댓글 <b><Num value={p.comments} /></b></span>{p.frozen && <span class="muted">마감</span>}</div>}
            {p.lines.length > 0 && <ul class="plines">{p.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}
            {p.similar > 0 && <div class="similar">비슷한 댓글 <Num value={p.similar} unit="개" /></div>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PhotoAddress({id,open}:{id:string;open:(c:Cut)=>void}){
  const cut=cutById(id);
  if(!cut) return null;
  return <button class="pulse-address" onClick={()=>open(cut)}>
    {cut.paid?'소장컷':'무료'} · {address(cut)}
  </button>;
}

/** 검수 · 악플 대응 카드. 악플은 대응 → 멤버에게 알릴지 두 단계. */
function TaskCard({ s, t, run }: { s: GameState; t: TaskView; run: Run }) {
  const [resp, setResp] = useState<TrollChoice | null>(null);
  if (t.kind === 'draft') {
    return (
      <div class="ftask">
        <div class="post-head"><b>검수 요청 — {t.member}</b></div>
        <p class="ptext">「{t.text}」</p>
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

/** 공식 글 올리기: 사진 → 톤 → 시각, 장면 문법(선택지 세로 목록). */
function PostFlow({ s, run, done }: { s: GameState; run: Run; done: () => void }) {
  const [photo, setPhoto] = useState<string | null>(null);
  const [tone, setTone] = useState<ToneId | null>(null);
  const ms = moments(s);
  const T = R.feed;
  const script = !!fixedOfT(s)?.script; // 첫 주 대본 판: 올릴 글 미리보기 · 사진 속말 · 남은 시각만 · 「오늘은 보류」(Codex DAY 5)
  const step = !photo ? 0 : !tone ? 1 : 2;
  const q = ['오늘 찍힌 사진 중 어느 것을 올릴까?', '어떤 말투로 쓸까?', '언제 올릴까?'][step];
  const mo = ms.find((m) => m.key === photo);
  const thought = script && mo ? tutPostThought(s, mo.member === null ? 'group' : mo.task ? 'task' : 'member') : null;
  const times = (Object.keys(T.times) as TimeId[]).filter((k) => !script || timeOpen(s, R, k));
  const list: { key: string; label: string; sub?: string; disabled?: boolean; on: () => void }[] =
    step === 0 ? ms.map((m) => ({ key: m.key, label: m.label, on: () => setPhoto(m.key) }))
    : step === 1 ? (Object.keys(T.tone) as ToneId[]).map((k) => ({ key: k, label: T.tone[k].label, sub: script ? officialPreview(s, R, photo!, k) ?? undefined : undefined, on: () => setTone(k) }))
    : times.map((k) => ({
        key: k, label: T.times[k].label, sub: timeOpen(s, R, k) ? undefined : '이미 지났다', disabled: !timeOpen(s, R, k),
        on: () => run((x) => { if (!act.feed.post(x, photo!, tone!, k)) done(); }),
      }));
  return (
    <div class="postflow">
      <div class="pf-steps">
        <span class={step === 0 ? 'on' : ''}><SignalIcon name="media-photo" />사진</span><span class={step === 1 ? 'on' : ''}>톤</span><span class={step === 2 ? 'on' : ''}>시각</span>
      </div>
      <p class="pf-q">{q}</p>
      {thought && <p class="pf-thought">{thought}</p>}
      <ol class="pf-choices">
        {list.map((c, i) => (
          <li key={c.key}>
            <button class="pf-choice" disabled={c.disabled} onClick={c.on}>
              <span class="c-no" aria-hidden="true">{i + 1}</span>
              <span class="c-body"><span class="c-label">{c.label}</span>{c.sub && <span class="c-sub">{c.sub}</span>}</span>
            </button>
          </li>
        ))}
        <li><button class="pf-choice back" onClick={() => (step === 0 ? done() : step === 1 ? setPhoto(null) : setTone(null))}>
          <span class="c-no" aria-hidden="true">←</span><span class="c-body"><span class="c-label">{step === 0 ? (script ? '오늘은 보류' : '그만두기') : '뒤로'}</span></span>
        </button></li>
      </ol>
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
function Buzz({ s }: { s: GameState }) {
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
function Rel({ members, src }: { members: string[]; src: SrcView | null }) {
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
