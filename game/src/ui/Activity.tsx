import { rookieWin } from './milestones';
import { RookieStage } from './Milestones';
import { PersonalSchedule, currentDays } from './PersonalSchedule';
import { assignmentAt } from '../core/personal-settlement';
// 활동기 화면(DEC-085 · con-05-activity): 오늘 일정 머리 줄 · 컴백까지 한 줄 · 주간 순위 카드 · 활동 결산 · 시상식 · 세 겹.
// 엔진(core/activity.ts)이 만든 글과 공개 값(팀 팬 수 · 순위 · 돈)만 그린다. 앨범 완성도 · 멤버별 인지 · 코어팬 숫자는 쓰지 않음.
import {
  ACT_DATA, activityView, markSeen, memberLayers, pendingActivity,
  type AwardResult, type CycleRecord, type WeekRank,
} from '../core/activity';
import { Money, Num, Rank } from './num';
import type { GameState } from '../core/model';
import { F, R } from '../game';
import './activity.css';

type Run = (f: (s: GameState) => unknown) => void;
const PHASE_NAME = { gap: '공백기', prep: '컴백 준비', live: '활동기' } as const;

/** 오늘 장면 맨 위: 단계 한 줄 + 고정 일정 한 줄(「06:00 사녹 출근 · 14:00 팬싸인회」) + 프로듀서 한 줄. */
export function ActivityHead({ s }: { s: GameState }) {
  const v = activityView(s, R, F);
  if (!v) return <PersonalSchedule s={s} days={currentDays(s)}/>;
  const sched = v.today.map((t) => t.time).join(' · '); // 「06:00 사녹 출근 · 15:00 팬사인회」
  return (
    <div class="act-head">
      <p class="act-line"><span class={`act-phase p-${v.phase}`}>{PHASE_NAME[v.phase]}</span>{v.line}</p>
      <PersonalSchedule s={s} days={currentDays(s)}/>
      {sched && <p class="act-sched">{sched}</p>}
      {!sched && !assignmentAt(s,s.day) && v.phase === 'live' && v.rest && <p class="act-sched quiet">{ACT_DATA.lines.restDay}</p>}
      {v.producer && <p class="act-prod">{v.producer}</p>}
      <p class="act-fans">팬 <b><Num value={v.fans.core + v.fans.light} unit="명" /></b> <span>(코어 <Num value={v.fans.core} /> · 라이트 <Num value={v.fans.light} />)</span></p>
    </div>
  );
}

/** 컴백까지 남은 날 한 줄(공백 주 계획). 날짜 당기기 · 미루기 제안은 없앰(DEC-113). */
export function ComebackPlan({ s }: { s: GameState }) {
  const v = activityView(s, R, F);
  if (!v || v.phase === 'live' || v.comebackIn === null) return null;
  return <div class="act-plan"><p class="act-plan-line">{v.line}</p></div>;
}

/** 수첩 멤버 카드 밑: 세 겹(공개 이미지 · 실제 · 팬덤 이미지) 글 세 줄. */
export function MemberLayers({ s, id }: { s: GameState; id: string }) {
  const l = memberLayers(s, id);
  if (!l || s.company.debutDay == null || s.day < s.company.debutDay) return null;
  return (
    <ul class="act-layers small">
      <li>{l.pub}</li>
      <li>{l.real}</li>
      <li>{l.fan}</li>
    </ul>
  );
}

/** 순위 카드 → 결산 → 시상식 순서로 하나씩. 없으면 null. App이 다른 모달이 없을 때만 그림. */
export function ActivityOverlay({ s, run }: { s: GameState; run: Run }) {
  const p = pendingActivity(s);
  if (!p) return null;
  return (
    <div class={`modal ${p.kind === 'rank' ? '' : 'wide'}`} role="dialog" aria-modal="true">
      <div class="modal-card act-card">
        {p.kind === 'rank' && <RankCard s={s} r={p.rank} close={() => run((x) => markSeen(x, 'rank'))} />}
        {p.kind === 'settle' && <Settle s={s} rec={p.rec} close={() => run((x) => markSeen(x, 'settle'))} />}
        {p.kind === 'award' && <Awards group={s.group.name} list={p.list} close={() => run((x) => markSeen(x, 'award'))} />}
      </div>
    </div>
  );
}

const PART_NAME = { music: '음원', album: '앨범', broadcast: '방송', vote: '투표' } as const;

function RankCard({ s, r, close }: { s: GameState; r: WeekRank; close: () => void }) {
  const W = ACT_DATA.rankWord;
  const head = r.win ? <Rank n={1} /> : r.nominee ? <><Rank n={r.rank} /> · <Rank n={1} /> 후보</> : <Rank n={r.rank} />;
  return (
    <div class="act-rank">
      <p class="act-kicker">활동 {r.week}주째 · 이번 주 음방 순위</p>
      <h2 class={`act-big ${r.win ? 'win' : r.nominee ? 'nom' : ''}`}>{s.group.name || '우리 팀'} {head}<small> / <Num value={r.teams} unit="팀" /></small></h2>
      <ol class="act-top">
        {r.top.map((t, i) => <li key={i} class={t === s.group.name ? 'us' : ''}><span class="num">{i + 1}</span>{t}</li>)}
      </ol>
      <dl class="act-words">
        {(Object.keys(PART_NAME) as (keyof typeof PART_NAME)[]).map((k) => (
          <div key={k}><dt>{PART_NAME[k]}</dt><dd class={`w-${r.words[k]}`}>{W[r.words[k]]}</dd></div>
        ))}
      </dl>
      {r.easy && <p class="act-note">신인에게 문이 넓은 「차트 나우」에서 후보에 올랐다.</p>}
      <button class="primary wide act-ok" onClick={close}>확인</button>
    </div>
  );
}

