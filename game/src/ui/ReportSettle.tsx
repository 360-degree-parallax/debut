// 「대표에게 보고」 정산 받는 날(DEC-217, 시안 XC3x): 멤버 기둥 · 그달 받는 돈 · 답해야 하는 멤버의 말풍선.
// 돈 계산 · 입금 · 바로잡기/덮기 규칙은 core/notebook.ts 그대로. 고르기 전에는 무엇이 오르는지 보이지 않는다.
import { useEffect, useState } from 'preact/hooks';
import type { GameState, MonthReport, SettleSheet } from '../core/model';
import { act, R } from '../game';
import { REPORT_UI as U } from '../core/month-report';
import { projectsFor } from '../core/personal-settlement';
import { pendingSheets } from '../core/notebook';
import scenes from '../../data/review.json';
import { ChipBtn } from './LinkReply';
import { Pfp } from './Pfp';
import { MemberFace } from './Face';
import { depositArt } from './StoryArt';
import { memberColor } from './vn-logic';
import { relFxPlan, type RelFxPlan } from './rel-fx';
import { RelLights } from './ResultRel';
import { given } from '../core/talk';
import { money, Money, SettleMoney } from './num';
import { RT, fs, img, man, u } from './report-bits';
import { BlackLine } from './ReportAttach';
import { play } from './sfx';
import { isScene, scenePos } from './scene-focus';

type Run = (f: (s: GameState) => unknown) => void;
const nameOf = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? id;

/** 멤버에게 지금 있는 물음: 적자면 있는 장면의 말(review.json), 아니면 화면 글 자리(report-ui.json _todo). */
export const askLineOf = (sh: SettleSheet) => (sh.result < 0 ? scenes.minus[1]!.replace(/^“|”$/g, '') : RT.askSettle);

export function ReportSettle({ s, rep, run, chip, foot }: { s: GameState; rep: MonthReport; run: Run; chip: preact.ComponentChildren; foot: (cls?: string, blocked?: () => void) => preact.ComponentChildren }) {
  const rows = rep.sheets ?? [];
  const pending = pendingSheets(rep);
  const [open, setOpen] = useState<{ id: string; ask: boolean }>();
  // 말풍선은 아직 답하지 않은 첫 사람 한 명만(네 명이 같은 말을 동시에 하지 않게). 나머지는 테두리 빛
  const speaker = rows.find((r) => !r.done)?.member;
  const [flash, setFlash] = useState(0);
  const point = () => { play('tap'); setFlash((n) => n + 1); };
  // 반짝임은 한 번만: 움직임 줄이기(애니메이션 없음)에서도 잠깐 보였다가 걷히게 시간으로 지움
  useEffect(() => { if (!flash) return; const id = setTimeout(() => setFlash(0), 700); return () => clearTimeout(id); }, [flash]);
  const paid = rows.some((r) => r.done && r.paid > 0);
  useEffect(() => { if (!paid) return; const id = setTimeout(() => play('coin'), 260); return () => clearTimeout(id); }, [paid]);
  const sh = rows.find((r) => r.member === open?.id);
  return (
    <section class={`rp-screen rp-settle${pending ? ' asking' : ''}`} aria-label="멤버 정산">
      <div class="rp-cols" style={{ gridTemplateColumns: `repeat(${rows.length},minmax(0,1fr))` }}>
        {rows.map((r) => {
          const src = depositArt(r.member, 'paid'), color = memberColor(r.member)?.bg ?? '#7142ca';
          const wait = !r.done;
          const value = r.done ? (r.paid > 0 ? man(r.paid, true) : RT.carried) : r.result > 0 ? man(r.result, true) : RT.carried;
          return <button key={r.member} class={`rp-btn rp-col${wait ? ' pending' : ''}`} data-member={r.member} onClick={() => { play('tap'); setOpen({ id: r.member, ask: wait }); }}
            style={{ backgroundImage: `linear-gradient(transparent 46%,${color}66 70%,#120c24f7 94%)${src ? ',' + img(src) : ''}`, ...(isScene(src) && { backgroundPosition: 'center,' + scenePos(src, 993 / rows.length / 477) }) }}>
            {!src && <span class="rp-noart"><MemberFace id={r.member} size={120} /></span>}
            {wait && flash > 0 && <span key={flash} class="rp-flash" aria-hidden="true" />}
            {r.member === speaker && <span class="rp-bubble" style={{ fontSize: fs(17) }}>{askLineOf(r)}</span>}
            <span class="rp-who" style={{ fontSize: fs(20) }}>{nameOf(s, r.member)}{wait && r.result > 0 && <small>{RT.expected}</small>}</span>
            <span class={`rp-money${value === RT.carried ? ' later' : ''}`} style={{ fontSize: fs(value === RT.carried ? 27 : 34) }}>{value}</span>
          </button>;
        })}
      </div>
      <div class="rp-corner">{chip}</div>
      {foot('rp-next', pending > 0 ? point : undefined)}
      {sh && <Sheet key={sh.member} s={s} rep={rep} sh={sh} run={run} ask={open!.ask} close={() => setOpen(undefined)} />}
    </section>
  );
}

