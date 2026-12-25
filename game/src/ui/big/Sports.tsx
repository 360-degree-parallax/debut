// 명절 운동대회(DEC-221 UC3x 고르기 · UB3x 생중계). 결과는 엔진이 이미 정한 값(e.rounds · e.medal · e.hurt)을 차례로 보여 줄 뿐이다.
// 「지금!」 단추는 응원 연출: 누르면 다음 경기로 넘어가고 결과는 바뀌지 않는다.
import { useState } from 'preact/hooks';
import { useSceneMusic } from '../scene-music';
import { annualView, type PickError, type AnnualScene } from '../../core/annual';
import { given } from '../../core/talk';
import { pickNote } from './annual-pick';
import { act, R } from '../../game';
import type { GameState } from '../../core/model';
import life from '../../../data/life.json';
import { render } from '../../text/josa';
import { vnClock } from '../vn-logic';
import { BIG, fill } from './concert-text';
import { at, Bar, Big, Btn, Bust, fs, Head, Sticks, T } from './BigStage';
import { sceneArt } from '../scene-art';

type Run = (f: (x: GameState) => unknown) => void;
type Sports = Extract<AnnualScene, { e: unknown }>;
const TRACK = 'art/story/header-T02.webp';
const P = BIG.sports;
const name = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? '';

export function SportsPick({ s, sc, run }: { s: GameState; sc: Sports; run: Run }) {
  const v = annualView(s, sc, R);
  const [pick, set] = useState<string[]>([]);
  const [err, fail] = useState<PickError | null>(null);
  const max = v.pick!.max;
  useSceneMusic('sports-invite');
  const left = Math.max(0, sc.e.day - s.day);
  const toggle = (id: string) => {
    fail(null);
    set((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-max)));
  };
  const answer = (ids: string[]) => run((x) => fail(act.life.sports(x, sc.e.key, ids)));
  const members = v.pick!.members;
  const step = Math.min(188, 752 / Math.max(1, members.length));
  const [date, ...time] = vnClock(s).split(' · ');
  return (
    <Big cls="bsp life-annual k-sportsInvite" label={v.title} bg={{ art: sceneArt('art/story/extend.webp'), pos: '50% 30%', shade: 'linear-gradient(90deg,#120c24e8,#120c2440 70%),linear-gradient(#120c24c0,transparent 40%,transparent 48%,#120c24f4 88%)' }}>
      <T x={40} y={26} size={36}>{left === 1 ? fill(P.eve, { 대회: life.sports.show }) : fill(P.soon, { 특집: sc.e.name })}</T>
      <T x={42} y={80} size={17} w={620} color="#E9E0FF" weight={600}>{v.lines[0]}</T>
      <T x={42} y={134} size={15} w={560} color="#D5C9EA" weight={600} cls="life-hint">{v.hint}</T>
      <div class="sl-clock bs-chip" style={{ ...at(40, 208), fontSize: fs(15) }}><span>{date}</span> <span>{time.join(' · ') || fill(P.dday, { 날: left })}</span></div>
      <T x={42} y={250} size={15} color="#BAFFFC" weight={700}>{fill(P.dday, { 날: left })}</T>
      {members.map((m, i) => {
        const x = 40 + i * step, on = pick.includes(m.id);
        const stamina = s.members.find((y) => y.id === m.id)!.state.stamina;
        const c = stamina < R.life.sports.injury.stamina ? '#FFB3B3' : '#BAFFFC';
        return <button key={m.id} type="button" class={`life-chip bsp-chip ${on ? 'on' : ''}`} style={{ ...at(x, 336, step - 8, 108), fontSize: fs(15) }} aria-pressed={on} onClick={() => toggle(m.id)}>
          <Head id={m.id} x={0} y={0} s={56} edge={on ? '#BAFFFC' : '#ffffff70'} />
          <b>{m.name}</b><Bar x={0} y={0} w={90} v={stamina / 100} c={c} /><small>{m.note}</small>
        </button>;
      })}
      <T x={42} y={284} w={710} size={15} color={err ? '#FFB3B3' : '#E9E0FF'}>{pickNote(err, max, pick.length === max && members.length > max)}</T>
      <div class="life-acts bsp-acts" style={at(794, 312, 172, 132)}>
        <button type="button" class="bs-btn" style={{ fontSize: fs(17) }} disabled={!pick.length} onClick={() => answer(pick)}>{v.choices[0]!.label}</button>
        <button type="button" class="bs-btn ghost" style={{ fontSize: fs(17) }} onClick={() => answer([])}>{v.choices[1]!.label}</button>
      </div>
    </Big>
  );
}

