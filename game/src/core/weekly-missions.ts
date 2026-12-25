// 주간 목표 추첨 및 완료 판정. 편성 엔진에서 검증한 목표 ID만 받는다. 게임 RNG와 보상은 건드리지 않는다.
import data from '../../data/weekly-missions.json';
import {hashStr, Rng} from './rng';
import {weeklyProgress, type StudioState} from './studio';

export const missions = data;
export type Mission = typeof missions[number];

/** 「근교 여행」 업무(week-blocks.ts trip) */
export const TRIP = 'rest_out';
/** 둘이 연습(DEC-210)도 「둘의 합」으로 센다(DEC-338). 듀엣 영상은 아님 */
export const pairWork=(r:StudioState['receipts'][number])=>!!r.duo&&!r.duo.video;
export function reached(m: Mission, w: StudioState):boolean {
  const receipts = w.receipts.filter(r => Math.floor(r.day / 7) === w.week);
  // 월요일 카드의 「단체 휴가」는 넷이 다녀온 여행으로 센다(DEC-338). 카드가 없는 주(옛 저장)의 「회복」은 지금처럼 숙소에서 쉰 이틀
  if (m.id === 'rest' && w.mission?.cards) return receipts.some(r => r.task === TRIP);
  if (m.legacy !== undefined) {
    // 기존 판정은 goal, receipts, groupOnly만 참조한다.
    return weeklyProgress({...w, mission:undefined, receipts, goal: m.legacy}).reached;
  }
  // 수첩 「반응 살피기」에서 원문을 읽으면 달성(DEC-338). 옛 저장의 모니터링 기록도 그대로 센다
  if (m.id === 'monitor' && w.watched !== undefined && Math.floor(w.watched / 7) === w.week) return true;
  const rows = receipts.filter(r => m.id === 'joint' && pairWork(r) || r.task === m.task && (!m.approach || r.approach === m.approach));
  if (m.distinct === 'days') return new Set(rows.map(r => r.day)).size >= 2;
  if (m.distinct === 'members') return new Set(rows.flatMap(r => r.members)).size >= 2;
  return rows.length > 0;
}

type Draw = {
  seed: number;
  week: number; // StudioState와 같은 0 기반
  feasible: ReadonlySet<string>; // 단계, 해금, 제안, 예산, 서로 다른 날과 참여자까지 확인한 목록
  previous?: readonly string[];
  tired?: boolean;
  cashShort?: boolean;
  /** DEC-237: 1주차에도 목표. 이야기가 붙은 2주차 네 목표와 데뷔 준비는 뺌 */
  first?: boolean;
};
export type Slate = {seed:number; week:number; ids:string[]};

function take<T>(rng:Rng, pool:T[], weight:(item:T)=>number) {
  const sum = pool.reduce((v,x)=>v + weight(x),0);
  let n = rng.next() * sum;
  return pool.splice(pool.findIndex(x => (n -= weight(x)) < 0),1)[0]!;
}

export function drawMissions(input: Draw, saved?: Slate): Slate {
  const {seed,week,feasible,previous=[]} = input;
  if (saved && saved.seed === seed && saved.week === week) return saved;
  const fixed = missions.filter(m=>m.legacy !== undefined);
  if (week === 1 || week < 1 && !input.first) return {seed,week,ids:week === 1 ? fixed.map(m=>m.id) : []};

  const rng = new Rng(hashStr('missions/'+seed+'/'+week));
  const pool = missions.filter(m=>feasible.has(m.id) && (week > 0 || m.legacy === undefined && m.category !== '데뷔 준비'));
  const categories = [...new Set(pool.map(m=>m.category))];
  const ids:string[] = [];
  const urgent = (m:Mission) => (input.tired && m.id === 'rest') ||
    (input.cashShort && ['fee','ad','meeting','big-ad','overseas'].includes(m.id));
  const weight = (m:Mission) => (urgent(m)?3:1) * (previous.includes(m.id)?0.5:1);
  const pick = (options:Mission[]) => {
    const m = take(rng,options,weight);
    ids.push(m.id);
    pool.splice(pool.indexOf(m),1);
  };
  while (categories.length && ids.length < 4) {
    const category = take(rng,categories,c=>pool.some(m=>m.category===c && urgent(m))?2:1);
    pick(pool.filter(m=>m.category===category));
  }
  while (pool.length && ids.length < 4) pick(pool.slice());
  return {seed,week,ids};
}

export type StoryCandidate = {
  id:string; lead:string; eligible:boolean; followUp?:boolean; toneWeight?:number;
};
// 날짜·약속·강제 사건을 먼저 처리한 뒤 남은 한 자리만 추첨한다.
export function drawStory(key:string, events:StoryCandidate[], seen:ReadonlySet<string>,
  appearances:ReadonlyMap<string,number>, lastLead?:string) {
  const unique = new Map(events.filter(e=>e.eligible && !seen.has(e.id)).map(e=>[e.id,e]));
  const pool = [...unique.values()].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  if (!pool.length) return;
  const follow = pool.filter(e=>e.followUp);
  return take(new Rng(hashStr('story/'+key)),follow.length?follow:pool,
    e=>(e.toneWeight??1)*(e.lead===lastLead?0.5:1)/(1+(appearances.get(e.lead)??0)));
}
