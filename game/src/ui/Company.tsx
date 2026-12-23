// 회사 운영 화면(company.ts): 승급 제안 · 구조조정 · 대출/투자 장면, 월말 노트북 「회사 손익」 탭, 「나」 탭 회사 돈 칸.
// 엔진 상태를 읽어 그리기만 한다. 대표 성향 · 신임 변화 · 여론 숫자는 보여 주지 않는다(돈 숫자와 글만).
import {
  FINANCE_IN, answerTier, chooseCut, cutOptions, declineOffer, ensureOps, financeOptions, fixedPerMonth, takeFinance, tierUpCheck,
} from '../core/company';
import { won } from '../core/ledger';
import { Money } from './num';
import { blackPair, GOALS } from '../core/notebook';
import type { CompanyMonth, GameState } from '../core/model';
import { R } from '../game';
import { useEffect, useRef, useState } from 'preact/hooks';
import { cssUrl } from './Face';
import { at, Big, fs, T, u } from './big/BigStage';
import { BIG } from './big/concert-text';
import { RUI } from './report-bits';
import { Stamp, type StampKind } from './Stamp';
import './company.css';

type Run = (f: (s: GameState) => unknown) => void;

/** 고른 결과 한 줄을 업무폰 알림으로 남김(장면은 바로 닫힘). */
export function companyNote(x: GameState, key: string, text: string) {
  const id = `co:${x.day}:${key}`;
  if (!x.inbox.some((m) => m.id === id)) x.inbox.push({ id, day: x.day, minute: x.minute, channel: 'system', from: 'system', to: 'manager', text, read: false });
}

/** 지금 답해야 할 회사 제안(장면을 띄울지). */
import { companyOffer } from '../core/company';
export { companyOffer };

interface Card { id: string; art: string; title: string; sub: preact.ComponentChildren; money: [string, number, number]; stamp: StampKind; go?: boolean; act: () => void }

/** 회사 제안 화면(DEC-221): 「대표에게 보고」의 대표 · 도장 그대로. 고르는 안은 사진 카드 + 돈이 어떻게 바뀌는지. 대표 대사는 그 제안의 기존 글. */
function Offer({ kind, kicker, title, line, note, cards }: { kind: string; kicker: string; title: string; line: string; note?: preact.ComponentChildren; cards: Card[] }) {
  const [done, pick] = useState<Card | null>(null);
  const applied = useRef(false);
  const run = useRef<() => void>(() => {});
  // 도장이 찍히는 잠깐 뒤 반영(누르면 바로). 다른 제안으로 바뀌면 key로 새로 그려 타이머가 풀림.
  useEffect(() => { if (!done) return; const t = setTimeout(() => run.current(), 1400); return () => clearTimeout(t); }, [done]);
  const w = cards.length > 2 ? 182 : 250;
  return (
    <Big cls={'bk co-scene co-' + kind} label={kicker} bg={{ art: RUI.office, pos: '92% 50%', shade: 'linear-gradient(90deg,#120c24f2 0,#120c24b8 46%,#120c2459 75%,#120c2480),linear-gradient(#1a0f3a70,#120c24b0)' }}>
      <i class="bk-ceo" style={{ ...at(540, 10, 450, 449), backgroundImage: cssUrl(RUI.ceo[done?.stamp ?? 'ask']) }} role="img" aria-label="대표" />
      <p class="bs-chip" style={{ ...at(40, 18), fontSize: fs(14) }}>{kicker}</p>
      <T x={40} y={56} size={28} w={560}>{title}</T>
      <T x={42} y={100} size={17} w={500} weight={700} color="#E9E0FF">{line}</T>
      {note && <p class="bs-t bk-note" style={{ ...at(42, 156, 500), fontSize: fs(14) }}>{note}</p>}
      {cards.map((c, i) => <button key={c.id} type="button" class={`co-choice bk-card${c.go ? ' go' : ''}${done?.id === c.id ? ' on' : ''}`} disabled={!!done && done.id !== c.id}
        style={{ ...at(40 + i * (w + 12), 200, w, 236, [-2, 1.5, -1][i]), backgroundImage: 'linear-gradient(transparent 20%,#120c24f4 58%),' + cssUrl(c.art) }}
        onClick={() => { if (done) { run.current(); return; } run.current = () => { if (!applied.current) { applied.current = true; c.act(); } }; pick(c); }}>
        <b style={{ fontSize: fs(cards.length > 2 ? 16 : 19) }}>{c.title}</b>
        <span style={{ fontSize: fs(13) }}>{c.sub}</span>
        <em style={{ fontSize: fs(13) }}>{c.money[0]}<br /><Money v={c.money[1]} />{c.money[1] !== c.money[2] && <> → <Money v={c.money[2]} /></>}</em>
      </button>)}
      {done && <Stamp kind={done.stamp} class="bk-stamp" style={{ ...at(560, 286, 140, 140), fontSize: u(45) }} label={BIG.company[done.stamp]}>{BIG.company[done.stamp]}</Stamp>}
    </Big>
  );
}

