// 「대표에게 보고」 새 사원증(DEC-217, 시안 XA3x): 심사가 있는 달만. 승진 · 연봉 규칙은 core/manager-career.ts 그대로, 성공 확률은 내지 않는다.
import { useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { canNegotiate, ensureCareer, promote, promotionCheck, raiseSalary } from '../core/manager-career';
import { R } from '../game';
import rules from '../../config/rules.json';
import { outcomes, ranks } from './OfficeDesk';
import { Desk, RUI, RT, Screen, at, fs, img, man } from './report-bits';
import { play } from './sfx';

type Run = (f: (s: GameState) => unknown) => void;
const MISSING = { tier: '회사 성장', months: '근속 기간', performance: '1위 또는 수상 실적', trust: '대표 신임' };
/** 카드 자리(시안: 셋). 넷이면 같은 폭 안에 나눠 놓음. */
const spot = (i: number, n: number) => {
  const gap = n > 3 ? 8 : 14, w = (540 - gap * (n - 1)) / n;
  return { x: 424 + i * (w + gap), w, r: n > 1 ? -5 + (10 * i) / (n - 1) : 0 };
};

export function ReportCareer({ s, run, next, label }: { s: GameState; run: Run; next: () => void; label: string }) {
  const [chose, setChose] = useState<{ pct: number; note: string }>();
  // 카드의 월급은 들어왔을 때의 기본안 기준(고른 뒤에 다시 곱해지지 않게 붙잡아 둠)
  const [base] = useState(() => {
    const cur = ensureCareer({ ...s }), r = cur.review;
    return !r || r.promoted ? cur.salary : Math.max(cur.salary, rules.managerCareer.salary.value[r.to as 'senior' | 'chief']);
  });
  const c = ensureCareer({ ...s }), review = c.review;
  const check = promotionCheck({ ...s }, R);
  if (!review) return null;
  const blocked = !review.promoted && !check.ok;
  const rank = review.promoted ? c.rank : review.to;
  const options = rules.showOperations.value.raiseOptions;
  const open = !blocked && !chose && (!review.promoted || canNegotiate({ ...s }));
  const pick = (pct: number) => {
    let note = '';
    run((x) => {
      if (!x.career?.review?.promoted) promote(x);
      const r = raiseSalary(x, pct);
      note = pct === 0 ? (r === 'accepted' ? '기본 연봉 확정' : outcomes.closed) : outcomes[r];
    });
    play('moment');
    setChose({ pct, note });
  };
  // 사원증에 적힌 직급은 사실이어야 함: 연봉을 안 고르고 넘어가도 승진은 반영(협상은 TEAM에 남음)
  const leave = () => { if (!review.promoted && !blocked) run((x) => { promote(x); }); next(); };
  return (
    <Screen cls="rp-career" label={ranks[rank]} bg={<Desk />}>
      <div class="rp-idcard" style={{ ...at(52, 40, 330, 380, -5), backgroundImage: img(RUI.card) }}>
        {(chose || review.negotiated) && <p><b>{ranks[c.rank]}</b><span>월 {man(c.salary)}</span></p>}
      </div>
      <h2 class="rp-promo" style={{ ...at(430, 50, 540), fontSize: fs(blocked ? 34 : 44) }}>
        {blocked ? <span>다음 직급 · {ranks[review.to]}</span> : <><span>{RT.promoted}</span><span>{ranks[rank]}</span></>}
      </h2>
      <p class="rp-sub" style={{ ...at(432, 190, 540), fontSize: fs(19) }} role="status">
        {blocked ? check.missing.map((k) => MISSING[k]).join(' · ') + ' 필요' : chose ? chose.note : open ? RT.raiseAsk : '협상 마감'}
      </p>
      {!blocked && (open || chose) && options.map((pct, i) => {
        const { x, w, r } = spot(i, options.length), on = chose?.pct === pct;
        return <button key={pct} class={`rp-btn rp-raise${on ? ' on' : ''}`} style={at(x, on ? 236 : 248, w, on ? 154 : 146, on ? 0 : r)} disabled={!!chose} aria-pressed={on} onClick={() => pick(pct)}>
          <b style={{ fontSize: fs(pct ? (options.length > 3 ? 28 : 31) : 19) }}>{pct ? `+${pct}%` : '기본안 수락'}</b>
          <span style={{ fontSize: fs(14.5) }}>월 {man(Math.round(base * (1 + pct / 100)))}</span></button>;
      })}
      <div class="rp-act mr-act rp-place" style={at(780, 400, 190, 46)}><button class="rp-btn primary wide" onClick={leave}>{label}</button></div>
    </Screen>
  );
}
