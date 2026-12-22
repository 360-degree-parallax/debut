import { PartEditor } from './ReleaseDesk';
import { checkTeaserPlan, setTeaserDay, type TeaserStep } from '../core/teaser-plan';
import {AlbumBoard} from './AlbumBoard';
import {approvedAlbum,summary} from '../core/album-board';
import { Still } from './StoryStill';
import { lineupArt } from './StoryArt';
// 데뷔 역할 회의 · 컴백 콘셉트 회의(DEC-095). 엔진(core/team.ts · core/concept.ts)의 화면용 값만 읽는다.
// 숨김 값(실력 숫자 · 맞음 점수 · 대표 성향)은 쓰지 않음. 답해야 닫힘.
import { debutIds } from './PublicMotion';
import { useState } from 'preact/hooks';
import { budgetView } from '../core/budget';
import { BUDGET_TEXT } from '../core/budget-state';
import { conceptMeetingView, roleMeetingView } from '../core/concept';
import type { GameState } from '../core/model';
import type { PartRank } from '../core/profile';
import { PART_AXES, partsOf, roleMissing, type PartAxis, type RoleDraft } from '../core/team';
import { render } from '../text/josa';
import { act, R } from '../game';
import './people.css';
import './team.css';
import { conceptHint } from '../core/hint';
import { Fx } from './Fx';
import { FW } from '../core/firstweek';
import { MeetingScene } from './MeetingScene';

type Run = (f: (s: GameState) => unknown) => void;
type Parts = Record<PartAxis, Record<string, PartRank>>;
const RANKS: PartRank[] = ['서브', '리드', '메인'];

/** 파트 표: 축마다 멤버별로 서브 · 리드 · 메인을 바로 고름. 메인은 한 명(새로 메인이 되면 먼저 메인은 서브로, 바뀐 것을 한 줄로 알림). */
function PartRows({ s, parts, set }: { s: GameState; parts: Parts; set: (p: Parts) => void }) {
  const axes = roleMeetingView(s).axes;
  const [moved, setMoved] = useState<{ axis: string; name: string } | null>(null);
  const pick = (ax: PartAxis, id: string, rank: PartRank) => {
    const row = { ...parts[ax] };
    let old: string | undefined;
    if (rank === '메인') for (const k of Object.keys(row)) if (k !== id && row[k] === '메인') { row[k] = '서브'; old = k; }
    row[id] = rank;
    const name = s.members.find((m) => m.id === old)?.name;
    setMoved(name ? { axis: ax, name } : null);
    set({ ...parts, [ax]: row });
  };
  return (
    <div class="tm-rows">
      {axes.map((ax) => (
        <div key={ax.key} class="tm-row" role="group" aria-label={`${ax.label} 파트`}>
          <span class="tm-label">{ax.label}</span>
          <div class="tm-segs">
            {s.members.map((m) => {
              const r = parts[ax.key][m.id] ?? '서브';
              return (
                <div key={m.id} class="tm-seg" role="radiogroup" aria-label={`${m.name} ${ax.label} 파트`}>
                  <b>{m.name}</b>
                  {RANKS.map((rank) => (
                    <button key={rank} type="button" role="radio" aria-checked={r === rank} onClick={() => pick(ax.key, m.id, rank)}>{rank}</button>
                  ))}
                </div>
              );
            })}
          </div>
          {moved?.axis === ax.key && <p class="tm-moved" role="status">{render('{이름:은/는}', { 이름: moved.name })} 서브로 바뀌었어요.</p>}
        </div>
      ))}
    </div>
  );
}

/** 한 명 고르는 줄(리더 · 센터). */
function PickRow({ s, label, value, set, note }: { s: GameState; label: string; value: string | null; set: (id: string) => void; note?: (id: string) => string | null }) {
  return (
    <div class="tm-row" role="group" aria-label={label}>
      <span class="tm-label">{label}</span>
      <div class="tm-chips">
        {s.members.map((m) => (
          <button key={m.id} class={`tm-chip ${value === m.id ? 'on' : ''}`} aria-pressed={value === m.id} onClick={() => set(m.id)}>
            {m.name}{note?.(m.id) && <small>{note(m.id)}</small>}
          </button>
        ))}
      </div>
    </div>
  );
}

