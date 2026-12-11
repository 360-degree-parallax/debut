// 창업 시작 흐름 화면: 프롤로그 · 캐스팅(후보 카드) · 데뷔조 고르기. 엔진 상태를 읽어 그리기만 한다.
// 후보의 숨김 값은 candidateView(말 범위 · 기질 힌트)로만 받는다.
import { useState } from 'preact/hooks';
import { SKILL_LABEL } from '../core/labels';
import { SKILL_NAME, needText } from '../core/manager';
import { CAST_ROUTES, CORE_SKILLS, type CastRoute, type GameState, type ManagerGender } from '../core/model';
import { OPENING_TEXT, candidateView, featureOpen, minutesLeft, routeBlock, topCoreAverage, type CastBlock } from '../core/opening';
import { act, R } from '../game';

type Run = (f: (s: GameState) => unknown) => void;
const won = (v: number) => (v >= 10000 ? `${Math.round(v / 10000).toLocaleString('ko-KR')}만원` : `${v.toLocaleString('ko-KR')}원`);
const hours = (min: number) => (min % 60 ? `${Math.floor(min / 60)}시간 ${min % 60}분` : `${min / 60}시간`);

// ── 프롤로그 ───────────────────────────────────────
export function Prologue({ run }: { run: Run }) {
  const P = OPENING_TEXT.prologue;
  const [step, setStep] = useState(0); // 0 톡 → 1 사무실 · 이름 → 2 질문
  const [name, setName] = useState('');
  const [gender, setGender] = useState<ManagerGender | null>(null);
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
          <h2>대표</h2>
          <p>{P.question}</p>
          <div class="opts">
            {P.answers.map((a) => (
              <button key={a.id} class="opt big" onClick={() => run((x) => act.prologue(x, name, gender!, a.id))}>{a.label}</button>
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
  정원: `정원(${R.opening.traineeCap}명)이 찼음`,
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
  const RT = OPENING_TEXT.routes as Record<CastRoute, { name: string; desc: string }>;
  return (
    <div class="casting">
      <h2>캐스팅 <span class="muted">연습생 {s.members.length}/{R.opening.traineeCap} · 오늘 남은 시간 {hours(Math.max(0, minutesLeft(s, R)))}</span></h2>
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
          <p class="hint">{OPENING_TEXT.potentialLabel}(클 수 있는 끝)은 {SKILL_NAME.scout} 기술이 오를수록 좁게 보인다.</p>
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
  const full = s.members.length >= R.opening.traineeCap;
  const label = OPENING_TEXT.potentialLabel;
  return (
    <div class="cand">
      <div class="cand-head">
        <b>{v.name}</b>
        <span class="muted small">{v.age !== null ? `${v.age}살` : '나이 모름'} · {v.routeHint}</span>
      </div>
      <div class="cand-skills">
        {v.skills.map((g) => (
          <div key={g.group} class={`axg ${g.group === '본업' ? 'core' : ''}`}>
            <span class="axg-name">{g.group}</span>
            <span class="axg-list">{g.items.map((x) => <span key={x.skill} class="ax"><span class="ax-l">{SKILL_LABEL[x.skill]}</span> <b>{x.value}</b></span>)}</span>
          </div>
        ))}
      </div>
      <ul class="cand-pot">
        {v.potential.map((p) => <li key={p.skill}>{SKILL_LABEL[p.skill]} {label}: <b>{p.text}</b></li>)}
      </ul>
      <p class="cand-temper">{v.temperHint}</p>
      {v.hurt && <p class="small cand-hurt">전 소속사 이야기를 꺼내면 표정이 굳는다.</p>}
      <div class="row">
        <button class="primary big" disabled={full} onClick={() => run((x) => act.sign(x, id))}>연습생으로 들인다</button>
        <button class="big" onClick={() => run((x) => act.pass(x, id))}>보낸다</button>
      </div>
      {full && <p class="err">정원({R.opening.traineeCap}명)이 찼다.</p>}
    </div>
  );
}


// ── 데뷔조 고르기 ───────────────────────────────────
export function DebutPick({ s, run }: { s: GameState; run: Run }) {
  const n = R.opening.debutTeamSize;
  const [pick, setPick] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const toggle = (id: string) => { setErr(null); setPick((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < n ? [...p, id] : p)); };
  const core = (id: string) => {
    const m = s.members.find((x) => x.id === id)!;
    return CORE_SKILLS.map((k) => `${SKILL_LABEL[k]} ${Math.round(m.skills[k])}`).join(' · ');
  };
  return (
    <div class="debut-pick">
      <h2>데뷔조 고르기 <span class="muted">{pick.length}/{n}명</span></h2>
      <p>데뷔 평가를 넘었다. 데뷔조는 {n}명이다. 남은 아이들은 회사를 떠난다.</p>
      <p class="hint">본업 평균 상위 {n}명: {topCoreAverage(s, n).toFixed(1)}</p>
      <div class="cands">
        {s.members.map((m) => (
          <button key={m.id} class={`cand pick ${pick.includes(m.id) ? 'on' : ''}`} aria-pressed={pick.includes(m.id)} onClick={() => toggle(m.id)}>
            <b>{m.name}</b>
            <span class="small">{core(m.id)}</span>
          </button>
        ))}
      </div>
      <button class="primary big wide" disabled={pick.length !== n} onClick={() => run((x) => { const e = act.debut(x, pick); setErr(e); })}>
        이 {n}명으로 데뷔한다
      </button>
      {err && <p class="err">못 정함: {err}</p>}
    </div>
  );
}
