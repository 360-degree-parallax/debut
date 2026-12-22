import {SeriesDoor} from './Series';
import { MonthRecap, YearRecap, CareerTimeline } from './CareerHistory';
import {availableSong} from '../core/one-song';
import {OneSong} from './OneSong';
import { useBack } from './navigation';
import {DuoBook} from './Duo';
import {MemberList,Sources,SharedScenes,padDay} from './BookPages';
import {FaceCrop} from './DayParts';
import {noteViews} from '../core/notes';
import { points } from '../core/points';
// 수첩(W05, DEC-102): 안쪽 탭 [멤버][관계][기록]. 엔진 상태를 읽어 그리기만 한다(값은 notebook-view.ts).
// 숨김 값(관계 숫자 · 기질 · 화법 · 포텐)은 쓰지 않음. 선물은 Profile.tsx 그대로.
import { useEffect, useRef, useState } from 'preact/hooks';
import { SKILL_GROUPS, type GameState } from '../core/model';
import { skillGrade } from '../core/grade';
import { featureOpen, unlockDay } from '../core/opening';
import { R } from '../game';
import { MemberLayers } from './Activity';
import { HeardNotes } from './Chat';
import { BadgeMark } from './BadgeMark';
import { followBadge } from './badges';
import { MemberFace } from './Face';
import { FeedNotes } from './Feed';
import { NpcFace, npcHas } from './Npc';
import { FacePh } from './DayParts';
import { RosterPixel } from './RosterPixel';
import { KnownLine, ProfileBody } from './Profile';
import {
  RELMAP_TEXT, companyDetail, companyRows, managerDetail, managerRows, memberCards, memberDetail, memberRel, nbText, pairCells, pairDetail, recordRows, relMapView,
  type MapEdge, type MapNode, type MemberCardView, type RecState, type RecordRow, type RelDetail, type RelMapView,
} from './notebook-view';
import { TutorialLock } from './TutorialLock';
import { BOOK_TABS, BOOK_UI, type BookTab } from '../core/book';
import { LeafCard, NoteList, ScriptTab, TaskTab, leadFirst, type SceneBook } from './NotebookBook';
import {dueToday,knownSources} from '../core/book-pages';
import {scraps} from './pulse/Stories';
import { SaveBox } from './SaveBox';
import { ThemeSwitch } from './ThemeSwitch';
import './notebook.css';

type Run = (f: (s: GameState) => unknown) => void;
type NbTab = BookTab;
type RelGroup = 'mgr' | 'pair' | 'co';
const TABS: [NbTab, string][] = BOOK_TABS.map((t) => [t, BOOK_UI.tabs[t]]);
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
  return (
    <span class={`nb-sk ${g === 'A' || g === 'S' || g === 'SS' || g === 'SSS' ? 'hi' : ''}`}>
      <span class="num">{points(v, R)}</span><b class="nb-sk-g" aria-label={`등급 ${g}`}>{g}</b>
      <span class="nb-sk-t"><span class="nb-sk-f" style={{ width: `${p}%` }} /></span>
    </span>
  );
}

