import { LinkShare } from './LinkShare';
// LINK 사진첩 탭: 얻은 장면만. 중앙 카드 + 양옆 다음 카드 일부, 좌우 스와이프 · 방향키 · 화살표, 중앙을 누르면 원본 비율 전체 화면.
// 필터(전체 · 인물별 · 그룹 · 하트) · 하트 · 이미지 실패 대체. 글은 data/chat.json profiles.ui(자리글 → Codex).
import { useEffect, useRef, useState } from 'preact/hooks';
import { CHAT } from '../core/chat';
import { toggleHeart } from '../core/gallery';
import type { GameState } from '../core/model';
import { portraitUrl } from './Face';
import {requestShell} from './shell-nav';
import { homePhoto, setHomePhoto, galleryItems, syncGallery, type GalleryFilter, type GalleryItem } from './gallery-defs';
import './link-gallery.css';

type Run = (f: (s: GameState) => unknown) => void;
const UI = CHAT.profiles.ui as unknown as Record<string, string>;
const dayText = (at: number) => `DAY ${Math.floor(at / 1440) + 1}`;

/** 사진첩 한 장 그림(실패하면 글 대체) */
function Shot({ it, fit, failed, fail }: { it: GalleryItem; fit: 'cover' | 'contain'; failed: boolean; fail: () => void }) {
  if (failed) return <span class="gl-fail" role="img" aria-label={it.title}>{UI.galleryFail}</span>;
  return <img class={`gl-img ${fit}`} src={portraitUrl(it.image)} alt={it.title} draggable={false} decoding="async" onError={fail} />;
}

