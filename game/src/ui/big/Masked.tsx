// 가면 노래 대결(DEC-221 UB4x 고르기 · UA4x 녹화 · UC4x 정체가 샜을 때 · 공개일). 라운드 · 샘 · 인지 효과는 엔진 값 그대로.
// 녹화 화면에는 고를 것이 없다(규칙에 없는 선택). 고르기는 정체가 샜을 때만.
// DEC-287: 새 멤버 반신(흰 외곽선) · 1040×480 판(masked.css). 가면은 아래 코드 SVG 한 곳(임시, 나중에 그림으로).
import type { CSSProperties } from 'preact';
import { useId, useState } from 'preact/hooks';
import { useSceneMusic } from '../scene-music';
import { annualView, type PickError, type AnnualScene } from '../../core/annual';
import { pickNote } from './annual-pick';
import { act, R } from '../../game';
import type { GameState } from '../../core/model';
import life from '../../../data/life.json';
import { portraitUrl } from '../Face';
import { halfFile } from '../member-art';
import { hasArt } from '../../art';
import { BIG, fill } from './concert-text';
import { at, Big, color, fs } from './BigStage';
import { bust } from './art';
import './masked.css';

type Run = (f: (x: GameState) => unknown) => void;
type Masked = Extract<AnnualScene, { s: unknown }>;
const M = BIG.masked;
const STAGE = 'scene/portrait/backstage.webp';
const name = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? '';

export function MaskedScene({ s, sc, run }: { s: GameState; sc: Masked; run: Run }) {
  useSceneMusic(sc.kind === 'maskedOffer' ? 'masked-offer' : sc.kind === 'maskedRecord' ? 'masked-record' : sc.kind === 'maskedLeak' ? 'masked-leak' : 'masked-air');
  if (sc.kind === 'maskedOffer') return <Pick s={s} sc={sc} run={run} />;
  if (sc.kind === 'maskedRecord') return <Record s={s} sc={sc} run={run} />;
  if (sc.kind === 'maskedLeak') return <Leak s={s} sc={sc} run={run} />;
  return <Air s={s} sc={sc} run={run} />;
}

/** 새 반신 그림(1024×1536)의 눈 사이 자리. 가면은 여기에 씌움. */
const EYE: Record<string, [number, number]> = { T01: [512, 318], T02: [540, 270], T03: [522, 312], T20: [476, 304] };
const eye = (id: string) => EYE[id] ?? EYE.T01!;
const art = (id: string) => { const p = halfFile(id, 'base', 'A0'); return portraitUrl(hasArt(p) ? p : bust(id)); };

/** 반신 한 장. x · y · w = 1040×480 판의 자리, fade = 그림 높이에서 사라지기 시작해 끝나는 자리(%). */
function Half({ id, x, y, w, cls = '', fade }: { id: string; x: number; y: number; w: number; cls?: string; fade?: [number, number] }) {
  const cut = fade ? { '--a': fade[0] + '%', '--b': fade[1] + '%' } : {};
  return <img class={`mk-half ${fade ? 'fade ' : ''}${cls}`} src={art(id)} alt="" style={{ ...at(x, y, w), ...cut } as CSSProperties} />;
}

function Mask({ x, y, w, r = 0, cls = '' }: { x: number; y: number; w: number; r?: number; cls?: string }) {
  const grad = useId(); // 숨긴 판의 같은 id를 참조하면 색이 비어서 가면마다 따로
  return (
    <svg class={'mk-mask ' + cls} viewBox="-2 -2 204 96" aria-hidden="true" style={at(x, y, w, w * 0.47, r)}>
      <defs><linearGradient id={grad} x2="1" y2="1"><stop stop-color="#c9a8ff" /><stop offset=".45" stop-color="#8a55f2" /><stop offset="1" stop-color="#47229c" /></linearGradient></defs>
      <path d="M6 22C36 2 74 6 100 20 126 6 164 2 194 22 198 62 164 90 132 84 114 80 108 66 100 62 92 66 86 80 68 84 36 90 2 62 6 22Z" fill={`url(#${grad})`} stroke="#f1e6ff" stroke-width="5" />
      <path d="M34 42C46 29 70 31 80 45 66 57 44 57 34 42ZM166 42C154 29 130 31 120 45 134 57 156 57 166 42Z" fill="#120c24" stroke="#e3d0ff" stroke-width="2.5" />
      <path d="M100 24v32M22 28q18-10 40-9M178 28q-18-10-40-9" stroke="#f1e6ff" stroke-width="3" fill="none" />
    </svg>
  );
}
/** 그림 왼쪽 위 (x, y) · 너비 w의 눈 위에 씌운 가면. */
const Worn = ({ id, x, y, w, cls }: { id: string; x: number; y: number; w: number; cls?: string }) =>
  <Mask x={x + (eye(id)[0] * w) / 1024 - w * 0.14} y={y + (eye(id)[1] * w) / 1024 - w * 0.066} w={w * 0.28} cls={cls} />;

