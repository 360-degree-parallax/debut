// 「대표에게 보고」 정산 뒤의 두 화면(DEC-217): 정산 후 이야기(멤버 그림 위에 한 장씩) · 다음 달 개인 활동.
// 이야기 글과 고르는 규칙은 core/review.ts · milestones.ts 그대로. 어두운 판.
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { GameState, MonthReport } from '../core/model';
import { settleStories } from '../core/review';
import { firstDepositScene } from './milestones';
import { DepositStage } from './Milestones';
import { storyPath } from './StoryArt';
import { halfFile } from './member-art';
import { hasArt } from '../art';
import { portraitUrl } from './Face';
import { PxFace } from './pixel';
import { memberColor } from './vn-logic';
import { RT, Screen, at, fs, img } from './report-bits';
import { play } from './sfx';

type Run = (f: (s: GameState) => unknown) => void;

/** 첫 입금 창의 얼굴도 새 그림으로(DEC-293). */
const newFaces = <T extends { cast: { id: string; src?: string }[] }>(scene: T): T =>
  ({ ...scene, cast: scene.cast.map((m) => ({ ...m, src: hasArt(halfFile(m.id, 'base', 'A0')) ? portraitUrl(halfFile(m.id, 'base', 'A0')) : undefined })) });

/** 정산 후 이야기: 한 번에 하나씩. 마지막 장까지 넘겨야 다음 화면으로 감. */
export function ReportNews({ s, rep, next, label }: { s: GameState; rep: MonthReport; next: () => void; label: string }) {
  const rows = rep.sheets ?? [];
  const list = settleStories(s, rep);
  const scene = firstDepositScene(s, rep);
  const [i, setI] = useState(0);
  const story = list[Math.min(i, list.length - 1)];
  const last = i >= list.length - 1;
  const done = rows.filter((r) => r.done).length;
  const go = (d: number) => { play('page'); setI(i + d); };
  // 처음 입금한 사람이 나오는 첫 장에 대표 그림을 한 번
  const ceoAt = list.findIndex((x) => x.first);
  const inset: string[] = [];
  if (story?.first && i === ceoAt) inset.push(storyPath('ceo-report'));
  const cols = story?.members ?? [];
  return (
    <Screen design={[993, 459]} cls={`rp-news k-${story?.kind ?? 'none'}`} label={RT.deposit} bg={<>
      <div key={'bg' + i} class={'rp-news-bg' + (cols.length === 1 ? ' solo' : '')} aria-hidden="true" style={{ gridTemplateColumns: `repeat(${cols.length || 1},minmax(0,1fr))` }}>
        {cols.map((id) => { const file = halfFile(id, 'base', 'A0'), color = memberColor(id)?.bg ?? '#7142ca';
          return <i key={id} style={{ background: `linear-gradient(${color}b0,#1d1440 92%)` }}>{hasArt(file) && <img src={portraitUrl(file)} alt="" />}</i>; })}
      </div>
      {/* 첫 정산 사진(자동으로 한 번 뜸) · 다시 보기: 판 밖에 둬야 창 크기 값이 섞이지 않음 */}
      {scene && <div class="rp-news-again"><DepositStage key={rep.month} scene={newFaces(scene)} rep={rep} group={s.group.name} /></div>}
    </>}>
      <div class="rp-news-head" style={at(40, 18, 560, 46)}>
        <b style={{ fontSize: fs(16) }}>{RT.deposit}</b>
        {rows.length > 0 && <span style={{ fontSize: fs(14) }}>정산 완료 {done} / {rows.length}</span>}
        <p class="rp-dots" aria-label={`${i + 1} / ${list.length}`}>{list.length > 1 && list.map((x, n) => <i key={x.key + n} class={n === i ? 'on' : ''} />)}</p>
      </div>
      {story && <article key={i} class="rp-story" style={at(40, 76, 560, 300)} aria-live="polite">
        {story.name && <p class="rp-story-who" style={{ fontSize: fs(15) }}>{story.name}{story.amount ? <span>첫 입금 {story.amount.toLocaleString('ko-KR')}원</span> : null}</p>}
        <h2 style={{ fontSize: fs(30) }}>{story.lines[0]}</h2>
        <div class="rp-story-text" tabIndex={0} style={{ fontSize: fs(18) }}>{story.lines.slice(1).map((l, n) => <p key={n}>{l}</p>)}</div>
      </article>}
      {inset.map((src, n) => <div key={i + src} class="rp-photo rp-inset" aria-hidden="true"
        style={{ ...at(752, 96 + n * 90, 200, 200, 4), backgroundImage: img(src), backgroundPosition: '50% 42%' }} />)}
      {story?.pair && <div class="rp-pair" style={at(820, 300)} aria-hidden="true">{story.pair.split('+').map((id) => <PxFace key={id} id={id} />)}</div>}
      {i > 0 && <div class="rp-place" style={at(40, 388, 110, 56)}><button class="rp-btn rp-ghost" onClick={() => go(-1)}>{RT.prev}</button></div>}
      <div class="rp-act mr-act rp-place" style={at(752, 388, 214, 56)}>
        <button class="rp-btn rp-main primary wide" onClick={last ? next : () => go(1)}>{last ? label : RT.next}</button>
      </div>
    </Screen>
  );
}
