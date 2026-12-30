import { background } from '../backgrounds';
// DEC-220 ① 팬사인회: 쪽지 세 장을 한 장씩, 멤버에게 끌거나 눌러 건넨다. 누가 맞는지는 미리 보이지 않는다.
import { memberBg } from '../member-art';
import { useState } from 'preact/hooks';
import { closeFansign, fansignScene, giveNote, SCENES, setFansignApproach, type SignApproach } from '../../core/activity-scenes';
import type { GameState } from '../../core/model';
import { colorOf } from '../WeekBlocks';
import { vnBust } from '../vn-art';
import { standArt } from '../new-art';
import { Stage, Txt, Btn, at, fs } from './kit';
import { cssUrl } from '../Face';

type Run = (f: (s: GameState) => unknown) => void;
const F = SCENES.fansign;
// 시안(VA1x) 그대로: 993×459 좌표의 자리 · 각도 · 그림 · 그림 안 위치. 표에 없는 멤버는 상반신.
const CARD_AT = [[424, 96, -5], [562, 82, -2], [700, 66, 1], [838, 86, 5]] as const;
const CARD_ART: Record<string, [string, string]> = {
  T01: ['art/link-live/T01.webp', '50% 24%'], T02: ['art/link-live/T02.webp', '50% 24%'],
  T03: ['art/link-live/T03.webp', '50% 24%'], T20: ['art/link-live/T20.webp', '50% 24%'],
};
const HEART = 'M12 21S3 14.600 3 8.600C3 5.500 5.300 3.500 7.900 3.500c1.700 0 3.200.9 4.100 2.300.9-1.400 2.400-2.300 4.100-2.300C18.700 3.500 21 5.500 21 8.600 21 14.600 12 21 12 21z';

export function FanSign({ s, run }: { s: GameState; run: Run }) {
  const scene = fansignScene(s);
  const [picked, setPicked] = useState(false); // 대면 / 영상통화를 골랐나(쪽지를 이미 준 뒤면 건너뜀)
  const [last, setLast] = useState<{ n: number; member: string; line: string }>();
  const [drag, setDrag] = useState<{ x: number; y: number; from: [number, number]; grab: string }>();
  const [over, setOver] = useState<string>(); // 쪽지를 끌고 있는 카드
  if (!scene) return null;
  const bg = { bg: background('BG41-01'), shade: 'linear-gradient(#120c24c0,#120c24ee)', pos: '50% 50%' };
  if (!picked && !scene.given) {
    const go = (a: SignApproach) => { run((x) => setFansignApproach(x, a)); setPicked(true); };
    return <Stage kind="sign act-px" label={F.title} {...bg}>
      <Txt x={0} y={88} w={993} size={38} center>{F.title}</Txt>
      {(['face', 'video'] as const).map((a, i) => <Btn key={a} x={236 + i * 271} y={220} w={250} h={96} on={scene.approach === a} onClick={() => go(a)}>
        {F[a]}<small>{F[`${a}Note`]}</small></Btn>)}
    </Stage>;
  }
  // 반응을 보고 「다음」을 눌러야 다음 쪽지
  const shown = last && last.n === scene.given - 1 ? last : undefined;
  const index = shown ? shown.n : scene.given;
  const done = index >= 3 || (scene.given >= 3 && !shown);
  const note = scene.notes[Math.min(index, 2)]!;
  const give = (id: string) => {
    if (shown || scene.given >= 3) return;
    run((x) => { const r = giveNote(x, id); if (r) setLast({ n: scene.given, member: id, line: r.line }); });
  };
  const cardAt = (e: PointerEvent) => (e.currentTarget as Element).ownerDocument.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-give]')?.dataset.give;
  return <Stage kind="sign act-px" label={F.title} {...bg}>
    {!done && <button type="button" class={'ax-note' + (drag ? ' dragging' : '')} data-note={note.index}
      style={{ ...at(58, 56, 300, 232), ...fs(21), ...(drag ? { translate: `${drag.x}px ${drag.y}px`, transformOrigin: drag.grab, pointerEvents: 'none' } : {}) }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag({ x: 0, y: 0, from: [e.clientX, e.clientY], grab: `${e.offsetX}px ${e.offsetY}px` }); }}
      onPointerMove={(e) => { if (!drag) return; setDrag({ ...drag, x: e.clientX - drag.from[0], y: e.clientY - drag.from[1] }); setOver(cardAt(e)); }}
      onPointerUp={(e) => {
        if (!drag) return;
        const id = cardAt(e);
        setDrag(undefined);
        setOver(undefined);
        if (id) give(id);
      }}
      onPointerCancel={() => { setDrag(undefined); setOver(undefined); }}>{note.text}</button>}
    {!done && !drag && <svg class="ax-heart" viewBox="0 0 24 24" style={{ position: 'absolute', ...at(300, 244, 34, 34) }} aria-hidden="true"><path d={HEART} /></svg>}
    {!done && <Txt x={62} y={310} w={340} size={26}>{F.ask}</Txt>}
    {!done && <Txt x={62} y={354} size={17} soft>{F.left.replace('{n}', String(Math.max(0, 2 - index)))}</Txt>}
    {s.members.map((m, i) => {
      const [x, y, r] = CARD_AT[i % CARD_AT.length]!, card = CARD_ART[m.id];
      return <button key={m.id} type="button" class={'ax-member' + (shown?.member === m.id ? ' on' : over === m.id ? ' over' : '')} data-give={m.id}
        disabled={!!shown || done} style={{ ...at(x, y, 132, 250, r), '--c': colorOf(m.id) }} onClick={() => give(m.id)}>
        <i style={{ backgroundImage: cssUrl(card?.[0] ?? vnBust(m.id, undefined, undefined, undefined, 'fansign')?.src ?? standArt(m.id, 'fansign')), backgroundPosition: card?.[1] ?? '50% 0', ...memberBg(card?.[0] ?? vnBust(m.id, undefined, undefined, undefined, 'fansign')?.src ?? standArt(m.id, 'fansign'), 'chest') }} />
        <span style={fs(22)}>{m.name}</span>
      </button>;
    })}
    {shown && <p class="ax-bubble on" role="status" style={{ ...at(420, 368, 340), ...fs(17) }}><b>{s.members.find((m) => m.id === shown.member)?.name}</b>{shown.line}</p>}
    {shown && !done && scene.given < 3 && <Btn x={784} y={386} w={180} onClick={() => setLast(undefined)}>{F.next}</Btn>}
    {(done || (shown && scene.given >= 3)) && <Btn x={784} y={386} w={180} onClick={() => run((x) => closeFansign(x))}>{F.done}</Btn>}
  </Stage>;
}
