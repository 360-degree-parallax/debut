import {catalog,type Entry} from '../core/studio-events';
import {storyPath} from './StoryArt';
import {Still} from './StoryStill';

// The first scene and each reunion have their own reveal paragraph. null = 그림 없이 글만(DEC-317).
const cues:Partial<Record<string,readonly (string|null)[]>>={
  W16:['이불까지 펴 놓고','고개만 저으라고','우산을 씌워'],
  H04:['식탁을 아예 가로로','비닐도 안 벗긴','방석을 베고'],
  H07:[null,null,'베개 커버를 하나'],
  H13:['운동화 한 짝에만','오른손까지 꺼내서','신발장이 덜컹거렸다'],
  H17:['핀을 꽂고','아침에 형 서랍에서',null],
  // 연습 뒤 저녁 이야기: 첫 장면에만 그림이 있다(DEC-491)
  T01:['시범까지 보여 줬다',null,null],
  D01:['문이 언제 열렸지',null,null],
  J01:['스피커에 꽂아 놨던',null,null],
  H19:['준희가 휴대폰을 내밀었다','카드를 다 내려놨다','서점 앞에 와 있는데'],
};

export function dormIllustration(e:Entry,log:readonly Entry[]){
  const id=e.parent??e.id;
  const beats=cues[id];
  if(!beats || !Array.isArray(e.cast))return;
  const def=catalog.find(d=>d.id===id);
  if(!def || (def.lead && !e.cast.includes(def.lead)) || def.cast?.some(m=>!e.cast.includes(m)))return;
  let index=0;
  if(e.parent){
    const prior=log.find(p=>p.id===id);
    const answer=prior?.answer;
    if(!prior || (answer!==0 && answer!==1) || e.id!==id+'/after' || !Array.isArray(prior.cast) ||
      prior.cast.length!==e.cast.length || prior.cast.some(m=>!e.cast.includes(m)))return;
    const option=prior.options?.[answer];
    if(!option || option.later!==e.body || e.day<=prior.day || e.day-prior.day<(option.delay??0))return;
    index=answer+1;
  }
  const beat=beats[index];
  if(!beat)return;
  const lines=e.body.split('\n');
  const at=lines.findIndex(line=>line.includes(beat));
  if(at<0)return;
  return {src:storyPath('dorm/'+id+'-'+index),before:lines.slice(0,at+1).join('\n'),after:lines.slice(at+1).join('\n')};
}

export function DormStoryBody({entry,log=[]}:{entry:Entry;log?:readonly Entry[]}){
  const cut=dormIllustration(entry,log);
  if(!cut)return <p>{entry.body}</p>;
  return <><p>{cut.before}</p><Still key={cut.src} src={cut.src}/>{cut.after && <p>{cut.after}</p>}</>;
}
