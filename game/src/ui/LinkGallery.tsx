import { LinkShare } from './LinkShare';
// LINK 사진첩: 얻은 장면만. 누르면 원본 비율 전체 화면(스와이프 · 방향키 · 하트 · HOME 지정 · 공유). 글은 data/chat.json profiles.ui(자리글 → Codex).
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { CHAT } from '../core/chat';
import { toggleHeart } from '../core/gallery';
import type { GameState } from '../core/model';
import { portraitUrl } from './Face';
import {requestShell} from './shell-nav';
import { homePhoto, setHomePhoto, galleryItems, syncGallery, type GalleryItem } from './gallery-defs';
import './link-gallery.css';

type Run = (f: (s: GameState) => unknown) => void;
const UI = CHAT.profiles.ui as unknown as Record<string, string>;

/** 사진첩 한 장 그림(실패하면 글 대체) */
function Shot({ it, fit, failed, fail }: { it: GalleryItem; fit: 'cover' | 'contain'; failed: boolean; fail: () => void }) {
  if (failed) return <span class="gl-fail" role="img" aria-label={it.title}>{UI.galleryFail}</span>;
  return <img class={`gl-img ${fit}`} src={portraitUrl(it.image)} alt={it.title} draggable={false} decoding="async" onError={fail} />;
}

const WD = ['월', '화', '수', '목', '금', '토', '일'];
const EN = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
const dayOf = (it: GalleryItem) => Math.floor(it.at / 1440);
const weekOf = (it: GalleryItem) => Math.floor(dayOf(it) / 7);
const dayName = (it: GalleryItem) => `${weekOf(it) + 1}주차 ${WD[dayOf(it) % 7]}요일`;

