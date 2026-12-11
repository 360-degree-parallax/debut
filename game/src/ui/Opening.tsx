// 창업 시작 흐름 화면: 프롤로그 · 데뷔조 셀렉(DEC-081) · 보충 캐스팅(후보 카드) · 7일째 대표 첫 주 보고. 엔진 상태를 읽어 그리기만 한다.
// 셀렉 후보는 selectView, 보충 후보는 candidateView로만 받는다 — 둘 다 도트 얼굴 · 첫인상 단어 · 면접 답뿐(DEC-081, 숫자 · 포텐 없음).
import { useState } from 'preact/hooks';
import { needText } from '../core/manager';
import { CAST_ROUTES, type CastRoute, type GameState, type ManagerGender, type WeekReport } from '../core/model';
import {
  OPENING_TEXT, SELECT_QUESTIONS, askCandidate, candidateView, featureOpen, minutesLeft, routeBlock, selectViews, weekReportText,
  type CastBlock, type FaceView,
} from '../core/opening';
import { act, R } from '../game';
import { NAMING_TEXT, cleanName } from '../core/naming';
import './opening.css';
import './company.css';

type Run = (f: (s: GameState) => unknown) => void;
const won = (v: number) => (v >= 10000 ? `${Math.round(v / 10000).toLocaleString('ko-KR')}만원` : `${v.toLocaleString('ko-KR')}원`);
const hours = (min: number) => (min % 60 ? `${Math.floor(min / 60)}시간 ${min % 60}분` : `${min / 60}시간`);

