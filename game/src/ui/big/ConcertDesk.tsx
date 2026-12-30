import { background } from '../backgrounds';
import { stock as products } from '../../core/studio-catalog';
// 콘서트 준비(DEC-221 UA1x · UB1x): 공연장 한 장 → 곡 순서(끌기 · 누르기) → 예매 중 객석.
// 값 · 판정은 core/concert · core/shows 그대로. 여기는 같은 함수를 다른 모양으로 부를 뿐이다. 모양 DEC-299(stage.css).
import { useEffect, useRef, useState } from 'preact/hooks';
import { R } from '../../game';
import type { GameState } from '../../core/model';
import {
  isFlop, missingFor, ownedSongs, settleConcert, showGoods, stageShares,
  type ConcertPlan, type PriceId, type SetlistItem,
} from '../../core/concert';
import { recordMinutes, rescueShow, reserveShow, showDates } from '../../core/shows';
import { eligibleProducts, ownsCostume } from '../../core/costumes';
import { won } from '../../core/ledger';
import { Ticket } from '../ShowDesk';
import { BIG, C, band, fill, hall, songName } from './concert-text';
import { at, Big, color, fs } from './BigStage';
import { B, Crop, dim, faceSrc, Glow, STAGE, tone, X } from './stage';
import { closeConcertDesk, useConcertDesk } from './concert-nav';

type Run = (f: (x: GameState) => unknown) => void;
const kindName = (k: ConcertPlan['kind']) => C.kind[k];

export function ConcertHost({ s, run }: { s: GameState; run: Run }) {
  const open = useConcertDesk();
  return open ? <ConcertDesk s={s} run={run} /> : null;
}

interface Draft { tier: number; kind: ConcertPlan['kind']; price: PriceId; day: number; list: SetlistItem[]; encore: string; costume: string }

function ConcertDesk({ s, run }: { s: GameState; run: Run }) {
  const [page, go] = useState<'venue' | 'list' | 'tickets'>('venue');
  const [d, set] = useState<Draft>({ tier: 1, kind: 'concert', price: 'normal', day: 0, list: [], encore: '', costume: '' });
  const change = (more: Partial<Draft>) => set((x) => ({ ...x, ...more }));
  const pending = s.concert?.plan;
  if (page === 'tickets') return <Tickets s={s} back={() => go('venue')} />;
  if (pending) return <Booking s={s} run={run} p={pending} tickets={() => go('tickets')} />;
  const dates = missingFor(s, R, d.tier).length ? [] : showDates(s, R, d.tier);
  const day = dates.includes(d.day) ? d.day : dates[0] ?? 0;
  const plan: ConcertPlan = { kind: d.kind, price: d.price, tier: d.tier, day, setlist: d.list, encore: d.encore || undefined, costume: d.costume || undefined };
  return page === 'venue'
    ? <Venue s={s} d={d} plan={plan} dates={dates} change={change} next={() => go('list')} tickets={() => go('tickets')} />
    : <Songs s={s} run={run} d={d} plan={plan} dates={dates} change={change} back={() => go('venue')} />;
}

const problemOf = (s: GameState, d: Draft, dates: number[]) => {
  const missing = missingFor(s, R, d.tier);
  return missing.length ? missing.map((x) => (C.gates as Record<string, string>)[x] ?? x).join(' · ') + ' 필요'
    : !dates.length ? C.problem.noDate : !ownedSongs(s).length ? C.problem.noSong : '';
};

