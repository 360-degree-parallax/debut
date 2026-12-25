// 출입증 · 내 사원증 · 목줄 · 고리를 그리는 공용 조각(07-ideation/exit-pass). 그림 파일 없이 CSS/SVG.
// 좌표는 시안 판(993×459, --u = 시안 1px). 카드 안 크기는 카드 너비의 1/24(em)를 따름.
import type { CSSProperties } from 'preact';
import { at, u } from './BigStage';

export interface PassProps {
  x: number; y: number; w: number; r?: number;
  /** lanyard = 화면 위에서 내려온 목줄, hook = 걸이의 고리에 걺 */
  strap?: 'lanyard' | 'hook';
  /** 없으면 빈 고리(카드 없음) */
  card?: { photo: CSSProperties; name: string; sub: string; label: string; mine?: boolean };
}

/** 카드 높이 = 너비 × 1.34 */
export const PASS_RATIO = 1.34;
/** 고리 자리(카드 위 72) */
export const HOOK_UP = 72;

export function Pass({ x, y, w, r = 0, strap, card }: PassProps) {
  const cx = x + w / 2;
  return (
    <>
      {strap === 'lanyard' && (
        // 카드 가운데 구멍에서 화면 위까지. 화면이 높으면 목줄만 길어짐
        <svg class="ex-lanyard" style={at(cx - 110, y - 415, 220, 430)} viewBox="-110 -415 220 430" preserveAspectRatio="none" aria-hidden="true">
          {[-1, 1].map((d) => {
            const path = `M${d * 87} -415 V-105 C${d * 87} -45 ${d * 12} -40 ${d * 12} 12`;
            return <g key={d}><path class="ex-cord" d={path} /><path class="ex-cord-in" d={path} /></g>;
          })}
        </svg>
      )}
      {strap === 'hook' && (
        <>
          {card && (
            <svg class="ex-straps" style={at(cx - 24, y - HOOK_UP, 48, HOOK_UP + 8)} viewBox={`-24 0 48 ${HOOK_UP + 8}`} aria-hidden="true">
              <path class="ex-strap" d={`M-20 ${HOOK_UP + 8} L-2 0 H2 L20 ${HOOK_UP + 8}`} />
            </svg>
          )}
          <i class="ex-hook" style={at(cx - 7, y - HOOK_UP - 22, 14, 31)} aria-hidden="true" />
        </>
      )}
      {card && (
        <div class={`ex-card${card.mine ? ' mine' : ''}`} style={{ ...at(x, y, w, w * PASS_RATIO, r), fontSize: u(w / 24) }} role="img" aria-label={card.label}>
          <i class="ex-slot" />
          <i class="ex-photo" style={card.photo} />
          <b>{card.name}</b>
          <small>{card.sub}</small>
        </div>
      )}
    </>
  );
}