/** 이미 판정된 유형만(대표 · 보조 · 성장). 판정 전이면 아무것도 안 그림. */
function TypeBadges({ c }: { c: MemberCardView }) {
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

const noop: Run = () => {};
/** 수첩 하나(DEC-153 N2): 홈 수첩 탭과 장면 속 ☰ 수첩이 같은 것. scene이 있으면(장면 속) 그 장면의 장이 각 탭 맨 앞이고 읽기만 한다. */
export function Notebook({ s, openWeek, load, run, goRoom, want, scene, start, openPost, backHome }: { openWeek?:()=>void;load?:(state:GameState)=>void; openPost?:(id:string)=>void;backHome?:()=>void; s: GameState; run?: Run; goRoom?: (id: string) => void; want?: { id: string; n: number; month?:boolean;work?:boolean } | null; scene?: SceneBook; start?: NbTab }) {
  const [pickedTab, setTab] = useState<NbTab>(start ?? ('task'));
  const [pick, setPick] = useState<string | null>(null); // 멤버 탭에서 펼친 멤버(밖에서 지목받을 수 있음: LINK 프로필 카드 → 프로필 보기)
  const [person, selectPerson] = useState('');
  const [utility, openUtility] = useState<'save' | 'settings' | null>(null);
  const active = s.members.some(m => m.id === person) ? person : '';
  useEffect(() => {
    if (scene) return;
    openUtility(null);
    selectPerson('');
    setTab(want?.month||want?.work?'task':want?.id ? 'member' : 'task');
    setPick(want?.id || null);
  }, [want?.n]);
  const relLocked = !featureOpen(s, 'social', R);
  const tab = pickedTab === 'rel' && relLocked ? 'member' : pickedTab;
  const ro = !!scene;
  useBack('note', scene ? undefined : utility ? () => openUtility(null) : active ? () => selectPerson('') : tab==='member' && pick ? ()=>setPick(null) : backHome);
  return (
    <section class={`notebook nb ${scene ? 'nb-in' : 'pane pane-note'}`}>
      {!scene && <>
        <header class="bk-title">
          {backHome && <button onClick={backHome} aria-label="수첩 닫기">‹</button>}
          <b>수첩</b>
          <select class="person-pick" aria-label="인물별 기록" value={active} onChange={e=>{selectPerson(e.currentTarget.value);openUtility(null);setPick(null);setTab('rec')}}>
            <option value="">전체 멤버</option>
            {s.members.map(m=><option value={m.id} key={m.id}>{m.name}</option>)}
          </select>
          <div class="nb-tools">
            {load && <button aria-pressed={utility==='save'} onClick={()=>openUtility(utility==='save'?null:'save')}>저장 관리</button>}
            <button aria-pressed={utility==='settings'} onClick={()=>openUtility(utility==='settings'?null:'settings')}>설정</button>
          </div>
        </header>
      </>}
      {utility ? <div class={utility === 'settings' ? 'nb-body nb-settings' : 'nb-body'} key={utility}>
        {utility==='save' && load ? <SaveBox s={s} load={load}/> : <ThemeSwitch showState/>}
      </div> : active ? <div class="nb-body" key={active}>
        <h2>{s.members.find(m=>m.id===active)?.name}의 기록</h2>
        <SharedScenes s={s} pair={active}/>
        <NoteList s={s} id={active}/>
        <MemberHistory s={s} id={active}/>
      </div> : <div class="nb-index">
      <nav class="nb-tabs" role="tablist" aria-label={BOOK_UI.aria}>
        {TABS.map(([t, label]) => (
          <button key={t} role="tab" aria-selected={tab === t} class={tab === t ? 'on' : ''} disabled={t === 'rel' && relLocked} onClick={() => setTab(t)}>
            {label}{t === 'rel' && relLocked && <TutorialLock day={unlockDay(s, 'social', R)} />}{t === 'rec' && <BadgeMark b={followBadge(s)} />}
          </button>
        ))}
      </nav>
      <div class="nb-body" key={tab==='member'?tab+pick:tab}>
        {!scene&&run&&(tab==="script"||tab==="rec"||tab==="task"&&!s.oneSong?.done)&&(s.oneSong?.done||availableSong(s,R))&&<OneSong s={s} run={run}/>}
        {tab === 'task' && <TaskTab key={want?.n} month={want?.month} work={want?.work} run={ro?undefined:run} openWeek={openWeek} s={s} scene={scene} open={openPost} pick={id=>{setPick(id);setTab('member')}}/>}
        {tab === 'member' && <MembersTab s={s} run={run ?? noop} ro={ro} goRoom={goRoom} pick={pick} setPick={setPick} lead={scene ? leadFirst(scene.people, scene.active) : []} />}
        {tab === 'rel' && <RelTab s={s} />}
        {tab === 'rec' && <RecordsTab s={s} openWeek={ro?undefined:openWeek} run={ro?undefined:run} open={scene?undefined:openPost} archive={<>{!scene&&<CareerTimeline s={s}/>}{s.annual?.read&&<details class="career-log"><summary>데뷔 1주년 결산</summary><YearRecap year={s.annual}/></details>}{s.reports?.filter(r=>r.closed).slice().reverse().map(rep=><details key={rep.day} class="career-log"><summary>{rep.month}달째 대표 보고</summary><MonthRecap rep={rep} archive/></details>)}</>}/>}
        {!scene&&run&&tab==='script'&&<SeriesDoor s={s} run={run}/>}
        {tab === 'script' && <ScriptTab s={s} scene={scene} />}
      </div>
      </div>}
    </section>
  );
}

// ── 멤버 ─────────────────────────────────────────
function MembersTab({ s, run, ro, goRoom, pick, setPick, lead }: { s: GameState; run: Run; ro?: boolean; goRoom?: (id: string) => void; pick: string | null; setPick: (id: string | null) => void; lead: import('./StoryBook').BookLeaf[] }) {
  const cards = memberCards(s, R);
  if (pick && s.members.some((m) => m.id === pick)) return <MemberPage s={s} id={pick} run={run} ro={ro} goRoom={goRoom} back={() => setPick(null)} />;
  if (!cards.length) return <>{lead.map((l) => <LeafCard key={l.key} leaf={l} />)}<p class="muted">아직 연습생이 없다.</p></>;
  return <>{lead.map(l=><LeafCard key={l.key} leaf={l}/>)}<MemberList s={s} pick={setPick}/></>;
}

export function MemberPage({ s, id, run, ro, back, goRoom }: { s: GameState; id: string; run: Run; ro?: boolean; back: () => void; goRoom?: (id: string) => void }) {
  const d = memberDetail(s, id, R, SKILL_GROUPS);


  if (!d) return null;
  const { card } = d;


  return (
    <article class="nb-detail" aria-label={`${card.name} 자세히`}>
      <div class="nb-dhead">
        <button class="nb-back" onClick={back}>{ro?"돌아가기":"멤버 목록"}</button>
      </div>
      <article class="bk-paper"><header><b>멤버 정보</b><small>{card.position}</small></header>
        <div class="bk-row"><FaceCrop id={id} size={58} round/><span><b>{card.name}</b><small>{noteViews(s,id).at(-1)?.text??d.observation??card.profileLine}</small></span></div>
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
        <ProfileBody s={s} id={id} run={run} ro={ro} talk={goRoom && !ro ? () => goRoom(id) : undefined} />
        <KnownLine s={s} id={id} />
      </details>
      <MemberHistory s={s} id={id} />
      <MemberLayers s={s} id={id} />
      {goRoom&&!ro&&<button class="bk-cta" onClick={()=>goRoom(id)}>{card.name} · 대화하기　›</button>}
    </article>
  );
}

function MemberHistory({ s, id }: { s: GameState; id: string }) {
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

function RelTab({ s }: { s: GameState }) {
  const [group, setGroup] = useState<RelGroup>('pair');
  const [sel, setSel] = useState<string | null>(null); // 쌍 키 · 멤버 id
  const [focus, setFocus] = useState<string | null>(null); // 지도에서 얼굴을 눌러 고른 멤버
  const [co, setCo] = useState(false); // 회사 칸 열림
  const sheetRef = useRef<HTMLDivElement>(null);
  const opened = sel !== null;
  useEffect(() => { if (opened) sheetRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); }, [group, sel]);
  if (!featureOpen(s, 'social', R)) return <p class="muted">{nbText('rel', 'locked')}</p>;
  const GROUPS: [RelGroup, string][] = [['mgr', '매니저'], ['pair', '멤버 조합'], ['co', '회사']];
  const members = s.members;
  const cells = pairCells(s, R);
  const cellOf = (a: string, b: string) => cells.find((c) => c.key === (a < b ? `${a}|${b}` : `${b}|${a}`));
  const detail: RelDetail | null = !sel ? null
    : group === 'pair' ? (() => { const [a, b] = sel.split('|'); return a && b ? pairDetail(s, a, b, R) : null; })()
    : group === 'mgr' ? managerDetail(s, sel, R)
    : companyDetail(s, sel, R);
  const pickGroup = (g: RelGroup) => { setGroup(g); setSel(null); };
  const openEdge = (e: MapEdge) => { setGroup(e.group); setSel(e.sel); };
  const map = relMapView(s, R);
  const list = (
    <>
      <div class="nb-seg" role="tablist" aria-label="관계 묶음">
        {GROUPS.map(([g, label]) => <button key={g} role="tab" aria-selected={group === g} class={group === g ? 'on' : ''} onClick={() => pickGroup(g)}>{label}</button>)}
      </div>
      <p class="hint nb-hint">{nbText('rel', 'hint')}</p>
      {group === 'pair' && (
        <>
          {/* 넓은 화면: 5×5 위 삼각 */}
          <table class="nb-grid" aria-label="멤버 조합">
            <thead><tr><th scope="col" aria-hidden="true" />{members.slice(1).map((m) => <th key={m.id} scope="col">{m.name}</th>)}</tr></thead>
            <tbody>
              {members.slice(0, -1).map((a, i) => (
                <tr key={a.id}>
                  <th scope="row">{a.name}</th>
                  {members.slice(1).map((b, j) => {
                    if (j + 1 <= i) return <td key={b.id} class="nb-skip" aria-hidden="true" />;
                    const c = cellOf(a.id, b.id);
                    const k = c?.key ?? '';
                    return (
                      <td key={b.id}>
                        <button class={`nb-cell ${sel === k ? 'on' : ''}`} aria-label={`${a.name} ${b.name}`} aria-pressed={sel === k} onClick={() => setSel(k)}>
                          <span>{c?.label ?? '—'}</span>
                          {c && c.tags.length > 0 && <span class="nb-dot">{c.tags.map((t) => t.text).join(' · ')}</span>}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {/* 좁은 화면: 10쌍 줄 */}
          <ul class="nb-pairs">
            {cells.map((c) => (
              <li key={c.key}>
                <button class={`nb-row ${sel === c.key ? 'on' : ''}`} aria-pressed={sel === c.key} onClick={() => setSel(c.key)}>
                  <span class="nb-rname">{c.a} · {c.b}</span>
                  <span class="nb-rlabel">{c.label ?? '—'}</span>
                  {c.tags.length > 0 && <span class="small muted nb-rtags">{c.tags.map((t) => `${t.from && t.to ? `${t.from} → ${t.to} ` : ''}${t.text}`).join(' · ')}</span>}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {group === 'mgr' && (
        <ul class="nb-pairs nb-show">
          {managerRows(s).map((r) => (
            <li key={r.id}>
              <button class={`nb-row ${sel === r.id ? 'on' : ''}`} aria-pressed={sel === r.id} onClick={() => setSel(r.id)}>
                <span class="nb-rname">{r.name} → 매니저</span>
                <span class="nb-rlabel">{r.label ?? '—'}</span>
                {r.tags.length > 0 && <span class="small muted nb-rtags"><Tags tags={r.tags} /></span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {group === 'co' && (
        <ul class="nb-pairs nb-show">
          {companyRows(s, R).map((r) => (
            <li key={r.id}>
              <button class={`nb-row ${sel === r.id ? 'on' : ''}`} aria-pressed={sel === r.id} onClick={() => setSel(r.id)}>
                <span class="nb-rname">{r.name} → 회사</span>
                <span class="nb-rlabel">{r.label ?? '—'}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
  return (
    <>
      <RelMap map={map} focus={focus} setFocus={setFocus} co={co} setCo={(v) => { setCo(v); if (v) { setGroup('co'); setSel(null); } }} onEdge={openEdge} s={s} />
      {!co && <DuoBook s={s} focus={focus}/> }
      {co && (
        <section class="nb-copanel" aria-label={RELMAP_TEXT.companyHead}>
          <h3>{RELMAP_TEXT.companyHead}</h3>
          <ul class="nb-pairs nb-show">
            {companyRows(s, R).map((r) => (
              <li key={r.id}>
                <button class={`nb-row ${group === 'co' && sel === r.id ? 'on' : ''}`} aria-pressed={group === 'co' && sel === r.id} onClick={() => { setGroup('co'); setSel(r.id); }}>
                  <span class="nb-rname">{r.name} → 회사</span>
                  <span class="nb-rlabel">{r.label ?? '—'}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div ref={sheetRef}>{detail && <RelBox s={s} pair={group==='pair'?sel:null} d={detail} onClose={() => setSel(null)} />}</div>
      <details class="nb-maplist">
        <summary>{RELMAP_TEXT.listOpen}</summary>
        {list}
      </details>
    </>
  );
}

// ── 관계 지도(U7, DEC-150) ─────────────────────────
const ARROW_MARK = { up: '↑', down: '↓' } as const;
const arrowText = (a: 'up' | 'down' | null) => (a === 'up' ? RELMAP_TEXT.arrowUp : a === 'down' ? RELMAP_TEXT.arrowDown : '');

function MapFace({ n, on, dim, onPick }: { n: MapNode; on: boolean; dim: boolean; onPick: () => void }) {
  return (
    <div class={`nb-node ${on ? 'on' : ''} ${dim ? 'dim' : ''}`} style={{ left: `${n.x}%`, top: `${n.y}%`, '--mc': n.color }}>
      <button class="nb-face" aria-pressed={on} aria-label={`${n.name} ${RELMAP_TEXT.linesOf!.replace('{name}', n.name)}`} onClick={onPick}>
        <span class="roster-pixel-frame nb-px" style={{ '--face-backdrop': `linear-gradient(180deg, color-mix(in srgb, ${n.color} 62%, white), ${n.color})` } as never}><RosterPixel id={n.id} kind="portrait" fallback={<MemberFace id={n.id} size={44} />} /></span>
        <span class="nb-fname">{n.name}</span>
      </button>
      {n.nums.length > 0 && (
        <span class={`nb-nums ${n.numSide}`} aria-hidden="true">
          {n.nums.map((x) => <span key={x.key} class="nb-num" data-rel={x.key}>{x.label} <b class="num">{x.value}</b></span>)}
        </span>
      )}
    </div>
  );
}

function RelMap({ map, focus, setFocus, co, setCo, onEdge, s }: {
  map: RelMapView; focus: string | null; setFocus: (id: string | null) => void; co: boolean; setCo: (v: boolean) => void; onEdge: (e: MapEdge) => void; s: GameState;
}) {
  const edgeOn = (e: MapEdge) => !focus || e.members.includes(focus);
  const focused = focus ? map.nodes.find((n) => n.id === focus) : null;
  const mine = focus ? map.edges.filter((e) => e.members.includes(focus)) : [];
  return (
    <section class="nb-map" aria-label={RELMAP_TEXT.mapLabel}>
      <p class="hint nb-hint">{RELMAP_TEXT.mapHint}</p>
      <div class="nb-mapbox">
        <svg class="nb-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {map.edges.map((e) => (
            <path key={e.id} class={`nb-edge ${e.kind} ${edgeOn(e) ? '' : 'dim'}`} d={e.d} fill="none" stroke={e.style.color} stroke-width={e.style.width} stroke-dasharray={e.style.dash || undefined} stroke-linecap="round" />
          ))}
        </svg>
        <svg class="nb-hits" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {map.edges.map((e) => (
            <path key={e.id} class="nb-hit" d={e.d} data-edge={e.id} onClick={() => onEdge(e)} />
          ))}
        </svg>
        {map.edges.filter((e) => e.chip).map((e) => (
          <span key={e.id} class={`nb-mchip ${e.arrow ?? ''} ${edgeOn(e) ? '' : 'dim'}`} style={{ left: `${e.chip!.x}%`, top: `${e.chip!.y}%`, '--lc': e.style.color }} data-edge={e.id}>
            {e.stage}{e.arrow && <b class="nb-arrow" aria-label={arrowText(e.arrow)}>{ARROW_MARK[e.arrow]}</b>}
          </span>
        ))}
        <div class="nb-node nb-me" style={{ left: `${map.center.x}%`, top: `${map.center.y}%` }} aria-hidden="true"><span>{RELMAP_TEXT.managerNode}</span></div>
        {map.nodes.map((n) => <MapFace key={n.id} n={n} on={focus === n.id} dim={!!focus && focus !== n.id} onPick={() => setFocus(focus === n.id ? null : n.id)} />)}
        <button class={`nb-ceo ${co ? 'on' : ''}`} aria-pressed={co} onClick={() => setCo(!co)}>
          {npcHas('ceo') ? <NpcFace who="ceo" size={28} /> : <FacePh label="대" size={28} round />}
          <span>{RELMAP_TEXT.companyNode}</span>
        </button>
      </div>
      {focused && (
        <div class="nb-focus" role="group" aria-label={RELMAP_TEXT.linesOf!.replace('{name}', focused.name)}>
          <b>{RELMAP_TEXT.linesOf!.replace('{name}', focused.name)}</b>
          <ul class="nb-pairs nb-show">
            {mine.map((e) => (
              <li key={e.id}>
                <button class="nb-row" onClick={() => onEdge(e)}>
                  <span class="nb-rname">{e.members.length === 1 ? '매니저' : s.members.find((m) => m.id === e.members.find((x) => x !== focus))?.name}</span>
                  <span class="nb-rlabel">{e.stage ?? RELMAP_TEXT.noStage}{e.arrow && <b class={`nb-arrow ${e.arrow}`}> {ARROW_MARK[e.arrow]}</b>}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}


function RelBox({ d, onClose,s,pair }: { s:GameState;pair:string|null; d: RelDetail; onClose: () => void }) {
  return (
    <div class="nb-relbox" role="region" aria-label={`${d.title} 자세히`}>
      <div class="nb-relhead"><b>{d.title}</b><button class="ghost nb-x" onClick={onClose}>닫기</button></div>
      <div class="nb-chips">
        {d.label ? <span class="chip">{d.label}</span> : <span class="muted small">{nbText('rel', 'noLabel')}</span>}
        <Tags tags={d.tags} />
      </div>
      <p class="nb-line">{d.oneLiner ?? <span class="muted small">{nbText('rel', 'noLine')}</span>}</p>
      {pair&&<div class="bk-pair">{pair.split('|').map(id=><span key={id}><FaceCrop id={id} size={54} round/>{s.members.find(m=>m.id===id)?.name}</span>)}</div>}
      <h3>있었던 일</h3>
      {d.causes.length === 0 ? <p class="muted small">{nbText('rel', 'noCause')}</p> : (
        <ul class="nb-list small">
          {d.causes.map((c, i) => <li key={i}><span class="muted">{dayText(c.day)}</span> {c.from} → {c.to} · {c.text} <span class={`chip nb-st ${c.status === '미해결' ? 'open' : ''}`}>{c.status}</span></li>)}
        </ul>
      )}
      {pair&&<SharedScenes key={pair} s={s} pair={pair}/>}
    </div>
  );
}

// ── 기록 ─────────────────────────────────────────
const TOP_CHIPS = 2;
/** 일정 하나의 바뀐 값: 멤버 줄 × 칩. 처음엔 멤버마다 가장 큰 변화 2개만, 「모두 보기」로 전부(U6). 내려간 값은 빨강 − */
function RecChips({ r, all, toggle }: { r: RecordRow; all: boolean; toggle: () => void }) {
  const more = r.groups.some((g) => g.chips.length > TOP_CHIPS);
  return (
    <div class="nb-chg-rows" data-rec-chips={r.key}>
      {r.groups.map((g, gi) => {
        const keep = new Set([...g.chips.keys()].sort((a, b) => g.chips[b]!.mag - g.chips[a]!.mag || a - b).slice(0, TOP_CHIPS));
        return (
          <div key={gi} class="nb-chg-row">
            {g.who && <b class="nb-chg-who">{g.who}</b>}
            <span class="nb-chips">
              {g.chips.map((c, ci) => (all || keep.has(ci)) && <span key={ci} class={`nb-chip ${c.neg ? 'neg' : ''}`}>{c.text}</span>)}
            </span>
          </div>
        );
      })}
      {more && <button type="button" class="nb-chg-more" aria-expanded={all} onClick={toggle}>{nbText('records', all ? 'less' : 'more')}</button>}
    </div>
  );
}
type RecFilter = 'all' | 'open' | 'done' | 'keywords' | 'scraps' | 'archive';
function RecordsTab({ s,run,openWeek,archive,open }: { archive:import("preact").ComponentChildren;open?:(id:string)=>void; s: GameState;run?:Run;openWeek?:()=>void }) {
  const [f, setF] = useState<RecFilter>('open');
  const [openAll, setOpenAll] = useState<Set<string>>(new Set()); // 칩을 모두 펼친 기록(U6)
  const toggle = (k: string) => setOpenAll((o) => { const n = new Set(o); if (!n.delete(k)) n.add(k); return n; });
  const all = recordRows(s);
  const rows = all.filter((r) => f === 'all' || r.state === f);
  const due=dueToday(s,R);
  const FILTERS: [RecFilter,string,number?][] = [
    ['open','미해결',due.length+all.filter(r=>r.state==='open').length],
    ['done','해결',all.filter(r=>r.state==='done').length],
    ['keywords','키워드',knownSources(s).length],
    ['scraps','스크랩',scraps(s).length+(s.feed?.buzzNotes?.length??0)],
    ['all','전체 기록'],['archive','우리의 2년']
  ];
  return (
    <div class="rec-desk">
      <div class="nb-seg" role="tablist" aria-label="기록 거르기">
        {FILTERS.map(([k,label,count])=><button key={k} role="tab" aria-label={label} aria-selected={f===k} class={f===k?'on':''} onClick={()=>setF(k)}>{label}<span>{count}</span></button>)}
      </div>
      <div class="rec-page" key={f}>
      {f==='archive'&&archive}
      {(f==='keywords'||f==='scraps')&&<Sources s={s} openWeek={openWeek} run={run} all only={f}/>}
      {(f==='all'||f==='open')&&due.map(x=><button key={x.id} class="rec-due" disabled={!open} onClick={()=>open?.(x.id)}>{x.title}<small>오늘 마감　·　{x.id.startsWith('rv:')?'PULSE':'POST'} ›</small></button>)}
      {(f==='open'||f==='done'||f==='all')&&<>
      {rows.length === 0 ? (f==='open'||f==='all')&&due.length?null:<p class="muted">{f==='open'?'지금 처리할 일이 없어요.':nbText('records', 'empty')}</p> : (
        <ul class="nb-recs">
          {rows.map((r,i) => (
            <li key={r.key} class={`nb-rec ${r.kind}`}>
              {rows[i-1]?.day!==r.day&&<h3><em>{padDay(r.day)}</em>　{r.day===s.day?'오늘':r.day===s.day-1?'어제':''}</h3>}
              <div class="nb-rhead">
                <span class="muted small">{String(Math.floor(r.minute/60)).padStart(2,'0')}:{String(r.minute%60).padStart(2,'0')}</span>
                <b>{r.title}</b>
                {r.grade && <span class="chip">{r.grade}</span>}
                {r.state !== 'none' && <span class={`chip nb-st ${r.state}`}>{STATE_TEXT[r.state]}</span>}
              </div>
              {r.who && <div class="small muted">{r.who}</div>}
              {r.groups.length > 0 && <RecChips r={r} all={openAll.has(r.key)} toggle={() => toggle(r.key)} />}
              {r.notes.map((n, i) => <div key={i} class="small">{n}</div>)}
            </li>
          ))}
        </ul>
      )}
      {f==='all'&&<><HeardNotes s={s} /><FeedNotes s={s} /></>}</>}
      </div>
    </div>
  );
}
