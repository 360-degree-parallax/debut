import { LinkShare } from './LinkShare';
// LINK 사진첩: 얻은 장면만. 누르면 원본 비율 전체 화면(스와이프 · 방향키 · 하트 · HOME 지정 · 공유). 글은 data/chat.json profiles.ui(자리글 → Codex).
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { CHAT } from '../core/chat';
import { toggleHeart } from '../core/gallery';
import type { GameState } from '../core/model';
import { cssUrl, portraitUrl } from './Face';
import {requestShell} from './shell-nav';
import { galleryItems, syncGallery, type GalleryItem } from './gallery-defs';
import './link-gallery.css';
import './link-pt.css';
import { PxFace } from './pixel';
import { isScene, scenePos } from './scene-focus';
import { cutById, cuts, type Cut } from '../core/pulsePhotos';
import { R } from '../game';
import { CutViewer, PhotoImage } from './pulse/PhotoViewers';
import { store } from './pulse/store';
import { requestPulsePost } from './shell-nav';
import { teamShots, type TeamShot } from './team-album';

type Run = (f: (s: GameState) => unknown) => void;
const UI = CHAT.profiles.ui as unknown as Record<string, string>;

const SAVE_KEY = 'pulse.free.'; // 「앨범에 담기」를 누른 무료 컷(옛 PULSE 사진첩과 같은 자리)

/** 사진첩 한 장 그림(실패하면 글 대체) */
function Shot({ it, fit, failed, fail, onRatio }: { it: TeamShot; fit: 'cover' | 'contain'; failed: boolean; fail: () => void; onRatio?: (r: number) => void }) {
  if (failed) return <span class="gl-fail" role="img" aria-label={it.title}>{UI.galleryFail}</span>;
  // 게시 사진(초상 · 합성 장면 포함)은 옛 PULSE 사진첩이 그리던 그대로
  if (it.photo) return <span class="gl-img gl-post" onLoadCapture={onRatio && it.photo.image ? (e) => { const i = e.target as HTMLImageElement; if (i.naturalHeight) onRatio(i.naturalWidth / i.naturalHeight); } : undefined}><PhotoImage photo={it.photo} /></span>;
  return <img class={`gl-img ${fit}`} src={portraitUrl(it.image)} alt={it.title} style={it.bg ? { background: cssUrl(it.bg) + ' center / cover' } : fit === 'cover' && isScene(it.image) ? { objectPosition: scenePos(it.image, 1.2) } : undefined} draggable={false} decoding="async" onError={fail} onLoad={onRatio && ((e) => { const i = e.currentTarget as HTMLImageElement; if (i.naturalHeight) onRatio(i.naturalWidth / i.naturalHeight); })} />;
}

const WD = ['월', '화', '수', '목', '금', '토', '일'];
/** 줄에 걸린 사진의 기울기 · 높낮이(차례대로 되풀이) */
const TILT = [-4, 3, -2, 4, -3, 2, -4];
const DROP = [0, 14, 6, 18, 4, 16, 2];
const dayOf = (it: GalleryItem) => Math.floor(it.at / 1440);
const weekOf = (it: GalleryItem) => Math.floor(dayOf(it) / 7);
const dayName = (it: GalleryItem) => `${weekOf(it) + 1}주차 ${WD[dayOf(it) % 7]}요일`;

/** 사진첩(DEC-198). who = 방 안(그 멤버 사진만, 새것부터), 없으면 전체(주마다 월~금 다섯 칸 · 멤버로 거름). 못 얻은 장면은 아예 안 그림. */
/** 열 때 보여 줄 자리: 팀 칸 · 소장 컷(PULSE 글에서) · 받은 사진 한 장(LINK 말풍선에서) */
export interface AlbumOpen { team?: boolean; cut?: string; shot?: string }

