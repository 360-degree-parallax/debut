import type {Rules} from './config';
import type {GameState} from './model';

/** 고정 4인 신생 회사만 운영비를 낮춘다. 기존 공개 모집 저장과 승급 이후는 체급표를 따른다. */
export function dailyCosts(company: Pick<GameState,'company'|'opening'>|string,R:Rules):Record<string,number>{
  const tier=typeof company==='string'?company:company.company.tier;
  if(typeof company!=='string'&&company.opening?.flow==='fixed4'&&tier==='신생')return R.notebook.fixed4Startup;
  return R.notebook.fixedCostPerDay[tier]??{};
}