/** 회사 제안 장면(월말 노트북을 닫은 뒤): 승급 · 구조조정 · 투자. 답해야 닫힘. */
export function CompanyScene({ s, run }: { s: GameState; run: Run }) {
  const o = companyOffer(s);
  if (!o) return null;
  const tier = s.company.tier;
  const cuts = s.ops?.cuts;
  const fixedNow = fixedPerMonth(tier, R, cuts);
  const M = BIG.company;
  const card = (c: Omit<Card, 'act'> & { act: (x: GameState) => void }): Card => ({ ...c, act: () => run(c.act) });
  if (o.kind === 'tier') {
    const fixedNext = fixedPerMonth(o.to, R);
    return (
      <Offer key="tier" kind="company-tier" kicker="회사 · 이사 이야기" title="대표가 부동산 앱 화면을 내민다" line={`「몇 달째 계속 남았어. 이제 ${o.to} 회사처럼 굴 때야. 연습실도 숙소도 넓히자.」`}
        note="새 사무실로 가면 고정비가 늘고, 대신 더 큰 일정이 들어온다."
        cards={[
          card({ id: 'go', go: true, art: 'scene/portrait/practice-room.webp', title: '간다', sub: `${o.to} 회사로 올라선다`, money: [M.monthly, fixedNow, fixedNext], stamp: 'ok', act: (x) => { const t = answerTier(x, R, true); if (t) companyNote(x, 'tier', t); } }),
          card({ id: 'stay', art: 'scene/portrait/practice-small.webp', title: '아직 이르다고 말한다', sub: '지금 자리에서 조금 더 버틴다', money: [M.monthly, fixedNow, fixedNow], stamp: 'hold', act: (x) => { const t = answerTier(x, R, false); if (t) companyNote(x, 'tier', t); } }),
        ]} />
    );
  }
  if (o.kind === 'restructure') {
    const day = R.notebook.fixedCostPerDay[tier] ?? {};
    const art: Record<string, string> = { room: 'scene/portrait/practice-small-night.webp', dorm: 'scene/portrait/dorm-rooftop.webp', staff: 'scene/portrait/backstage.webp' };
    return (
      <Offer key="restructure" kind="company-restructure" kicker="회사 · 살림 줄이기" title="잔고가 몇 달째 바닥이다" line="「셋 중 하나는 줄여야 해. 매니저가 골라. 애들 얼굴 보는 건 너니까.」"
        note="다시 몇 달 이어 남으면 되돌린다."
        cards={cutOptions(R).map((c) => {
          const before = (day[c.cat] ?? 0) * R.idol.monthDays;
          return card({ id: c.id, art: art[c.id] ?? RUI.office, title: c.label, sub: <>한 달 {c.cat} <Money v={before} /> → <Money v={before * c.scale} /></>,
            money: [M.monthly, fixedNow, fixedPerMonth(tier, R, { ...cuts, [c.cat]: c.scale })], stamp: 'ok',
            act: (x) => { if (chooseCut(x, R, c.id)) companyNote(x, 'cut', `${c.label}. 한 달 ${c.cat} 값이 ${won(before * c.scale)}로 줄었다.`); } });
        })} />
    );
  }
  // 투자 제안: 받기 · 거절
  const fin = financeOptions(s, R).filter((x) => x.id === 'invest');
  return (
    <Offer key="invest" kind="company-invest" kicker="회사 · 돈 이야기" title="대표가 투자 이야기를 꺼낸다" line="「돈 넣겠다는 데가 있어. 대신 숫자를 매달 보고하래. 어떻게 생각해?」"
      note={<>{M.balance} <Money v={s.company.balance} /> · {M.monthly} <Money v={fixedNow} /></>}
      cards={[
        ...fin.map((f) => card({ id: f.id, art: 'scene/portrait/ceo-office.webp', title: f.label, sub: f.text, money: [M.balance, s.company.balance, s.company.balance + f.amount], stamp: 'ok', act: (x) => { if (takeFinance(x, R, f.id)) companyNote(x, f.id, `투자금 ${won(f.amount)}이 들어왔다.`); } })),
        card({ id: 'no', art: 'scene/portrait/practice-small.webp', title: '거절한다', sub: '남의 돈 없이 버틴다', money: [M.balance, s.company.balance, s.company.balance], stamp: 'no', act: (x) => { declineOffer(x); companyNote(x, 'invest-no', '투자는 거절했다. 우리 힘으로 버틴다.'); } }),
      ]} />
  );
}

/** 「나」 탭 회사 돈 칸: 체급 · 고정비 · (옛 저장에 남은) 빌린 돈 · 줄인 것. 새 대출은 없음. */
export function CompanyPanel({ s }: { s: GameState; run?: Run }) {
  const ops = s.ops;
  const cuts = cutOptions(R).filter((c) => ops?.cuts[c.cat] !== undefined);
  return (
    <section class="co-panel">
      <h2>회사 살림</h2>
      <div class="small">체급 <b>{s.company.tier}</b> · 한 달 고정비 <Money v={fixedPerMonth(s.company.tier, R, ops?.cuts)} /></div>
      {ops?.loan && <div class="small">빌린 돈: 달마다 <Money v={ops.loan.perMonth} />씩, {ops.loan.left}달 남음</div>}
      {cuts.length > 0 && <div class="small">줄인 것: {cuts.map((c) => c.label).join(' · ')}</div>}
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
      {up.to && <p class="small">{up.to} 회사가 되려면: {up.missing.length ? up.missing.map(key => GOALS.find(g => g.id === key)?.label ?? key).join(' · ') : '조건을 다 채웠다'}</p>}
      <p class="hint">빌린 돈 · 투자금은 번 돈에 넣지 않는다. 데뷔 전에는 버는 돈이 없다.</p>
    </>
  );
}

/** 읽기만 하는 ops(없으면 빈 값). 화면에서 상태를 바꾸지 않게 복사본에 채움. */
function ensureOpsView(s: GameState) {
  return s.ops ?? ensureOps({ ...s } as GameState);
}
