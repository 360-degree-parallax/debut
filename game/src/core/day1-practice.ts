import edits from '../../data/speech-edits.json';
import script from '../../data/day1-practice.json';

export const practiceQuestion=script.question;
export type PracticeAnswer='yes'|'no';
const practiceSpeech: Record<string, Record<string,string>> = edits.practice;
export type PracticeLine={at:number;who?:string;text:string;kind?:'receipt'};
type Block={at:number;lines:string[]};

// 시간은 첫 업무 시작 기준 게임 분. 짧은 대답은 묶고 긴 서술에는 더 많은 시간을 둔다.
// 기기 시계나 타이머 없이 같은 시각과 답변만으로 스크롤 기록까지 복원한다.
export function practiceLog(start:number,manager:string,answer?:PracticeAnswer):PracticeLine[]{
  const log:PracticeLine[]=[];
  function append(blocks:Block[],until:number){
    log.push(...timedLines(start,manager,blocks,until));
  }
  const q=practiceQuestion;
  append(script.opening,q.at);
  log.push({at:start+q.at,who:q.who,text:q.line});
  if(!answer)return log;
  log.push({at:start+q.at,who:manager,text:q[answer],kind:'receipt'});
  append(answer==='yes'?script.film:script.watch,123);
  append(script.morning,180);
  append(script.noon,246);
  append(answer==='yes'?script.filmReturn:script.watchReturn,257);
  append(script.afternoon,420);
  return log;
}

export function timedLines(start:number,manager:string,blocks:Block[],until:number){
  const log:PracticeLine[]=[];
    blocks.forEach(({at,lines},i)=>{
      const duration=Math.min((blocks[i+1]?.at??until)-at,lines.length*2);
      const parts=lines.map(line=>{
        const split=line.indexOf(':');
        const who=split<0?undefined:line.slice(0,split);
        const original=line.slice(split+1);
        const text=practiceSpeech[who??'']?.[original]??original;
        return {who:who==='나'?manager:who,text,weight:Math.ceil(original.length/18)};
      });
      const total=parts.reduce((n,p)=>n+p.weight,0);
      let elapsed=0;
      for(const {who,text,weight} of parts){
        log.push({at:start+at+Math.floor(elapsed*duration/total),who,text});
        elapsed+=weight;
      }
    });
  return log;
}
