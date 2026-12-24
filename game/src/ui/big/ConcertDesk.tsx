// 콘서트 준비(DEC-221 UA1x · UB1x): 공연장 한 장 → 곡 순서(끌기 · 누르기) → 예매 중 객석.
// 값 · 판정은 core/concert · core/shows 그대로. 여기는 같은 함수를 다른 모양으로 부를 뿐이다.
import { useEffect, useRef, useState } from 'preact/hooks';
import { R } from '../../game';
import type { GameState } from '../../core/model';
import {
  isFlop, missingFor, ownedSongs, settleConcert, showGoods, stageShares,
  type ConcertPlan, type PriceId, type SetlistItem,
} from '../../core/concert';
import { recordMinutes, rescueShow, reserveShow, showDates } from '../../core/shows';
import { eligibleProducts, ownsCostume } from '../../core/costumes';
import products from '../../../data/costume-products.json';
import { won } from '../../core/ledger';
import { Ticket } from '../ShowDesk';
import { cssUrl } from '../Face';
import { artOf } from './art';
import { BIG, C, band, fill, hall, songName } from './concert-text';
import { at, Big, Btn, color, fs, Head, Pic, T } from './BigStage';
import { closeConcertDesk, useConcertDesk } from './concert-nav';
import { FOUR } from '../desk/four';

type Run = (f: (x: GameState) => unknown) => void;
const STAGE = 'art/story/rival_debut.webp';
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
    <Big cls="bc bc-venue" label={C.venueTitle} bg={{ art: STAGE, shade: 'linear-gradient(#120c24b8,#120c24f4)' }} onClose={closeConcertDesk}>
      <T x={40} y={24} size={30}>{C.venueTitle}</T>
      <Btn x={884} y={16} w={70} h={48} ghost size={16} onClick={closeConcertDesk}>{BIG.common.close}</Btn>
      {R.concert.tiers.map((t, i) => {
        const miss = missingFor(s, R, i + 1);
        return <Btn key={i} x={40 + i * 184} y={82} w={174} h={96} r={[-2, 1.4, -1, 2, -1.6][i]} ghost on={d.tier === i + 1} size={19} aria-pressed={d.tier === i + 1}
          onClick={() => change({ tier: i + 1, day: 0, ...(i + 1 > R.concert.fanmeet.maxTier ? { kind: 'concert' as const } : {}) })}>
          {hall(i + 1)}<small>{t.seats ? t.seats.toLocaleString() + '석' : C.tour} · {fill(C.weeks, { n: t.prepWeeks })}{miss.length ? ' · ' + C.locked : ''}</small>
        </Btn>;
      })}
      {(['fanmeet', 'concert'] as const).map((k, i) => <Btn key={k} x={40 + i * 122} y={198} w={114} h={50} ghost on={d.kind === k} size={17} aria-pressed={d.kind === k}
        disabled={k === 'fanmeet' && d.tier > R.concert.fanmeet.maxTier} onClick={() => change({ kind: k })}>{kindName(k)}</Btn>)}
      {dates.map((day, i) => <Btn key={day} x={300 + i * 164} y={198} w={154} h={50} ghost on={plan.day === day} size={16} aria-pressed={plan.day === day} onClick={() => change({ day })}>DAY {day + 1} · D−{day - s.day}</Btn>)}
      {(Object.keys(C.price) as PriceId[]).map((k, i) => <Btn key={k} x={40 + i * 122} y={262} w={114} h={50} ghost on={d.price === k} size={17} aria-pressed={d.price === k} onClick={() => change({ price: k })}>{C.price[k]}</Btn>)}
      <div class="bc-money" style={{ ...at(420, 262, 533, 78), fontSize: fs(16) }}>
        {money.map(([k, v]) => <p key={k}><small>{k}</small><b>{v}</b></p>)}
      </div>
      {s.company.balance < est.cost.total && <T x={420} y={346} size={16} color="#FFB3B3">{C.short}</T>}
      {problem && <T x={40} y={340} size={17} color="#FFC4F0">{problem}</T>}
      {!!s.concert?.history.length && <Btn x={40} y={384} w={160} h={52} ghost size={17} onClick={tickets}>{C.tickets}</Btn>}
      {again && <Btn x={214} y={384} w={200} h={52} ghost size={17} onClick={() => {
        change({ tier: last!.tier, day: 0, kind: last!.kind, price: last!.price, list: last!.program!.map((t) => ({ ...t, members: [...t.members] })), encore: last!.encore ?? '' });
      }}>{C.repeat}</Btn>}
      <Btn x={736} y={376} w={218} disabled={!!problem} onClick={next}>{C.toList}</Btn>
    </Big>
  );
}

