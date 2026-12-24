import { devShow } from '../core/shows';
import { devSportsEnd, devMaskedStage } from '../core/annual';
import { useLayoutEffect, useRef } from 'preact/hooks';
// 개발자 도구(?dev 주소에서만). 숨김 값 보기 · 즉시 진행 · 날짜 넘기기 · 새 판.
import { AXIS_LABEL, SKILL_LABEL, SPEECH_LABEL, TAG_LABEL, TEMPER_LABEL } from '../core/labels';
import { SKILLS, type GameState } from '../core/model';
import { band3, loyalStep, mgrType, pairType, stage } from '../core/relations';
import { incidentDef, optionOpen } from '../core/incidents';
import { act, R } from '../game';
import { openReport } from '../core/notebook';
import { handActive } from '../core/hand';
import { selectSkew, skipTips, teamSize } from '../core/opening';
import { ensureOps, nextTier } from '../core/company';
import { removeMember } from '../core/setup';
import { devCall } from '../core/chat';
import { markSeen, pendingActivity } from '../core/activity';
import { devOpenExit } from '../core/exit';
import { devAnnual } from '../core/annual';
import { devAlumni } from '../core/alumni-night';
import { forceIncident } from '../core/incidents';
import { devFollow } from '../core/followup';
import { devPressure } from '../core/pressure';
import { devDorm } from '../core/dorm';
import { play, SFX_LABEL, SFX_NAMES } from '../ui/sfx';
import { devSignpost } from '../core/signpost';
import { devBirthday } from '../core/birthday';

/** 급한 사건에 첫 번째 열린 선택지로 답함. */
function answerUrgent(x: GameState) {
  for (let g = 0; g < 5; g++) {
    const open = x.incidents.filter((y) => y.status === 'open' && y.blocking);
    if (!open.length) return;
    for (const i of open) act.choose(x, i.uid, incidentDef(i.id)!.options.find((o) => optionOpen(x, o, R))!.id);
  }
}
/** 급한 사건은 첫 번째 열린 선택지로 답하며 끝까지. */
function runOut(x: GameState) {
  for (let g = 0; g < 50 && x.phase === 'running'; g++) {
    act.finishAll(x);
    answerUrgent(x);
  }
}
const nextDay = (x: GameState) => {
  if (x.phase === 'morning' || x.phase === 'queue') {
    if (handActive(x, R)) { act.hand.ensure(x); act.hand.start(x); } else act.start(x); // 손패 모드: 고른 칸(빈 칸 = 연습 맡기기)대로
  }
  runOut(x);
  act.endDay(x);
};

/** 창업 판 · 연습 단계 · 아침이면 보충 후보 시험 가능. */
const x0 = (s: GameState) => s.opening?.stage === 'play' && (s.phase === 'morning' || s.phase === 'queue');
/** 활동기 시험: 월말 노트북 · 공백 주를 알아서 넘기며 하루씩. stop이 참이면 멈춤. */
function actUntil(x: GameState, stop: (x: GameState) => boolean, max = 200) {
  for (let i = 0; i < max && !stop(x); i++) {
    answerUrgent(x);
    if (openReport(x)) act.closeNotebook(x);
    nextDay(x);
  }
  answerUrgent(x);
  if (openReport(x)) act.closeNotebook(x);
}
const liveDay = (x: GameState) => x.activity?.phase === 'live' && x.mode !== 'offseason';

const f1 = (v: number) => (Math.round(v * 10) / 10).toString();

