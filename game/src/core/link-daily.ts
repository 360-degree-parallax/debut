import { originalMin } from './original-min';
import later from '../../data/link-daily-later.json';
import bank from '../../data/link-daily.json';
import type { GameState } from './model';
import type { ChatThread } from './chat-model';
import { campaign, partOf, workToday } from './link-scenes';
import { open } from './story-mark';

type Key = keyof typeof bank;
const original = 'T01';
const prefix = 'daily:';
export const dailyKey = (kind: string): Key | undefined => {
  const id = kind.slice(prefix.length);
  return kind.startsWith(prefix) && Object.hasOwn(bank, id) ? id as Key : undefined;
};
export function dailyText(kind: string) {
  const id = dailyKey(kind);
  return id && bank[id];
}
const dayOf = (t: ChatThread) => Math.floor(t.at / 1440);
const history = (s: GameState, room: string) => (s.chat?.threads ?? []).filter(t => t.room === room && !!t.vars.daily);
const used = (s: GameState, id: Key) => s.chat?.life?.used.includes(prefix + id);
function remember(s: GameState, id: Key) {
  const life = s.chat!.life ??= {used: []};
  if (!used(s,id)) life.used.push(prefix + id);
}
const follow: Partial<Record<Key,[Key,number]>> = {
  'T02-08':['T02-09',2], 'T03-08':['T03-09',3], 'T20-08':['T20-09',2],
  D0:['video',1], D1:['demo',4], D2:['tape',1], E0:['song',2], E4:['tea',2],
  E5:['walk',1], song:['sing',3]
};
const schedules: Record<string,number> = {
  train_solo:11, practice_group:12, train_team4:12, train_joint:13, field_shoot:14,
  train_variety:15, rest_out:16, care_dinner:17, rel_meal:17, song_rehearsal:18
};
// 방 안의 원고 번호, 선택 인덱스, 답장 후 최소 경과일, 다음 원고 번호
const continuations = [
  [21,0,2,46],[22,1,2,47],[23,0,2,48],[24,1,2,49],[25,0,2,50],[46,1,2,51],[41,0,2,52]
] as const;
// 원 대화별 [선택 인덱스, 답장 뒤 최소 경과일, 수신 원고]. 승재의 기존 장난만 기한이 없다.
const incoming: Partial<Record<Key, [number, number, Key]>> = {
  'E0': [1, 2, 'T01-58'],
  'E1': [0, 3, 'joke'],
  'E10': [1, 1, 'T01-64'],
  'E12': [1, 1, 'T01-65'],
  'E13': [0, 3, 'T01-66'],
  'E14': [0, 2, 'T01-67'],
  'E2': [1, 1, 'T01-59'],
  'E3': [0, 2, 'T01-60'],
  'E6': [1, 2, 'T01-61'],
  'E7': [1, 3, 'T01-62'],
  'E9': [1, 1, 'T01-63'],
  'P0': [1, 2, 'T01-68'],
  'P3': [0, 1, 'T01-69'],
  'P6': [0, 2, 'T01-70'],
  'P9': [1, 1, 'T01-71'],
  'T02-21': [1, 1, 'T02-53'],
  'T02-22': [0, 2, 'T02-54'],
  'T02-26': [1, 1, 'T02-55'],
  'T02-27': [0, 1, 'T02-56'],
  'T02-28': [1, 2, 'T02-58'],
  'T02-29': [0, 3, 'T02-59'],
  'T02-30': [1, 1, 'T02-60'],
  'T02-31': [0, 3, 'T02-61'],
  'T02-32': [0, 1, 'T02-62'],
  'T02-33': [1, 2, 'T02-63'],
  'T02-34': [0, 1, 'T02-64'],
  'T02-35': [1, 2, 'T02-65'],
  'T02-36': [0, 2, 'T02-66'],
  'T02-37': [0, 1, 'T02-67'],
  'T02-42': [1, 2, 'T02-57'],
  'T03-21': [1, 1, 'T03-53'],
  'T03-22': [0, 2, 'T03-54'],
  'T03-26': [1, 1, 'T03-55'],
  'T03-27': [0, 1, 'T03-56'],
  'T03-28': [0, 2, 'T03-58'],
  'T03-29': [1, 2, 'T03-59'],
  'T03-30': [1, 1, 'T03-60'],
  'T03-31': [1, 1, 'T03-61'],
  'T03-32': [0, 2, 'T03-62'],
  'T03-33': [1, 3, 'T03-63'],
  'T03-34': [1, 1, 'T03-64'],
  'T03-35': [1, 2, 'T03-65'],
  'T03-36': [0, 3, 'T03-66'],
  'T03-37': [1, 1, 'T03-67'],
  'T03-42': [1, 2, 'T03-57'],
  'T20-21': [1, 1, 'T20-53'],
  'T20-22': [0, 2, 'T20-54'],
  'T20-26': [1, 1, 'T20-55'],
  'T20-27': [0, 1, 'T20-56'],
  'T20-28': [1, 1, 'T20-58'],
  'T20-29': [1, 2, 'T20-59'],
  'T20-30': [0, 1, 'T20-60'],
  'T20-31': [0, 2, 'T20-61'],
  'T20-32': [1, 1, 'T20-62'],
  'T20-33': [0, 2, 'T20-63'],
  'T20-34': [1, 1, 'T20-64'],
  'T20-35': [0, 1, 'T20-65'],
  'T20-36': [0, 2, 'T20-66'],
  'T20-37': [0, 2, 'T20-67'],
  'T20-42': [1, 2, 'T20-57'],
};
const elapsed = (s: GameState,t: ChatThread) => s.day - Math.floor((t.lines.at(-1)?.at ?? t.at)/1440);
const numbered = (room:string,n:number) => dailyKey(prefix+room+'-'+n);
const jobs: Record<string,Key[]> = {
  practice_group:['D0','D2'], train_team4:['D0','D2'], train_joint:['D0','D2'],
  train_solo:['D1','D5'], train_open:['D8'], train_drill:['D8'],
  field_shoot:['D3','D4','D10'], train_variety:['D4'], song_rehearsal:['D7','D12'],
  act_live:['D13'], rest_out:['D6','E6'], rest_dorm:['D6','E6'], care_dinner:['snack'], rel_meal:['snack']
};
const profiles = {
  T02: {
    tasks: {practice_group:'T02-01', train_joint:'T02-01', train_team4:'T02-01', field_shoot:'T02-02', rest_dorm:'T02-03'},
    everyday: ['T02-04','T02-05','T02-06','T02-07','T02-08'], tired: 'T02-10'
  },
  T03: {
    tasks: {field_shoot:'T03-01', train_team4:'T03-02', rest_out:'T03-03'},
    everyday: ['T03-04','T03-05','T03-06','T03-07','T03-08'], quiet: 'T03-10'
  },
  T20: {
    tasks: {train_solo:'T20-01', train_variety:'T20-02', rest_dorm:'T20-03'},
    everyday: ['T20-04','T20-05','T20-06','T20-07','T20-08'], quiet: 'T20-10'
  }
} satisfies Record<string, Profile>;
type Profile = {tasks: Partial<Record<string,Key>>; everyday: Key[]; tired?: Key; quiet?: Key};
// 승재의 기존 키는 그대로 두고 새 원고에만 방 이름을 붙인다.
const owner = (id: Key) => id.includes('-') ? id.split('-')[0]! : original;
const everyday: Key[] = ['E0','E14','E2','E3','E4','E5','E6','E7','E8','E9','E10','E11','E12','E13'];
const questions: Key[] = ['P0','P1','P2','P3','P4','P5','P6','P7','P8','P9','P10','P11','P12','P13'];
const spare: Key[] = ['D7','D9','D11','D12','D13'];
const choice = (id: Key) => ({id:prefix+id,label:bank[id].open,hint:bank[id].tag,skill:'',disabled:false});
export function dailyChoices(s: GameState, to: string) {
  const room = to;
  const profile: Profile | undefined = Object.hasOwn(profiles,to) ? profiles[to as keyof typeof profiles] : undefined;
  const m = s.members.find(x=>x.id===room);
  if ((!profile && to!==original) || !campaign(s) || !m || !s.chat || s.chat.closed[to]!==undefined) return [];
  const log = history(s,room);
  const snapshot = log.find(t=>dayOf(t)===s.day && t.vars.offered)?.vars.offered;
  if(snapshot) return snapshot.split(',').flatMap(kind=>{
    const id=dailyKey(kind);
    return id && owner(id)===room && !used(s,id) && !log.some(t=>t.vars.daily===id) ? [choice(id)] : [];
  });
  const ids = new Set<Key>();
  const free = (id: Key) => !used(s,id) && open(s,'DAILY/'+id);
  const offer = (id: Key) => { if (owner(id)===room && free(id) && !log.some(t=>t.vars.daily===id)) ids.add(id); };
  const add = (n:number) => {
    const id=numbered(room,n);
    if(id) offer(id);
  };
  for (const t of log) {
    if (profile) for (const [source,index,delay,target] of continuations) {
      if (t.vars.daily===numbered(room,source) && t.chosen.includes('daily-'+index) && elapsed(s,t)>=delay) add(target);
    }
    const pair = follow[t.vars.daily as Key];
    if (!pair || !t.chosen.includes('daily-0')) continue;
    const [id,delay] = pair;
    const age = elapsed(s,t);
    if (age>=delay && (delay!==1 || age===1)) offer(id);
  }
  for (const job of workToday(s).filter(x=>partOf(x,room))) {
    if (profile) {
      const id = profile.tasks[job.task];
      const eligible=id && (id!=='T03-02' || ['T01','T02','T03','T20'].every(member=>partOf(job,member)));
      if (eligible && free(id)) offer(id);
      else if (schedules[job.task]) add(schedules[job.task]!);
      continue;
    }
    const id = jobs[job.task]?.find(free);
    if (id) offer(id);
    if (ids.size>=3) break;
  }
  if (profile) {
    if (profile.tired && m.state.stamina<=30) offer(profile.tired);
    if (profile.quiet && m.state.mental<=40) offer(profile.quiet);
    if (m.state.stamina<=30 && (!profile.tired || used(s,profile.tired))) add(19);
    if (m.state.mental<=40 && (!profile.quiet || used(s,profile.quiet))) add(20);
    const rel=s.rel.mgr[room];
    if (rel) {
      const before=ids.size;
      for(let i=0;i<5 && ids.size===before;i++) {
        const id=numbered(room,41+(s.day+i)%5);
        if (!id) continue;
        const ev='DAILY/'+id;
        if (rel.rapport>=originalMin(s,ev,room,'rapport',48) || rel.chemi>=originalMin(s,ev,room,'chemi',43)) offer(id);
      }
    }
    // 기존 일상 첫 후보의 5일 주기를 보존한다. 신규 일상은 하루 세 칸 이동한다.
    if(ids.size<5) offer(profile.everyday[s.day%5]!);
    const offset=room==='T02'?0:room==='T03'?7:14;
    for(let i=0;i<20 && ids.size<5;i++) add(21+(s.day*3+offset+i)%20);
    for(let i=1;i<5 && ids.size<5;i++) offer(profile.everyday[(s.day+i)%5]!);
    return [...ids].slice(0,5).map(choice);
  }
  if (m.state.stamina<=30) offer('check');
  if (m.state.mental<=40) offer('quiet');
  const first = !s.chat.life?.used.some(kind=>{
    const id = dailyKey(kind);
    return id && owner(id)===original;
  });
  if (first && ids.size<=3) { offer('E0'); offer('E1'); }
  const rel = s.rel.mgr[to];
  if (rel && rel.rapport>=originalMin(s,'DAILY/last',to,'rapport',48) && s.day>=13) offer('last');
  if (rel && rel.chemi>=originalMin(s,'DAILY/close',to,'chemi',43)) offer('close');
  if (rel && rel.rapport>=originalMin(s,'DAILY/secret',to,'rapport',52)) offer('secret');
  for (const pool of [everyday, questions, spare]) {
    const rotated = pool.slice(s.day%pool.length).concat(pool.slice(0,s.day%pool.length));
    const id = rotated.find(x=>free(x)&&!ids.has(x));
    if (id) offer(id);
    if (ids.size>=4) break;
  }
  if (s.day%4===0) offer('E1');
  return [...ids].slice(0,5).map(choice);
}
export function beginDaily(s: GameState,t: ChatThread,id: Key) {
  const room = t.room;
  if(t.kind==='first' && !history(s,room).some(x=>dayOf(x)===s.day && x.vars.offered)) {
    t.vars.offered=dailyChoices(s,room).map(x=>x.id).join(',');
  }
  remember(s,id);
  t.vars.daily=id;
  t.status='wait';
  t.turn=0;
  for (const text of bank[id].answer.split('\n')) t.lines.push({at:t.at,from:room,text});
}
type Later = {again:string; options:string[][]; end:string; seenEnd?:string};
function laterText(t: ChatThread): Later|undefined {
  const id=t.vars.daily;
  return id && Object.hasOwn(later,id) ? later[id as keyof typeof later] : undefined;
}
function answers(t: ChatThread) {
  return t.vars.again ? laterText(t)?.options : dailyText(prefix+t.vars.daily)?.options;
}
export function dailyReplies(t: ChatThread) {
  if(t.status!=='wait') return [];
  const key=t.vars.again?'again-':'daily-';
  return answers(t)?.map(([label],i)=>({id:key+i,label:label!,line:false})) ?? [];
}
export function finishDaily(t: ChatThread,choice: string,at: number) {
  const opt=answers(t)?.[dailyReplies(t).findIndex(o=>o.id===choice)];
  if(!opt || t.status!=='wait') return false;
  t.lines.push({at,from:'manager',text:opt[0]!});
  for (const text of opt[1]!.split('\n')) t.lines.push({at,from:t.room,text});
  t.chosen.push(choice);
  t.status='done'; t.turn=-1; t.read=true;
  return true;
}
// 매니저가 먼저 건넨 말에서 이어진 수신만 해당한다. 기존 저장본도 같은 기준으로 판별한다.
export const isDailyPing = (t: ChatThread) => t.kind==='life' && !!t.vars.daily && t.tpl===prefix+t.vars.daily;
// 날짜가 바뀔 때만 진행한다. 원래 질문과 새 답장을 함께 보존하되 전날의 선택은 받지 않는다.
export function settleDaily(s:GameState,t:ChatThread,at:number) {
  if(t.status!=='wait' || dayOf(t)>=s.day || !t.vars.daily) return;
  const age=s.day-dayOf(t);
  const row=isDailyPing(t)?laterText(t):undefined;
  if(row && age===1 && t.vars.again) return;
  const open=s.chat?.closed[t.room]===undefined && s.members.some(m=>m.id===t.room);
  if(row && open && age<=2){
    const text=age===1 ? row.again : t.vars.again && t.read ? (row.seenEnd??row.end) : row.end;
    for(const line of text.split('\n')) t.lines.push({from:t.room,text:line,at});
    t.read=false;
    if(age===1){t.vars.again='1';return;}
  }
  // 매니저가 먼저 물어본 대화는 마지막 답에서 끝난다. 답장을 골랐다고 간주하지 않는다.
  t.status='done';
  t.turn=-1;
}

