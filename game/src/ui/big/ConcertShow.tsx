// 콘서트 당일(UA2x · UC2x)과 다음 날 결산. 값은 core/concert의 결산과 같은 함수로만 읽고, 고른 것은 계획 칸(encore · greet · live)에만 적는다.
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
import { liveArt } from './art';
import { BIG, C, band, fill, hall, songName, type Band } from './concert-text';
import { at, Bar, Big, Btn, color, fs, Head, Pic, Sticks, T } from './BigStage';

type Run = (f: (x: GameState) => unknown) => void;
const GROUP = ['T01', 'T02', 'T03', 'T20'];
const COUNT: Record<Band, number> = { high: 44, mid: 20, low: 6 };
const SHADE = 'linear-gradient(#120c2450,transparent 34%,#120c24f4 88%)';
const STAGE = 'art/story/rival_debut.webp', BACK = 'scene/portrait/backstage.webp';
const nameOf = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? '';
/** 팔린 정도마다 다른 바탕: 가득이면 네 명 무대, 반이면 함께 선 사람, 비면 어두운 무대. */
const stageArt = (b: Band, members: string[], seed: number) => b === 'low' ? STAGE : liveArt(members, seed);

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
  const [asked, ask] = useState(false);
  const r = settleConcert(s, R, p);
  const b = band(r.sell);
  const enc = p.encore ? p.setlist.find((t) => t.song === p.encore) : undefined;
  const here = (ids: string[]) => ids.filter((id) => s.members.some((m) => m.id === id));
  const list = p.setlist;
  const act = step < list.length ? list[step] : called && step === list.length ? enc : undefined;
  const bg = { art: '', pos: '50% 34%', shade: SHADE };
  useSceneMusic(act ? 'concert-song' : enc && !asked && step === list.length ? 'concert-call' : 'concert-greet');
  const calling = !act && !!enc && !asked && step === list.length;
  useCrowd(calling ? (b === 'low' ? 'few' : 'call') : act || b === 'low' ? concertCrowd(p.tier, b) : 'warm', act ? step : calling ? 'call' : greet ?? 'greet');

  if (act) {
    const ids = here(act.members);
    const isEncore = step >= list.length;
    return (
      <Big cls="bc bc-live" label={songName(s, act.song)} bg={{ ...bg, art: stageArt(b, ids, step) }}>
        <Sticks n={COUNT[b]} />
        <p class="bs-chip" style={{ ...at(40, 24), fontSize: fs(15) }}>{fill(C.liveTitle, { 무대: hall(p.tier) })} · {isEncore ? C.encore : `${step + 1} / ${list.length}`}</p>
        <T x={40} y={338} size={38}>{songName(s, act.song)}</T>
        <T x={42} y={392} size={17} color="#D5C9EA" weight={600}>{ids.map((id) => nameOf(s, id)).join(' · ')}</T>
        <T x={42} y={420} size={17} color="#BAFFFC" weight={700}>{C.liveSay[b]}</T>
        <Btn x={760} y={376} w={194} onClick={() => go(step + 1)}>{C.nextSong}</Btn>
      </Big>
    );
  }
  // 앙코르(지금 예매 중 「앙코르 제외」를 이 순간으로 옮김)
  if (enc && !asked && step === list.length) {
    const ids = here(enc.members);
    const cost = rules.showOperations.value.encoreStamina;
    return (
      <Big cls="bc bc-encore" label={C.encoreTitle[b]} bg={{ ...bg, art: stageArt(b, here(GROUP), 0) }}>
        <Sticks n={COUNT[b]} />
        <T x={40} y={26} size={38}>{C.encoreTitle[b]}</T>
        <T x={42} y={82} size={20}>{C.encoreSub} · {songName(s, enc.song)}</T>
        {ids.map((id, i) => {
          const m = s.members.find((x) => x.id === id)!;
          const c = m.state.stamina < R.studio.lowStamina ? '#FFB3B3' : '#BAFFFC';
          return [
            <Head key={id} id={id} x={44 + i * 112} y={318} s={56} name={m.name} />,
            <Bar key={id + 'b'} x={46 + i * 112} y={384} w={52} v={m.state.stamina / 100} c={c} />,
          ];
        })}
        <T x={44} y={400} size={15} color="#D5C9EA" weight={600}>{C.staminaLeft}</T>
        <Btn x={536} y={336} w={220} h={92} r={-3} on size={22} onClick={() => { call(true); ask(true); }}>{C.encoreGo}<small>{fill(C.encoreCost, { n: cost })}</small></Btn>
        <Btn x={770} y={340} w={196} h={92} r={3} ghost size={20} onClick={() => { ask(true); go(list.length + 1); }}>{C.encoreNo}</Btn>
      </Big>
    );
  }
  // 마지막 인사
  const ids = s.members.map((m) => m.id);
  const x0 = 496.5 - (ids.length * 170 - 20) / 2;
  const done = () => run((x) => {
    const plan = x.concert?.plan;
    if (!plan) return;
    plan.live = true;
    if (enc && !called) delete plan.encore;
    if (greet) plan.greet = greet;
  });
  return (
    <Big cls="bc bc-greet" label={C.greetTitle} bg={{ ...bg, art: greet ? liveArt([greet]) : stageArt(b, here(GROUP), 0) }}>
      <Sticks n={COUNT[b]} />
      <T x={0} y={24} w={993} size={36} align="center">{greet ? render(C.greetDone, { 이름: nameOf(s, greet) }) : C.greetTitle}</T>
      {ids.map((id, i) => <Btn key={id} x={x0 + i * 170} y={greet ? 300 : 330} w={150} h={50} on={greet === id} ghost={greet !== id} size={18} disabled={!!greet && greet !== id}
        style={greet === id ? undefined : { boxShadow: `0 0 0 1.6px ${color(id)}` }} aria-pressed={greet === id} onClick={() => pick(id)}>{nameOf(s, id)}</Btn>)}
      {greet && <>
        <T x={0} y={362} w={993} size={18} align="center" color="#BAFFFC">{nameOf(s, greet)} 의욕 +{rules.showOperations.value.greetMotivation}</T>
        <Btn x={397} y={392} w={200} h={52} onClick={done}>{BIG.common.next}</Btn>
      </>}
    </Big>
  );
}

