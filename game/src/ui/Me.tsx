// 「나」 탭(W06, DEC-102): 안쪽 탭 [현황][회사][설정]. 현황 = 기력 · 역량 5분야(펼치면 기술 셋) · 목표 장부 · 회사 돈 한눈.
// 회사 상세는 [회사], 테마 · 저장(내보내기 · 불러오기) · 플레이 기록은 [설정]. 값은 notebook-view.ts, 분야 이름은 manager.ts COMPETENCES(이름 단일 출처).
import { useState } from 'preact/hooks';
import { Money } from './num';
import type { GameState } from '../core/model';
import { R } from '../game';
import { CompanyBook, CompanyPanel } from './Company';
import { DormPanel } from './Dorm';
import { PlayLogBox } from './PlayLogBox';
import { SaveBox } from './SaveBox';
import { ThemeSwitch } from './ThemeSwitch';
import { Attendance, SHOP_UI } from './Attendance';
import { Shop } from './Shop';
import { AgeGate } from './AgeGate';
import { freeChatAllowed } from '../core/aichat';
import { attendBadge, useWallet } from './wallet-store';
import { takeMeRequest, useMeRequest } from './me-nav';
import { BadgeMark } from './BadgeMark';
import { areaViews, goalViews, moneyView, nbText, type SkillView } from './notebook-view';
import './notebook.css';

type Run = (f: (s: GameState) => unknown) => void;
type MeTab = 'home' | 'company' | 'settings';
type MePage = 'attend' | 'shop' | 'age' | null; // 출석 체크 · 상점(DEC-139) · 나이 확인(DEC-146): 안쪽 탭 대신 이 칸 전체를 쓰는 하위 화면
const TABS: [MeTab, string][] = [['home', '현황'], ['company', '회사'], ['settings', '설정']];

function Bar({ v, max = 100 }: { v: number; max?: number }) {
  const p = Math.max(0, Math.min(100, (v / max) * 100));
  return <span class={`bar ${p < 30 ? 'low' : ''}`}><span class="track"><span class="fill" style={{ width: `${p}%` }} /></span><em>{Math.round(v)}</em></span>;
}

