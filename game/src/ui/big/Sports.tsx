// 명절 운동대회(DEC-221 UC3x 고르기 · UB3x 생중계, 모양 DEC-299). 결과는 엔진이 이미 정한 값(e.rounds · e.medal · e.hurt)을 차례로 보여 줄 뿐이다.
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
import { at, Big, color, fs } from './BigStage';
import { B, Cells, Crop, dim, Glow, tone, TRACK, X } from './stage';

type Run = (f: (x: GameState) => unknown) => void;
type Sports = Extract<AnnualScene, { e: unknown }>;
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
  const step = Math.min(208, 900 / Math.max(1, members.length)), w = step - 12;
  const x0 = 520 - (step * members.length - 12) / 2;
  const [date, ...time] = vnClock(s).split(' · ');
  return (
    <Big cls="cc bsp life-annual k-sportsInvite" label={v.title} bg={{ art: TRACK, pos: '50% 60%', shade: 'linear-gradient(#120c24d0,#120c2430 40%,#120c24f0 88%),' + dim(0.2) }}>
      <X x={32} y={18} w={760} size={27} cls="strong">{left === 1 ? fill(P.eve, { 대회: life.sports.show }) : fill(P.soon, { 특집: sc.e.name })}</X>
      <div class="cc-lead" style={at(32, 58, 750)}>
        <p class="cc-t" style={{ fontSize: fs(16) }}>{v.lines[0]}</p>
        <p class="cc-t soft life-hint" style={{ fontSize: fs(15) }}>{v.hint}</p>
      </div>
      <div class="sl-clock cc-clock" style={{ ...at(808, 18, 200), fontSize: fs(15) }}><span>{date}</span> <span>{time.join(' · ') || fill(P.dday, { 날: left })}</span></div>
      <X x={808} y={66} w={200} size={15} align="right" cls="pink">{fill(P.dday, { 날: left })}</X>
      {members.map((m, i) => {
        const on = pick.includes(m.id);
        const stamina = s.members.find((y) => y.id === m.id)!.state.stamina;
        const c = stamina < R.life.sports.injury.stamina ? '#ff9fb4' : color(m.id);
        return <button key={m.id} type="button" class={'life-chip cc-card bsp-chip' + (on ? ' on' : '')} style={{ ...at(x0 + i * step, on ? 120 : 146, w, 246, [-6, -2, 3, 6][i % 4]), ...tone(m.id) }} aria-pressed={on} onClick={() => toggle(m.id)}>
          <Crop id={m.id} w={w * 1.75} cx={w * 0.5} cy={88} />
          <span class="cc-cap" style={{ fontSize: fs(19) }}><b>{m.name}</b><small style={{ fontSize: fs(13) }}>{m.note}</small><Cells v={stamina} n={12} w={w - 28} c={c} /></span>
        </button>;
      })}
      <X x={32} y={424} w={500} size={16} cls={err ? 'bad' : 'soft'}>{pickNote(err, max, pick.length === max && members.length > max)}</X>
      <div class="life-acts cc-acts" style={at(786, 404, 222, 52)}>
        <button type="button" class="cc-b main" style={{ fontSize: fs(18) }} disabled={!pick.length} onClick={() => answer(pick)}>
          {pick.length ? fill(P.sendPick, { 이름: pick.map((id) => given(name(s, id))).join(', ') }) : v.choices[0]!.label}</button>
      </div>
      <div class="life-acts cc-acts" style={at(606, 404, 168, 52)}>
        <button type="button" class="cc-b no" style={{ fontSize: fs(16) }} onClick={() => answer([])}>{v.choices[1]!.label}</button>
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
  const other = team.find((id) => id !== who);
  const hurt = e.hurt.filter((id) => s.members.some((m) => m.id === id));
  const done = step >= e.rounds.length;
  useSceneMusic(done ? 'sports-result' : 'sports-live');

  if (!done) {
    const n = e.rounds.length, gap = n > 1 ? 618 / (n - 1) : 0;
    return (
      <Big cls="cc bsp life-annual k-sportsResult" label={v.title} bg={{ art: TRACK, pos: '50% 60%', shade: 'linear-gradient(#120c2400 48%,#120c24f4 86%),linear-gradient(#120c24c0,#120c2400 24%)' }}>
        {other && <Crop key={other} id={other} w={470} cx={760} cy={190} cls="back" />}
        {who && <Crop key={who} id={who} w={560} cx={other ? 420 : 520} cy={182} />}
        <i class="cc-floor" aria-hidden="true" />
        <X x={32} y={20} size={18} cls="strong">{fill(P.live, { 특집: e.name })}</X>
        <X x={32} y={296} w={740} size={34} cls="strong">{fill(P.now, { 종목: events[step] ?? '' })}</X>
        <X x={32} y={344} w={740} size={16} cls="soft">{team.map((id) => name(s, id)).join(' · ')}</X>
        <i class="cc-line" style={{ ...at(32, 385, 650, 3), '--p': `${n > 1 ? Math.min(100, ((16 + step * gap) / 650) * 100) : 0}%` } as never} aria-hidden="true" />
        {events.slice(0, n).map((ev, i) => <div key={ev} class={'cc-ev' + (i === step ? ' on' : i > step ? ' wait' : '')} style={{ ...at(34 + i * gap, 374), fontSize: fs(17) }}>
          <i aria-hidden="true" /><span><b>{ev}</b> <small>{i < step ? (e.rounds[i] ? P.win : P.lose) : i === step ? P.nowTag : P.wait}</small></span></div>)}
        <X x={786} y={378} w={222} size={14} align="center" cls="soft">{P.cheerSub}</X>
        <div class="life-acts cc-acts" style={at(786, 404, 222, 52)}>
          <button type="button" class="cc-b main" style={{ fontSize: fs(19) }} onClick={() => go(step + 1)}>{who ? render(P.cheer, { 이름: given(name(s, who)) }) : P.result}</button>
        </div>
      </Big>
    );
  }

  const kind = hurt.length ? 'hurt' : (e.medal ?? 'last');
  const won = kind === 'gold' || kind === 'silver' || kind === 'bronze';
  // 메달은 생중계와 같은 운동장에 나간 사람이 그대로 섬(촬영장 · 거리 그림을 쓰지 않음).
  const bg = kind === 'hurt' ? { art: 'art/story/header-T20.webp', shade: 'linear-gradient(90deg,#120c24e8 30%,#120c2460),' + dim(0.2) }
    : { art: TRACK, pos: '50% 60%', shade: 'linear-gradient(90deg,#120c24e8 24%,#120c2400 64%),linear-gradient(#120c2400 60%,#120c24e8),' + dim(won ? 0.1 : 0.55) };
  const lone = kind === 'last' ? team[0] : kind === 'hurt' ? hurt[0] : undefined;
  return (
    <Big cls={'cc bsp bsp-end life-annual k-sportsResult ' + kind} label={v.title} bg={bg}>
      {won && team.slice(0, 2).map((id, i, a) => <Crop key={id} id={id} w={a.length > 1 ? 410 : 500} cx={a.length > 1 ? 660 + i * 220 : 760} cy={a.length > 1 ? 180 : 166} />)}
      {lone && <Crop id={lone} w={470} cx={760} cy={186} cls={kind} />}
      {won && <Glow ids={team} o={kind === 'gold' ? 0.55 : kind === 'silver' ? 0.34 : 0.2} />}
      <X x={32} y={20} size={18} cls="strong">{fill(P.live, { 특집: e.name })}</X>
      <X x={32} y={170} size={22} cls="soft">{P.end[kind]}</X>
      <X x={32} y={200} size={54} cls={'strong bsp-medal ' + (e.medal ?? '')}>{e.medal ? life.sports.medal[e.medal] : ''}</X>
      <div class="bsp-lines" style={{ ...at(32, 284, 500, 180), fontSize: fs(17) }}>
        <p>{events.slice(0, e.rounds.length).map((ev, i) => `${ev} ${e.rounds[i] ? P.win : P.lose}`).join(' · ')}</p>
        <p>{e.medal === 'last' ? life.sports.lastLine : life.sports.medalLine}</p>
        {hurt.map((id) => <p key={id} class="warn">{fill(life.sports.hurt, { 이름: name(s, id) })}</p>)}
        {!!hurt.length && <p class="warn">{P.hurtNext}</p>}
      </div>
      <B x={808} y={412} w={200} class="life-ok" onClick={() => run((x) => act.life.seen(x, sc))}>{BIG.common.ok}</B>
    </Big>
  );
}
