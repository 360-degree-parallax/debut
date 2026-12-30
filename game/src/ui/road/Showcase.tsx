import { background } from '../backgrounds';
// DEC-219 ⑤ 쇼케이스(시안 ZB4x) · ⑥ 첫 기사 사진(시안 ZC4x). 실제로 바뀐 값만 보여 줌.
import { crowdPoints } from '../../core/crowd';
import { useState } from 'preact/hooks';
import type { GameState } from '../../core/model';
import type { ShowDay } from '../../core/stage-day';
import { ROAD, articlePhotos, articleShown, songSlots } from '../../core/road';
import TEAM from '../../../data/team-ui.json';
import { act, R } from '../../game';
import { render } from '../../text/josa';
import { portraitUrl } from '../Face';
import { Stage, art } from '../meet/Stage';
import { Sticks, Track } from './Track';
import { useCrowd } from '../crowd';

type Run = (f: (s: GameState) => unknown) => void;
/** 객석 응원봉이 켜지는 몫 */
const CROWD = { great: 1, success: 0.75, fail: 0.35, botch: 0.15 } as const;

export function Showcase({ s, t, run, label, ok }: { s: GameState; t: ShowDay; run: Run; label: string; ok: string }) {
  const T = ROAD.showcase;
  useCrowd(t.grade === 'fail' || t.grade === 'botch' ? 'few' : 'small');
  const first = !s.activity?.records.length;
  const says = T.says[t.grade].slice(0, first ? 3 : 1);
  const fan = t.fandom == null ? 0 : crowdPoints(s.group.fandom, 'fandom', R) - crowdPoints(t.fandom, 'fandom', R), pop = crowdPoints(s.group.popularity, 'popularity', R) - crowdPoints(t.popularity, 'popularity', R);
  const M = TEAM.members;
  const picture = ROAD.art.showcase[t.grade];
  const bubble = (x: string, i: number) => <p key={i} class="rd-say" style={{ animationDelay: `${0.2 + i * 0.35}s` }}>{x}</p>;
  // 그림은 가운데, 글 · 말풍선은 양옆, 노래 줄은 그림 아래(얼굴을 가리지 않게)
  return (
    <Stage room label={label} kind={'road-show g-' + t.grade} attrs={{ 'data-showcase': t.grade }} bg={`linear-gradient(#1d1140b8, #120c24e6), ${art(background('BG40-02'))} center / cover`}>
      <div class="rd-stagepic"><img src={portraitUrl(picture)} alt="" /></div>
      <Sticks ratio={CROWD[t.grade]} />
      <div class="rd-wing l">
        <h2 class="rd-h0">{first ? T.first : T.again}</h2>
        <p class="rd-sub">{t.line}</p>
        {says.slice(0, 2).map(bubble)}
      </div>
      <div class="rd-wing r">
        <div class="rd-gain">
          {fan > 0 && <p data-gain="fandom"><span>{M.fandom}</span><b>+{fan}</b></p>}
          {pop > 0 && <p data-gain="popularity" class={fan > 0 ? 'sub' : ''}><span>{M.pop}</span><b>+{pop}</b></p>}
        </div>
        {says.slice(2).map((x) => bubble(x, 2))}
      </div>
      <div class="rd-bottom show">
        <Track s={s} slots={songSlots(s)} />
        <button type="button" class="m-go" data-go onClick={() => run((x) => act.road.closeShowcase(x))}>{ok}</button>
      </div>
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
    <Stage room label={T.title} kind="road-article" attrs={{ 'data-article': done ? 'posted' : 'pick' }} bg={`linear-gradient(#2a1a5cb0, #120c24e0), ${art(articleShown(main))} 50% 30% / cover`}>
      <p class="rd-rec"><i />{T.tag}</p>
      <img class="rd-pic" src={portraitUrl(articleShown(main))} alt="" data-art={articleShown(main)} />
      {!done ? <div class="rd-side">
        <div class="rd-thumbs">
          {rest.map((p, i) => <button key={p} type="button" class={'rd-thumb ' + (i ? 'r' : 'l')} data-photo={p} aria-label={render(T.photo, { n: String(photos.indexOf(p) + 1) })!} onClick={() => setPick(p)}><img src={portraitUrl(articleShown(p))} alt="" /></button>)}
        </div>
        <h2 class="rd-h2">{T.title}</h2>
        <p class="rd-sub">{T.desc}</p>
        <button type="button" class="m-go" data-pick={main} onClick={() => run((x) => act.road.pickArticle(x, main))}>{T.pick}</button>
      </div> : <div class="rd-side">
        <div class="rd-post">
          <p class="rd-posted">{T.posted}</p>
          {post && <><p class="rd-posttext">{post.text}</p><ul>{post.lines.slice(0, 3).map((x, i) => <li key={i} style={{ animationDelay: `${0.3 + i * 0.4}s` }}>{x}</li>)}</ul></>}
        </div>
        <button type="button" class="m-go" data-go onClick={() => run((x) => act.road.closeArticle(x))}>{ok}</button>
      </div>}
    </Stage>
  );
}
