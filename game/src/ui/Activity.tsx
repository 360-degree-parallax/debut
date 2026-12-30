import { PersonalSchedule, currentDays } from './PersonalSchedule';
import { assignmentAt } from '../core/personal-settlement';
// 활동기 화면(DEC-085 · con-05-activity): 오늘 일정 머리 줄 · 컴백까지 한 줄 · 주간 순위 카드 · 활동 결산 · 시상식 · 세 겹.
// 엔진(core/activity.ts)이 만든 글과 공개 값(팀 팬 수 · 순위 · 돈)만 그린다. 앨범 완성도 · 멤버별 인지 · 코어팬 숫자는 쓰지 않음.
import {
  ACT_DATA, activityView, markSeen, memberLayers, pendingActivity, replyAward,
} from '../core/activity';
import { Num } from './num';
import { SceneMusic } from './scene-music';
import { releaseScene } from '../core/activity-scenes';
import { FanSign } from './act/FanSign';
import { Release } from './act/Release';
import { Settle } from './act/Settle';
import { Awards } from './act/Award';
import { RankShow, ShowOverlay, WeekBoardButton } from './StageDay';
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
      {v.phase === 'live' && <WeekBoardButton s={s} />}
      <PersonalSchedule s={s} days={currentDays(s)}/>
      {sched && <p class="act-sched">{sched}</p>}
      {!sched && !assignmentAt(s,s.day) && v.phase === 'live' && v.rest && <p class="act-sched quiet">{ACT_DATA.lines.restDay}</p>}
      {v.producer && <p class="act-prod">{v.producer}</p>}
      <p class="act-fans">팬 <b><Num value={v.fans.core + v.fans.light} unit="명" /></b></p>
    </div>
  );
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

/** 순위 발표 → 결산 → 시상식 → 공개된 날 → 팬사인회 순서로 하나씩. 없으면 null. App이 다른 모달이 없을 때만 그림. */
export function ActivityOverlay({ s, run }: { s: GameState; run: Run }) {
  const p = pendingActivity(s);
  if (!p) return releaseScene(s) ? <><SceneMusic at="act-release" /><Release s={s} run={run} /></> : <><SceneMusic at="act-fansign" /><FanSign s={s} run={run} /></>;
  // 음악방송 날(DEC-204): 무대 · 순위 발표는 가로 전체 화면
  if (p.kind === 'show') return <ShowOverlay s={s} run={run} />;
  if (p.kind === 'rank') return <RankShow key={`${p.rank.cycle}.${p.rank.week}`} s={s} r={p.rank} close={() => run((x) => markSeen(x, 'rank'))} />;
  if (p.kind === 'settle') return <><SceneMusic at="act-settle" /><Settle key={p.rec.cycle} s={s} rec={p.rec} close={() => run((x) => markSeen(x, 'settle'))} /></>;
  return <><SceneMusic at="act-award" /><Awards s={s} list={p.list} choose={(a, prize, i) => run(x => replyAward(x, R, a, prize, i))} close={() => run((x) => markSeen(x, 'award'))} /></>;
}
