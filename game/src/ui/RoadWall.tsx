// TEAM 「지나온 길」 사진 벽(DEC-249): 본 장면이 오래된 것부터 옆으로 이어지고, 누르면 그 자리에서 커진다.
// 옛 「기록」 · 「장면 목록」 창의 것은 그 주 사진 옆의 한 줄, 또는 벽 끝의 조용한 칸으로 옮겼다. 못 본 장면은 만들지 않는다.
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { GameState } from '../core/model';
import { R } from '../game';
import { todayGoal, evalClock } from '../core/today';
import { isDebuted } from '../core/notebook';
import { tutScene, tutView } from '../core/tutscene';
import { SKILL_LABEL } from '../core/labels';
import { seriesLines, libraryFor } from '../core/series';
import { targets, markReference, sameAir } from '../core/ending';
import { sourceName } from '../core/buzzNotes';
import { available } from '../core/studio';
import { TutScene } from './TutScene';
import { TakeReplay } from './MemberTakes';
import { gradeOfScore } from '../core/grade';
import { taskDef } from '../core/tasks';
import { Grade } from './pixel';
import { StoryReader } from './Series';
import { OneSong } from './OneSong';
import { YearRecap } from './CareerHistory';
import { ReportWall } from './ReportWall';
import { PostViewer } from './pulse/PhotoViewers';
import { BuzzClip } from './PublicMotion';
import { BadgeMark } from './BadgeMark';
import { followBadge } from './badges';
import { portraitUrl } from './Face';
import { useBack } from './navigation';
import { scenePlace } from './chapter';
import { TEAM, fill, weekRises, type TeamNav } from './team-view';
import { layoutWall, artPosition, isWide, isFew, wallArt } from './road-wall-view';
import { wallTiles, weekLeftovers, leftoversFor, openItems, freshStories, storyText, weekOf, type Tile, type Leftovers, type LeftKind } from './road-wall-items';
import { noRoad } from './empty-state';
import { EmptyPreview } from './EmptyPreview';
import { RecordBoard } from './RecordShop';
import { openConcertDesk } from './big/concert-nav';
import { setReturn } from './return-nav';
import './road-wall.css';
import { isScene } from './scene-focus';

type Run = (f: (s: GameState) => unknown) => void;
type Props = { s: GameState; run: Run; nav: TeamNav; openWeek: () => void; openPost?: (id: string) => void; home: () => void };
const T = TEAM.road;
const WD = ['월', '화', '수', '목', '금', '토', '일'];
const dateText = (day: number) => fill(T.week, { n: weekOf(day) }) + ' ' + WD[day % 7] + '요일';
const u = (n: number) => `calc(${n} * var(--u))`;
const FRESH = 'fresh', TODO = 'todo';
const gradeOf = (v: number) => gradeOfScore(v, R.notebook.skillGrade);

