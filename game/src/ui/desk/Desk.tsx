// 수첩(KA1x · 「멤버」 KC1x). 옛 수첩의 업무 · 멤버 · 관계 · 기록 · 대본을 그대로 담고, 저장(KA2x) 입구를 둔다.
import { useState } from 'preact/hooks';
import text from '../../../data/desk.json';
import { featureOpen, unlockDay } from '../../core/opening';
import { BOOK_TABS, BOOK_UI, type BookTab } from '../../core/book';
import { SharedScenes } from '../BookPages';
import { seenByDay } from '../../core/replay';
import { tutScene, tutView } from '../../core/tutscene';
import type { GameState } from '../../core/model';
import { R } from '../../game';
import { hasArt } from '../../art';
import { art, at, fs, Txt } from '../act/kit';
import { standArt } from '../new-art';
import { memberRel } from '../notebook-view';
import { memberColor } from '../vn-logic';
import { MemberPage, RecordsTab, RelTab } from '../Notebook';
import { LeafCard, ScriptTab, TaskTab, leadFirst, type SceneBook } from '../NotebookBook';
import { followBadge } from '../badges';
import { BadgeMark } from '../BadgeMark';
import { TutorialLock } from '../TutorialLock';
import { YearRecap } from '../CareerHistory';
import { TutScene } from '../TutScene';
import { photoOf, Saves } from './Saves';
import { Full } from './shell';
import { loadGame } from './loader';
import { scenePos } from '../scene-focus';

export type DeskTab = BookTab | 'save';
const T = text.book;
const WEEK = ['월', '화', '수', '목', '금', '토', '일'];
type Run = (f: (s: GameState) => unknown) => unknown;
const noop = () => {};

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
  return <Full kind="book" label={BOOK_UI.aria} onCancel={() => (who ? leaveWho() : close())} bg="art/story/w96.webp" shade="linear-gradient(#120c24c0,#120c24ec)">
    {tab === 'task' && <>
      <i class="dk-page left" style={at(80, 46, 400, 376)} /><i class="dk-page right" style={at(480, 46, 400, 376)} />
      <Txt x={120} y={72} size={27}>{T.weekTodo}</Txt>
      <div class="dk-panel nb dk-todo" style={at(104, 116, 360, 296)}>
        <TaskTab s={s} scene={scene} run={scene ? undefined : (run ? doRun : undefined)} pick={(id) => { setTab('member'); setWho(id); }} open={openPost} />
      </div>
      <Photos s={s} open={setReplay} />
    </>}
    {members && <Members s={s} pick={setWho} />}
    {members && lead.length > 0 && <button type="button" class="dk-memo" style={at(8, 8, 200, 44)} onClick={() => setMemo(!memo)}>{T.sceneMemo}</button>}
    {members && memo && <div class="dk-panel nb dk-sheet" style={at(8, 58, 420, 390)}>{lead.map((l) => <LeafCard key={l.key} leaf={l} />)}</div>}
    {tab === 'member' && who && <>
      <i class="dk-who-art dk-bleed-l" style={{ ...at(0, 20, 320, 439), ...art(hasArt(`art/story/settle-${who}.webp`) ? `art/story/settle-${who}.webp` : standArt(who), scenePos(`art/story/settle-${who}.webp`, .75, '50% 30%')) }} />
      <div class="dk-panel nb dk-wide" style={at(340, 8, 526, 443)}>
        <MemberPage s={s} id={who} run={doRun} ro={!!scene || !run} back={leaveWho} backLabel={member === who ? T.back : undefined} goRoom={goRoom} />
        <SharedScenes s={s} pair={who} />
      </div>
    </>}
    {(tab === 'rel' || tab === 'rec' || tab === 'script') && <div class="dk-panel nb dk-wide" key={tab} style={at(40, 14, 826, 431)}>
      {tab === 'rel' && <RelTab s={s} />}
      {tab === 'rec' && <RecordsTab s={s} run={run && !scene ? doRun : undefined} archive={s.annual?.read && <details class="career-log"><summary>데뷔 1주년 결산</summary><YearRecap year={s.annual} /></details>} />}
      {tab === 'script' && <ScriptTab s={s} scene={scene} />}
    </div>}
    {tab === 'save' && <Saves s={s} dev={dev} load={loadGame} />}
    <div class="dk-rail">
    <button type="button" class="sl-close dk-x" style={{ ...at(880, 10, 86, 48), ...fs(17) }} onClick={close}>{T.close}</button>
    <nav class="dk-tabs" role="tablist" aria-label={BOOK_UI.aria} style={{ position: 'static' }}>
      {[...BOOK_TABS, 'save' as const].map((t, i) => <button key={t} type="button" role="tab" data-tab={t} aria-selected={tab === t} disabled={t === 'rel' && relLocked}
        style={{ ...at(880, 66 + i * 64, 100, 54), ...fs(15.5) }} onClick={() => go(t)}>
        {t === 'save' ? T.save : BOOK_UI.tabs[t]}{t === 'rel' && relLocked && <TutorialLock day={unlockDay(s, 'social', R)} />}{t === 'rec' && <BadgeMark b={followBadge(s)} />}
      </button>)}
    </nav>
    </div>
    {sc && <TutScene s={s} v={tutView(s, R, sc)} run={noop} replay={() => setReplay(null)} modal />}
  </Full>;
}