function Venue({ s, d, plan, dates, change, next, tickets }: {
  s: GameState; d: Draft; plan: ConcertPlan; dates: number[]; change: (m: Partial<Draft>) => void; next: () => void; tickets: () => void;
}) {
  const def = R.concert.tiers[d.tier - 1]!;
  const est = settleConcert(s, R, plan);
  const full = def.revenue * (d.kind === 'fanmeet' ? R.concert.fanmeet.revenue : 1) * R.concert.price[d.price].revenue;
  const even = def.seats ? Math.ceil(est.cost.total * def.seats / full) : 0;
  const problem = problemOf(s, d, dates);
  const last = s.concert?.history.at(-1);
  const again = last?.program && last.seatsSold === last.seats && last.seats > 0;
  const money: [string, string][] = [
    [C.balance, won(s.company.balance)], [C.cost, won(est.cost.total)],
    ...(even ? [[C.breakEven, even.toLocaleString() + '석'] as [string, string]] : []),
    [C.stamina, String(est.stamina).replace('-', '−')], [C.record, d.list.length ? recordMinutes(s, d.list.length) + '분' : fill(C.perSong, { n: recordMinutes(s, 1) })],
  ];
  return (
    <Big cls="cc life-concert bc-venue" label={C.venueTitle} bg={{ art: background('BG46-01'), shade: 'linear-gradient(#120c2490,#120c24f0)' }} onClose={closeConcertDesk}>
      <X x={32} y={20} size={27} cls="strong">{C.venueTitle}</X>
      <B x={928} y={16} w={80} kind="sub" size={16} onClick={closeConcertDesk}>{BIG.common.close}</B>
      {R.concert.tiers.map((t, i) => {
        const miss = missingFor(s, R, i + 1);
        return <B key={i} x={32 + i * 196} y={84} w={190} h={88} kind="opt" size={19} aria-pressed={d.tier === i + 1}
          onClick={() => change({ tier: i + 1, day: 0, ...(i + 1 > R.concert.fanmeet.maxTier ? { kind: 'concert' as const } : {}) })}>
          {hall(i + 1)}<small>{t.seats ? t.seats.toLocaleString() + '석' : C.tour} · {fill(C.weeks, { n: t.prepWeeks })}{miss.length ? ' · ' + C.locked : ''}</small>
        </B>;
      })}
      {(['fanmeet', 'concert'] as const).map((k, i) => <B key={k} x={32 + i * 122} y={188} w={116} kind="opt" size={17} aria-pressed={d.kind === k}
        disabled={k === 'fanmeet' && d.tier > R.concert.fanmeet.maxTier} onClick={() => change({ kind: k })}>{kindName(k)}</B>)}
      {dates.map((day, i) => <B key={day} x={298 + i * 176} y={188} w={170} kind="opt" size={16} aria-pressed={plan.day === day} onClick={() => change({ day })}>DAY {day + 1} · D−{day - s.day}</B>)}
      {(Object.keys(C.price) as PriceId[]).map((k, i) => <B key={k} x={32 + i * 122} y={272} w={116} kind="opt" size={17} aria-pressed={d.price === k} onClick={() => change({ price: k })}>{C.price[k]}</B>)}
      <div class="cc-money" style={{ ...at(410, 268, 598, 60), fontSize: fs(16) }}>
        {money.map(([k, v]) => <p key={k}><small>{k}</small><b>{v}</b></p>)}
      </div>
      {s.company.balance < est.cost.total && <X x={412} y={340} size={16} cls="bad">{C.short}</X>}
      {problem && <X x={32} y={356} w={360} size={17} cls="warn">{problem}</X>}
      {!!s.concert?.history.length && <B x={32} y={412} w={150} kind="sub" size={17} onClick={tickets}>{C.tickets}</B>}
      {again && <B x={196} y={412} w={220} kind="sub" size={17} onClick={() => {
        change({ tier: last!.tier, day: 0, kind: last!.kind, price: last!.price, list: last!.program!.map((t) => ({ ...t, members: [...t.members] })), encore: last!.encore ?? '' });
      }}>{C.repeat}</B>}
      <B x={778} y={412} w={230} disabled={!!problem} onClick={next}>{C.toList}</B>
    </Big>
  );
}

/** 손에 든 카드 한 장의 너비 · 간격(겹치지 않아 제목이 안 가림). 다 안 들어가면 옆으로 밂. */
const CARD = 168, STEP = 174;

