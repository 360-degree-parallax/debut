// 수첩(KA1x · 「멤버」 KC1x). 옛 수첩의 업무 · 멤버 · 관계 · 기록 · 대본을 그대로 담고, 저장(KA2x) 입구를 둔다.
import { useEffect, useState } from 'preact/hooks';
import text from '../../../data/desk.json';
import { featureOpen } from '../../core/opening';
import { BOOK_TABS, BOOK_UI, type BookTab } from '../../core/book';
import { SharedScenes } from '../BookPages';
import { seenByDay } from '../../core/replay';
import { tutScene, tutView } from '../../core/tutscene';
import type { GameState } from '../../core/model';
import { R } from '../../game';
import { points } from '../../core/points';
import { art, at, fs, Txt } from '../act/kit';
import { standArt } from '../new-art';
import { vnBust } from '../vn-art';
import { memberBg } from '../member-art';
import { todayGoal } from '../../core/today';
import { PRESSURE_TEXT } from '../../core/pressure-state';
import { memberRel } from '../notebook-view';
import { memberColor } from '../vn-logic';
import { MemberPage, RecordsTab, RelTab } from '../Notebook';
import { LeafCard, ScriptTab, TaskTab, leadFirst, type SceneBook } from '../NotebookBook';
import { followBadge } from '../badges';
import { BadgeMark } from '../BadgeMark';
import { YearRecap } from '../CareerHistory';
import { TutScene } from '../TutScene';
import { photoOf, Saves } from './Saves';
import { Full } from './shell';
import { loadGame } from './loader';
import { Pic } from '../NotebookPic';
import { MENUS, menuContent, menuStates, menuShown } from './menus';
import { FirstHead, FirstPhotos, FirstGoal } from './FirstPage';
import '../notebook-desk.css';
import { scenePos } from '../scene-focus';

export type DeskTab = BookTab | 'save';
const T = text.book;
const WEEK = ['월', '화', '수', '목', '금', '토', '일'];
type Run = (f: (s: GameState) => unknown) => unknown;
const noop = () => {};
/** 시안 좌표의 판을 화면 높이에 맞춰 늘임(위아래 남는 자리 --oy만큼). keep = 위끝은 그대로 */
const tall = (x: number, y: number, w: number, h: number, keep = 0) => ({ ...at(x, y, w, h), top: `calc(var(--u) * ${y} - var(--oy) * ${1 - keep})`, height: `calc(var(--u) * ${h} + var(--oy) * ${2 - keep})` });

