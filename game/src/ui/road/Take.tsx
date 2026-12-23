// DEC-219 ② 녹음(시안 ZB2x): 녹음 선택과 정리를 한 화면에서. 고르면 노래 줄이 끝까지 채워지고 정리가 그 줄에 보임.
import { useState } from 'preact/hooks';
import type { GameState } from '../../core/model';
import { SONG_TEXT as T, type SongView } from '../../core/song';
import { ROAD, songSlots } from '../../core/road';
import { act } from '../../game';
import { render } from '../../text/josa';
import { portraitUrl } from '../Face';
import { Stage, art, low, top } from '../meet/Stage';
import { Wave } from '../meet/Split';
import { Track, big, midOf } from './Track';

type Run = (f: (s: GameState) => unknown) => void;

export function TakeScreen({ s, v, run }: { s: GameState; v: SongView; run: Run }) {
  const [err, setErr] = useState<string | null>(null);
  const done = v.stage === 'summary';
  const K = T.take, S = T.summary;
  const slots = songSlots(s);
  const singer = s.members.find((m) => m.id === slots[0]!.member);
  const can = !!v.take?.canRetake;
  const line = [...K.lines].reverse().find((l) => l.who === 'producer')?.text;
  const pic = singer?.id === 'T01' ? ROAD.art.takePic : singer ? big(singer.id) : ROAD.art.takePic;
  return (
    <Stage label={done ? S.head : K.head} kind={'road-take' + (done ? ' song-card' : '')} attrs={{ 'data-step': done ? 'summary' : 'take' }} bg={`linear-gradient(#120c24d0, #120c24ea), ${art(ROAD.art.takeBg)} center / cover`}>
      <img class="rd-pic" src={portraitUrl(pic)} alt={singer?.name ?? ''} style={top(40, 30, 420, 250)} />
      <h2 class="rd-h2" style={top(500, 36, 456)}>{done ? ROAD.take.full : render(ROAD.take.sang, { 이름: singer?.name ?? s.group.name })}</h2>
      {!done && <>
        {line && <p class="rd-sub bright" style={top(500, 86, 456)}>{line}</p>}
        <button type="button" class="rd-card on song-opt" data-take="keep" style={top(500, 146, 184, 156)} onClick={() => run((x) => setErr(act.song.take(x, 'keep')))}>
          <b>{K.keepHead}</b><Wave n={22} seed={1} lit={1} />
        </button>
        <button type="button" class="rd-card song-opt" data-take="retake" disabled={!can} style={top(696, 146, 262, 156)} onClick={() => run((x) => setErr(act.song.take(x, 'retake')))}>
          <b>{K.retakeHead}</b><span>{can ? K.retakeNote : K.noRetake}</span>
        </button>
        {err && <p class="rd-weak bad" role="alert" style={top(500, 296, 456)}>{err}</p>}
      </>}
      {done && <>
        <dl class="rd-dl song-dl" style={top(500, 84, 456)}>
          <div><dt>{S.song}</dt><dd>{v.picked?.title}</dd></div>
          <div><dt>{S.arrange}</dt><dd>{v.arrange === 'revised' ? S.revised : S.original}</dd></div>
        </dl>
        <p class="rd-sub bright" style={top(500, 180, 456)}>{S.note}</p>
        {v.rehearsalPending && <p class="rd-hint" data-note="rehearsal" style={top(500, 230, 456)}>{T.rehearsal.summaryNote}</p>}
      </>}
      <Track s={s} slots={slots} y={done ? 298 : 326} h={done ? 50 : 58} p={done ? 1 : midOf(slots, 0) * 2} names={done} head />
      {done && <button type="button" class="m-go tm-ok" style={low(736, 398, 54, 220)} onClick={() => run((x) => act.song.summary(x))}>{S.ok}</button>}
    </Stage>
  );
}
