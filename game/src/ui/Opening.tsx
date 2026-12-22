import { submitOnEnter } from './start-form';
import { FirstCounts } from './Review';
import {beginTutorialB,shortIntro} from '../core/tutorial-b';

import { points } from '../core/points';
import { promoPoint } from '../core/signpost';
// 창업 시작 흐름 화면: 프롤로그 · 데뷔조 셀렉(DEC-081) · 보충 캐스팅(후보 카드) · 7일째 대표 첫 주 보고. 엔진 상태를 읽어 그리기만 한다.
// 셀렉 후보는 selectView, 보충 후보는 candidateView로만 받는다 — 둘 다 도트 얼굴 · 첫인상 단어 · 면접 답뿐(DEC-081, 숫자 · 포텐 없음).
import { vnClock } from './vn-logic';
import type { ComponentChildren } from 'preact';
import { NpcFace, npcHas } from './Npc';
import { useId, useState } from 'preact/hooks';
import { needText } from '../core/manager';
import { CAST_ROUTES, type CastRoute, type GameState, type WeekReport } from '../core/model';
import {
  OPENING_TEXT, SELECT_QUESTIONS, askCandidate, candidateView, featureOpen, teamSize, minutesLeft, routeBlock, selectViews, teamIntroView, weekReportText,
  type CastBlock,
} from '../core/opening';
import { act, R, F as calendarFixture, enterMain } from '../game';
import { fixedIntroView, fixedOf } from '../core/fixed4';
import { StartForm } from './StartForm';
import { managerNamed, PRO_ANSWER, PRO_GENDER, tutFlags, tutScene, tutView, type TutView } from '../core/tutscene';
import { TutScene } from './TutScene';
import { NAMING_TEXT, cleanName } from '../core/naming';
import { Face, MemberFace } from './Face';
import { BodySprite } from './BodySprite';
import { hasArt } from '../art';
import { FW } from '../core/firstweek';
import { VnStage, type VnCast, type VnLine } from './VnStage';
import { RosterPixel } from './RosterPixel';
import { ProfileCard } from './Profile';
import './opening.css';
import './report-a.css';
import './company.css';
import { Dur, Money, Num } from './num';
import { OFFICE_BG } from './new-art';

type Run = (f: (s: GameState) => unknown) => void;

// ── 프롤로그 ───────────────────────────────────────
// 비주얼 노벨 장면(VnStage). 줄은 모두 data(opening.json prologue.office · naming.json company)에서 오고, 입력 칸 · 버튼은 마지막 줄 뒤 선택지 칸에 뜸.
// 엔진 호출(act.nameCompany · act.prologue)과 검사(cleanName)는 예전 카드 때와 같다.
const PRO_BG = OFFICE_BG;
const CEO: VnCast[] = [{ id: 'ceo', kind: 'npc' }];
const ceoLine = (text: string): VnLine => ({ who: 'ceo', name: '대표', text });

export function Prologue({ run }: { run: Run }) {
  const P = OPENING_TEXT.prologue;
  const [step, setStep] = useState(1); // (톡 장면은 뺌, 사용자 2026-12-12) 1 사무실 · 이름 → 2 회사 이름(DEC-091) → 3 질문
  const [name, setName] = useState('');
  const [co, setCo] = useState('');
  const [coErr, setCoErr] = useState<string | null>(null);
  const C = NAMING_TEXT.company;
  const coOk = () => { const c = cleanName(co, R); if (!c.ok) { setCoErr(c.error); return; } setCo(c.name); setCoErr(null); setStep(3); };
  const nameOk = !!name.trim();
  const stage = (key: string, art: string, chapter: string, lines: VnLine[], choices: ComponentChildren) => (
    <VnStage key={key} class="prologue" attrs={{ 'data-step': key }} controls={false} label={lines.map((l) => l.text).join(' ')}
      bg={hasArt(PRO_BG) ? PRO_BG : null} art={art} chapter={chapter} cast={CEO} lines={lines} choices={choices} />
  );
  if (step === 1) {
    return stage('1', 'prologue/office', '상가 2층', P.office.map((l: { who: string; text: string; mood?: string }) => ({ who: l.who, name: l.who ? '대표' : '', text: l.text, mood: l.mood })), (
      <>
        <label class="pro-field">
          <span class="pro-cap">이름</span>
          <input value={name} maxLength={12} placeholder="매니저 이름" aria-label="이름"
            onInput={(e) => setName((e.target as HTMLInputElement).value)}
            onKeyDown={(e) => { if (submitOnEnter(e) && nameOk) setStep(2); }} />
        </label>
        <button class="primary big" disabled={!nameOk} onClick={() => setStep(2)}>서류를 낸다</button>
      </>
    ));
  }
  if (step === 2) {
    return stage('2', 'prologue/company', '회사 이름', C.ceo.map(ceoLine), (
      <>
        <div class="pro-picks" role="group" aria-label="보기 이름">
          {C.suggestions.map((n) => (
            <button key={n} class={`pro-pick ${co === n ? 'on' : ''}`} aria-pressed={co === n} onClick={() => { setCo(n); setCoErr(null); }}>{n}</button>
          ))}
        </div>
        <label class="pro-field">
          <span class="pro-cap">직접 쓰기</span>
          <input value={co} maxLength={R.naming.maxLen + 4} placeholder="회사 이름" aria-label="회사 이름 직접 쓰기"
            onInput={(e) => { setCo((e.target as HTMLInputElement).value); setCoErr(null); }}
            onKeyDown={(e) => { if (submitOnEnter(e) && co.trim()) coOk(); }} />
        </label>
        {coErr && <p class="err small" role="alert">{coErr}</p>}
        <button class="primary big" disabled={!co.trim()} onClick={coOk}>이 이름으로 한다</button>
      </>
    ));
  }
  return stage('3', 'prologue/question', '대표', [ceoLine(C.after.replace('{회사}', co)), ceoLine(P.question)], (
    <div class="opts">
      {P.answers.map((a) => (
        <button key={a.id} class="opt big" onClick={() => run((x) => { act.nameCompany(x, co); act.prologue(x, name, 'f', a.id); })}>{a.label}</button>
      ))}
    </div>
  ));
}

