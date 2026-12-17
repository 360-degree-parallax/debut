// 평일 자동 진행 결과(09-handoff/weekly-ab.md §2-5): 주간 합계 · 멤버 변화 · 주요 사건을 먼저, 날짜별 근거는 펼쳐 본다.
// 값은 진행 직전 스냅숏(core/week-auto snap)과 지금 상태의 차이, 그리고 그 기간의 업무 결과 카드(s.results)만 쓴다.
import type {GameState} from '../core/model';
import type {RunLog} from '../core/week-auto';
import {R} from '../game';
import {points} from '../core/points';
import {SKILL_LABEL} from '../core/labels';
import {won} from '../core/ledger';
import {Sheet,Button} from './kit';

const STOP:Record<string,string>={
  weekend:'금요일까지 마쳤어요. 주말 일정을 확인해 주세요.',
  choice:'답이 필요한 연락이 있어 잠시 멈췄어요.',event:'진행 중 사건이 생겨 멈췄어요. 답한 뒤 이어 갈 수 있어요.',
  mission:'이번 주 목표를 먼저 골라 주세요.',blocked:'일정을 그대로 진행할 수 없어 멈췄어요. 주간 일정을 확인해 주세요.',
  empty:'빈 날이 있어 멈췄어요.',vigor:'활력이 부족해 다음 날로 넘어가지 못했어요.',limit:'이어서 진행할 수 있어요.',
  unconfirmed:'평일 일정을 먼저 확정해 주세요.',tutorial:'첫 주 안내 중이에요.',
};
export function stopText(stop:string){return STOP[stop]??''}

export function WeekRunSummary({s,log,close}:{s:GameState;log:RunLog;close:()=>void}){
  const days=s.results.filter(c=>c.day>=log.from&&c.day<log.to);
  const rows=s.members.map(m=>{
    const b=log.before.members[m.id];
    if(!b)return null;
    const skills=(Object.keys(SKILL_LABEL) as (keyof typeof SKILL_LABEL)[])
      .map(k=>({k,d:points(m.skills[k],R)-points(b.skills[k]??m.skills[k],R)})).filter(x=>x.d);
    return {m,skills,stamina:Math.round(m.state.stamina-b.stamina)};
  }).filter(Boolean) as {m:GameState['members'][number];skills:{k:keyof typeof SKILL_LABEL;d:number}[];stamina:number}[];
  const money=s.company.balance-log.before.balance;
  const fandom=Math.round((s.group.fandom-log.before.fandom)*10)/10;
  return <Sheet class="wb-run" label="주간 진행 결과" onDismiss={close}>
    <h2>DAY {log.from+1} ~ {log.to} 진행 결과</h2>
    <p>{stopText(log.stop)}</p>
    <ul class="wb-run-total"><li>자금 <b>{won(money,true)}</b></li><li>팬덤 <b>{fandom>0?'+':''}{fandom}</b></li><li>업무 <b>{days.length}건</b></li></ul>
    <ul class="wb-run-members">{rows.map(r=><li key={r.m.id}><b>{r.m.name}</b>
      <span>{r.skills.length?r.skills.map(x=>SKILL_LABEL[x.k]+' '+(x.d>0?'+':'')+x.d).join(' · '):'능력 변화 없음'}</span>
      <small>체력 {r.stamina>0?'+':''}{r.stamina}</small></li>)}</ul>
    <details><summary>날짜별 기록 {days.length}건</summary>
      {days.map(c=><p key={c.id}><small>DAY {c.day+1}</small> {c.title}{c.text?' — '+c.text.split('\n')[0]:''}</p>)}
    </details>
    <Button variant="primary" onClick={close}>확인</Button>
  </Sheet>;
}
