import {timedLines,type PracticeLine} from './day1-practice';
import type {GameState} from './model';
import type {Job} from './studio';
import {tutScene,tutFlags,type TutLine} from './tutscene';

export function cameraChoices(){
  const options=tutScene('d1.greet')!.choice!.options;
  return {no:options[0]!.label,yes:options[1]!.label};
}

export function cameraLog(s:GameState,start:number,answer?:'yes'|'no'){
  const sc=tutScene('d1.greet')!;
  const line=(l:TutLine)=>{
    const who=l.who==='ceo'?'대표':l.who==='manager'?'나':l.who==='all'?'전원':s.members.find(m=>m.id===l.who)?.name;
    return (who?who+':':'')+l.text.replace('{그룹}',s.group.name);
  };
  const flags=tutFlags(s);
  const early=flags['junhee.in']?tutScene('d3.time-a')!.lines.slice(7).map(line)
    :flags['junhee.ans']==='front'?tutScene('d3.front')!.lines.map(line):[];
  const rows:PracticeLine[]=timedLines(start,s.manager.name,[
    {at:1,lines:early},
    {at:17,lines:['안준희:그럼 우리 다 같이 하나 찍어요.',...sc.lines.slice(1,6).map(line)]},
    {at:26,lines:sc.lines.slice(6).map(line)}
  ],29);
  if(!answer)return rows;
  const film=answer==='yes',option=sc.choice!.options[film?1:0]!;
  const after=sc.after!;
  rows.push({at:start+29,who:s.manager.name,text:option.label,kind:'receipt'});
  rows.push(...timedLines(start,s.manager.name,[
    {at:29,lines:(option.lines??[]).map(line)},
    {at:34,lines:after.filter(l=>!l.when).map(line)},
    {at:44,lines:film?[
      ...after.filter(l=>l.when==='f:d1.greet=B').map(line),
      ...tutScene('d3.files')!.lines.filter(l=>l.when==='f:d1.greet=B').map(l=>line(l).replace('그날 매니저님','방금 매니저님'))
    ]:[]}
  ],58));
  return rows;
}
export function thirdAfternoon(s:GameState,j:Job,start:number){
  const film=tutFlags(s)['d1.greet']==='B',sj=j.members.includes('T01');
  const lines=sj&&j.task==='train_solo'?['표승재:매니저님.','나:응?',film?'표승재:이번에도 찍어 주실 거예요?':'표승재:이번엔 찍어 주실 거예요?','그러면서 이미 내 옆에 휴대폰을 내려놓고 있었다.']
    :j.task==='rest_dorm'&&film?['안준희:형, 아까 찍은 거 보내 줘요.','표승재:어떤 거.','안준희:매니저님도 인사하는 거요.','표승재:그건 안 돼.']
    :j.task.startsWith('co_')?['표승재가 보내 준 파일을 정리했다.','열한 개였던 파일이 열네 개가 되어 있었다.','정리하는 사이에 세 개가 더 왔다.']
    :sj&&j.task==='care_talk'?['나:너 원래 사진 찍는 거 좋아해?','표승재:네.','나:찍히는 건?','표승재가 잠깐 생각했다.',film?'표승재:오늘 보니까 그것도 괜찮던데요.':'표승재:다음엔 저도 찍어 주실래요?']:[];
  return timedLines(start,s.manager.name,[{at:0,lines}],12);
}