// ── 캐스팅 ─────────────────────────────────────────
const BLOCK_TEXT: Record<CastBlock, string> = {
  닫힘: '아직 안 열림',
  단계: '지금은 못 함',
  시간: '오늘 시간이 모자람',
  잔고: '잔고가 모자람',
  기술: needText(R.opening.released.need),
  '후보 없음': '더 만날 사람이 없음',
  '빈자리 없음': '데뷔조가 다 있음',
  '오늘 후보': '',
};

function routeCost(r: CastRoute): ComponentChildren {
  const C = R.opening;
  if (r === 'street') return <><Dur min={C.street.minutes} /> · <Money v={C.street.cost} /></>;
  if (r === 'audition') return <>하루 전부 · 대관비 <Money v={C.audition.fee} /></>;
  return <><Dur min={C.released.minutes} /> · {needText(C.released.need)}</>;
}

export function Casting({ s, run }: { s: GameState; run: Run }) {
  const o = s.opening!;
  const routes = CAST_ROUTES.filter((r) => featureOpen(s, r, R));
  const canAct = s.phase === 'morning' || s.phase === 'queue';
  if (!routes.length || (s.members.length >= teamSize(s, R) && !o.offers.length)) return null; // 보충용: 빈자리가 있을 때만
  const RT = OPENING_TEXT.routes as Record<CastRoute, { name: string; desc: string }>;
  return (
    <div class="casting">
      <h2>보충 캐스팅 <span class="muted">데뷔조 {s.members.length}/{teamSize(s, R)} · 오늘 남은 시간 <Dur min={Math.max(0, minutesLeft(s, R))} /></span></h2>
      {canAct && (
        <div class="routes">
          {routes.map((r) => {
            const b = routeBlock(s, r, R);
            return (
              <button key={r} class="route" disabled={!!b} onClick={() => run((x) => act.cast(x, r))}>
                <b>{RT[r].name}</b>
                <span class="small">{RT[r].desc}</span>
                <span class="muted small">{routeCost(r)}{o.pools[r].length ? '' : ' · 남은 후보 없음'}</span>
                {b && <span class="lock">{BLOCK_TEXT[b]}</span>}
              </button>
            );
          })}
        </div>
      )}
      {o.offers.length > 0 && (
        <>
          <h3>만난 후보 <span class="muted">오늘 밤까지 정해야 한다. 안 정하면 다른 회사로 간다.</span></h3>
          <p class="hint">실력은 겉으로 안 보인다. 첫인상과 몇 마디 답으로 정한다.</p>
          <div class="cands">
            {o.offers.map((c) => <CandidateCard key={c.member.id} s={s} run={run} id={c.member.id} />)}
          </div>
        </>
      )}
    </div>
  );
}

