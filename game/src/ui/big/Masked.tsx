// 가면 노래 대결(DEC-221 UB4x 고르기 · UA4x 녹화 · UC4x 정체가 샜을 때 · 공개일). 라운드 · 샘 · 인지 효과는 엔진 값 그대로.
// 녹화 화면에는 고를 것이 없다(규칙에 없는 선택). 고르기는 정체가 샜을 때만.
import { useState } from 'preact/hooks';
import { useSceneMusic } from '../scene-music';
import { annualView, type PickError, type AnnualScene } from '../../core/annual';
import { pickNote } from './annual-pick';
import { act, R } from '../../game';
import type { GameState } from '../../core/model';
import life from '../../../data/life.json';
import { cssUrl } from '../Face';
import { BIG, fill } from './concert-text';
import { at, Big, Btn, Bust, color, fs, T } from './BigStage';

type Run = (f: (x: GameState) => unknown) => void;
type Masked = Extract<AnnualScene, { s: unknown }>;
const M = BIG.masked;
const BACK = 'scene/portrait/backstage.webp', STAGE = 'art/story/rival_debut.webp';
const name = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? '';

function Mask({ x, y, w, r = 0, c = '#BAFFFC' }: { x: number; y: number; w: number; r?: number; c?: string }) {
  return (
    <svg class="bm-mask" viewBox="0 0 200 92" aria-hidden="true" style={{ ...at(x, y, w, w * 0.46, r), filter: `drop-shadow(0 0 16px ${c}90)` }}>
      <path d="M6 22C36 2 74 6 100 20 126 6 164 2 194 22 198 62 164 90 132 84 114 80 108 66 100 62 92 66 86 80 68 84 36 90 2 62 6 22Z" fill="#7142ca" stroke={c} stroke-width="4" />
      <path d="M34 40C46 28 70 30 80 44 66 56 44 56 34 40ZM166 40C154 28 130 30 120 44 134 56 156 56 166 40Z" fill="#120c24" />
      <path d="M100 20V6M100 6l-9-5M100 6l9-5" stroke={c} stroke-width="4" stroke-linecap="round" />
    </svg>
  );
}

export function MaskedScene({ s, sc, run }: { s: GameState; sc: Masked; run: Run }) {
  useSceneMusic(sc.kind === 'maskedOffer' ? 'masked-offer' : sc.kind === 'maskedRecord' ? 'masked-record' : sc.kind === 'maskedLeak' ? 'masked-leak' : 'masked-air');
  if (sc.kind === 'maskedOffer') return <Pick s={s} sc={sc} run={run} />;
  if (sc.kind === 'maskedRecord') return <Record s={s} sc={sc} run={run} />;
  if (sc.kind === 'maskedLeak') return <Leak s={s} sc={sc} run={run} />;
  return <Air s={s} sc={sc} run={run} />;
}