export function RoadWall({ s, run, nav, openWeek, openPost, home }: Props) {
  const scroll = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const takes = Object.values(s.firstTakes ?? {}).reduce((n, b) => n + (b.practice ? 1 : 0) + b.promotions.length + (b.later?.length ?? 0), 0);
  const tiles = useMemo(() => wallTiles(s), [takes, s.book?.seen.length, s.day, s.phase, Object.keys(s.weekendStories ?? {}).length, s.series, s.annual?.read, s.oneSong?.done, s.finale?.photo, s.reports?.length]);
  const [open, setOpen] = useState<string | null>(null);
  const [finding, find] = useState<string | null>(null);
  const [records, showRecords] = useState(false); // DEC-240 컬렉션(레코드 판)
  const from = useRef<DOMRect | null>(null);
  const g = todayGoal(s, R);
  const clock = evalClock(s, R, g);
  const debuted = isDebuted(s);
  const next = !debuted || !g.done;
  const todo = openItems(s);
  const fresh = freshStories(s);
  const q = finding?.trim().toLowerCase() ?? '';

  const shown = useMemo(() => {
    if (!q) return tiles;
    const lib = libraryFor(s);
    return tiles.flatMap((t): Tile[] => {
      if (t.kind === 'story') return t.ids.flatMap((id): Tile[] => {
        const e = lib.find((x) => x.id === id);
        return e && storyText(s, e).includes(q) ? [{ ...t, key: t.key + ':' + id, ids: [id], title: e.title }] : [];
      });
      const text = t.kind === 'scene' ? [t.title, ...t.group.scenes.flatMap((c) => [c.title, c.place])].join(' ') : t.title;
      return text.toLowerCase().includes(q) ? [t] : [];
    });
  }, [tiles, q]);
  const columns = layoutWall(shown);
  // 처음엔 최근(맨 끝). 돌아올 때는 TEAM이 읽던 자리를 되돌림
  useLayoutEffect(() => { const el = scroll.current; if (el) el.scrollLeft = el.scrollWidth; }, [tiles.length, q]);
  useLayoutEffect(() => {
    const el = scroll.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { el.scrollLeft += e.deltaY; e.preventDefault(); } };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [tiles.length > 0]);

  const show = (key: string, el: Element) => { from.current = el.getBoundingClientRect(); setOpen(key); };
  const spans = tiles.length ? tiles : [{ from: weekOf(s.day), to: weekOf(s.day) }];
  // 사진이 하나도 없을 때 기록이 갈 곳
  const lone = !tiles.length && Object.values(weekLeftovers(s)).some((x) => x.length);
  // 벽에 올릴 사진이 없을 때는 빈 화면(DEC-233). 남은 일 · 새 이야기가 있으면 머리 줄에서 감
  const bare = !tiles.length && noRoad(s);
  const tail = !bare && !q && (next || todo.n > 0 || fresh.length > 0 || lone);
  const tile = shown.find((t) => t.key === open) ?? tiles.find((t) => t.key === open);

  return (
    <div class={'rw' + (open ? ' rw-dim' : '')} ref={root}>
      {bare ? <EmptyPreview kind="road" go={home} /> : <div class={'rw-scroll' + (isFew(shown.length) ? ' rw-few' : '')} ref={scroll} data-scroll="path" tabIndex={0} inert={!!open}
        onKeyDown={(e) => {
          const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
          if (d) { e.preventDefault(); scroll.current!.scrollBy({ left: d * 240 }); }
        }}>
        {columns.map((c) => <div key={shown[c.cells[0]!.i]!.key} class="rw-col" style={{ '--w': u(c.w), '--g': c.w } as never}>
          {c.cells.map(({ i, h }) => {
            const t = shown[i]!;
            const first = i === 0 || shown[i - 1]!.from !== t.from;
            return <button key={t.key} class={'rw-tile' + (t.image ? '' : ' rw-text')} style={{ flexGrow: h }}
              data-road={t.kind === 'scene' ? t.group.scenes[0]!.id : t.key} data-kind={t.kind} data-scenes={t.kind === 'scene' ? t.group.scenes.length : undefined}
              aria-label={dateText(t.day) + ' ' + t.title} onClick={(e) => show(t.key, e.currentTarget)}>
              {t.image ? <img src={portraitUrl(wallArt(t.image, shown.length))} alt="" loading="lazy" draggable={false} style={{ objectPosition: artPosition(t.image, c.w / h) }} />
                : <>{t.cover && <img class="rw-cover" src={portraitUrl(t.cover)} alt="" loading="lazy" draggable={false} />}<span class="rw-label">{t.title}</span></>}
              {first && <em class="rw-week">{fill(T.week, { n: t.from })}</em>}
            </button>;
          })}
        </div>)}
        {tail && <div class="rw-col rw-tail">
          {fresh.length > 0 && <button class="rw-tile rw-text" data-road={FRESH} onClick={(e) => show(FRESH, e.currentTarget)}>
            <span class="rw-label">{fill(T.storyNew, { n: fresh.length })}</span></button>}
          {(todo.n > 0 || lone) && <button class="rw-tile rw-text" data-road={TODO} data-team-todo onClick={(e) => show(TODO, e.currentTarget)}>
            <span class="rw-label">{todo.n > 0 ? fill(T.todo, { n: todo.n }) : T.kinds.record}<BadgeMark b={followBadge(s)} /></span></button>}
          {next && <div class="rw-tile rw-text rw-next" data-road-next>
            <span class="rw-label"><small>{T.nextGoal}</small>{!debuted && g.name.includes('데뷔') ? T.nextDebut : g.name}
              <b>{clock.skillLeft > 0 ? fill(T.days, { n: clock.skillLeft }) : TEAM.members.today}</b></span>
          </div>}
        </div>}
      </div>}
      {!bare && !tiles.length && <p class="rw-empty">{T.empty}</p>}
      {q && !shown.length && <p class="rw-empty">{T.findNone}</p>}
      {records && <RecordBoard s={s} run={run} close={() => showRecords(false)}
        prepare={() => { setReturn('concert', () => showRecords(true)); showRecords(false); openConcertDesk(); }} />}
      {!open && <div class="rw-head">
        {!bare && <h2>{fill(T.head, { name: s.group.name || s.company.name, n: weekOf(s.day) })}</h2>}
        <button data-team-works onClick={() => showRecords(true)}>{T.works}</button>
        {!bare && <button data-team-find aria-expanded={finding !== null} onClick={() => find(finding === null ? '' : null)}>{T.find}</button>}
        {bare && fresh.length > 0 && <button data-road={FRESH} onClick={(e) => show(FRESH, e.currentTarget)}>{fill(T.storyNew, { n: fresh.length })}</button>}
        {bare && (todo.n > 0 || lone) && <button data-road={TODO} data-team-todo onClick={(e) => show(TODO, e.currentTarget)}>{todo.n > 0 ? fill(T.todo, { n: todo.n }) : T.kinds.record}<BadgeMark b={followBadge(s)} /></button>}
        {finding !== null && <input type="search" aria-label={T.find} placeholder={T.findHint} value={finding} autoFocus onInput={(e) => find(e.currentTarget.value)} />}
      </div>}
      {open && <Big key={open} s={s} run={run} openWeek={openWeek} openPost={openPost} root={root} from={from.current}
        id={open} tile={tile} spans={spans} close={() => setOpen(null)} />}
    </div>
  );
}

