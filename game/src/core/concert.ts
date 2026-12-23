// 13 콘서트 · 팬미팅(엔진만, 08-spec/systems/con-05-concert.md §1~4). 값은 rules.json `concert`.
// 돈 · 팬 · 체력을 바꾸는 계산은 함수로만 두고 기존 흐름에서 부르지 않는다(화면이 붙을 때 applyConcert를 부름).
// 재사용: 인지도 문(recognition-state) · 멤버 정산 비율(R.notebook.split) · 활동 기록(activity.stats). 화면 · 브라우저 API 없음.
// 기준: 세트리스트는 보유곡만(데뷔곡 공개 기록 · 이미 나온 컴백 타이틀) · 의상은 실제 의상 id를 가진 것만 · 수입은 실제 팔린 좌석(좌석 × 판매율, 정수).
// 손익은 적자도 그대로(바닥을 깔지 않음). 졸업 공연(groupLevel.graduation)과 상태를 나누지 않고 읽지도 않음(s.concert만 씀).
import rawRules from '../../config/rules.json';
import type { Rules } from './config';
import { markBilled, ownsCostume, productOf, recordWear, unbilledCost, type CostumeProduct } from './costumes';
import { clamp, type GameState } from './model';
import { tierAtLeast, type GateId } from './recognition-state';

export type ConcertKind = 'fanmeet' | 'concert';
export type PriceId = 'cheap' | 'normal' | 'high';
export type Rescue = 'discount' | 'invite' | 'cancel';
export interface TierDef {
  id: string; seats: number; openFandom: number; gate: GateId | null; needNominee: boolean; needWin: boolean; minCompanyTier: string | null;
  prepWeeks: number; prepCost: number; revenue: number; fandomHigh: number; fandomMid: number; sellFandom: number;
  needSuccessTier?: number; needOverseas?: boolean; perCity?: boolean;
}
export interface ConcertRules {
  tiers: TierDef[];
  sell: { base: number; perFandom: number; opinionRef: number; perOpinion: number; rivalPenalty: number; min: number; max: number };
  price: Record<PriceId, { sell: number; revenue: number }>;
  fanmeet: { cost: number; revenue: number; fandom: number; stamina: number; maxTier: number };
  concertStamina: number;
  result: { high: { min: number; opinion: number }; mid: { min: number; opinion: number }; low: { opinion: number; delayMonths: number } };
  flop: { discount: { sell: number; revenue: number; opinion: number }; invite: { sell: number; revenue: number; opinion: number }; cancel: { lossShare: number; opinion: number } };
  costSplit: { rent: number; production: number; labor: number };
  /** 콘서트 트로피(미확정, 기본 꺼짐) */
  trophy: boolean;
}
export interface SetlistItem { song: string; members: string[] }
export interface ConcertPlan {
  bookedSell?:number;
  recording?:number;
  goods?:boolean;
  encore?:string;
  /** DEC-221: 공연 당일 화면을 봤는지 · 마지막 인사를 맡은 멤버(결산 때 의욕 가안 가산) */ live?:boolean; greet?:string;
  /** 계단 번호 1~5 */ tier: number; kind: ConcertKind; day: number; price: PriceId; setlist: SetlistItem[]; costume?: string;
  /** 투어 도시 수(기본 1) */ cities?: number;
  /** 같은 주 라이벌 공연이 있나(부르는 쪽이 넘김) */ rival?: boolean;
  /** 표가 안 팔릴 때 고른 것 */ rescue?: Rescue;
}
export interface ConcertResult {
  program?:SetlistItem[];
  encore?:string;
  greet?:string;
  viewed?:boolean;
  goods?:{quantity:number;sold:number;cost:number;revenue:number};
  tier: number; kind: ConcertKind; day: number; price: PriceId; cities: number; costume?: string; rescue?: Rescue;
  sell: number; /** 판 좌석(좌석 × 도시) · 실제 팔린 좌석(정수) */ seats: number; seatsSold: number; revenue: number;
  /** costume = 값을 아직 안 낸 의상값(이미 낸 것은 0, 중복 차감 없음) */
  cost: { rent: number; production: number; labor: number; costume: number; total: number }; profit: number;
  memberPool: number; memberShares: Record<string, number>; companyNet: number;
  fandom: number; opinion: number; stamina: number;
  flop: boolean; cancelled: boolean; goalLine: boolean; goodReview: boolean; delayUntil: number | null;
}
export interface ConcertState { plan?: ConcertPlan; history: ConcertResult[] }
export interface ConcertOpts { overseas?: boolean; /** 승인 의상 상품 데이터(costume-guard와 같은 조건). 의상을 쓸 때만 필요 */ products?: readonly CostumeProduct[] }

