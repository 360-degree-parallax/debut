import {act} from '../game';
import {chooseField,currentField} from '../core/personal-settlement';
import {fieldChoices} from '../core/project-field';
import {SKILL_LABEL} from '../core/labels';
import type {GameState} from '../core/model';
import {Pfp} from './Pfp';
import './monthreport.css';

export function ProjectField({scene,run}:{scene:NonNullable<ReturnType<typeof currentField>>;run:(f:(s:GameState)=>unknown)=>void}){
  const {job,script,choice,lines,skill,canTake,canGrow}=scene;
  const hints={
    take:canTake?'체력 소모 · 완성도 집중':'체력이 부족해요',
    learn:canGrow?SKILL_LABEL[skill]+' 연습':'완성도 보완 · 실력 상한 도달',
    trust:'멤버에게 결정 맡기기 · 신뢰도'
  };
  return <section class="rv-field" aria-label="개인 활동 현장">
    <small>DAY {job.day+1}　/　{job.title}</small>
    <h2>{script.title}</h2>
    {!choice && script.lines.map((line,i)=>{
      const split=line.indexOf('　');
      return <p key={i}>{split<0?line:<><b>{line.slice(0,split)}</b>{line.slice(split)}</>}</p>;
    })}
    {choice && <p class="rv-advice">내 선택　{script.choices[choice]}</p>}
    <div class="rv-field-member">
      <Pfp who={job.member} size={48}/>
      <div><b>{job.name}</b><p>{lines[choice??'ask']}</p></div>
    </div>
    {choice ? <div role="status">
      <p class="hint">{hints[choice]} · 활동 결과는 오늘 일과가 끝나면 LINK로 도착해요.</p>
      <button class="primary wide" onClick={()=>run(x=>act.fieldDone(x,job.day))}>일정 계속하기</button>
    </div> : <div class="rv-intervene" role="group" aria-label="현장 대응">
      {fieldChoices.map(id=><button key={id} disabled={id==='take'&&!canTake} onClick={()=>run(x=>chooseField(x,job.day,id))}>
        {script.choices[id]}<small>{hints[id]}</small>
      </button>)}
    </div>}
  </section>;
}
