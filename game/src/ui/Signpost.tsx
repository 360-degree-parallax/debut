// DEC-131 목표 미리 알기의 화면 조각: 예보 꼬리표(주간표 머리 · 옛 손패 홈). 튜토리얼 홍보 안내 줄은 A1에서 주간표 예약으로 바뀌어 없앰(저금 막대는 주간 스튜디오 화면 막대(Codex PR #14)만 씀).
// 글은 data/signpost.json(자리글). 숫자 · 퍼센트 · 숨김 값 없음.
import { useState } from 'preact/hooks';
import { RULES as R } from '../core/config';
import type { GameState } from '../core/model';
import { forecastView } from '../core/signpost';
import './signpost.css';

/** 인기 줄 옆 예보 꼬리표(↑ 닿을 듯 · → 빠듯함 · ↓ 이대로면 못 닿음). 누르면 한 줄 도움말. */
export function ForecastTag({ s }: { s: GameState }) {
  const [open, setOpen] = useState(false);
  const f = forecastView(s, R);
  if (!f) return null;
  return (
    <span class="fc">
      <button type="button" class={`fc-tag fc-${f.bucket}`} aria-expanded={open} aria-label={`${f.label} ${f.text}`} onClick={() => setOpen(!open)}>
        <b aria-hidden="true">{f.arrow}</b> {f.text}
      </button>
      {open && <small class="fc-hint" role="status">{f.hint}</small>}
    </span>
  );
}
