import { background } from '../backgrounds';
// 콘서트 당일(UA2x · UC2x)과 다음 날 결산. 모양 DEC-299(stage.css). 값은 core/concert의 결산과 같은 함수로만 읽고, 고른 것은 계획 칸(encore · greet · live)에만 적는다.
import { RULES } from '../../core/config';
import { note } from '../../core/story-mark';
import { crowdStep } from '../../core/crowd';
import { useState } from 'preact/hooks';
import { R } from '../../game';
import { useSceneMusic } from '../scene-music';
import { useCrowd } from '../crowd';
import { concertCrowd } from '../crowd-map';
import type { GameState } from '../../core/model';
import { settleConcert, type ConcertPlan, type ConcertResult } from '../../core/concert';
import rules from '../../../config/rules.json';
import { won } from '../../core/ledger';
import { Ticket } from '../ShowDesk';
import { render } from '../../text/josa';
import { BIG, C, band, fill, hall, songName, type Band } from './concert-text';
import { at, Big, color, fs } from './BigStage';
import { B, Cells, Crop, dim, Glow, STAGE, tone, X } from './stage';

type Run = (f: (x: GameState) => unknown) => void;
const BACK = 'scene/portrait/backstage.webp';
const nameOf = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? '';
/** 팔린 정도마다 밝기 · 색 빛이 다름. */
const GLOW: Record<Band, number> = { high: 0.55, mid: 0.34, low: 0.14 };
const SHADE = 'linear-gradient(#120c24b0,#120c2400 18%,#120c2400 40%,#120c24e0 84%),';
const VEIL: Record<Band, number> = { high: 0.1, mid: 0.3, low: 0.55 };

/** 무대에 선 사람들(크게). 셋 이하면 가운데로 모음. */
const Band4 = ({ ids, b }: { ids: string[]; b: Band }) => <div class={'cc-stagers ' + b} aria-hidden="true">{ids.map((id, i) =>
  <Crop key={id} id={id} w={430} cx={520 + (i - (ids.length - 1) / 2) * 220} cy={136} />)}</div>;

/** 공연 당일에 한 번. 오늘이 공연일이고 아직 안 봤을 때. */
export const showToday = (s: GameState): ConcertPlan | null => {
  const p = s.concert?.plan;
  return p && p.day === s.day && !p.live && p.rescue !== 'cancel' ? p : null;
};

export function ConcertLive({ s, run }: { s: GameState; run: Run }) {
  const p = showToday(s);
  if (!p) return null;
  return <Live key={p.day} s={s} run={run} p={p} />;
}