const Beam = ({ x, w, c = '#8a55f2' }: { x: number; w: number; c?: string }) => <i class="mk-beam" style={{ ...at(x - w / 2, 0, w), '--c': c } as CSSProperties} aria-hidden="true" />;
const Head = ({ title, sub }: { title: string; sub: string }) => <h2 class="mk-head" style={{ ...at(32, 18), fontSize: fs(22) }}>{title} <small style={{ fontSize: fs(16) }}>{sub}</small></h2>;
const dim = (n: number) => `linear-gradient(rgba(18,12,36,${n}),rgba(18,12,36,${n}))`;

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
  const n = members.length, step = Math.min(210, 940 / Math.max(1, n)), w = step - 20;
  const x0 = 520 - (step * n - 20) / 2;
  return (
    <Big cls="mk life-annual k-maskedOffer" label={v.title} bg={{ art: STAGE, shade: dim(0.78) }}>
      <div class="mk-intro" style={at(20, 10, 1000, 98)}>
        <h2 style={{ fontSize: fs(26) }}>{M.pick}</h2>
        <p style={{ fontSize: fs(15) }}>{v.lines[0]}</p>
        <p class="life-hint" style={{ fontSize: fs(14) }}>{v.hint}</p>
      </div>
      {members.map((m, i) => {
        const on = pick.includes(m.id), k = w * 1.7, [ex, ey] = eye(m.id);
        const top = (m.id === 'T02' ? 4 : -14);
        return <button key={m.id} type="button" class={`life-chip mk-card ${on ? 'on' : ''}`} aria-pressed={on} aria-label={m.name}
          style={at(x0 + i * step, on ? 116 : 130, w, 240, [-3, -1, 2, 3][i % 4])} onClick={() => toggle(m.id)}>
          <Half id={m.id} x={w / 2 - (ex * k) / 1024} y={top} w={k} />
          {on && <Mask x={w / 2 - k * 0.14} y={top + (ey * k) / 1024 - k * 0.066} w={k * 0.28} />}
          <b style={{ fontSize: fs(19) }}>{m.name}</b>
        </button>;
      })}
      <p class={'mk-note ' + (err ? 'bad' : '')} style={{ ...at(230, 420, 530), fontSize: fs(15) }}>{pickNote(err, max, pick.length === max && n > max)}</p>
      <div class="life-acts mk-acts" style={at(808, 412, 200, 44)}>
        <button type="button" class="mk-b main" style={{ fontSize: fs(18) }} disabled={!pick.length} onClick={() => answer(pick)}>
          {pick.length === 1 ? fill(M.send, { 이름: name(s, pick[0]!) }) : pick.length > 1 ? M.sendTwo : v.choices[0]!.label}</button>
      </div>
      <div class="life-acts mk-acts" style={at(32, 412, 140, 44)}>
        <button type="button" class="mk-b no" style={{ fontSize: fs(16) }} onClick={() => answer([])}>{v.choices[1]!.label}</button>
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
    <Big cls="mk life-annual k-maskedRecord" label={v.title} bg={{ art: STAGE, shade: 'linear-gradient(0deg,#120c24 6%,#120c2400 52%),linear-gradient(#120c24b0,#120c2400 24%),' + dim(0.56) }}>
      {cur && <>
        <Beam x={520} w={460} c={cur.out ? color(cur.member) : '#8a55f2'} />
        <Half key={cur.member + String(cur.out)} id={cur.member} x={290} y={44} w={460} fade={[46, 62]} cls={cur.out ? 'reveal' : 'shadow'} />
        <Worn key={'m' + cur.member + String(cur.out)} id={cur.member} x={290} y={44} w={460} cls={cur.out ? 'fall' : ''} />
        {[0, 1, 2].map((k) => <p key={k + ':' + i} class="mk-say" style={{ ...at([70, 120, 770][k]!, [130, 190, 150][k]!), fontSize: fs(16) }}>{M.comments[(i + k) % M.comments.length]}</p>)}
        <div class="mk-result" style={at(0, 328, 1040, 76)}>
          <p style={{ fontSize: fs(26) }}>{line}</p>
          <p style={{ fontSize: fs(16) }}>{cur.out ? `${name(s, cur.member)} · ${M.unmasked}` : M.masked}</p>
        </div>
        <ol class="mk-rail" style={at(32, 412, 600, 44)}>
          {rounds.map((r, k) => <li key={r} class={k === Math.min(cur.round, rounds.length - 1) ? 'on' : k < cur.round ? 'past' : ''} style={{ fontSize: fs(16) }}>{r}</li>)}
        </ol>
      </>}
      <Head title={v.title} sub={M.recording} />
      <div class="life-acts mk-acts" style={at(802, 412, 206, 44)}>
        {last ? <button type="button" class="mk-b main life-ok" style={{ fontSize: fs(18) }} onClick={() => run((x) => act.life.seen(x, sc))}>{BIG.common.ok}</button>
          : <button type="button" class="mk-b main" style={{ fontSize: fs(18) }} onClick={() => go(i + 1)}>{steps[i + 1]!.member !== cur!.member ? M.nextSinger : M.next}</button>}
      </div>
    </Big>
  );
}

