// DEC-220 ⑤ 시상식: 상마다 봉투를 밀어(누르기도 됨) 연다. 받으면 멤버의 말과 답 두 가지, 못 받으면 다른 이름.
import { memberImg } from '../member-art';
import { useState } from 'preact/hooks';
import type { AwardResult } from '../../core/activity';
import { SCENES } from '../../core/activity-scenes';
import type { GameState } from '../../core/model';
import { rookieWin } from '../milestones';
import { RookieStage } from '../Milestones';
import { sceneArt } from '../scene-art';
import { colorOf } from '../WeekBlocks';
import { vnBust } from '../vn-art';
import { standArt } from '../new-art';
import { Stage, Txt, Btn, at, fs, src, u } from './kit';

const T = SCENES.award;
type Entry = { a: AwardResult; prize: string | null; short: boolean };
const face = (id: string) => src(vnBust(id, undefined, undefined, undefined, 'award')?.src ?? standArt(id, 'award'));

export function awardEntries(list: AwardResult[]): Entry[] {
  return list.flatMap((a): Entry[] => {
    const prizes = a.prizes ?? (a.prize ? [a.prize] : []);
    if (prizes.length) return prizes.map((prize) => ({ a, prize, short: false }));
    return [{ a, prize: null, short: a.nominee === false }];
  });
}

export function Awards({ s, list, close }: { s: GameState; list: AwardResult[]; close: () => void }) {
  const [rookie] = useState(() => rookieWin(list));
  const entries = awardEntries(list);
  const [i, set] = useState(0);
  const [step, setStep] = useState<'envelope' | 'result'>('envelope');
  const [reply, setReply] = useState<string>();
  const [drag, setDrag] = useState<number>();
  const [moved, setMoved] = useState(false);
  const e = entries[i];
  if (!e) return null;
  const last = i === entries.length - 1;
  const next = () => { if (last) return close(); set(i + 1); setStep('envelope'); setReply(undefined); };
  const title = e.a.award;
  const nextBtn = <Btn x={720} y={384} w={240} onClick={next}>{last ? T.close : T.next}</Btn>;
  const again = rookie && e.prize === rookie.prize && title === rookie.award && <RookieStage {...rookie} group={s.group.name} />;
  if (e.short) return <Stage kind="award act-award" label={title} bg={sceneArt('art/story/w104.webp')} shade="linear-gradient(#0d0819d8,#120c24f0)" pos="50% 24%">
    <Txt x={0} y={150} w={993} size={34} center>{title}</Txt>
    <Txt x={0} y={214} w={993} size={20} soft center>{T.none}</Txt>
    {nextBtn}
  </Stage>;
  if (step === 'envelope') {
    const open = () => setStep('result');
    return <Stage kind="award act-award" label={title} bg={sceneArt('art/story/w104.webp')} shade="linear-gradient(#0d0819c8,#120c24e6)" pos="50% 24%">
      {/* 상 이름은 봉투를 연 뒤에만(미리 적으면 결과가 보임) */}
      <Txt x={0} y={30} w={993} size={38} center>{title}</Txt>
      <button type="button" class="ax-envelope" aria-label={T.open} style={{ ...at(300, 112, 393, 250), ...(drag ? { translate: `${drag}px 0` } : {}) }}
        onPointerDown={(ev) => { ev.currentTarget.setPointerCapture(ev.pointerId); setDrag(0); setMoved(false); ev.currentTarget.dataset.x = String(ev.clientX); }}
        onPointerMove={(ev) => { if (drag === undefined) return; const d = ev.clientX - Number(ev.currentTarget.dataset.x); setDrag(d); if (Math.abs(d) > 8) setMoved(true); }}
        onPointerUp={() => { if (Math.abs(drag ?? 0) > 70) open(); setDrag(undefined); }} onPointerCancel={() => setDrag(undefined)}
        onClick={() => { if (!moved) open(); }}>
        <svg viewBox="0 0 393 250" preserveAspectRatio="none" aria-hidden="true"><path d="M2 14L196 142L391 14V2H2z" fill="#a07af6" /><path d="M2 14L196 142L391 14" fill="none" stroke="#bafffc" stroke-width="2.5" /></svg>
        <em style={fs(24)}>{title.slice(0, 1)}</em>
      </button>
      <Txt x={0} y={388} w={993} size={19} soft center>{T.open}</Txt>
      {s.members.slice(0, 4).map((m, k) => <span key={m.id} class="ax-face" style={{ ...at([90, 160, 762, 838][k]!, k % 2 ? 250 : 150, 66, 66), '--c': colorOf(m.id) }}><img alt="" {...memberImg(face(m.id), 'face')} /></span>)}
    </Stage>;
  }
  // 「이름: 「말」」은 그 멤버의 말풍선, 그 밖의 줄은 그대로
  const lines = (e.a.lines ?? []).map((raw) => {
    const hit = /^(.+?): 「(.*)」$/.exec(raw);
    const m = hit && s.members.find((x) => x.name === hit[1]);
    return m ? { who: m, text: hit![2]! } : { who: undefined, text: raw };
  });
  const rival = [...(s.activity?.ranks ?? [])].reverse().flatMap((r) => r.podium ?? []).find((t) => !t.us)?.name ?? T.other;
  const replies = e.prize ? T.winReply : T.loseReply;
  return <Stage kind={'award act-award ' + (e.prize ? 'win' : 'lose')} label={title} bg={sceneArt(e.prize ? 'art/story/monthly-great.webp' : 'art/story/w104.webp')} pos="30% 24%"
    shade={e.prize ? 'linear-gradient(90deg,transparent 30%,#120c24e0 66%),linear-gradient(transparent 60%,#120c24d8)' : 'linear-gradient(#0d0819c8,#120c24ee)'} over={again}>
    <Txt x={36} y={24} w={500} size={e.prize ? 52 : 34}>{e.prize ?? rival}</Txt>
    <Txt x={38} y={e.prize ? 102 : 80} w={480} size={18} soft>{e.prize ? title : T.called.replace('{상}', title)}</Txt>
    <div class="ax-scroll" style={{ ...at(560, 40, 400, 220), display: 'flex', flexDirection: 'column', gap: u(10), alignItems: 'flex-start', padding: u(3) }} role="log">
      {lines.map((l, k) => <div key={k} style={{ display: 'flex', gap: u(10), alignItems: 'center' }}>
        {l.who && <span class="ax-face" style={{ width: u(46), height: u(46), flex: 'none', '--c': colorOf(l.who.id) }}><img alt="" {...memberImg(face(l.who.id), 'face')} /></span>}
        <p class="ax-bubble" style={fs(17)}>{l.who && <b>{l.who.name}</b>}{l.text}</p></div>)}
      {reply && <p class="ax-bubble me" style={{ ...fs(17), alignSelf: 'flex-end' }}>{reply}</p>}
    </div>
    {!reply ? replies.map((r, k) => <Btn key={k} x={614} y={272 + k * 72} w={346} h={62} on={!k} onClick={() => setReply(r)}>{r}</Btn>) : nextBtn}
  </Stage>;
}
