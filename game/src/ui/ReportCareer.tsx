// 「대표에게 보고」 새 사원증(DEC-217, 시안 XA3x): 심사가 있는 달만. 승진 · 연봉 규칙은 core/manager-career.ts 그대로, 성공 확률은 내지 않는다.
import { useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { canNegotiate, ensureCareer, promote, promotionCheck, raiseSalary } from '../core/manager-career';
import { R } from '../game';
import rules from '../../config/rules.json';
import { outcomes, ranks } from './OfficeDesk';
import { Desk, RUI, RT, Screen, at, fs, img, man, useSmall } from './report-bits';
import { fixedPerMonth, nextTier } from '../core/company';
import { T as RECORD, fill } from './record/common';
import { money } from './num';
import { play } from './sfx';

type Run = (f: (s: GameState) => unknown) => void;
const MISSING = { tier: '회사 성장', months: '근속 기간', performance: '1위 또는 수상 실적', trust: '대표 신임' };
export function ReportCareer({ s, run, next, label }: { s: GameState; run: Run; next: () => void; label: string }) {
  const [chose, setChose] = useState<{ pct: number; note: string }>();
  // 카드의 월급은 들어왔을 때의 기본안 기준(고른 뒤에 다시 곱해지지 않게 붙잡아 둠)
  const [base] = useState(() => {
    const cur = ensureCareer({ ...s }), r = cur.review;
    return !r || r.promoted ? cur.salary : Math.max(cur.salary, rules.managerCareer.salary.value[r.to as 'senior' | 'chief']);
  });
  const small = useSmall();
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
  // 「중소」 회사가 필요한 승진: 그 회사로 올라가는 잔고 조건이 있으면 함께 보여 줌(DEC-293)
  const need = blocked && check.missing.includes('tier') ? tierNeed(s) : null;
  const L = small ? { card: [250, 12, 220, 200], head: [14, 74, 228], sub: [486, 84, 222], w: 112, h: 118, step: 120, y: 232, up: 14, btn: [564, 356, 144] }
    : { card: [352, 16, 336, 300], head: [32, 96, 310], sub: [724, 116, 290], w: 144, h: 160, step: 152, y: 298, up: 24, btn: [868, 418, 140] };
  const x0 = ((small ? 720 : 1040) - ((options.length - 1) * L.step + L.w)) / 2;
  return (
    <Screen cls="rp-career" label={ranks[rank]} bg={<Desk />}>
      <div class="rp-idcard" style={{ ...at(L.card[0]!, L.card[1]!, L.card[2]!, L.card[3]!, -1.5), backgroundImage: img(RUI.card) }}>
        {(chose || review.negotiated) && <p><b>{ranks[c.rank]}</b><span>월 {man(c.salary)}</span></p>}
      </div>
      <h2 class="rp-promo" style={{ ...at(L.head[0]!, L.head[1]!, L.head[2]!), fontSize: fs(blocked ? 26 : 32) }}>
        {blocked ? <><span>다음 직급</span><span>{ranks[review.to]}</span></> : <><span>{RT.promoted}</span><span>{ranks[rank]}</span></>}
      </h2>
      <div class="rp-sub" style={{ ...at(L.sub[0]!, L.sub[1]!, L.sub[2]!), fontSize: fs(17) }} role="status">
        <p>{blocked ? check.missing.map((k) => MISSING[k]).join(' · ') + ' 필요' : chose ? chose.note : open ? RT.raiseAsk : '협상 마감'}</p>
        {need && <p class="rp-need">{need.name}<br />{need.fixed}<br />{need.now}</p>}
      </div>
      {!blocked && (open || chose) && options.map((pct, i) => {
        const on = chose?.pct === pct, d = i - (options.length - 1) / 2;
        return <button key={pct} class={`rp-btn rp-raise${on ? ' on' : ''}`} style={at(x0 + i * L.step, L.y - (on ? L.up : 0) + Math.abs(d) * (small ? 4 : 8), L.w, L.h, on ? 0 : d * 4)} disabled={!!chose} aria-pressed={on} onClick={() => pick(pct)}>
          <b style={{ fontSize: fs(pct ? 24 : 18) }}>{pct ? `+${pct}%` : '기본안 수락'}</b>
          <span style={{ fontSize: fs(15) }}>월 {man(Math.round(base * (1 + pct / 100)))}</span></button>;
      })}
      <div class="rp-act mr-act rp-place" style={{ ...at(L.btn[0]!, L.btn[1]!, L.btn[2]!), height: 'max(calc(var(--u) * 46), 44px)' }}><button class="rp-btn rp-main primary wide" onClick={leave}>{label}</button></div>
    </Screen>
  );
}

/** 다음 체급으로 가는 잔고 조건(자료에 있을 때만). 판정 · 수치는 company.ts와 rules.json 그대로. */
export function tierNeed(s: GameState): { name: string; fixed: string; now: string } | null {
  const to = nextTier(s.company.tier, R.company), rule = R.company.tierUp.find((x) => x.to === to);
  if (!to || !rule || rule.fixedMonths <= 0) return null;
  const M = RECORD.money;
  const target = fixedPerMonth(s.company.tier, R, s.ops?.cuts) * rule.fixedMonths;
  return { name: fill(M.nextTier, { name: to }), fixed: `${M.balanceCond} ${money(target)}`, now: `${M.balance} ${money(s.company.balance)}` };
}