function Leak({ s, sc, run }: { s: GameState; sc: Masked; run: Run }) {
  const v = annualView(s, sc, R);
  const who = sc.s.leak!.member;
  const left = sc.s.airDay === null ? 0 : Math.max(0, sc.s.airDay - s.day);
  return (
    <Big cls="mk life-annual k-maskedLeak" label={v.kicker} bg={{ art: STAGE, shade: 'linear-gradient(90deg,#120c2400 20%,#120c24f0 56%),linear-gradient(#24164e60,#120c2400),' + dim(0.58) }}>
      <div role="img" aria-label={name(s, who)}><Half id={who} x={-60} y={6} w={580} fade={[38, 55]} /></div>
      <Mask x={330} y={292} w={140} r={-14} />
      <div class="mk-keep" style={at(32, 370)}>
        <p style={{ fontSize: fs(26) }}>{M.keeping}</p>
        <p style={{ fontSize: fs(16) }}>{fill(M.dday, { 날: left })}</p>
      </div>
      <div class="mk-buzz" style={at(520, 48, 488)}>
        <small style={{ fontSize: fs(15) }}>{M.buzz}</small>
        <p style={{ fontSize: fs(21) }}>{v.lines[0]}</p>
      </div>
      <div class="life-acts mk-opts" style={at(520, 196, 488)}>
        {v.choices.map((c) => <button key={c.id} type="button" class="mk-opt" style={{ fontSize: fs(18) }}
          onClick={() => run((x) => act.life.leak(x, sc.s.id, c.id as 'hush' | 'ignore' | 'tease'))}>{c.label}</button>)}
      </div>
      <p class="mk-note left" style={{ ...at(520, 420, 488), fontSize: fs(15) }}>{M.note}</p>
    </Big>
  );
}

function Air({ s, sc, run }: { s: GameState; sc: Masked; run: Run }) {
  const v = annualView(s, sc, R);
  const here = sc.s.results.filter((r) => s.members.some((m) => m.id === r.member)).sort((a, b) => b.reached - a.reached);
  const spoiled = v.lines[0] === life.masked.revealSpoiled;
  const [k, go] = useState(0);
  const [skip, end] = useState(false);
  const cur = here[Math.min(k, here.length - 1)];
  const last = k >= here.length - 1;
  // 공개 문장의 뒷부분(「… 가면 속은 {이름}.」 다음). 앞부분은 큰 제목이 대신함.
  const tail = v.lines[0]!.split('. ').slice(1).join('. ') || v.lines[0]!;
  const own = cur ? v.lines[sc.s.results.indexOf(cur) + 1] : undefined;
  return (
    <Big cls={'mk life-annual k-maskedAir' + (spoiled ? ' spoiled' : '')} label={v.title} bg={{ art: STAGE, shade: 'linear-gradient(90deg,#120c24e0,#120c2400 46%),linear-gradient(0deg,#120c24 5%,#120c2400 40%),' + dim(spoiled ? 0.68 : 0.52) }}>
      {cur && <div key={cur.member} class={'mk-air' + (spoiled || skip ? ' done' : '')} onClick={() => end(true)}>
        {spoiled ? <>
          <Half id={cur.member} x={440} y={22} w={560} fade={[42, 57]} cls="known" />
          <Mask x={500} y={326} w={180} r={-16} />
        </> : <>
          <Beam x={660} w={700} />
          <Half id={cur.member} x={320} y={4} w={680} fade={[37, 50]} />
          <div class="mk-cover" aria-hidden="true">
            <Half id={cur.member} x={320} y={4} w={680} fade={[37, 50]} cls="shadow" />
            <Worn id={cur.member} x={320} y={4} w={680} />
          </div>
          <i class="mk-split" style={at(659, -10, 3, 500)} aria-hidden="true" />
          <Mask x={400} y={330} w={170} r={-16} cls="dropped" />
        </>}
      </div>}
      <Head title={v.title} sub={M.air} />
      <div class="mk-reveal" style={at(32, 132, 400)}>
        <small style={{ fontSize: fs(16) }}>{spoiled ? M.known : M.airSub}</small>
        <p class="mk-name" style={{ fontSize: fs(36) }}>{M.airHead}<br />{cur ? name(s, cur.member) : ''}</p>
        <p style={{ fontSize: fs(18) }}>{tail}</p>
        {own && <p class="mk-own" style={{ fontSize: fs(15) }}>{own}</p>}
      </div>
      <div class="life-acts mk-acts" style={at(32, 412, 200, 44)}>
        {last ? <button type="button" class="mk-b main life-ok" style={{ fontSize: fs(18) }} onClick={() => run((x) => act.life.seen(x, sc))}>{BIG.common.ok}</button>
          : <button type="button" class="mk-b main" style={{ fontSize: fs(18) }} onClick={() => { go(k + 1); end(false); }}>{M.nextSinger}</button>}
      </div>
    </Big>
  );
}
