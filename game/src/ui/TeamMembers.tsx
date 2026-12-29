import { levelOf } from '../core/member-level';
// TEAM 「멤버」(DEC-373): 이름 · 상태 · 실력 일곱(두 줄) · 관계 세 값 한 화면. 오른쪽 일러스트가 그라데이션으로 스며듦. 좌표는 시안 993×459(team-member.css --u).
import type { GameState } from '../core/model';
import { R } from '../game';
import { SKILL_LABEL, STATE_LABEL } from '../core/labels';
import { memberRel } from './notebook-view';
import { memberColor } from './vn-logic';
import { portraitUrl } from './Face';
import { WARDROBE, WARDROBE_MEMBERS, freshOutfits, wardrobeOpen } from '../core/wardrobe';
import { Wardrobe } from './Wardrobe';
import { HOME_EVENT, RESUME_EVENT } from './ScenePause';
import { TEAM, bigArt, fill, skillGains, startMember, type TeamNav } from './team-view';

type Run = (f: (s: GameState) => unknown) => void;
const M = TEAM.members;
const colorOf = (id: string) => memberColor(id)?.bg ?? '#9B7BF0';
/** 옷장은 첫 팀 네 명만 */
const dressed = (id: string) => wardrobeOpen() && WARDROBE_MEMBERS.includes(id);
const drawn = (id: string) => bigArt(id).startsWith('art/');
const thumbOf = (id: string) => (drawn(id) ? `art/link-team/${id}.webp` : `roster/pixel/portrait/${id}.webp`);
const amount = (n: number) => n.toLocaleString('ko-KR');
/** 체력은 50 밑, 멘탈 · 의욕은 다른 화면과 같은 빨간 선. */
const low = (k: keyof typeof STATE_LABEL, v: number) => v < (k === 'stamina' ? R.notebook.teamStaminaBar : R.notebook.lowBar);

/** id = 보려는 사람(마지막에 본 사람). 없거나 팀에 없으면 startMember 규칙. */
export function TeamMember({ s, id, nav, pick }: { s: GameState; id: string | null; nav: TeamNav; pick: (id: string) => void }) {
  const sel = startMember(s, id);
  const m = s.members.find((x) => x.id === sel);
  if (!m) return <div class="tm2 tm2-none"><p>{M.empty}</p></div>;
  const gains = skillGains(s, m.id);
  const rel = memberRel(s, m.id);
  return (
    <div class="tm2" data-member={m.id} style={{ '--c': colorOf(m.id) } as never}>
      <i class="tm2-glow" aria-hidden="true" />
      <div class="tm2-art" aria-hidden="true">
        {s.members.map((x) => <img key={x.id} src={portraitUrl(bigArt(x.id))} alt="" draggable={false} data-who={x.id}
          class={(x.id === m.id ? 'on' : '') + (drawn(x.id) ? '' : ' px')} />)}
      </div>
      <i class="tm2-shade" aria-hidden="true" />
      <div class="tm2-info" key={m.id}>
        <div class="tm2-head">
          <h2>{m.name} <small title={`경험치 ${Math.floor(m.progress?.xp ?? 0)} / 100`}>Lv.{levelOf(m)}</small></h2>
          <button type="button" class="tm2-link note" data-team-profile aria-label={fill(M.openProfile, { name: m.name })} onClick={() => nav.go('note', m.id)}>{TEAM.common.note} ›</button>
          <div class="tm2-acts">
            <button type="button" class="tm2-link" data-team-goal onClick={() => nav.go('goals')}>{M.monthGoals}</button>
            {s.members.length > 1 && <button type="button" class="tm2-link" data-team-compare onClick={() => nav.go('compare')}>{M.compare}</button>}
            {dressed(m.id) && <button type="button" class="tm2-link" data-team-wear onClick={() => nav.go('wear', m.id)}>{WARDROBE.text.title}
              {freshOutfits(s).some((k) => k.startsWith(m.id + ':')) && <i class="wr-dot" role="img" aria-label={WARDROBE.text.fresh} />}</button>}
          </div>
        </div>
        <div class="tm2-states">
          {(Object.keys(STATE_LABEL) as (keyof typeof STATE_LABEL)[]).map((k) => {
            const value = Math.round(m.state[k]);
            const isLow = low(k, m.state[k]);
            const hint = isLow ? M[`${k}Low` as const] : undefined;
            return <span key={k} class={isLow ? 'low' : ''} data-state={k} title={hint}
              role="img" aria-label={[`${STATE_LABEL[k]} ${value}`, hint].filter(Boolean).join(' · ')}>{STATE_LABEL[k]}<b>{value}</b></span>;
          })}
        </div>
        <ul class="tm2-skills" aria-label={M.skills}>
          {gains.map((d, i) => (
            <li key={d.id} data-skill={d.id} data-grade={d.grade} style={{ '--i': i } as never}
              aria-label={[SKILL_LABEL[d.id], d.mark, d.gain > 0 ? `${M.thisMonth} +${amount(d.gain)}` : ''].filter(Boolean).join(' · ')}>
              <span>{SKILL_LABEL[d.id]}</span>{d.gain > 0 && <em>+{amount(d.gain)}</em>}<b>{d.mark}</b>
              <span class="tm2-bar"><i style={{ width: Math.max(0, Math.min(1, d.progress)) * 100 + '%' }} /></span>
            </li>
          ))}
        </ul>
        <div class="tm2-rel">{rel?.bars.map((b) => <span key={b.key} data-rel={b.key}>{b.label}<b>{b.value}</b></span>)}</div>
      </div>
      {s.members.length > 1 && <div class="tm2-faces" role="group" aria-label={M.members}>
        {s.members.map((x) => <button type="button" key={x.id} data-member={x.id} aria-pressed={x.id === m.id} aria-label={x.name}
          style={{ '--c': colorOf(x.id) } as never} onClick={() => { if (x.id !== m.id) pick(x.id); }}>
          <i class={drawn(x.id) ? '' : 'px'} style={{ backgroundImage: `url("${portraitUrl(thumbOf(x.id))}")` }} />
        </button>)}
      </div>}
    </div>
  );
}

/** DEC-234: 멤버 화면의 옷장. 여는 길 = nav.go('wear', 멤버 id). ‹ · 뒤로 가기는 온 화면(같은 멤버)으로. */
export function TeamWear({ s, id, run, nav }: { s: GameState; id: string; run: Run; nav: TeamNav }) {
  return <Wardrobe s={s} run={run} member={id} scope="me" close={nav.back}
    goStory={() => { nav.back(); dispatchEvent(new Event(HOME_EVENT)); dispatchEvent(new Event(RESUME_EVENT)); }} />;
}
