// 그룹 레벨이 오른 날 한 번(KC4x).
import text from '../../../data/desk.json';
import { levelView } from '../../core/group-level';
import { fixedFour } from './four';
import type { GameState } from '../../core/model';
import { R } from '../../game';
import { art, at, Btn, fs, Txt } from '../act/kit';
import { Full } from './shell';

const T = text.level;
export function LevelUp({ s, close }: { s: GameState; close: () => void }) {
  const v = levelView(s, R);
  return <Full kind="level" label={`그룹 Lv.${v.level}`} onCancel={close}>
    {fixedFour(s) && <i class="dk-level-art dk-bleed-r" style={{ ...at(300, -10, 693, 469), backgroundImage: `linear-gradient(90deg,#120c24,transparent 26%),linear-gradient(transparent 60%,#120c24f4 88%),${art('activity-cards/A09.webp').backgroundImage}` }} />}
    <h2 class="dk-level-h" style={{ ...at(40, 30), ...fs(38) }} dangerouslySetInnerHTML={{ __html: T.title }} />
    <p class="dk-level-n" style={{ ...at(38, 140), ...fs(76) }}><small style={fs(34)}>Lv.</small>{v.level}</p>
    <Txt x={42} y={236} size={17} soft>{T.sub}</Txt>
    <div class="dk-steps" aria-hidden="true">
      {Array.from({ length: v.max }, (_, i) => {
        const w = 900 / v.max, h = 40 + i * (87 / v.max) + (i === v.level - 1 ? 9 : 0);
        return <i key={i} class={i < v.level - 1 ? 'on' : i === v.level - 1 ? 'on now' : ''} style={at(40 + i * w, 459 - h, w * 0.75, h)} />;
      })}
    </div>
    <span class="dk-chip" style={{ ...at(812, 300), ...fs(15.5) }}>{T.top}</span>
    <Btn x={760} y={384} w={206} h={50} onClick={close}>{T.go}</Btn>
  </Full>;
}
