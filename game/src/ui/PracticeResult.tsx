import {Grade} from './pixel';
import { TakeReplay } from './MemberTakes';
import {completed} from './work-summary';
import {points} from '../core/points';
import {RULES} from '../core/config';
import type { Member, GameState } from '../core/model';
import type { Promotion } from '../core/first-takes';
import { gradeMeter,previewPractice } from "./live-practice";
import { useMemo,useState } from 'preact/hooks';
import { hasArt } from '../art';
import { MemberFace, portraitUrl } from './Face';
import { gradeLabel, practiceMeter, practiceRows } from './practice-result';
import { FaceCrop } from './DayParts';
import './practice-result.css';

type Row = ReturnType<typeof practiceRows>[number];
function Stat({ stat }: { stat: Row['top'] }) {
  return <span class="pr-stat">{stat.label}<b>{stat.value > 0 ? '+' : ''}{stat.value}</b>
    {stat.tag && <span class="pr-tag" data-tier={stat.tag.index}>{stat.tag.label}</span>}
  </span>;
}

export function PracticeMember({ row, member, promotion, first=false }: { row: Row; member?:Member; promotion?:Promotion; first?:boolean }) {
  const [expanded,expand]=useState(false);
  const [selected, select] = useState<Row["top"] | null>(row.top);
  return <details class="pr-member" onToggle={e=>expand(e.currentTarget.open)}>
    <summary>
      <span class="pr-face"><MemberFace id={row.id} size={44} /></span>
      <strong>{row.name}</strong><Stat stat={row.top} />
      {promotion&&<em class="ft-badge">등급 상승</em>}
    </summary>
    <GainLine row={row}/>
    {expanded&&promotion&&member&&<TakeReplay m={member} p={promotion} first={first}/>}
    <div class="pr-list">
      <div class="pr-grid pr-heading"><span>능력치</span><span>등급</span><span>현재</span><span>변화</span><span>성장 폭</span></div>
      {row.skills.map(({ label, grade, mark, score, stat, next, target, progress }) => {
        const open = !!stat && selected?.change === stat.change;
        const meter = practiceMeter(score, stat?.value ?? 0);
        const line = <span class="pr-track" data-grade={grade} data-tier={stat?.tag?.index}>
          <span class="pr-grid">
          <span>{label}</span><b aria-label={mark + '등급'}>{mark}</b><strong>{score}</strong>
          <span>{stat ? (stat.value > 0 ? '+' : '') + stat.value : '—'}</span>
          {stat?.tag ? <span class="pr-tag" data-tier={stat.tag.index}>{stat.tag.label}</span> : <span>—</span>}
          </span>
          <span class="pr-rail" aria-hidden="true" style={{ '--start': meter.start + '%', '--end': meter.width + '%' }}>
            <span data-grade={meter.previous} /><i />
          </span>
        </span>;
        if (!stat?.tag) return <div class="pr-static" key={label}>{line}</div>;
        return <div key={label}>
          <button type="button" aria-expanded={open} onClick={() => select(open ? null : stat)}>{line}</button>
          {open && <div class="pr-observe">
            <b>{label} 관찰 기록</b>{stat.note}
            <div class="pr-next" data-grade={grade}><span aria-hidden="true"><i style={{ width: progress * 100 + '%' }} /></span>
              {gradeLabel(score - Math.max(0, stat.value)) !== mark && stat.value > 0 && <b><Grade g={gradeLabel(score - Math.max(0, stat.value))}/> → <Grade g={mark}/></b>}
              {next && target !== null ? <><Grade g={next}/>등급까지 {target - score}점</> : '최고 등급'}
            </div>
          </div>}
        </div>;
      })}
      {row.stats.filter(x => !row.skills.some(skill => skill.label === x.label)).map((stat, i) => <Stat key={i} stat={stat} />)}
    </div>
  </details>;
}