/** 멤버 한 명: 물음(LINK 말풍선) → 답 → 반응 · 두 불빛, 또는 자세한 정산 줄. */
function Sheet({ s, rep, sh, run, ask, close }: { s: GameState; rep: MonthReport; sh: SettleSheet; run: Run; ask: boolean; close: () => void }) {
  const [detail, setDetail] = useState(!ask);
  const [said, setSaid] = useState('');
  const [fx, setFx] = useState<RelFxPlan | null>(null);
  const flagged = sh.deductions.filter((d) => d.flagged && !d.fixed);
  const owe = flagged.reduce((a, d) => a + d.amount, 0);
  const name = nameOf(s, sh.member);
  const choose = (choice: 'fix' | 'cover', label: string) => {
    const before = { ...s.rel.mgr[sh.member]! };
    let plan: RelFxPlan | null = null;
    run((x) => {
      const r = act.settle(x, sh.member, choice);
      const now = x.rel.mgr[sh.member];
      // 연출은 화면에 공개된 세 값이 실제로 바뀐 때만(숨김 값의 방향은 드러내지 않음)
      if (now) plan = relFxPlan([{ id: sh.member, name: given(name), c: Math.round((now.chemi - before.chemi) * 10) / 10, r: Math.round((now.rapport - before.rapport) * 10) / 10, g: Math.round((now.guard - before.guard) * 10) / 10 }]);
      return r;
    });
    setSaid(label);
    setFx(plan);
  };
  const me = (text: string) => <div class="brow me"><div class="bub me"><span class="txt">{text}</span></div></div>;
  const them = (text: preact.ComponentChildren) => <div class="brow them head"><span class="bav" aria-hidden="true"><Pfp link who={sh.member} size={40} /></span><div class="bub them"><span class="chat-who">{name}</span><span class="txt">{text}</span></div></div>;
  return (
    <div class="rp-layer" role="dialog" aria-label={name + ' 정산'}>
      {fx && <RelLights plan={fx} onDone={() => setFx(null)} />}
      <div class="rp-panel rp-talk">
        <div class="rp-head"><b>{name}</b>
          <button class="rp-btn rp-ghost" aria-expanded={detail} onClick={() => setDetail(!detail)}>{RT.detail}</button>
          <button class="rp-btn rp-ghost rp-x" onClick={close}>{RT.close}</button></div>
        <div class="rp-scroll">
          {(ask || said) && <div class="rp-chat">
            {them(askLineOf(sh))}
            {!said && them(flagged.map((d) => <span key={d.id} class="rp-line">{d.label} <SettleMoney v={d.amount} pre="−" /> <em>회사가 낼 돈 같음</em></span>))}
            {said && me(said)}
            {said && sh.notes.map((n) => <p key={n} class="rp-note">{n}</p>)}
          </div>}
          {detail && <Lines s={s} rep={rep} sh={sh} />}
        </div>
        {ask && !sh.done && <div class="rp-answers">
          <ChipBtn c={{ key: 'fix', label: `바로잡기 (회사가 ${money(owe)} 부담)` } as never} pick={(c) => choose('fix', c.label)} />
          <ChipBtn c={{ key: 'cover', label: '덮기' } as never} pick={(c) => choose('cover', c.label)} />
        </div>}
      </div>
    </div>
  );
}

/** 자세한 정산 줄(전에 정산서 표에 있던 것 그대로). */
function Lines({ s, rep, sh }: { s: GameState; rep: MonthReport; sh: SettleSheet }) {
  const jobs = projectsFor(s, rep.month).filter((j) => j.member === sh.member);
  const solo = jobs.reduce((sum, j) => sum + Math.round(j.fee * R.notebook.split.member), 0);
  return (
    <div class="rp-lines sheet">
      <p class="hint">그룹 매출 <Money v={sh.revenue} /> · 공동 매출은 균등 배분하고 개인 활동 몫은 참여자에게만 더해요. 남은 비용은 다음 달 수익에서 차감해요.</p>
      <BlackLine s={s} day={rep.day} />
      <div class="sheet-head"><b>{sh.done ? '완료' : '확인 필요'}</b>
        <span class={`num ${sh.result < 0 ? 'neg' : 'pos'}`}>{sh.done ? '손익' : '예상 손익'} <SettleMoney v={sh.result} sign /></span></div>
      <table class="mb-table"><tbody>
        <tr><td>그룹 배분액</td><td class="num"><SettleMoney v={sh.share - solo} pre="+" /></td></tr>
        {jobs.map((j) => <tr key={j.id}><td>개인 · {j.title}</td><td class="num"><SettleMoney v={Math.round(j.fee * R.notebook.split.member)} pre="+" /></td></tr>)}
        {sh.deductions.map((d) => <tr key={d.id} class={d.fixed ? 'fixed' : d.flagged ? 'flag' : ''}>
          <td>{d.id === 'preparation' || d.id === 'album' ? '최초 1회' : '공제'} · {d.label}{d.flagged && !d.fixed && <span class="flag-tag">회사가 낼 돈 같음</span>}{d.fixed && <span class="fix-tag">바로잡음</span>}</td>
          <td class="num">{d.fixed ? <s><SettleMoney v={d.amount} pre="−" /></s> : <SettleMoney v={d.amount} pre="−" />}</td></tr>)}
        {sh.carried > 0 && <tr><td>지난달 이월액</td><td class="num"><SettleMoney v={sh.carried} pre="−" /></td></tr>}
      </tbody></table>
      {sh.done && sh.paid > 0 && <p>실입금액 <SettleMoney v={sh.paid} /></p>}
      {sh.done && sh.result < 0 && <p>다음 달 이월액　{Math.abs(sh.result).toLocaleString('ko-KR')}원</p>}
      {sh.choice === 'fix' && <p>공제 {sh.deductions.filter((d) => d.fixed).length}건 바로잡음 · 회사 부담 <Money v={sh.deductions.reduce((sum, d) => sum + (d.fixed ? d.amount : 0), 0)} /></p>}
      {sh.notes.map((n) => <p key={n} class="rp-note">{n}</p>)}
    </div>
  );
}