/** 다음 날 아침: 팔린 정도(취소)마다 다른 끝 → 티켓. */
export function ConcertRecap({ s, run, r }: { s: GameState; run: Run; r: ConcertResult }) {
  const [ticket, show] = useState(false);
  const kind = r.cancelled ? 'cancelled' : band(r.sell);
  useSceneMusic(`concert-${kind}`);
  const onStage = [...new Set((r.program ?? []).flatMap((t) => t.members))].filter((id) => s.members.some((m) => m.id === id));
  const art = r.cancelled ? BACK : kind === 'high' ? liveArt(onStage.length ? onStage : GROUP) : STAGE;
  const close = () => run((x) => {
    const h = x.concert?.history.find((a) => a.day === r.day && a.tier === r.tier && a.kind === r.kind);
    if (h) h.viewed = true;
  });
  if (ticket) return (
    <Big cls="bc bc-tickets" label={C.ticket} bg={{ art, shade: 'linear-gradient(#120c24d8,#120c24f6)' }} onClose={close}>
      <div class="bc-ticketlist one" style={at(196, 24, 600, 344)}><Ticket s={s} r={r} /></div>
      <Btn x={397} y={384} w={200} h={54} onClick={close}>{BIG.common.close}</Btn>
    </Big>
  );
  return (
    <Big cls={'bc bc-wrap ' + kind} label={C.wrap[kind]} bg={{ art, pos: '50% 30%', shade: 'linear-gradient(#120c2470,transparent 30%,#120c24f4 80%)' }}>
      {!r.cancelled && <Sticks n={COUNT[kind as Band]} />}
      <p class="bs-chip" style={{ ...at(40, 24), fontSize: fs(15) }}>DAY {r.day + 1} · {hall(r.tier)} · {C.kind[r.kind]}</p>
      <T x={40} y={270} size={36}>{C.wrap[kind]}</T>
      <T x={42} y={322} size={18} color="#D5C9EA" weight={600} w={640}>{C.wrapSub[kind]}</T>
      {!r.cancelled && <T x={40} y={356} size={44} color="#BAFFFC" cls="bs-num">{r.seatsSold.toLocaleString()} <em class="bc-of">/ {r.seats.toLocaleString()}석</em></T>}
      <T x={42} y={416} size={17} color="#E9E0FF" weight={700} w={680}>팬덤 {r.fandom > 0 ? '+' : ''}{r.fandom} · 회사 손익 {won(r.companyNet, true)}</T>
      {r.greet && <>
        <Pic art={liveArt([r.greet])} x={760} y={150} w={196} h={150} r={3} edge={color(r.greet)} label={nameOf(s, r.greet)} cap={fill(C.greetCap, { 이름: nameOf(s, r.greet) })} />
      </>}
      <Btn x={760} y={376} w={194} onClick={() => show(true)}>{C.ticket}</Btn>
    </Big>
  );
}
