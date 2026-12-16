import {expect,it} from 'vitest';
import {sceneById} from '../src/core/duo';
import {R,act,newStoryGame} from '../src/game';
import {feedNight,FEED_DATA} from '../src/core/feed';

// 청자는 장면의 pair와 다를 수 있다. 준06은 태건과의 경쟁을 도하에게 보여 주는 장면이다.
const face = [
  ['승','T01>T02',{'승01':[12,15,17],'태01':[1],'승02':[0,2,7],'승03':[0,2,8],'승04':[0,2],'태03':[7],'태06':[8]}],
  ['도','T03>T01',{'승05':[1,3,5],'승06':[1,3,5],'승07':[8,10],'도05':[0,2,5,7]}],
  ['준','T20>T03',{'도03':[1,4,6],'도08':[1,4,6],'준06':[0,2,5,7],'준07':[0,2,5],'준08':[10]}],
] as const;

for(const [who,direction,rows] of face){
  it(direction+' 대면에서 형 호칭을 유지하고 서로 말을 놓는다',()=>{
    expect(R.linkVoice.toOlder[direction]).toBe('반말');
    for(const [id,positions] of Object.entries(rows)){
      const parts=positions.map((i:number)=>{
        const [speaker,text]=sceneById(id).lines[i]!;
        expect(speaker).toBe(who);
        const toMember=text.split('매니저님')[0]!;
        expect(toMember,id+' '+text).not.toMatch(/요[.?!, ]|습니다|세요|제가|저는|저한테/);
        return toMember;
      });
      expect(parts.join(' '),id).not.toMatch(/(?:태건|승재|도하)[아야]/);
    }
  });
}
it('상대가 바뀌는 순간에는 매니저에게 다시 존대한다',()=>{
  expect(sceneById('승03').lines[2]![1]).toMatch(/갈게\. 매니저님.*주세요/);
  expect(sceneById('준07').lines[8]).toEqual(['준','알아요! 한 정거장만요!']);
  expect(sceneById('준08').lines[0]![1]).toContain('도하 형 어디 계세요');
  expect(sceneById('승05').lines[8]).toEqual(['도','네.']);
});
it('촬영과 영상 확인 사이에 휴일이나 다른 일정이 끼어도 전날로 단정하지 않는다',()=>{
  for(const id of ['태01','승02','도05']){
    const scene=sceneById(id);
    expect(scene.after).toBeTruthy();
    expect([scene.title,...scene.lines.map(line=>line[1])].join(' ')).not.toContain('어제');
  }
});


it('첫 주 PULSE 검수 요청은 글쓴이 본인의 원고나 공용 글만 보낸다',()=>{
  let checked=0;
  const mismatches:string[]=[];
  for(let seed=1;seed<=64;seed++){
    const s=newStoryGame(seed);
    act.nameCompany(s,'일신기획');
    act.prologue(s,'매니저','f','nerve');
    act.t4.done(s,true);
    act.t4.nameGroup(s,'테스트');
    act.t4.done(s,false);
    s.day=6;
    feedNight(s,R);
    for(const task of s.feed?.tasks??[]){
      if(task.kind!=='draft'||task.cutId)continue;
      const draft=FEED_DATA.drafts[task.item]!;
      checked++;
      if(draft.member && draft.member!==task.member)mismatches.push(task.member+' ← '+draft.topic);
    }
  }
  expect(checked).toBe(64);
  expect(mismatches).toEqual([]);
});