export function LinkAlbum({ s, run, who, open }: { s: GameState; run: Run; who?: string; open?: AlbumOpen }) {
  useEffect(() => { run((x) => { syncGallery(x); }); }, [s.day, s.chat?.threads.length]); // 열 때 받은 것을 얻음으로 기록(최초 시점은 유지)
  const [member, setMember] = useState<string | null>(open?.team ? 'team' : null);
  const [heartOnly, setHeart] = useState(false);
  const [week, setWeek] = useState<number | null>(() => { const e = open?.shot ? s.gallery?.[open.shot] : undefined; return e ? Math.floor(e.at / 10080) : null; });
  const [big, setBig] = useState<string | null>(open?.shot ?? null);
  const [cut, setCut] = useState<Cut | undefined>(() => cutById(open?.cut));
  const [keptOnly, setKept] = useState(false);
  const [shelf, setShelf] = useState<{ saved: string[]; owned: string[] }>({ saved: [], owned: [] });
  const [shelfFail, setShelfFail] = useState(false);
  async function restore() {
    try {
      const saved = cuts.filter((c) => !c.paid && localStorage.getItem(SAVE_KEY + c.id) === '1').map((c) => c.id);
      setShelf({ saved, owned: [] });
      if (store) setShelf({ saved, owned: await store.list() });
      setShelfFail(false);
    } catch { setShelfFail(true); }
  }
  useEffect(() => { void restore(); }, []);
  const kept = (c: Cut) => (c.paid ? shelf.owned.includes(c.product!) : shelf.saved.includes(c.id));
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const pick = who ?? member;
  const team = pick === 'team';
  const items: TeamShot[] = (team
    ? teamShots(s, R, cuts, shelf).filter((x) => !keptOnly || !!x.cut && kept(x.cut))
    : galleryItems(s).filter((x) => (!pick || x.who === pick) && (!heartOnly || x.heart))).sort((a, b) => b.at - a.at);
  const weeks = [...new Set(items.map(weekOf))].sort((a, b) => a - b);
  const now = week !== null && weeks.includes(week) ? week : weeks.at(-1);
  const shown = who ? items : items.filter((x) => weekOf(x) === now).reverse(); // 줄에는 월요일부터
  const flip = shown.filter((x) => !x.cut); // 크게 보기에서 넘기는 사진(소장 컷은 자기 창이 따로)
  const at = flip.findIndex((x) => x.id === big);
  const go = (d: number) => { if (flip.length > 1) setBig(flip[(at + d + flip.length) % flip.length]!.id); };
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
  const tile = (it: TeamShot, label: string) => (
    <button key={it.id} type="button" class="gl-tile" data-gl-card={it.id} aria-label={`${it.title} 크게 보기`} onClick={() => (it.cut ? setCut(it.cut) : setBig(it.id))}>
      <Shot it={it} fit="cover" failed={failed.has(it.id)} fail={() => fail(it.id)} />
      <span>{label}</span>
      {it.cut && <em class="gl-tag">{kept(it.cut) ? '✓ 소장 중' : it.cut.paid ? '잠금 · 미리보기' : '무료'}</em>}
      {it.heart && <i aria-hidden="true">♥</i>}
    </button>
  );
  const cur = at >= 0 ? flip[at] : undefined;
  const label = (it: TeamShot) => (who ? dayName(it) : `${WD[dayOf(it) % 7]} · ${pick ? it.title : it.name}`);
  return (
    <div class={'gl' + (who ? ' gl-room' : '')} data-lk-list="gallery">
      <div class="gl-top">
        <div class="gl-filters" role="group" aria-label="사진첩 필터">
          {!who && <>
            <button type="button" class="gl-chip" data-gl-filter="all" aria-pressed={!member} onClick={() => setMember(null)}>모두</button>
            {s.members.map((m) => <button type="button" key={m.id} class="gl-chip" data-gl-filter={m.id} aria-pressed={member === m.id} onClick={() => setMember(m.id)}>{m.name.slice(1)}</button>)}
            <button type="button" class="gl-chip" data-gl-filter="team" aria-pressed={team} onClick={() => setMember('team')}>팀</button>
          </>}
          {team
            ? <button type="button" class="gl-chip" data-gl-filter="kept" aria-pressed={keptOnly} onClick={() => setKept(!keptOnly)}>소장</button>
            : <button type="button" class="gl-chip" data-gl-filter="heart" aria-label={UI.galleryHeart} aria-pressed={heartOnly} onClick={() => setHeart(!heartOnly)}>{heartOnly ? '♥' : '♡'}</button>}
          {team && store && <button type="button" class="gl-chip" onClick={() => void restore()}>복원</button>}
        </div>
        {!who && shown.length > 0 && <div class="gl-weeknav">
          <button type="button" aria-label="앞 주" disabled={weeks.indexOf(now!) <= 0} onClick={() => setWeek(weeks[weeks.indexOf(now!) - 1]!)}>‹</button>
          <b>{now! + 1}주차</b>
          <button type="button" aria-label="다음 주" disabled={weeks.indexOf(now!) >= weeks.length - 1} onClick={() => setWeek(weeks[weeks.indexOf(now!) + 1]!)}>›</button>
        </div>}
      </div>
      {team && shelfFail && <p class="gl-empty" role="alert">소장 정보를 읽지 못했어요.</p>}
      {!shown.length ? <p class="gl-empty" data-gl-empty>{team ? (keptOnly ? '아직 소장한 사진이 없어요.' : '아직 올라온 사진이 없어요.') : heartOnly ? UI.galleryHeartEmpty : UI.galleryEmpty}</p>
        : <div class="gl-line">
          <svg class="gl-wire" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path d="M0 2 Q50 10 100 1" fill="none" stroke="#8570c4" stroke-width="2" vector-effect="non-scaling-stroke" /></svg>
          <div class={'gl-row' + (shown.length <= 3 ? ' few' : '')} key={`${now}:${pick}:${heartOnly}`}>
            {shown.map((it, i) => <div class="gl-hang" key={it.id} style={{ '--r': `${TILT[i % TILT.length]}deg`, '--dy': `${DROP[i % DROP.length]}px` } as Record<string, string>}>{tile(it, label(it))}</div>)}
          </div>
        </div>}
      {cur && <Viewer it={cur} at={at} n={flip.length} go={go} close={() => setBig(null)} failed={failed} fail={fail}
        prev={flip.length > 2 ? flip[(at - 1 + flip.length) % flip.length] : at > 0 ? flip[at - 1] : undefined}
        next={flip.length > 2 ? flip[(at + 1) % flip.length] : at < flip.length - 1 ? flip[at + 1] : undefined}>
        {cur.photo ? <>
          <p class="gl-caption">{cur.photo.caption}</p>
          <button type="button" class="gl-source" data-gl-source onClick={() => { setBig(null); requestPulsePost(cur.photo!.post); }}>원문 보기</button>
        </> : <>
          <button type="button" class={`gl-heart${cur.heart ? ' on' : ''}`} aria-pressed={cur.heart} aria-label={cur.heart ? UI.galleryHeartOn : UI.galleryHeartOff} data-gl-heart onClick={() => run((x) => { toggleHeart(x, cur.id); })}>{cur.heart ? '♥' : '♡'}</button>
          {!failed.has(cur.id) && <LinkShare key={cur.id} s={s} run={run} share={{ kind: 'photo', id: cur.id }} title={cur.title} />}
        </>}
      </Viewer>}
      {cut && <CutViewer key={cut.id} cut={cut} store={store} saved={shelf.saved.includes(cut.id)}
        save={() => { localStorage.setItem(SAVE_KEY + cut.id, '1'); void restore(); }}
        close={() => { setCut(undefined); void restore(); }} />}
    </div>
  );
}

