// 월말 노트북(con-05-opening §4). 월말 밤에 열리고, 닫아야 다음 날로 간다. 수첩(멤버 수첩, App.tsx Notebook)과 다른 것.
// 숨김 값(대표 성향 이름 · 관계 숫자 · 점수 · 신임 변화량)은 보여 주지 않는다. 엔진이 만든 글과 돈 숫자만.
import { useEffect, useState } from 'preact/hooks';
import { play } from './sfx';
import { idolBadge } from '../core/idol';
import { Money, SettleMoney } from './num';
import { BadgeMark } from './BadgeMark';
import { settleBadge } from './badges';
import { blackPair, pendingSheets } from '../core/notebook';
import { alumniView } from '../core/alumni-night';
import type { GameState, IdolProfile, MonthReport, SettleSheet } from '../core/model';
import { act } from '../game';
import { CompanyBook } from './Company';

type Run = (f: (s: GameState) => unknown) => void;
type Tab = 'book' | 'company' | 'settle' | 'ceo' | 'idol' | 'goals';
const TABS: [Tab, string][] = [['book', '회사 장부'], ['company', '회사 손익'], ['settle', '정산서'], ['ceo', '대표 보고'], ['idol', '이달의 아이돌'], ['goals', '목표 장부']];
const nameOf = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? id;

export function MonthBook({ s, rep, run }: { s: GameState; rep: MonthReport; run: Run }) {
  const pending = pendingSheets(rep);
  const [tab, setTab] = useState<Tab>(pending ? 'settle' : 'book');
  useEffect(() => { play('page'); }, []); // 노트북이 열릴 때 한 번
  return (
    <div class="mbook">
      <div class="mb-head">
        <b>노트북 · {rep.month}달째 월말 보고</b>
        <span class="muted small">DAY {rep.day + 1}</span>
      </div>
      <div class="mb-tabs" role="tablist">
        {TABS.map(([t, label]) => (
          <button key={t} role="tab" aria-selected={tab === t} class={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
            {label}{t === 'settle' && <BadgeMark b={settleBadge(pending)} />}
          </button>
        ))}
      </div>
      <div class="mb-body" role="tabpanel">
        {tab === 'book' && <Book rep={rep} />}
        {tab === 'company' && <CompanyBook s={s} />}
        {tab === 'settle' && <Settle s={s} rep={rep} run={run} />}
        {tab === 'ceo' && <Ceo rep={rep} />}
        {tab === 'idol' && <Idols s={s} rep={rep} />}
        {tab === 'goals' && <><Goals rep={rep} /><Alumni s={s} /></>}
        {rep.notes.map((n) => <p key={n} class="mb-note">{n}</p>)}
      </div>
      <div class="mb-foot">
        {pending > 0 && <p class="hint">정산서 {pending}장에 아직 답하지 않았다. 바로잡거나 덮어야 닫을 수 있다.</p>}
        <button class="primary wide" disabled={pending > 0} onClick={() => run((x) => act.closeNotebook(x))}>노트북 닫기</button>
      </div>
    </div>
  );
}

function MoneyRows({ rows, sign }: { rows: Record<string, number>; sign: '−' | '+' }) {
  const list = Object.entries(rows).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  if (list.length === 0) return <p class="muted small">없음</p>;
  return (
    <table class="mb-table">
      <tbody>{list.map(([k, v]) => <tr key={k}><td>{k}</td><td class="num">{sign}<Money v={v} /></td></tr>)}</tbody>
    </table>
  );
}

const total = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);

function Book({ rep }: { rep: MonthReport }) {
  const b = rep.book;
  const net = total(b.in) - total(b.out);
  return (
    <>
      <div class="mb-sum">
        <div><span class="muted small">달 시작</span><b><Money v={b.start} /></b></div>
        <div><span class="muted small">이달</span><b class={net < 0 ? 'neg' : 'pos'}><Money v={net} sign /></b></div>
        <div><span class="muted small">잔고</span><b><Money v={b.end} /></b></div>
      </div>
      <h3>나간 돈 <span class="muted"><Money v={total(b.out)} /></span></h3>
      <MoneyRows rows={b.out} sign="−" />
      <h3>들어온 돈 <span class="muted"><Money v={total(b.in)} /></span></h3>
      <MoneyRows rows={b.in} sign="+" />
      <p class="hint">{b.days}일 동안. 정산 입금 · 바로잡은 돈은 다음 달 장부에 적힌다.</p>
    </>
  );
}

function Settle({ s, rep, run }: { s: GameState; rep: MonthReport; run: Run }) {
  const has = !!rep.sheets;
  useEffect(() => { if (!has) return; const id = setTimeout(() => play('coin'), 260); return () => clearTimeout(id); }, [has]); // 정산 숫자가 보일 때 한 번(탭을 열 때)
  if (!rep.sheets) return <p class="muted">데뷔 전이라 정산서가 없다. 연습생은 손익이 없다.</p>;
  return (
    <>
      <p class="hint">그룹 매출 <Money v={rep.sheets[0]?.revenue ?? 0} /> · 멤버 몫은 인원수로 나눈 뒤 배분만큼.</p>
      <BlackLine s={s} day={rep.day} />
      {rep.sheets.map((sh) => <Sheet key={sh.member} s={s} sh={sh} run={run} />)}
    </>
  );
}