// ── 프롤로그 ───────────────────────────────────────
export function Prologue({ run }: { run: Run }) {
  const P = OPENING_TEXT.prologue;
  const [step, setStep] = useState(0); // 0 톡 → 1 사무실 · 이름 → 2 회사 이름(DEC-091) → 3 질문
  const [name, setName] = useState('');
  const [gender, setGender] = useState<ManagerGender | null>(null);
  const [co, setCo] = useState('');
  const [coErr, setCoErr] = useState<string | null>(null);
  const C = NAMING_TEXT.company;
  const coOk = () => { const c = cleanName(co, R); if (!c.ok) { setCoErr(c.error); return; } setCo(c.name); setCoErr(null); setStep(3); };
  return (
    <section class="prologue">
      {step === 0 && (
        <>
          <h2>업무폰 · LINK <span class="muted">새벽 1:12</span></h2>
          <div class="pro-chat">
            {P.talk.map((t, i) => <div key={i} class="pro-bubble" style={{ animationDelay: `${i * 0.25}s` }}><span class="who">대표</span>{t}</div>)}
          </div>
          <button class="primary big" onClick={() => setStep(1)}>다음 날 아침, 가 본다</button>
        </>
      )}
      {step === 1 && (
        <>
          <h2>상가 2층</h2>
          {P.office.map((t, i) => <p key={i}>{t}</p>)}
          <label class="pro-field">
            <span>이름</span>
            <input value={name} maxLength={12} placeholder="매니저 이름" onInput={(e) => setName((e.target as HTMLInputElement).value)} />
          </label>
          <div class="pro-field">
            <span>성별</span>
            <div class="row">
              {([['f', '여성'], ['m', '남성']] as const).map(([g, l]) => (
                <button key={g} class={`big ${gender === g ? 'on' : ''}`} aria-pressed={gender === g} onClick={() => setGender(g)}>{l}</button>
              ))}
            </div>
          </div>
          <button class="primary big" disabled={!name.trim() || !gender} onClick={() => setStep(2)}>서류를 낸다</button>
        </>
      )}
      {step === 2 && (
        <>
          <h2>회사 이름</h2>
          {C.ceo.map((t, i) => <p key={i}>{t}</p>)}
          <div class="pro-picks" role="group" aria-label="보기 이름">
            {C.suggestions.map((n) => (
              <button key={n} class={`pro-pick ${co === n ? 'on' : ''}`} aria-pressed={co === n} onClick={() => { setCo(n); setCoErr(null); }}>{n}</button>
            ))}
          </div>
          <label class="pro-field">
            <span>직접 쓰기</span>
            <input value={co} maxLength={R.naming.maxLen + 4} placeholder="회사 이름" onInput={(e) => { setCo((e.target as HTMLInputElement).value); setCoErr(null); }} />
          </label>
          {coErr && <p class="err small" role="alert">{coErr}</p>}
          <button class="primary big" disabled={!co.trim()} onClick={coOk}>이 이름으로 한다</button>
        </>
      )}
      {step === 3 && (
        <>
          <h2>대표</h2>
          <p class="muted small">{C.after.replace('{회사}', co)}</p>
          <p>{P.question}</p>
          <div class="opts">
            {P.answers.map((a) => (
              <button key={a.id} class="opt big" onClick={() => run((x) => { act.nameCompany(x, co); act.prologue(x, name, gender!, a.id); })}>{a.label}</button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

// ── 캐스팅 ─────────────────────────────────────────
const BLOCK_TEXT: Record<CastBlock, string> = {
  닫힘: '아직 안 열림',
  단계: '지금은 못 함',
  시간: '오늘 시간이 모자람',
  기력: '기력이 모자람',
  잔고: '잔고가 모자람',
  기술: needText(R.opening.released.need),
  '후보 없음': '더 만날 사람이 없음',
  '빈자리 없음': `데뷔조 ${R.opening.debutTeamSize}명이 다 있음`,
  '오늘 후보': '',
};

function routeCost(r: CastRoute): string {
  const C = R.opening;
  if (r === 'street') return `${hours(C.street.minutes)} · 기력 ${C.street.energy} · ${won(C.street.cost)}`;
  if (r === 'audition') return `하루 전부 · 기력 ${C.audition.energy} · 대관비 ${won(C.audition.fee)}`;
  return `${hours(C.released.minutes)} · 기력 ${C.released.energy} · ${needText(C.released.need)}`;
}

export function Casting({ s, run }: { s: GameState; run: Run }) {
  const o = s.opening!;
  const routes = CAST_ROUTES.filter((r) => featureOpen(s, r, R));
  const canAct = s.phase === 'morning' || s.phase === 'queue';
  if (!routes.length || (s.members.length >= R.opening.debutTeamSize && !o.offers.length)) return null; // 보충용: 빈자리가 있을 때만
  const RT = OPENING_TEXT.routes as Record<CastRoute, { name: string; desc: string }>;
  return (
    <div class="casting">
      <h2>보충 캐스팅 <span class="muted">데뷔조 {s.members.length}/{R.opening.debutTeamSize} · 오늘 남은 시간 {hours(Math.max(0, minutesLeft(s, R)))}</span></h2>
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
  const full = s.members.length >= R.opening.debutTeamSize;
  const asked = new Set(v.answers.map((a) => a.q));
  return (
    <div class="cand">
      <div class="sel-who cand-who">
        <DotFace face={v.face} size={48} />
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
      {full && <p class="err">데뷔조 {R.opening.debutTeamSize}명이 다 있다.</p>}
    </div>
  );
}


// ── 도트 얼굴(임시, 가안) ──────────────────────────
export function DotFace({ face, size = 36 }: { face: FaceView; size?: number }) {
  return (
    <svg class="dotface" width={size} height={size} viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
      {face.rows.flatMap((row, y) => [...row].map((ch, x) => (ch === '0' ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={face.colors[Number(ch)]} />)))}
    </svg>
  );
}

// ── 데뷔조 셀렉(DEC-081) ────────────────────────────
export function Selection({ s, run }: { s: GameState; run: Run }) {
  const T = OPENING_TEXT.select;
  const n = R.opening.debutTeamSize;
  const sel = s.opening!.select!;
  const views = selectViews(s, R);
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const v = open ? views.find((x) => x.id === open) : undefined;
  const asked = (id: string, q: string) => sel.asked.some((a) => a.cand === id && a.q === q);
  return (
    <section class="select">
      <div class="sel-head">
        <h2>{T.title}</h2>
        <span class="sel-count"><b>{sel.picked.length}</b>/{n}명 · 질문권 <b>{sel.left}</b></span>
      </div>
      {!v && (
        <>
          <div class="sel-intro">{T.intro.map((t) => <p key={t}>{t}</p>)}</div>
          <ul class="sel-grid">
            {views.map((c) => (
              <li key={c.id}>
                <button class={`sel-card ${c.picked ? 'on' : ''}`} aria-pressed={c.picked} onClick={() => { setOpen(c.id); setErr(null); }}>
                  <DotFace face={c.face} />
                  <span class="sel-body">
                    <b>{c.name}{c.picked && <span class="sel-mark"> · 데뷔조</span>}</b>
                    <span class="sel-words">{c.words.join(' · ')}</span>
                    {c.answers.length > 0 && <span class="sel-asked">면접 {c.answers.length}</span>}
                  </span>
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
            <DotFace face={v.face} size={64} />
            <div>
              <b class="sel-name">{v.name}</b>
              <div class="sel-chips">{v.words.map((w) => <span key={w} class="chip">{w}</span>)}</div>
            </div>
          </div>
          <ul class="sel-qa">
            {v.answers.length === 0 && <li class="muted small">아직 묻지 않았다.</li>}
            {v.answers.map((a) => <li key={a.q}><span class="q">{a.label}</span><span class="a">{a.text}</span></li>)}
          </ul>
          {sel.left > 0
            ? <div class="sel-qs" aria-label={`질문권 ${sel.left}번 남음`}>
                {SELECT_QUESTIONS.filter((q) => !asked(v.id, q.id)).map((q) => (
                  <button key={q.id} class="sel-q" onClick={() => run((x) => act.ask(x, v.id, q.id))}>{q.label}</button>
                ))}
              </div>
            : <p class="hint small">{T.asked}</p>}
          <button class={`big wide ${v.picked ? '' : 'primary'}`} disabled={!v.picked && sel.picked.length >= n}
            onClick={() => run((x) => { act.togglePick(x, v.id); })}>
            {v.picked ? '데뷔조에서 뺀다' : sel.picked.length >= n ? `데뷔조 ${n}명이 찼다` : '데뷔조에 넣는다'}
          </button>
        </div>
      )}
      <div class="sel-foot">
        {!v && <p class="hint small">{T.hint}</p>}
        <button class="primary big wide" disabled={sel.picked.length !== n}
          onClick={() => run((x) => setErr(act.confirmTeam(x)))}>
          {sel.picked.length === n ? T.confirm : `${n - sel.picked.length}명 더 고른다`}
        </button>
        {err && <p class="err">못 정함: {err}</p>}
      </div>
    </section>
  );
}

// ── 7일째 대표 첫 주 보고(노트북 미니) ─────────────────
export function WeekBook({ s, rep, run }: { s: GameState; rep: WeekReport; run: Run }) {
  const W = OPENING_TEXT.weekReport;
  const t = weekReportText(s, rep);
  return (
    <div class="mbook wbook">
      <div class="mb-head">
        <b>노트북 · {W.title}</b>
        <span class="muted small">DAY {rep.day + 1}</span>
      </div>
      <div class="mb-body">
        <p>{t.counts}</p>
        <h3>{W.stateHead}</h3>
        <ul class="mb-list wb-states">
          {t.states.map((x) => <li key={x.name}><b>{x.name}</b> — {x.word}</li>)}
        </ul>
        <h3>대표</h3>
        <div class="ceo-msg"><p class="bubble"><b>대표</b> {t.ceo}</p></div>
        <p class="mb-note">{t.trust}</p>
      </div>
      <div class="mb-foot">
        <button class="primary wide" onClick={() => run((x) => act.closeWeekReport(x))}>{W.close}</button>
      </div>
    </div>
  );
}
