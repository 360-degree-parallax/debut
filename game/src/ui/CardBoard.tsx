// DEC-120 ① ~ ⑥ 카드 판: 2×2 큰 카드 · 옆으로 넘기는 면 · 종류 색 · 익숙함(점 + 한마디 + 바램) · 조합 배지 · 주간 요청 띠.
// 엔진은 core/raising.ts · core/cardboard.ts(순수). 화면은 받은 값만 그림. 숨김 값 · 성공 확률 숫자는 안 냄(감 막대 + 한마디만).
import { useEffect, useRef, useState } from 'preact/hooks';
import { hasArt } from '../art';
import { cardArtPath, bigGain, boardKind, cardAsks, clampPage, famDots, pageCount, pageFromScroll, pageOfIndex, pageSlice, BOARD_PER_PAGE } from '../core/cardboard';
import { HAND_DATA, KIND_NAME } from '../core/hand';
import type { CardKind, GameState } from '../core/model';
import { askLabel, askResults, comboPreview, raisingText, taskFamiliarity, weeklyAsks } from '../core/raising';
import { taskDef, type TaskPreview } from '../core/tasks';
import { tutCardMark } from '../core/tutscene';
import { act, R } from '../game';
import { Chips, FaceCrop, FacePh, type FxChip } from './DayParts';
import { portraitUrl } from './Face';
import { Fx } from './Fx';
import { GutMeter, MoodRow } from './HomeBits';
import { NpcFace, npcHas } from './Npc';
import './cardboard.css';

const H = HAND_DATA.home;
const T = (k: string, v?: Record<string, string>) => raisingText(`ui.${k}`, v);
type Run = (f: (s: GameState) => unknown) => void;

/** 카드 한 장에 필요한 값(DayHand가 채움). 숨김 값 없음. */
export interface CardRow {
  uid: string; kind: string; task: string; approach: string | null; members: string[];
  cat: string; catId: string; origin: string; left: string; title: string;
  ids: string[]; who: string; chance: number | null; line: string | null; chips: FxChip[];
  reason?: string; fx: string; note: string | null; pv: TaskPreview | null;
}

const FX_NAMES: Record<string, string> = { stamina: '체력', mental: '멘탈', motivation: '의욕', balance: '잔고', trust: '신임', popularity: '인기', fandom: '팬덤', opinion: '여론' };
const MINUS = '−';
const energyOf = (pv: TaskPreview | null): number => {
  if (!pv) return 0;
  if (pv.energy) return pv.energy;
  const e = pv.effects.find((x) => x.key === 'energy' && x.who === 'me' && x.hi < 0);
  return e ? Math.abs(Math.round(e.lo)) : 0;
};

/** 요청한 사람 얼굴: 대표는 NPC 그림, 멤버는 둥근 얼굴. */
function AskFace({ who }: { who: string }) {
  if (who === 'ceo') return npcHas('ceo') ? <span class="ask-face"><NpcFace who="ceo" size={32} /></span> : <FacePh label="대" size={32} round />;
  return <FaceCrop id={who} size={32} round />;
}