/** 보유곡 한 곡(세트리스트 song 값). */
export interface OwnedSong { id: string; kind: 'debut' | 'title'; day: number }
/** 보유곡: 데뷔곡 공개 기록 + 이미 나온 컴백의 타이틀곡(콘셉트 기록 · 활동 기록). 읽기만 함. 나오지 않은 기획 · 후보곡은 아님. */
export function ownedSongs(s: GameState): OwnedSong[] {
  const out: OwnedSong[] = [];
  const rec = s.song?.record;
  if (rec) out.push({ id: `debut:${rec.song}`, kind: 'debut', day: rec.day });
  const seen = new Set<number>();
  for (const p of s.team?.plans ?? []) if (p.comeback <= s.day && !seen.has(p.comeback)) { seen.add(p.comeback); out.push({ id: `title:${p.comeback}`, kind: 'title', day: p.comeback }); }
  for(const a of s.albumShelf??[])if(a.kind!=='member'&&a.day<=s.day&&!seen.has(a.day)){seen.add(a.day);out.push({id:'title:'+a.day,kind:'title',day:a.day})}
  for (const r of s.activity?.records ?? []) if (r.comeback <= s.day && !seen.has(r.comeback)) { seen.add(r.comeback); out.push({ id: `title:${r.comeback}`, kind: 'title', day: r.comeback }); }
  return out.sort((a, b) => a.day - b.day);
}

export function ensureConcert(s: GameState): ConcertState {
  return (s.concert ??= { history: [] });
}

const T = (R: Rules, tier: number): TierDef | undefined => R.concert.tiers[tier - 1];
const debuted = (s: GameState) => typeof s.company.debutDay === 'number' && s.day >= s.company.debutDay;
const monthDays = (R: Rules) => R.idol.monthDays;

/** 계단이 안 열린 까닭(id 목록, 비면 열림). */
export function missingFor(s: GameState, R: Rules, tier: number, o: ConcertOpts = {}): string[] {
  const t = T(R, tier);
  if (!t) return ['tier'];
  const miss: string[] = [];
  if (!debuted(s)) miss.push('debut');
  if (s.group.fandom < t.openFandom) miss.push('fandom');
  if (!tierAtLeast(s, R, t.gate ?? undefined)) miss.push('gate');
  if (t.needNominee && (s.activity?.stats.nominees ?? 0) < 1) miss.push('nominee');
  if (t.needWin && (s.activity?.stats.wins ?? 0) < 1) miss.push('win');
  if (t.minCompanyTier && R.company.tiers.indexOf(s.company.tier) < R.company.tiers.indexOf(t.minCompanyTier)) miss.push('company');
  const hist = s.concert?.history ?? [];
  if (t.needSuccessTier && !hist.some((h) => h.tier >= t.needSuccessTier! && !h.flop)) miss.push('success');
  if (t.needOverseas && !o.overseas) miss.push('overseas');
  if (hist.some((h) => h.flop && h.tier + 1 === tier && h.delayUntil != null && s.day < h.delayUntil)) miss.push('delay');
  return miss;
}
/** 열린 계단 번호들. */
export const openTiers = (s: GameState, R: Rules, o: ConcertOpts = {}): number[] =>
  R.concert.tiers.map((_, i) => i + 1).filter((n) => missingFor(s, R, n, o).length === 0);