export function recentDailyPing(t:ChatThread,at:number) {
  return isDailyPing(t) && (t.status==='wait' || at-(t.lines.at(-1)?.at??t.at)<60);
}
export function dailyPing(s: GameState,at: number,tail:(room:string)=>number=()=>at) {
  const ch=s.chat;
  // 일반 생활 연락과 별도로 네 방 합산 하루 한 번. 답장을 마쳐도 당일에는 추가 발송하지 않는다.
  if(!ch) return false;
  const pending=new Set<Key>();
  for(const saved of ch.life?.deferredDaily??[]){
    const id=dailyKey(prefix+saved);
    if(id && bank[id].tag==='선연락' && !used(s,id)) pending.add(id);
  }
  for (const source of ch.threads) {
    const {room}=source;
    if(!source.vars.daily || ch.closed[room]!==undefined || !s.members.some(m=>m.id===room)) continue;
    const age=elapsed(s,source);
    const rule=incoming[source.vars.daily as Key];
    if(!rule) continue;
    const [index,delay,id]=rule;
    if(owner(id)!==room || !source.chosen.includes('daily-'+index) || age<delay || (id!=='joke' && age>7)) continue;
    if(!used(s,id)) pending.add(id);
  }
  if(!pending.size) return false;
  const life=ch.life??={used:[]};
  life.deferredDaily=[...pending];
  if(ch.threads.some(t=>isDailyPing(t) && dayOf(t)===s.day)) return false;
  for(const id of pending){
    const room=owner(id);
    if(ch.closed[room]!==undefined || !s.members.some(m=>m.id===room) || !open(s,'DAILY/'+id)) continue;
    if(ch.threads.some(t=>t.room===room && (
      t.status==='wait' || (t.id==='weekly-vocal:T01' && !t.chosen.length && Number(t.vars.day)>=s.day) ||
      recentDailyPing(t,at) || (t.id==='weekly-vocal:T01' && at-(t.lines.at(-1)?.at??t.at)<60)
    ))) continue;
    if(s.inbox.some(m=>m.channel==='dm' && m.from===room && m.incident &&
      s.incidents.some(i=>i.uid===m.incident && i.status==='open'))) continue;
    const t: ChatThread={id:'life:daily:'+ch.seq++,tpl:prefix+id,kind:'life',room,members:[room],at:Math.max(at,tail(room)),
      lines:[],turn:0,status:'wait',read:false,chosen:[],vars:{}};
    beginDaily(s,t,id);
    life.deferredDaily=life.deferredDaily.filter(x=>x!==id);
    ch.threads.push(t);
    return true;
  }
  return false;
}