type BigProps = Omit<Props, 'nav' | 'home'> & {
  id: string; tile?: Tile; spans: { from: number; to: number }[]; close: () => void;
  root: { current: HTMLDivElement | null }; from: DOMRect | null;
};

/** 한 장 크게. 벽 위에 어둡게 덮고, 누른 칸이 제자리에서 커진다. */
function Big({ s, run, openWeek, openPost, id, tile, spans, close, root, from }: BigProps) {
  const scenes = tile?.kind === 'scene' ? tile.group.scenes : [];
  const lib = libraryFor(s);
  // 새 이야기는 읽으면 목록에서 빠지므로 연 순간의 목록을 그대로 넘김
  const [freshIds] = useState(() => (id === FRESH ? freshStories(s).map((e) => e.id) : []));
  const ids = tile?.kind === 'story' ? tile.ids : freshIds;
  const stories = ids.flatMap((x) => lib.find((e) => e.id === x) ?? []);
  const [at, move] = useState(() => Math.max(0, scenes.findIndex((c) => c.image === tile?.image)));
  const [sheet, setSheet] = useState<LeftKind | null>(null);
  const [replay, setReplay] = useState<string | null>(null);
  const [reading, read] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const art = useRef<HTMLDivElement>(null);
  const swipe = useRef<number | null>(null);
  useBack('me', () => (take ? setTake(false) : sheet ? setSheet(null) : close()), 2);
  useLayoutEffect(() => {
    root.current?.querySelector<HTMLElement>('.rw-back, .rw-sheet button')?.focus();
    const el = art.current;
    if (!el || !from || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const to = el.getBoundingClientRect();
    if (!to.width) return;
    el.animate([{ transformOrigin: '0 0', transform: `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width},${from.height / to.height})` },
      { transformOrigin: '0 0', transform: 'none' }], { duration: 350, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }, []);

  const todo = id === TODO ? openItems(s) : null;
  const left: Leftovers | null = tile ? leftoversFor(weekLeftovers(s), tile, spans) : todo ? weekLeftovers(s) : null;
  const kinds = left ? (Object.keys(left) as LeftKind[]).filter((k) => left[k].length) : [];
  const ups = tile?.kind === 'rise' ? tile.list : [];
  const count = Math.max(scenes.length, stories.length, ups.length);
  const i = Math.min(at, Math.max(0, count - 1));
  const step = (d: number) => move(Math.max(0, Math.min(count - 1, i + d)));
  const card = scenes[i];
  const story = stories[i];
  const rise = ups[i];
  const riser = tile?.kind === 'rise' ? s.members.find((m) => m.id === tile.member) : undefined;
  const [take, setTake] = useState(false);
  const sc = card ? tutScene(card.id) : undefined;
  const view = sc ? tutView(s, R, sc) : undefined;
  const said = view?.choice?.options.find((o) => o.id === view.choice?.picked)?.label;
  const image = card?.image ?? tile?.image ?? (tile?.kind === 'practice' || tile?.kind === 'rise' ? tile.cover : undefined);
  const rises = card ? weekRises(s, card.week) : [];
  const again = replay ? tutScene(replay) : undefined;
  const original = (k: LeftKind) => <Original s={s} run={run} openWeek={openWeek} kind={k} all={left!} photo={setPhoto} replay={setReplay} />;

  return (
    <div class="rw-big" onClick={(e) => { if ((e.target as Element).matches('.rw-big, .rw-stage')) close(); }}
      onKeyDown={(e) => { const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (d) { e.preventDefault(); step(d); } }}>
      <button class="rw-back" aria-label={T.back} onClick={close}>‹</button>
      {!todo && <div class="rw-stage">
        <div class={'rw-art' + (isScene(image) ? ' scene' : isWide(image) ? ' wide' : '') + (image ? '' : ' rw-paper')} ref={art} data-scroll="big"
          onPointerDown={(e) => { swipe.current = e.clientX; }}
          onPointerUp={(e) => { const d = swipe.current === null ? 0 : e.clientX - swipe.current; swipe.current = null; if (Math.abs(d) > 40) step(d < 0 ? 1 : -1); }}>
          {image ? <img src={portraitUrl(image)} alt="" draggable={false} style={{ objectPosition: artPosition(image) }} />
            : tile?.kind === 'report' ? <ReportWall rep={tile.report} />
            : tile?.kind === 'annual' && s.annual ? <YearRecap year={s.annual} />
            : tile?.kind === 'song' ? <OneSong s={s} run={run} />
            : tile?.kind === 'keep' ? <p class="rw-keep">{tile.line}</p>
            : story ? <div class="rw-story"><p>{seriesLines(story, s.series?.[story.id]?.choice).find(([who]) => !who)?.[1] ?? story.lines[0]?.[1]}</p></div> : null}
          {count > 1 && <div class="rw-dots" role="group">
            {Array.from({ length: count }, (_, k) => <button key={k} data-strip={scenes[k]?.id ?? stories[k]?.id} aria-pressed={k === i}
              aria-label={`${k + 1} / ${count}${scenes[k] ? ' · ' + (scenePlace(scenes[k]!.id) || scenes[k]!.title) : ups[k] ? ' · ' + SKILL_LABEL[ups[k]!.skill] : ''}`} onClick={() => move(k)}><i /></button>)}
          </div>}
        </div>
        <div class="rw-side">
          {rises.length > 0 && <p class="rw-rise">{T.grown}　{rises.map((r, i) => <span key={r.member + r.skill}>{i > 0 && ' · '}{r.name} {SKILL_LABEL[r.skill]} <Grade g={r.from} />→<Grade g={r.to} /></span>)}</p>}
          {tile && <small class="rw-date">{dateText(card ? card.day : rise ? rise.day : tile.day)}{card?.place && card.place !== tile.title ? ' · ' + card.place : ''}</small>}
          <h3>{story ? story.title : tile?.title}</h3>
          {rise && <p class="rw-rise">{SKILL_LABEL[rise.skill]} <Grade g={gradeOf(rise.before)} />→<Grade g={gradeOf(rise.after)} /></p>}
          {tile?.kind === 'practice' && tile.rows.map((r) => <p key={r.member} class="rw-rise">{r.name}　{taskDef(r.task)?.name ?? T.firstPractice}</p>)}
          {rise && riser && <div class="rw-act">
            <button class="rw-play" data-team-replay aria-label={T.replay} onClick={() => setTake(true)}><i /></button>
          </div>}
          {said && <p class="rw-me"><span>{T.me}</span>{said}</p>}
          {(card || story) && <div class="rw-act">
            <button class="rw-play" data-team-replay aria-label={card ? T.replay : s.series?.[story!.id]?.done ? T.reread : T.read}
              onClick={() => (card ? setReplay(card.id) : read(story!.id))}><i /></button>
          </div>}
          {kinds.map((k) => <button key={k} class="rw-more" data-left={k} onClick={() => setSheet(k)}>{T.kinds[k]} {left![k].length} ›</button>)}
        </div>
      </div>}
      {todo && !sheet && <Sheet title={todo.n ? fill(T.todo, { n: todo.n }) : T.kinds.record} close={close}>
        {todo.due.map((x) => <button key={x.id} class="rw-row" disabled={!openPost} onClick={() => openPost?.(x.id)}>{x.title}<small>오늘 마감 · {x.id.startsWith('rv:') ? 'PULSE' : 'POST'} ›</small></button>)}
        {todo.rows.map((r) => <Record key={r.key} r={r} />)}
        {!tile && !todo.n && kinds.map((k) => <section key={k}><h4>{T.kinds[k]}</h4>{original(k)}</section>)}
      </Sheet>}
      {sheet && left && <Sheet title={T.kinds[sheet]} close={() => setSheet(null)}>{original(sheet)}</Sheet>}
      {take && rise && riser && <Sheet title={tile!.title} close={() => setTake(false)}><TakeReplay key={rise.event + rise.skill} m={riser} p={rise} first={i === 0} photo={i === 0} /></Sheet>}
      {again && <TutScene key={replay!} s={s} v={tutView(s, R, again)} run={() => {}} replay={() => setReplay(null)} modal />}
      {reading && <StoryReader s={s} run={run} id={reading} close={() => read(null)} />}
      {photo && left && <PostViewer photos={left.photo.map((p) => p.x).filter((p) => p.key === photo)} index={0} move={() => {}} close={() => setPhoto(null)} />}
    </div>
  );
}

function Sheet({ title, close, children }: { title: string; close: () => void; children: ComponentChildren }) {
  return <div class="rw-sheet" role="region" aria-label={title}>
    <header><h3>{title}</h3><button aria-label={TEAM.common.close} onClick={close}>×</button></header>
    <div class="rw-sheetbody" data-scroll="sheet">{children}</div>
  </div>;
}

function Record({ r }: { r: Leftovers['record'][number]['x'] }) {
  return <div class="rw-item" data-rec={r.key}>
    <small>{dateText(r.day)} {String(Math.floor(r.minute / 60)).padStart(2, '0')}:{String(r.minute % 60).padStart(2, '0')}{r.state !== 'none' && (r.state === 'open' ? ' · 미해결' : ' · 해결')}</small>
    <b>{r.title}{r.grade ? ' · ' + r.grade : ''}</b>
    {r.who && <small>{r.who}</small>}
    {r.groups.map((g, i) => <p key={i}>{g.who ? g.who + '　' : ''}{g.chips.map((c) => c.text).join(' · ')}</p>)}
    {r.notes.map((n, i) => <p key={i}>{n}</p>)}
  </div>;
}

const REVIEW = { ok: '원문 게시', fix: '교정 후 게시', block: '게시 반려', expired: '기한 만료' };

/** 한 갈래의 원문 */
function Original({ s, run, openWeek, kind, all, photo, replay }: { s: GameState; run: Run; openWeek: () => void; kind: LeftKind; all: Leftovers; photo: (key: string) => void; replay: (id: string) => void }) {
  const item = (key: string, head: string, body: (string | undefined | false)[]) => <div key={key} class="rw-item">
    <small>{head}</small>{body.map((t, i) => t && <p key={i}>{t}</p>)}</div>;
  switch (kind) {
    case 'record': return <>{all.record.map(({ x }) => <Record key={x.key} r={x} />)}</>;
    case 'keyword': return <>{all.keyword.map(({ x }) => item(x.id, x.from + ' · ' + dateText(x.day), [x.title, x.memo]))}</>;
    case 'review': return <>{all.review.map(({ x }, i) => item(String(i), `${s.members.find((m) => m.id === x.member)?.name ?? ''} · ${REVIEW[x.action]} · ${dateText(x.day)}`,
      [x.original, x.edited && `↳ ${x.edited} · ${x.reason}`, x.photo && (x.photo === 'omit' ? '첨부 제외' : '준희 셀카로 교체')]))}</>;
    case 'ending': return <>{all.ending.map(({ x: e }) => <div key={e.cycle + '-' + e.day} class="rw-item">
      <small>{dateText(e.day)} · {e.aired === 'duo' ? '두 사람 엔딩' : e.aired ? '준희 단독 엔딩' : e.day < s.day ? '방송 기록 없음' : '방송 전'}</small>
      {e.kind !== 'keep' && <p>{dateText(e.prepared)}　{e.kind === 'duo' ? '두 사람 리허설' : '태건 개인 촬영'} {e.ok ? '완료' : '미완료'}</p>}
      {e.kind === 'solo' && e.ok && <p>{e.published ? '공식 영상 공개' : '영상 보관 중'}</p>}
      {e.kind === 'duo' && e.ok && e.aired === 'single' && <p>리허설은 마쳤지만 방송에는 단독 구도가 쓰였다.</p>}
      {e.aired && <div class="bz-body ep-outcome"><BuzzClip clip={{ kind: 'stage', shot: e.shot, ids: e.aired === 'duo' ? ['T20', 'T02'] : ['T20'] }} /></div>}
    </div>)}</>;
    case 'buzz': return <>{all.buzz.map(({ x: { note, post, clip, expired } }) => <div key={note.id + '-' + note.line} class="rw-item">
      <small>{sourceName[note.source]} · {dateText(Math.floor(note.at / 1440))}{expired ? ' · 원문 만료' : post ? '' : ' · 열람 불가'}</small>
      {(expired || post) && <p>“{note.quote}”</p>}
      {post && <details><summary>원문 보기</summary><div class="bz-body"><strong>{post.title}</strong><p>{post.body}</p>{clip && <BuzzClip clip={clip} />}</div></details>}
      {note.stage && (post || expired) && <div class="rw-ref">
        {targets(s).length ? targets(s).map((a) => {
          const marked = !!note.air && sameAir(note.air, a);
          return <button key={a.day} class="rw-btn" aria-pressed={marked} onClick={() => run((x) => markReference(x, note.id, note.line, a))}>{a.label} · {marked ? '참고 해제' : '다음 무대에 참고'}</button>;
        }) : <small>연결할 방송이 없어요.</small>}
        {note.air && targets(s).some((a) => sameAir(a, note.air!)) &&
          (available(s, R) && s.day % 7 < 5 ? <button class="rw-btn" onClick={openWeek}>주간표 열기 ›</button> : <small>평일 편성 시간에 주간표에서 확인하세요.</small>)}
      </div>}
    </div>)}</>;
    case 'scrap': return <>{all.scrap.map(({ x }) => item(x.id, x.author + ' · ' + dateText(Math.floor(x.at / 1440)), [x.text]))}</>;
    case 'heard': return <>{all.heard.map(({ x }, i) => item(String(i), x.from + ' · ' + dateText(x.day), [x.text]))}</>;
    case 'note': return <>{all.note.map(({ x }, i) => item(String(i), dateText(x.day), [x.text]))}</>;
    case 'mark': return <>{all.mark.map(({ x }) => item(x.key, dateText(x.day), [x.label]))}</>;
    case 'photo': return <>{all.photo.map(({ x }) => <button key={x.key} class="rw-row" data-photo={x.key} onClick={() => photo(x.key)}>{x.label}<small>사진 ›</small></button>)}</>;
    case 'bonus': return <>{all.bonus.map(({ x }) => <button key={x.id} class="rw-row" data-replay={x.id} onClick={() => replay(x.id)}>{x.title}<small>›</small></button>)}</>;
  }
}
