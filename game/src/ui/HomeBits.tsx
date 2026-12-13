import { points } from '../core/points';
// 홈 개선 조각(DEC-115 · DEC-118): 매니저 감 띠 · 멤버 표정 배지 · 홈 상태 띠. 값 계산은 core/homeview.ts, 여기는 그리기만.
// 성공 가능성은 숫자로 안 냄(4칸 막대 + 한마디). 숨김 값은 받지도 내지도 않음.
import { HAND_DATA } from '../core/hand';
import { GUT_BANDS, coreAvg, gutBand, gutSteps, moodsFor, teamGrade, type GutBand } from '../core/homeview';
import type { GameState } from '../core/model';
import { R } from '../game';
import './homebits.css';

const H = HAND_DATA.home;

/** 감 한마디(숫자 없음). 옛 화면(App · Week)도 같이 씀. */
export const gutText = (p: number): string => H.gut[gutBand(p, R)];

/** 4칸 막대 + 한마디. band는 4띠 중 하나. */
export function GutMeter({ p }: { p: number }) {
  const b: GutBand = gutBand(p, R);
  const n = gutSteps(b);
  return (
    <span class={`gut gut-${b}`} role="img" aria-label={`${H.gutLabel} ${n}/${GUT_BANDS.length}`}>
      <span class="gut-bar" aria-hidden="true">{GUT_BANDS.map((_, i) => <i key={i} class={i < n ? 'on' : ''} />)}</span>
      <span class="gut-word">{H.gut[b]}</span>
    </span>
  );
}

/** 얼굴 모양 CSS 배지(신남 · 보통 · 긴장). 색만으로 구분하지 않고 입 모양이 다름. */
export function MoodIcon({ mood }: { mood: 'up' | 'mid' | 'tense' }) {
  return <span class={`mood m-${mood}`} role="img" aria-label={H.mood[mood]}><i /><i /><b /></span>;
}
/** 대상 멤버마다 표정 배지(얼굴 아래에 겹쳐 놓음, 최대 3). 판정 없는 업무는 아무것도 안 그림. */
export function MoodRow({ s, ids, chance }: { s: GameState; ids: string[]; chance: number | null }) {
  const list = moodsFor(s, ids, chance, R).slice(0, 3);
  if (!list.length) return null;
  return <span class="moods">{list.map((m) => <MoodIcon key={m.id} mood={m.mood} />)}</span>;
}

/** 홈 상태 띠: 팀 등급 글자 + 멤버별 본업 실력 막대(공개 값). 전신 장면 바로 아래. */
export function StatusBand({ s, line }: { s: GameState; line?: boolean }) {
  if (!s.members.length) return null;
  const g = teamGrade(s, R);
  if (line) { // 주간표(Studio) 위 한 줄 요약(DEC-135 P2): 등급 상자 · 막대 대신 등급 + 멤버별 값을 글 한 줄로
    return (
      <div class="sband sb-line" aria-label={H.band.label}>
        {g && <span class={`sb-grade g-${g.letter}`} aria-label={`${H.band.grade} ${g.letter}`}><small>{H.band.grade}</small><b>{g.letter}</b></span>}
        {s.members.map((m) => <span key={m.id} class="sb-one"><span class="sb-nm">{m.name}</span> <b>{points(Math.round(coreAvg(s, m.id) * 10) / 10, R)}</b></span>)}
      </div>
    );
  }
  return (
    <div class="sband" aria-label={H.band.label}>
      {g && <span class={`sb-grade g-${g.letter}`} aria-label={`${H.band.grade} ${g.letter}`}><small>{H.band.grade}</small><b>{g.letter}</b></span>}
      <ul class="sb-bars">
        {s.members.map((m) => {
          const v = Math.round(coreAvg(s, m.id) * 10) / 10;
          return (
            <li key={m.id}>
              <span class="sb-nm">{m.name}</span>
              <span class="sb-track" role="img" aria-label={`${m.name} ${points(v, R)}`}>
                <span style={{ width: `${Math.max(2, Math.min(100, v))}%` }} />
                {g && <em style={{ left: `${Math.min(100, g.target)}%` }} />}
              </span>
              <span class="sb-v">{points(v, R)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
