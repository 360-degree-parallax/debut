import { background } from '../backgrounds';
// DEC-220 ⑤ 시상식 · DEC-323 새 모양: 붉은 막 앞의 넷, 가운데 봉투를 밀어(누르기도 됨) 연다. 받으면 멤버의 말과 답 두 가지, 못 받으면 불린 팀.
// 상 이름은 봉투를 연 뒤에만(받은 상만 차례로 나오므로 미리 적으면 결과가 보임). 신인상은 같은 장면을 더 밝고 크게.
import { useState } from 'preact/hooks';
import { awardAnswer, type AwardResult } from '../../core/activity';
import { SCENES } from '../../core/activity-scenes';
import type { GameState } from '../../core/model';
import { render } from '../../text/josa';
import { geomOf, halfFile } from '../member-art';
import { rookieWin } from '../milestones';
import { colorOf } from '../WeekBlocks';
import { cssUrl } from '../Face';
import { Stage, Txt, Btn, at, fs, src, u } from './kit';
import './award.css';

const T = SCENES.award;
type Entry = { a: AwardResult; prize: string | null; short: boolean };
/** 시상식에서 입는 그림(의상, 표정). 무대 의상 그림이 오면 여기만 바꿈. */
const LOOK: [Parameters<typeof halfFile>[1], Parameters<typeof halfFile>[2]] = ['base', 'A0'];
/** 양옆 자리: [얼굴 가운데 x, y] (993×459). 가운데는 봉투 · 카드 자리. */
const SPOTS: Record<number, [number, number][]> = {
  1: [[150, 150]], 2: [[170, 150], [830, 150]], 3: [[130, 146], [850, 148], [262, 190]], 4: [[124, 144], [754, 168], [250, 188], [888, 144]],
};
const WIDE = 372;
/** 뒤에 선 사람부터 그림 */
const ORDER = ['T01', 'T03', 'T02', 'T20'];
const BITS = ['#ffe3a6', '#c9b2ff', '#fff', '#ffc4f0'];

export function awardEntries(list: AwardResult[]): Entry[] {
  return list.flatMap((a): Entry[] => {
    const prizes = a.prizes ?? (a.prize ? [a.prize] : []);
    if (prizes.length) return prizes.map((prize) => ({ a, prize, short: false }));
    return [{ a, prize: null, short: a.nominee === false }];
  });
}

/** 막 · 조명 · 꽃가루 · 넷. 꽃가루는 사람 뒤에만. */
function Hall({ s, lit }: { s: GameState; lit: boolean }) {
  const team = s.members.slice(0, 4);
  const spots = SPOTS[team.length] ?? [];
  return <>
    <i class="aw-curtain" style={{ backgroundImage: cssUrl(background('BG48-01')) }} />
    {lit && <><i class="aw-beam" /><div class="aw-bits" aria-hidden="true">{Array.from({ length: 70 }, (_, i) =>
      <i key={i} style={{ left: `${(i * 37 + 11) % 101}%`, top: `${(i * 53) % 68}%`, rotate: `${(i * 47) % 180}deg`, background: BITS[i % 4] }} />)}</div></>}
    <div class="aw-crew" aria-hidden="true">
      {team.map((m, i) => ({ m, at: spots[i]! })).sort((a, b) => ORDER.indexOf(a.m.id) - ORDER.indexOf(b.m.id)).map(({ m, at: [x, y] }) => {
        const g = geomOf(m.id, LOOK[0], LOOK[1]);
        return <img key={m.id} data-member={m.id} alt="" draggable={false} src={src(halfFile(m.id, LOOK[0], LOOK[1]))}
          style={at(x - (g.cx / g.w) * WIDE, y - ((g.top + g.chin) / 2 / g.w) * WIDE, WIDE)} />;
      })}
    </div>
    <i class="aw-floor" />
  </>;
}