function Pick({ s, sc, run }: { s: GameState; sc: Masked; run: Run }) {
  const v = annualView(s, sc, R);
  const [pick, set] = useState<string[]>([]);
  const [err, fail] = useState<PickError | null>(null);
  const members = v.pick!.members, max = v.pick!.max;
  const toggle = (id: string) => {
    fail(null);
    set((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-max)));
  };
  const answer = (ids: string[]) => run((x) => fail(act.life.masked(x, sc.s.id, ids)));
  const step = Math.min(204, 900 / Math.max(1, members.length));
  const x0 = 496.5 - (step * members.length - (step - 180)) / 2;
  return (
    <Big cls="bm life-annual k-maskedOffer" label={v.title} bg={{ art: BACK, pos: '50% 50%', shade: 'linear-gradient(#120c24c8,#120c24ee)' }}>
      <T x={0} y={18} w={993} size={34} align="center">{M.pick}</T>
      <T x={116} y={66} w={760} size={15} align="center" color="#E9E0FF" weight={600}>{v.lines[0]}</T>
      <T x={116} y={110} w={760} size={15} align="center" color="#D5C9EA" weight={600} cls="life-hint">{v.hint}</T>
      {members.map((m, i) => {
        const on = pick.includes(m.id);
        return <button key={m.id} type="button" class={`life-chip bm-card ${on ? 'on' : ''}`} aria-pressed={on} aria-label={m.name}
          style={at(x0 + i * step, 150, Math.min(180, step - 10), 200, [-4, -1, 1, 4][i % 4])} onClick={() => toggle(m.id)}>
          <Bust id={m.id} x={0} y={20} s={176} dark={on} />
          {on && <Mask x={38} y={86} w={104} />}
          <b style={{ fontSize: fs(18), color: '#fff' }}>{m.name}</b>
        </button>;
      })}
      <T x={218} y={376} w={510} size={15} color={err ? '#FFB3B3' : '#E9E0FF'}>{pickNote(err, max, pick.length === max && members.length > max)}</T>
      <div class="life-acts bm-send" style={at(752, 386, 206, 56)}>
        <button type="button" class="bs-btn" style={{ fontSize: fs(19) }} disabled={!pick.length} onClick={() => answer(pick)}>
          {pick.length === 1 ? fill(M.send, { 이름: name(s, pick[0]!) }) : pick.length > 1 ? M.sendTwo : v.choices[0]!.label}</button>
      </div>
      <div class="life-acts bm-skip" style={at(40, 386, 170, 56)}>
        <button type="button" class="bs-btn ghost" style={{ fontSize: fs(17) }} onClick={() => answer([])}>{v.choices[1]!.label}</button>
      </div>
    </Big>
  );
}

/** 한 사람의 라운드 차례: 통과 … + 마지막(탈락 또는 가왕). */
const stepsOf = (s: GameState, sc: Masked) => sc.s.results.filter((r) => s.members.some((m) => m.id === r.member)).flatMap((r) => [
  ...Array.from({ length: r.reached }, (_, i) => ({ member: r.member, round: i, out: false, king: false })),
  r.king ? { member: r.member, round: r.reached - 1, out: false, king: true } : { member: r.member, round: r.reached, out: true, king: false },
]);

function Record({ s, sc, run }: { s: GameState; sc: Masked; run: Run }) {
  const v = annualView(s, sc, R);
  const [i, go] = useState(0);
  const steps = stepsOf(s, sc);
  const cur = steps[Math.min(i, steps.length - 1)];
  const last = i >= steps.length - 1;
  const rounds = life.masked.rounds;
  const line = !cur ? '' : cur.king ? life.masked.king
    : fill(cur.out ? life.masked.out : life.masked.pass, { 라운드: rounds[cur.round] ?? '' });
  return (
    <Big cls="bm life-annual k-maskedRecord" label={v.title} bg={{ art: STAGE, shade: 'linear-gradient(#120c2450,#120c2470 50%,#120c24f2)' }}>
      {cur && <>
        <i class="bm-beam" style={{ ...at(286, 0, 420, 459), '--c': cur.out ? color(cur.member) : '#9B7BF0' } as never} aria-hidden="true" />
        <Bust key={cur.member + String(cur.out)} id={cur.member} x={340} y={60} s={320} dark={!cur.out} />
        {!cur.out && <Mask x={424} y={150} w={152} />}
        <T x={40} y={30} size={36}>{v.title}</T>
        <T x={42} y={84} size={20} color="#BAFFFC" weight={700}>{M.recording} · {rounds[Math.min(cur.round, rounds.length - 1)]}</T>
        {[0, 1, 2].map((k) => <p key={k + ':' + i} class="bs-say bm-say" style={{ ...at([50, 90, 724][k]!, [150, 206, 150][k]!), fontSize: fs(15) }}>{M.comments[(i + k) % M.comments.length]}</p>)}
        <T x={0} y={346} w={993} size={27} align="center">{line}</T>
        <T x={0} y={386} w={993} size={16} align="center" color="#D5C9EA" weight={600}>{cur.out ? `${name(s, cur.member)} · ${M.unmasked}` : M.masked}</T>
      </>}
      <div class="life-acts bm-next" style={at(752, 388, 206, 56)}>
        {last ? <button type="button" class="bs-btn life-ok" style={{ fontSize: fs(19) }} onClick={() => run((x) => act.life.seen(x, sc))}>{BIG.common.ok}</button>
          : <button type="button" class="bs-btn" style={{ fontSize: fs(19) }} onClick={() => go(i + 1)}>{steps[i + 1]!.member !== cur!.member ? M.nextSinger : M.next}</button>}
      </div>
    </Big>
  );
}

