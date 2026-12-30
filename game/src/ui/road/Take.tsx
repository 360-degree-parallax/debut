import { background } from '../backgrounds';
// DEC-219 ② 녹음 · DEC-276 새 모양(시안 road-px-2 2b): 왼쪽에 부른 사람, 오른쪽에 기울인 두 장. 고르면 노래 줄이 끝까지 채워지고 정리가 그 자리에 보임.
import { useState } from 'preact/hooks';
import type { GameState } from '../../core/model';
import { SONG_TEXT as T, type SongView } from '../../core/song';
import { ROAD, songSlots } from '../../core/road';
import { act } from '../../game';
import { render } from '../../text/josa';
import { Stage, art } from '../meet/Stage';
import { Half } from '../meet/Half';
import { Wave } from '../meet/Split';
import { Track, color, midOf } from './Track';

type Run = (f: (s: GameState) => unknown) => void;

export function TakeScreen({ s, v, run }: { s: GameState; v: SongView; run: Run }) {
  const [err, setErr] = useState<string | null>(null);
  const done = v.stage === 'summary';
  const K = T.take, S = T.summary;
  const slots = songSlots(s);
  const singer = s.members.find((m) => m.id === slots[0]!.member);
  const can = !!v.take?.canRetake;
  const line = [...K.lines].reverse().find((l) => l.who === 'producer')?.text;
  return (
    <Stage room label={done ? S.head : K.head} kind={'road-take' + (done ? ' song-card' : '')} attrs={{ 'data-step': done ? 'summary' : 'take' }} bg={`linear-gradient(90deg, #120c2440, #1d1140c0 55%, #1d1140f0), ${art(background('BG09-01'))} center / cover`}>
      {singer && <div class="rd-singer" style={{ '--c': color(singer.id) } as never} role="img" aria-label={singer.name}><i class="rd-cone" aria-hidden="true" /><Half id={singer.id} z={1.04} y={36} /></div>}
      <div class="rd-side">
        <h2 class="rd-h2">{done ? ROAD.take.full : render(ROAD.take.sang, { 이름: singer?.name ?? s.group.name })}</h2>
        {!done ? <>
          {line && <p class="rd-sub">{line}</p>}
          <div class="rd-cards">
            <button type="button" class="rd-card on song-opt" data-take="keep" onClick={() => run((x) => setErr(act.song.take(x, 'keep')))}>
              <b>{K.keepHead}</b><Wave n={22} seed={1} lit={1} />
            </button>
            <button type="button" class="rd-card song-opt" data-take="retake" disabled={!can} onClick={() => run((x) => setErr(act.song.take(x, 'retake')))}>
              <b>{K.retakeHead}</b><span>{can ? K.retakeNote : K.noRetake}</span>
            </button>
          </div>
          {err && <p class="rd-weak bad" role="alert">{err}</p>}
        </> : <>
          <dl class="rd-dl song-dl">
            <div><dt>{S.song}</dt><dd>{v.picked?.title}</dd></div>
            <div><dt>{S.arrange}</dt><dd>{v.arrange === 'revised' ? S.revised : S.original}</dd></div>
          </dl>
          <p class="rd-sub">{S.note}</p>
          {v.rehearsalPending && <p class="rd-hint" data-note="rehearsal">{T.rehearsal.summaryNote}</p>}
          <button type="button" class="m-go tm-ok" onClick={() => run((x) => act.song.summary(x))}>{S.ok}</button>
        </>}
      </div>
      <div class="rd-bottom">
        <Track s={s} slots={slots} p={done ? 1 : midOf(slots, 0) * 2} names={done} head />
      </div>
    </Stage>
  );
}