export function Desk({ s, run, scene, start = 'task', member, dev = false, openPost, goRoom, close }: { s: GameState; run?: Run; scene?: SceneBook; start?: DeskTab; /** 이 멤버 쪽부터 엶. 뒤로 가면 온 화면 */ member?: string; dev?: boolean; openPost?: (id: string) => void; goRoom?: (room: string) => void; close: () => void }) {
  const [picked, setTab] = useState<DeskTab>(member ? 'member' : start);
  const [who, setWho] = useState<string | null>(member ?? null);
  // 바로 연 멤버 쪽의 뒤로는 닫기
  const leaveWho = () => (member && who === member ? close() : setWho(null));
  const [replay, setReplay] = useState<string | null>(null);
  const [memo, setMemo] = useState(false);
  const relLocked = !featureOpen(s, 'social', R);
  const tab = picked === 'rel' && relLocked ? 'member' : picked;
  const doRun = (run ?? noop) as (f: (x: GameState) => unknown) => void;
  const go = (t: DeskTab) => { setTab(t); setWho(null); setMemo(false); };
  const lead = scene ? leadFirst(scene.people, scene.active) : [];
  const sc = replay ? tutScene(replay) : undefined;
  const members = tab === 'member' && !who;
  // DEC-352: 관계 · 기록 · 본 이야기는 보여 줄 것이 생긴 뒤에 나타나고, 한 번 나타나면 남음
  const has = menuContent(s, scene);
  const menus = s.book?.menus;
  const shown = (t: DeskTab) => menuShown(t, has, menus, tab);
  const key = MENUS.map((t) => `${has[t]}${menus?.[t] ?? ''}`).join() + tab;
  useEffect(() => {
    if (!run || scene) return;
    if (menuStates(s, has, tab)) run((x) => { menuStates(x, has, tab, true); });
  }, [key]);
  const week1 = !scene && s.day < 7;
  const tabs = [...BOOK_TABS, 'save' as const];
  const photos = seenByDay(s).filter((d) => d.ids.some((id) => tutScene(id))).slice(-2);
  // 첫날(붙일 사진 없음)은 지금 빈 화면 그대로. 장면 속 수첩은 그 장면의 장이 먼저.
  const goalHead = !scene && (week1 || photos.length > 0);
  return <Full kind="book" label={BOOK_UI.aria} onCancel={() => (who ? leaveWho() : close())} bg="art/story/eval1_done.webp" shade="linear-gradient(#120c24b0,#120c24d8)">
    {tab === 'task' && <>
      <i class="dk-page left" style={tall(32, 14, 390, 431)} /><i class="dk-page right" style={tall(424, 14, 390, 431)} />
      {!week1 && !photos.length && <p class="ax-t" style={{ ...at(56, 30, 340), ...fs(27), top: 'calc(var(--u) * 30 - var(--oy))' }}>{T.weekTodo}</p>}
      <div class={'dk-panel nb dk-todo' + (goalHead ? ' has-goal' : '') + (week1 ? ' dk-first' : '')} style={week1 || photos.length ? tall(52, 22, 354, 415) : tall(52, 76, 354, 361, 1)}>
        {week1 && <FirstHead s={s} />}
        {goalHead && <GoalHead s={s} />}
        {week1 && <FirstGoal s={s} />}
        <TaskTab s={s} scene={scene} run={scene ? undefined : (run ? doRun : undefined)} pick={(id) => { setTab('member'); setWho(id); }} open={openPost} />
      </div>
      {week1 ? <FirstPhotos s={s} open={setReplay} /> : <Photos s={s} days={photos} open={setReplay} />}
    </>}
    {members && <Members s={s} pick={setWho} />}
    {members && lead.length > 0 && <button type="button" class="dk-memo" style={at(8, 8, 200, 44)} onClick={() => setMemo(!memo)}>{T.sceneMemo}</button>}
    {members && memo && <div class="dk-panel nb dk-sheet" style={at(8, 58, 420, 390)}>{lead.map((l) => <LeafCard key={l.key} leaf={l} />)}</div>}
    {tab === 'member' && who && <>
      <i class="dk-who-art dk-bleed-l" style={{ ...at(0, 20, 320, 439), '--c': memberColor(who)?.bg, ...memberBg(vnBust(who)?.src ?? standArt(who), 'arms', { screen: 'team', aspect: 320 / 439 }) }} />
      <div class="dk-panel nb dk-wide" style={tall(340, 8, 494, 443)}>
        <MemberPage s={s} id={who} run={doRun} ro={!!scene || !run} back={leaveWho} backLabel={member === who ? T.back : undefined} goRoom={goRoom} />
        <SharedScenes s={s} pair={who} />
      </div>
    </>}
    {(tab === 'rel' || tab === 'rec' || tab === 'script') && <><i class="dk-page left" style={tall(32, 14, 390, 431)} /><i class="dk-page right" style={tall(424, 14, 390, 431)} /></>}
    {(tab === 'rel' || tab === 'rec' || tab === 'script') && <div class={'dk-panel nb dk-book2 dk-tab-' + tab} key={tab} style={tall(42, 22, 762, 415)}>
      {tab === 'rel' && <RelTab s={s} />}
      {tab === 'rec' && <RecordsTab s={s} run={run && !scene ? doRun : undefined} archive={s.annual?.read && <details class="career-log"><summary>데뷔 1주년 결산</summary><YearRecap year={s.annual} /></details>} />}
      {tab === 'script' && <ScriptTab s={s} scene={scene} />}
    </div>}
    {tab === 'save' && <Saves s={s} dev={dev} load={loadGame} />}
    <div class="dk-rail">
    <button type="button" class="sl-close dk-x" style={{ ...at(842, 6, 134, 48), ...fs(17) }} onClick={close}>{T.close}</button>
    <nav class="dk-tabs" role="tablist" aria-label={BOOK_UI.aria} style={{ position: 'static' }}>
      {tabs.map((t) => {
        const i = tabs.filter(shown).indexOf(t);
        return <button key={t} type="button" role="tab" data-tab={t} aria-selected={tab === t} hidden={i < 0}
          style={{ ...at(842, 60 + Math.max(0, i) * 64, 134, 56), ...fs(16) }} onClick={() => go(t)}>
          {t === 'save' ? T.save : BOOK_UI.tabs[t]}{t === 'rec' && <BadgeMark b={followBadge(s)} />}
          {!scene && menus?.[t as keyof typeof has] === 'new' && <i class="dk-new" aria-hidden="true" />}
        </button>;
      })}
    </nav>
    </div>
    {sc && <TutScene s={s} v={tutView(s, R, sc)} run={noop} replay={() => setReplay(null)} modal />}
  </Full>;
}

