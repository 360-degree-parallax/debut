// DEC-239 멤버 비교 「겹친 별」: 가운데 큰 별에 네 명을 겹치고 양옆 무대 높이로 고른 값을 보임. 자리 = 확정 시안 993×459.
// TEAM 안에서 여는 온 화면 창. 고른 실력 · 켠 멤버는 Me가 들고 있어 상세를 보고 와도 남음.
import { useEffect, useRef, useState } from 'preact/hooks';
import { SKILLS, type GameState, type SkillId } from '../core/model';
import { R } from '../game';
import { SKILL_LABEL, STATE_LABEL } from '../core/labels';
import { skillDetail } from './practice-result';
import { Grade } from './pixel';
import { TEAM, fill, skillGains, type TeamNav } from './team-view';
import { vnBust } from './vn-art';
import { standArt } from './new-art';
import { memberColor } from './vn-logic';
import { portraitUrl, cssUrl } from './Face';
import { memberImg } from './member-art';
import { onStillArt, readStillArt, stillArtOn } from './still-art';
import { given } from './record/common';
import { columns, points, scaleTop, spread, tapMember, type Pt } from './team-star-model';
import './team-star.css';

const M = TEAM.compare;
const STATES = Object.keys(STATE_LABEL) as (keyof typeof STATE_LABEL)[];
type StateKey = (typeof STATES)[number];
export interface CompareView { skill: SkillId; cond: boolean; state: StateKey; who: string | null }
export const COMPARE_START: CompareView = { skill: SKILLS[0]!, cond: false, state: 'stamina', who: null };

const CX = 496.5, CY = 226, RAD = 124;
const color = (id: string) => memberColor(id)?.bg ?? '#b794ff';
/** 993 좌표 → 별 상자 안 자리(글자 · 그림이 같은 배율 --k를 씀) */
const k = (v: number) => 'calc(var(--k) * ' + v.toFixed(1) + ')';
const path = (p: Pt[]) => p.map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1)).join(' ');

const stillNow = () => stillArtOn(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, readStillArt());