/** 주간 요청 띠(카드 판 위): 요청한 사람 얼굴 + 한 줄 + 진행 n/m. 지난주 결과는 한 번만 보여 주고 확인하면 접힘. */
export function AsksBand({ s, run }: { s: GameState; run: Run }) {
  const asks = weeklyAsks(s);
  const results = askResults(s);
  const nm = (id: string) => (id === 'ceo' ? '' : s.members.find((m) => m.id === id)?.name ?? '');
  if (!asks.length && !results.length) return null;
  return (
    <section class="asks" aria-label={raisingText('ask.head')}>
      {results.length > 0 && (
        <div class="ask-results" role="status">
          <div class="ask-rhead">
            <b class="ask-rh">{T('resultsHead')}</b>
            <button type="button" class="ask-ok" onClick={() => run((x) => act.raising.seen(x))}>{T('resultsClose')}</button>
          </div>
          <ul>
            {results.map((o) => (
              <li key={o.id} class={o.ok ? 'ok' : 'miss'}>
                <AskFace who={o.who} />
                <span class="ask-txt">{raisingText(o.outcomeKey, { 이름: nm(o.who) })}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {asks.length > 0 && (
        <ul class="ask-list">
          {asks.map((a) => (
            <li key={a.id} class={a.done >= a.need ? 'done' : ''}>
              <AskFace who={a.who} />
              <span class="ask-txt">{askLabel(s, a)}</span>
              <span class="ask-n" role="img" aria-label={`${a.done}/${a.need}`}><b>{a.done}</b>/{a.need}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Art({ task, approach, kind, title }: { task: string; approach: string | null; kind: string; title: string }) {
  const src = cardArtPath(task, taskDef(task)?.area, hasArt, approach);
  return (
    <span class={`wc-art ${src ? 'has' : `ph ph-${kind}`}`} aria-hidden="true">
      {src ? <img src={portraitUrl(src)} alt="" draggable={false} loading="lazy" decoding="async" style={{ imageRendering: 'pixelated' }} /> : <i class="wc-glyph">{title.slice(0, 1)}</i>}
    </span>
  );
}

/**
 * 카드 판. 4장씩 한 면 · 가로로 밀거나 끌면 면이 넘어감(scroll-snap) · 아래 점 · 이전/다음 버튼.
 * am = 오후 칸을 고르는 중이고 오전이 정해졌으면 그 업무(짝이 되는 카드에 조합 배지).
 */
export function CardBoard({ s, rows, sel, setSel, filterKey, am, run }: { s: GameState; rows: CardRow[]; sel: string | null; setSel: (uid: string) => void; filterKey: string; am: { task: string; approach: string | null } | null; run: Run }) {
  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState<string | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean; id: number } | null>(null);
  const swallow = useRef(false);
  const pages = pageCount(rows.length);
  const asks = weeklyAsks(s);
  const kinds = R.raising.asks.kinds;
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const go = (p: number, instant = false) => {
    const el = boardRef.current;
    const n = clampPage(p, rows.length);
    setPage(n);
    if (el) el.scrollTo({ left: n * el.clientWidth, behavior: instant || reduce ? 'auto' : 'smooth' });
  };
  // 거르기를 바꾸거나 카드 수가 줄면 첫 면으로
  useEffect(() => { setDetail(null); go(0, true); }, [filterKey, rows.length]);
  // 고른 카드가 다른 면에 있으면(숫자 키 · 튜토리얼) 그 면으로
  useEffect(() => {
    const i = rows.findIndex((r) => r.uid === sel);
    if (i >= 0 && pageOfIndex(i) !== page) go(pageOfIndex(i));
  }, [sel]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(page + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(page - 1); }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [page, rows.length]);

  const onScroll = () => {
    const el = boardRef.current;
    if (!el || drag.current?.moved) return;
    const p = pageFromScroll(el.scrollLeft, el.clientWidth, rows.length);
    if (p !== page) setPage(p);
  };
  // 마우스로 끌기(터치는 브라우저가 알아서 밂)
  const onDown = (e: PointerEvent) => {
    const el = boardRef.current;
    if (!el || e.pointerType !== 'mouse' || e.button !== 0 || pages < 2) return;
    drag.current = { x: e.clientX, left: el.scrollLeft, moved: false, id: e.pointerId };
  };
  const onMove = (e: PointerEvent) => {
    const el = boardRef.current, d = drag.current;
    if (!el || !d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) { d.moved = true; el.style.scrollSnapType = 'none'; el.setPointerCapture(d.id); }
    if (d.moved) el.scrollLeft = d.left - dx;
  };
  const onUp = () => {
    const el = boardRef.current, d = drag.current;
    drag.current = null;
    if (!el || !d?.moved) return;
    swallow.current = true;
    setTimeout(() => { swallow.current = false; }, 0);
    el.style.scrollSnapType = '';
    go(pageFromScroll(el.scrollLeft, el.clientWidth, rows.length));
  };

  const dRow = detail ? rows.find((r) => r.uid === detail) : undefined;
  return (
    <div class="cboard">
      <AsksBand s={s} run={run} />
      <div
        ref={boardRef} class="wc-pager" role="group" aria-label={T('board')} onScroll={onScroll}
        onPointerDown={onDown as never} onPointerMove={onMove as never} onPointerUp={onUp} onPointerCancel={onUp}
        onClickCapture={(e) => { if (swallow.current) { e.preventDefault(); e.stopPropagation(); } }}
      >
        {Array.from({ length: pages }, (_, pi) => (
          <ol key={pi} class="wcards">
            {pageSlice(rows, pi).map((r) => {
              const on = sel === r.uid;
              const bk = boardKind(r.kind, r.catId);
              const fam = taskFamiliarity(s, r.task, r.members, R, r.approach);
              const lv = fam?.level ?? 0;
              const gain = bigGain(r.pv, R, { skill: H.line.skill }, FX_NAMES);
              const en = energyOf(r.pv);
              const mark = tutCardMark(s, R, r.task, r.uid); // 첫 주 대본: 「준희가 먼저 세기로 한 부분」(약속을 이행하기 전)
              const combo = am ? comboPreview(s, am.approach ? { task: am.task, approach: am.approach } : am.task, { task: r.task, approach: r.approach }, R) : null;
              const pin = cardAsks(asks, kinds, r.task, r.approach, r.members.length ? r.members : s.members.map((m) => m.id)).length > 0;
              return (
                <li key={r.uid} class="wc-cell">
                  <button
                    type="button" class={`wcard bk-${bk} k-${r.kind} ${on ? 'on' : ''} ${combo ? 'has-combo' : ''}`} data-task={r.task} data-fam={lv} aria-pressed={on}
                    tabIndex={pi === page ? 0 : -1} onClick={() => setSel(r.uid)}
                  >
                    <span class="wc-top">
                      <Art task={r.task} approach={r.approach} kind={bk} title={r.title} />
                      <span class="wc-kind">{r.cat}{r.kind !== 'grow' && KIND_NAME[r.kind as CardKind] && <em> · {KIND_NAME[r.kind as CardKind]}</em>}</span>
                      {r.ids[0] && (
                        <span class="wc-face"><FaceCrop id={r.ids[0]} size={28} round badge={r.ids.length > 1 ? `+${r.ids.length - 1}` : undefined} /><MoodRow s={s} ids={r.ids} chance={r.chance} /></span>
                      )}
                      {(pin || combo) && (
                        <span class="wc-marks">
                          {pin && <i class="wc-pin" role="img" aria-label={T('askPin')} />}
                          {combo && <b class="wc-combo">{T('comboBadge')}</b>}
                        </span>
                      )}
                    </span>
                    <b class="wc-title">{r.title}</b>
                    {mark && <span class="wc-mark">{mark}</span>}
                    <span class="wc-big" aria-label={gain ? `${gain.label} ${gain.value}` : undefined}>
                      {gain ? <><b class="wc-num">{gain.value}</b><small>{gain.label}</small></> : <small class="wc-none">{r.who || r.cat}</small>}
                    </span>
                    <span class="wc-sub">
                      {en > 0 && <span class="wc-en">{H.line.energy} {MINUS}{en}</span>}
                      {fam && (
                        <span class="wc-dots" role="img" aria-label={`${raisingText('familiar.head')} ${lv}/${famDots(lv).length}`}>
                          {famDots(lv).map((f, i) => <i key={i} class={f ? 'on' : ''} />)}
                        </span>
                      )}
                    </span>
                    {r.chance !== null && <span class="wc-gut"><GutMeter p={r.chance} /></span>}
                    {fam && lv >= 2 && <span class="wc-fam">{raisingText(`familiar.${lv}`)}</span>}
                  </button>
                  <button type="button" class={`wc-info ${detail === r.uid ? 'on' : ''}`} tabIndex={pi === page ? 0 : -1} aria-expanded={detail === r.uid} aria-label={`${r.title} ${T('detail')}`} onClick={() => setDetail(detail === r.uid ? null : r.uid)}>i</button>
                </li>
              );
            })}
          </ol>
        ))}
      </div>
      <div class="wc-nav">
        <button type="button" class="wc-step" aria-label={T('prev')} disabled={page <= 0} onClick={() => go(page - 1)}>‹</button>
        <ol class="wc-dotrow" aria-label={T('dots', { n: `${page + 1}/${pages}` })}>
          {Array.from({ length: pages }, (_, i) => <li key={i} class={i === page ? 'on' : ''} aria-current={i === page ? 'true' : undefined} />)}
        </ol>
        <button type="button" class="wc-step" aria-label={T('next')} disabled={page >= pages - 1} onClick={() => go(page + 1)}>›</button>
      </div>
      {dRow && (
        <div class="wc-detail" role="region" aria-label={`${dRow.title} ${T('detail')}`}>
          <div class="wc-dh"><b>{dRow.title}</b><span>{dRow.cat} · {dRow.origin} · {dRow.left}</span></div>
          {dRow.who && <span class="wc-who">{dRow.who}</span>}
          {dRow.line && <p class="pv-line">{dRow.line}</p>}
          <Chips chips={dRow.chips} />
          {dRow.reason && <span class="wc-reason">{dRow.reason}</span>}
          <Fx text={dRow.fx} />
          {dRow.note && <span class="c-note">{dRow.note}</span>}
          {tutCardMark(s, R, dRow.task, dRow.uid) && <span class="wc-mark">{tutCardMark(s, R, dRow.task, dRow.uid)}</span>}
          <button type="button" class="wc-dclose" onClick={() => setDetail(null)}>{T('detailClose')}</button>
        </div>
      )}
    </div>
  );
}

export { BOARD_PER_PAGE };