const kindMul = (R: Rules, kind: ConcertKind) => (kind === 'fanmeet' ? R.concert.fanmeet : null);
const citiesOf = (R: Rules, p: ConcertPlan) => (T(R, p.tier)?.perCity ? Math.max(1, Math.floor(p.cities ?? 1)) : 1);

/** 계획 검사: 문제 id 또는 null. 날짜는 준비 주를 채워야 함. */
export function checkPlan(s: GameState, R: Rules, p: ConcertPlan, o: ConcertOpts = {}): string | null {
  const t = T(R, p.tier);
  if (!t) return 'tier';
  if (!openTiers(s, R, o).includes(p.tier)) return 'closed';
  if (p.kind !== 'fanmeet' && p.kind !== 'concert') return 'kind';
  if (p.kind === 'fanmeet' && p.tier > R.concert.fanmeet.maxTier) return 'fanmeet_tier';
  if (!Object.hasOwn(R.concert.price, p.price)) return 'price';
  if (!Number.isInteger(p.day) || p.day < s.day + t.prepWeeks * 7) return 'day';
  const songs = new Set(ownedSongs(s).map((x) => x.id));
  if (!p.setlist.length) return 'no_songs';
  if (p.setlist.some((x) => !songs.has(x.song) || !x.members.length || x.members.some((m) => !s.members.some((y) => y.id === m)))) return 'setlist';
  if (p.costume !== undefined && (!productOf(o.products ?? [], p.costume) || !ownsCostume(s, p.costume))) return 'costume';
  return null;
}
/** 계획 만들기(저장은 setPlan). 문제가 있으면 error id. */
export function makePlan(s: GameState, R: Rules, input: Pick<ConcertPlan, 'tier' | 'kind' | 'day' | 'price'> & Partial<ConcertPlan>, o: ConcertOpts = {}): { plan: ConcertPlan } | { error: string } {
  const plan: ConcertPlan = { setlist: [], ...input };
  const error = checkPlan(s, R, plan, o);
  return error ? { error } : { plan };
}
export function setPlan(s: GameState, plan: ConcertPlan): void { ensureConcert(s).plan = plan; }
/** 준비가 시작되는 날. */
export const prepStartDay = (R: Rules, p: ConcertPlan): number => p.day - (T(R, p.tier)?.prepWeeks ?? 0) * 7;

/** 멤버별 무대 몫(0~1, 합 1). 세트리스트가 비면 전원 같은 몫. */
export function stageShares(s: GameState, p: ConcertPlan): Record<string, number> {
  const n = p.setlist.reduce((a, x) => a + x.members.length, 0);
  return Object.fromEntries(s.members.map((m) => [m.id, n ? p.setlist.reduce((a, x) => a + x.members.filter((y) => y === m.id).length, 0) / n : 1 / (s.members.length || 1)]));
}
/** 무대 쏠림 0(고름) ~ 1(한 사람만). 질투 · 기대 사건이 읽을 값. */
export function stageSkew(s: GameState, p: ConcertPlan): number {
  const k = s.members.length;
  if (k < 2) return 0;
  const max = Math.max(...Object.values(stageShares(s, p)));
  return clamp((max - 1 / k) / (1 - 1 / k), 0, 1);
}

