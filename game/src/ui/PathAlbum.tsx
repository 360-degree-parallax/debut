// 결말 도감. 본 결말은 결말 번호로 한 번만 남기고(이 기기), 예전에 글로 남긴 기록은 지우지 않고 아래에서 그대로 읽는다.
import { useEffect, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { epilogue } from '../core/life/legacy';
import { END, resultOf } from '../core/path-judge';

const T = END.ui, SEEN = 'debut.endings.v1', OLD = 'debut.epilogues.v1', OLD_BREAK = '\\n'; // 예전 기록은 줄바꿈이 글자 두 개로 남아 있다
export interface Seen { id: string; at: number }
const list = (key: string): unknown[] => { try { const x: unknown = JSON.parse(localStorage.getItem(key) ?? '[]'); return Array.isArray(x) ? x : []; } catch { return []; } };
export const seenEnds = (): Seen[] => list(SEEN).filter((x): x is Seen => !!x && typeof (x as Seen).id === 'string');
const oldTexts = (): string[] => list(OLD).filter((x): x is string => typeof x === 'string');
const save = (key: string, v: unknown) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* 저장 공간이 없으면 이번 화면에서만 보인다 */ } };

export function Album({ s }: { s: GameState }) {
  const [open, set] = useState(false), id = s.path?.end?.id, now = epilogue(s).join('\n');
  const [seen, setSeen] = useState<Seen[]>([]), [old, setOld] = useState<string[]>([]);
  useEffect(() => {
    let ends = seenEnds();
    if (id && resultOf(id) && !ends.some((x) => x.id === id)) save(SEEN, ends = [...ends, { id, at: s.path!.end!.day }]);
    setSeen(ends);
    // 결말을 정하지 않은 판은 예전처럼 글로 남긴다
    const was = oldTexts(), kept = id ? was : [now, ...was.filter((x) => x.split(OLD_BREAK).join('\n') !== now)].slice(0, 24);
    if (!id) save(OLD, kept);
    setOld(kept);
  }, [id, now]);
  const got = END.results.filter((r) => seen.some((x) => x.id === r.id));
  return <><button type="button" class="life-open pe-open" onClick={() => set(true)}>{T.album}</button>
    {open && <dialog class="life-box pe-album" ref={(d) => { if (d && !d.open) d.showModal(); }} onCancel={() => set(false)}>
      <header><b>{T.album}</b><span>{T.albumCount!.replace('{n}', String(got.length))}</span><button type="button" onClick={() => set(false)}>{T.end}</button></header>
      {got.length > 0 ? <ul>{END.results.map((r) => { const on = got.includes(r); return <li key={r.id} class={on ? 'on' : ''} data-end={r.id}><b>{on ? r.title : T.albumLocked}</b><p>{on ? r.preview : r.hint}</p></li>; })}</ul> : <p>{T.albumNone}</p>}
      {old.length > 0 && <details><summary>{T.albumOld} {old.length}</summary>{old.map((x) => <p key={x} class="pe-old">{x.split(OLD_BREAK).join('\n')}</p>)}</details>}
    </dialog>}</>;
}
