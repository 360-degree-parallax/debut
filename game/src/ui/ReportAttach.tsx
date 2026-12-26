// 「대표에게 보고」 첨부(DEC-217): 회사 장부 · 손익 · 이달의 아이돌 · 목표 · 메모. 보고판 구석에서 열고 한 화면에 한 가지.
import { useState } from 'preact/hooks';
import { idolBadge } from '../core/idol';
import { blackPair, GOALS } from '../core/notebook';
import { alumniView } from '../core/alumni-night';
import { preparationOf } from '../core/personal-settlement';
import type { GameState, IdolProfile, MonthReport } from '../core/model';
import { R } from '../game';
import { REPORT_UI as U } from '../core/month-report';
import { CompanyBook } from './Company';
import { MonthRecap } from './CareerHistory';
import { CashReview } from './Review';
import { Money } from './num';
import { RT } from './report-bits';

const nameOf = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? id;
const TABS = ['회사 장부', '회사 손익', '이달의 아이돌', '목표 장부', RT.memoTab] as const;

export function ReportAttach({ s, rep, close }: { s: GameState; rep: MonthReport; close: () => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>(TABS[0]);
  return (
    <div class="rp-layer rp-attach" role="dialog" aria-label={U.attach}>
      <div class="rp-panel">
        <div class="rp-head">
          <div class="rp-tabs" role="tablist">{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} class="rp-btn rp-tab" onClick={() => setTab(t)}>{t}</button>)}</div>
          <button class="rp-btn rp-ghost rp-x" onClick={close}>{RT.close}</button>
        </div>
        <div class="rp-scroll mb-body" role="tabpanel">
          {tab === '회사 장부' && <><CashReview book={rep.book} /><MonthRecap rep={rep} /><Book rep={rep} />
            {!rep.sheets && <><p>데뷔 후 첫 정산에 한 번 반영할 준비비예요. 개인이 회사에 직접 낼 돈은 없어요.</p>
              {s.members.map((m) => <p key={m.id}><b>{m.name}</b>　<Money v={R.notebook.deductions.debutAlbum + (preparationOf(m.id)?.amount ?? 0)} /> · {preparationOf(m.id)?.label ?? '앨범 제작비'}</p>)}</>}</>}
          {tab === '회사 손익' && <CompanyBook s={s} />}
          {tab === '이달의 아이돌' && <Idols s={s} rep={rep} />}
          {tab === '목표 장부' && <><Goals rep={rep} /><Alumni s={s} /></>}
          {tab === RT.memoTab && (rep.notes.length ? rep.notes.map((t) => <p key={t} class="rp-note">{t}</p>) : <p class="muted">{RT.noMemo}</p>)}
        </div>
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
        <div><span class="muted small">월초 잔고</span><b><Money v={b.start} /></b></div>
        <div><span class="muted small">월간 수지</span><b class={net < 0 ? 'neg' : 'pos'}><Money v={net} sign /></b></div>
        <div><span class="muted small">월말 잔고</span><b><Money v={b.end} /></b></div>
      </div>
      <h3>총지출 <span class="muted"><Money v={total(b.out)} /></span></h3>
      <MoneyRows rows={b.out} sign="−" />
      <h3>총수입 <span class="muted"><Money v={total(b.in)} /></span></h3>
      <MoneyRows rows={b.in} sign="+" />
      <p class="hint">{b.days}일 동안. 정산 입금 · 바로잡은 돈은 다음 달 장부에 적힌다.</p>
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
      {rep.goals.filter((g) => GOALS.some((x) => x.id === g.id)).map((g) => (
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
