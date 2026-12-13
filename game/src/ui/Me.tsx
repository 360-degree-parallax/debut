// OFFICE 매니저 탭에서 회사 장부와 담당 멤버 수첩으로 이동한다.
// 회사 상세는 [회사], 테마 · 저장(내보내기 · 불러오기) · 플레이 기록은 [설정]. 값은 notebook-view.ts, 분야 이름은 manager.ts COMPETENCES(이름 단일 출처).
import { useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { R } from '../game';
import { CompanyBook, CompanyPanel } from './Company';
import { DormPanel } from './Dorm';
import { PlayLogBox } from './PlayLogBox';
import { SaveBox } from './SaveBox';
import { ThemeSwitch } from './ThemeSwitch';
import { SHOP_UI } from './Attendance';
import { OfficeSummary } from './Office';
import { AgeGate } from './AgeGate';
import { freeChatAllowed } from '../core/aichat';
import { useWallet } from './wallet-store';
import { areaViews, goalViews, nbText, type SkillView } from './notebook-view';
import './notebook.css';

type Run = (f: (s: GameState) => unknown) => void;
type MeTab = 'home' | 'company' | 'settings';
const TABS: [MeTab, string][] = [['home', '매니저'], ['company', '회사'], ['settings', '설정']];

function Bar({ v, max = 100 }: { v: number; max?: number }) {
  const p = Math.max(0, Math.min(100, (v / max) * 100));
  return <span class={`bar ${p < 30 ? 'low' : ''}`}><span class="track"><span class="fill" style={{ width: `${p}%` }} /></span><em>{Math.round(v)}</em></span>;
}

/** goNote = 수첩 열기(홈 A: 하단 탭 줄에 수첩이 없으므로 OFFICE 안에서도 닿게). goMember = 그 멤버 수첩 쪽. */
export function MePane({ s, run, load, dev, reset, goNote, goMember }: { s: GameState; run: Run; load: (g: GameState) => void; dev: boolean; reset: () => void; goNote?: () => void; goMember: (id: string) => void }) {
  const [tab, setTab] = useState<MeTab>('home');
  const [age, setAge] = useState(false);
  if (age) return <section class="mgr pane pane-me me nb"><AgeGate back={() => setAge(false)} /></section>;
  return (
    <section class="mgr pane pane-me me nb">
      <div class="office-brand"><i class="pxi" data-i="tab-me" aria-hidden="true" />OFFICE<small>{s.company.name || '회사'}</small></div>
      <nav class="nb-tabs" role="tablist" aria-label="OFFICE">
        {TABS.map(([t, label]) => (
          <button key={t} role="tab" aria-selected={tab === t} class={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{label}</button>
        ))}
        {goNote && <button type="button" data-me-note onClick={goNote}>수첩 ›</button>}
      </nav>
      <div class="nb-body" key={tab}>
        {tab === 'home' && <Home s={s} goCompany={() => setTab('company')} goMember={goMember} />}
        {tab === 'company' && <CompanyPage s={s} run={run} />}
        {tab === 'settings' && (
          <>
            <AgeEntry open={() => setAge(true)} />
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

function AgeEntry({ open }: { open: () => void }) {
  const w = useWallet();
  const T = SHOP_UI.me;
  return (
    <button class="me-entry" onClick={open}>
      <span><b>{T.ageRow}</b><span class="sub">{w.age === null ? T.ageSubNone : freeChatAllowed(w, R.aiChat) ? T.ageSubOk : T.ageSubNo}</span></span>
    </button>
  );
}

function Home({ s, goCompany, goMember }: { s: GameState; goCompany: () => void; goMember: (id: string) => void }) {
  const [openArea, setOpenArea] = useState<string | null>(null);
  const areas = areaViews(s, R);
  const goals = goalViews(s, R);
  const doneN = goals.filter((g) => g.done).length;
  return (
    <>
      <OfficeSummary s={s} goMember={goMember} goCompany={goCompany} />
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

      <div class="small">인기 <Bar v={s.group.popularity} /> 팬덤 <Bar v={s.group.fandom} /></div>
      {s.checkpoint.result && <p class="small"><b>{s.checkpoint.name}</b>: {s.checkpoint.result}</p>}
      <h2>회사 손익</h2>
      <CompanyBook s={s} />
      <CompanyPanel s={s} run={run} />
      <DormPanel s={s} run={run} />
    </>
  );
}
