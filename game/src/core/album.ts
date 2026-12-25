// 금요일에 남기는 사진과 월말 평가 마지막 장면(DEC-343, #369 · 09-handoff/seen-moments-v2/C-stage.md). 글은 data/seen-moments.json의 shots.
// 실제로 끝난 연습 · 촬영에서 매니저가 본 것만 사진이 된다. 식사 · 면담 · 병원 · 중재 · 사무실은 후보에도 오르지 않는다.
// 실력 · 관계 · 평가 점수를 바꾸지 않는다. 난수 · 화면을 쓰지 않는다.
import {render} from '../text/josa';
import {freshSeen,nameVars,SEEN,SHOOT,TEAM,TEAMWORK,weekOf,type AlbumPhoto} from './seen';
import type {Rules} from './config';
import type {GameState} from './model';
import type {Visit} from './morning-detail';
export type {AlbumPhoto} from './seen';

/** 첫 주 단체 사진을 찍은 날(금요일) */
export const FIRST_DAY=4;
const onTeam=(s:GameState,p:AlbumPhoto)=>[...p.ids,...(p.who?[p.who]:[])].every(id=>s.members.some(m=>m.id===id));
const samePhoto=(a:AlbumPhoto,b:AlbumPhoto)=>a.key===b.key&&a.who===b.who&&[...a.ids].sort().join()===[...b.ids].sort().join();

/** 이번 주에 직접 본 장면들(날짜순, 하루에 한 장이라 최대 다섯). 같은 행동 · 같은 사람은 가장 최근 한 장.
 *  오전 · 오후에 다른 곳을 다녀온 날은 이야기가 있던 장면, 없으면 덜 찍힌 사람, 그래도 같으면 나중 것(DEC-338) */
export function weekShots(s:GameState,R:Rules):AlbumPhoto[]{
  const week=weekOf(s.day),out:AlbumPhoto[]=[];
  if(week<1||week>=R.weekDaily.visitWeeks||s.company.debutDay!=null||!TEAM.every(id=>s.members.some(m=>m.id===id)))return out;
  // 한 사람 사진은 지금까지 덜 찍힌 사람부터(그때 곁에서 본 사람 가운데)
  const count=(id?:string)=>id?[...(s.seen?.album??[]),...out].filter(p=>p.who===id||p.with===id).length:0;
  const one=(ids:string[])=>[...ids].sort((a,b)=>count(a)-count(b)||ids.indexOf(a)-ids.indexOf(b))[0]!;
  const shot=(v:Visit):AlbumPhoto|undefined=>{
    if(v.place!=='practice'&&v.place!=='field')return undefined;
    if(TEAM.every(id=>v.ids.includes(id))&&TEAMWORK.has(v.task))return {day:v.day,key:'team',ids:[...v.ids]};
    if(!SHOOT.has(v.task)&&v.place!=='practice')return undefined;
    const who=one(v.who??v.ids);
    return {day:v.day,key:SHOOT.has(v.task)?'shoot':'solo',who,ids:[who]};
  };
  const visits=(s.visits??[]).filter(v=>v.done&&weekOf(v.day)===week&&v.day%7<=4&&v.ids.length);
  for(const day of [...new Set(visits.map(v=>v.day))].sort((a,b)=>a-b)){
    const list=visits.filter(v=>v.day===day),seen=s.seen?.shots.find(x=>x.day===day);
    if(seen&&list.some(v=>v.place==='practice'||v.place==='field')){
      out.push({day,key:seen.key,who:seen.member,...(seen.with?{with:seen.with}:{}),ids:[...seen.ids]});continue;
    }
    const best=list.sort((a,b)=>Number(a.half==='pm')-Number(b.half==='pm')).map(shot).filter((p):p is AlbumPhoto=>!!p).reduce<AlbumPhoto|undefined>((a,b)=>!a||count(b.who)<=count(a.who)?b:a,undefined);
    if(best)out.push(best);
  }
  return out.filter((p,i)=>onTeam(s,p)&&!out.some((q,j)=>j>i&&samePhoto(p,q)));
}
/** 처음 골라 두는 사진: 직접 본 장면이 있으면 그중 가장 최근, 없으면 가장 최근 */
export const defaultShot=(list:AlbumPhoto[]):number=>([...list].reverse().find(p=>p.key.includes('.'))??list.at(-1))?.day??-1;

/** 이번 주 사진 한 장을 남긴다. 다른 주의 사진은 건드리지 않는다 */
export function keepShot(s:GameState,p:AlbumPhoto):void{
  const z=(s.seen??=freshSeen());
  z.album=[...(z.album??[]).filter(x=>weekOf(x.day)!==weekOf(p.day)),p].sort((a,b)=>a.day-b.day);
}
/** 월말에 쓸 수 있는 사진(최대 넷, 날짜순). 팀을 떠난 사람이 찍힌 사진은 뺀다 */
export function photos(s:GameState):AlbumPhoto[]{
  const first:AlbumPhoto[]=s.lights?.claimed?[{day:FIRST_DAY,key:'first',ids:[...TEAM]}]:[];
  return [...first,...(s.seen?.album??[])].filter(p=>onTeam(s,p));
}
/** 사진이 없을 때의 마지막 장면 */
export const defaultCut=(s:GameState):AlbumPhoto=>({day:-1,key:'default',ids:s.members.map(m=>m.id)});

const GROUP=new Set(['first','team','default']);
/** 넷의 사진(누구 한 사람 것으로 세지 않음) */
export const isGroup=(p:AlbumPhoto)=>GROUP.has(p.key);
/** 넷이 다 나오는 사진 */
export const showsFour=(p:AlbumPhoto)=>isGroup(p)||p.key.startsWith('t03.');
/** 개인 · 짝 사진에 담긴 사람 */
const PAIR=new Set(['t20.look','t01.cut','t02.timer']);
export const peopleIn=(p:AlbumPhoto):string[]=>isGroup(p)?[]:[p.who!,...(PAIR.has(p.key)&&p.with?[p.with]:[])];

const vars=(s:GameState,p:AlbumPhoto)=>({...nameVars(s,p.with??''),이름:s.members.find(m=>m.id===p.who)?.name??''});
export const shotName=(s:GameState,p:AlbumPhoto):string=>{const t=SEEN.shots[p.key]!.name;return render(t,vars(s,p))??t};
export const shotCut=(s:GameState,p:AlbumPhoto):string=>{const t=SEEN.shots[p.key]!.cut;return render(t,vars(s,p))??t};
export const shotDay=(p:AlbumPhoto):string=>`${weekOf(p.day)+1}주차 ${'월화수목금토일'[p.day%7]}요일`;
