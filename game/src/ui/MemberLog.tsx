// 멤버의 활동 이력(DEC-381 · 403): 왼쪽 그 사람 그림, 오른쪽 첫날부터 자란 만큼과 함께 본 장면.
import { useState } from 'preact/hooks';
import text from '../../data/desk.json';
import { fitLine } from '../core/life/aptitude';
import { pastScenes } from '../core/book-pages';
import { SKILL_GROUPS, type GameState } from '../core/model';
import { points } from '../core/points';
import { tutScene, tutView } from '../core/tutscene';
import { hasArt } from '../art';
import { R } from '../game';
import { seenWeek } from './chapter';
import { portraitUrl } from './Face';
import { Sheet } from './kit';
import { faceArt } from './new-art';
import { memberDetail } from './notebook-view';
import { scenePos } from './scene-focus';
import { TutScene } from './TutScene';
import { colorOf } from './WeekBlocks';
import './quiet-pages.css';

const T = text.history, TOP = 3;
export function MemberLog({ s, id, close }: { s: GameState; id: string; close: () => void }) {
  const [sel, select] = useState('');
  const d = memberDetail(s, id, R, SKILL_GROUPS);
  if (!d) return null;
  const art = `art/story/${id}-0.webp`, pic = hasArt(art) ? art : faceArt(id);
  const scenes = pastScenes(s, R, [id]), sc = sel && scenes.some((x) => x.id === sel) ? tutScene(sel) : null;
  const grown = [...d.growth?.items ?? []].sort((a, b) => (b.after - b.before) - (a.after - a.before)).slice(0, TOP);
  const fits = fitLine(s, id);
  const n = (v: number) => points(v, R).toLocaleString('ko-KR');
  return <Sheet class="qp qp-log ml-sheet" label={text.log.member.replace('{name}', d.card.name)} onDismiss={close}>
    <div class="qp-in" style={{ '--c': colorOf(id) } as never}>
      <img class="qp-art" src={portraitUrl(pic)} alt="" style={{ objectPosition: scenePos(pic, 600 / 459) }} />
      <button type="button" class="qp-back ml-x" aria-label={text.book.close} onClick={close}>‹</button>
      <header><h1>{d.card.name}</h1>{d.history.length > 0 && <p>{d.history.map((h) => (h.label === '연습' ? T.days : h.label) + ' ' + h.value).join(' · ')}</p>}</header>
      <div class="qp-side nb-detail">
        <h2>{T.grown}</h2>
        {grown.length ? <ul class="qp-grown">{grown.map((x) => <li key={x.label}><em>{x.label}</em><b>{n(x.after)}</b><small>{T.from.replace('{n}', n(x.before))}</small></li>)}</ul> : <p class="qp-none">{T.same}</p>}
        {fits && <p class="qp-fit" data-fit><b>{fits[0]}</b><small>{fits[1]}</small></p>}
        {scenes.length > 0 && <><h2>{T.scenes}</h2>
          <ul class="qp-scenes">{scenes.map((x) => <li key={x.id}><button type="button" data-replay={x.id} onClick={() => select(x.id)}>
            <em>{seenWeek(x.day)}</em><span><b>{x.title.replace(/^WEEK \d+ · /, '')}</b><small>{x.quote}</small></span><i aria-hidden="true">›</i></button></li>)}</ul></>}
      </div>
    </div>
    {sc && <TutScene modal s={s} v={tutView(s, R, sc)} run={() => {}} replay={() => select('')} />}
  </Sheet>;
}