/** 흑자 두 가지(DEC-094): 회사 월 손익(쉬운 목표)과 정산서 흑자(멤버 몫까지, 나중 목표)를 한 줄로. */
export function BlackLine({ s, day }: { s: GameState; day?: number }) {
  const b = blackPair(s, day);
  return (
    <p class="small black-line">
      회사 이달 손익 {b.companyNet === null ? '아직 없음' : <b class={b.companyNet < 0 ? 'neg' : 'pos'}><Money v={b.companyNet} sign /></b>}
      {' · '}정산서 흑자 {b.blackMembers ? <b class="pos">{b.blackMembers}/{b.members}명</b> : '아직 없음'}
    </p>
  );
}

function Sheet({ s, sh, run }: { s: GameState; sh: SettleSheet; run: Run }) {
  const flagged = sh.deductions.filter((d) => d.flagged && !d.fixed);
  const canChoose = !sh.done && flagged.length > 0;
  return (
    <div class={`sheet ${canChoose ? 'open' : ''}`}>
      <div class="sheet-head"><b>{nameOf(s, sh.member)}</b>
        <span class={`num ${sh.result < 0 ? 'neg' : 'pos'}`}>손익 <SettleMoney v={sh.result} sign /></span></div>
      <table class="mb-table">
        <tbody>
          <tr><td>내 몫</td><td class="num"><SettleMoney v={sh.share} pre="+" /></td></tr>
          {sh.deductions.map((d) => (
            <tr key={d.id} class={d.fixed ? 'fixed' : d.flagged ? 'flag' : ''}>
              <td>공제 · {d.label}{d.flagged && !d.fixed && <span class="flag-tag">회사가 낼 돈 같음</span>}{d.fixed && <span class="fix-tag">바로잡음</span>}</td>
              <td class="num">{d.fixed ? <s><SettleMoney v={d.amount} pre="−" /></s> : <SettleMoney v={d.amount} pre="−" />}</td>
            </tr>
          ))}
          {sh.carried > 0 && <tr><td>지난달까지 못 갚은 돈</td><td class="num"><SettleMoney v={sh.carried} pre="−" /></td></tr>}
        </tbody>
      </table>
      {sh.done && sh.paid > 0 && <p class="small">입금 <SettleMoney v={sh.paid} /></p>}
      {sh.done && sh.result < 0 && <p class="small muted">마이너스는 다음 달로 넘어간다.</p>}
      {canChoose && (
        <div class="row sheet-act">
          <button class="primary" onClick={() => run((x) => act.settle(x, sh.member, 'fix'))}>바로잡기 <span class="small">(회사가 <SettleMoney v={flagged.reduce((a, d) => a + d.amount, 0)} /> 부담)</span></button>
          <button onClick={() => run((x) => act.settle(x, sh.member, 'cover'))}>덮기</button>
        </div>
      )}
      {sh.notes.map((n) => <p key={n} class="mb-note">{n}</p>)}
    </div>
  );
}

function Ceo({ rep }: { rep: MonthReport }) {
  return (
    <>
      <h3>보고서 세 줄</h3>
      <ol class="ceo-lines">
        {rep.ceo.lines.map((l) => <li key={l.key}><b>{l.title}</b> — {l.text}</li>)}
      </ol>
      <h3>대표 답장</h3>
      <div class="ceo-msg">
        <p class="bubble"><b>대표</b> {rep.ceo.question}</p>
        <p class="bubble">{rep.ceo.reply}</p>
      </div>
    </>
  );
}

const badge = (id: string | null) => (id ? idolBadge(id)?.name : undefined);
const show = (p: IdolProfile) => [badge(p.main), badge(p.sub), badge(p.growth)].filter(Boolean).join(' · ') || '성장 중';

function Idols({ s, rep }: { s: GameState; rep: MonthReport }) {
  return (
    <ul class="mb-list">
      {rep.idol.map((x) => {
        const changed = show(x.before) !== show(x.after);
        return (
          <li key={x.member}>
            <b>{nameOf(s, x.member)}</b> — {changed ? <>{show(x.before)} → <b class="pos">{show(x.after)}</b></> : <span class="muted">{show(x.after)} (그대로)</span>}
            {x.note && <div class="small mb-note">{x.note}</div>}
          </li>
        );
      })}
    </ul>
  );
}

/** 목표 장부 「거쳐 간 사람」(DEC-098): 이름 · 떠난 날 · 어떻게 · 지금(소식이 난 뒤에만). 숨은 갈 길은 alumniView가 거름. */
function Alumni({ s }: { s: GameState }) {
  const v = alumniView(s);
  return (
    <div class="alumni">
      <b class="al-title">{v.title}</b>
      {v.rows.length === 0 ? <p class="muted small">{v.empty}</p> : (
        <ul class="goals al-list">
          {v.rows.map((r) => (
            <li key={r.id} class={r.seen ? 'done' : ''}>
              <span class="al-name">{r.name}</span>
              <span class="muted small">{r.left}</span>
              <span class={`al-now ${r.seen ? '' : 'muted'}`}>{r.now}</span>
            </li>
          ))}
        </ul>
      )}
      {v.rows.some((r) => !r.seen) && <p class="muted small">{v.hint}</p>}
    </div>
  );
}

function Goals({ rep }: { rep: MonthReport }) {
  return (
    <ul class="goals">
      {rep.goals.map((g) => (
        <li key={g.id} class={g.locked ? 'locked' : g.done ? 'done' : ''}>
          <span class="gmark" aria-hidden="true">{g.locked ? '–' : g.done ? '✓' : '○'}</span>
          <span>{g.label}</span>
          {g.fresh && <span class="chip">이번 달</span>}
          {g.locked && <span class="muted small">데뷔 뒤</span>}
        </li>
      ))}
    </ul>
  );
}
