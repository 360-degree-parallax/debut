// DEC-220 ① 팬사인회: 쪽지 세 장을 한 장씩, 멤버에게 끌거나 눌러 건넨다. 누가 맞는지는 미리 보이지 않는다.
import { useState } from 'preact/hooks';
import { closeFansign, fansignScene, giveNote, SCENES, setFansignApproach, type SignApproach } from '../../core/activity-scenes';
import type { GameState } from '../../core/model';
import { colorOf } from '../WeekBlocks';
import { vnBust } from '../vn-art';
import { standArt } from '../new-art';
import { Stage, Txt, Btn, at, fs, src } from './kit';

type Run = (f: (s: GameState) => unknown) => void;
const F = SCENES.fansign;
const face = (id: string) => src(vnBust(id)?.src ?? standArt(id));

export function FanSign({ s, run }: { s: GameState; run: Run }) {
  const scene = fansignScene(s);
  const [picked, setPicked] = useState(false); // 대면 / 영상통화를 골랐나(쪽지를 이미 준 뒤면 건너뜀)
  const [last, setLast] = useState<{ n: number; member: string; line: string }>();
  const [drag, setDrag] = useState<{ x: number; y: number; from: [number, number] }>();
  if (!scene) return null;
  const bg = { bg: 'art/story/w96.webp', shade: 'linear-gradient(#120c24c0,#120c24ee)', pos: '50% 50%' };
  if (!picked && !scene.given) {
    const go = (a: SignApproach) => { run((x) => setFansignApproach(x, a)); setPicked(true); };
    return <Stage kind="sign" label={F.title} {...bg}>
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
  const n = s.members.length, w = Math.min(132, 540 / Math.max(1, n) - 8);
  return <Stage kind="sign" label={F.title} {...bg}>
    {!done && <button type="button" class={'ax-note' + (drag ? ' dragging' : '')} data-note={note.index}
      style={{ ...at(58, 56, 300, 232), ...fs(21), ...(drag ? { translate: `${drag.x}px ${drag.y}px`, pointerEvents: 'none' } : {}) }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag({ x: 0, y: 0, from: [e.clientX, e.clientY] }); }}
      onPointerMove={(e) => drag && setDrag({ ...drag, x: e.clientX - drag.from[0], y: e.clientY - drag.from[1] })}
      onPointerUp={(e) => {
        if (!drag) return;
        const el = e.currentTarget.ownerDocument.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-give]');
        setDrag(undefined);
        if (el) give(el.dataset.give!);
      }}
      onPointerCancel={() => setDrag(undefined)}>{note.text}</button>}
    {!done && <Txt x={62} y={310} w={340} size={26}>{F.ask}</Txt>}
    {!done && <Txt x={62} y={354} size={17} soft>{F.left.replace('{n}', String(Math.max(0, 2 - index)))}</Txt>}
    {s.members.map((m, i) => <button key={m.id} type="button" class={'ax-member' + (shown?.member === m.id ? ' on' : '')} data-give={m.id}
      disabled={!!shown || done} style={{ ...at(420 + i * (w + 8), 74, w, 250, (i - (n - 1) / 2) * 2.4), '--c': colorOf(m.id) }} onClick={() => give(m.id)}>
      <img alt="" src={face(m.id)} /><span style={fs(21)}>{m.name}</span>
    </button>)}
    {shown && <p class="ax-bubble on" role="status" style={{ ...at(420, 340, 340), ...fs(17) }}><b>{s.members.find((m) => m.id === shown.member)?.name}</b>{shown.line}</p>}
    {shown && !done && scene.given < 3 && <Btn x={780} y={382} w={180} onClick={() => setLast(undefined)}>{F.next}</Btn>}
    {(done || (shown && scene.given >= 3)) && <Btn x={780} y={382} w={180} onClick={() => run((x) => closeFansign(x))}>{F.done}</Btn>}
  </Stage>;
}