const emptyParts = (s: GameState): Parts => {
  const p = {} as Parts;
  for (const ax of PART_AXES) p[ax] = Object.fromEntries(s.members.map((m) => [m.id, '서브' as PartRank]));
  return p;
};

/** 데뷔 역할 회의: 리더 · 센터 · 파트(메인/리드/서브). 선생님 한 줄 평이 힌트. */
export function RoleMeeting({ s, run }: { s: GameState; run: Run }) {
  const v = roleMeetingView(s);
  const [leader, setLeader] = useState<string | null>(null);
  const [center, setCenter] = useState<string | null>(null);
  const [parts, setParts] = useState<Parts>(() => emptyParts(s));
  const [err, setErr] = useState<string | null>(null);
  const missing = roleMissing({ leader, center, parts }, v.axes);
  const ready = !missing.length;
  const submit = () => {
    const d: RoleDraft = { leader, center, parts };
    run((x) => { const e = act.team.roles(x, d); setErr(e); });
  };
  return (
    <MeetingScene kind="role" lineup={debutIds(s)} label="역할 회의" name={FW.roles.ceo} line={v.open} cardClass="tm-card tm-roles">
      <>
        <h2>데뷔 역할 회의</h2>
        <div style={{width:'min(100%, 96dvh, 520px)',margin:'0 auto'}}>
          <Still wide src={lineupArt(debutIds(s),'debut')}/>
        </div>
        <ul class="tm-hints">{v.hints.map((h, i) => <li key={i}>{h}</li>)}</ul>
        <PickRow s={s} label="리더" value={leader} set={(id) => { setLeader(id); setErr(null); }} />
        <PickRow s={s} label="센터" value={center} set={(id) => { setCenter(id); setErr(null); }} />
        <p class="tm-help">파트마다 메인은 한 명. 새로 정하면 원래 메인은 서브가 돼요.</p>
        <PartRows s={s} parts={parts} set={(p) => { setParts(p); setErr(null); }} />
        {err && <p class="err small" role="alert">{err}</p>}
        {!ready && <p class="tm-missing" role="status">아직 정할 것: {missing.join(' · ')}</p>}
        <button class="primary wide tm-ok" disabled={!ready} onClick={submit}>이대로 정하기</button>
      </>
    </MeetingScene>
  );
}

