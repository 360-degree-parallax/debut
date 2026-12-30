import {reaction} from './recovery';
import settings from '../../config/recovery.json';
import type {GameState,Member} from './model';
import type {Rules} from './config';
import type {TaskResult} from './tasks';

const stateName = {
  quiet:'라이브 부담 · 자체 콘텐츠부터',
  practice:'재도전 준비 · 숏폼 촬영 선호',
  talk:'답변 불안 · 면담 희망',
  ready:'준비 완료 · 라이브 재도전',
  overcome:'라이브 불안 극복'
};
export function currentBroadcast(m:Member,day:number) {
  const b=m.broadcast;
  return b && day<=b.until ? b : undefined;
}
export function broadcastStatus(m:Member,day:number) {
  const b=currentBroadcast(m,day);
  return b ? stateName[b.phase] : '';
}

// 단위는 기존 언론 스킬 한 등급. 여러 명이 함께 준비해도 팀 효과는 한 번만.
export function broadcastEffect(s:GameState,id:string,approach:string,R:Rules) {
  const m=s.members.find(x=>x.id===id);
  const phase=m && currentBroadcast(m,s.day)?.phase;
  const step=R.judge.perLevel;
  if(s.opening && s.opening.flow!=='fixed4')return {team:0,personal:0};
  const team=approach==='live' && (s.broadcastPrepUntil??-1)>=s.day;
  const prepared=phase==='ready'||phase==='overcome';
  const personal=!phase?0:approach==='live' ? (prepared?step:-step) :
    approach==='letter' && phase==='quiet'?step:0;
  return {personal,team:team ? step : 0};
}

export function afterBroadcast(s:GameState,r:TaskResult,R:Rules) {
  const {task,approach,members}=r.meeting?{task:'care_talk',approach:'listen',members:[r.meeting]}:r.order;
  const good=r.roll.grade==='great'||r.roll.grade==='success';
  const lines:string[]=[];
  const follow=r.order.card && s.followups?.list.find(f=>f.card===r.order.card);
  for(const m of s.members){
    const response=!!follow && follow.sourceEventId===m.broadcast?.source;
    if(!members.includes(m.id) && !response) continue;
    const b=currentBroadcast(m,s.day);
    const until=s.day+settings.days;
    if(task==='pr_fan' && approach==='live' && r.roll.grade==='botch'){
      m.broadcast={source:r.event.id,until,phase:reaction(m)};
    }else if(b && b.phase!=='overcome' && good){
      const preferred=(task==='care_talk' && b.phase==='talk') ||
        (task==='train_variety' && approach==='camera' && b.phase==='practice') ||
        (task==='pr_fan' && approach==='letter' && b.phase==='quiet');
      if(task==='pr_fan' && approach==='live'){
        m.broadcast={...b,until,phase:'overcome'};
      }else if(b.phase!=='ready' && (preferred || response)){
        m.broadcast={...b,until,phase:'ready'};
        s.broadcastPrepUntil=until;
      }else continue;
    }else continue;
    lines.push(m.name+' · '+broadcastStatus(m,s.day)+' (DAY '+(until+1)+'까지)');
    if(m.broadcast.phase==='ready') lines.push('팀 합동 준비로 라이브 성공률 +'+R.judge.perLevel+'%p · 중복 없음');
  }
  return lines;
}