function Songs({ s, run, d, plan, dates, change, back }: {
  s: GameState; run: Run; d: Draft; plan: ConcertPlan; dates: number[]; change: (m: Partial<Draft>) => void; back: () => void;
}) {
  const [panel, show] = useState<string | null>(null);
  const [msg, tell] = useState('');
  const [drag, move] = useState<{ song: string; x: number; y: number } | null>(null);
  const skip = useRef(false);
  const hand = useRef<HTMLDivElement>(null);
  const songs = ownedSongs(s);
  const list = d.list;
  const add = (id: string, to = list.length) => {
    const a = list.filter((t) => t.song !== id);
    const item = list.find((t) => t.song === id) ?? { song: id, members: s.members.map((m) => m.id) };
    a.splice(Math.min(to, a.length), 0, item);
    change({ list: a });
  };
  const remove = (id: string) => { change({ list: list.filter((t) => t.song !== id), ...(d.encore === id ? { encore: '' } : {}) }); show(null); };
  /** 끌기: 판 좌표(1040×480)로 바꿔 놓은 자리를 정함. 아래 곡 줄에 놓으면 뺌. */
  const down = (id: string) => (e: PointerEvent) => {
    if (e.button > 0) return;
    const stage = (e.currentTarget as HTMLElement).closest('.bs-stage') as HTMLElement;
    const box = stage.getBoundingClientRect(), k = 1040 / box.width;
    const sx = e.clientX, sy = e.clientY;
    let moved = false;
    const pos = (v: PointerEvent) => ({ x: (v.clientX - box.left) * k, y: (v.clientY - box.top) * k });
    const onMove = (v: PointerEvent) => {
      if (!moved && Math.hypot(v.clientX - sx, v.clientY - sy) < 10) return;
      moved = true;
      move({ song: id, ...pos(v) });
    };
    const end = (v: PointerEvent) => {
      removeEventListener('pointermove', onMove); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
      move(null);
      if (!moved || v.type === 'pointercancel') return;
      skip.current = true; setTimeout(() => { skip.current = false; }, 50);
      if (pos(v).y > 372) { if (list.some((t) => t.song === id)) remove(id); return; }
      const before = [...(hand.current?.querySelectorAll<HTMLElement>('[data-song]') ?? [])]
        .filter((el) => el.dataset.song !== id && el.getBoundingClientRect().left + el.getBoundingClientRect().width / 2 < v.clientX);
      add(id, before.length);
    };
    addEventListener('pointermove', onMove); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  };
  const tap = (f: () => void) => () => { if (!skip.current) f(); };
  const tired = list.some((t) => s.members.some((m) => t.members.includes(m.id) && m.state.stamina < R.studio.lowStamina));
  const mood = !list.length ? C.mood.none : tired ? C.mood.tired : d.encore ? C.mood.encore : fill(C.mood.count, { n: list.length });
  const ratio = stageShares(s, plan);
  const problem = problemOf(s, d, dates) || (!list.length ? C.problem.empty : list.some((t) => !t.members.length) ? C.problem.noMember : '');
  const free = songs.filter((t) => !list.some((a) => a.song === t.id));
  const picked = list.find((t) => t.song === panel);
  const at_ = picked ? list.indexOf(picked) : -1;
  const wear = eligibleProducts(products.products).filter((x) => ownsCostume(s, x.id));
  const view = picked ? 640 : 1040;
  const inner = Math.max(view, list.length * STEP + 24);
  const x0 = (inner - (list.length * STEP - (STEP - CARD))) / 2;
  /** 카드의 얼굴: 그 곡에 서는 멤버를 자리마다 돌아가며. */
  const faceOf = (t: SetlistItem, i: number) => (t.members.length ? t.members[i % t.members.length]! : s.members[0]!.id);
  useEffect(() => {
    const h = hand.current, el = panel ? h?.querySelector<HTMLElement>(`[data-song="${panel}"]`) : null;
    if (h && el) h.scrollLeft = el.offsetLeft - (h.clientWidth - el.offsetWidth) / 2;
  }, [panel]);
  const dragged = drag && (list.find((t) => t.song === drag.song) ?? { song: drag.song, members: s.members.map((m) => m.id) });
  return (
    <Big cls="cc life-concert bc-list" label={C.listTitle} bg={{ art: background('BG46-01'), shade: 'linear-gradient(#120c2470,#120c2420 30%,#120c24f4 86%)' }} onClose={back}>
      <Glow ids={s.members.map((m) => m.id)} o={0.25} h={90} />
      <X x={32} y={20} size={27} cls="strong">{C.listTitle}</X>
      <X x={32} y={62} size={17} cls="soft">{hall(d.tier)} · {kindName(d.kind)} · DAY {plan.day + 1} · {C.price[d.price]}</X>
      <B x={928} y={16} w={80} kind="sub" size={16} onClick={back}>{BIG.common.back}</B>
      <div ref={hand} class="cc-hand" style={at(0, 92, view, 272)}>
        <div style={{ width: `calc(var(--u) * ${inner})` }}>
          {list.map((t, i) => {
            const t0 = list.length > 1 ? (i - (list.length - 1) / 2) / ((list.length - 1) / 2) : 0;
            const front = picked ? picked === t : d.encore === t.song;
            const who = faceOf(t, i);
            const label = `${i + 1} · ${songName(s, t.song)}`;
            return <button key={t.song} type="button" data-song={t.song} class={'cc-card cc-song' + (front ? ' on' : '')} aria-label={label} aria-pressed={picked === t}
              style={{ ...at(x0 + i * STEP, front ? 24 : 44 + Math.abs(t0) * 24, CARD, 200, list.length > 5 ? t0 * 3 : t0 * 7), ...tone(who) }} onPointerDown={down(t.song)} onClick={tap(() => show(t.song))}>
              <Crop id={who} w={CARD * 1.6} cx={CARD * 0.54} cy={CARD * 0.44} />
              <span class="cc-cap" style={{ fontSize: fs(17) }}><small>{i + 1}</small> {songName(s, t.song)}</span>
              {d.encore === t.song && <span class="cc-tag" style={{ fontSize: fs(14) }}>{C.encore}</span>}
            </button>;
          })}
          {!list.length && <p class="cc-empty" style={{ ...at(view / 2 - 130, 110, 260), fontSize: fs(20) }}>{C.nextSlot}</p>}
        </div>
      </div>
      <X x={32} y={390} size={15} cls="soft">{C.moodLabel}</X>
      <X x={32} y={414} w={250} size={18} cls="strong">{mood}</X>
      {problem && <X x={32} y={444} w={260} size={14} cls="warn">{problem}</X>}
      <div class="cc-tray" style={at(292, 408, 466, 48)}>
        {free.map((t) => <button key={t.id} type="button" class="cc-b opt bc-free" style={{ fontSize: fs(16) }} aria-label={'＋ ' + songName(s, t.id)} onPointerDown={down(t.id)} onClick={tap(() => add(t.id))}>＋ {songName(s, t.id)}</button>)}
      </div>
      <B x={778} y={408} w={230} disabled={!!problem} onClick={() => run((x) => {
        if (!reserveShow(x, R, plan)) { tell(C.problem.fail); return; }
        tell('');
      })}>{fill(C.reserve, { 날: plan.day + 1 })}</B>
      {msg && <X x={700} y={456} w={308} size={14} align="right" cls="bad">{msg}</X>}
      {dragged && <div class="cc-card cc-ghost" style={{ ...at(drag!.x - 60, drag!.y - 70, 120, 144), ...tone(faceOf(dragged, Math.max(0, list.indexOf(dragged as SetlistItem)))) }}>
        <Crop id={faceOf(dragged, Math.max(0, list.indexOf(dragged as SetlistItem)))} w={192} cx={65} cy={53} /></div>}
      {picked && <div class="bc-panel cc-panel" role="group" aria-label={songName(s, picked.song)} style={{ ...at(640, 0, 400, 480), fontSize: fs(16) }}>
        <div class="bc-head"><b>{at_ + 1}. {songName(s, picked.song)}</b><button type="button" class="cc-b sub bc-x" onClick={() => show(null)}>{BIG.common.close}</button></div>
        <div class="bc-who">{s.members.map((m) => <button key={m.id} type="button" class="cc-b opt" aria-pressed={picked.members.includes(m.id)} style={tone(m.id)}
          onClick={() => change({ list: list.map((a) => a !== picked ? a : { ...a, members: a.members.includes(m.id) ? a.members.filter((id) => id !== m.id) : [...a.members, m.id] }) })}>
          <img src={faceSrc(m.id)} alt="" /><b>{m.name}</b><small>{C.share} {Math.round(100 * (ratio[m.id] ?? 0))}%</small></button>)}</div>
        <div class="bc-row">
          <button type="button" class="cc-b sub" disabled={!at_} onClick={() => add(picked.song, at_ - 1)}>← {C.earlier}</button>
          <button type="button" class="cc-b sub" disabled={at_ === list.length - 1} onClick={() => add(picked.song, at_ + 1)}>{C.later} →</button>
          <button type="button" class="cc-b opt" aria-pressed={d.encore === picked.song} onClick={() => change({ encore: d.encore === picked.song ? '' : picked.song })}>{C.encoreSet}</button>
          <button type="button" class="cc-b no" onClick={() => remove(picked.song)}>{C.remove}</button>
        </div>
        <label>{C.costume}<select value={d.costume} onChange={(e) => change({ costume: e.currentTarget.value })}><option value="">{C.basicCostume}</option>{wear.map((w) => <option key={w.id} value={w.id}>{w.name || w.id}</option>)}</select></label>
      </div>}
    </Big>
  );
}