export function SportsLive({ s, sc, run }: { s: GameState; sc: Sports; run: Run }) {
  const v = annualView(s, sc, R);
  const [step, go] = useState(0);
  const e = sc.e;
  const team = e.members.filter((id) => s.members.some((m) => m.id === id));
  const events = life.sports.events;
  const who = team[step % Math.max(1, team.length)] ?? '';
  const hurt = e.hurt.filter((id) => s.members.some((m) => m.id === id));
  const done = step >= e.rounds.length;
  useSceneMusic(done ? 'sports-result' : 'sports-live');

  if (!done) return (
    <Big cls="bsp life-annual k-sportsResult" label={v.title} bg={{ art: TRACK, pos: '40% 60%', shade: 'linear-gradient(90deg,transparent 30%,#120c24d8 62%),linear-gradient(#120c2430,#120c2488)' }}>
      <Sticks n={14} />
      {who && <Bust id={who} x={70} y={59} s={400} />}
      <i class="bsp-fade" style={at(0, 330, 560, 129)} aria-hidden="true" />
      <p class="bs-chip bsp-on" style={{ ...at(40, 30), fontSize: fs(16) }}>{fill(P.live, { 특집: e.name })}</p>
      <T x={40} y={352} size={36} w={500}>{fill(P.now, { 종목: events[step] ?? '' })}</T>
      <T x={42} y={408} size={18} color="#D5C9EA" weight={600} w={500}>{team.map((id) => name(s, id)).join(' · ')}</T>
      <T x={568} y={58} size={28}>{events[step]}</T>
      {events.slice(0, e.rounds.length).map((ev, i) => <div key={ev} class={`bsp-row ${i === step ? 'on' : ''}`} style={{ ...at(566, 112 + i * 62, 390, 52), fontSize: fs(18) }}>
        <b>{ev}</b><span>{i < step ? (e.rounds[i] ? P.win : P.lose) : i === step ? P.nowTag : P.wait}</span></div>)}
      <div class="life-acts bsp-cheer" style={at(566, 336, 390, 78)}>
        <button type="button" class="bs-btn" style={{ fontSize: fs(22) }} onClick={() => go(step + 1)}>
          {who ? render(P.cheer, { 이름: given(name(s, who)) }) : P.result}<small>{P.cheerSub}</small></button>
      </div>
    </Big>
  );

  const kind = hurt.length ? 'hurt' : (e.medal ?? 'last');
  const won = kind === 'gold' || kind === 'silver' || kind === 'bronze';
  // 메달은 생중계와 같은 운동장에 나간 사람이 그대로 섬(촬영장 · 거리 그림을 쓰지 않음).
  const bg = won ? { art: TRACK, pos: '40% 60%', shade: 'linear-gradient(90deg,#120c24d0 20%,transparent 60%),linear-gradient(transparent 60%,#120c24e8)' }
    : { art: kind === 'hurt' ? 'art/story/header-T20.webp' : TRACK, pos: '50% 50%', shade: 'linear-gradient(#120c24b0,#120c24e0 60%,#120c24f8)' };
  const lone = kind === 'last' ? team[0] : kind === 'hurt' ? hurt[0] : undefined;
  return (
    <Big cls={'bsp bsp-end life-annual k-sportsResult ' + kind} label={v.title} bg={bg}>
      {won && <Sticks n={kind === 'gold' ? 44 : kind === 'silver' ? 22 : 10} />}
      {won && team.slice(0, 2).map((id, i, a) => <Bust key={id} id={id} x={a.length > 1 ? 400 + i * 250 : 520} y={a.length > 1 ? 79 : 49} s={a.length > 1 ? 340 : 400} />)}
      {lone && <Bust id={lone} x={560} y={89} s={370} cls={'bsp-' + kind} />}
      <p class="bs-chip" style={{ ...at(40, 30), fontSize: fs(16) }}>{fill(P.live, { 특집: e.name })}</p>
      <T x={40} y={196} size={22} color="#D5C9EA" weight={700}>{P.end[kind]}</T>
      <T x={40} y={228} size={56} cls={'bsp-medal ' + (e.medal ?? '')}>{e.medal ? life.sports.medal[e.medal] : ''}</T>
      <div class="bsp-lines" style={{ ...at(42, 308, 660, 134), fontSize: fs(17) }}>
        <p>{events.slice(0, e.rounds.length).map((ev, i) => `${ev} ${e.rounds[i] ? P.win : P.lose}`).join(' · ')}</p>
        <p>{e.medal === 'last' ? life.sports.lastLine : life.sports.medalLine}</p>
        {hurt.map((id) => <p key={id} class="warn">{fill(life.sports.hurt, { 이름: name(s, id) })}</p>)}
        {!!hurt.length && <p class="warn">{P.hurtNext}</p>}
      </div>
      <Btn x={760} y={384} w={196} class="life-ok" onClick={() => run((x) => act.life.seen(x, sc))}>{BIG.common.ok}</Btn>
    </Big>
  );
}