/** 원본 비율 전체 화면. 뒤의 기운 사진을 누르거나 밀어서 · 방향키로 넘기고, 닫으면 같은 필터 · 같은 장면으로 돌아감. */
function Viewer({ it, prev, next, at, n, go, close, failed, fail, children }: { it: TeamShot; prev?: TeamShot; next?: TeamShot; at: number; n: number; go: (d: number) => void; close: () => void; failed: Set<string>; fail: (id: string) => void; children?: ComponentChildren }) {
  const d = useRef<HTMLDialogElement>(null);
  const x0 = useRef<number | null>(null);
  const [ratio, setRatio] = useState<Record<string, number>>({});
  useEffect(() => { const el = d.current!; el.showModal(); return () => el.close(); }, []);
  const side = (x: TeamShot | undefined, step: number, cls: string, name: string) => x && (
    <button type="button" class={`gl-side ${cls}`} aria-label={name} onClick={() => go(step)}><Shot it={x} fit="cover" failed={failed.has(x.id)} fail={() => fail(x.id)} /></button>
  );
  return (
    <dialog ref={d} class="gl-view" aria-label={it.title} onClose={close} onCancel={(e) => { e.preventDefault(); close(); }}
      onPointerCancel={()=>{x0.current=null}}
      onPointerDown={(e) => { x0.current = (e.target as Element).closest('button')?null:e.clientX; }}
      onPointerUp={(e) => { const s0 = x0.current; x0.current = null; if (s0 !== null && Math.abs(e.clientX - s0) > 40) go(e.clientX < s0 ? 1 : -1); }}>
      <header><span class="num">{at + 1} / {n}</span><b>{it.title}</b><button onClick={close}>{UI.galleryClose}</button></header>
      <div class="gl-stack">
        {side(prev, -1, 'prev', UI.galleryPrev!)}
        <div class="gl-view-shot" style={{ '--r': String(ratio[it.id] ?? (it.photo ? 0.8 : 1)) } as Record<string, string>}>
          <Shot key={it.id} it={it} fit="contain" failed={failed.has(it.id)} fail={() => fail(it.id)} onRatio={(r) => setRatio((m) => (m[it.id] === r ? m : { ...m, [it.id]: r }))} />
        </div>
        {side(next, 1, 'next', UI.galleryNext!)}
      </div>
      <footer>
        <p class="gl-who">{/^T\d/.test(it.who) && <PxFace id={it.who} />}<span><b>{it.title}</b><small class="gl-meta">{it.name} · {dayName(it)}</small></span></p>
        <small class="gl-meta">{it.source} · {at + 1} / {n}</small>
        {children}
      </footer>
    </dialog>
  );
}