// 완료 카드의 시작값을 쓴다. 다음 업무까지 반영된 현재 점수로 지난 연습을 역산하지 않는다.
function GainLine({row}:{row:Row}){
  const {change,label,value}=row.top;
  const before=points(change.from!,RULES),after=before+value;
  const meter=gradeMeter(before,value,1);
  const from=gradeLabel(before),to=gradeLabel(meter.score);
  return <div class="brief-gain">
    <span>{row.name}</span><span>{label}</span>
    <span class="brief-track" data-grade={meter.grade} data-from={meter.start!==meter.grade?meter.start:undefined} style={{'--from':`var(--grade-${meter.start.toLowerCase()})`}} aria-hidden="true"><i style={{width:meter.base+'%'}}/><b style={{width:(meter.width-meter.base)+'%'}}/></span>
    <span>{from!==to&&<><Grade g={from}/> → </>}<Grade g={to}/> · {before} → {after}</span><strong>+{value}</strong>
  </div>;
}
function CompactGains({rows,progress,heading,live=false}:{rows:Row[];progress:number;heading:string;live?:boolean}){
  if(!rows.length)return null;
  return <div class="brief-bottom a2-gains">
    <div class={'brief-gains compact-gains'+(live?' live-training':'')} style={{'--gain-cols':Math.min(rows.length,4)}}>
      <small><b>{heading}</b>{live&&<span>연습 중</span>}</small>
      {rows.map(({id,name,top})=>{
        const before=points(top.change.from!,RULES),m=gradeMeter(before,top.value,progress);
        const change=m.score-before;
        const from=gradeLabel(before),to=gradeLabel(m.score),grade=from!==to?from+' → '+to:to;
        const letters=<>{from!==to&&<><Grade g={from}/> → </>}<Grade g={to}/></>;
        const next=m.next?m.next+'등급까지 '+m.left+'점':'최고 등급';
        return <div class="live-row compact-gain" key={id} data-up={m.start!==m.grade}
          aria-label={name+' '+top.label+' '+grade+' +'+change+' · '+next} title={next}>
          <FaceCrop id={id} round size={17}/><b class="gain-name">{name}</b>
          <span class="gain-skill">{top.label} {letters}</span>
          <span class="brief-track" key={m.grade} data-grade={m.grade} data-from={m.start!==m.grade?m.start:undefined} style={{'--from':`var(--grade-${m.start.toLowerCase()})`}} aria-hidden="true"><i style={{width:m.base+'%'}}/><b style={{width:(m.width-m.base)+'%'}}/></span>
          <strong>+{change}</strong>
        </div>;
      })}
    </div>
  </div>;
}
export function PracticeGains({s,live=false,compact=false}:{s:GameState;live?:boolean;compact?:boolean}){
  const r=s.running;
  const preview=useMemo(()=>live?previewPractice(s):[],[live,r,s.rng,s.studio?.checkIn?.answer]);
  if(live&&r&&preview.length){
    const progress=(s.minute-r.startedAt)/Math.max(1,r.endsAt-r.startedAt);
    if(compact)return <CompactGains rows={preview} progress={progress} heading="예상 성장" live/>;
    return <div class="brief-gains live-training">
      <small>연습 중　·　예상 성장</small>
      {preview.map(({id,name,top})=>{
        const before=points(top.change.from!,RULES);
        const m=gradeMeter(before,top.value,progress),from=gradeLabel(before),to=gradeLabel(m.score);
        return <div class="live-row" key={id} data-up={m.start!==m.grade}>
          <span>{name}　{top.label}</span>
          <b>{from!==to&&<><Grade g={from}/> → </>}<Grade g={to}/></b>
          <span class="brief-track" key={m.grade} data-grade={m.grade} data-from={m.start!==m.grade?m.start:undefined} style={{'--from':`var(--grade-${m.start.toLowerCase()})`}} aria-hidden="true"><i style={{width:m.base+'%'}}/><b style={{width:(m.width-m.base)+'%'}}/></span>
          <span>{m.next?<><Grade g={m.next}/>까지 {m.left}점</>:'최고 등급'}</span>
          <strong>+{m.score-before}</strong>
        </div>;
      })}
    </div>;
  }
  const last=completed(s).filter(c=>c.work?.task.match(/^(train_|practice_)/)).at(-1);
  if(!last)return null;
  const rows=practiceRows(last.id,s.members,last.changes);
  if(!rows.length)return null;
  if(compact)return <CompactGains rows={rows} progress={1} heading={live?'앞선 연습':'마지막 연습'}/>;
  return <div class="brief-gains" key={last.id}>
    <small>{live?'앞선 연습':'마지막 연습'} · {last.title.split(' — ')[0]}</small>
    {rows.map(row=><GainLine key={row.id} row={row}/>)}
  </div>;
}