/** 시안의 곡선(가운데 점). */
const CURVE: [number, number][] = [[52, 244], [136, 238], [366, 170], [592, 208], [858, 110], [940, 104]];
const curveY = (x: number) => {
  const i = CURVE.findIndex(([px]) => px >= x);
  if (i <= 0) return (i === 0 ? CURVE[0]! : CURVE.at(-1)!)[1];
  const [a, b] = [CURVE[i - 1]!, CURVE[i]!];
  return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
};
const FIXED: [number, number, number][] = [[52, 186, -3], [282, 118, 2], [508, 156, -2]];
const slotAt = (i: number, total: number) => {
  if (total <= 4) {
    const f = FIXED[i];
    return f ? { x: f[0], y: f[1], r: f[2], w: 168, h: 104 } : { x: 770, y: 54, r: 0, w: 176, h: 112 };
  }
  const step = 900 / total, w = Math.min(168, step - 8), x = 46 + i * step;
  return { x, y: curveY(x + w / 2) - 52, r: i % 2 ? 2 : -2, w, h: 104 };
};

function Songs({ s, run, d, plan, dates, change, back }: {
  s: GameState; run: Run; d: Draft; plan: ConcertPlan; dates: number[]; change: (m: Partial<Draft>) => void; back: () => void;
}) {
  const [panel, show] = useState<string | null>(null);
  const [msg, tell] = useState('');
  const [drag, move] = useState<{ song: string; x: number; y: number } | null>(null);
  const skip = useRef(false);
  const songs = ownedSongs(s);
  const list = d.list;
  const ids = songs.map((t) => t.id);
  const total = list.length + 1;
  const add = (id: string, to = list.length) => {
    const a = list.filter((t) => t.song !== id);
    const item = list.find((t) => t.song === id) ?? { song: id, members: s.members.map((m) => m.id) };
    a.splice(Math.min(to, a.length), 0, item);
    change({ list: a });
  };
  const remove = (id: string) => { change({ list: list.filter((t) => t.song !== id), ...(d.encore === id ? { encore: '' } : {}) }); show(null); };
  /** 끌기: 판 좌표(993×459)로 바꿔 놓은 자리를 정함. */
  const down = (id: string) => (e: PointerEvent) => {
    if (e.button > 0) return;
    const stage = (e.currentTarget as HTMLElement).closest('.bs-stage') as HTMLElement;
    const box = stage.getBoundingClientRect(), k = 993 / box.width;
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
      const p = pos(v);
      if (p.y > 318) { if (list.some((t) => t.song === id)) remove(id); return; }
      const rest = list.filter((t) => t.song !== id);
      add(id, rest.filter((_, i) => { const a = slotAt(i, rest.length + 1); return a.x + a.w / 2 < p.x; }).length);
    };
    addEventListener('pointermove', onMove); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  };
  const tap = (f: () => void) => () => { if (!skip.current) f(); };
  const tired = list.some((t) => s.members.some((m) => t.members.includes(m.id) && m.state.stamina < R.studio.lowStamina));
  const mood = !list.length ? C.mood.none : tired ? C.mood.tired : d.encore ? C.mood.encore : fill(C.mood.count, { n: list.length });
  const ratio = stageShares(s, plan);
  const problem = problemOf(s, d, dates) || (!list.length ? C.problem.empty : list.some((t) => !t.members.length) ? C.problem.noMember : '');
  const free = songs.filter((t) => !list.some((a) => a.song === t.id));
  const slot = slotAt(list.length, total);
  const picked = list.find((t) => t.song === panel);
  const at_ = picked ? list.indexOf(picked) : -1;
  const wear = eligibleProducts(products.products).filter((x) => ownsCostume(s, x.id));
  const art = (t: { song: string; members: string[] }) => artOf(t.members, ids.indexOf(t.song));
  return (
    <Big cls="bc bc-list" label={C.listTitle} bg={{ art: STAGE, shade: 'linear-gradient(#120c24a0,#120c24e8)' }} onClose={back}>
      <T x={40} y={26} size={32}>{C.listTitle}</T>
      <T x={42} y={70} size={15} color="#D5C9EA" weight={600}>{hall(d.tier)} · {kindName(d.kind)} · DAY {plan.day + 1} · {C.price[d.price]}</T>
      <Btn x={884} y={16} w={70} h={48} ghost size={16} onClick={back}>{BIG.common.back}</Btn>
      <svg class="bc-curve" viewBox="0 0 993 459" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="bc-g" x1="0" x2="1"><stop stop-color="#7142ca" /><stop offset=".55" stop-color="#ffc4f0" /><stop offset="1" stop-color="#bafffc" /></linearGradient></defs>
        <path d="M70 238C170 214 230 176 330 170S500 236 590 206 760 96 900 104" fill="none" stroke="url(#bc-g)" stroke-width="7" stroke-linecap="round" />
      </svg>
      {list.map((t, i) => {
        const a = slotAt(i, total);
        return <div key={t.song} class="bc-song" style={at(a.x, a.y, a.w, a.h, a.r)} onPointerDown={down(t.song)}>
          <Pic art={art(t)} x={0} y={0} w={a.w} h={a.h} on={panel === t.song || d.encore === t.song} label={`${i + 1} · ${songName(s, t.song)}`} cap={`${i + 1}. ${songName(s, t.song)}`} onClick={tap(() => show(t.song))}>
            {d.encore === t.song && <span class="bc-tag" style={{ fontSize: fs(13) }}>{C.encore}</span>}
          </Pic>
        </div>;
      })}
      {!!free.length && <div class="bc-slot" style={{ ...at(slot.x, slot.y, slot.w, slot.h), fontSize: fs(17) }}>{list.length ? (free.length === 1 ? C.lastSlot : C.nextSlot) : C.nextSlot}</div>}
      <T x={40} y={322} size={16} color="#D5C9EA" weight={600}>{C.moodLabel}</T>
      <T x={40} y={348} size={22} w={270}>{mood}</T>
      {problem && <T x={40} y={410} size={15} w={270} color="#FFC4F0" weight={700}>{problem}</T>}
      <div class="bc-tray" style={at(312, 322, 430, 132)}>
        {free.map((t, i) => <div key={t.id} class="bc-free" style={{ rotate: i % 2 ? '3deg' : '-4deg' }} onPointerDown={down(t.id)}>
          <button type="button" class="bs-pic" aria-label={'＋ ' + songName(s, t.id)} style={{ backgroundImage: cssUrl(artOf(s.members.map((m) => m.id), ids.indexOf(t.id))), backgroundPosition: '50% 30%' }} onClick={tap(() => add(t.id))}>
            <span class="bs-cap" style={{ fontSize: fs(16) }}>＋ {songName(s, t.id)}</span>
          </button>
        </div>)}
      </div>
      <Btn x={752} y={376} w={206} disabled={!!problem} onClick={() => run((x) => {
        if (!reserveShow(x, R, plan)) { tell(C.problem.fail); return; }
        tell('');
      })}>{fill(C.reserve, { 날: plan.day + 1 })}</Btn>
      {msg && <T x={752} y={436} size={14} color="#FFB3B3">{msg}</T>}
      {drag && <div class="bc-ghost" style={{ ...at(drag.x - 70, drag.y - 44, 140, 88), backgroundImage: cssUrl(art(list.find((t) => t.song === drag.song) ?? { song: drag.song, members: s.members.map((m) => m.id) })) }} />}
      {picked && <div class="bc-panel" role="group" aria-label={songName(s, picked.song)} style={{ ...at(586, 12, 395, 436), fontSize: fs(16) }}>
        <div class="bc-head"><b>{at_ + 1}. {songName(s, picked.song)}</b><button type="button" class="bc-x" onClick={() => show(null)}>{BIG.common.close}</button></div>
        <div class="bc-who">{s.members.map((m) => <button key={m.id} type="button" aria-pressed={picked.members.includes(m.id)} style={{ '--c': color(m.id) } as never}
          onClick={() => change({ list: list.map((a) => a !== picked ? a : { ...a, members: a.members.includes(m.id) ? a.members.filter((id) => id !== m.id) : [...a.members, m.id] }) })}>
          <Head id={m.id} x={0} y={0} s={36} /><b>{m.name}</b><small>{C.share} {Math.round(100 * (ratio[m.id] ?? 0))}%</small></button>)}</div>
        <div class="bc-row">
          <button type="button" disabled={!at_} onClick={() => add(picked.song, at_ - 1)}>← {C.earlier}</button>
          <button type="button" disabled={at_ === list.length - 1} onClick={() => add(picked.song, at_ + 1)}>{C.later} →</button>
          <button type="button" aria-pressed={d.encore === picked.song} onClick={() => change({ encore: d.encore === picked.song ? '' : picked.song })}>{C.encoreSet}</button>
          <button type="button" onClick={() => remove(picked.song)}>{C.remove}</button>
        </div>
        <label>{C.costume}<select value={d.costume} onChange={(e) => change({ costume: e.currentTarget.value })}><option value="">{C.basicCostume}</option>{wear.map((w) => <option key={w.id} value={w.id}>{w.name || w.id}</option>)}</select></label>
      </div>}
    </Big>
  );
}

