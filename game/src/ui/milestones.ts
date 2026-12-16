import type { Rules } from "../core/config";
import { ACT_DATA, fansOf, type AwardResult } from '../core/activity';
import { LIFE_TEXT } from '../core/life';
import type { GameState, MonthReport } from '../core/model';
import { firstPaid } from '../core/personal-settlement';
import { depositArt } from './StoryArt';

const threshold = 10_000;
const fanStamp = 'moment:fans:10000';

export function fanTotal(s:GameState, rules:Rules) {
  if (!s.activity) return 0;
  const {core, light} = fansOf(s.activity,s,rules);
  return core + light;
}

// 저장 교체 직후에는 기준선만 갱신한다. 이미 넘긴 옛 저장도 재돌파 때 알리지 않는다.
export function fanNotice(s:GameState, before:number, total:number) {
  if (Math.max(before,total)<threshold || s.processed.includes(fanStamp)) return false;
  s.processed.push(fanStamp);
  return before<threshold && total>=threshold;
}

export function rookieWin(list:AwardResult[]) {
  const prize = LIFE_TEXT.awards.kinds[0]!;
  const festival = ACT_DATA.awards.find(a=>a.id==='v_awards');
  const win = list.find(a=>!a.seen && a.award===festival?.name &&
    (a.prizes ?? [a.prize]).includes(prize));
  return win && {award:win.award,prize};
}

export function firstDepositScene(s:GameState, rep:MonthReport) {
  const rows = rep.sheets;
  if (!rows?.length || rows.some(r=>!r.done)) return;
  const fresh = rows.filter(r=>r.paid>0 && firstPaid(s,rep,r.member));
  if (!fresh.length) return;
  const message = s.inbox.find(m=>m.id==='m'+rep.month+':settle:team' && m.channel==='group')?.text;
  const cast = (message ? rows : fresh).map(r=>r.member).sort().map(id=>({
    dm:message ? undefined : s.inbox.find(m=>m.id===`m${rep.month}:settle:${id}:dm` && m.channel==='dm')?.text,
    id, name:s.members.find(m=>m.id===id)?.name ?? id, src:depositArt(id,'paid'),
  }));
  return {cast,message};
}
