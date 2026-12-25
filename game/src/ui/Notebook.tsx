import {DuoBook} from './Duo';
import {Sources,SharedScenes,padDay} from './BookPages';
import {FaceCrop} from './DayParts';
import {noteViews} from '../core/notes';
import { points } from '../core/points';
import { CHAT, profileOf } from '../core/chat';
// 멤버 상세 · 관계 · 기록 조각(수첩 ui/desk/Desk.tsx와 TEAM이 같이 씀). 엔진 상태를 읽어 그리기만 한다(값은 notebook-view.ts).
// 숨김 값(관계 숫자 · 기질 · 화법 · 포텐)은 쓰지 않음. 선물은 Profile.tsx 그대로.
import { useEffect, useRef, useState } from 'preact/hooks';
import { SKILL_GROUPS, type GameState } from '../core/model';
import { skillGrade } from '../core/grade';
import { featureOpen } from '../core/opening';
import { R } from '../game';
import { MemberLayers } from './Activity';
import { HeardNotes } from './Chat';
import { MemberFace } from './Face';
import { FeedNotes } from './Feed';
import { NpcFace, npcHas } from './Npc';
import { FacePh } from './DayParts';
import { RosterPixel } from './RosterPixel';
import { KnownLine, ProfileBody } from './Profile';
import {
  RELMAP_TEXT, companyDetail, companyRows, managerDetail, managerRows, memberDetail, memberRel, nbText, pairCells, pairDetail, recordRows, relMapView,
  type MapEdge, type MapNode, type MemberCardView, type RecState, type RecordRow, type RelDetail, type RelMapView,
} from './notebook-view';
import {dueToday,knownSources} from '../core/book-pages';
import {scraps} from './pulse/Stories';
import { NoteList } from './NotebookBook';
import desk from '../../data/desk.json';
import './notebook.css';

type Run = (f: (s: GameState) => unknown) => void;
export type RelGroup = 'mgr' | 'pair' | 'co';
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
    <span class={`nb-sk ${g === 'A' || g === 'S' || g === 'SS' || g === 'SSS' ? 'hi' : ''}`} data-grade={g}>
      <span class="num">{points(v, R)}</span><b class="nb-sk-g g-letter" data-grade={g} aria-label={`등급 ${g}`}>{g}</b>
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
      <StatusPast s={s} id={id} />
      <MemberHistory s={s} id={id} />
      <MemberLayers s={s} id={id} />
      {goRoom&&!ro&&<button class="bk-cta" onClick={()=>goRoom(id)}>{card.name} · 대화하기　›</button>}
    </article>
  );
}