/** 표가 안 팔림 고르기를 하기 전의 판매율(0.2~1). */
export function baseSell(s: GameState, R: Rules, p: ConcertPlan): number {
  const t = T(R, p.tier)!, S = R.concert.sell;
  if(p.bookedSell!=null)return p.bookedSell;
  const v = S.base + (s.group.fandom - t.sellFandom) * S.perFandom + (s.group.opinion - S.opinionRef) * S.perOpinion
    + R.concert.price[p.price].sell - (p.rival ? S.rivalPenalty : 0);
  return clamp(v, S.min, S.max);
}
/** 판매율. 고른 할인 · 초대권이 있으면 더함. */
export function sellThrough(s: GameState, R: Rules, p: ConcertPlan): number {
  const F = R.concert.flop;
  const add = p.rescue === 'discount' ? F.discount.sell : p.rescue === 'invite' ? F.invite.sell : 0;
  return clamp(baseSell(s, R, p) + add, R.concert.sell.min, R.concert.sell.max);
}
export const isFlop = (s: GameState, R: Rules, p: ConcertPlan): boolean => baseSell(s, R, p) < R.concert.result.mid.min;

/** 표가 안 팔릴 때 고를 수 있는 것과 각각의 판매율(안 팔림이 아니면 빈 목록). */
export function flopChoices(s: GameState, R: Rules, p: ConcertPlan): { choice: Rescue; sell: number }[] {
  if (!isFlop(s, R, p)) return [];
  return (['discount', 'invite', 'cancel'] as Rescue[]).map((choice) => ({ choice, sell: sellThrough(s, R, { ...p, rescue: choice }) }));
}
export function chooseRescue(s: GameState, R: Rules, rescue: Rescue): boolean {
  const p = s.concert?.plan;
  if (!p || !isFlop(s, R, p)) return false;
  p.rescue = rescue;
  return true;
}

export function showGoods(s:GameState,R:Rules,p:ConcertPlan){
  const g=rawRules.showOperations.value.goods;
  const seats=T(R,p.tier)!.seats;
  const quantity=Math.floor(seats*g.quantityShare);
  const sold=Math.floor(quantity*baseSell(s,R,p));
  return {quantity,sold,cost:quantity*g.cost,revenue:sold*g.price};
}

/** 결산 계산(바꾸는 것 없음). */
export function settleConcert(s: GameState, R: Rules, p: ConcertPlan): ConcertResult {
  const C = R.concert, t = T(R, p.tier)!;
  const fm = kindMul(R, p.kind);
  const cities = citiesOf(R, p);
  const prep = Math.round(t.prepCost * (fm?.cost ?? 1) * cities);
  const costume = p.costume ? unbilledCost(s, p.costume) : 0; // 값을 이미 낸 의상은 0(중복 차감 없음)
  const cancelled = p.rescue === 'cancel' && isFlop(s, R, p);
  const sell = cancelled ? 0 : sellThrough(s, R, p);
  const resc = p.rescue && p.rescue!=='cancel' && !cancelled ? C.flop[p.rescue as 'discount' | 'invite'] : undefined;
  const seats = t.seats * cities;
  const seatsSold = cancelled ? 0 : Math.round(seats * (p.rescue==='invite'?baseSell(s,R,p):sell));
  const goods=p.goods&&!cancelled?showGoods(s,R,p):undefined;
  const tickets = cancelled || !t.seats ? 0 : Math.round(seatsSold * (t.revenue / t.seats) * (fm?.revenue ?? 1) * C.price[p.price].revenue * (resc?.revenue ?? 1));
  const revenue=tickets+(goods?.revenue??0);
  const base = cancelled ? Math.round(prep * C.flop.cancel.lossShare) : prep;
  const sp = C.costSplit;
  const rent = Math.round(base * sp.rent), production = Math.round(base * sp.production);
  const costCostume = cancelled ? 0 : costume;
  const total = base + costCostume + (goods?.cost??0);
  const cost = { rent, production, labor: base - rent - production, costume: costCostume, total };
  const profit = revenue - total;
  const memberPool = Math.round(Math.max(0, profit) * R.notebook.split.member);
  const shares = stageShares(s, p);
  const memberShares:Record<string,number>={};
  let cumulative=0,paid=0;
  for(const [id,w] of Object.entries(shares)){
    cumulative+=w;
    memberShares[id]=Math.round(memberPool*cumulative)-paid;
    paid+=memberShares[id]!;
  }
  const flop = cancelled || sell < C.result.mid.min;
  const band = sell >= C.result.high.min ? 'high' : sell >= C.result.mid.min ? 'mid' : 'low';
  let fandom = 0;
  let opinion = cancelled ? C.flop.cancel.opinion : C.result[band].opinion;
  if (band === 'high') fandom = t.fandomHigh; else if (band === 'mid') fandom = t.fandomMid;
  fandom = cancelled ? 0 : Math.round(fandom * (fm?.fandom ?? 1) * 10) / 10;
  if (!cancelled && p.rescue === 'invite') opinion += C.flop.invite.opinion;
  if (!cancelled && p.rescue === 'discount') opinion += C.flop.discount.opinion;
  return {
    tier: p.tier, kind: p.kind, day: p.day, price: p.price, cities, ...(p.costume ? { costume: p.costume } : {}), ...(p.rescue ? { rescue: p.rescue } : {}),
    ...(goods?{goods}:{}),sell, seats, seatsSold, revenue, cost, profit, memberPool, memberShares, companyNet: profit - memberPool,
    fandom, opinion, stamina: fm?.stamina ?? C.concertStamina,
    flop, cancelled, goalLine: !cancelled && band === 'high', goodReview: !cancelled && band === 'high',
    delayUntil: flop ? p.day + C.result.low.delayMonths * monthDays(R) : null,
  };
}

