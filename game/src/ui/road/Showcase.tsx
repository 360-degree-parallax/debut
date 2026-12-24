// DEC-219 ⑤ 쇼케이스(시안 ZB4x) · ⑥ 첫 기사 사진(시안 ZC4x). 실제로 바뀐 값만 보여 줌.
import { useState } from 'preact/hooks';
import type { GameState } from '../../core/model';
import type { ShowDay } from '../../core/stage-day';
import { ROAD, articlePhotos, songSlots } from '../../core/road';
import TEAM from '../../../data/team-ui.json';
import { act } from '../../game';
import { render } from '../../text/josa';
import { portraitUrl } from '../Face';
import { Stage, art, px, top } from '../meet/Stage';
import { Track } from './Track';
import { useCrowd } from '../crowd';
import { sceneArt } from '../scene-art';

type Run = (f: (s: GameState) => unknown) => void;
const round = (n: number) => Math.round(n * 10) / 10;
const SPOTS = [{ x: 40, y: 130 }, { x: 40, y: 234 }, { x: 40, y: 218, right: true }] as const;

export function Showcase({ s, t, run, label, ok }: { s: GameState; t: ShowDay; run: Run; label: string; ok: string }) {
  const T = ROAD.showcase;
  useCrowd(t.grade === 'fail' || t.grade === 'botch' ? 'few' : 'small');
  const first = !s.activity?.records.length;
  const says = T.says[t.grade].slice(0, first ? 3 : 1);
  const fan = t.fandom == null ? 0 : round(s.group.fandom - t.fandom), pop = round(s.group.popularity - t.popularity);
  const M = TEAM.members;
  // 'fit' = 그림 전체를 가운데에(아랫줄 얼굴이 노래 줄에 가리지 않게), 양옆은 같은 그림을 어둡게
  const pos = ROAD.art.showcasePos[t.grade], fit = pos === 'fit';
  // 실패 · 큰 실패: 그림을 노래 줄 위에 통째로 두고 말풍선은 맨 아랫줄(얼굴을 가리지 않게)
  const down = t.grade === 'fail' || t.grade === 'botch';
  const picture = art(sceneArt(ROAD.art.showcase[t.grade]));
  const bubbles = says.map((x, i) => <p key={i} class="rd-say" style={{ ...(down ? {} : 'right' in SPOTS[i]! ? { right: px(SPOTS[i]!.x), top: px(SPOTS[i]!.y) } : top(SPOTS[i]!.x, SPOTS[i]!.y)), animationDelay: `${0.2 + i * 0.35}s` }}>{x}</p>);
  return (
    <Stage label={label} kind={'road-show g-' + t.grade} attrs={{ 'data-showcase': t.grade }} bg={`linear-gradient(#120c2466, #120c2400 34%, #120c2400 46%, #120c24f4 86%), ${fit || down ? 'linear-gradient(#120c24cc, #120c24cc), ' : ''}${picture} ${fit || down ? 'center' : pos} / cover`}>
      {fit && <i class="rd-fit" style={{ ...top(150, 0, 693, 459), backgroundImage: picture }} aria-hidden="true" />}
      {down && <i class="rd-fit" style={{ ...top(174, 0, 644, 322), backgroundImage: picture }} aria-hidden="true" />}
      <h2 class="rd-h0" style={top(40, 18, 600)}>{first ? T.first : T.again}</h2>
      <p class="rd-sub bright plate" style={top(40, 84)}>{t.line}</p>
      {down ? <div class="rd-says" style={top(40, 408, 680)}>{bubbles}</div> : bubbles}
      <div class="rd-gain" style={top(690, 22, 263)}>
        {fan > 0 && <p data-gain="fandom"><span>{M.fandom}</span><b>+{fan}</b></p>}
        {pop > 0 && <p data-gain="popularity" class={fan > 0 ? 'sub' : ''}><span>{M.pop}</span><b>+{pop}</b></p>}
      </div>
      <Track s={s} slots={songSlots(s)} y={down ? 320 : 298} h={down ? 44 : 60} />
      <button type="button" class="m-go" data-go style={top(736, 398, 217)} onClick={() => run((x) => act.road.closeShowcase(x))}>{ok}</button>
    </Stage>
  );
}

export function Article({ s, t, run, ok }: { s: GameState; t: ShowDay; run: Run; ok: string }) {
  const T = ROAD.article;
  const photos = articlePhotos(t.grade);
  const [pick, setPick] = useState(photos[0]!);
  const done = s.activity?.article;
  const post = done ? s.feed?.posts.find((p) => p.id === done.post) : undefined;
  const main = done?.art ?? pick;
  const rest = photos.filter((p) => p !== main);
  return (
    <Stage label={T.title} kind="road-article" attrs={{ 'data-article': done ? 'posted' : 'pick' }} bg={`linear-gradient(#0d0819d8, #0d0819f0), ${art(sceneArt(main))} 50% 30% / cover`}>
      {['tl', 'tr', 'bl', 'br'].map((c) => <i key={c} class={'rd-br ' + c} aria-hidden="true" />)}
      <p class="rd-rec" style={top(66, 22)}><i />{T.tag}</p>
      <img class="rd-pic" src={portraitUrl(done ? sceneArt(main) : main)} alt="" style={top(54, 74, 470, 266)} />
      {!done ? <>
        {rest.map((p, i) => <button key={p} type="button" class={'rd-thumb ' + (i ? 'r' : 'l')} data-photo={p} aria-label={render(T.photo, { n: String(photos.indexOf(p) + 1) })!} style={top(i ? 764 : 560, i ? 82 : 74, 186, 126)} onClick={() => setPick(p)}><img src={portraitUrl(p)} alt="" /></button>)}
        <h2 class="rd-h2" style={top(560, 230, 400)}>{T.title}</h2>
        <p class="rd-sub" style={top(560, 274, 400)}>{T.desc}</p>
        <button type="button" class="m-go" data-pick={main} style={top(736, 368, 217)} onClick={() => run((x) => act.road.pickArticle(x, main))}>{T.pick}</button>
      </> : <>
        <div class="rd-post" style={top(548, 62, 410, 300)}>
          <p class="rd-posted">{T.posted}</p>
          {post && <><p class="rd-posttext">{post.text}</p><ul>{post.lines.slice(0, 3).map((x, i) => <li key={i} style={{ animationDelay: `${0.3 + i * 0.4}s` }}>{x}</li>)}</ul></>}
        </div>
        <button type="button" class="m-go" data-go style={top(736, 390, 217)} onClick={() => run((x) => act.road.closeArticle(x))}>{ok}</button>
      </>}
    </Stage>
  );
}
