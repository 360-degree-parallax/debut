import { IdolReveal } from './RevealFX';
import { reviewQueue } from './reveal-flow';
import {CareerDesk} from './OfficeDesk';
import { MonthRecap } from './CareerHistory';
import {Button,IconButton} from './kit';
import { projectsFor, preparationOf } from '../core/personal-settlement';
import { CashReview, Signature, SettlementNotes, FirstDeposits, ProjectOffer } from './Review';
import { movePick } from '../core/review';
// 월말 노트북(con-05-opening §4). 월말 밤에 열리고, 닫아야 다음 날로 간다. 수첩(멤버 수첩, App.tsx Notebook)과 다른 것.
// 숨김 값(대표 성향 이름 · 관계 숫자 · 점수 · 신임 변화량)은 보여 주지 않는다. 엔진이 만든 글과 돈 숫자만.
import type { ComponentChildren } from 'preact';
import { useEffect, useState, useRef } from 'preact/hooks';
import './monthreport.css';
import { play } from './sfx';
import { idolBadge } from '../core/idol';
import { Money, SettleMoney } from './num';
import { BadgeMark } from './BadgeMark';
import { settleBadge } from './badges';
import { blackPair, pendingSheets } from '../core/notebook';
import { alumniView } from '../core/alumni-night';
import type { GameState, Incident, IdolProfile, MonthReport, ReportPick, ReportWay, SettleSheet, TopicKind } from '../core/model';
import { act, R } from '../game';
import { REPORT_UI, repeatPicks, reportView, type TopicView } from '../core/month-report';
import { CompanyBook } from './Company';
import { signed } from '../core/settle-fmt';

type Run = (f: (s: GameState) => unknown) => void;
const nameOf = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? id;