function CandidateCard({ s, run, id }: { s: GameState; run: Run; id: string }) {
  const c = s.opening!.offers.find((x) => x.member.id === id)!;
  const v = candidateView(s, c, R);
  const full = s.members.length >= teamSize(s, R);
  const asked = new Set(v.answers.map((a) => a.q));
  return (
    <div class="cand">
      <div class="sel-who cand-who">
        <Face face={v.face} size={48} />
        <div>
          <div class="cand-head"><b>{v.name}</b><span class="muted small">{v.routeHint}</span></div>
          <div class="sel-chips">{v.words.map((w) => <span key={w} class="chip">{w}</span>)}</div>
        </div>
      </div>
      {v.answers.length > 0 && (
        <ul class="sel-qa cand-qa">
          {v.answers.map((a) => <li key={a.q}><span class="q">{a.label}</span><span class="a">{a.text}</span></li>)}
        </ul>
      )}
      {v.left > 0
        ? <div class="sel-qs" aria-label={`질문 ${v.left}번 남음`}>
            <span class="muted small cand-left">물어볼 수 있는 것 {v.left === 1 ? '하나' : v.left === 2 ? '둘' : '셋'}</span>
            {SELECT_QUESTIONS.filter((q) => !asked.has(q.id)).map((q) => (
              <button key={q.id} class="sel-q" onClick={() => run((x) => askCandidate(x, id, q.id, R))}>{q.label}</button>
            ))}
          </div>
        : <p class="muted small">더 물을 틈은 없다.</p>}
      {v.hurt && <p class="small cand-hurt">전 소속사 이야기를 꺼내면 표정이 굳는다.</p>}
      <div class="row">
        <button class="primary big" disabled={full} onClick={() => run((x) => act.sign(x, id))}>데뷔조에 넣는다</button>
        <button class="big" onClick={() => run((x) => act.pass(x, id))}>보낸다</button>
      </div>
      {full && <p class="err">데뷔조 {teamSize(s, R)}명이 다 있다.</p>}
    </div>
  );
}


// 도트 얼굴은 ./Face로 옮김(DEC-100 P0-1). 예전 import 길을 위해 다시 내보냄.
export { DotFace } from './Face';

/** 면접 답 글 「말」 몸짓 → 말풍선 · 몸짓 줄로 나눔(새 글 없음). */
function splitAnswer(t: string): { line: string; manner: string } {
  const m = /^「([\s\S]*)」\s*([\s\S]*)$/.exec(t);
  return m ? { line: m[1]!, manner: m[2]! } : { line: t, manner: '' };
}