/** 객석 불빛: 그림 한 장(canvas). 켜지는 자리는 고정 순서, 켜진 비율 = 팔린 비율. */
function Seats({ ratio, ids }: { ratio: number; ids: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current?.getContext('2d');
    if (!g) return;
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, 1040, 480);
    const rows = 7;
    for (let r = 0; r < rows; r++) {
      const n = 30 + r * 3, size = 5 + r, span = 1040 * (0.62 + (0.38 * (r + 1)) / rows), left = 520 - span / 2;
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n, lit = ((r * 131 + i * 73 + 7) % 997) / 997 < ratio;
        const c = color(ids[(r * 5 + i * 3) % ids.length]!);
        g.beginPath();
        g.arc(left + u * span + ((r * 17 + i * 11) % 7) - 3, 238 + 25 * r + 30 * (2 * u - 1) ** 2 + ((r * 7 + i * 5) % 5) - 2, size / 2, 0, Math.PI * 2);
        g.fillStyle = lit ? c : 'rgba(255,255,255,.14)';
        g.shadowColor = c; g.shadowBlur = lit ? size * 3 : 0;
        g.globalAlpha = 0.85;
        g.fill();
      }
    }
  }, [ratio, ids.join()]);
  return <canvas ref={ref} class="cc-seats" width={2080} height={960} style={at(0, 0, 1040, 480)} aria-hidden="true" data-ratio={ratio.toFixed(3)} />;
}

