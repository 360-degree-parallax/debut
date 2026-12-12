// 회사 운영 화면(company.ts): 승급 제안 · 구조조정 · 대출/투자 장면, 월말 노트북 「회사 손익」 탭, 「나」 탭 회사 돈 칸.
// 엔진 상태를 읽어 그리기만 한다. 대표 성향 · 신임 변화 · 여론 숫자는 보여 주지 않는다(돈 숫자와 글만).
import { useState } from 'preact/hooks';
import {
  FINANCE_IN, answerTier, chooseCut, cutOptions, declineOffer, ensureOps, financeOptions, fixedPerMonth, takeFinance, tierUpCheck,
  type FinanceOption,
} from '../core/company';
import { won } from '../core/ledger';
import { Money } from './num';
import { blackPair } from '../core/notebook';
import type { CompanyMonth, GameState } from '../core/model';
import { R } from '../game';
import './company.css';

type Run = (f: (s: GameState) => unknown) => void;

/** 고른 결과 한 줄을 업무폰 알림으로 남김(장면은 바로 닫힘). */
function note(x: GameState, key: string, text: string) {
  const id = `co:${x.day}:${key}`;
  if (!x.inbox.some((m) => m.id === id)) x.inbox.push({ id, day: x.day, minute: x.minute, channel: 'system', from: 'system', to: 'manager', text, read: false });
}

/** 지금 답해야 할 회사 제안(장면을 띄울지). */
export const companyOffer = (s: GameState) => s.ops?.offer ?? null;

function Overlay({ children, onClose }: { children: preact.ComponentChildren; onClose?: () => void }) {
  return (
    <div class="modal wide" role="dialog" aria-modal="true" onKeyDown={(e) => { if (e.key === 'Escape') onClose?.(); }}>
      <div class="modal-card co-card">{children}</div>
    </div>
  );
}

function FinanceButtons({ run, opts, onDone }: { run: Run; opts: FinanceOption[]; onDone?: () => void }) {
  return (
    <>
      {opts.map((o) => (
        <button key={o.id} class="co-choice" onClick={() => { run((x) => { if (takeFinance(x, R, o.id)) note(x, o.id, o.id === 'loan' ? `${won(o.amount)}을 빌렸다. 월말마다 갚는다.` : `투자금 ${won(o.amount)}이 들어왔다.`); }); onDone?.(); }}>
          <b>{o.label}</b>
          <span class="small">{o.text}</span>
        </button>
      ))}
    </>
  );
}

/** 회사 제안 장면(월말 노트북을 닫은 뒤): 승급 · 구조조정 · 투자. 답해야 닫힘. */
export function CompanyScene({ s, run }: { s: GameState; run: Run }) {
  const o = companyOffer(s);
  if (!o) return null;
  const tier = s.company.tier;
  const fixedNow = fixedPerMonth(tier, R, s.ops?.cuts);
  if (o.kind === 'tier') {
    const fixedNext = fixedPerMonth(o.to, R);
    return (
      <Overlay>
        <div class="co-scene">
          <p class="co-kicker">회사 · 이사 이야기</p>
          <h2>대표가 부동산 앱 화면을 내민다</h2>
          <p class="bubble co-bubble"><b>대표</b> 「몇 달째 계속 남았어. 이제 {o.to} 회사처럼 굴 때야. 연습실도 숙소도 넓히자.」</p>
          <p class="small">새 사무실로 가면 한 달 고정비가 <Money v={fixedNow} />에서 <Money v={fixedNext} />로 는다. 대신 더 큰 일정이 들어온다.</p>
          <div class="co-choices">
            <button class="co-choice go" onClick={() => run((x) => { const t = answerTier(x, R, true); if (t) note(x, 'tier', t); })}>
              <b>간다</b><span class="small">{o.to} 회사로 올라선다</span>
            </button>
            <button class="co-choice" onClick={() => run((x) => { const t = answerTier(x, R, false); if (t) note(x, 'tier', t); })}>
              <b>아직 이르다고 말한다</b><span class="small">지금 자리에서 조금 더 버틴다</span>
            </button>
          </div>
        </div>
      </Overlay>
    );
  }
  if (o.kind === 'restructure') {
    const day = R.notebook.fixedCostPerDay[tier] ?? {};
    return (
      <Overlay>
        <div class="co-scene">
          <p class="co-kicker">회사 · 살림 줄이기</p>
          <h2>잔고가 몇 달째 바닥이다</h2>
          <p class="bubble co-bubble"><b>대표</b> 「셋 중 하나는 줄여야 해. 매니저가 골라. 애들 얼굴 보는 건 너니까.」</p>
          <p class="small">한 달 고정비 지금 <Money v={fixedNow} />. 다시 몇 달 이어 남으면 되돌린다.</p>
          <div class="co-choices">
            {cutOptions(R).map((c) => {
              const before = (day[c.cat] ?? 0) * R.idol.monthDays;
              return (
                <button key={c.id} class="co-choice" onClick={() => run((x) => { if (chooseCut(x, R, c.id)) note(x, 'cut', `${c.label}. 한 달 ${c.cat} 값이 ${won(before * c.scale)}로 줄었다.`); })}>
                  <b>{c.label}</b>
                  <span class="small">한 달 {c.cat} <Money v={before} /> → <Money v={before * c.scale} /></span>
                </button>
              );
            })}
          </div>
        </div>
      </Overlay>
    );
  }
  // 투자 제안: 받기 · 대출로 버티기(있으면) · 거절
  const fin = financeOptions(s, R);
  return (
    <Overlay>
      <div class="co-scene">
        <p class="co-kicker">회사 · 돈 이야기</p>
        <h2>대표가 투자 이야기를 꺼낸다</h2>
        <p class="bubble co-bubble"><b>대표</b> 「돈 넣겠다는 데가 있어. 대신 숫자를 매달 보고하래. 어떻게 생각해?」</p>
        <p class="small">잔고 <Money v={s.company.balance} /> · 한 달 고정비 <Money v={fixedNow} /></p>
        <div class="co-choices">
          <FinanceButtons run={run} opts={fin.filter((x) => x.id === 'invest')} />
          <FinanceButtons run={run} opts={fin.filter((x) => x.id === 'loan')} />
          <button class="co-choice" onClick={() => run((x) => { declineOffer(x); note(x, 'invest-no', '투자는 거절했다. 우리 힘으로 버틴다.'); })}>
            <b>거절한다</b><span class="small">남의 돈 없이 버틴다</span>
          </button>
        </div>
      </div>
    </Overlay>
  );
}