export function TeamStar({ s, nav, view, set }: { s: GameState; nav: TeamNav; view: CompareView; set: (v: CompareView) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [still, setStill] = useState(stillNow);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal?.();
    const off = onStillArt(() => setStill(stillNow()));
    return () => { off(); d?.close?.(); };
  }, []);
  const members = s.members;
  const { cond, skill, state } = view;
  const who = members.some((m) => m.id === view.who) ? view.who : null;
  const keys: string[] = cond ? STATES : SKILLS;
  const sel = cond ? state : skill;
  const axis = keys.indexOf(sel);
  const label = (key: string) => cond ? STATE_LABEL[key as StateKey] : SKILL_LABEL[key as SkillId];
  const data = members.map((m) => ({
    m,
    values: cond ? STATES.map((x) => Math.round(m.state[x])) : SKILLS.map((x) => skillDetail(m.skills[x]).score),
    gain: cond ? 0 : skillGains(s, m.id).find((g) => g.id === skill)!.gain,
  }));
  const top = cond ? 100 : scaleTop(data.flatMap((d) => d.values), R.notebook.skillGrade);
  const best = Math.max(0, ...data.map((d) => d.values[axis]!));
  const cols = columns(members.length);
  const poly = data.map((d) => points(d.values, CX, CY, RAD, top));
  const dots = spread(poly.map((p) => p[axis]!), axis, keys.length);
  const end = points(keys.map(() => top), CX, CY, RAD, top)[axis]!;
  // 켠 사람은 맨 위, 나머지는 큰 별부터
  const order = data.map((_, i) => i).sort((a, b) => Number(data[a]!.m.id === who) - Number(data[b]!.m.id === who)
    || data[b]!.values.reduce((n, v) => n + v, 0) - data[a]!.values.reduce((n, v) => n + v, 0));
  const pick = (id: string) => {
    const t = tapMember(who, id);
    if (t.detail) nav.go('big', t.detail);
    else set({ ...view, who: t.who });
  };
  const lowBar = R.notebook.lowBar;
  return <dialog ref={ref} class="tm-star" data-team-star data-mode={cond ? 'cond' : 'skill'} data-still={still ? '' : undefined}
    aria-label={M.title} onCancel={(e) => { e.preventDefault(); nav.back(); }}
    onClick={(e) => { if (who && !(e.target as HTMLElement).closest('button')) set({ ...view, who: null }); }}>
    <i class="ts-backdrop" style={{ background: 'linear-gradient(#120c24b0,#120c2460 40%,#120c24ec),' + cssUrl('scene/portrait/monthly-stage.webp') + ' 50% 40%/cover' }} />
    <div class="ts-stage">
      <div class="ts-head"><button type="button" class="ts-back" aria-label={TEAM.common.back} onClick={() => nav.back()}>‹</button><h2>{M.title}</h2></div>
      {data.map((d, i) => {
        const m = d.m, v = d.values[axis]!, c = cols[i]!;
        const lit = who === m.id, dim = !!who && !lit, high = v === best, low = cond && v < lowBar;
        const h = Math.min(240, 78 + 150 * v / (top * 0.9));
        const grade = cond ? '' : skillDetail(m.skills[skill]).grade;
        return <button key={m.id} type="button" class={'ts-col' + (lit ? ' is-lit' : '') + (dim ? ' is-dim' : '') + (high && !dim ? ' is-best' : '') + (low ? ' is-low' : '')}
          data-member={m.id} data-height={Math.round(h)} aria-pressed={lit}
          aria-label={[m.name, label(sel), v + (grade ? ' ' + grade : ''), low ? M.low : '', d.gain > 0 ? fill(M.gain, { n: d.gain }) : '', lit ? M.detail : ''].filter(Boolean).join(' · ')}
          style={{ left: 'calc(var(--x) * ' + c.x + ')', width: 'calc(var(--x) * ' + c.w + ')', height: 'calc(var(--y) * ' + h.toFixed(1) + ')', '--c': color(m.id) } as never}
          onClick={() => pick(m.id)}>
          <img class="ts-bust" alt="" {...memberImg(portraitUrl(vnBust(m.id, high || lit ? 'smile' : undefined)?.src ?? standArt(m.id)), 'chest', { screen: 'team' })} />
          <span class="ts-box">
            <span class="ts-value">{cond ? v : v.toLocaleString('ko-KR')}</span>
            <span class="ts-row"><b>{given(m.name)}</b>{grade && <Grade g={grade} />}</span>
            {d.gain > 0 && <span class="ts-gain">{fill(M.gain, { n: d.gain })}</span>}
            {lit && <span class="ts-more" data-team-detail>{M.detail} ›</span>}
          </span>
        </button>;
      })}
      <div class="ts-radar" style={{ left: 'calc(var(--x) * ' + CX + ')', top: 'calc(var(--y) * ' + CY + ')' }}>
        <svg viewBox={[CX - 150, CY - 150, 300, 300].join(' ')} style={{ left: k(-150), top: k(-150), width: k(300), height: k(300) }}>
          {[1, 0.66, 0.33].map((f) => <polygon key={f} class={'ts-ring' + (f === 1 ? ' is-outer' : '')} points={path(points(keys.map(() => top * f), CX, CY, RAD, top))} />)}
          <path class="ts-axis" d={'M' + CX + ' ' + CY + 'L' + end[0].toFixed(1) + ' ' + end[1].toFixed(1)} />
          {order.map((i) => {
            const id = data[i]!.m.id, dim = !!who && id !== who;
            return <polygon key={id} class={'ts-shape' + (dim ? ' is-dim' : who ? ' is-lit' : '')} data-shape={id} points={path(poly[i]!)} style={{ '--c': color(id) } as never} />;
          })}
          {data.map((d, i) => !who || d.m.id === who ? <circle key={d.m.id} class="ts-dot" r="8" role="img" data-dot={d.m.id}
            aria-label={d.m.name + ' · ' + label(sel) + ' ' + d.values[axis]}
            style={{ transform: 'translate(' + dots[i]![0].toFixed(1) + 'px,' + dots[i]![1].toFixed(1) + 'px)', fill: color(d.m.id) }} /> : null)}
        </svg>
        {keys.map((key, i) => {
          const a = 2 * Math.PI * i / keys.length;
          return <button key={key} type="button" class="ts-axisname" data-axis={key} aria-pressed={key === sel}
            style={{ left: k((RAD + 26) * Math.sin(a)), top: k(-(RAD + 27) * Math.cos(a)) }}
            onClick={() => set(cond ? { ...view, state: key as StateKey } : { ...view, skill: key as SkillId })}><span>{label(key)}</span></button>;
        })}
      </div>
      <button type="button" class="ts-mode" data-team-mode onClick={() => set({ ...view, cond: !cond })}><span>{cond ? M.skills : M.condition}</span></button>
    </div>
  </dialog>;
}