function Settle({ s, rec, close }: { s: GameState; rec: CycleRecord; close: () => void }) {
  const L = ACT_DATA.lines;
  const net = rec.revenue - rec.production;
  const fans = rec.liveChange && rec.liveChange.core + rec.liveChange.light;
  const next = rec.next==null ? null : s.calendar?.comebacks.filter(d=>d>rec.end).sort((a,b)=>a-b)[0] ?? rec.next;
  const best = rec.win ? <Rank n={1} /> : rec.bestRank ? <><Rank n={rec.bestRank} />{rec.nominee ? <> (<Rank n={1} /> 후보)</> : ''}</> : '순위 없음';
  return (
    <div class="mbook act-settle">
      <div class="mb-head"><h2>{rec.debut ? '데뷔 활동' : `컴백 활동 · ${rec.cycle}번째 앨범`} 결산</h2><span class="muted small">DAY {rec.comeback + 1} ~ {rec.end + 1}</span></div>
      <div class="mb-sum">
        <div><span class="muted small">최고 순위</span><b>{best}</b>{rec.bestWeek&&<small>{rec.bestWeek}주차</small>}</div>
        <div><span class="muted small">음악방송</span><b>{rec.win?'1위':rec.nominee?'1위 후보':'무대 '+rec.shows+'회'}</b></div>
        <div><span class="muted small">팬 순증</span><b class={fans==null?'':fans<0?'neg':'pos'}>{fans==null?'—':<Num value={fans} sign/>}</b></div>
      </div>
      <table class="mb-table">
        <tbody>
          <tr><td>팬 수</td><td class="num">코어 <Num value={rec.fans.core} /> · 라이트 <Num value={rec.fans.light} /></td></tr>
          <tr><td>활동 기간 변화</td><td class="num">{rec.liveChange?<>코어 <Num value={rec.liveChange.core} sign /> · 라이트 <Num value={rec.liveChange.light} sign /></>:'시작 기록 없음'}</td></tr>
          <tr><td>음원</td><td class="num">{ACT_DATA.musicWord[rec.music]}</td></tr>
          <tr><td>여론</td><td class="num">{ACT_DATA.opinionWord[rec.opinion]}</td></tr>
          <tr><td>음방 · 팬싸</td><td class="num">무대 {rec.shows}번 · 팬싸 {rec.fansigns}번</td></tr>
          <tr><td>앨범 판매</td><td class="num"><Num value={rec.albumSales} unit="장" /></td></tr>
          <tr><td>정산</td><td class="num"><span class="pos">+<Money v={rec.revenue} /></span> − 제작 <Money v={rec.production} /> = <b class={net < 0 ? 'neg' : 'pos'}><Money v={net} sign /></b></td></tr>
        </tbody>
      </table>
      {rec.albumPlan&&<p class="mb-note"><b>〈{rec.albumPlan.name}〉</b><br/>{rec.albumPlan.theme} · {rec.albumPlan.visual} · {rec.albumPlan.sound}</p>}
      {rec.concept && <p class="mb-note act-concept"><b>이번 콘셉트 평</b> 「{rec.concept.name}」 · {rec.concept.title} — {rec.concept.text}</p>}
      <p class="mb-note">{rec.producer}</p>
      <p class="mb-note">{rec.win ? L.win : rec.debut ? L.firstNoWin : L.noWin}</p>
      <p class="mb-note">{s.mode==='offseason'?'공백기 · ':''}{next==null?'다음 컴백 미정':'다음 컴백　DAY '+(next+1)+(next>s.day?' · D−'+(next-s.day):'')}</p>
      <div class="mb-foot"><button class="primary wide" onClick={close}>결산 닫기</button></div>
    </div>
  );
}

function Awards({ list, close, group }: { group:string; list: AwardResult[]; close: () => void }) {
  const win=rookieWin(list);
  const L = ACT_DATA.lines;
  return (
    <div class="mbook act-award">
      {win && <RookieStage {...win} group={group}/> }
      <div class="mb-head"><h2>연말 시상식</h2></div>
      <ul class="mb-list">
        {list.map((a, i) => (
          <li key={i} class={a.prize ? 'got' : ''}>
            {a.prize ? L.award!.replace('{시상식}', a.award).replace('{상}', a.prize) : L.awardNone!.replace('{시상식}', a.award)}
          </li>
        ))}
      </ul>
      <div class="mb-foot"><button class="primary wide" onClick={close}>닫기</button></div>
    </div>
  );
}
