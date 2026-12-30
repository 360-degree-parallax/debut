import { background } from './backgrounds';
// 첫 월말 평가의 순서 · 마지막 장면(DEC-343). MonthEval.tsx의 틀(설계 993×459 · 720×406) 안에 그린다.
// 순서와 사진은 「평가 시작」 전까지 몇 번이든 바꿀 수 있고, 시작하는 순간 한 번 굳는다(core/month-eval.ts).
import './month-stage.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import { MORNING } from '../core/morning';
import { points } from '../core/points';
import { EVAL_CORE, cutOf, lineup } from '../core/month-eval';
import { defaultCut, isGroup, photos, shotCut, shotDay, shotName, type AlbumPhoto } from '../core/album';
import type { GameState, MonthEval } from '../core/model';
import { R } from '../game';
import { MemberFace, portraitUrl } from './Face';
import { memberColor } from './vn-logic';
import { PRACTICE_BG } from './new-art';
import { Snap, StageCut } from './Snap';

const T = MORNING.eval.month;
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const CUT_MS = 2700;
const color = (id: string) => memberColor(id)?.bg ?? '#7142ca';

/** 얼굴 넷 → 고른 장면 미리보기 → 사진(있을 때만) → 시작 */
export function StageOrder({ s, m, choose, photo, go }: { s: GameState; m: MonthEval; choose: (id: string) => void; photo: (day: number | null) => void; go: () => void }) {
  const ids = lineup(m), list = photos(s), cut = cutOf(s, m), first = m.first ?? ids[0]!;
  const up = (id: string) => {
    const x = m.members.find((v) => v.id === id)!;
    const b = EVAL_CORE.map((k) => ({ k, d: points(x.now[k], R) - points(x.from[k], R) })).sort((a, c) => c.d - a.d)[0]!;
    return b.d > 0 ? b : null;
  };
  return (
    <div class="mev-screen mst-order">
      <div class="mev-bg" style={{ backgroundImage: `url("${portraitUrl(background('BG12-01'))}")` }} />
      <h2 class="mst-title">{T.who}</h2>
      <div class="mst-faces" role="group" aria-label={T.who}>
        {ids.map((id) => {
          const name = s.members.find((x) => x.id === id)?.name ?? '', b = up(id);
          return <button type="button" key={id} class="mst-face" data-member={id} aria-pressed={m.first === id} style={{ '--c': color(id) } as never} onClick={() => choose(id)}>
            <MemberFace id={id} size={64} /><span><b>{name}</b>{b ? <small>{T[b.k]} <em>+{b.d.toLocaleString('ko-KR')}</em></small> : null}</span>
          </button>;
        })}
      </div>
      <div class="mst-preview" aria-live="polite">
        <div class="mst-frame"><StageCut key={cut.key + cut.day + first} p={cut} ids={ids} first={first} mode={calm() ? 'still' : 'play'} /></div>
        <div><small>{T.lastCut}{cut.day >= 0 ? <time>{shotDay(cut)}</time> : null}</small><p>{shotCut(s, cut)}</p></div>
      </div>
      {list.length ? <div class="mst-photos" role="group" aria-label={T.lastCut}>
        {list.map((p) => <button type="button" key={p.day} class="mst-photo" data-day={p.day} aria-pressed={cut.day === p.day} aria-label={`${shotDay(p)} ${shotName(s, p)}`} onClick={() => photo(p.day)}><Snap p={p} /><b>{shotName(s, p)}</b></button>)}
        <button type="button" class="mst-photo" data-day="none" aria-pressed={cut.day < 0} onClick={() => photo(null)}>
          <div class="snap-box"><StageCut p={defaultCut(s)} ids={ids} first={first} mode="still" /></div><b>{T.four}</b></button>
      </div> : null}
      <button type="button" class="mst-go px-btn-main evs-primary" disabled={!m.first} onClick={go}>{T.start}</button>
    </div>
  );
}

/** 마지막 장면. 다 나오면 스스로 결과로, 누르면 바로 */
export function StageLast({ s, m, done, skip }: { s: GameState; m: MonthEval; done: () => void; skip: () => void }) {
  const cut = m.cut!, ids = lineup(m), first = m.first ?? ids[0]!, still = calm();
  const [after, setAfter] = useState(false);
  const end = useRef(done);
  end.current = done;
  useEffect(() => {
    if (still) return;
    const id = setTimeout(() => end.current(), CUT_MS);
    return () => clearTimeout(id);
  }, []);
  // 움직임 줄이기: 앞 · 뒤 정지 화면을 눌러서 넘김
  return (
    <div class="mev-screen mst-last" onClick={() => (still && !after ? setAfter(true) : done())}>
      <StageCut p={cut} ids={ids} first={first} mode={!still ? 'play' : after ? 'still' : 'before'} />
      <p class="mst-line">{cut.day >= 0 ? <time>{shotDay(cut)}</time> : null}{shotCut(s, cut)}</p>
      <button type="button" class="mev-btn is-skip px-btn evs-primary" onClick={(ev) => { ev.stopPropagation(); skip(); }}>{T.skip}</button>
    </div>
  );
}

const Card = ({ s, p, children }: { s: GameState; p: AlbumPhoto; children: preact.ComponentChildren }) => (
  <figure class="mst-card" data-day={p.day}><div>{children}</div><figcaption><b>{shotName(s, p)}</b><time>{shotDay(p)}</time></figcaption></figure>
);
/** 결과 화면에 남는 마지막 장면(사진을 골랐을 때만) */
export const StageStill = ({ s, m }: { s: GameState; m: MonthEval }) => (m.cut && m.cut.day >= 0
  ? <div class="mst-still"><Card s={s} p={m.cut}><StageCut p={m.cut} ids={lineup(m)} first={m.first ?? lineup(m)[0]!} mode="still" /></Card></div> : null);
/** 고르지 않은 사진: 그 사람의 성장 화면에 작게(같은 사람이면 한 묶음) · 넷의 사진은 첫날과 오늘 화면에 */
export const StageKept = ({ s, m, id }: { s: GameState; m: MonthEval; id?: string }) => {
  if (!m.staged) return null;
  const list = photos(s).filter((p) => (id ? p.who === id && p.day !== m.cut?.day : isGroup(p)));
  return list.length ? <div class={`mst-kept${id ? ' is-one' : ''}`}>{list.map((p) => <Card key={p.day} s={s} p={p}><Snap p={p} /></Card>)}</div> : null;
};
