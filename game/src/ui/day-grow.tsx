// 낮과 밤 하루(DEC-272): SD 얼굴 줄 + 체력 칸. 밤에는 오늘 자란 실력의 새 칸이 얼굴 위에서 차례로 켜진다.
// 값은 오늘 결과에 적힌 것만 읽는다(지어내지 않음). 규칙 · 저장은 그대로.
import { SKILLS, type GameState, type SkillId } from '../core/model';
import { SKILL_LABEL } from '../core/labels';
import { displayChange } from '../core/points';
import { R } from '../game';
import { skillDetail } from './practice-result';
import { PxCells, PxFace } from './pixel';

export interface Grow { skill: SkillId; label: string; value: number; /** 다음 등급까지의 칸: 오늘 전 → 지금(0~1) */ from: number; to: number }

/** 오늘 결과에 적힌 실력 증가. 멤버마다 큰 것부터. */
export function growToday(s: GameState): Map<string, Grow[]> {
  const out = new Map<string, Grow[]>();
  for (const m of s.members) {
    const rows: Grow[] = [];
    for (const k of SKILLS) {
      let value = 0, raw = 0;
      for (const c of s.results) if (c.day === s.day) for (const ch of c.changes) {
        if (ch.by <= 0 || ch.label !== `${m.name} ${SKILL_LABEL[k]}`) continue;
        value += displayChange(ch, R);
        raw += ch.from === undefined ? ch.by / R.studio.pointScale : ch.by;
      }
      value = Math.round(value * 10) / 10;
      if (value <= 0) continue;
      const now = skillDetail(m.skills[k]), before = skillDetail(m.skills[k] - raw);
      // 오늘 등급이 올랐으면 새 등급의 칸은 빈 곳에서부터
      rows.push({ skill: k, label: SKILL_LABEL[k], value, from: before.grade === now.grade ? before.progress : 0, to: now.progress });
    }
    if (rows.length) out.set(m.id, rows.sort((a, b) => b.value - a.value));
  }
  return out;
}

/** 다섯 칸. 오늘 늘어난 부분은 차례(order)대로 켜진다. */
export function GrowTag({ g, order }: { g: Grow; order: number }) {
  return <span class="day-grow" data-grow={g.skill}>
    <span class="t">{g.label}<b>+{g.value.toLocaleString('ko-KR')}</b></span>
    <span class="c" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => {
      const fill = (v: number) => Math.round(Math.max(0, Math.min(1, v * 5 - i)) * 100);
      const a = fill(g.from), b = Math.max(a, fill(g.to));
      // 조금만 늘어도 보이게 새 부분은 최소 1/4칸
      const lit = b > a || (g.to > g.from && i === Math.min(4, Math.floor(g.to * 5)));
      return <i key={i} style={{ '--a': a + '%' }}>{lit && <u style={{ left: Math.min(a, 75) + '%', width: Math.max(25, b - a) + '%', animationDelay: `${.3 + order * .35 + i * .08}s` }} />}</i>;
    })}</span>
  </span>;
}

/** SD 얼굴 줄 + 체력 칸. 얼굴 위에는 오른 값(진행 중) 또는 자란 실력(밤). */
export function RunFaces({ s, on, ups, grows, lines = 1, onPick }: {
  s: GameState; /** 지금 일정의 멤버(일부일 때만 테두리) */ on?: string[]; ups?: (name: string) => number;
  grows?: Map<string, Grow[]>; lines?: number; onPick: (id: string) => void;
}) {
  const some = !!on && on.length < s.members.length;
  let order = 0;
  return <ul class="sun-faces run-faces" aria-label="멤버 체력">{s.members.map((m) => {
    const v = Math.round(m.state.stamina), low = v < R.studio.lowStamina, n = Math.round((ups?.(m.name) ?? 0) * 10) / 10;
    return <li key={m.id}>
      <span class="up">{n > 0 && <b>+{n.toLocaleString('ko-KR')}</b>}{grows?.get(m.id)?.slice(0, lines).map((g) => <GrowTag key={g.skill} g={g} order={order++} />)}</span>
      <button type="button" data-face={m.id} class={[some && on!.includes(m.id) ? 'on' : '', low ? 'low' : ''].join(' ')} aria-label={`${m.name} 상태 보기 · 체력 ${v}`} onClick={() => onPick(m.id)}>
        <PxFace id={m.id} on={some && on!.includes(m.id)} /><PxCells v={v / 100} w={4} low={low} />
      </button>
    </li>;
  })}</ul>;
}