/** goNote = 수첩 열기(홈 A: 하단 탭 줄에 수첩이 없으므로 사무실 안에서도 닿게). */
export function MePane({ s, run, load, dev, reset, goNote }: { s: GameState; run: Run; load: (g: GameState) => void; dev: boolean; reset: () => void; goNote?: () => void }) {
  const [tab, setTab] = useState<MeTab>('home');
  const [page, setPage] = useState<MePage>(null);
  const close = () => { setPage(null); scrollTo(0, 0); };
  useMeRequest(() => { const p = takeMeRequest(); if (p) setPage(p); }); // 윗줄 칩 · 출석 팝업이 연 요청(DEC-148 ③)
  if (page) {
    return (
      <section class="mgr pane pane-me me nb">
        {page === 'attend' ? <Attendance back={close} /> : page === 'age' ? <AgeGate back={close} /> : <Shop back={close} dev={dev} />}
      </section>
    );
  }
  return (
    <section class="mgr pane pane-me me nb">
      <nav class="nb-tabs" role="tablist" aria-label="나">
        {TABS.map(([t, label]) => (
          <button key={t} role="tab" aria-selected={tab === t} class={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{label}</button>
        ))}
        {goNote && <button type="button" data-me-note onClick={goNote}>수첩 ›</button>}
      </nav>
      <div class="nb-body">
        {tab === 'home' && <Home s={s} goCompany={() => setTab('company')} open={setPage} />}
        {tab === 'company' && <CompanyPage s={s} run={run} />}
        {tab === 'settings' && (
          <>
            <ThemeSwitch />
            <SaveBox s={s} load={load} dev={dev} />
            <PlayLogBox s={s} dev={dev} />
            <ResetBox reset={reset} />
          </>
        )}
      </div>
    </section>
  );
}

/** 처음부터 다시: 두 번 눌러 확정(실수 방지). 지금 판 저장은 지워지니 먼저 내보내기를 권함. */
function ResetBox({ reset }: { reset: () => void }) {
  const [ask, setAsk] = useState(false);
  return (
    <section class="savebox resetbox">
      <h2>처음부터 다시</h2>
      <p class="small muted">지금 판을 지우고 첫날부터 새로 시작한다. 이어 하고 싶으면 위에서 저장을 먼저 내보낸다.</p>
      {ask
        ? <div class="row">
            <button class="danger" onClick={() => { setAsk(false); reset(); }}>지우고 새로 시작</button>
            <button class="ghost" onClick={() => setAsk(false)}>그만두기</button>
          </div>
        : <div class="row"><button class="ghost" onClick={() => setAsk(true)}>초기화</button></div>}
    </section>
  );
}

function SkillRow({ k }: { k: SkillView }) {
  return (
    <li class="me-skill">
      <div class="me-sk-head"><b>{k.name}</b><span class="lv-n">{k.level}단계</span></div>
      <div class="small muted">경험 {k.xp}{k.next !== null ? ` / ${k.next}` : ''}{k.next === null ? ' · 최고 단계' : ''}</div>
      {k.unlock && <div class="small me-unlock"><span class="muted">다음 열림</span> {k.unlock.task} · {k.unlock.approach} <span class="muted">({k.unlock.need})</span></div>}
    </li>
  );
}

function Entries({ open }: { open: (p: MePage) => void }) {
  const w = useWallet();
  const b = attendBadge(w);
  const T = SHOP_UI.me;
  return (
    <div class="me-entries">
      <button class="me-entry" onClick={() => open('attend')}>
        <span><b>{T.attendRow}</b><span class="sub">{b ? T.attendSub : T.attendSubDone}</span></span>
        <BadgeMark b={b} />
      </button>
      <button class="me-entry" onClick={() => open('shop')}>
        <span><b>{T.shopRow}</b><span class="sub">{T.shopSub}</span></span>
      </button>
      <button class="me-entry" onClick={() => open('age')}>
        <span><b>{T.ageRow}</b><span class="sub">{w.age === null ? T.ageSubNone : freeChatAllowed(w, R.aiChat) ? T.ageSubOk : T.ageSubNo}</span></span>
      </button>
    </div>
  );
}

function Home({ s, goCompany, open }: { s: GameState; goCompany: () => void; open: (p: MePage) => void }) {
  const [openArea, setOpenArea] = useState<string | null>(null);
  const areas = areaViews(s, R);
  const goals = goalViews(s, R);
  const m = moneyView(s);
  const doneN = goals.filter((g) => g.done).length;
  return (
    <>
      <Entries open={open} />
      <div class="me-energy"><b>기력</b><Bar v={s.manager.energy} /></div>
      <h2>역량</h2>
      <p class="hint nb-hint">{nbText('me', 'areaHint')}</p>
      <ul class="me-areas">
        {areas.map((a) => {
          const on = openArea === a.id;
          return (
            <li key={a.id} class={on ? 'on' : ''}>
              <button class="me-area" aria-expanded={on} onClick={() => setOpenArea(on ? null : a.id)}>
                <b>{a.name}</b>
                <span class="lv" aria-label={`${a.level}단계`}>{'●'.repeat(a.level)}{'○'.repeat(5 - a.level)}</span>
                <span class="me-caret" aria-hidden="true">{on ? '▲' : '▼'}</span>
              </button>
              {on && <ul class="me-skills">{a.skills.map((k) => <SkillRow key={k.id} k={k} />)}</ul>}
            </li>
          );
        })}
      </ul>
      <h2>목표 장부 <span class="muted small">{doneN}/{goals.length}</span></h2>
      <p class="hint nb-hint">{nbText('me', 'goalsHint')}</p>
      <ul class="goals">
        {goals.map((g) => (
          <li key={g.id} class={g.locked ? 'locked' : g.done ? 'done' : ''}>
            <span class="gmark" aria-hidden="true">{g.locked ? '–' : g.done ? '✓' : '○'}</span>
            <span>{g.label}</span>
            {g.locked && <span class="muted small">데뷔 뒤</span>}
          </li>
        ))}
      </ul>
      <h2>돈</h2>
      <div class="mb-sum me-money">
        <div><span class="muted small">잔고</span><b><Money v={m.balance} /></b></div>
        <div><span class="muted small">이달 손익</span><b class={m.monthNet === null ? '' : m.monthNet < 0 ? 'neg' : 'pos'}>{m.monthNet === null ? '아직 없음' : <Money v={m.monthNet} sign />}</b></div>
        <div><span class="muted small">정산 흑자</span><b>{m.blackMembers ? `${m.blackMembers}/${m.members}명` : '아직 없음'}</b></div>
      </div>
      <button class="me-more" onClick={goCompany}>회사 자세히</button>
    </>
  );
}

function CompanyPage({ s, run }: { s: GameState; run: Run }) {
  return (
    <>
      <h2 class="t1">회사 · 그룹</h2>
      <p class="hint nb-hint">{nbText('me', 'companyHint')}</p>
      <div class="small">{s.company.name || '회사'} · {s.company.tier}</div>
      {s.naming?.group && <div class="small">그룹 이름 <b>{s.group.name}</b>{s.naming.fandomName ? <> · 팬덤 이름 <b>{s.naming.fandomName}</b></> : null}</div>}
      <div class="small">신임(가안) <Bar v={s.company.trust} /></div>
      <div class="small">인기 <Bar v={s.group.popularity} /> 팬덤 <Bar v={s.group.fandom} /> 여론 <Bar v={s.group.opinion} /></div>
      {s.checkpoint.result && <p class="small"><b>{s.checkpoint.name}</b>: {s.checkpoint.result}</p>}
      <h2>회사 손익</h2>
      <CompanyBook s={s} />
      <CompanyPanel s={s} run={run} />
      <DormPanel s={s} run={run} />
    </>
  );
}