function Live({ s, run, p }: { s: GameState; run: Run; p: ConcertPlan }) {
  const [step, go] = useState(0);
  const [called, call] = useState(false);
  const [greet, pick] = useState<string | null>(null);
  const [decided, decide] = useState(false);
  const [asked, ask] = useState(false);
  const r = settleConcert(s, R, p);
  const b = band(r.sell);
  const enc = p.encore ? p.setlist.find((t) => t.song === p.encore) : undefined;
  const here = (ids: string[]) => ids.filter((id) => s.members.some((m) => m.id === id));
  const list = p.setlist;
  const act = step < list.length ? list[step] : called && step === list.length ? enc : undefined;
  const bg = { art: background('BG46-02'), shade: SHADE + dim(VEIL[b]) };
  useSceneMusic(act ? 'concert-song' : enc && !asked && step === list.length ? 'concert-call' : 'concert-greet');
  const calling = !act && !!enc && !asked && step === list.length;
  useCrowd(calling ? (b === 'low' ? 'few' : 'call') : act || b === 'low' ? concertCrowd(p.tier, b) : 'warm', act ? step : calling ? 'call' : greet ?? 'greet');

  if (act) {
    const ids = here(act.members);
    const isEncore = step >= list.length;
    return (
      <Big cls={'cc life-concert bc-live ' + b} label={songName(s, act.song)} bg={bg}>
        <Band4 key={step} ids={ids} b={b} />
        <Glow ids={ids} o={GLOW[b]} />
        <X x={32} y={20} size={17} cls="soft">{fill(C.liveTitle, { 무대: hall(p.tier) })} · {isEncore ? C.encore : `${step + 1} / ${list.length}`}</X>
        <X x={32} y={336} w={720} size={32} cls="strong">{songName(s, act.song)}</X>
        <X x={32} y={388} w={720} size={17} cls="soft">{ids.map((id) => nameOf(s, id)).join(' · ')}</X>
        <X x={32} y={418} w={720} size={17}>{C.liveSay[b]}</X>
        <B x={808} y={412} w={200} onClick={() => go(step + 1)}>{C.nextSong}</B>
      </Big>
    );
  }
  // 앙코르(지금 예매 중 「앙코르 제외」를 이 순간으로 옮김)
  if (enc && !asked && step === list.length) {
    const ids = here(enc.members);
    const cost = rules.showOperations.value.encoreStamina;
    return (
      <Big cls={'cc life-concert bc-encore ' + b} label={C.encoreTitle[b]} bg={bg}>
        <Band4 ids={ids} b={b} />
        <Glow ids={ids} o={GLOW[b]} h={190} />
        <X x={32} y={332} size={29} cls="strong">{C.encoreTitle[b]}</X>
        <X x={32} y={378} size={17} cls="soft">{C.encoreSub} · {songName(s, enc.song)}</X>
        <div class="cc-stamina" style={{ ...at(32, 420, 560), fontSize: fs(16) }} aria-label={C.staminaLeft}>
          <small>{C.staminaLeft}</small>
          {ids.map((id) => {
            const m = s.members.find((x) => x.id === id)!;
            return <span key={id}><b style={{ color: color(id) }}>{m.name.slice(-2)}</b><Cells v={m.state.stamina} n={6} w={54} c={m.state.stamina < R.studio.lowStamina ? '#ff9fb4' : color(id)} /></span>;
          })}
        </div>
        <B x={610} y={412} w={164} kind="sub" size={16} onClick={() => { ask(true); go(list.length + 1); }}>{C.encoreNo}</B>
        <B x={786} y={404} w={222} h={56} onClick={() => { call(true); ask(true); }}>{C.encoreGo}<small>{fill(C.encoreCost, { n: cost })}</small></B>
      </Big>
    );
  }
  // 마지막 인사: 칸을 누르면 그 사람만 밝고 커짐 → 아래 단추로 정함. 오르는 것은 정한 뒤에 보임.
  const ids = s.members.map((m) => m.id);
  const w = 1040 / ids.length;
  const done = () => run((x) => {
    const plan = x.concert?.plan;
    if (!plan) return;
    plan.live = true;
    if (enc && !called) delete plan.encore;
    if (greet) plan.greet = greet;
    if (enc) note(x, RULES, 'SHOW/night', called ? 'go' : 'no', 'encore');
    if (greet) note(x, RULES, 'SHOW/night', greet, 'greet');
    note(x, RULES, 'SHOW/night');
  });
  const title = decided && greet ? render(C.greetDone, { 이름: nameOf(s, greet) }) : C.greetTitle;
  return (
    <Big cls={'cc life-concert bc-greet ' + b + (greet ? ' picked' : '') + (decided ? ' decided' : '')} label={C.greetTitle} bg={{ art: background('BG46-02'), shade: dim(0.56) }}>
      {ids.map((id, i) => {
        const on = greet === id;
        return <button key={id} type="button" class={'cc-col' + (on ? ' on' : '')} style={{ ...at(i * w, 0, w, 480), ...tone(id) }} aria-pressed={on} aria-label={nameOf(s, id)} disabled={decided} onClick={() => pick(id)}>
          <span class="cc-colin"><Crop id={id} w={on ? 470 : 400} cx={w / 2} cy={on ? 176 : 196} /></span>
          <b style={{ fontSize: fs(on ? 25 : 19), top: `calc(var(--u) * ${on ? 330 : 338})` }}>{nameOf(s, id)}</b>
        </button>;
      })}
      <Glow ids={ids} o={0.3} h={100} />
      <X x={32} y={20} w={976} size={27} cls="strong over">{title}</X>
      {decided && greet && <p class="cc-t cc-up" style={{ ...at(ids.indexOf(greet) * w, 290, w), fontSize: fs(18) }}>의욕 +{rules.showOperations.value.greetMotivation}</p>}
      {greet && !decided && <B x={788} y={412} w={220} onClick={() => decide(true)}>{fill(C.greetPick, { 이름: nameOf(s, greet) })}</B>}
      {decided && <B x={788} y={412} w={220} onClick={done}>{BIG.common.next}</B>}
    </Big>
  );
}