function Booking({ s, run, p, tickets }: { s: GameState; run: Run; p: ConcertPlan; tickets: () => void }) {
  const [ask, set] = useState<'discount' | 'invite' | 'cancel' | null>(null);
  const r = settleConcert(s, R, p);
  const offer = r.sell >= R.concert.result.high.min ? showGoods(s, R, p) : null;
  const flop = isFlop(s, R, p) && !p.rescue && s.day <= p.day;
  const invited = p.rescue === 'invite' ? Math.round(r.seats * r.sell) - r.seatsSold : 0;
  const cancelled = p.rescue === 'cancel';
  const ids = s.members.map((m) => m.id);
  return (
    <Big cls="cc life-concert bc-book" label={fill(C.booking, { 유형: kindName(p.kind) })} bg={{ art: background('BG46-01'), shade: 'linear-gradient(#120c2400 34%,#120c24d0 52%),' + dim(0.2) }} onClose={closeConcertDesk}>
      <div class="cc-band" style={at(300, 16, 440, 200)} aria-hidden="true">{ids.map((id, i) => <Crop key={id} id={id} w={250} cx={220 + (i - (ids.length - 1) / 2) * 110} cy={76} />)}</div>
      <Glow ids={ids} o={0.22} h={250} />
      <Seats ratio={cancelled ? 0 : r.seats ? r.seatsSold / r.seats : 0} ids={ids} />
      <i class="cc-hole" style={at(230, 236, 580, 180)} aria-hidden="true" />
      <X x={32} y={20} size={27} cls="strong">{hall(p.tier)}</X>
      <X x={32} y={62} size={17} cls="soft">{fill(C.booking, { 유형: kindName(p.kind) })} · DAY {p.day + 1}{p.day > s.day ? ` · D−${p.day - s.day}` : ''}</X>
      <X x={32} y={92} w={270} size={15} cls="soft">{fill(C.recordLeft, { n: p.recording ?? 0 })}{p.encore ? ' · ' + fill(C.encoreSong, { 곡: songName(s, p.encore) }) : ''}</X>
      <B x={928} y={16} w={80} kind="sub" size={16} onClick={closeConcertDesk}>{BIG.common.close}</B>
      <X x={758} y={72} w={250} size={16} align="right" cls="soft">{C.expect}</X>
      <X x={758} y={96} w={250} size={21} align="right" cls="strong">{won(r.companyNet, true)}</X>
      <p class="cc-t cc-seatn" style={{ ...at(0, flop ? 222 : 262, 1040), fontSize: fs(18) }}><b style={{ fontSize: fs(58) }}>{r.seatsSold.toLocaleString()}</b> {fill(C.seatsOf, { n: r.seats.toLocaleString() })}{invited ? ' · ' + fill(C.invited, { n: invited }) : ''}</p>
      <X x={0} y={flop ? 298 : 340} w={1040} size={18} align="center">{C.cheer[band(r.sell)]}</X>
      <X x={0} y={flop ? 326 : 370} w={1040} size={15} align="center" cls="pink">{r.seatsSold >= r.seats ? C.soldOut : fill(C.seatsLeft, { n: (r.seats - r.seatsSold).toLocaleString() })}</X>
      {offer && <B x={370} y={412} w={300} size={17} disabled={!!p.goods} onClick={() => run((x) => { if (x.concert?.plan) x.concert.plan.goods = true; })}>
        {p.goods ? C.goodsDone : `${fill(C.goods, { n: offer.quantity })} · ${won(offer.cost)}`}</B>}
      {!!s.concert?.history.length && !offer && <B x={32} y={412} w={160} kind="sub" size={16} onClick={tickets}>{C.tickets}</B>}
      {flop && <>
        <X x={0} y={352} w={1040} size={16} align="center" cls="warn">{C.flop}</X>
        {(['discount', 'invite', 'cancel'] as const).map((k, i) => <B key={k} x={214 + i * 208} y={392} w={196} h={70} kind={k === 'cancel' ? 'no' : 'main'} size={18} onClick={() => set(k)}>
          {C.rescue[k]}<small>{C.expect} {won(settleConcert(s, R, { ...p, rescue: k }).companyNet, true)}</small></B>)}
      </>}
      {ask && <div class="bc-ask cc-ask" role="alertdialog" aria-label={C.rescue[ask]} style={{ fontSize: fs(20) }}>
        <p>{C.rescue[ask]} · {C.confirm}</p>
        <div><button type="button" class="cc-b main yes" onClick={() => { const k = ask; set(null); run((x) => { rescueShow(x, R, k); }); if (k === 'cancel') closeConcertDesk(); }}>{BIG.common.yes}</button>
          <button type="button" class="cc-b sub" onClick={() => set(null)}>{BIG.common.no}</button></div>
      </div>}
    </Big>
  );
}

function Tickets({ s, back }: { s: GameState; back: () => void }) {
  return (
    <Big cls="cc life-concert bc-tickets" label={C.tickets} bg={{ art: background('BG46-01'), shade: 'linear-gradient(#120c24d0,#120c24f4)' }} onClose={back}>
      <X x={32} y={20} size={27} cls="strong">{C.tickets}</X>
      <B x={928} y={16} w={80} kind="sub" size={16} onClick={back}>{BIG.common.back}</B>
      <div class="bc-ticketlist" style={at(32, 80, 976, 384)}>{(s.concert?.history ?? []).slice().reverse().map((r, i) => <Ticket key={i} s={s} r={r} />)}</div>
    </Big>
  );
}
