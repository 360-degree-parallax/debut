import { crowdLabel } from '../core/crowd';
import {BuzzClip} from './PublicMotion';
// 결과 카드 본문(DEC-135 P2): 위에 큰 도장(등급) + 멤버 그림 위 큰 +N → 효과 한 줄 → 나머지 자세히는 접음.
// 숨김 값(라포 · 가드 · 케미 · 콤비 · 크랙 · 충성 · 기질 · 화법 · 포텐)은 Change에 없으므로 여기서도 그리지 않음.
import { displayChange, points } from '../core/points';
import { raisingText } from '../core/raising';
import { GRADE_NAME } from '../core/judge';
import { SKILL_NAME } from '../core/manager';
import type { Change, GameState, ResultCard } from '../core/model';
import { gainDays, recentGain } from '../core/today';
import { R } from '../game';
import { MemberFace } from './Face';
import { IllustOr } from './Illust';
import { fmtMan } from './num';
import { signed } from '../core/settle-fmt';
import { resultView, type RvItem } from './resultView';

/** 「변화 n개」 접기 글자(자리글 · _todo: codex — 화면 글은 Codex가 정함). */
const DETAIL_LABEL = (n: number) => `변화 ${n}개`;

const MGR_LABEL = /^(.+ 경험|.+ 단계)$/;
const sgn = (v: number) => `${v > 0 ? '+' : ''}${v}`;

/** 실력은 획득 점수와 변동 전후를 함께 표시한다. 나머지는 「체력 −6」. */
const chipText = (x: Change, label: string, s?: GameState) => {
  if (x.from === undefined || crowdLabel(x.label)) return `${label} ${x.unit === '원' ? fmtMan(x.by, true) : sgn(displayChange(x, R))}`;
  const g = s ? recentGain(s, x.label, R) : 0;
  return `${label} ${sgn(points(x.by, R))} (${points(x.from, R)} → ${points(x.from+x.by, R)})${g && g !== x.by ? ` · ${gainDays(R)}일 ${sgn(points(g, R))}` : ''}`;
};

/** 변화 칩을 멤버별 한 줄로 묶음: 멤버 → 나(매니저) → 그룹 · 회사. */
export function ChangeRows({ changes, s }: { changes: Change[]; s: GameState }) {
  if (changes.length === 0) return null;
  const rows: { who: string; id?: string; items: { x: Change; label: string }[] }[] = [];
  const put = (who: string, x: Change, label: string, id?: string) => {
    let r = rows.find((y) => y.who === who);
    if (!r) rows.push((r = { who, id, items: [] }));
    r.items.push({ x, label });
  };
  for (const m of s.members) for (const x of changes) if (x.label.startsWith(m.name + ' ')) put(m.name, x, x.label.slice(m.name.length + 1), m.id);
  const used = new Set(rows.flatMap((r) => r.items.map((i) => i.x)));
  for (const x of changes) if (!used.has(x) && MGR_LABEL.test(x.label)) put('나', x, x.label);
  for (const x of changes) if (!used.has(x) && !MGR_LABEL.test(x.label)) put('그룹 · 회사', x, x.label);
  return (
    <div class="chrows">
      {rows.map((r) => (
        <div key={r.who} class="chrow">
          <span class="chwho">{r.id && <MemberFace id={r.id} size={16} />}{r.who}</span>
          <span class="chips">{r.items.map(({ x, label }) => <span key={label} class={`ch ${x.by > 0 ? 'up' : 'down'}`}>{chipText(x, label, s)}</span>)}</span>
        </div>
      ))}
    </div>
  );
}



const bigNum = (x: Change) => {
  const v = x.unit === '원' ? signed(x.by) : x.from === undefined || crowdLabel(x.label) ? sgn(Math.round(displayChange(x, R) * 10) / 10) : sgn(points(x.by, R));
  return v;
};
const Chip = ({ i }: { i: RvItem }) => <span class={`rs-chip ${i.x.by > 0 ? 'up' : 'down'}`}><b>{bigNum(i.x)}</b><small>{i.label}</small></span>;

/** 위 한 덩어리: 등급 도장 · 멤버 그림 위 큰 +N · 멤버 아닌 큰 변화(매니저 · 그룹 · 회사). */
export function ResultTop({ c, s }: { c: ResultCard; s: GameState }) {
  const v = resultView(s, c, R.hand.view?.topChanges ?? 3);
  if (!v.grade && !v.members.length && !v.others.length) return null;
  return (
    <div class="rs">
      {v.grade && (
        <div class="rs-stamp">
          <span class="rs-kind">{c.roll?.skill ? `${SKILL_NAME[c.roll.skill] ?? c.roll.skill} 판정` : '판정'}</span>
          <b class="rs-grade grade">{GRADE_NAME[v.grade]}</b>
        </div>
      )}
      {v.members.length > 0 && (
        <div class={`rs-faces n${v.members.length}`}>
          {v.members.map((m) => (
            <figure key={m.id} class="rs-face">
              <div class="rs-pic">
                <IllustOr id={m.id} mood="neutral" className="rs-ill" fallback={<MemberFace id={m.id} size={160} />} />
                <span class="rs-chips">{m.items.map((i) => <Chip key={i.label} i={i} />)}</span>
              </div>
              <figcaption>{m.name}</figcaption>
            </figure>
          ))}
        </div>
      )}
      {v.others.length > 0 && <div class="rs-others">{v.others.map((i) => <Chip key={i.label} i={i} />)}</div>}
    </div>
  );
}

/** 결과 본문: 큰 요약 → 효과 한 줄 → 접힌 자세히(변화 전부 · 관계 줄). */
export function ResultBody({ c, s }: { c: ResultCard; s: GameState }) {
  const ending=s.endingRecords?.find(e=>e.day===c.day&&e.aired&&/^d[0-9]+:act_(live|prerec)\./.test(c.id));
  const hasMore = c.changes.length > 0 || !!c.combo || c.relationNotes.length > 0;
  return (
    <div class="rc-body rc2">
      <ResultTop c={c} s={s} />
      {ending&&<div class="bz-body ep-outcome"><BuzzClip clip={{kind:"stage",shot:ending.shot,ids:ending.aired==="duo"?["T20","T02"]:["T20"]}}/><b>{ending.aired==="duo"?"준희 · 태건 두 사람 엔딩":ending.kind==="duo"&&ending.ok?"리허설 완료 · 본방은 준희 단독":"준희 단독 엔딩"}</b></div>}
      <p class="rs-text">{c.text}</p>
      {c.roll?.review?.map((line,i)=><p key={i} class="rel-note">{line}</p>)}
      {hasMore && (
        <details class="ch-more rs-more">
          <summary>{DETAIL_LABEL(c.changes.length)}</summary>
          <ChangeRows changes={c.changes} s={s} />
          {c.combo && <p class="rel-note combo-note">{raisingText(c.combo.labelKey)}</p>}
          {c.relationNotes.map((n) => <p key={n} class="rel-note">{n}</p>)}
        </details>
      )}
    </div>
  );
}
