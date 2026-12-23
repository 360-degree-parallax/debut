// 「대표에게 보고」 정산 뒤의 두 화면(DEC-217): 정산 후 이야기(멤버 그림 위에 한 장씩) · 다음 달 개인 활동.
// 이야기 글과 고르는 규칙은 core/review.ts · milestones.ts 그대로. 어두운 판.
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { GameState, MonthReport } from '../core/model';
import { settleStories } from '../core/review';
import { firstDepositScene } from './milestones';
import { DepositStage } from './Milestones';
import { ProjectOffer } from './Review';
import { depositArt, storyPath } from './StoryArt';
import { memberColor } from './vn-logic';
import { RT, Screen, at, fs, img } from './report-bits';
import { play } from './sfx';

type Run = (f: (s: GameState) => unknown) => void;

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
  if (story?.first) { if (i === ceoAt) inset.push(storyPath('ceo-pay')); const src = depositArt(story.members[0]!, 'settle'); if (src) inset.push(src); }
  if (story?.pair) inset.push(storyPath('pair-' + story.pair.replaceAll('T', '').replace('+', '-')));
  const cols = story?.members ?? [];
  return (
    <Screen cls={`rp-news k-${story?.kind ?? 'none'}`} label={RT.deposit} bg={<>
      <div key={'bg' + i} class={'rp-news-bg' + (cols.length === 1 ? ' solo' : '')} aria-hidden="true" style={{ gridTemplateColumns: `repeat(${cols.length || 1},minmax(0,1fr))` }}>
        {cols.map((id) => { const src = depositArt(id, 'paid'), color = memberColor(id)?.bg ?? '#7142ca';
          return <i key={id} style={{ backgroundImage: `linear-gradient(transparent 46%,${color}66 72%,#120c24f2 96%)${src ? ',' + img(src) : ''}` }} />; })}
      </div>
      {/* 첫 정산 사진(자동으로 한 번 뜸) · 다시 보기: 판 밖에 둬야 창 크기 값이 섞이지 않음 */}
      {scene && <div class="rp-news-again"><DepositStage key={rep.month} scene={scene} rep={rep} group={s.group.name} /></div>}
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
        style={{ ...at(inset.length > 1 && !n ? 640 : 752, inset.length > 1 && !n ? 96 : 176, 200, 200, inset.length > 1 && !n ? -5 : 4), backgroundImage: img(src), backgroundPosition: '50% 42%' }} />)}
      {i > 0 && <div class="rp-place" style={at(40, 388, 110, 56)}><button class="rp-btn rp-ghost" onClick={() => go(-1)}>{RT.prev}</button></div>}
      <div class="rp-act mr-act rp-place" style={at(752, 388, 214, 56)}>
        <button class="rp-btn primary wide" onClick={last ? next : () => go(1)}>{last ? label : RT.next}</button>
      </div>
    </Screen>
  );
}

export function ReportOffer({ s, rep, run, children }: { s: GameState; rep: MonthReport; run: Run; children: ComponentChildren }) {
  return <section class="rp-screen rp-offer" aria-label={RT.offer}>
    <div class="rp-panel">
      <div class="rp-head"><b>{RT.offer}</b></div>
      <div class="rp-scroll"><ProjectOffer key={rep.month} s={s} rep={rep} run={run} /></div>
      {children}
    </div>
  </section>;
}