/** 사진첩(DEC-198). who = 방 안(그 멤버 사진만, 새것부터), 없으면 전체(주마다 월~금 다섯 칸 · 멤버로 거름). 못 얻은 장면은 아예 안 그림. */
export function LinkAlbum({ s, run, who }: { s: GameState; run: Run; who?: string }) {
  useEffect(() => { run((x) => { syncGallery(x); }); }, [s.day, s.chat?.threads.length]); // 열 때 받은 것을 얻음으로 기록(최초 시점은 유지)
  const [member, setMember] = useState<string | null>(null);
  const [heartOnly, setHeart] = useState(false);
  const [week, setWeek] = useState<number | null>(null);
  const [big, setBig] = useState<string | null>(null);
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const pick = who ?? member;
  const items = galleryItems(s).filter((x) => (!pick || x.who === pick) && (!heartOnly || x.heart)).sort((a, b) => b.at - a.at);
  const weeks = [...new Set(items.map(weekOf))].sort((a, b) => a - b);
  const now = week !== null && weeks.includes(week) ? week : weeks.at(-1);
  const shown = who ? items : items.filter((x) => weekOf(x) === now);
  const at = shown.findIndex((x) => x.id === big);
  const go = (d: number) => { if (shown.length > 1) setBig(shown[(at + d + shown.length) % shown.length]!.id); };
  useEffect(() => {
    if (big === null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      else if (e.key === 'Escape') { e.preventDefault(); setBig(null); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  const fail = (id: string) => setFailed((prev) => new Set(prev).add(id));
  const tile = (it: GalleryItem, label: string) => (
    <button key={it.id} type="button" class="gl-tile" data-gl-card={it.id} aria-label={`${it.title} 크게 보기`} onClick={() => setBig(it.id)}>
      <Shot it={it} fit="cover" failed={failed.has(it.id)} fail={() => fail(it.id)} />
      <span>{label}</span>
      {it.heart && <i aria-hidden="true">♥</i>}
    </button>
  );
  const cur = at >= 0 ? shown[at] : undefined;
  return (
    <div class={'gl' + (who ? ' gl-room' : '')} data-lk-list="gallery">
      <div class="gl-filters" role="group" aria-label="사진첩 필터">
        {!who && <>
          <button type="button" class="gl-chip" data-gl-filter="all" aria-pressed={!member} onClick={() => setMember(null)}>모두</button>
          {s.members.map((m) => <button type="button" key={m.id} class="gl-chip" data-gl-filter={m.id} aria-pressed={member === m.id} onClick={() => setMember(m.id)}>{m.name.slice(1)}</button>)}
        </>}
        <button type="button" class="gl-chip" data-gl-filter="heart" aria-label={UI.galleryHeart} aria-pressed={heartOnly} onClick={() => setHeart(!heartOnly)}>{heartOnly ? '♥' : '♡'}</button>
      </div>
      {!shown.length ? <p class="gl-empty" data-gl-empty>{heartOnly ? UI.galleryHeartEmpty : UI.galleryEmpty}</p>
        : who ? <div class="gl-grid">{shown.map((it) => tile(it, dayName(it)))}</div>
          : <>
            <div class="gl-weeknav">
              <button type="button" aria-label="앞 주" disabled={weeks.indexOf(now!) <= 0} onClick={() => setWeek(weeks[weeks.indexOf(now!) - 1]!)}>‹</button>
              <b>{now! + 1}주차</b>
              <button type="button" aria-label="다음 주" disabled={weeks.indexOf(now!) >= weeks.length - 1} onClick={() => setWeek(weeks[weeks.indexOf(now!) + 1]!)}>›</button>
            </div>
            <div class="gl-week">
              {EN.map((en, d) => {
                // 주말에 받은 것은 금요일 칸에 요일을 붙여 둠
                const col = shown.filter((it) => Math.min(dayOf(it) % 7, 4) === d);
                const future = now! * 7 + d > s.day;
                return (
                  <div class="gl-day" key={en} data-gl-day={d}>
                    <h3>{en} <small>{WD[d]}</small></h3>
                    <div class="gl-col">{col.length ? col.map((it) => tile(it, dayOf(it) % 7 > 4 ? `${WD[dayOf(it) % 7]} · ${it.name}` : pick ? it.title : it.name))
                      : <p class="gl-none">{future ? '아직 오지 않은 날' : ''}</p>}</div>
                  </div>
                );
              })}
            </div>
          </>}
      {cur && <Viewer it={cur} at={at} n={shown.length} go={go} close={() => setBig(null)} failed={failed.has(cur.id)} fail={() => fail(cur.id)}>
        <button type="button" class={`gl-heart${cur.heart ? ' on' : ''}`} aria-pressed={cur.heart} aria-label={cur.heart ? UI.galleryHeartOn : UI.galleryHeartOff} data-gl-heart onClick={() => run((x) => { toggleHeart(x, cur.id); })}>{cur.heart ? '♥' : '♡'}</button>
        {!failed.has(cur.id) && <button type="button" class="gl-chip" aria-pressed={homePhoto(s).id === cur.id} onClick={() => { run((x) => setHomePhoto(x, cur.id)); requestShell('showPhoto'); try { localStorage.setItem('debut.home.room', '0'); } catch { /* 저장 제한 환경 */ } }}>{homePhoto(s).id === cur.id ? '✓ HOME 사용 중' : 'HOME으로 지정'}</button>}
        {!failed.has(cur.id) && <LinkShare key={cur.id} s={s} run={run} share={{ kind: 'photo', id: cur.id }} title={cur.title} />}
      </Viewer>}
    </div>
  );
}

/** 원본 비율 전체 화면. 확대 중에도 넘길 수 있고 닫으면 같은 필터 · 같은 장면으로 돌아감. */
function Viewer({ it, at, n, go, close, failed, fail, children }: { it: GalleryItem; at: number; n: number; go: (d: number) => void; close: () => void; failed: boolean; fail: () => void; children?: ComponentChildren }) {
  const d = useRef<HTMLDialogElement>(null);
  const x0 = useRef<number | null>(null);
  useEffect(() => { const el = d.current!; el.showModal(); return () => el.close(); }, []);
  return (
    <dialog ref={d} class="gl-view" aria-label={it.title} onClose={close} onCancel={(e) => { e.preventDefault(); close(); }}
      onPointerCancel={()=>{x0.current=null}}
      onPointerDown={(e) => { x0.current = (e.target as Element).closest('button')?null:e.clientX; }}
      onPointerUp={(e) => { const s0 = x0.current; x0.current = null; if (s0 !== null && Math.abs(e.clientX - s0) > 40) go(e.clientX < s0 ? 1 : -1); }}>
      <header><span class="num">{at + 1} / {n}</span><b>{it.title}</b><button aria-label={UI.galleryClose} onClick={close}>×</button></header>
      <div class="gl-view-shot"><Shot it={it} fit="contain" failed={failed} fail={fail} /></div>
      <footer>
        {n>1&&<button aria-label={UI.galleryPrev} onClick={() => go(-1)}>‹</button>}
        <small class="gl-meta">{it.name} · {dayName(it)} · {it.source}</small>
        {children}
        {n>1&&<button aria-label={UI.galleryNext} onClick={() => go(1)}>›</button>}
      </footer>
    </dialog>
  );
}