/** 오른쪽 장: 본 이야기가 있는 날의 그림 두 장. 누르면 그날 장면을 다시 봄. */
function Photos({ s, open }: { s: GameState; open: (id: string) => void }) {
  const days = seenByDay(s).filter((d) => d.ids.some((id) => tutScene(id))).slice(-2);
  if (!days.length) return <Txt x={520} y={200} w={320} size={17} soft>{T.noPhoto}</Txt>;
  const spots = [{ x: 520, y: 78, w: 220, h: 150, r: -3 }, { x: 656, y: 200, w: 196, h: 136, r: 3 }];
  return <>
    {days.map((d, i) => {
      const p = spots[i]!;
      const pic = photoOf(s, d.day);
      const id = [...d.ids].reverse().find((x) => tutScene(x))!;
      const label = `${d.day === s.day ? '오늘' : WEEK[d.day % 7] + '요일'}`;
      return <button key={d.day} type="button" class={'dk-photo' + (i === days.length - 1 ? ' on' : '')} data-day={d.day} style={{ ...at(p.x, p.y, p.w, p.h), rotate: p.r + 'deg' }} onClick={() => open(id)}>
        <i style={art(pic, scenePos(pic, p.w / p.h, '50% 30%'))} /><b style={fs(17)}>{label}</b>
      </button>;
    })}
    <Txt x={520} y={362} w={340} size={17} soft>{T.photoHint}</Txt>
  </>;
}

/** 「멤버」: 네 명 그림 위에 호감도 · 신뢰도 · 경계심(공개 값). */
function Members({ s, pick }: { s: GameState; pick: (id: string) => void }) {
  const n = Math.max(1, s.members.length), w = 876 / Math.max(4, n);
  if (!s.members.length) return <Txt x={40} y={200} size={20}>아직 연습생이 없다.</Txt>;
  return <div class="dk-members dk-bleed-y" style={at(0, 0, 876, 459)}>
    {s.members.map((m) => {
      const settle = `art/story/settle-${m.id}.webp`;
      const rel = memberRel(s, m.id);
      return <button key={m.id} type="button" class="dk-member nb-mcard" data-member={m.id} style={{ width: `${(w / 876) * 100}%`, borderTopColor: memberColor(m.id)?.bg }} onClick={() => pick(m.id)}>
        <i style={{ ...art(hasArt(settle) ? settle : standArt(m.id), scenePos(settle, w / 459, '50% 30%')) }} />
        <span>
          <b style={fs(29)}>{m.name}</b>
          {rel?.bars.map((b) => <span key={b.key} class={'dk-rel ' + b.key} style={fs(16)}><em>{b.label}</em><strong>{b.value}</strong></span>)}
        </span>
      </button>;
    })}
  </div>;
}