// ── 데뷔조 셀렉(DEC-081 · DEC-100 P0-1) ─────────────
// 목록 줄마다 얼굴 · 첫인상 · 선발/해제 버튼(상세를 안 열어도 넣고 뺌) · 위에 고른 5명 칸. 면접은 큰 얼굴 + 말풍선.
export function Selection({ s, run }: { s: GameState; run: Run }) {
  const T = OPENING_TEXT.select;
  const n = R.opening.debutTeamSize;
  const sel = s.opening!.select!;
  const views = selectViews(s, R);
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false); // 확정 두 번 누름 막기(엔진도 '단계'로 막음)
  const v = open ? views.find((x) => x.id === open) : undefined;
  const asked = (id: string, q: string) => sel.asked.some((a) => a.cand === id && a.q === q);
  const full = sel.picked.length >= n;
  const toggle = (id: string) => { setErr(null); run((x) => { act.togglePick(x, id); }); };
  return (
    <section class="select">
      <div class="sel-head">
        <h2>{T.title}</h2>
        <span class="sel-count"><b>{sel.picked.length}</b>/{n}명 · 질문권 <b>{sel.left}</b></span>
      </div>
      <ol class="sel-tray" aria-label={`고른 데뷔조 ${sel.picked.length}/${n}명`}>
        {Array.from({ length: n }, (_, i) => {
          const c = views.find((x) => x.id === sel.picked[i]);
          return (
            <li key={c?.id ?? `empty-${i}`}>
              {c
                ? <button class={`sel-slot ${open === c.id ? 'cur' : ''}`} onClick={() => { setOpen(c.id); setErr(null); }} aria-label={`${c.name} 면접 보기`}>
                    <Face face={c.face} size={32} /><span>{c.name}</span>
                  </button>
                : <span class="sel-slot empty" aria-label="빈자리"><i aria-hidden="true" /><span>빈자리</span></span>}
            </li>
          );
        })}
      </ol>
      {!v && (
        <>
          <div class="sel-intro">{T.intro.map((t) => <p key={t}>{t}</p>)}</div>
          <ul class="sel-grid">
            {views.map((c) => (
              <li key={c.id} class={`sel-row ${c.picked ? 'on' : ''}`}>
                <button class="sel-open" onClick={() => { setOpen(c.id); setErr(null); }} aria-label={`${c.name} 면접 보기`}>
                  <span class="roster-pixel-frame roster-pixel-list"><RosterPixel id={c.id} kind="portrait" fallback={<Face face={c.face} size={36} />} /></span>
                  <span class="sel-body">
                    <b>{c.name}{c.picked && <span class="sel-mark"> · 데뷔조</span>}</b>
                    <span class="sel-words">{c.words.join(' · ')}</span>
                    <span class="sel-asked">{c.answers.length > 0 ? `면접 ${c.answers.length}` : '면접 보기'}</span>
                  </span>
                </button>
                <button class="sel-pick" aria-pressed={c.picked} disabled={!c.picked && full}
                  aria-label={c.picked ? `${c.name} 해제` : `${c.name} 선발`} onClick={() => toggle(c.id)}>
                  {c.picked ? '해제' : '선발'}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {v && (
        <div class="sel-detail">
          <button class="link sel-back" onClick={() => setOpen(null)}>← 여덟 명 다시 보기</button>
          <div class="sel-who">
            <div class="sel-pics"><span class="roster-pixel-frame roster-pixel-detail"><RosterPixel id={v.id} kind="portrait" fallback={<Face face={v.face} size={64} />} /></span><BodySprite id={v.id} scale={2} className="body-stand" /></div>
            <div>
              <b class="sel-name">{v.name}{v.picked && <span class="sel-mark"> · 데뷔조</span>}</b>
              <div class="sel-chips">{v.words.map((w) => <span key={w} class="chip">{w}</span>)}</div>
            </div>
          </div>
          <ul class="sel-qa sel-talk">
            {v.answers.length === 0 && <li class="muted small">아직 묻지 않았다.</li>}
            {v.answers.map((a) => {
              const { line, manner } = splitAnswer(a.text);
              return (
                <li key={a.q}>
                  <p class="sel-bub me">{a.label}</p>
                  <p class="sel-bub them"><span class="sel-bub-who">{v.name}</span>{line}</p>
                  {manner && <p class="sel-manner">{manner}</p>}
                </li>
              );
            })}
          </ul>
          {sel.left > 0
            ? <div class="sel-qs" aria-label={`질문권 ${sel.left}번 남음`}>
                {SELECT_QUESTIONS.filter((q) => !asked(v.id, q.id)).map((q) => (
                  <button key={q.id} class="sel-q" onClick={() => run((x) => act.ask(x, v.id, q.id))}>{q.label}</button>
                ))}
              </div>
            : <p class="hint small">{T.asked}</p>}
          <button class="sel-toggle big wide" aria-pressed={v.picked} disabled={!v.picked && full} onClick={() => toggle(v.id)}>
            {v.picked ? '데뷔조에서 해제' : full ? `데뷔조 ${n}명이 찼다` : '데뷔조에 선발'}
          </button>
        </div>
      )}
      <div class="sel-foot">
        {!v && <p class="hint small">{T.hint}</p>}
        <button class="primary big wide sel-confirm" disabled={busy || sel.picked.length !== n}
          onClick={() => { if (busy) return; setBusy(true); run((x) => { const e = act.confirmTeam(x); setErr(e); if (e) setBusy(false); }); }}>
          {sel.picked.length === n ? T.confirm : `${n - sel.picked.length}명 더 고른다`}
        </button>
        {err && <p class="err">못 정함: {err}</p>}
      </div>
    </section>
  );
}

// ── 첫날: 팀 소개 카드 + 첫 상호작용 유도(DEC-100 P0-1) ──
// 셀렉을 마친 날(업무 큐가 열리기 전)의 오늘 장면. 글은 data/opening.json select.teamCard(자리글, Codex가 씀).
// 멤버를 누르면 프로필 카드(선물하기 포함, 있던 기능) — 아직 아무도 안 열었으면 한 명을 짚어 줌. 강제는 아님.
export function FirstDayTeam({ s, run }: { s: GameState; run: Run }) {
  const T = OPENING_TEXT.select;
  const v = teamIntroView(s, R);
  const [prof, setProf] = useState<string | null>(null);
  const lines = s.briefing.length ? s.briefing : T.firstDay;
  const meet = (id: string) => { setProf(id); if (!s.opening?.met?.includes(id)) run((x) => act.meet(x, id)); };
  return (
    <div class="scene first-day">
      {prof && s.members.some((m) => m.id === prof) && <ProfileCard s={s} id={prof} run={run} onClose={() => setProf(null)} />}
      <div class="scene-text">{lines.map((l, i) => <p key={i}>{l}</p>)}</div>
      {v && (
        <div class="team-intro" aria-label="데뷔조 소개">
          <h2>우리 데뷔조 <span class="muted">{v.members.length}명</span></h2>
          {v.lead && <p class="ti-lead">{v.lead}</p>}
          <ul class="ti-list">
            {v.members.map((m) => (
              <li key={m.id}>
                <button class={`ti-member ${v.nudge === m.id ? 'nudge' : ''}`} onClick={() => meet(m.id)} aria-label={`${m.name} 프로필 보기`}>
                  <Face face={m.face} size={44} />
                  <span class="ti-body">
                    <span class="ti-name"><b>{m.name}</b>{m.position && <span class="muted small">{m.position}</span>}{v.nudge === m.id && <span class="ti-tag">먼저 보기</span>}</span>
                    {m.words.length > 0 && <span class="ti-words">{m.words.join(' · ')}</span>}
                    <span class="ti-greet">{m.greet}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {v.nudgeText && <p class={`ti-nudge ${v.nudge ? 'on' : ''}`} role="status">{v.nudgeText}</p>}
        </div>
      )}
      <ol class="choices">
        <li>
          <button class="choice k-go" onClick={() => run((x) => { act.start(x); act.endDay(x); })}>
            <span class="c-no" aria-hidden="true">1</span>
            <span class="c-body"><span class="c-label">{T.endFirstDay}</span></span>
          </button>
        </li>
      </ol>
    </div>
  );
}

// ── 새 저장 첫 출근 · 단체 인사(DEC-114, 07-ideation/first-two-days-tutorial-flow.md (지움 — git 기록) 화면 1 · 2) ──
// 네 명은 이미 배정됨. 소개 버튼은 화면만 넘기고(기록만 저장), 「안내 건너뛰기」도 일정 · 재화를 안 바꿈. 프로필은 선택 — 닫으면 같은 화면.
/** 첫 출근 · 단체 인사: Codex 대본으로 시작한 판은 대본 화면(ScriptIntro), 옛 저장 · 시험 시작은 예전 화면. */
export function FixedIntro({ s, run }: { s: GameState; run: Run }) {
  return fixedIntroView(s)?.script ? <ScriptIntro s={s} run={run} /> : <FixedIntroLegacy s={s} run={run} />;
}

function FixedIntroLegacy({ s, run }: { s: GameState; run: Run }) {
  const v = fixedIntroView(s);
  const [prof, setProf] = useState<string | null>(null);
  const [nm, setNm] = useState('');
  const [nmErr, setNmErr] = useState<string | null>(null);
  if (!v) return null;
  const submit = () => {
    const c = cleanName(nm, R);
    if (!c.ok) { setNmErr(c.error); return; }
    run((x) => { const e = act.t4.nameGroup(x, c.name); if (e) setNmErr(e); });
  };
  const meet = (id: string) => { setProf(id); if (!s.opening?.met?.includes(id)) run((x) => act.meet(x, id)); };
  const T4_BG = OFFICE_BG;
  const castIds: VnCast[] = v.step === 'door' ? [{ id: 'ceo', kind: 'npc' }] : s.members.map((m) => ({ id: m.id, kind: 'member' as const }));
  // 해설 → (대표 줄) → 첫 인사에서는 멤버가 한 줄씩 말함(카드에 있던 인사 글을 그대로 대사로)
  const lines = [{ who: '', name: '', text: v.narration }, ...v.lines.map((l) => ({ who: l.who, name: l.role, text: l.text })), ...v.members.map((m) => ({ who: m.id, name: m.name, text: m.greet }))];
  return (
    <VnStage state={s}
      key={v.step}
      controls={v.step !== 'name'}
      label={v.narration}
      class="first-day t4-intro"
      attrs={{ 'data-step': v.step }}
      bg={hasArt(T4_BG) ? T4_BG : null}
      art={`intro/${v.step}`}
      chapter={FW.ui.vn.chapterIntro}
      clock={vnClock(s)}
      cast={castIds}
      lines={lines}
      choices={(
        <>
          {v.members.length > 0 && (
            <div class="team-intro" aria-label="담당 네 명">
              <h2>우리 팀 <span class="muted">{v.members.length}명</span></h2>
              <ul class="ti-list t4-four">
                {v.members.map((m) => (
                  <li key={m.id}>
                    <button class="ti-member" onClick={() => meet(m.id)} aria-label={`${m.name} 프로필 보기`}>
                      <span class="roster-pixel-frame roster-pixel-list ti-body-px"><BodySprite id={m.id} scale={2} fallback={<RosterPixel id={m.id} kind="portrait" fallback={<Face face={m.face} size={44} />} />} /></span>
                      <span class="ti-body">
                        <span class="ti-name"><b>{m.name}</b>{m.position && <span class="muted small">{m.position}</span>}</span>
                        <span class="ti-greet">{m.greet}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {v.step === 'name' && v.name && (
            <label class="pro-field t4-name">
              <span class="nm-row">
                <input value={nm} maxLength={v.name.maxLen + 4} placeholder={v.name.placeholder} aria-label={v.name.placeholder}
                  onInput={(e) => { setNm((e.target as HTMLInputElement).value); setNmErr(null); }}
                  onKeyDown={(e) => { if (submitOnEnter(e)) submit(); }} />
                <button class="primary" disabled={!nm.trim()} onClick={submit}>{v.name.confirm}</button>
              </span>
              {nmErr && <p class="err small" role="alert">{nmErr}</p>}
            </label>
          )}
          {v.step === 'named' && v.name && (
            <div class="rcard g-none t4-name-card" role="status">
              <div class="rc-head"><b>{v.name.title}</b></div>
              <div class="rc-body"><p><b>{s.group.name}</b></p><p>{v.name.text}</p></div>
            </div>
          )}
          {v.step !== 'name' && (
            <ol class="choices">
              <li>
                <button class="choice k-go" onClick={() => run((x) => (v.step === 'door' ? act.t4.next(x) : act.t4.done(x, false)))}>
                  <span class="c-no" aria-hidden="true">1</span>
                  <span class="c-body"><span class="c-label">{v.open}</span></span>
                </button>
              </li>
              {(v.step === 'door' || v.step === 'greet') && (
                <li>
                  <button class="choice k-back" onClick={() => run((x) => act.t4.done(x, true))}>
                    <span class="c-no" aria-hidden="true">2</span>
                    <span class="c-body"><span class="c-label">{v.skip}</span></span>
                  </button>
                </li>
              )}
            </ol>
          )}
        </>
      )}
    >
      {prof && s.members.some((m) => m.id === prof) && <ProfileCard s={s} id={prof} run={run} onClose={() => setProf(null)} />}
    </VnStage>
  );
}


// ── Codex 대본 프롤로그 · 소개(DAY 1) ───────────────────
const rawView = (s: GameState, id: string): TutView => tutView(s, R, tutScene(id)!);
const BLANK: TutView = { id: 'd1.blank', slot: 'intro', art: 'tut/office', chapter: 'DAY 1', lines: [], choice: null, after: [], end: null, rec: false };

/** 본편 시작 전 등록. 기존 그룹명은 다시 묻지 않는다. */
export function Prologue4({ s, run }: { s: GameState; run: Run }) {
  if (s.opening?.stage==='play') return <StartForm run={run} group/>;
  const ready = !!tutFlags(s)[PRO_GENDER];
  const second = fixedOf(s)?.reading?.scene === 'd1.pro-b' || !!tutFlags(s)[PRO_ANSWER];
  if (!ready) return <StartForm run={run} />;
  if (!second) return <TutScene s={s} v={rawView(s, 'd1.pro-a')} run={run} keep controls={false} onEnd={() => run(x => { fixedOf(x)!.reading = { scene: 'd1.pro-b', page: 0, furthest: 0 }; })} />;
  return <TutScene s={s} v={rawView(s, 'd1.pro-b')} run={run} keep controls={false} onEnd={() => run((x) => { if(act.tut.finishPrologue(x)) beginTutorialB(x,calendarFixture); })} endLabel="연습실로 가기" />;
}

function NameField({ side, maxLen, onSubmit }: {
  side: 'manager' | 'team'; maxLen: number; onSubmit: (raw: string) => string | null;
}) {
  const [nm, setNm] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const id = useId();
  const team = side === 'team';
  const submit = () => { if (nm.trim()) setErr(onSubmit(nm)); };
  return (
    <div class="pro-field t4-name name-pass" data-side={side}>
      <span class="name-pass-strap" aria-hidden="true">{!team && <i>ILSHIN</i>}</span>
      <span class="name-pass-clip" aria-hidden="true" />
      <div class="name-pass-brand"><span>✦ 일신기획</span><b>{team ? 'STAFF　/　02' : 'STAFF'}</b></div>
      {!team && <img class="name-pass-photo" src="art/manager-id.png" alt="매니저 증명사진" />}
      <div class="nm-row">
        <label for={id}>{team ? '담당 팀' : '매니저 이름'}</label>
        <input id={id} value={nm} maxLength={maxLen + 4} placeholder={team ? '팀 이름을 입력하세요' : '이름 입력'}
          aria-invalid={!!err} aria-describedby={err ? id + '-error' : undefined} autocomplete="off"
          onInput={(e) => { setNm(e.currentTarget.value); setErr(null); }}
          onKeyDown={(e) => { if (submitOnEnter(e)) submit(); }} />
        <button type="button" class="primary" disabled={!nm.trim()} onClick={submit}>{team ? '팀 등록하기' : '이름 알려주기'}</button>
        {!team && <span class="name-pass-meta" aria-hidden="true"><span>MANAGEMENT</span><span>NO. 001</span></span>}
      </div>
      <span class="name-pass-bars" aria-hidden="true" />
      {err && <p id={id + '-error'} class="err small" role="alert">{err}</p>}
    </div>
  );
}

function TeamCards({ v, meet }: { v: NonNullable<ReturnType<typeof fixedIntroView>>; meet: (id: string) => void }) {
  return (
    <div class="meet-profiles" role="group" aria-label="멤버 프로필">
      <span>프로필</span>
      {v.members.map(m => (
        <button key={m.id} type="button" onClick={() => meet(m.id)} aria-label={m.name + " 프로필 보기"}>{m.name}</button>
      ))}
    </div>
  );
}

/** 새 저장 DAY 1 소개(Codex 대본): 문 앞 → 연습실 전화(매니저 이름) → 첫 만남 → 그룹 이름 → 단체 인사와 촬영 선택 → 이름 카드. 「안내 건너뛰기」는 이름 칸 두 개만 남김. */
function ScriptIntro({ s, run }: { s: GameState; run: Run }) {
  const v = fixedIntroView(s)!;
  const f = fixedOf(s)!;
  const [skipName, setSkipName] = useState(false);
  const scene = f.reading?.scene;
  const sub = skipName ? 'skipname' : scene === 'd1.call' ? 'call' : scene === 'd1.call-b' ? 'callb' : 'door';
  const enterCall = (scene: 'd1.call' | 'd1.call-b') => run(x => {
    fixedOf(x)!.reading = { scene, page: 0, furthest: 0 };
  });
  const [prof, setProf] = useState<string | null>(null);
  const meet = (id: string) => { setProf(id); if (!s.opening?.met?.includes(id)) run((x) => act.meet(x, id)); };
  const named = managerNamed(s);
  const managerField = (after: () => void) => (
    <NameField key="manager" side="manager" maxLen={R.naming.maxLen}
      onSubmit={(raw) => { const c = cleanName(raw, R); if (!c.ok) return c.error; let e: string | null = null; run((x) => { e = act.tut.nameManager(x, c.name); }); if (!e) after(); return e; }} />
  );
  let stage;
  if (v.step === 'door') {
    if (sub === 'door') {
      stage = (
        <TutScene cls="first-day t4-intro" step={v.step} s={s} v={rawView(s, 'd1.door')} run={run} keep hideEnd
          extra={(
            <ol class="choices">
              <li><button class="choice k-go" onClick={() => enterCall('d1.call')}><span class="c-no" aria-hidden="true">1</span><span class="c-body"><span class="c-label">{v.open}</span></span></button></li>
              <li><button class="choice k-back" onClick={() => (named ? run(x => {act.t4.done(x,true); enterMain(x)}) : setSkipName(true))}><span class="c-no" aria-hidden="true">2</span><span class="c-body"><span class="c-label">{v.skip}</span></span></button></li>
            </ol>
          )} />
      );
    } else if (sub === 'call') {
      stage = <TutScene cls="first-day t4-intro" step={v.step} s={s} v={rawView(s, 'd1.call')} run={run} keep controls={named} hideEnd={!named} onEnd={() => enterCall('d1.call-b')} extra={named ? null : managerField(() => enterCall('d1.call-b'))} />;
    } else if (sub === 'callb') {
      stage = <TutScene cls="first-day t4-intro" step={v.step} s={s} v={rawView(s, 'd1.call-b')} run={run} keep onEnd={() => run((x) => act.t4.next(x))} />;
    } else {
      stage = <TutScene cls="first-day t4-intro" step={v.step} s={s} v={BLANK} run={run} keep controls={false} hideEnd extra={managerField(() => run(x => {act.t4.done(x,true); enterMain(x)}))} />;
    }
  } else if (v.step === 'greet' && shortIntro(s) && f.flags?.['s:d1.meet']) {
    const id=f.flags['s:d1.first-practice']?'d1.night':'d1.first-practice';
    stage=<TutScene key={id} cls="first-day t4-intro" step={v.step} s={s}
      v={rawView(s,id)} run={run} controls={false} />;
  } else if (v.step === 'greet') {
    stage = (
      <TutScene cls="first-day t4-intro" step={v.step} s={s} v={rawView(s, 'd1.meet')} run={run} keep hideEnd
        extra={(
          <>
            <TeamCards v={v} meet={meet} />
            <ol class="choices">
              <li><button class="choice k-go" onClick={() => run(x => {
                if(shortIntro(x)&&!x.naming?.group) act.tut.done(x,'d1.meet');
                else {act.t4.done(x,false); enterMain(x)}
              })}><span class="c-no" aria-hidden="true">1</span><span class="c-body"><span class="c-label">{shortIntro(s)?'첫 연습 보기':v.open}</span></span></button></li>
            </ol>
          </>
        )}>
        {prof && s.members.some((m) => m.id === prof) && <ProfileCard s={s} id={prof} run={run} onClose={() => setProf(null)} />}
      </TutScene>
    );
  } else if (v.step === 'name') {
    stage = (
      <TutScene cls="first-day t4-intro" step={v.step} s={s} v={f.skipped ? BLANK : rawView(s, 'd1.name')} run={run} keep controls={false} hideEnd
        extra={(
          <NameField key="team" side="team" maxLen={v.name!.maxLen}
            onSubmit={(raw) => { const c = cleanName(raw, R); if (!c.ok) return c.error; let e: string | null = null; run((x) => { e = act.t4.nameGroup(x, c.name); }); return e; }} />
        )} />
    );
  } else if (!f.skipped && !f.flags?.['s:d1.named']) {
    stage = <TutScene cls="first-day t4-intro" step={v.step} s={s} v={rawView(s, 'd1.named')} run={run} endLabel={shortIntro(s)?'첫 일정 잡기':'첫 단체 인사'} onEnd={() => run(x=>{if(fixedOf(x)?.intro==='done')enterMain(x)})} />;
  } else {
    stage = (
      <TutScene cls="first-day t4-intro" step={v.step} s={s} v={f.skipped ? BLANK : rawView(s, 'd1.greet')} run={run} keep hideEnd
        extra={(
          <>
            <div class="rcard g-none t4-name-card" role="status" style={{ background: "var(--t-surface)", borderRadius: 12 }}>
              <div class="rc-head"><b>{v.name!.title}</b></div>
              <div class="rc-body"><p><b>{s.group.name}</b></p><p>{v.name!.text}</p></div>
            </div>
            <ol class="choices">
              <li><button class="choice k-go" onClick={() => run((x) => act.t4.done(x, false))}><span class="c-no" aria-hidden="true">1</span><span class="c-body"><span class="c-label">{v.open}</span></span></button></li>
            </ol>
          </>
        )} />
    );
  }
  return stage;
}

// ── 7일째 대표 첫 주 보고(노트북 미니) ─────────────────
export function WeekBook({ s, rep, run }: { s: GameState; rep: WeekReport; run: Run }) {
  const W = OPENING_TEXT.weekReport;
  const t = weekReportText(s, rep, R);
  const promo = promoPoint(s, R); // A1: 첫 주 홍보 일을 한 번도 안 했으면 대표가 한 줄 짚음(DEC-131 ⑤)
  const [detail,setDetail]=useState(false);
  return (
    <div class="mbook wbook wbook-a">
      <div class="mb-head">
        <b>노트북 · {W.title}</b>
        <span class="muted small">DAY {rep.day + 1}</span>
      </div>
      <div class="mb-body" hidden={detail}>
        <div class="ra-grid">
          <section class="ra-panel wb-growth" aria-label="첫 주 멤버 변화">
            <div class="ra-caption"><b>멤버별 변화</b><span>주요 성장 합계</span></div>
            <div class="ra-member-list">{s.members.map(m=>{
              const g=t.growth?.find(x=>x.name===m.name);
              const gain=g?g.items.reduce((v,x)=>v+points(x.by,R),0):null;
              const state=t.states.find(x=>x.name===m.name);
              return <div class="ra-member ra-week-member" key={m.id}><MemberFace id={m.id} size={32}/><b>{m.name}</b><span>{state?.word??'—'}</span>
                <strong class={gain===null?'':gain<0?'ra-down':'ra-up'}>{gain===null?'—':gain>0?'+'+gain:gain}</strong>
              </div>;
            })}</div>
            {!t.growth&&<p class="ra-empty">{W.noBaseline}</p>}
          </section>
          <section class="ra-panel ra-week-panel">
            <div class="ra-caption"><b>첫 주 업무</b><span>실행 기록</span></div>
            <FirstCounts counts={rep.counts}/>
            {t.goal&&<div class="ra-objective"><small>{W.goalHead}</small><p class="wb-goal">{t.goal}</p></div>}
            <div class="ra-line ra-ceo"><span>대표 의견</span><b>{t.trust}</b></div>
            <button class="ra-line ra-subtle" onClick={()=>setDetail(true)}>보고서 상세 보기 <b>›</b></button>
          </section>
        </div>
      </div>
      <div class="mb-body ra-book-detail" hidden={!detail}>
        <FirstCounts counts={rep.counts}/>
        <h3>{W.stateHead}</h3>
        <ul class="mb-list wb-states">
          {t.states.map((x) => <li key={x.name}><b>{x.name}</b> — {x.word}</li>)}
        </ul>
        <h3>{W.growthHead}</h3>
        {t.growth === null
          ? <p class="muted small wb-none">{W.noBaseline}</p>
          : <ul class="mb-list wb-growth">
              {t.growth.map((g) => (
                <li key={g.name}>
                  <b>{g.name}</b>
                  {g.items.length === 0
                    ? <span class="muted small"> {W.noGrowth}</span>
                    : <span class="wb-items">{g.items.map((x) => (
                        <span key={x.label} class={`wb-item ${x.by > 0 ? 'up' : 'down'}`}>{x.label} {points(x.before, R)} → {points(x.after, R)} <em>{x.by > 0 ? '+' : ''}{points(x.by, R)}</em></span>
                      ))}</span>}
                </li>
              ))}
            </ul>}
        {t.compare && (
          <>
            <h3>{t.compare.head}</h3>
            <ul class="mb-list wb-compare">
              <li><b>{t.compare.firstLabel}</b> · {t.compare.first}</li>
              <li><b>{t.compare.recentLabel}</b> · {t.compare.recent}</li>
              {t.compare.change && <li>{t.compare.change}</li>}
            </ul>
          </>
        )}
        {t.goal && <><h3>{W.goalHead}</h3><p class="wb-goal">{t.goal}</p></>}
        <h3>대표</h3>
        <div class={`ceo-msg ${npcHas('ceo') ? 'has-npc' : ''}`}><NpcFace who="ceo" /><p class="bubble"><b>대표</b> {t.ceo}</p></div>
        {promo && <div class={`ceo-msg ${npcHas('ceo') ? 'has-npc' : ''}`}><NpcFace who="ceo" /><p class="bubble wb-promo"><b>대표</b> {promo}</p></div>}
        <p class="mb-note">{t.trust}</p>
      </div>
      <div class="mb-foot ra-actions">
        <button class="ra-tab" onClick={()=>setDetail(!detail)}>{detail?'요약으로 돌아가기':'성장 상세'}</button>
        <button class="primary wide" onClick={() => run((x) => act.closeWeekReport(x))}>{W.close}</button>
      </div>
    </div>
  );
}