export function Awards({ s, list, choose, close }: { s: GameState; list: AwardResult[]; choose?: (a: AwardResult, prize: string | null, i: number) => void; close: () => void }) {
  const [rookie] = useState(() => rookieWin(list));
  const entries = awardEntries(list);
  const [i, set] = useState(0);
  const [step, setStep] = useState<'envelope' | 'result'>('envelope');
  const [preview, setReply] = useState<string>();
  const [drag, setDrag] = useState<number>();
  const [moved, setMoved] = useState(false);
  const e = entries[i];
  if (!e) return null;
  const last = i === entries.length - 1;
  const next = () => { if (last) return close(); set(i + 1); setStep('envelope'); setReply(undefined); };
  const title = e.a.award;
  const nextBtn = <Btn x={752} y={392} w={208} h={48} onClick={next}>{last ? T.close : T.next}</Btn>;
  const head = <Txt x={0} y={20} w={993} size={23} center>{title}</Txt>;
  if (e.short) return <Stage kind="award act-award act-px none" label={title}>
    <Hall s={s} lit={false} />
    {head}
    <p class="aw-none ax-t mid" style={{ ...at(316, 180, 360), ...fs(20) }}>{T.none}</p>
    {nextBtn}
  </Stage>;
  if (step === 'envelope') {
    const open = () => setStep('result');
    return <Stage kind="award act-award act-px shut" label={title}>
      <Hall s={s} lit={false} />
      {head}
      <button type="button" class="aw-envelope" aria-label={T.open} style={at(353, 134, 277, 168)}
        onPointerDown={(ev) => { ev.currentTarget.setPointerCapture(ev.pointerId); setDrag(0); setMoved(false); ev.currentTarget.dataset.x = String(ev.clientX); }}
        onPointerMove={(ev) => { if (drag === undefined) return; const d = ev.clientX - Number(ev.currentTarget.dataset.x); setDrag(d); if (Math.abs(d) > 8) setMoved(true); }}
        onPointerUp={() => { if (Math.abs(drag ?? 0) > 70) open(); setDrag(undefined); }} onPointerCancel={() => setDrag(undefined)}
        onClick={() => { if (!moved) open(); }}>
        <i class="card" style={drag ? { translate: `${Math.max(-60, Math.min(90, drag))}px 0` } : undefined} />
        <i class="flap" />
        <i class="seal" />
      </button>
      <Txt x={0} y={404} w={993} size={18} center>{T.open}</Txt>
    </Stage>;
  }
  // 「이름: 「말」」은 그 멤버의 말, 그 밖의 줄은 그대로
  const lines = (e.a.lines ?? []).map((raw) => {
    const hit = /^(.+?): 「(.*)」$/.exec(raw);
    const m = hit && s.members.find((x) => x.name === hit[1]);
    return m ? { who: m, text: hit![2]! } : { who: undefined, text: raw };
  });
  const rival = [...(s.activity?.ranks ?? [])].reverse().flatMap((r) => r.podium ?? []).find((t) => !t.us)?.name ?? T.other;
  const replies = e.prize ? T.winReply : T.loseReply;
  const answer = awardAnswer(s, e.a, e.prize);
  const reply = answer === undefined ? preview : replies[answer];
  const big = !!(rookie && e.prize === rookie.prize && title === rookie.award);
  return <Stage kind={'award act-award act-px ' + (e.prize ? 'win' : 'lose') + (big ? ' rookie' : '')} label={title}>
    <Hall s={s} lit={!!e.prize} />
    <div class="aw-card" key={i} style={big ? at(346, 66, 300, 196, -2) : at(377, 80, 240, 160, -2)}>
      <span style={fs(big ? 18 : 16)}>{e.prize ? `${title} ${e.prize}` : render(T.called, { 상: title }) ?? title}</span>
      <b style={fs(big ? 40 : 31)}>{e.prize ? s.group.name : rival}</b>
    </div>
    <div class="aw-say ax-scroll" style={at(58, 262, 440, 180)} role="log">
      {lines.map((l, k) => <p key={k} style={fs(19)}>{l.who && <b style={{ ...fs(16), '--c': colorOf(l.who.id) }}>{l.who.name}</b>}{l.text}</p>)}
    </div>
    <div class="aw-replies" style={{ left: u(622), bottom: u(20), width: u(338) }}>
      {!reply ? replies.map((r, index) => <button key={r} type="button" style={fs(18)} onClick={() => choose ? choose(e.a, e.prize, index) : setReply(r)}>{r}</button>)
        : <><p class="aw-mine" style={fs(18)}>{reply}</p><button type="button" class="aw-next" style={fs(18)} onClick={next}>{last ? T.close : T.next}</button></>}
    </div>
  </Stage>;
}