/** 결산을 장부에 넣음: 잔고 · 팬덤 · 여론 · 체력 · 기록. 같은 공연(날 · 계단 · 종류)은 한 번만. 넣었으면 true. */
import {noteMoney} from './ledger';
export function applyConcert(s: GameState, R: Rules, p: ConcertPlan, o: ConcertOpts = {}): boolean {
  const c = ensureConcert(s);
  if (c.history.some((h) => h.day === p.day && h.tier === p.tier && h.kind === p.kind)) return false;
  const r = settleConcert(s, R, p);
  if(r.goods){
    noteMoney(s,r.goods.revenue,'공연 굿즈','concert');
    noteMoney(s,-r.goods.cost,'공연 굿즈 제작','concert');
  }
  noteMoney(s,r.revenue-(r.goods?.revenue??0),'공연 매출','concert');
  noteMoney(s,-r.cost.total+(r.goods?.cost??0),'공연 비용','concert');
  noteMoney(s,-r.memberPool,'공연 정산','concert');
  s.company.balance += r.companyNet;
  s.group.fandom = clamp(s.group.fandom + r.fandom);
  s.group.opinion = clamp(s.group.opinion + r.opinion);
  if (!r.cancelled) for (const m of s.members) {
    const encore=p.encore&&p.setlist.find(t=>t.song===p.encore)?.members.includes(m.id);
    if(p.setlist.length&&!p.setlist.some(t=>t.members.includes(m.id)))continue;
    m.state.stamina=clamp(m.state.stamina+r.stamina-(encore?rawRules.showOperations.value.encoreStamina:0));
  }
  // DEC-221 마지막 인사를 맡은 멤버 의욕(가안). 취소된 공연엔 없음
  const last=!r.cancelled&&s.members.find(m=>m.id===p.greet);
  if(last){last.state.motivation=clamp(last.state.motivation+rawRules.showOperations.value.greetMotivation);r.greet=last.id;}
  if (r.costume && !r.cancelled) {
    markBilled(s, r.costume); // 의상값은 결산에서 한 번만
    const onStage = new Set(p.setlist.flatMap((x) => x.members));
    for (const m of s.members) if (onStage.has(m.id)) recordWear(s, R, { day: Math.min(r.day, s.day), member: m.id, costume: r.costume, stage: 'concert' }, o.products ?? []);
  }
  r.program = p.setlist;
  r.viewed=false;
  if(p.encore)r.encore=p.encore;
  c.history.push(r);
  if (c.plan && c.plan.day === p.day && c.plan.tier === p.tier) delete c.plan;
  return true;
}