// 도구 위치와 필터는 게임 저장과 분리한다.
const dockCss = `
details.devdock[data-tools] {position:fixed!important;z-index:9999;display:block!important;margin:0!important;padding:0!important}
details.devdock[data-tools]:not([open]) {inset:var(--dy,43%) auto auto var(--dx,calc(100% - 49px))!important;width:46px!important;height:44px!important;overflow:visible!important;background:none!important;border:0!important}
details.devdock[data-tools]>summary{list-style:none;display:grid!important;place-items:center;background:#332855!important;color:#fff!important;border-radius:12px!important;width:46px!important;height:44px!important;padding:0!important;cursor:grab;touch-action:none;user-select:none;font:bold 12px monospace!important}
details.devdock[data-tools]>summary::-webkit-details-marker{display:none}
details.devdock[data-tools][open]{inset:6px 6px auto auto!important;width:min(660px,calc(100vw - 12px))!important;height:calc(100dvh - 12px)!important;max-height:none!important;max-width:none!important;background:#faf9ff!important;color:#30274a!important;box-shadow:0 10px 45px #110b3060;border-radius:14px;overflow:hidden!important}
details.devdock[data-tools][open]>summary{position:absolute;right:8px;top:6px;z-index:3;cursor:pointer;font-size:0!important}
details.devdock[data-tools][open]>summary:after{content:'×';font-size:22px}
details.devdock[data-tools] .dev{position:static!important;box-sizing:border-box;width:100%!important;height:100%!important;max-height:none!important;overflow:auto!important;background:#faf9ff!important;color:#30274a!important;padding:0 14px 16px!important;font:14px/1.5 var(--font-body);overscroll-behavior:contain}
.devdock[data-tools] .dev-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;padding:6px 50px 6px 0;background:#faf9ff;border-bottom:1px solid #d9d4e7}
.devdock[data-tools] .dev-head input{flex:1;min-width:0;background:white;color:#30274a;border:1px solid #b6a6df;border-radius:9px;height:44px;padding:0 10px}
.devdock[data-tools] .dev .row.dev-actions{display:flex;flex-wrap:wrap;gap:6px}
.devdock[data-tools] .dev .dev-actions button{background:#ebe6fa;color:#392860;min-height:44px;border:0;border-radius:8px;padding:6px 10px;font-size:14px}
.devdock[data-tools] .dev .dev-actions button:disabled{opacity:.48}
.devdock[data-tools] .dev .dev-actions .on{background:#6946b7;color:white}
.devdock[data-tools] .dev b[data-group]{width:100%;text-align:left;color:#6744ab;margin:10px 0 2px}
.devdock[data-tools] .dev .dev-actions .ghost{background:#fce9eb;color:#85253b}
.devdock[data-tools] [data-skip]{display:none!important}
`;

function bindDock(panel:HTMLElement){
  const dock=panel.closest('details')!;
  const handle=dock.querySelector('summary')!;
  const input=panel.querySelector('input')!;
  dock.dataset.tools='true';
  let grab:{x:number;y:number;id:number}|undefined;
  let moved=false;
  function place(x:number,y:number){
    dock.style.setProperty('--dx',Math.max(0,Math.min(innerWidth-46,x))+'px');
    dock.style.setProperty('--dy',Math.max(0,Math.min(innerHeight-44,y))+'px');
  }
  function down(e:PointerEvent){
    moved=false;
    if(dock.open||!e.isPrimary)return;
    grab={x:e.clientX,y:e.clientY,id:e.pointerId};
    handle.setPointerCapture(e.pointerId);
  }
  function move(e:PointerEvent){
    if(!grab||grab.id!==e.pointerId)return;
    if(!moved && Math.hypot(e.clientX-grab.x,e.clientY-grab.y)<6)return;
    moved=true;
    place(e.clientX-23,e.clientY-22);
  }
  function up(){grab=undefined}
  function click(e:MouseEvent){
    if(moved&&e.detail){e.preventDefault();moved=false}
  }
  function resize(){dock.style.removeProperty('--dx');dock.style.removeProperty('--dy')}
  function filter(){
    const term=input.value.trim().toLowerCase();
    const items=panel.querySelectorAll<HTMLElement>('.dev-actions>*');
    let title:HTMLElement|undefined;
    let count=0;
    items.forEach(el=>{
      if(el.hasAttribute('data-group')){title=el;el.toggleAttribute('data-skip',!!term);return}
      const hit=((title?.textContent??'')+' '+el.textContent).toLowerCase().includes(term);
      el.toggleAttribute('data-skip',!hit);
      if(hit){title?.removeAttribute('data-skip');count++}
    });
    panel.querySelector('output')!.textContent=count?'':'일치하는 실행 버튼이 없어요.';
    panel.scrollTop=0;
  }
  function toggle(){
    handle.title=dock.open?'도구 닫기':'개발자 도구 · 끌어서 이동';
    if(!dock.open){input.value='';filter()}
  }
  function escape(e:KeyboardEvent){
    if(e.key!=='Escape'||!dock.open||document.querySelector('dialog[open]'))return;
    e.stopPropagation();
    if(input.value){input.value='';filter()}else{dock.open=false;handle.focus()}
  }
  toggle();
  handle.addEventListener('pointerdown',down);
  handle.addEventListener('pointermove',move);
  handle.addEventListener('pointerup',up);
  handle.addEventListener('pointercancel',up);
  handle.addEventListener('click',click);
  input.addEventListener('input',filter);
  dock.addEventListener('toggle',toggle);
  window.addEventListener('resize',resize);
  window.addEventListener('keydown',escape,true);
  return ()=>{
    handle.removeEventListener('pointerdown',down);
    handle.removeEventListener('pointermove',move);
    handle.removeEventListener('pointerup',up);
    handle.removeEventListener('pointercancel',up);
    handle.removeEventListener('click',click);
    input.removeEventListener('input',filter);
    dock.removeEventListener('toggle',toggle);
    window.removeEventListener('resize',resize);
    window.removeEventListener('keydown',escape,true);
  };
}