/** 지난 상태 메시지 넘겨 보기(DEC-242: LINK 프로필 카드에서 옮김). 맨 앞 기록이 지금 상태와 같으면 뺌. */
function StatusPast({ s, id }: { s: GameState; id: string }) {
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

export function RelTab({ s }: { s: GameState }) {
  const [group, setGroup] = useState<RelGroup>('pair');
  const [sel, setSel] = useState<string | null>(null); // 쌍 키 · 멤버 id(비면 고른 멤버와 나)
  const [who, setWho] = useState<string | null>(null); // 지도에서 얼굴을 눌러 고른 멤버
  const [co, setCo] = useState(false); // 회사 칸 열림
  const sheetRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (sheetRef.current) sheetRef.current.scrollTop = 0; }, [group, sel, who, co]);
  if (!featureOpen(s, 'social', R)) return <p class="muted">{nbText('rel', 'locked')}</p>;
  const me = s.members.find((m) => m.id === who) ?? s.members[0];
  const detail: RelDetail | null = !sel ? null
    : group === 'pair' ? (() => { const [a, b] = sel.split('|'); return a && b ? pairDetail(s, a, b, R) : null; })()
    : group === 'mgr' ? managerDetail(s, sel, R)
    : companyDetail(s, sel, R);
  const pickGroup = (g: RelGroup) => { setGroup(g); setSel(null); };
  const openEdge = (e: MapEdge) => {
    setCo(false);
    if (e.group === 'mgr') { setWho(e.sel); setSel(null); } else { setGroup(e.group); setSel(e.sel); }
  };
  const map = relMapView(s, R);
  const mine = me && managerDetail(s, me.id, R);
  const bars = me && memberRel(s, me.id);
  const pairs = me ? pairCells(s, R).filter((c) => c.key.split('|').includes(me.id)) : [];
  return (
    <div class="nb-two nb-relbook">
      <div class="nb-col">
        <RelMap map={map} focus={co ? null : me?.id ?? null} setFocus={(id) => { if (id) setWho(id); setSel(null); setCo(false); }} co={co} setCo={(v) => { setCo(v); if (v) { setGroup('co'); setSel(null); } }} onEdge={openEdge} s={s} />
      </div>
      <div class="nb-col" ref={sheetRef}>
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
        {detail && <RelBox s={s} pair={group === 'pair' ? sel : null} d={detail} onClose={() => setSel(null)} />}
        {!co && !detail && me && mine && <>
          <h2 class="nb-relt">{josa(desk.book.relMine.replace('{name}', me.name))}</h2>
          <p class="nb-rellabel">{mine.label ?? <span class="muted">{nbText('rel', 'noLabel')}</span>} <Tags tags={mine.tags} /></p>
          {bars && <ul class="nb-rbars" aria-label={bars.head}>
            {bars.bars.map((b) => (
              <li key={b.key} class={`nb-rb ${b.openLower ? 'guard' : ''}`} data-rel={b.key}>
                <span class="nb-rb-l">{b.label}</span><b class="nb-rb-v num">{b.value}</b>
                <span class="nb-rb-t" role="img" aria-label={`${b.label} ${b.value} / 100`}><span class="nb-rb-f" style={{ width: `${b.pct}%` }} /></span>
              </li>
            ))}
          </ul>}
          {bars && <p class="muted small">{bars.guardLegend}</p>}
          {bars && <p class="small"><span class="muted">{bars.recentHead}</span> {bars.recent}</p>}
          <ul class="nb-pairs nb-show">
            {pairs.map((c) => {
              const other = c.key.split('|').find((id) => id !== me.id);
              return <li key={c.key}>
                <button class="nb-row" onClick={() => { setGroup('pair'); setSel(c.key); }}>
                  <span class="nb-rname">{josa(desk.book.relPair.replace('{A}', me.name).replace('{B}', s.members.find((m) => m.id === other)?.name ?? ''))}</span>
                  <span class="nb-rlabel">{c.label ?? '—'}</span>
                </button>
              </li>;
            })}
          </ul>
          <p class="nb-line">{mine.oneLiner ?? <span class="muted small">{nbText('rel', 'noLine')}</span>}</p>
          <h3>있었던 일</h3>
          <Causes causes={mine.causes} />
          <DuoBook s={s} focus={me.id} />
          <SharedScenes key={me.id} s={s} pair={me.id} />
        </>}
        <details class="nb-maplist">
          <summary>{RELMAP_TEXT.listOpen}</summary>
          <RelList s={s} group={group} sel={sel} pickGroup={pickGroup} setSel={(k) => { setCo(false); setSel(k); }} />
        </details>
      </div>
    </div>
  );
}

const josa = (t: string) => t.replace(/([가-힣])와\(과\)/g, (_, c: string) => c + ((c.charCodeAt(0) - 0xac00) % 28 ? '과' : '와'));

function Causes({ causes }: { causes: RelDetail['causes'] }) {
  return causes.length === 0 ? <p class="muted small">{nbText('rel', 'noCause')}</p> : (
    <ul class="nb-list small">
      {causes.map((c, i) => <li key={i}><span class="muted">{dayText(c.day)}</span> {c.from} → {c.to} · {c.text} <span class={`chip nb-st ${c.status === '미해결' ? 'open' : ''}`}>{c.status}</span></li>)}
    </ul>
  );
}

/** 관계를 목록으로 보기(매니저 · 멤버 조합 · 회사). 장면 속 수첩과 TEAM 「관계」의 목록이 같이 씀 */
export function RelList({ s, group, sel, pickGroup, setSel }: { s: GameState; group: RelGroup; sel: string | null; pickGroup: (g: RelGroup) => void; setSel: (k: string) => void }) {
  const GROUPS: [RelGroup, string][] = [['mgr', '매니저'], ['pair', '멤버 조합'], ['co', '회사']];
  const members = s.members;
  const cells = pairCells(s, R);
  const cellOf = (a: string, b: string) => cells.find((c) => c.key === (a < b ? `${a}|${b}` : `${b}|${a}`));
  return (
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


export function RelBox({ d, onClose,s,pair }: { s:GameState;pair:string|null; d: RelDetail; onClose: () => void }) {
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
      <Causes causes={d.causes} />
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
export function RecordsTab({ s,run,openWeek,archive,open }: { archive:import("preact").ComponentChildren;open?:(id:string)=>void; s: GameState;run?:Run;openWeek?:()=>void }) {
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
      {rows.length === 0 ? (f==='open'||f==='all')&&due.length?null:<p class="muted">{f==='open'?'지금 처리할 일이 없어요.':nbText('records', f==='done'?'doneEmpty':'empty')}</p> : (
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
