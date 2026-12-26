import bank from '../../data/link-daily.json';
import type { GameState } from './model';
import type { ChatThread } from './chat-model';
import { campaign, partOf, workToday } from './link-scenes';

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
const owner = (id: Key) => id.includes('-') ? id.split('-')[0] : original;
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
  const offer = (id: Key) => { if (owner(id)===room && !used(s,id) && !log.some(t=>t.vars.daily===id)) ids.add(id); };
  for (const t of log) {
    const pair = follow[t.vars.daily as Key];
    if (!pair || !t.chosen.includes('daily-0')) continue;
    const [id,delay] = pair;
    const age = s.day - Math.floor((t.lines.at(-1)?.at ?? t.at)/1440);
    if (age>=delay && (delay!==1 || age===1)) offer(id);
  }
  for (const job of workToday(s).filter(x=>partOf(x,room))) {
    if (profile) {
      const id = profile.tasks[job.task];
      if (id==='T03-02' && !['T01','T02','T03','T20'].every(member=>partOf(job,member))) continue;
      if (id) offer(id);
      continue;
    }
    const id = jobs[job.task]?.find(k=>!used(s,k));
    if (id) offer(id);
    if (ids.size>=3) break;
  }
  if (profile) {
    if (profile.tired && m.state.stamina<=30) offer(profile.tired);
    if (profile.quiet && m.state.mental<=40) offer(profile.quiet);
    const pool = profile.everyday;
    for (let i=0; i<pool.length && ids.size<5; i++) offer(pool[(s.day+i)%pool.length]!);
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
  if (rel && rel.rapport>=48 && s.day>=13) offer('last');
  if (rel && rel.chemi>=43) offer('close');
  if (rel && rel.rapport>=52) offer('secret');
  for (const pool of [everyday, questions, spare]) {
    const rotated = pool.slice(s.day%pool.length).concat(pool.slice(0,s.day%pool.length));
    const id = rotated.find(x=>!used(s,x)&&!ids.has(x));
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
export function dailyReplies(t: ChatThread) {
  const row=dailyText(prefix+t.vars.daily);
  return row ? row.options.map(([label],i)=>({id:'daily-'+i,label:label!,line:false})) : [];
}
export function finishDaily(t: ChatThread,choice: string,at: number) {
  const row=dailyText(prefix+t.vars.daily);
  const opt=row && row.options[dailyReplies(t).findIndex(o=>o.id===choice)];
  if(!opt || t.status!=='wait') return false;
  t.lines.push({at,from:'manager',text:opt[0]!});
  for (const text of opt[1]!.split('\n')) t.lines.push({at,from:t.room,text});
  t.chosen.push(choice);
  t.status='done'; t.turn=-1; t.read=true;
  return true;
}
export function dailyPing(s: GameState,at: number) {
  const room = original;
  const ch=s.chat;
  if(!ch || used(s,'joke') || ch.closed[room]!==undefined || !s.members.some(m=>m.id===room)) return false;
  const joke=history(s,room).find(t=>t.vars.daily==='E1' && t.chosen.includes('daily-0'));
  if(!joke || s.day-Math.floor((joke.lines.at(-1)?.at ?? joke.at)/1440)<3 || ch.threads.some(t=>t.room===room && t.status==='wait')) return false;
  const t: ChatThread={id:'life:daily:'+ch.seq++,tpl:'daily:joke',kind:'life',room,members:[room],at,
    lines:[],turn:0,status:'wait',read:false,chosen:[],vars:{}};
  beginDaily(s,t,'joke');
  ch.threads.push(t);
  return true;
}