export function DevPanel(p: {
  s: GameState; run: (f: (s: GameState) => unknown) => void;
  speed: number; setSpeed: (n: number) => void; reset: () => void; quick: () => void;
  quickFour: () => void; oldFlow: () => void;
}) {
  const panel=useRef<HTMLElement>(null);
  useLayoutEffect(()=>bindDock(panel.current!),[]);
  const { s, run } = p;
  const name = (id: string) => s.members.find((m) => m.id === id)?.name ?? id;
  return (
    <section class="dev" ref={panel}>
      <style>{dockCss}</style>
      <div class="dev-head"><b>개발 도구</b><input aria-label="실행 버튼 검색" type="search" placeholder="실행 버튼 검색 · 전화, 월말, 예보"/></div>
      <output aria-live="polite"/>
      <details class="row"><summary>효과음 미리 듣기 ({SFX_NAMES.length})</summary>
        {SFX_NAMES.map((n) => <button key={n} onClick={() => play(n)}>{SFX_LABEL[n]}</button>)}
      </details>
      <div class="row dev-actions">
        <b data-group="">시간 · 진행</b>
        <button onClick={() => run((x) => act.finishAll(x))} disabled={s.phase !== 'running'}>즉시 진행</button>
        <button disabled={!handActive(s, R)} onClick={() => run((x) => act.hand.devRedraw(x))}>손패 새로 뽑기</button>
        <button disabled={!handActive(s, R)} onClick={() => run((x) => act.hand.devUrgent(x))}>급한 일 만들기</button>
        <button onClick={() => run(nextDay)}>하루 넘기기</button>
        <button onClick={() => run((x) => { for (let i = 0; i < 7; i++) nextDay(x); })}>7일 넘기기</button>
        <button disabled={s.mode === 'offseason'} onClick={() => run((x) => { for (let i = 0; i < 400 && x.mode !== 'offseason'; i++) nextDay(x); })}>공백기로 건너뛰기</button>
        <button onClick={() => run((x) => { if (openReport(x)) act.closeNotebook(x); for (let i = 0; i < 40 && !openReport(x); i++) nextDay(x); })}>월말로 건너뛰기</button>
        <button onClick={() => run((x) => { markSeen(x, 'rank'); markSeen(x, 'settle'); actUntil(x, liveDay); markSeen(x, 'rank'); })}>활동 첫날로</button>
        <button onClick={() => run((x) => { markSeen(x, 'rank'); const d = x.day; actUntil(x, (y) => y.day >= d + 7 || (y.day > d && pendingActivity(y)?.kind === 'rank'), 8); })}>활동 한 주 넘기기</button>
        <button onClick={() => run((x) => { const n = x.activity?.records.length ?? 0; actUntil(x, (y) => (y.activity?.records.length ?? 0) > n); markSeen(x, 'rank'); })}>활동 끝까지(결산)</button>
        <button onClick={() => run((x) => { x.company.debutDay = x.day; })}>{typeof s.company.debutDay === 'number' ? `데뷔일 DAY ${s.company.debutDay + 1}(다시: 오늘로)` : '데뷔일 = 오늘(정산서 시험)'}</button>
        <b data-group="">능력 · 상태</b>
        <button onClick={() => run((x) => { x.manager.xp.negotiate = (x.manager.xp.negotiate ?? 0) + 6; })}>협상 경험 +6</button>
        <button onClick={() => run((x) => { for (const k of Object.keys(x.manager.xp)) x.manager.xp[k] = (x.manager.xp[k] ?? 0) + 6; })}>기술 경험 +6</button>
        <button onClick={() => run((x) => { x.members[0]!.state.stamina = 10; })}>멤버1 체력 10(사건 시험)</button>
        <b data-group="">연락 · 회의 · 제작</b>
        <button disabled={!s.members.length} onClick={() => run((x) => devCall(x, R))}>전화 걸려 오게(채팅 시험)</button>
        <button disabled={!s.members.length} onClick={() => run((x) => { x.naming = { company: x.naming?.company ?? false, group: false, vote: null }; act.openGroupVote(x); })}>그룹명 투표 시험</button>
        <button disabled={!s.members.length} onClick={() => run((x) => act.team.devRoles(x))}>역할 회의 시험</button>
        <button disabled={!s.members.length || s.company.debutDay == null} onClick={() => run((x) => act.team.devConcept(x))}>콘셉트 회의 시험</button>
        <button disabled={!s.members.length} onClick={() => run((x) => act.song.devOpen(x))}>데뷔곡 제작 시험</button>
        <button disabled={!s.song || !s.song.firstVerse} onClick={() => run((x) => act.song.devTake(x))}>데뷔곡 녹음 시험</button>
        <button disabled={!s.song || !s.song.firstVerse} onClick={() => run((x) => act.song.devReview(x))}>데뷔곡 첫 결산 시험</button>
        <b data-group="">성장 · 회사 · 예보</b>
        <button onClick={() => run((x) => { for (const m of x.members) for (const k of SKILLS) m.skills[k] = Math.min(100, m.skills[k] + 10); })}>멤버 실력 +10(유형 시험)</button>
        <button onClick={() => run((x) => { ensureOps(x).offer = { kind: 'tier', to: nextTier(x.company.tier, R.company) ?? '중소' }; })}>회사 제안: 승급</button>
        <button onClick={() => run((x) => { ensureOps(x).offer = { kind: 'restructure' }; })}>회사 제안: 구조조정</button>
        <button disabled={!s.opening} onClick={() => run((x) => devPressure(x, R, 'goal'))}>압박: 데뷔 목표(인기 줄)</button>
        <button disabled={!s.opening} onClick={() => run((x) => devPressure(x, R, 'eval'))}>압박: 인기 부족 평가</button>
        <button onClick={() => run((x) => devPressure(x, R, 'warn'))}>압박: 대표 경고</button>
        <button onClick={() => run((x) => devPressure(x, R, 'limit'))}>압박: 비용 ↑ · 돈 되는 일</button>
        <button disabled={!s.members.length} onClick={() => run((x) => devPressure(x, R, 'bored'))}>압박: 지루함 톡</button>
        <button onClick={() => run((x) => devDorm(x, R))}>숙소 · 팬 이벤트 시험(돈 · 데뷔 채움)</button>
        <button disabled={!s.opening} onClick={() => run((x) => devSignpost(x, R, 'down'))}>예보: ↓ (인기 평평)</button>
        <button disabled={!s.opening} onClick={() => run((x) => devSignpost(x, R, 'mock'))}>예보: 모의 평가</button>
        <button onClick={() => run((x) => devSignpost(x, R, 'full'))}>예보: 막대 채우기</button>
        <button onClick={() => run((x) => devSignpost(x, R, 'poor'))}>예보: 잔고 줄이기(크게 잠금)</button>
        <button onClick={() => run((x) => { ensureOps(x).offer = { kind: 'invest' }; x.company.balance = Math.min(x.company.balance, 100000); })}>회사 제안: 투자</button>
        <button disabled={!s.members.length} onClick={() => run((x) => devShow(x, false))}>공연 시험(조건 채움)</button>
        <button disabled={!s.members.length} onClick={() => run((x) => devShow(x, true))}>공연 당일 시험</button>
        {([['절반', 0.65], ['저조', 0.3], ['취소', 0.2]] as const).map(([k, n]) => <button key={k} disabled={!s.members.length} onClick={() => run((x) => devShow(x, true, n, k === '취소'))}>공연 당일 {k}</button>)}
        <b data-group="">사건 · 방송</b>
        <button disabled={!s.members.length} onClick={() => run((x) => devBirthday(x, R))}>생일 전날 밤으로(자정 톡)</button>
        <button disabled={!x0(s)} onClick={() => run((x) => {
          skipTips(x);
          if (x.members.length >= teamSize(x, R)) removeMember(x, x.members[x.members.length - 1]!.id);
          act.cast(x, 'street');
        })}>보충 후보 시험(한 명 빼고 길거리)</button>
        <button disabled={s.members.length < 2} onClick={() => run((x) => devOpenExit(x, R))}>탈퇴 대화 시험</button>
        {(['녹화', '샘', '공개'] as const).map((k) => <button key={k} disabled={s.members.length < 2} onClick={() => run((x) => devMaskedStage(x, k, R))}>가면 {k} 시험</button>)}
        {(['금', '은', '동', '꼴찌', '다침'] as const).map((k) => <button key={k} disabled={s.members.length < 2} onClick={() => run((x) => devSportsEnd(x, k))}>운동대회 결과 {k}</button>)}
        <button disabled={!s.members.length} onClick={() => run((x) => { forceIncident(x, 'rumor_article', [x.members[0]!.id]); })}>기사 대응 시험</button>
        <button disabled={!s.members.length} onClick={() => run((x) => { forceIncident(x, 'live_mistake_vocal', [x.members[0]!.id]); })}>라이브 실수 시험</button>
        <button disabled={!s.members.length} onClick={() => run((x) => { devFollow(x, R); })}>후속 톡 시험</button>
        <button disabled={!s.members.some((m) => m.id === 'T01')} onClick={() => run((x) => { act.seungjae.centerTake(x, { canRetake: true }); })}>표승재 센터 테이크 시험</button>
        <button disabled={!s.members.length} onClick={() => run((x) => devAnnual(x, 'sports', R))}>운동대회 시험</button>
        <button disabled={!s.members.length} onClick={() => run((x) => devAnnual(x, 'masked', R))}>복면 예능 시험</button>
        <button disabled={!s.members.length} onClick={() => run((x) => devAlumni(x, R))}>떠난 멤버 근황 시험</button>
        <b data-group="">시계 배속</b>
        {[1, 10, 60].map((n) => <button class={p.speed === n ? 'on' : ''} onClick={() => p.setSpeed(n)}>{n}×</button>)}
        <button class="ghost" onClick={p.reset}>새 판(새 시드)</button>
        <b data-group="">새 게임 · 현재 진행 교체</b>
        <button class="ghost" onClick={p.oldFlow}>옛 셀렉 흐름(후보 8명 · 5인)</button>
        <button class="ghost" onClick={p.quick}>빠른 시작(시험 멤버)</button>
        <button class="ghost" onClick={p.quickFour}>빠른 시작(첫 팀 네 명)</button>
      </div>
      <table>
        <thead><tr><th>멤버</th><th>{AXIS_LABEL.rapport}·{AXIS_LABEL.chemi}·{AXIS_LABEL.guard}</th><th>유형/단계</th><th>{AXIS_LABEL.loyal}</th><th>포텐</th><th>센스</th><th>기질</th><th>화법</th></tr></thead>
        <tbody>
          {s.members.map((m) => {
            const r = s.rel.mgr[m.id]!;
            return (
              <tr key={m.id}>
                <td>{m.name}</td>
                <td>{f1(r.rapport)} · {f1(r.chemi)} · {f1(r.guard)} {r.heart === null ? '(하트 비활성)' : ''}</td>
                <td>{mgrType(r)} / 가드 {band3(r.guard, R.guardCrackBands)} / 단계 {stage(r, R)}</td>
                <td>{f1(s.rel.loyal[m.id] ?? 0)} {loyalStep(s.rel.loyal[m.id] ?? 0, R.loyalBands)}</td>
                <td>{m.potential.size} {m.potential.lean.map((k) => SKILL_LABEL[k]).join('+') || '올라운더'}</td>
                <td>{m.sense}</td>
                <td>{(Object.keys(TEMPER_LABEL) as (keyof typeof TEMPER_LABEL)[]).map((k) => `${TEMPER_LABEL[k]}${m.temper[k]}`).join(' ')}</td>
                <td>{(Object.keys(SPEECH_LABEL) as (keyof typeof SPEECH_LABEL)[]).map((k) => `${SPEECH_LABEL[k]}${m.speech[k]}`).join(' ')}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <table>
        <thead><tr><th>쌍</th><th>{AXIS_LABEL.combi}·{AXIS_LABEL.battle}·{AXIS_LABEL.crack}</th><th>유형</th></tr></thead>
        <tbody>
          {Object.entries(s.rel.pairs).map(([k, r]) => (
            <tr key={k}><td>{name(r.a)} · {name(r.b)}</td><td>{f1(r.combi)} · {f1(r.battle)} · {f1(r.crack)}</td><td>{pairType(r, s, R)} / 크랙 {band3(r.crack, R.guardCrackBands)}</td></tr>
          ))}
        </tbody>
      </table>
      <p class="small">꼬리표: {s.tags.map((t) => `${TAG_LABEL[t.tag]}(${name(t.subject.split('|')[0]!)}→${t.target === 'manager' ? '매니저' : name(t.target.split('|')[1] ?? t.target)})`).join(', ') || '없음'}</p>
      <p class="small">기억 {s.memories.length}개: {s.memories.slice(-8).map((m) => `${name(m.owner)}:${m.tag}[${m.status}]`).join(', ')}</p>
      <p class="small">매니저 숨김: 자질 {Object.entries(s.manager.apt).map(([k, v]) => `${k}${v}`).join(' ')} · 양심 {f1(s.manager.conscience)} · 열린 사건 {s.incidents.filter((i) => i.status === 'open').map((i) => i.id).join(', ') || '없음'}</p>
      <p class="small">월말 숨김: 대표 성향 {s.company.ceoStyle} · 정산 {Object.entries(s.settle ?? {}).map(([id, t]) => `${name(id)} 손익${t.pnl} 마이너스${t.minus}달 뇌관${t.fuse}${t.black ? ' 흑자' : ''}`).join(' / ') || '없음'}</p>
      {s.opening && (
        <p class="small">창업: {s.opening.stage} · 평가 {s.opening.step} · 연장 {s.opening.extensions} · 데뷔일 {String(s.company.debutDay)}
          {' '}· 남은 후보 {Object.entries(s.opening.pools).map(([r, l]) => `${r} ${l.length}`).join(' / ')}
          {' '}· 후보 포텐 {s.opening.offers.map((c) => `${c.member.name}(${c.member.potential.size}${c.member.potential.lean.length ? '·' + c.member.potential.lean.join('+') : ''})`).join(', ') || '없음'}
          {' '}· 다른 회사 {s.otherCompany?.length ?? 0}명</p>
      )}
      {s.opening?.select && (
        <p class="small">셀렉 숨김(어긋남 폭 {selectSkew(s, R)}): {s.opening.select.cands.map((c) => `${c.member.name}(${c.member.potential.size} · ${(Object.keys(TEMPER_LABEL) as (keyof typeof TEMPER_LABEL)[]).map((k) => `${TEMPER_LABEL[k]}${c.member.temper[k]}`).join(' ')})`).join(', ')}</p>
      )}
      {s.opening?.weekReport && <p class="small">첫 주 보고 숨김: 신임 {s.opening.weekReport.trustBy}</p>}
      {s.team?.plans.length ? <p class="small">DEC-095 숨김: 콘셉트 맞음 {s.team.plans.map((p) => `${p.concept}/${p.title} ${f1(p.fit)}${p.repeat ? '(연달아)' : ''}`).join(', ')}</p> : null}
      {s.life && <p class="small">DEC-093 숨김: 바닥 날 {Object.entries(s.life.low).filter(([, v]) => v).map(([id, v]) => `${name(id)} ${v}/${s.life!.signals[id] ?? 0}신호`).join(', ') || '없음'} · 약한 고리 {Object.entries(s.life.weak).map(([id, v]) => `${name(id)} ${v}`).join(', ') || '없음'} · 기사 {s.life.press.map((c) => `${c.kind}:${c.choice}${c.truth ? '(사실)' : ''}${c.resurfaced ? '·터짐' : ''}`).join(', ') || '없음'}</p>}
      <p class="small muted">처리한 사건 {s.processed.length}개 · 난수 상태 {s.rng}</p>
    </section>
  );
}
