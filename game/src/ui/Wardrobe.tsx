// DEC-234 「큰 그림 옆에서 고르기」(확정 시안 VA1x · VA2x · VA3x, 993×459 좌표 그대로).
// 왼쪽 = 고른 옷을 입은 상반신(미리 보기, 저장 아님), 오른쪽 = 멤버 · 옷 칸 · 「입히기」. 규칙은 core/wardrobe.ts.
import { memberBg, useMemberScreen } from './member-art';
import { useEffect, useState } from 'preact/hooks';
import { OUTFITS, WARDROBE, WARDROBE_MEMBERS, freshOutfits, outfit, ownsOutfit, putOn, seeOutfits, storyNow, wornOutfit, type OutfitId } from '../core/wardrobe';
import type { GameState } from '../core/model';
import { R } from '../game';
import { art, at, Btn, fs } from './act/kit';
import { Full } from './desk/shell';
import { useBack } from './navigation';
import { PRACTICE_BG } from './new-art';
import { memberColor } from './vn-logic';
import { outfitArt } from './wear';
import './wardrobe.css';

type Run = (f: (x: GameState) => unknown) => void;
const T = WARDROBE.text;
const fill = (t: string, v: Record<string, string>) => t.replace(/\{([^}]+)\}/g, (_, k: string) => v[k] ?? '');
const tone = (id: string) => memberColor(id)?.bg ?? '#9B7BF0';
/** 시안의 칸 자리. 넷째 칸은 아직 옷이 없음. */
const TILES = [[560, 92], [766, 92], [560, 220]] as const;

const Lock = ({ x, y, s }: { x?: number; y?: number; s: number }) => <svg class="wr-lock" style={x === undefined ? { width: `calc(var(--u) * ${s})` } : at(x, y!, s, s)}
  viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.4" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;

/** member = 처음 고를 멤버(TEAM 입구), scope = 뒤로 가기를 맡는 화면 */
export function Wardrobe({ s, run, close, goStory, member = '', scope = 'store' }: { s: GameState; run: Run; close: () => void; goStory: () => void; member?: string; scope?: 'store' | 'me' }) {
  const team = WARDROBE_MEMBERS.filter((id) => s.members.some((m) => m.id === id));
  const screen = useMemberScreen();
  const [who, setWho] = useState(member);
  const [picked, setPick] = useState<OutfitId | null>(null);
  const [fresh] = useState(() => freshOutfits(s));
  useBack(scope, close, 3);
  const id = team.includes(who) ? who : team[0];
  // 본 멤버의 새 옷 표시만 지움(이번에 연 화면에서는 「새 옷」을 그대로 보여 줌)
  useEffect(() => { if (freshOutfits(s).some((k) => k.startsWith(id + ':'))) run((x) => seeOutfits(x, id)); }, [id]);
  if (!id) return null;
  const worn = wornOutfit(s, id);
  const sel = picked ?? worn;
  const have = ownsOutfit(s, id, sel);
  const o = outfit(id, sel);
  const room = WARDROBE.rooms[sel];
  const name = s.members.find((m) => m.id === id)!.name;
  const story = !have && storyNow(s, R, id, sel);
  const line = !have ? o.need! : sel === worn ? T.worn[sel] : fill(T.now, { 옷: outfit(id, worn).name });
  return <Full kind="wear" label={T.title} onCancel={close} bg={room.art === 'practice' ? PRACTICE_BG : room.art} pos={room.pos}
    shade="linear-gradient(90deg,#120c2420 30%,#120c24d0 62%)">
    <i class="wr-big" data-wr-big={`${id}-${sel}`} role="img" aria-label={`${name} · ${o.name}`} style={{ ...at(30, 2, 474, 474), ...art(outfitArt(id, sel, have ? 'A1' : 'A0'), '50% 100%'), ...memberBg(outfitArt(id, sel, have ? 'A1' : 'A0'), 'half', { aspect: 1, screen }), '--c': tone(id) }} />
    <i class="wr-top" style={at(0, 0, 530, 110)} />
    <button type="button" class="wr-back" style={{ ...at(20, 12, 130, 52), ...fs(26) }} onClick={close}><i aria-hidden="true">‹</i>{T.title}</button>
    <i class="wr-panel" style={at(530, 0, 463, 459)} />
    {team.map((m, i) => <button key={m} type="button" class={'wr-face' + (m === id ? ' on' : '')} data-wr-member={m} aria-pressed={m === id}
      aria-label={s.members.find((x) => x.id === m)!.name} style={{ ...at(560 + i * 74, 18, 54, 54), '--c': tone(m) }} onClick={() => { setWho(m); setPick(null); }}>
      <i style={{ ...art(outfitArt(m, 'base'), '50% 0'), ...memberBg(outfitArt(m, 'base'), 'face', { screen }) }} />
    </button>)}
    {OUTFITS.map((k, i) => {
      const own = ownsOutfit(s, id, k), [x, y] = TILES[i]!;
      return <button key={k} type="button" class={'wr-tile' + (k === sel ? ' on' : '') + (own ? '' : ' locked')} data-wr-outfit={k} aria-pressed={k === sel}
        aria-label={[outfit(id, k).name, own ? '' : T.none, k === worn ? T.wearing : ''].filter(Boolean).join(' · ')}
        style={{ ...at(x, y, 196, 118), '--c': tone(id) }} onClick={() => setPick(k)}>
        <i class="wr-cloth" style={{ ...art(outfitArt(id, k), '50% 100%'), ...memberBg(outfitArt(id, k), 'cloth', { screen }) }} />
        <b style={fs(17)}>{outfit(id, k).name}</b>
        {!own && <span><Lock s={30} /></span>}
        {k === worn && <em aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 13l5 5 9-11" /></svg></em>}
        {own && k !== worn && fresh.includes(`${id}:${k}`) && <small style={fs(14)}>{T.fresh}</small>}
      </button>;
    })}
    <i class="wr-more" aria-hidden="true" style={at(766, 220, 196, 118)} />
    {!have && <Lock x={560} y={362} s={30} />}
    <h2 class="wr-name" style={{ ...at(have ? 560 : 592, 356, have ? 214 : 182), ...fs(o.name.length > 7 ? 24 : 27) }}>{o.name}</h2>
    <p class="wr-line" style={{ ...at(560, 401, 212), ...fs(16.5) }}>{line}</p>
    {have
      ? <Btn cls="wr-go" x={780} y={376} w={182} h={54} on={sel !== worn} disabled={sel === worn} onClick={() => run((x) => putOn(x, id, sel))}>{sel === worn ? T.wearing : T.put}</Btn>
      : <Btn cls="wr-go" x={780} y={376} w={182} h={54} on={story} disabled={!story} onClick={goStory}>{story ? T.story : T.none}</Btn>}
  </Full>;
}