/** 객석 점(시안 UB1x). 켜지는 자리는 고정 순서. */
function Seats({ ratio }: { ratio: number }) {
  const dots = [];
  for (let r = 0; r < 8; r++) {
    const n = 22 + r * 3, w = 430 + r * 40;
    for (let i = 0; i < n; i++) {
      const a = i / (n - 1) - 0.5, k = ((r * 131 + i * 73 + 7) % 997) / 997;
      const lit = k < ratio;
      const c = color(FOUR[(r * 5 + i * 3) % 4]!);
      dots.push(<circle key={`${r}.${i}`} cx={660 + a * w * 0.92} cy={240 + r * 24 - a * a * 60} r={5.6} fill={lit ? c : '#fff'} opacity={lit ? 1 : 0.16} class={lit ? 'lit' : ''} />);
    }
  }
  return <svg class="bc-seats" viewBox="0 0 993 459" preserveAspectRatio="none" aria-hidden="true">{dots}</svg>;
}

function Booking({ s, run, p, tickets }: { s: GameState; run: Run; p: ConcertPlan; tickets: () => void }) {
  const [ask, set] = useState<'discount' | 'invite' | 'cancel' | null>(null);
  const r = settleConcert(s, R, p);
  const offer = r.sell >= R.concert.result.high.min ? showGoods(s, R, p) : null;
  const flop = isFlop(s, R, p) && !p.rescue && s.day <= p.day;
  const invited = p.rescue === 'invite' ? Math.round(r.seats * r.sell) - r.seatsSold : 0;
  const cancelled = p.rescue === 'cancel';
  return (
    <Big cls="bc bc-book" label={fill(C.booking, { 유형: kindName(p.kind) })} bg={{ art: STAGE, shade: 'linear-gradient(90deg,#120c24 34%,#120c2466 62%,#120c2466),linear-gradient(#120c2420,#120c24c0)' }} onClose={closeConcertDesk}>
      <Seats ratio={cancelled ? 0 : r.seats ? r.seatsSold / r.seats : 0} />
      <Pic art={artOf(s.members.map((m) => m.id), p.tier)} x={540} y={24} w={200} h={110} edge="#baffFC" />
      <T x={40} y={30} size={42}>{hall(p.tier)}</T>
      <T x={42} y={92} size={19} color="#D5C9EA" weight={600}>{fill(C.booking, { 유형: kindName(p.kind) })} · DAY {p.day + 1}{p.day > s.day ? ` · D−${p.day - s.day}` : ''}</T>
      <T x={38} y={130} size={72} color="#BAFFFC" cls="bs-num">{r.seatsSold.toLocaleString()}</T>
      <T x={42} y={218} size={18} color="#E9E0FF" weight={600}>{fill(C.seatsOf, { n: r.seats.toLocaleString() })}{invited ? ' · ' + fill(C.invited, { n: invited }) : ''}</T>
      <p class="bs-chip" style={{ ...at(40, 256), fontSize: fs(16) }}>{C.cheer[band(r.sell)]}</p>
      <T x={42} y={302} size={15} color="#D5C9EA" weight={600} w={300}>{C.expect} {won(r.companyNet, true)} · {fill(C.recordLeft, { n: p.recording ?? 0 })}{p.encore ? ' · ' + fill(C.encoreSong, { 곡: songName(s, p.encore) }) : ''}</T>
      <T x={42} y={412} size={16} color="#FFC4F0" weight={700}>{r.seatsSold >= r.seats ? C.soldOut : fill(C.seatsLeft, { n: (r.seats - r.seatsSold).toLocaleString() })}</T>
      <Btn x={884} y={16} w={70} h={48} ghost size={16} onClick={closeConcertDesk}>{BIG.common.close}</Btn>
      {offer && <Btn x={40} y={348} w={300} h={54} size={16} disabled={!!p.goods} onClick={() => run((x) => { if (x.concert?.plan) x.concert.plan.goods = true; })}>
        {p.goods ? C.goodsDone : `${fill(C.goods, { n: offer.quantity })} · ${won(offer.cost)}`}</Btn>}
      {!!s.concert?.history.length && !offer && <Btn x={40} y={348} w={170} h={52} ghost size={16} onClick={tickets}>{C.tickets}</Btn>}
      {flop && <>
        <T x={372} y={330} size={17} w={590} color="#FFC4F0">{C.flop}</T>
        {(['discount', 'invite', 'cancel'] as const).map((k, i) => <Btn key={k} x={372 + i * 198} y={368} w={186} h={66} ghost={k === 'cancel'} size={18} onClick={() => set(k)}>
          {C.rescue[k]}<small>{C.expect} {won(settleConcert(s, R, { ...p, rescue: k }).companyNet, true)}</small></Btn>)}
      </>}
      {ask && <div class="bc-ask" role="alertdialog" aria-label={C.rescue[ask]} style={{ fontSize: fs(20) }}>
        <p>{C.rescue[ask]} · {C.confirm}</p>
        <div><button type="button" class="yes" onClick={() => { const k = ask; set(null); run((x) => { rescueShow(x, R, k); }); if (k === 'cancel') closeConcertDesk(); }}>{BIG.common.yes}</button>
          <button type="button" onClick={() => set(null)}>{BIG.common.no}</button></div>
      </div>}
    </Big>
  );
}

function Tickets({ s, back }: { s: GameState; back: () => void }) {
  return (
    <Big cls="bc bc-tickets" label={C.tickets} bg={{ art: STAGE, shade: 'linear-gradient(#120c24d0,#120c24f4)' }} onClose={back}>
      <T x={40} y={24} size={30}>{C.tickets}</T>
      <Btn x={884} y={16} w={70} h={48} ghost size={16} onClick={back}>{BIG.common.back}</Btn>
      <div class="bc-ticketlist" style={at(40, 80, 913, 364)}>{(s.concert?.history ?? []).slice().reverse().map((r, i) => <Ticket key={i} s={s} r={r} />)}</div>
    </Big>
  );
}
