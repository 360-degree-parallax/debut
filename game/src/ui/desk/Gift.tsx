// 선물 고르기(KA3x) → 반응(KC3x). 규칙 · 수치는 core/bonds.ts 그대로. 고르기 전에는 좋아함 · 싫어함 · 오르는 값을 보이지 않음.
import { memberBg } from '../member-art';
import { useState } from 'preact/hooks';
import text from '../../../data/desk.json';
import { giftBlock, type GiftResult } from '../../core/bonds';
import { heardLine } from '../../core/desk';
import { GIFT_TAGS } from '../../core/profile';
import type { GameState } from '../../core/model';
import { act, R } from '../../game';
import { money } from '../num';
import { hasArt } from '../../art';
import { vnBust } from '../vn-art';
import { standArt } from '../new-art';
import { art, at, Btn, fs, Num, Txt } from '../act/kit';
import { giftBlockText as BLOCK } from '../gift-block-text';
import { Full } from './shell';
import { isScene, scenePos } from '../scene-focus';
import { sceneArt } from '../scene-art';
import { memberColor } from '../vn-logic';
import '../notebook-desk.css';

const T = text.gift;
const ART = T.art as Record<string, string>;
const KEYS = T.keywords as Record<string, string[]>;
const fill = (s: string, v: Record<string, string>) => s.replace(/\{([^}]+)\}/g, (_, k: string) => v[k] ?? '')
  // 을(를)은 받침에 맞춤
  .replace(/([가-힣])을\(를\)/g, (_, c: string) => c + ((c.charCodeAt(0) - 0xac00) % 28 ? '을' : '를'))
  .replace(/([가-힣])와\(과\)/g, (_, c: string) => c + ((c.charCodeAt(0) - 0xac00) % 28 ? '과' : '와'));
const full = (p: string) => (hasArt(p) ? p : null);

type Done = { r: GiftResult; tag: string; rapport: number; mental: number };

export function GiftScreen({ s, id, run, close }: { s: GameState; id: string; run: (f: (x: GameState) => unknown) => void; close: () => void }) {
  const [pick, setPick] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const name = s.members.find((m) => m.id === id)?.name ?? '';
  const heard = heardLine(s, R, id, Object.values(KEYS).flat());
  const block = giftBlock(s, id, R);
  const give = () => run((x) => {
    if (!pick) return;
    const before = { rel: x.rel.mgr[id]?.rapport ?? 0, mental: x.members.find((m) => m.id === id)?.state.mental ?? 0 };
    const r = act.gift(x, id, pick);
    if (typeof r === 'string') return;
    setDone({ r, tag: pick, rapport: (x.rel.mgr[id]?.rapport ?? 0) - before.rel, mental: (x.members.find((m) => m.id === id)?.state.mental ?? 0) - before.mental });
  });
  return <Full kind="gift" label={fill(T.title, { name })} onCancel={close} bg={sceneArt('art/story/w13.webp')} shade="linear-gradient(#120c24c4,#120c24ea)">
    {done ? <Reaction d={done} id={id} name={name} close={close} /> : <>
      <i class="dk-glow" aria-hidden="true" style={{ ...at(590, 20, 460, 460), '--c': memberColor(id)?.bg }} />
      <i class="dk-bust" style={{ ...at(664, 40, 330, 419), '--c': memberColor(id)?.bg, ...art(vnBust(id)?.src ?? standArt(id), '50% 100%'), ...memberBg(vnBust(id)?.src ?? standArt(id), 'arms', { screen: 'team', aspect: 330 / 419 }) }} />
      <Txt x={40} y={28} w={640} size={34}>{fill(T.title, { name })}</Txt>
      {heard && <p class="dk-heard" style={{ ...at(42, 82, 560), ...fs(17) }}><b>{T.heard}</b>“{heard}”</p>}
      <div class="pf-tags dk-gifts" role="group" aria-label={T.pick} style={at(24, 140, 628, 222)}>
        {[...GIFT_TAGS].sort((a, b) => Number(!ART[a]) - Number(!ART[b])).map((t, i) => <button key={t} type="button" class={'pf-tag dk-item' + (ART[t] ? '' : ' word') + (pick === t ? ' on' : '')}
          aria-pressed={pick === t} disabled={!!giftBlock(s, id, R, t)} style={{ rotate: ([-4, -2, 2, 4][i % 4] ?? 0) + 'deg' }} onClick={() => setPick(t)}>
          {ART[t] && <i style={art(ART[t], '50% 60%')} />}
          <b style={fs(20)}>{t}</b>
        </button>)}
      </div>
      <Btn x={716} y={380} w={244} disabled={!pick || !!block} onClick={give}>{block ? BLOCK[block] : pick ? fill(T.give, { n: money(R.profile.gift.cost) }) : T.pick}</Btn>
      <Btn cls="dk-x" x={880} y={12} w={96} h={48} on={false} onClick={close}>{T.close}</Btn>
    </>}
  </Full>;
}

/** 반응: 좋아함 = 상자를 든 그림, 보통 = 앉아서 보는 그림, 싫어함 = 표정. */
function Reaction({ d, id, name, close }: { d: Done; id: string; name: string; close: () => void }) {
  // 새 그림으로 바꾼 장면만 씀(DEC-292). 나머지는 새 상반신.
  const want = d.r.r > 0 ? `art/story/bday-${id}.webp` : d.r.r === 0 ? `art/story/settle-${id}.webp` : null;
  const pic = want && isScene(want) ? full(want) : null;
  const bust = pic ? null : vnBust(id, d.r.r < 0 ? 'sad' : undefined)?.src ?? standArt(id);
  const q = d.r.text.match(/「([^」]+)」/);
  const title = q ? q[1]! : d.r.text;
  const sub = q ? d.r.text.replace(/\s*「[^」]+」/, '').trim() : '';
  const known = d.r.r !== 0;
  const sign = (n: number) => (n > 0 ? '+' : '−') + Math.abs(Math.round(n * 10) / 10);
  return <div class="dk-react" role="status">
    <i class={"dk-react-pic dk-bleed-l" + (pic ? "" : " dk-cut")} style={{ ...at(0, 0, 560, 459), ...(pic ? art(pic, scenePos(pic, 560 / 459, '50% 30%')) : { ...art(bust!, '50% 100%'), backgroundSize: 'contain', ...memberBg(bust!, 'arms', { screen: 'team' }) }) }} />
    <h2 class="dk-react-t pf-res" style={{ ...at(590, 40, 370), ...fs(title.length > 20 ? 28 : 40) }}>{title}</h2>
    {sub && <p class="dk-react-s" style={{ ...at(592, 188, 370), ...fs(18) }}>{sub}</p>}
    {(known || d.r.learned) && <div class="dk-learn" style={at(590, 232, 363, 92)}>
      {ART[d.tag] && <i style={art(ART[d.tag]!, '50% 60%')} />}
      <span><small style={fs(15.5)}>{known && d.r.learned ? T.new : name}</small>
        <b style={fs(20)}>{known ? fill(d.r.r > 0 ? T.likes : T.dislikes, { 선물: d.tag }) : d.r.learned}</b></span>
    </div>}
    {d.rapport !== 0 && <Num x={592} y={336} label={T.rapport} value={sign(d.rapport)} tone={d.rapport > 0 ? 'mint' : 'pink'} size={30} />}
    {d.mental !== 0 && <Num x={668} y={336} label={T.mental} value={sign(d.mental)} tone={d.mental > 0 ? 'mint' : 'pink'} size={30} />}
    <Btn x={752} y={384} w={206} h={52} onClick={close}>{T.go}</Btn>
  </div>;
}
