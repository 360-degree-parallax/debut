// DEC-220 ③ 공개된 날: 고른 일이 세상에 나온 날 한 번. 성과에 따라 거리 화면 · 화면 · 매장 포스터.
import { releaseScene, seeRelease, SCENES } from '../../core/activity-scenes';
import { requestShell } from '../shell-nav';
import { sceneArt } from '../scene-art';
import type { GameState } from '../../core/model';
import { Stage, Txt, Btn, Num, at, fs, art, signed, jobCard, Shot } from './kit';

type Run = (f: (s: GameState) => unknown) => void;
const SIZE = { hit: [300, 30, 470, 300], solid: [330, 66, 400, 256], quiet: [396, 104, 250, 214] } as const;

export function Release({ s, run }: { s: GameState; run: Run }) {
  const r = releaseScene(s);
  if (!r) return null;
  const R = SCENES.release;
  const [x, y, w, h] = SIZE[r.tier];
  const image = jobCard(r.job, r.member);
  const see = () => run((g) => seeRelease(g, r.key));
  return <Stage kind={'release act-px tier-' + r.tier} label={R.title[r.job]} bg={sceneArt('art/story/w10.webp')} shade="linear-gradient(#120c24b0,#120c24ec)" pos="50% 40%">
    <Txt x={36} y={34} w={250} size={36}>{R.title[r.job]}</Txt>
    <Txt x={38} y={178} w={240} size={18} soft>{r.name}</Txt>
    <div class="ax-screen-frame" role="img" aria-label={r.name} style={{ ...at(x, y, w, h, r.tier === 'quiet' ? 2 : -1.5), ...art(image, '50% 16%') }} />
    {r.lines.slice(0, 2).map((line, i) => <p key={i} class="ax-bubble" style={{ ...at(i ? 770 : 736, i ? 190 : 80, i ? 206 : 224), ...fs(15.5) }}>{line}</p>)}
    <Shot cls="ax-polaroid" job={r.job} member={r.member} choice={r.choice} label={R.shot} style={{ ...at(48, 262, 156, 108, -4), ...fs(15) }}><span>{R.shot}</span></Shot>
    <Num x={300} y={366} label={R.fans} value={signed(r.fans)} tone="mint" size={42} />
    <Btn x={560} y={380} w={150} on={false} onClick={see}>{R.close}</Btn>
    <Btn x={728} y={380} w={232} onClick={() => { see(); requestShell('pulse'); }}>{R.go}</Btn>
  </Stage>;
}