export function LinkGalleryTab({ s, run }: { s: GameState; run: Run }) {
  useEffect(() => { run((x) => { syncGallery(x); }); }, [s.day, s.chat?.threads.length]); // 열 때 받은 것을 얻음으로 기록(최초 시점은 유지)
  const [filter, setFilter] = useState<GalleryFilter>({ kind: 'all' });
  const [index, setIndex] = useState(0);
  const [big, setBig] = useState(false);
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const dragged = useRef(false);
  const start = useRef<{ x: number; id: number } | null>(null);
  const all = galleryItems(s);
  const items = galleryItems(s, filter);
  const people = [...new Map(all.filter(x=>x.who!=='단체').map((x) => [x.who, x.name])).entries()];
  const hasGroup = all.some((x) => x.group);
  const n = items.length;
  const at = Math.min(index, Math.max(0, n - 1));
  const cur = items[at];
  const go = (d: number) => { if (n > 1) setIndex((at+d+n)%n); };
  const neighbors = n>2 ? [-1,0,1] : n===2 ? [0,1] : [0];
  const pick = (f: GalleryFilter) => { setFilter(f); setIndex(0); };
  useEffect(() => { if (index !== at) setIndex(at); }, [index, at]); // 마지막 하트를 풀어 목록이 줄어도 범위 안에
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!big && e.target instanceof HTMLSelectElement) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      else if (e.key === 'Escape' && big) { e.preventDefault(); setBig(false); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  const swipe = {
    onPointerDown: (e: PointerEvent) => { if (e.isPrimary) { start.current = { x: e.clientX, id: e.pointerId }; dragged.current = false; } },
    onPointerMove: (e: PointerEvent) => { if (start.current && Math.abs(e.clientX - start.current.x) > 10) dragged.current = true; },
    onPointerUp: (e: PointerEvent) => {
      const st = start.current; start.current = null;
      if (!st || st.id!==e.pointerId) return;
      const dx = e.clientX - st.x;
      if (Math.abs(dx) > 40) { dragged.current=true;go(dx < 0 ? 1 : -1); }
      if (dragged.current) setTimeout(() => { dragged.current = false; }, 0); // 드래그 직후 탭으로 열리지 않게
    },
    onPointerCancel: () => { start.current = null; dragged.current = false; },
  };

  const heart = () => !dragged.current && cur && run((x) => { toggleHeart(x, cur.id); });
  const groupValue=filter.kind==='who'?filter.who:filter.kind==='group'?'group':'';
  return (
    <div class="gl" data-lk-list="gallery">
      <div class="gl-filters" role="group" aria-label="사진첩 필터">
        {cur && <button class="gl-chip" disabled={failed.has(cur.id)} aria-pressed={homePhoto(s).id===cur.id} onClick={()=>{run(x=>setHomePhoto(x,cur.id));requestShell('showPhoto');try{localStorage.setItem('debut.home.room','0')}catch{/* 저장 제한 환경 */}}}>{homePhoto(s).id===cur.id?'✓ HOME 사용 중':'HOME으로 지정'}</button>}
        {cur && !failed.has(cur.id) && <LinkShare key={cur.id} s={s} run={run} share={{kind:'photo',id:cur.id}} title={cur.title} />}
        <button class="gl-chip" data-gl-filter="all" aria-pressed={filter.kind==='all'} onClick={()=>pick({kind:'all'})}>{UI.galleryAll}</button>
        <select class="gl-chip" aria-label="인물 필터" value={groupValue} onChange={e=>{
          const who=e.currentTarget.value;
          pick(!who?{kind:'all'}:who==='group'?{kind:'group'}:{kind:'who',who});
        }}>
          <option value="">인물별</option>
          {people.map(([who,name])=><option key={who} value={who}>{name}</option>)}
          {hasGroup&&<option value="group">{UI.galleryGroup}</option>}
        </select>
        <button class="gl-chip" data-gl-filter="heart" aria-label={UI.galleryHeart} aria-pressed={filter.kind==='heart'} onClick={()=>pick(filter.kind==='heart'?{kind:'all'}:{kind:'heart'})}>{filter.kind==='heart'?'♥':'♡'}</button>
      </div>
      {!cur ? (
        <p class="muted small gl-empty" data-gl-empty>{filter.kind === 'heart' ? UI.galleryHeartEmpty : UI.galleryEmpty}</p>
      ) : (
        <>
          <div class="gl-stage" data-gl-stage {...swipe}>
            {neighbors.map((offset) => {
              const i=(at+offset+n)%n;
              const it = items[i];
              if (!it) return null;
              const mid = i === at;
              return (
                <div key={it.id} class={`gl-card${mid ? ' mid' : ''}`} style={{ '--i': offset } as Record<string, number>} data-gl-card={it.id} aria-hidden={mid ? undefined : 'true'}>
                  <button class="gl-open" tabIndex={mid ? 0 : -1} aria-label={mid ? `${it.title} 크게 보기` : `${it.title} 보기`} onClick={() => { if (dragged.current) return; if (mid) setBig(true); else go(offset); }}>
                    <Shot it={it} fit="cover" failed={failed.has(it.id)} fail={() => setFailed(new Set(failed).add(it.id))} />
                  </button>
                  {mid && <div class="gl-info">
                    <span class="num gl-count" aria-live="polite">{String(at+1).padStart(2,'0')} / {String(n).padStart(2,'0')}</span>
                    <b class="gl-title">{cur.title}</b>
                    <small class="gl-meta">{cur.name} · {dayText(cur.at)} · {cur.source}</small>
                    <button class={`gl-heart${cur.heart ? ' on' : ''}`} aria-pressed={cur.heart} aria-label={cur.heart ? UI.galleryHeartOn : UI.galleryHeartOff} data-gl-heart onClick={heart}><span aria-hidden="true">{cur.heart ? '♥' : '♡'}</span></button>
                  </div>}
                </div>
              );
            })}
            {n > 1 && <button class="gl-arrow prev" aria-label={UI.galleryPrev} onClick={() => !dragged.current && go(-1)}>‹</button>}
            {n > 1 && <button class="gl-arrow next" aria-label={UI.galleryNext} onClick={() => !dragged.current && go(1)}>›</button>}
          </div>
          {big && <Viewer it={cur} at={at} n={n} go={go} close={() => setBig(false)} failed={failed.has(cur.id)} fail={() => setFailed(new Set(failed).add(cur.id))} />}
        </>
      )}
    </div>
  );
}

/** 원본 비율 전체 화면. 확대 중에도 넘길 수 있고 닫으면 같은 필터 · 같은 장면으로 돌아감. */
function Viewer({ it, at, n, go, close, failed, fail }: { it: GalleryItem; at: number; n: number; go: (d: number) => void; close: () => void; failed: boolean; fail: () => void }) {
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
      {n>1&&<footer>
        <button aria-label={UI.galleryPrev} onClick={() => go(-1)}>‹</button>
        <button aria-label={UI.galleryNext} onClick={() => go(1)}>›</button>
      </footer>}
    </dialog>
  );
}
