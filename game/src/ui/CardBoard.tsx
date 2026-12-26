// DEC-120 ① ~ ⑥ 카드 판: 2×2 큰 카드 · 옆으로 넘기는 면 · 종류 색 · 익숙함(점 + 한마디 + 바램) · 조합 배지 · 주간 요청 띠.
// 엔진은 core/raising.ts · core/cardboard.ts(순수). 화면은 받은 값만 그림. 숨김 값 · 성공 확률 숫자는 안 냄(감 막대 + 한마디만).
import { PickPic, gainOf, whyOf } from './DayArc';
import { useEffect, useRef, useState } from 'preact/hooks';
import { boardKind, cardAsks } from '../core/cardboard';
import { HAND_DATA, KIND_NAME } from '../core/hand';
import type { CardKind, GameState, SlotId } from '../core/model';
import { askLabel, askResults, comboPreview, raisingText, taskFamiliarity, weeklyAsks } from '../core/raising';
import { taskDef, type TaskPreview } from '../core/tasks';
import { tutCardMark } from '../core/tutscene';
import { act, R } from '../game';
import { Chips, FaceCrop, FacePh, type FxChip } from './DayParts';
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

/** 목록 그림(150×94)에 n명 */
const rowSpots = (n: number, w: number) => Array.from({ length: n }, (_, i) => {
  const face = [56, 46, 36, 30][Math.min(n, 4) - 1]!;
  return { x: w * (i + .5) / n, head: n === 1 ? 14 : 62 - face, face };
});

/**
 * 전체 목록(DEC-308): 두 줄 세로 목록. 한 칸 = 그림 · 이름 · 까닭 한 줄 · 누구 무엇 + 오르는 양 · 감 한마디.
 * 고른 칸을 한 번 더 누르면 자세히가 열림. 넣기는 아래 단추.
 * am = 오후 칸을 고르는 중이고 오전이 정해졌으면 그 업무(짝이 되는 카드에 조합 배지).
 */
export function CardBoard({ s, rows, sel, setSel, filterKey, am, run, slot }: { s: GameState; rows: CardRow[]; sel: string | null; setSel: (uid: string) => void; filterKey: string; am: { task: string; approach: string | null } | null; run: Run; slot: SlotId }) {
  const [detail, setDetail] = useState<string | null>(null);
  const asks = weeklyAsks(s);
  const kinds = R.raising.asks.kinds;
  useEffect(() => { setDetail(null); }, [filterKey, rows.length]);
  // 고른 칸이 가려져 있으면(숫자 키 · 튜토리얼) 그 칸까지
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => { listRef.current?.querySelector('.wcard.on')?.scrollIntoView?.({ block: 'nearest' }); }, [sel]);
  const dRow = detail ? rows.find((r) => r.uid === detail) : undefined;
  return (
    <div class="cboard">
      <AsksBand s={s} run={run} />
      <ol class="wcards" ref={listRef} aria-label={T('board')}>
        {rows.map((r) => {
          const on = sel === r.uid;
          const bk = boardKind(r.kind, r.catId);
          const fam = taskFamiliarity(s, r.task, r.members, R, r.approach);
          const lv = fam?.level ?? 0;
          const gain = gainOf(s, r.pv, r.task, r.members);
          const mark = tutCardMark(s, R, r.task, r.uid); // 첫 주 대본: 「준희가 먼저 세기로 한 부분」(약속을 이행하기 전)
          const combo = am ? comboPreview(s, am.approach ? { task: am.task, approach: am.approach } : am.task, { task: r.task, approach: r.approach }, R) : null;
          const pin = cardAsks(asks, kinds, r.task, r.approach, r.members.length ? r.members : s.members.map((m) => m.id)).length > 0;
          return (
            <li key={r.uid} class="wc-cell">
              <button
                type="button" class={`wcard bk-${bk} k-${r.kind} ${on ? 'on' : ''} ${combo ? 'has-combo' : ''}`} data-task={r.task} data-fam={lv} aria-pressed={on}
                aria-expanded={detail === r.uid} onClick={() => { if (!on) { setSel(r.uid); setDetail(null); } else setDetail(detail === r.uid ? null : r.uid); }}
              >
                <span class="wc-top"><PickPic s={s} r={r} w={150} h={94} spots={rowSpots} /></span>
                <span class="wc-body">
                  <span class="wc-head">
                    <b class="wc-title">{r.title}</b>
                    {pin && <i class="wc-pin" role="img" aria-label={T('askPin')} />}
                    {combo && <b class="wc-combo">{T('comboBadge')}</b>}
                  </span>
                  <span class="wc-why">{mark ?? whyOf(s, r, slot)}</span>
                  <span class="wc-big">
                    {gain ? <span>{gain.text} <b class={`wc-num ${gain.rest ? 'pink' : ''}`}>{gain.value}</b></span> : <span>{r.who || r.cat}</span>}
                    {r.chance !== null && <span class="wc-gut"><GutMeter p={r.chance} /></span>}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {dRow && (
        <div class="wc-detail" role="region" aria-label={`${dRow.title} ${T('detail')}`}>
          <div class="wc-dh"><b>{dRow.title}</b><span>{[dRow.cat, dRow.origin, dRow.left].filter(Boolean).join(' · ')}</span></div>
          {dRow.ids[0] && <MoodRow s={s} ids={dRow.ids} chance={dRow.chance} />}
          {dRow.who && <span class="wc-who">{dRow.who}</span>}
          {dRow.line && <p class="pv-line">{dRow.line}</p>}
          <Chips chips={dRow.chips} />
          {dRow.reason && <span class="wc-reason">{dRow.reason}</span>}
          <Fx text={dRow.fx} />
          {dRow.note && <span class="c-note">{dRow.note}</span>}
          {(() => { const f = taskFamiliarity(s, dRow.task, dRow.members, R, dRow.approach); return f && f.level >= 2 ? <span class="wc-fam">{raisingText(`familiar.${f.level}`)}</span> : null; })()}
          <button type="button" class="wc-dclose" onClick={() => setDetail(null)}>{T('detailClose')}</button>
        </div>
      )}
    </div>
  );
}