/** 왼쪽 장 머리: 이번 평가 목표와 두 게이지. 값 · 글은 BookPages의 「데뷔 준비도」와 같음(todayGoal). */
function GoalHead({ s }: { s: GameState }) {
  const g = todayGoal(s, R);
  const gauge = (label: string, v: number, need: number, kind: string) => <div class={'dk-gauge ' + kind}>
    <p><span>{label}</span><b>{(kind === 'skill' ? [v, need].map((x) => points(x, R).toLocaleString('ko-KR')) : [Math.round(v * 10) / 10, need]).join(' / ')}</b></p>
    <i role="progressbar" aria-label={label} aria-valuenow={v} aria-valuemax={need} style={{ '--v': Math.max(0, Math.min(1, v / need)) * 100 + '%' } as never} />
  </div>;
  return <div class="dk-goalhead">
    <h2>{g.name}</h2>
    <em>{g.done ? '평가 완료' : g.left + '일 남음'}</em>
    {g.avg !== null && g.target !== null ? <>
      {gauge('본업 평균', g.avg, g.target, 'skill')}
      {g.popTarget !== null && gauge(g.popLater ? PRESSURE_TEXT.evalStage.later : PRESSURE_TEXT.evalStage.label, g.pop ?? 0, g.popTarget, 'pop')}
      {g.popTarget !== null && (g.pop ?? 0) < g.popTarget && PRESSURE_TEXT.evalStage.how && <small>{PRESSURE_TEXT.evalStage.how}</small>}
    </> : !g.done && <small>평가 기준 공개 전</small>}
  </div>;
}

/** 오른쪽 장: 본 이야기가 있는 날의 그림 두 장. 누르면 그날 장면을 다시 봄. */
function Photos({ s, days, open }: { s: GameState; days: ReturnType<typeof seenByDay>; open: (id: string) => void }) {
  if (!days.length) return <Txt x={456} y={200} w={326} size={17} soft>{T.noPhoto}</Txt>;
  // k = 화면이 4:3 쪽으로 길 때 남는 높이를 어느 쪽에 붙일지
  const spots = [{ x: 450, y: 44, w: 236, h: 156, r: -3, k: -.6 }, { x: 558, y: 230, w: 224, h: 148, r: 3, k: .5 }];
  return <>
    {days.map((d, i) => {
      const p = spots[i]!;
      const pic = photoOf(s, d.day);
      const id = [...d.ids].reverse().find((x) => tutScene(x))!;
      const label = `${d.day === s.day ? '오늘' : WEEK[d.day % 7] + '요일'}`;
      return <button key={d.day} type="button" class={'dk-photo' + (i === days.length - 1 ? ' on' : '')} data-day={d.day} style={{ ...at(p.x, p.y, p.w, p.h), top: `calc(var(--u) * ${p.y} + var(--oy) * ${p.k})`, rotate: p.r + 'deg' }} onClick={() => open(id)}>
        <Pic s={s} path={pic} frame={p.w / p.h} /><b style={fs(17)}>{label}</b>
      </button>;
    })}
    <p class="ax-t soft" style={{ ...at(450, 406, 346), ...fs(15), top: 'calc(var(--u) * 406 + var(--oy) * .8)' }}>{T.photoHint}</p>
  </>;
}

/** 「멤버」: 멤버 색 띠 위에 새 그림, 이름과 호감도 · 신뢰도 · 경계심(공개 값). */
function Members({ s, pick }: { s: GameState; pick: (id: string) => void }) {
  const n = Math.max(1, s.members.length), w = 826 / Math.max(4, n);
  if (!s.members.length) return <Txt x={40} y={200} size={20}>아직 연습생이 없다.</Txt>;
  return <div class="dk-members dk-bleed-y" style={at(0, 0, 826, 459)}>
    {s.members.map((m) => {
      const rel = memberRel(s, m.id);
      const pic = vnBust(m.id)?.src ?? standArt(m.id);
      return <button key={m.id} type="button" class="dk-member nb-mcard" data-member={m.id} style={{ width: `${(w / 826) * 100}%`, '--c': memberColor(m.id)?.bg }} onClick={() => pick(m.id)}>
        <i style={{ ...art(pic, '50% 0'), ...memberBg(pic, 'arms', { screen: 'team', aspect: w / 400 }) }} />
        <span>
          <b style={fs(29)}>{m.name}</b>
          {rel?.bars.map((b) => <span key={b.key} class={'dk-rel ' + b.key} style={fs(16)}><em>{b.label}</em><strong>{b.value}</strong></span>)}
        </span>
      </button>;
    })}
  </div>;
}
