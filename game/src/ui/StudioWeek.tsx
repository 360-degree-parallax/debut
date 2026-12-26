// 주간표 조각: 일정 칸의 그림 · 수행자 얼굴, 바꾸기 전 「잃는 것」 미리 보기. 규칙은 core/studio-loss.ts · core/activity-art.ts, 여기는 그리기만.
// 숨김 값은 읽지 않는다. 시안(검증판 HTML · CSS)은 복사하지 않고 참고만 했다.
import { hasArt } from '../art';
import { activityArt } from '../core/activity-art';
import { changeLoss, type LossLine } from '../core/studio-loss';
import { participants, type Job, type StudioState } from '../core/studio';
import type { GameState } from '../core/model';
import { taskDef } from '../core/tasks';
import { R } from '../game';
import ui from '../../data/studio-week-ui.json';
import { FaceCrop } from './DayParts';
import { portraitUrl } from './Face';
import { money } from './num';
import { weekPic } from './week-art';
import './studio-week.css';

const fill = (tpl: string, vars: Record<string, string | number>): string =>
  tpl.replace(/\{([^}]+)\}/g, (_, k: string) => String(vars[k] ?? ''));

export const nameOf = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? '';
/** 일정 하나의 참여자 이름 글(전원이면 「전원」). */
export function whoText(s: GameState, j: Job): string {
  const ids = participants(s, j);
  return ids.length > 1 && ids.length >= s.members.length ? ui.cell.all : ids.map((id) => nameOf(s, id)).filter(Boolean).join(' · ');
}
/** 활동 카드 그림(표에 있고 파일이 있을 때만) — 없으면 null. */
export const artOf = (j: Job | undefined): string | null => (j ? activityArt(j.task, j.approach, hasArt) : null);

/** 수행자 얼굴: 최대 2명 겹쳐 놓고 넘치면 +n. 칸이 좁아 이름은 상세 줄에서. */
export function Faces({ s, job, size = 16 }: { s: GameState; job: Job; size?: number }) {
  const ids = participants(s, job);
  if (!ids.length) return null;
  const shown = ids.slice(0, 2);
  return (
    <span class="stw-faces" aria-hidden="true">
      {shown.map((id) => <FaceCrop key={id} id={id} size={size} round />)}
      {ids.length > shown.length && <small class="stw-more">+{ids.length - shown.length}</small>}
    </span>
  );
}

export function Thumb({ job, big }: { job: Job | undefined; big?: boolean }) {
  const src = artOf(job);
  if (!src) return null;
  return <img class={`stw-art ${big ? 'big' : ''}`} src={portraitUrl(weekPic(src), big ? 1 : 0.5)} alt="" width={612} height={408} loading="lazy" decoding="async" draggable={false} />;
}

/** 선택한 칸의 지금 일정: 그림 · 얼굴 · 이름. */
export function NowRow({ s, job }: { s: GameState; job: Job }) {
  return (
    <div class="stw-now" aria-label={ui.detail.now}>
      <Thumb job={job} big />
      <span class="stw-now-text">
        <b>{taskDef(job.task)?.name ?? job.task}</b>
        <Faces s={s} job={job} size={24} />
        <small>{whoText(s, job)}</small>
      </span>
    </div>
  );
}

const lineText = (l: LossLine): string => {
  const T = ui.loss as Record<string, string>;
  switch (l.id) {
    case 'promo': return fill(Number(l.vars.n) ? T.promoSome! : T.promoNone!, l.vars);
    case 'fan': return l.vars.결과 ? fill(T.fanNo!, l.vars) : T.fanOk!;
    case 'cost': case 'costNew': return fill(T[l.id]!, { n: money(Number(l.vars.n)) });
    case 'offer': return Number(l.vars.n) <= 0 ? T.offerToday! : fill(T.offerLeft!, l.vars);
    default: return fill(T[l.id] ?? '', l.vars);
  }
};

/**
 * 바꾸기 · 빼기 전에 잃는 것 미리 보기. 값은 changeLoss(실제 상태). onGo가 있으면 [그대로 두기][바꾸기/빼기] 두 버튼, 없으면 미리 보기만.
 */
export function LossBox({ s, w, from, to, day, candidate, mode, onKeep, onGo }: { s: GameState; w: StudioState; from: Job; to: Job | null; day?: number; candidate?: StudioState; mode: 'change' | 'remove' | 'replace'; onKeep?: () => void; onGo?: () => void }) {
  const v = changeLoss(s, w, R, from, to, day, candidate);
  const L = ui.loss;
  const head = mode === 'remove' ? L.headRemove : mode === 'replace' ? L.headReplace : L.headChange;
  return (
    <section class="stw-loss" role="status" aria-label={head} data-loss={v.any ? 'yes' : 'no'}>
      <b>{head}</b>
      <ul>{v.lines.map((l) => <li key={l.id} data-tone={l.tone}>{lineText(l)}</li>)}</ul>
      {onGo && (
        <div class="st-row">
          <button type="button" onClick={onKeep}>{L.keep}</button>
          <button type="button" class="stw-go" onClick={onGo}>{mode === 'remove' ? L.doRemove : L.doChange}</button>
        </div>
      )}
    </section>
  );
}

export const CELL = ui.cell;
export const DETAIL = ui.detail;
export { fill as fillText };
