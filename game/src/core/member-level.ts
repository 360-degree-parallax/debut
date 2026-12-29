import { SKILLS, type Member, type GameState } from './model';
import { hashStr, nextRandom } from './rng';

// 밸런스 가안. 기존 인물 ID가 없는 신규 캐릭터의 기본 경력은 숙련(0).
export const careerPercent: Record<string, number> = {
  T01:-5,T02:5,T03:10,T04:0,T05:10,T06:5,T07:-15,T08:15,
  T09:-5,T10:0,T11:10,T12:-10,T13:5,T14:0,T15:10,T16:-5,
  T17:5,T18:-5,T19:5,T20:-10,T21:-10,T22:0,T23:10,T24:-15,
};

export interface Progress {
  level: number;
  xp: number;
  peak: number;
  // 계약으로 받은 가산분은 다음 후보의 기준에 다시 넣지 않는다.
  premium: number;
}
export interface Quote {
  reference: number;
  career: number;
  roll: number;
  fee: number;
  trust: number;
}
const bounded = (n:number) => Math.max(1,Math.min(100,Math.round(n)));
const total = (m:Member) => SKILLS.reduce((s,k)=>s+m.skills[k],0);
export const levelOf = (m:Member) => m.progress?.level ?? 1;
export const initialProgress = (m:Member, level=1, premium=0):Progress =>
  ({level,xp:0,peak:total(m),premium});
export function restoreLevel(m:Member) {
  if (!m?.skills || !m.potential?.ceiling) return;
  const p=m.progress;
  if(p && Number.isInteger(p.level) && p.level>=1 && p.level<=100 &&
    p.xp>=0 && p.xp<100 && Number.isFinite(p.xp) && Number.isFinite(p.peak) &&
    Number.isFinite(p.premium) && p.premium>=0 && p.premium<p.level) return;
  m.practiceTargets ??= {...m.potential.ceiling};
  for (const k of SKILLS) m.potential.ceiling[k]=100;
  m.progress=initialProgress(m,bounded(1+Math.max(0,total(m)-127)/5));
}

export function teamLevel(s:GameState, recruitment=false):number {
  const top=s.members.map(m=>levelOf(m)-(recruitment ? m.progress?.premium ?? 0 : 0))
    .sort((a,b)=>b-a).slice(0,4);
  return top.length ? top.reduce((a,b)=>a+b,0)/top.length : 1;
}
export function catchUp(gap:number) {
  return gap>=20 ? 2 : gap>=15 ? 1.8 : gap>=10 ? 1.5 : gap>=5 ? 1.2 : 1;
}

// 하루 한 번 실제 실력 총합의 최고 기록 증가만 정산. 미리보기와 하락 후 복구는 제외.
export function settleLevels(s:GameState) {
  const ref=teamLevel(s);
  for(const m of s.members) {
    restoreLevel(m);
    const p=m.progress!;
    const now=total(m);
    const earned=Math.max(0,now-p.peak);
    p.peak=Math.max(p.peak,now);
    const xp=Math.round((p.xp+earned*20*catchUp(ref-p.level))*1e6)/1e6;
    p.level=Math.min(100,p.level+Math.floor(xp/100));
    p.xp=p.level===100 ? 0 : xp%100;
  }
}

// 주특기 차이는 보존하되 균등한 성장 예산을 남은 공간에 배분한다.
export function startSkills(m:Member, level:number) {
  const sum=total(m);
  const fraction=sum>=700 ? 0 : Math.min(1,(level-1)*5/(700-sum));
  for(const k of SKILLS) m.skills[k]+=(100-m.skills[k])*fraction;
  m.progress=initialProgress(m,level);
}

/** 기준 레벨과의 비율 → 계약금(원) */
export const feeOf=(ratio:number) => ratio<=0.90 ? 50000 : ratio>=1.15 ? 200000 : ratio>=1.05 ? 150000 : 100000;
export function prepareCandidate(s:GameState, m:Member, seed:number) {
  const reference=teamLevel(s,true);
  const career=careerPercent[m.id] ?? 0;
  const roll=Math.floor(nextRandom(hashStr('level:'+seed+':'+m.id))[0]*11)-5;
  const former=s.formerLevels?.[m.id];
  if(former) {
    m.skills={...former.skills};
    m.progress={...former.progress};
  } else {
    const level=bounded(reference*(100+career+roll)/100);
    startSkills(m,level);
    m.progress!.premium=Math.max(0,level-reference);
  }
  // 초반 반올림(예: Lv.3 → 4)이 계약 등급을 과장하지 않도록 원래 비율 사용
  const ratio=former ? levelOf(m)/reference : Math.min(100/reference,(100+career+roll)/100);
  m.quote={reference,career,roll,fee:feeOf(ratio),
    trust:ratio>=1.15 ? 60 : 0};
}
export function contractBlock(s:GameState,m:Member) {
  const q=m.quote;
  if(q?.trust && s.company.trust<q.trust) return '신임';
  if(q && s.company.balance<q.fee) return '잔고';
  return null;
}
export function rivalLevel(s:GameState, percent=0) {
  return bounded(teamLevel(s)*(100+percent)/100);
}