function Leak({ s, sc, run }: { s: GameState; sc: Masked; run: Run }) {
  const v = annualView(s, sc, R);
  const who = sc.s.leak!.member;
  const left = sc.s.airDay === null ? 0 : Math.max(0, sc.s.airDay - s.day);
  return (
    <Big cls="bm life-annual k-maskedLeak" label={v.kicker} bg={{ art: 'scene/portrait/recording-booth.webp', shade: 'linear-gradient(#120c24e0,#120c24f4)' }}>
      <i class="bm-face" style={{ ...at(0, 0, 400, 459), backgroundImage: 'linear-gradient(90deg,transparent 60%,#120c24),linear-gradient(transparent 58%,#120c24f0 90%),' + cssUrl(`art/link-live/${who}.webp`) }} role="img" aria-label={name(s, who)} />
      <Mask x={236} y={300} w={150} r={-14} />
      <T x={28} y={376} size={26}>{M.keeping}</T>
      <T x={28} y={414} size={17} color="#BAFFFC" weight={700}>{fill(M.dday, { 날: left })}</T>
      <p class="bs-say bm-buzz" style={{ ...at(430, 46, 520), fontSize: fs(19) }}><small>{M.buzz}</small>{v.lines[0]}</p>
      <div class="life-acts bm-choices" style={{ display: 'contents' }}>
        {v.choices.map((c, i) => <button key={c.id} type="button" class="bs-btn" style={{ ...at([430, 700, 430][i]!, [250, 250, 342][i]!, 254, 78, [-1, 1, 1][i]), fontSize: fs(18) }}
          onClick={() => run((x) => act.life.leak(x, sc.s.id, c.id as 'hush' | 'ignore' | 'tease'))}>{c.label}</button>)}
      </div>
      <T x={702} y={356} w={260} size={16} color="#D5C9EA" weight={600}>{M.note}</T>
    </Big>
  );
}

function Air({ s, sc, run }: { s: GameState; sc: Masked; run: Run }) {
  const v = annualView(s, sc, R);
  const here = sc.s.results.filter((r) => s.members.some((m) => m.id === r.member)).sort((a, b) => b.reached - a.reached);
  const spoiled = v.lines[0] === life.masked.revealSpoiled;
  return (
    <Big cls={'bm life-annual k-maskedAir' + (spoiled ? ' spoiled' : '')} label={v.title} bg={{ art: spoiled ? BACK : STAGE, shade: spoiled ? 'linear-gradient(#120c24d0,#120c24f0)' : 'linear-gradient(#120c2440,#120c24e8 80%)' }}>
      {here[1] && <Bust id={here[1].member} x={700} y={139} s={300} />}
      {here[0] && <>
        <Bust id={here[0].member} x={430} y={59} s={400} />
        <Mask x={380} y={334} w={140} r={-18} c="#DBB6FF" />
      </>}
      <p class="bs-chip" style={{ ...at(40, 28), fontSize: fs(16) }}>{spoiled ? M.known : M.airSub}</p>
      <T x={40} y={70} size={36}>{v.title} {M.air}</T>
      <div class="bm-lines" style={{ ...at(42, 140, 470, 230), fontSize: fs(18) }}>{v.lines.map((l, i) => <p key={i}>{l}</p>)}</div>
      <Btn x={40} y={386} w={200} class="life-ok" onClick={() => run((x) => act.life.seen(x, sc))}>{BIG.common.ok}</Btn>
    </Big>
  );
}
