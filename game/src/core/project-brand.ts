import rules from '../../config/rules.json';
import type { GameState } from './model';

const { brand, publicWeight } = rules.notebook.personalSettlement.value.casting;
const offerKey = (month:number, id:string) => `brand:offer:${month}:${id}:`;
const signKey = (month:number, id:string) => `brand:signed:${month}:${id}`;

// 월말 제안 월을 기준으로 잡는다. 촬영과 독점은 이듬달부터 시작한다.
export function brandOffer(s:GameState, month:number, id:string) {
  const key = offerKey(month,id);
  const row = s.processed.find(k=>k.startsWith(key));
  if (!row) return;
  const [term,amount,kind] = row.slice(key.length).split(':');
  return { months:Number(term), fee:Number(amount), renewal:kind==='renew',
    end:month+Number(term), signed:s.processed.includes(signKey(month,id)) };
}

export function activeBrand(s:GameState, month:number, id:string) {
  for (const key of s.processed) {
    if (!key.startsWith('brand:signed:') || !key.endsWith(':'+id)) continue;
    const issue = Number(key.split(':')[2]);
    if (issue >= month) continue;
    const deal = brandOffer(s,issue,id);
    if (deal && deal.end >= month) return deal;
  }
}

function brandValue(s:GameState, id:string) {
  const weight = publicWeight.advert;
  const appeal = (s.activity?.pub[id]??0)*weight + (s.activity?.core[id]??0)*(1-weight);
  const allure = s.members.find(m=>m.id===id)?.skills.allure ?? 0;
  return allure + (appeal-allure)*brand.appealWeight;
}

export function renewalCandidate(s:GameState, month:number) {
  return s.members.filter(m=>activeBrand(s,month,m.id)?.end===month && brandValue(s,m.id)>=brand.renewAt)
    .sort((a,b)=>brandValue(s,b.id)-brandValue(s,a.id))[0]?.id;
}

export function issueBrand(s:GameState, month:number, id:string, single:number) {
  if (activeBrand(s,month+1,id) || brandOffer(s,month,id)) return;
  const value = brandValue(s,id);
  const renew = activeBrand(s,month,id)?.end===month && value>=brand.renewAt;
  const tier = brand.tiers.find(t=>value>=t.at) ?? (renew ? brand.tiers.at(-1) : undefined);
  if (!tier) return;
  const fee = Math.round(single*tier.multiple*(renew ? 1+brand.renewBonus : 1));
  s.processed.push(offerKey(month,id)+[tier.months,fee,renew?'renew':'new'].join(':'));
}

export function signBrand(s:GameState, month:number, id:string) {
  s.processed.push(signKey(month,id));
}