/** 다음 날 아침: 팔린 정도(취소)마다 다른 끝 → 티켓. */
export function ConcertRecap({ s, run, r }: { s: GameState; run: Run; r: ConcertResult }) {
  const [ticket, show] = useState(false);
  const kind = r.cancelled ? 'cancelled' : band(r.sell);
  useSceneMusic(`concert-${kind}`);
  const onStage = [...new Set((r.program ?? []).flatMap((t) => t.members))].filter((id) => s.members.some((m) => m.id === id));
  const ids = onStage.length ? onStage : s.members.map((m) => m.id);
  const art = r.cancelled ? BACK : background('BG46-03');
  const close = () => run((x) => {
    const h = x.concert?.history.find((a) => a.day === r.day && a.tier === r.tier && a.kind === r.kind);
    if (h) h.viewed = true;
  });
  if (ticket) return (
    <Big cls="cc life-concert bc-tickets" label={C.ticket} bg={{ art, shade: 'linear-gradient(#120c24d8,#120c24f6)' }} onClose={close}>
      <div class="bc-ticketlist one" style={at(220, 24, 600, 372)}><Ticket s={s} r={r} /></div>
      <B x={420} y={412} w={200} onClick={close}>{BIG.common.close}</B>
    </Big>
  );
  return (
    <Big cls={'cc life-concert bc-wrap ' + kind} label={C.wrap[kind]} bg={{ art, shade: SHADE + dim(r.cancelled ? 0.66 : VEIL[kind as Band]) }}>
      {!r.cancelled && <><Band4 ids={ids} b={kind as Band} /><Glow ids={ids} o={GLOW[kind as Band]} h={150} /></>}
      <X x={32} y={20} size={17} cls="soft">DAY {r.day + 1} · {hall(r.tier)} · {C.kind[r.kind]}</X>
      <X x={32} y={268} w={720} size={32} cls="strong">{C.wrap[kind]}</X>
      <X x={32} y={316} w={720} size={18} cls="soft">{C.wrapSub[kind]}</X>
      {!r.cancelled && <p class="cc-t cc-seatn left" style={{ ...at(32, 344, 720), fontSize: fs(17) }}><b style={{ fontSize: fs(44) }}>{r.seatsSold.toLocaleString()}</b> / {r.seats.toLocaleString()}석</p>}
      <X x={32} y={420} w={720} size={17}>팬덤 {r.fandom > 0 ? '+' : ''}{crowdStep(r.fandom, R)} · 회사 손익 {won(r.companyNet, true)}</X>
      {r.greet && <div class="cc-card cc-greetpic" style={{ ...at(842, 210, 156, 180, 3), ...tone(r.greet) }} role="img" aria-label={nameOf(s, r.greet)}>
        <Crop id={r.greet} w={250} cx={84} cy={66} /><span class="cc-cap" style={{ fontSize: fs(15) }}>{fill(C.greetCap, { 이름: nameOf(s, r.greet) })}</span>
      </div>}
      <B x={808} y={412} w={200} onClick={() => show(true)}>{C.ticket}</B>
    </Big>
  );
}