/** 컴백 콘셉트 회의: ① 이번 곡 센터(+ 파트 다시 나누기) ② 단톡 · 콘셉트 카드 ③ 타이틀곡 ④ 결과. */
/** DEC-129 ② 제작 예산: 기본 · 보통 · 크게. 보통 · 크게는 「품의 올리기」 → 대표가 결재 · 보류 · 반려(이유 한 줄, 확률 · 신임은 안 보임). */
function BudgetStep({ s, call, err }: { s: GameState; run: Run; err: string | null; call: (f: (x: GameState) => string | null) => void }) {
  const v = budgetView(s, R);
  const [pick, setPick] = useState<'basic' | 'normal' | 'big'>('basic');
  if (!v) return null;
  const cur = v.levels.find((l) => l.id === pick && !l.held && !l.locked) ? pick : 'basic';
  const lv = v.levels.find((l) => l.id === cur)!;
  return (
    <>
      <p class="muted small">{v.intro}</p>
      <div class="tm-budget" role="radiogroup" aria-label="제작 예산">
        {v.levels.map((l) => (
          <button key={l.id} role="radio" aria-checked={l.id === cur} disabled={l.held || l.locked} class={`tm-lvl ${l.id === cur ? 'on' : ''} ${l.locked ? 'locked' : ''}`} onClick={() => setPick(l.id)}>
            <b>{l.name}</b>
            <span class="small">{l.what}</span>
            <span class="small tm-cost">{l.costLabel} {l.cost}{l.approval ? ` · ${BUDGET_TEXT.ui.needsOk}` : ''}{l.held ? ` · ${BUDGET_TEXT.ui.held}` : ''}</span>
            {l.locked && l.lockWhy && <span class="small tm-lock" data-lock>{l.lockWhy}</span>}
          </button>
        ))}
      </div>
      {v.lines.length > 0 && <ul class="tm-lines">{v.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}
      {v.held && <p class="small tm-held" role="status">{v.held} {BUDGET_TEXT.ui.hold}</p>}
      <p class="muted small">{v.reportHint}</p>
      {err && <p class="err small" role="alert">{err}</p>}
      <button class="primary wide tm-ok" onClick={() => call((x) => act.team.budget(x, cur))}>{lv.approval ? v.sendLabel : '이렇게 간다'}</button>
    </>
  );
}

/** 콘셉트 회의 단계 → 장면 배경 종류(data/meeting-scene.json) */
const KIND_OF: Record<string, string> = { center: 'concept-center', budget: 'concept-budget', concept: 'concept-cards', title: 'concept-title', done: 'concept-done' };

export function ConceptMeeting({ s, run }: { s: GameState; run: Run }) {
  const [editing,setEditing] = useState(false);
  const v = conceptMeetingView(s);
  const [center, setCenter] = useState<string | null>(null);
  const [redo, setRedo] = useState(false);
  const [parts, setParts] = useState<Parts>(() => partsOf(s));
  const [err, setErr] = useState<string | null>(null);
  if (!v) return null;
  const pickC = center ?? s.members.find((m) => m.name === v.center)?.id ?? null;
  const call = (f: (x: GameState) => string | null) => run((x) => setErr(f(x)));
  const mt=s.team!.meeting!;
  const album=approvedAlbum(mt);
  if(v.step==='concept'&&mt.board)return <MeetingScene kind="concept-cards" label="콘셉트 회의" cardClass="tm-card tm-concept ab-shell">
    <AlbumBoard s={s} v={v} call={call} err={err}/>
  </MeetingScene>;
  return (
    <MeetingScene kind={KIND_OF[v.step] ?? 'concept-cards'} label="콘셉트 회의" name={FW.roles.ceo} line={v.step === 'center' ? `센터는 곡마다 다시 정한다.${v.center ? ` 지금 센터는 ${v.center}.` : ''}` : undefined} cardClass="tm-card tm-concept">
      <>
        <h2>{v.step === 'center' ? '컴백 준비 · 이번 곡 센터' : v.step === 'budget' ? BUDGET_TEXT.ui.head : v.step === 'concept' ? '콘셉트 회의' : v.step === 'title' ? '타이틀곡 고르기' : '회의 결과'}</h2>
        {v.step === 'center' && (
          <>
            <PickRow s={s} label="센터" value={pickC} set={(id) => { setCenter(id); setErr(null); }} note={(id) => (s.members.find((m) => m.id === id)?.name === v.center ? '지금' : null)} />
            <details class="tm-redo" open={redo} onToggle={(e) => setRedo((e.target as HTMLDetailsElement).open)}>
              <summary>파트 다시 나누기</summary>
              <p class="muted small">내려간 멤버는 서운해하고, 올라간 멤버는 부담을 느낀다.</p>
              <PartRows s={s} parts={parts} set={(p) => { setParts(p); setErr(null); }} />
            </details>
            {err && <p class="err small" role="alert">{err}</p>}
            <button class="primary wide tm-ok" disabled={!pickC} onClick={() => call((x) => act.team.center(x, pickC!, redo ? parts : null))}>이렇게 간다</button>
          </>
        )}
        {v.step === 'budget' && <BudgetStep s={s} run={run} err={err} call={call} />}
        {v.step === 'concept' && (
          <>
            {v.lines.length > 0 && <ul class="tm-lines">{v.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}
            <div class="nm-log tm-log" aria-label="단톡">
              {v.chat.map((l, i) => <p key={i}>{l.who && <b>{l.who}</b>}{l.text}</p>)}
            </div>
            <div class="tm-cards">
              {v.cards.map((c) => (
                <div key={c.id} class={`tm-concept-card ${c.ceo ? 'ceo' : ''}`}>
                  <b>{c.name}</b>
                  <span class="small">{c.mood.join(' · ')}</span>
                  <span class="small muted">{c.song}</span>
                  <span class="small tm-risk">위험: {c.risk}</span>
                  <span class="small tm-tags">
                    {c.recommended && <i class="tm-tag rec">{v.recommendText}</i>}
                    {c.ceo && <i class="tm-tag ceo">대표가 미는 카드</i>}
                    {c.extra && <i class="tm-tag extra">{BUDGET_TEXT.ui.extraTag}</i>}
                    {c.wantedBy.length > 0 && <i class="tm-tag">하고 싶어 함: {c.wantedBy.join(' · ')}</i>}
                  </span>
                  <button class="tm-push" onClick={() => call((x) => act.team.concept(x, 'push', c.id))}>이 카드를 민다<Fx text={conceptHint(s, 'push', c.id, R)} /></button>
                </div>
              ))}
            </div>
            <div class="tm-acts">
              <button onClick={() => call((x) => act.team.concept(x, 'members', null))}>멤버 뜻 전하기<small>「{v.membersPick}」</small><Fx text={conceptHint(s, 'members', null, R)} /></button>
              <button onClick={() => call((x) => act.team.concept(x, 'ceo', null))}>대표에 맡기기<Fx text={conceptHint(s, 'ceo', null, R)} /></button>
            </div>
            {v.selfSongs.length > 0 && <ul class="tm-lines">{v.selfSongs.map((l, i) => <li key={i}>{l}</li>)}</ul>}
            <p class="muted small">마지막은 대표가 정한다.</p>
            {err && <p class="err small" role="alert">{err}</p>}
          </>
        )}
        {v.step === 'title' && (
          <>
            <ul class="tm-lines">{v.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
            {album?<p><b>〈{album.name}〉</b>　{summary(album)}</p>:<p class="small">콘셉트 「{v.chosen}」. 타이틀곡 후보 셋 중 하나를 고른다.</p>}
            <div class="nm-cands">
              {v.titles.map((t) => (
                <button key={t.id} class="nm-cand tm-title" onClick={() => call((x) => act.team.title(x, t.id))}>
                  <b>{t.name}</b><span class="muted small">{t.line}</span>
                </button>
              ))}
            </div>
            {err && <p class="err small" role="alert">{err}</p>}
          </>
        )}
        {v.step === 'done' && (
          <>
            <ul class="tm-lines">{v.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
            <ReleaseSummary s={s} comeback={mt.comeback} run={run} onEdit={setEditing}/>
            <button class="primary wide tm-ok" disabled={editing} onClick={() => run((x) => act.team.close(x))}>{editing ? '파트 편집을 마쳐 주세요' : '회의 마치기'}</button>
          </>
        )}
      </>
    </MeetingScene>
  );
}

const releaseLabels = { concept_photo: '콘셉트 포토', tracklist: '트랙리스트', teaser: '영상 티저', mv: '뮤직비디오' };

function ReleaseSummary({s, comeback, run, onEdit}: {s: GameState; comeback: number; run: Run; onEdit:(editing:boolean)=>void}) {
  const [notice, setNotice] = useState('');
  const plan = s.teasers?.[String(comeback)];
  const production = s.producing?.[String(comeback)];
  if (!plan && !production) return null;
  const move = (step: TeaserStep, day: number) => run(st => {
    const error = setTeaserDay(st, comeback, step, day, R);
    setNotice(error ? '공개 순서와 날짜를 확인해 주세요.' : releaseLabels[step] + ' · DAY ' + (day + 1) + '에 공개할 예정이에요.');
  });
  return <details class="tm-release fl-surface">
    <summary>공개 일정과 곡별 파트 확인</summary>
    <div class="tm-release-block">
      <h3>공개 계획 · 컴백 DAY {comeback + 1}</h3>
      {!plan && <p>공개 일정을 잡을 수 있는 날짜가 부족해요.</p>}
      {plan?.items.map(item => <div key={item.step} class="tm-dates">
        <b>{releaseLabels[item.step]}</b>
        <span class="fl-time">DAY {(item.publishedDay ?? item.day) + 1}</span>
        {item.published ? <span>공개 완료</span> : <>{[-1,1].map(delta => {
          const day = item.day + delta;
          const label = releaseLabels[item.step] + (delta < 0 ? ' 하루 앞당기기' : ' 하루 미루기');
          const blocked = day < s.day || checkTeaserPlan({...plan, items: plan.items.map(t => t === item ? {...t, day} : t)}, R).length > 0;
          return <button type="button" key={delta} aria-label={label} disabled={blocked}
            onClick={() => move(item.step, day)}>{delta < 0 ? '−' : '+'}</button>;
        })}</>}
      </div>)}
      {plan?.items.some((it, i) => it.day === plan.items[i-1]?.day) && <p>트랙리스트와 영상 티저를 함께 공개합니다.</p>}
      <div role="status">{notice}</div>
    </div>
    <PartEditor s={s} comeback={comeback} run={run} onEdit={onEdit}/>
  </details>;
}
