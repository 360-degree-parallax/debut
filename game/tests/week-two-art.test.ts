import {expect,it} from 'vitest';
import scenes from '../data/week2-intros.json';
import {weekTwoCut} from '../src/ui/WeekTwoArt';
import {storyPath} from '../src/ui/StoryArt';

const ids=['T01','T02','T03','T20'];
const files=import.meta.glob('../public/art/story/week2/*.webp');
const routes=[
  ['group-video','video',[0,1],[4,5]],
  ['field','field',[0,1],[8]],
  ['rest','rest',[3,4],[8]],
  ['song','song',[4,5],[10]],
] as const;
it('각 목표의 실제 대본 순서와 이전·재개에서 같은 컷을 열고, 사이에는 스탠딩을 유지한다',()=>{
  const used=new Set<string>();
  for(const [intro,key,first,last] of routes){
    const lines=scenes[intro].lines;
    const steps=lines.map((_,i)=>i);
    for(const i of [...steps,...steps.reverse()]){
      const cut=weekTwoCut(intro,lines[i]!,ids,true);
      const part=first.some(n=>n===i)?1:last.some(n=>n===i)?2:0;
      expect(cut).toBe(part?'week2/'+key+'-'+part:undefined);
      if(cut)used.add('../public/'+storyPath(cut));
    }
  }
  expect(used.size).toBe(8);
  expect(used).toEqual(new Set(Object.keys(files)));
});
it('영상 없는 합동 목표, 다른 팀과 녹화 일정 변경에는 도입 삽화를 쓰지 않는다',()=>{
  for(const line of scenes['group-video'].lines)expect(weekTwoCut('group-video',line,ids,false)).toBeUndefined();
  for(const [intro] of routes)for(const line of scenes[intro].lines){
    expect(weekTwoCut(intro,line,ids.slice(1))).toBeUndefined();
    expect(weekTwoCut(undefined,line,ids)).toBeUndefined();
  }
});
