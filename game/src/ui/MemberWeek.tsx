import {points} from '../core/points';
import {useState} from 'preact/hooks';
import {weekday,calOf} from '../core/calendar';
import {R,F} from '../game';
import type {GameState} from '../core/model';
import {participants,type Job,type StudioState} from '../core/studio';
import {BLOCKS,blockPeople,effectOf,actOf,actFor} from '../core/week-blocks';
import {dayJobs,bundle,jobName} from '../core/week-grid';
import {practiceRange} from '../core/week-growth';
import {SKILL_LABEL} from '../core/labels';
import {offerCards,offerDetail,planOffer,applyPlan,sendReply,replyText,type Reply} from '../core/post';
import {taskDef} from '../core/tasks';
import {assignmentAt} from '../core/personal-settlement';
import {portraitUrl} from './Face';
import {artOf} from './StudioWeek';
import './member-week.css';

type Props={placed:number;s:GameState;w:StudioState;run?:(f:(x:GameState)=>void)=>void;pick:(b:number)=>void};
const days='월화수목금토일';

function growth(s:GameState,j:Job,id:string){
  const r=practiceRange(s,j,id,R);
  if(r&&r.max>r.now){
    const lo=r.min-r.now,hi=r.max-r.now;
    return SKILL_LABEL[r.axis]+' +'+lo+(lo===hi?'':'~'+hi);
  }
  return '';
}
function benefits(s:GameState,j:Job){
  const gains=[...new Set(Object.entries(taskDef(j.task)?.success??{}).flatMap(([key,value])=>{
    const axis=key.split('grow@')[1];
    return axis&&axis in SKILL_LABEL&&Number(value)>0?[SKILL_LABEL[axis as keyof typeof SKILL_LABEL]+' +'+points(Number(value),R)]:[];
  }))];
  const {gain,cost}=effectOf(s,R,j);
  return [gains.length?'성공 시 기본 점수 '+gains.join(' · '):gain,cost].filter(Boolean).join(' / ');
}
export function MemberWeek({s,w,run,pick,placed}:Props){
  const dayLabel=(d:number)=>days[weekday(d,calOf(s,F))]+'요일';
  const [view,setView]=useState<{key:string;id:string}>();
  const [selected,select]=useState<{day:number;member:string}>();
  const [move,choose]=useState('');
  const [pending,ask]=useState<{uid:string;reply:Reply}>();

  const [message,notice]=useState('');
  const offers=run?offerCards(s).flatMap(c=>{
    const o=offerDetail(s,R,c.uid);
    return o&&(o.state==='need'||o.state==='hold')&&o.job&&o.who.length===1&&!planOffer(s,R,c.uid).skip?[o]:[];
  }).sort((a,b)=>a.expires-b.expires):[];
  const key=s.day+':'+offers.map(o=>o.uid).join(',');
  const active=view?.key===key?view.id:offers.find(o=>o.state==='need'&&o.who.length===1)?.uid;
  const offer=offers.find(o=>o.uid===active);
  const reply=pending&&pending.uid===offer?.uid?pending.reply:undefined;
  function confirm(r?:Reply){ask(r&&offer?{uid:offer.uid,reply:r}:undefined)}
  function switchTo(id:string){setView({key,id});choose('');confirm(undefined);notice('')}
  const nav=offers.length>0&&<div class="mw-nav">
    <button aria-pressed={!offer} onClick={()=>switchTo('')}>멤버별 일정</button>
    {offers.map(o=><button key={o.uid} aria-pressed={offer===o} onClick={()=>switchTo(o.uid)}>POST · {o.title}{o.state==='hold'?' (보류)':''}</button>)}
  </div>;
  const status=message&&<p role="status">{message}</p>;
  if(offer&&run){
    const uid=offer.uid,plan=planOffer(s,R,uid);
    const opt=plan.moves.find(m=>m.jobIndex+':'+m.day===move)??plan.moves[0];
    const preview=applyPlan(s,R,uid,opt);
    const accept:Reply={kind:'accept',move:opt};
    const send=(r:Reply)=>{
      run(x=>{
        const sent=sendReply(x,R,uid,r,dayLabel);
        if(!sent.ok){notice(sent.error);confirm(undefined);return}
        switchTo('');
        notice(sent.applied?.moved?sent.applied.moved.name+' → '+dayLabel(sent.applied.moved.day)+' · 섭외 확정':sent.text);
      });
    }
    return <div class="mw">{nav}<div class="mw-grid">
      <div class="mw-letter" key={uid}><b>POST　/　{offer.senderName}</b><h3>{offer.title}</h3>
        <strong>{offer.who.join(' · ')}{offer.task==='field_escort'?' + 매니저':''}　{offer.minutes}분</strong>
        <p>{offer.reason}</p><small>{offer.deadlineText}　{offer.settle?.net?.text??offer.settle?.note}</small>
        {offer.job&&<p>{benefits(s,offer.job)}</p>}
      </div>
      <div class="mw-adjust">
        <div class="mw-review">
          {reply?<><b>회신 확인</b><p>{replyText(s,R,uid,reply,dayLabel)}</p></>:<>
            {opt&&<div class="mw-move">
              <b>일정 겹침</b>
              <strong>{jobName(plan.w!.jobs[opt.jobIndex]!)}</strong>
              <span>{s.members.filter(m=>blockPeople(s,plan.w?.jobs[opt.jobIndex]).includes(m.id)).map(m=>m.name).join(' · ')}</span>
              <div>{dayLabel(s.day)}　→　<strong>{dayLabel(opt.day)}</strong></div>
              <label>일정 변경 ▾
                <select aria-label="옮길 일정과 날짜" value={opt.jobIndex+':'+opt.day} onChange={e=>choose(e.currentTarget.value)}>
                  {plan.moves.map(o=><option value={o.jobIndex+':'+o.day}>{o.jobName} {s.members.filter(m=>blockPeople(s,plan.w?.jobs[o.jobIndex]).includes(m.id)).map(m=>m.name).join(' · ')} → {dayLabel(o.day)}</option>)}
                </select>
              </label>
            </div>}
            <div class="mw-after" aria-live="polite">
              <b>{dayLabel(s.day)} · 수락 후 일정</b>
              {'error' in preview?<p role="alert">{preview.error}</p>:preview.after.map((row,i)=>
                <div key={i} class={'mw-time '+row.tag}>
                  <time>{row.time}</time><strong>{row.name}</strong><span>{row.who}</span>
                  <small>{row.tag==='new'?'추가':'유지'}</small>
                </div>)}
            </div>
          </>}
          {!('error' in preview)&&preview.changeText&&<small>{preview.changeText}</small>}
          {status}
        </div>
      <div class="mw-actions">{reply?<><button onClick={()=>confirm(undefined)}>취소</button><button onClick={()=>send(reply)}>회신 보내기</button></>:<>
        <button onClick={()=>confirm({kind:'decline'})}>거절</button>
        <button onClick={()=>confirm({kind:'hold'})}>보류</button>
        <button disabled={'error' in preview} onClick={()=>confirm(accept)}>{plan.conflict?'옮기고 수락':'수락'}</button></>}</div>
      </div></div></div>;
  }
  const dates=Array.from({length:5},(_,day)=>{
    const date=w.week*7+day,past=date<s.day;
    const jobs=(past?w.actual?.[day]??[]:dayJobs(w,day)).flatMap(bundle);
    const extra=assignmentAt(s,date);
    const cells=s.members.map(m=>{
      const own=jobs.filter(j=>participants(s,j).includes(m.id));
      const list=own.map(j=>({name:jobName(j),gain:past?'':growth(s,j,m.id),card:j.card}));
      const booked=extra?.member===m.id?extra.title:'';
      return {list,booked};
    });
    return {day,past,jobs,extra,cells};
  });
  const cols=BLOCKS.flatMap((b,index)=>{
    const first=dates[b.days[0]]!,second=dates[b.days[1]??-1];
    const same=second&&first.past===second.past&&JSON.stringify(first.cells)===JSON.stringify(second.cells)&&JSON.stringify(first.jobs)===JSON.stringify(second.jobs)&&!first.extra&&!second.extra;
    return (same?[first]:b.days.map(d=>dates[d]!)).map(date=>({date,index,label:same?b.label:days[date.day]}));
  });
  const focus=dates[selected?.day??-1]??dates.find(d=>!d.past&&d.jobs.some(j=>j.card))??dates.find(d=>!d.past)??dates[0]!;
  const own=focus.jobs.filter(j=>selected&&participants(s,j).includes(selected.member));
  const job=own.find(j=>j.card)??own[0]??(selected?undefined:focus.jobs.find(j=>j.card)??focus.jobs[0]);
  const picture=artOf(job)??actOf(actFor(s,R,job))?.art??'studio/day.webp';
  return <div class="mw">{nav}{status}<div class="mw-grid">
    <div class="mw-feature" key={picture} style={{backgroundImage:'linear-gradient(transparent,#17102ae8),url("'+portraitUrl(picture)+'")'}}>
      <b>{dayLabel(w.week*7+focus.day)} {job?.card?' · POST':''}</b>
      <div><h3>{job?jobName(job):selected&&focus.jobs.length?'참여 일정 없음':'일정 추가'}</h3>
      {s.members.filter(m=>job?.task==='train_solo'?job.members.includes(m.id):blockPeople(s,job).includes(m.id)).map(m=>m.name).join(' · ')}{job?.task==='field_escort'?' + 매니저':''}
      {job&&!focus.past&&<p>{benefits(s,job)}</p>}
      {focus.extra&&<p>{focus.extra.name} · {focus.extra.title}</p>}
      {own.filter(x=>x!==job).map(j=><small> · {jobName(j)}</small>)}</div>
    </div>
    <div class="mw-table" style={{gridTemplateColumns:'auto repeat('+cols.length+', minmax(72px,1fr))'}}>
      <b>멤버 · 1회 예상</b>{cols.map(c=><button class="mw-day" disabled={c.date.past} onClick={()=>pick(c.index)}>{c.label} {c.date.past?'완료':'✎'}</button>)}
      {s.members.map((m,i)=><><b><img alt="" src={portraitUrl('roster/pixel/portrait/'+m.id+'.webp')}/>{m.name}</b>
        {cols.map(({date,index,label})=>{
          const {list,booked}=date.cells[i]!;
          const item=list.find(t=>t.card)??list[0];
          const value=booked||item?.gain||item?.name;
          const post=list.some(t=>t.card);
          return <button data-gain={!!item?.gain&&!date.past&&(placed===index||placed===-2)?'yes':undefined} aria-pressed={selected?.day===date.day&&selected.member===m.id} class={post?'mw-post':booked?'mw-booked':value?.startsWith('보컬')?'mw-vocal':value?'mw-job':''}
            aria-label={m.name+' '+label+' '+(booked+' '+list.map(x=>x.name+' '+x.gain).join(', ')||'')}
            onClick={()=>{select({day:date.day,member:m.id});if(!value&&!date.past&&!date.jobs.length)pick(index)}}>
            {post&&<small>POST </small>}<span>{value||'—'}</span>{list.length+Number(!!booked)>1?' 외 '+(list.length+Number(!!booked)-1):''}
          </button>
        })}</>)}
    </div></div></div>;
}
