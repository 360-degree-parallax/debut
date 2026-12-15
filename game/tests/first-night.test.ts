import {expect,it} from 'vitest';
import {newStoryGame,R} from '../src/game';
import {tutScene,tutView} from '../src/core/tutscene';
import {nightFrame} from '../src/ui/first-night';

const view=(id:string)=>tutView(newStoryGame(123),R,tutScene(id)!);

it('첫 개인톡은 한 줄에서 시작하고 연락처 추가 안내가 보이는 순간 제목이 바뀐다',()=>{
  const dm=view('d1.dm');
  const saved=dm.lines.findIndex(l=>l.who==='system' && l.text.includes('연락처에 추가'));
  expect(saved).toBeGreaterThan(0);
  expect(nightFrame(dm,1).shown).toEqual(dm.lines.slice(0,1));
  expect(nightFrame(dm,saved)).toMatchObject({title:'알 수 없는 번호',incoming:false});
  expect(nightFrame(dm,saved+1)).toMatchObject({title:'안준희',incoming:true});
  for(let i=1;i<=dm.lines.length;i++){
    const f=nightFrame(dm,i);
    expect(f.last).toBe(i===dm.lines.length);
    expect(f.shown).toHaveLength(i);
    if(dm.lines[i]?.who==='manager')expect(f.incoming).toBe(false);
  }
});

it('각 답장부터 해당 분기와 마지막 지문까지 한 줄씩 공개하고 단체톡은 초대부터 새로 시작한다',()=>{
  const dm=view('d1.dm');
  for(const opt of dm.choice!.options){
    dm.choice!.picked=opt.id;
    const start=dm.lines.length+1;
    const end=start+opt.lines.length+dm.after.length;
    expect(nightFrame(dm,start).shown.at(-1)?.text).toBe(opt.label);
    for(let i=start;i<=end;i++){
      const frame=nightFrame(dm,i);
      expect(frame.last).toBe(i===end);
      expect(frame.shown).toHaveLength(i);
    }
  }
  const group=view('d1.group');
  expect(nightFrame(group,1)).toMatchObject({title:group.chapter,last:false,incoming:true,shown:[{who:'system'}]});
  expect(nightFrame(group,group.lines.length-1).last).toBe(false);
  expect(nightFrame(group,group.lines.length).last).toBe(true);
});
