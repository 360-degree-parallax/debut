import { ENTRUST_TAB } from './record/EntrustTab';
import {Sources,SharedScenes} from './BookPages';
import { gradeLabel } from './practice-result';
import {noteViews} from '../core/notes';
import { points } from '../core/points';
import { CHAT, profileOf } from '../core/chat';
// 멤버 상세 · 관계 · 기록 조각(할 일과 기록 · TEAM · 활동 전 확인이 같이 씀). 엔진 상태를 읽어 그리기만 한다(값은 notebook-view.ts).
// 숨김 값(관계 숫자 · 기질 · 화법 · 포텐)은 쓰지 않음. 프로필 칸은 Profile.tsx 그대로.
import { Fragment, type ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { SKILL_GROUPS, type GameState } from '../core/model';
import { skillGrade } from '../core/grade';
import { R } from '../game';
import { MemberLayers } from './Activity';
import { HeardNotes } from './Chat';
import { FeedNotes } from './Feed';
import { KnownLine, ProfileBody } from './Profile';
import { memberDetail, memberRel, nbText, recordRows, type MemberCardView, type RecState, type RecordRow, type RelDetail } from './notebook-view';
import {dueToday,knownSources} from '../core/book-pages';
import {scraps} from './pulse/Stories';
import { NoteList } from './NotebookBook';
import { PxFace, SdFace } from './pixel';
import { given } from './week-lights';
import './notebook.css';

type Run = (f: (s: GameState) => unknown) => void;
const dayText = (d: number) => `DAY ${d + 1}`;
const STATE_TEXT: Record<RecState, string> = { open: '미해결', done: '해결', none: '' };

/** 체력 · 멘탈 · 의욕 막대(숫자 없음). 35 미만이면 빨강(DEC-108 ⑤). */
function StateBars({ bars }: { bars: MemberCardView['bars'] }) {
  return (
    <span class="nb-sbars">
      {bars.map((b) => (
        <span key={b.label} class={`nb-sb ${b.pct < R.notebook.lowBar ? 'low' : ''}`}>
          <span class="nb-sb-l">{b.label} {Math.round(b.pct)}</span>
          <span class="nb-sb-t"><span class="nb-sb-f" style={{ width: `${b.pct}%` }} /></span>
        </span>
      ))}
    </span>
  );
}

/** 관계 세 값(DEC-138): 이름 · 현재값 · 100점 막대. 경계심은 낮을수록 열려 있음(막대는 값 그대로, 글로 안내). */
function RelBars({ s, id }: { s: GameState; id: string }) {
  const v = memberRel(s, id);
  if (!v) return null;
  return (
    <section class="nb-rel" aria-label={v.head}>
      <h3>{v.head}</h3>
      <ul class="nb-rbars">
        {v.bars.map((b) => (
          <li key={b.key} class={`nb-rb ${b.openLower ? 'guard' : ''}`} data-rel={b.key}>
            <span class="nb-rb-l">{b.label}</span>
            <span class="nb-rb-t" role="img" aria-label={`${b.label} ${b.value} / 100`}><span class="nb-rb-f" style={{ width: `${b.pct}%` }} /></span>
            <b class="nb-rb-v num">{b.value}<small>/100</small></b>
          </li>
        ))}
      </ul>
      <p class="muted small nb-rb-legend">{v.guardLegend}</p>
      <p class="small nb-rb-recent"><span class="muted">{v.recentHead}</span> {v.recent}</p>
    </section>
  );
}

/** 실력 한 축: 점수 + 등급 + 막대. A 이상은 강조색. */
function SkillBar({ v }: { v: number }) {
  const p = Math.max(0, Math.min(100, v));
  const g = skillGrade(v, R.notebook.skillGrade, R.studio.pointScale);
  const mark = gradeLabel(points(v, R));
  return (
    <span class={`nb-sk ${g === 'A' || g === 'S' || g === 'SS' || g === 'SSS' ? 'hi' : ''}`} data-grade={g}>
      <span class="num">{points(v, R)}</span><b class="nb-sk-g g-letter" data-grade={g} aria-label={`등급 ${mark}`}>{mark}</b>
      <span class="nb-sk-t"><span class="nb-sk-f" style={{ width: `${p}%` }} /></span>
    </span>
  );
}

/** 이미 판정된 유형만(대표 · 보조 · 성장). 판정 전이면 아무것도 안 그림. */
export function TypeBadges({ c }: { c: MemberCardView }) {
  if (!c.badges.length) return null;
  return (
    <div class="badges">
      {c.badges.map((b) => (
        <span key={b.role} class={`badge ${b.top ? 'top' : ''}`} title={`${b.role} · ${b.family}`}>
          <span class="b-role">{b.role}</span>
          {b.top && <svg class="star" viewBox="0 0 24 24" role="img" aria-label="최고 유형"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" /></svg>}
          <b>{b.name}</b>
          <span class="b-fam">{b.family}</span>
        </span>
      ))}
    </div>
  );
}

export function MemberPage({ s, id, run, ro, back, backLabel, goRoom }: { s: GameState; id: string; run: Run; ro?: boolean; back: () => void; backLabel?: string; goRoom?: (id: string) => void }) {
  const d = memberDetail(s, id, R, SKILL_GROUPS);


  if (!d) return null;
  const { card } = d;


  return (
    <article class="nb-detail" aria-label={`${card.name} 자세히`}>
      <div class="nb-dhead">
        <button class="nb-back" onClick={back}>{backLabel??(ro?"돌아가기":"멤버 목록")}</button>
      </div>
      <article class="bk-paper"><header><b>멤버 정보</b><small>{card.position}</small></header>
        <div class="bk-row"><SdFace id={id} size={60}/><span><b>{card.name}</b><small>{noteViews(s,id).at(-1)?.text??d.observation??card.profileLine}</small></span></div>
        <StateBars bars={card.bars}/>
      </article>
      <h3>실력</h3>
      <div class="axes">
        {d.groups.map((g) => (
          <div key={g.name} class="axg">
            <span class="axg-name">{g.name}</span>
            <span class="axg-list">
              {g.skills.map((k) => <span key={k.key} class="ax"><span class="ax-l">{k.label}</span><SkillBar v={k.value} /></span>)}
            </span>
          </div>
        ))}
      </div>
      <NoteList s={s} id={id} />
      <RelBars s={s} id={id}/>
      <details open={!ro}><summary>프로필</summary>
        <TypeBadges c={card} />
        <ProfileBody s={s} id={id} ro={ro} talk={goRoom && !ro ? () => goRoom(id) : undefined} />
        <KnownLine s={s} id={id} />
      </details>
      <StatusPast s={s} id={id} />
      <MemberHistory s={s} id={id} />
      <MemberLayers s={s} id={id} />
      {goRoom&&!ro&&<button class="bk-cta" onClick={()=>goRoom(id)}>{card.name} · 대화하기　›</button>}
    </article>
  );
}

/** 지난 상태 메시지 넘겨 보기(DEC-242: LINK 프로필 카드에서 옮김). 맨 앞 기록이 지금 상태와 같으면 뺌. */
export function StatusPast({ s, id }: { s: GameState; id: string }) {
  const [past, setPast] = useState(0);
  useEffect(() => { setPast(0); }, [id]);
  const p = profileOf(s, id);
  const ui = CHAT.profiles.ui as Record<string, string>;
  const hist = (p?.history ?? []).filter((h, i) => i !== 0 || h.status !== p?.status);
  const at = hist.length ? past % hist.length : 0;
  const h = hist[at];
  return <div class="nb-past" data-status-past>
    <h3>{ui.cardHistory}{hist.length > 1 && <span class="nb-past-nav">
      <button type="button" aria-label="앞 기록" onClick={() => setPast((at + hist.length - 1) % hist.length)}>‹</button>{at + 1}/{hist.length}
      <button type="button" aria-label="다음 기록" onClick={() => setPast((at + 1) % hist.length)}>›</button></span>}</h3>
    {!h ? <p class="muted">{ui.cardEmptyHistory}</p> : <p><span class="muted">{dayText(h.day)}</span>　{h.status || ui.cardEmptyStatus}{h.arc && <span class="muted">　{ui.cardArc}</span>}</p>}
  </div>;
}

export function MemberHistory({ s, id }: { s: GameState; id: string }) {
  const d = memberDetail(s, id, R, SKILL_GROUPS);
  if (!d) return null;
  return <>
      <h3>활동 이력</h3>
      {d.history.length === 0 && d.recent.length === 0 ? <p class="muted small">기록 없음</p> : (
        <>
          {d.history.length > 0 && <dl class="pf-facts nb-hist">{d.history.map((h) => <div key={h.label}><dt>{h.label}</dt><dd>{h.value}</dd></div>)}</dl>}
          {d.recent.length > 0 && (
            <ul class="nb-list small">
              {d.recent.map((r) => <li key={r.id}><span class="muted">{dayText(r.day)}</span> {r.task} · {r.grade}</li>)}
            </ul>
          )}
        </>
      )}
      <h3>최근 성장</h3>
      {d.growth === null ? <p class="muted small">기록 없음</p> : d.growth.items.length === 0 ? <p class="muted small">{dayText(d.growth.sinceDay)} 이후 변화 없음</p> : (
        <>
          <p class="muted small">{dayText(d.growth.sinceDay)}부터</p>
          <ul class="nb-list small">{d.growth.items.map((x) => <li key={x.label}>{x.label} {points(x.before, R)} → {points(x.after, R)}</li>)}</ul>
        </>
      )}
  </>;
}

// ── 관계 ─────────────────────────────────────────
function Tags({ tags }: { tags: RelDetail['tags'] }) {
  return <>{tags.map((t, i) => <span key={i} class="chip nb-tag">{t.from && t.to ? `${t.from} → ${t.to} ` : ''}{t.text}</span>)}</>;
}

function Causes({ causes }: { causes: RelDetail['causes'] }) {
  return causes.length === 0 ? <p class="muted small">{nbText('rel', 'noCause')}</p> : (
    <ul class="nb-list small">
      {causes.map((c, i) => <li key={i}><span class="muted">{dayText(c.day)}</span> {c.from} → {c.to} · {c.text} <span class={`chip nb-st ${c.status === '미해결' ? 'open' : ''}`}>{c.status}</span></li>)}
    </ul>
  );
}

export function RelBox({ d, onClose,s,pair }: { s:GameState;pair:string|null; d: RelDetail; onClose: () => void }) {
  return (
    <div class="nb-relbox" role="region" aria-label={`${d.title} 자세히`}>
      <div class="nb-relhead"><b>{d.title}</b><button class="ghost nb-x" onClick={onClose}>닫기</button></div>
      <div class="nb-chips">
        {d.label ? <span class="chip">{d.label}</span> : <span class="muted small">{nbText('rel', 'noLabel')}</span>}
        <Tags tags={d.tags} />
      </div>
      <p class="nb-line">{d.oneLiner ?? <span class="muted small">{nbText('rel', 'noLine')}</span>}</p>
      {pair&&<div class="bk-pair">{pair.split('|').map(id=><span key={id}><SdFace id={id} size={56}/>{s.members.find(m=>m.id===id)?.name}</span>)}</div>}
      <h3>있었던 일</h3>
      <Causes causes={d.causes} />
      {pair&&<SharedScenes key={pair} s={s} pair={pair}/>}
    </div>
  );
}

// ── 기록 ─────────────────────────────────────────
type RecFilter = 'todo' | 'entrust' | 'open' | 'done' | 'all' | 'keywords' | 'scraps' | 'archive';

/** 기록 한 줄(DEC-403): 얼굴 · 이름 · 한 일 · 결과. 처음엔 가장 크게 바뀐 것 하나, 누르면 바뀐 값과 있었던 일을 모두 편다. */
function RecRow({ s, r, all }: { s: GameState; r: RecordRow; all: boolean }) {
  const [on, set] = useState(false);
  const face = s.members.find((m) => r.who?.split(' · ').includes(m.name)), chips = r.groups.flatMap((g) => g.chips.map((c) => ({ ...c, who: g.who })));
  const top = [...chips].sort((a, b) => Number(!!a.neg) - Number(!!b.neg) || b.mag - a.mag)[0];
  const title = r.title.replace(/ — .*$/, '').replace(' · ', ' ').replace('연습 배분', '연습'), many = (r.who?.split(' · ').length ?? 0) > 1;
  return <li class={`nb-rec ${r.kind}`}><button type="button" aria-expanded={on} data-rec={r.key} onClick={() => set(!on)}>
    {face ? <PxFace id={face.id} /> : <i class="qp-noface" aria-hidden="true" />}
    <span class="qp-rec"><b>{r.who && <strong>{r.kind === 'memory' || many ? r.who : given(s, face?.id ?? r.who)}</strong>} {title}</b>
      {on ? r.groups.map((g, i) => <small key={i}>{g.who && g.who !== r.who ? g.who + ' ' : ''}{g.chips.map((c) => c.text).join(' · ')}</small>) : top && <small>{top.text}</small>}
      {on && r.notes.map((x, i) => <small key={'n' + i}>{x}</small>)}</span>
    <em data-bad={r.grade === '대실패' ? '' : undefined}>{r.grade}{all && r.state !== 'none' && <small>{STATE_TEXT[r.state]}</small>}</em>
  </button></li>;
}

export function RecordsTab({ s, archive, open, tasks, entrust }: { archive: ComponentChildren; /** 첫 네 명의 저장에만 있는 「맡긴 일」 */ entrust?: ComponentChildren; tasks?: ComponentChildren; open?: (id: string) => void; s: GameState }) {
  const [f, setF] = useState<RecFilter>('open');
  const all = recordRows(s), rows = all.filter((r) => f === 'all' || r.state === f), due = dueToday(s, R);
  const FILTERS: [RecFilter, string, number?][] = [
    ...(tasks ? [['todo', '할 일'] as [RecFilter, string]] : []),
    ...(entrust ? [['entrust', ENTRUST_TAB] as [RecFilter, string]] : []),
    ['open', '미해결', due.length + all.filter((r) => r.state === 'open').length],
    ['done', '해결', all.filter((r) => r.state === 'done').length],
    ['keywords', '키워드', knownSources(s).length],
    ['scraps', '스크랩', scraps(s).length + (s.feed?.buzzNotes?.length ?? 0)],
    ['all', '전체 기록'], ['archive', '우리의 2년'],
  ];
  return (
    <div class="rec-desk nb">
      <div class="nb-seg" role="tablist" aria-label="기록 거르기">
        {FILTERS.map(([k, label, count]) => <button key={k} role="tab" aria-label={label} aria-selected={f === k} class={f === k ? 'on' : ''} onClick={() => setF(k)}>{label}{count !== undefined && <span>{count}</span>}</button>)}
      </div>
      <div class="rec-page" key={f} data-page={f}>
        {f === 'todo' && tasks}
        {f === 'entrust' && entrust}
        {f === 'archive' && (archive || <p class="muted">아직 모인 기록이 없어요.</p>)}
        {(f === 'keywords' || f === 'scraps') && <Sources s={s} all only={f} />}
        {(f === 'all' || f === 'open') && due.map((x) => <button key={x.id} class="rec-due" disabled={!open} onClick={() => open?.(x.id)}>{x.title}<small>오늘 마감　·　{x.id.startsWith('rv:') ? 'PULSE' : 'POST'} ›</small></button>)}
        {(f === 'open' || f === 'done' || f === 'all') && <>
          {rows.length === 0 ? (f === 'open' || f === 'all') && due.length ? null : <p class="muted">{f === 'open' ? '지금 처리할 일이 없어요.' : nbText('records', f === 'done' ? 'doneEmpty' : 'empty')}</p>
            : <ul class="nb-recs">{rows.map((r, i) => <Fragment key={r.key}>
              {rows[i - 1]?.day !== r.day && <li class="qp-day">DAY {r.day + 1} {r.day === s.day ? '오늘' : r.day === s.day - 1 ? '어제' : ''}</li>}
              <RecRow s={s} r={r} all={f === 'all'} /></Fragment>)}</ul>}
          {f === 'all' && <><HeardNotes s={s} /><FeedNotes s={s} /></>}</>}
      </div>
    </div>
  );
}
