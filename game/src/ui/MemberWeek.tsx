import {createContext} from 'preact';
import {useContext} from 'preact/hooks';
import {R} from '../game';
import type {GameState} from '../core/model';
import {participants,type Job,type StudioState} from '../core/studio';
import {BLOCKS,actOf,actFor,blockView} from '../core/week-blocks';
import {dayJobs,bundle,jobName} from '../core/week-grid';
import {practiceRange} from '../core/week-growth';
import {SKILL_LABEL} from '../core/labels';
import {assignmentAt} from '../core/personal-settlement';
import {portraitUrl} from './Face';
import {artOf} from './StudioWeek';
import './member-week.css';

export const WeekPost=createContext<((id:string)=>void)|undefined>(undefined);
const days='월화수목금';

export function MemberWeek({s,w,pick,placed}:{s:GameState;w:StudioState;placed:number;pick:(b:number)=>void}){
  const open=useContext(WeekPost);
  const blocks=BLOCKS.flatMap((b,index)=>{
    const dates=b.days.map(day=>{
      const date=w.week*7+day,past=date<s.day;
      const jobs=past?w.actual?.[day]??[]:dayJobs(w,day);
      const extra=assignmentAt(s,date);
      return {day,past,jobs,extra,index,label:days[day]!};
    });
    const [a,z]=dates;
    return a&&z&&!a.extra&&!z.extra&&!a.jobs.some(j=>j.card)&&a.past===z.past&&JSON.stringify(a.jobs)===JSON.stringify(z.jobs)
      ?[{...a,label:b.label}]:dates;
  });
  return <div class="mw week-tickets">{blocks.map(({index,day,past,jobs,extra,label})=>{
    const mails=jobs.filter(j=>j.card&&s.post?.cases[j.card]?.status==='booked');
    const groups=jobs.flatMap(j=>mails.includes(j)?bundle(j).slice(1):[j]);
    const title=(j:Job)=>actOf(actFor(s,R,j))?.name??jobName(j);
    const activity=groups[0],pic=activity??mails[0];
    const image=pic&&(actOf(actFor(s,R,pic))?.art??artOf(pic));
    const ids=new Set(groups.flatMap(j=>bundle(j).flatMap(x=>participants(s,x))));
    const people=s.members.filter(m=>ids.has(m.id));
    const ranges=activity&&!past?bundle(activity).flatMap(j=>participants(s,j).flatMap(id=>{
      const r=practiceRange(s,j,id,R);
      return r&&r.max>r.now?[{axis:r.axis,lo:r.min-r.now,hi:r.max-r.now}]:[];
    })):[];
    const low=Math.min(...ranges.map(r=>r.lo)),high=Math.max(...ranges.map(r=>r.hi));
    const focus=ranges[0];
    const axis=focus&&ranges.every(r=>r.axis===focus.axis)?SKILL_LABEL[focus.axis]:'개인별';
    const gain=focus?axis+' +'+low+(high===low?'':'~'+high):'';
    const v=blockView(s,w,R,index);
    return <section key={day} class="week-pass">
      <button class="wb-card week-art" data-day={day} data-block={day===BLOCKS[index]!.days[0]?index:undefined} disabled={past||v.fixed} onClick={()=>pick(index)}
        style={image?{backgroundImage:'linear-gradient(#15103140,#140f32d9),url("'+portraitUrl(image)+'")'}:undefined}>
        <b>{label}{past?' · 완료':''}</b>
        <strong>{[...new Set(groups.map(title))].join(' · ')||(past?'종료':v.fixed?'고정 일정':'＋ 일정 추가')}</strong>
      </button>
      <div class="week-cast">{people.map(m=><img key={m.id} alt={m.name} title={m.name} src={portraitUrl('roster/pixel/portrait/'+m.id+'.webp')}/>)}
        {gain&&<span data-gain={placed===index||placed===-2?'yes':undefined}><span>1회 {gain}</span></span>}
      </div>
      {mails.map(j=><button class="mw-post" key={j.card} disabled={!open} onClick={()=>open?.(j.card!)}>
        POST · {s.members.filter(m=>participants(s,j).includes(m.id)).map(m=>m.name.slice(1)).join(' · ')} {jobName(j)} ›
      </button>)}
      {extra&&<small>{extra.name} · {extra.title}</small>}
    </section>;
  })}</div>;
}