/** 월말 결재 보고서(DEC-137): 책상 위 A4 한 장. 꼭지 셋을 골라 올리면 도장 + 붉은 펜 메모. 장부 · 손익 · 정산서 · 이달의 아이돌 · 목표는 아래 「첨부」. */
export function MonthBook({ s, rep, run, choose }: { choose: (inc: Incident, opt:string)=>void; s: GameState; rep: MonthReport; run: Run }) {
  const [showTypes,setTypes]=useState(false);
  const rows=reviewQueue(rep);
  const close=()=>run(x=>act.closeNotebook(x));
  const pending = pendingSheets(rep);
  const view = reportView(rep, R);
  const [picks, setPicks] = useState<ReportPick[]>([]);
  useEffect(() => { play('page'); }, []); // 노트북이 열릴 때 한 번
  const U = REPORT_UI;
  const n = view?.count ?? 3;
  const hasPrev = (s.reports ?? []).some((r) => r !== rep && r.submit);
  const sub = view?.submitted ?? null;
  const sheet = useRef<HTMLElement>(null);
  useEffect(() => { if (sub) sheet.current?.scrollIntoView({block:"start"}); }, [!!sub]);
  const toggle = (c: TopicView) => {
    const at = picks.findIndex((x) => x.kind === c.kind);
    if (at >= 0) setPicks(picks.filter((x) => x.kind !== c.kind));
    else if (picks.length < n) { play('tap'); setPicks([...picks, { kind: c.kind, way: 'plain' }]); }
  };
  const setWay = (kind: TopicKind, way: ReportWay) => setPicks(picks.map((x) => (x.kind === kind ? { ...x, way } : x)));
  const submit = () => run((x) => { const r = act.submitReport(x, picks); if (r.ok) play('moment'); return r; });
  const bp = blackPair(s, rep.day);
  const sheetNet = bp.companyNet; // 접은 첨부의 한 줄 요약(U15)
  const lines = sub ? sub.lines : picks.map((pk) => { const t = view!.topics.find((x) => x.kind === pk.kind)!; return { kind: pk.kind, name: t.name, text: pk.way === 'spin' ? t.spinText : t.text, way: pk.way }; });
  return (
    <div class="mbook mr">
      {showTypes&&rows.length>0&&<IdolReveal s={s} rows={rows} finish={close}/>}
      {view ? (
        <div class="mr-desk">
          <article ref={sheet} class={`mr-sheet ${sub ? 'sealed' : ''}`} aria-label={U.title}>
            <header class="mr-top">
              <div class="mr-titles">
                <h2 class="mr-title">{U.title}</h2>
                <p class="mr-meta">{rep.month}달째 · DAY {rep.day + 1}</p>
              </div>
              <div class="mr-sign" aria-label="결재란">
                <div class="mr-box"><span class="mr-role">{U.approverStaff}</span><span class="mr-seal" aria-hidden="true">{sub ? '✓' : ''}</span></div>
                <div class="mr-box"><span class="mr-role">{U.approverCeo}</span>
                  {sub && <span class={`mr-stamp st-${sub.stamp}`} role="img" aria-label={sub.stampLabel}>{sub.stampLabel}</span>}
                </div>
              </div>
            </header>
            <CashReview book={rep.book}/>
            <MonthRecap rep={rep}/>
            {view.carryHead && <p class="mr-carry">{view.carryHead}</p>}
            <h3 class="mr-headline">
              {lines[0] ? <><span class="mr-tag">{U.headline}</span>{lines[0].text}</> : <span class="mr-empty">{U.empty}</span>}
            </h3>
            <ol class="mr-items" aria-live="polite">
              {Array.from({ length: n }, (_, i) => {
                const l = lines[i];
                return <li key={i} class={l ? '' : 'slot'}>{l ? <><b class="mr-kind">{l.name}</b>{i === 0 ? "제목으로 보고" : l.text}
                  {!sub && <div class="rv-move">
                    <IconButton variant="inherit" disabled={!i} label={l.name+' 위로'} onClick={()=>setPicks(movePick(picks,i,-1))}>↑</IconButton>
                    <IconButton variant="inherit" disabled={i===lines.length-1} label={l.name+' 아래로'} onClick={()=>setPicks(movePick(picks,i,1))}>↓</IconButton>
                    <Button variant="inherit" onClick={()=>setPicks(picks.filter(p=>p.kind!==l.kind))}>{l.name} 빼기</Button>
                  </div>}</> : <span class="mr-empty" aria-hidden="true">—</span>}</li>;
              })}
            </ol>
            {sub && <Signature memo={sub.memo} stamp={sub.stamp}/>}
          </article>
        </div>
      ) : (
        <div class="mr-desk"><Ceo rep={rep} /></div>
      )}
      {view && !sub && (
        <section class="mr-pick" aria-label={U.pickHead}>
          <p class="mr-pick-head">보고할 항목을 골라 주세요.　{picks.length} / {n}</p>
          <p class="mr-hint">맨 위 문장이 제목이 돼요. 보고서에서 순서를 바꿀 수 있어요.</p>
          <ul class="mr-cards">
            {view.topics.map((c) => {
              const at = picks.findIndex((x) => x.kind === c.kind);
              const on = at >= 0;
              const full = !on && picks.length >= n;
              return (
                <li key={c.kind} class={`mr-card ${on ? 'on' : ''}`}>
                  <button class="mr-card-btn" aria-pressed={on} disabled={full} onClick={() => toggle(c)}>
                    <span class="mr-order" aria-hidden="true">{on ? at + 1 : ''}</span>
                    <span class="mr-card-body"><b class="mr-kind">{c.name}</b><span class="mr-card-text">{on && picks[at]?.way==='spin' ? c.spinText : c.text}</span>{c.fact && <span class="mr-fact">{c.fact}</span>}</span>
                  </button>
                  {on && c.spinnable && (
                    <div class="mr-ways" role="radiogroup" aria-label={U.wayHead}>
                      {(['plain', 'spin'] as const).map((w) => (
                        <button key={w} role="radio" aria-checked={picks[at]!.way === w} class={picks[at]!.way === w ? 'on' : ''} onClick={() => setWay(c.kind, w)}>{U[w]}</button>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <div class="mr-tools">
            <button disabled={!hasPrev} onClick={() => setPicks(repeatPicks(s, rep, R))}>{U.repeat}</button>
            <button disabled={picks.length === 0} onClick={() => setPicks([])}>{U.clear}</button>
          </div>
        </section>
      )}
      {view && !sub && <div class="mr-act">
        <button class="primary wide" disabled={picks.length !== n} onClick={submit}>{U.submit}　{picks.length} / {n}</button>
      </div>}
      {rep.notes.map((t) => <p key={t} class="mb-note">{t}</p>)}
      <section class="mr-attach" aria-label={U.attach}>
        <h3 class="mr-attach-head">{U.attach}</h3>
        <Attach label="회사 장부" sum={<Sum v={total(rep.book.in) - total(rep.book.out)} />}><Book rep={rep} /></Attach>
        <Attach label="회사 손익" sum={sheetNet === null ? undefined : <Sum v={sheetNet} />}><CompanyBook s={s} /></Attach>
        {(!view || sub) && <>
        <SettlementNotes s={s} rep={rep}/>
        <Attach label="정산서" flag={pending > 0} open={pending > 0 || !!sub && !!rep.sheets?.length} pend={pending} sum={bp.members ? <span class="mr-att-sum num">{bp.blackMembers}/{bp.members}명</span> : undefined}><Settle s={s} rep={rep} run={run} /></Attach>
        <FirstDeposits s={s} rep={rep} choose={choose} run={run}/>
        {s.career?.review?.month===rep.month&&<CareerDesk s={s} run={run} reviewOnly/>}
        <ProjectOffer key={rep.month} s={s} rep={rep} run={run}/>
        </>}
        <Attach label="이달의 아이돌"><Idols s={s} rep={rep} /></Attach>
        <Attach label="목표 장부" sum={<span class="mr-att-sum num">{rep.goals.filter((g) => g.done && !g.locked).length}/{rep.goals.filter((g) => !g.locked).length}</span>}><Goals rep={rep} /><Alumni s={s} /></Attach>
      </section>
      {(!view || sub) && <div class="mr-act">
        {pending > 0 && <p class="hint">{U.settleLocked}</p>}
        <button class="primary wide" disabled={pending > 0} onClick={() => rows.length?setTypes(true):close()}>{rows.length?"유형 확인 후 닫기":"노트북 닫기"}</button>
      </div>}
    </div>
  );
}

/** 접은 첨부 한 줄 요약의 돈(settle-fmt와 같은 「−241만원」 · 「+5만원」 모양, 줄면 빨강). */
function Sum({ v }: { v: number }) {
  return <span class={`mr-att-sum num ${v < 0 ? 'neg' : ''}`}>{signed(v)}</span>;
}

/** 접는 첨부. 열렸을 때만 안을 그림(정산서 입금 소리 · 큰 표를 미리 만들지 않음). */
function Attach({ label, flag, open, pend, sum, children }: { label: string; flag?: boolean; open?: boolean; pend?: number; sum?: ComponentChildren; children: ComponentChildren }) {
  const [on, setOn] = useState(!!open);
  useEffect(() => { if (open) setOn(true); }, [open]);
  return (
    <details class={`mr-att ${flag ? 'flag' : ''}`} open={on} onToggle={(e) => setOn((e.currentTarget as HTMLDetailsElement).open)}>
      <summary><span>{label}</span>{flag && <BadgeMark b={settleBadge(pend ?? 1)} />}{sum}</summary>
      {on && <div class="mr-att-body mb-body">{children}</div>}
    </details>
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

  const paid = rep.sheets?.some(r=>r.done && r.paid>0);
  useEffect(() => { if (!paid) return; const id = setTimeout(() => play('coin'), 260); return () => clearTimeout(id); }, [paid]);
  if (!rep.sheets) return <><p class="muted">데뷔 후 첫 정산에 한 번 반영할 준비비예요. 개인이 회사에 직접 낼 돈은 없어요.</p>
    {s.members.map(m=><p key={m.id}><b>{m.name}</b>　<Money v={R.notebook.deductions.debutAlbum+(preparationOf(m.id)?.amount??0)}/> · {preparationOf(m.id)?.label??'앨범 제작비'}</p>)}</>;
  return (
    <>
      <p class="hint">그룹 매출 <Money v={rep.sheets[0]?.revenue ?? 0} /> · 공동 매출은 균등 배분하고 개인 활동 몫은 참여자에게만 더해요. 남은 비용은 다음 달 수익에서 차감해요.</p>
      <BlackLine s={s} day={rep.day} />
      {rep.sheets.map((sh) => <Sheet key={sh.member} s={s} sh={sh} month={rep.month} run={run} />)}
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

function Sheet({ s, sh, run, month }: { s: GameState; sh: SettleSheet; run: Run; month:number }) {
  const jobs=projectsFor(s,month).filter(j=>j.member===sh.member);
  const solo=jobs.reduce((sum,j)=>sum+Math.round(j.fee*R.notebook.split.member),0);
  const flagged = sh.deductions.filter((d) => d.flagged && !d.fixed);
  const canChoose = !sh.done && flagged.length > 0;
  return (
    <div class={`sheet ${canChoose ? 'open' : ''}`}>
      <div class="sheet-head"><b>{nameOf(s, sh.member)} · {sh.done ? '완료' : '확인 필요'}</b>
        <span class={`num ${sh.result < 0 ? 'neg' : 'pos'}`}>{sh.done ? '손익' : '예상 손익'} <SettleMoney v={sh.result} sign /></span></div>
      <table class="mb-table">
        <tbody>
          <tr><td>그룹 배분액</td><td class="num"><SettleMoney v={sh.share-solo} pre="+" /></td></tr>
          {jobs.map(j=><tr key={j.id}><td>개인 · {j.title}</td><td class="num"><SettleMoney v={Math.round(j.fee*R.notebook.split.member)} pre="+" /></td></tr>)}
          {sh.deductions.map((d) => (
            <tr key={d.id} class={d.fixed ? 'fixed' : d.flagged ? 'flag' : ''}>
              <td>{d.id==='preparation' || d.id==='album' ? '최초 1회' : '공제'} · {d.label}{d.flagged && !d.fixed && <span class="flag-tag">회사가 낼 돈 같음</span>}{d.fixed && <span class="fix-tag">바로잡음</span>}</td>
              <td class="num">{d.fixed ? <s><SettleMoney v={d.amount} pre="−" /></s> : <SettleMoney v={d.amount} pre="−" />}</td>
            </tr>
          ))}
          {sh.carried > 0 && <tr><td>지난달 이월액</td><td class="num"><SettleMoney v={sh.carried} pre="−" /></td></tr>}
        </tbody>
      </table>
      {sh.done && sh.paid > 0 && <p class="small">입금 <SettleMoney v={sh.paid} /></p>}
      {sh.done && sh.result < 0 && <p class="small muted">다음 달 이월액　{Math.abs(sh.result).toLocaleString('ko-KR')}원</p>}
      {sh.choice==='fix' && <p>공제 {sh.deductions.filter(d=>d.fixed).length}건 바로잡음 · 회사 부담 <Money v={sh.deductions.reduce((sum,d)=>sum+(d.fixed?d.amount:0),0)}/></p>}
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