/** 「나」 탭 회사 돈 칸: 체급 · 고정비 · 빌린 돈 · 줄인 것 · 돈 구하기(대출) 장면. */
export function CompanyPanel({ s, run }: { s: GameState; run: Run }) {
  const [open, setOpen] = useState(false);
  const ops = s.ops;
  const fin = financeOptions({ ...s }, R).filter((o) => o.id === 'loan');
  const cuts = cutOptions(R).filter((c) => ops?.cuts[c.cat] !== undefined);
  return (
    <section class="co-panel">
      <h2>회사 살림</h2>
      <div class="small">체급 <b>{s.company.tier}</b> · 한 달 고정비 <Money v={fixedPerMonth(s.company.tier, R, ops?.cuts)} /></div>
      {ops?.loan && <div class="small">빌린 돈: 달마다 <Money v={ops.loan.perMonth} />씩, {ops.loan.left}달 남음</div>}
      {cuts.length > 0 && <div class="small">줄인 것: {cuts.map((c) => c.label).join(' · ')}</div>}
      {fin.length > 0 && <button class="co-open" onClick={() => setOpen(true)}>돈 구하기</button>}
      {open && (
        <Overlay onClose={() => setOpen(false)}>
          <div class="co-scene">
            <p class="co-kicker">회사 · 돈 구하기</p>
            <h2>잔고가 고정비를 못 버틴다</h2>
            <p class="small">잔고 <Money v={s.company.balance} /> · 한 달 고정비 <Money v={fixedPerMonth(s.company.tier, R, ops?.cuts)} /></p>
            <div class="co-choices">
              <FinanceButtons run={run} opts={fin} onDone={() => setOpen(false)} />
              <button class="co-choice" onClick={() => setOpen(false)}><b>그만둔다</b><span class="small">빌리지 않는다</span></button>
            </div>
          </div>
        </Overlay>
      )}
    </section>
  );
}

const sum = (r: Record<string, number>, skip: string[] = []) => Object.entries(r).reduce((a, [k, v]) => (skip.includes(k) ? a : a + v), 0);

/** 월말 노트북 「회사 손익」 탭: 지난 달들의 번 돈 · 쓴 돈 · 손익(빌린 돈 · 투자는 번 돈이 아님) + 다음 체급까지 남은 것. */
export function CompanyBook({ s }: { s: GameState }) {
  const ops = ensureOpsView(s);
  const list: CompanyMonth[] = ops.history.slice(-6).reverse();
  const up = tierUpCheck(s, ops, new Set(Object.keys(s.goals ?? {})), R);
  const bp = blackPair(s);
  return (
    <>
      <div class="mb-sum">
        <div><span class="muted small">체급</span><b>{s.company.tier}</b></div>
        <div><span class="muted small">이어 남은 달</span><b>{ops.plus}달</b></div>
        <div><span class="muted small">잔고</span><b><Money v={s.company.balance} /></b></div>
      </div>
      {list.length === 0
        ? <p class="muted small">아직 마감한 달이 없다.</p>
        : (
          <table class="mb-table co-table">
            <thead><tr><th>달</th><th class="num">번 돈</th><th class="num">쓴 돈</th><th class="num">손익</th></tr></thead>
            <tbody>
              {list.map((h) => (
                <tr key={h.day}>
                  <td>{h.month}달째{h.tier !== s.company.tier ? <span class="muted small"> ({h.tier})</span> : null}</td>
                  <td class="num"><Money v={sum(h.income, FINANCE_IN)} /></td>
                  <td class="num"><Money v={sum(h.spend)} /></td>
                  <td class={`num ${h.net < 0 ? 'neg' : 'pos'}`}><Money v={h.net} sign /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      <p class="small">정산서 흑자(멤버 몫에서 공제를 다 갚은 뒤): {bp.blackMembers ? `${bp.blackMembers}/${bp.members}명` : '아직 없음'}</p>
      {ops.loan && <p class="small">빌린 돈: 달마다 <Money v={ops.loan.perMonth} />씩, {ops.loan.left}달 남음</p>}
      {up.to && <p class="small">{up.to} 회사가 되려면: {up.missing.length ? up.missing.join(' · ') : '조건을 다 채웠다'}</p>}
      <p class="hint">빌린 돈 · 투자금은 번 돈에 넣지 않는다. 데뷔 전에는 버는 돈이 없다.</p>
    </>
  );
}

/** 읽기만 하는 ops(없으면 빈 값). 화면에서 상태를 바꾸지 않게 복사본에 채움. */
function ensureOpsView(s: GameState) {
  return s.ops ?? ensureOps({ ...s } as GameState);
}
