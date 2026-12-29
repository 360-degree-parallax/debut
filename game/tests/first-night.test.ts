import {expect,it} from 'vitest';
import {newStoryGame,R} from '../src/game';
import {tutScene,tutView} from '../src/core/tutscene';
import {firstDmDelay,firstNightContacts,lineDelay,nightFrame} from '../src/ui/first-night';

const view=(id:string)=>tutView(newStoryGame(123),R,tutScene(id)!);

it('첫 개인톡은 한 줄에서 시작하고 연락처 추가 안내가 보이는 순간 제목이 바뀐다',()=>{
  const dm=view('d1.dm');
  const saved=dm.lines.findIndex(l=>l.who==='system' && l.text.includes('연락처에 추가'));
  expect(saved).toBeGreaterThan(0);
  expect(nightFrame(dm,1).shown).toEqual(dm.lines.slice(0,1));
  expect(nightFrame(dm,saved)).toMatchObject({title:'알 수 없는 번호',incoming:false});
  expect(nightFrame(dm,saved+1)).toMatchObject({title:'안준희',incoming:false,pending:{who:'manager'}});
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
  expect(nightFrame(group,1)).toMatchObject({title:'연습실 (5)',last:false,incoming:true,shown:[{who:'system'}]});
  expect(nightFrame(group,group.lines.length-1).last).toBe(false);
  expect(nightFrame(group,group.lines.length).last).toBe(true);
});

it('개인톡도 단체톡도 자동, 답장 선택과 종료에서는 멈추며 입력 효과를 꺼도 이어진다',()=>{
  const dm=view('d1.dm');
  const greeting=dm.lines.findIndex(l=>l.who==='T20');
  const clipped=dm.lines.findIndex(l=>l.text==='연락처 · 태건이형');
  expect(firstDmDelay(dm,greeting,true)).toBeGreaterThan(firstDmDelay(dm,greeting,false)!);
  expect(firstDmDelay(dm,clipped,true)).toBeLessThan(firstDmDelay(dm,greeting,true)!);
  expect(firstDmDelay(dm,dm.lines.length,true)).toBeNull();
  dm.choice!.picked=dm.choice!.options[0]!.id;
  const end=dm.lines.length+1+dm.choice!.options[0]!.lines.length+dm.after.length;
  expect(firstDmDelay(dm,dm.lines.length+1,true)).toBeGreaterThan(0);
  expect(firstDmDelay(dm,end,true)).toBeNull();
  const group=view('d1.group');
  expect(firstDmDelay(group,1,true)).toBeGreaterThan(0);
  expect(firstDmDelay(group,group.lines.length,true)).toBeNull();
});

it('첫 LINK 왼쪽에는 이미 읽은 실제 연락처만 뜬다',()=>{
 const dm=view('d1.dm');
 const wrong=dm.lines.findIndex(l=>l.text==='연락처 · 내 젤리 먹은 승재형');
 expect(firstNightContacts(nightFrame(dm,3))).toHaveLength(0);
 expect(firstNightContacts(nightFrame(dm,wrong+1))).toEqual(['T20','T02','T03']);
 expect(firstNightContacts(nightFrame(dm,dm.lines.length))).toEqual(['T20','T02','T03','T01']);
});

it('받은 연락처는 대화에 도착한 순서를 유지하고 중복 표시하지 않는다',()=>{
 const dm=view('d1.dm');
 const frame=nightFrame(dm,dm.lines.length);
 const intro=frame.shown.find(l=>l.who==='system'&&l.text.includes('연락처에 추가'))!;
 expect(firstNightContacts({...frame,shown:[intro,
  {who:'T20',name:'안준희',text:'연락처 · 도하형'},
  {who:'T20',name:'안준희',text:'연락처 · 내 젤리 먹은 승재형'},
  {who:'T20',name:'안준희',text:'연락처 · 태건이형'},
  {who:'T20',name:'안준희',text:'연락처 · 도하형'},
 ]})).toEqual(['T20','T03','T02']);
});

it('LINK 말은 0.6초에서 2초 사이로 천천히 나온다(DEC-354)',()=>{
 const long={who:'T20',text:'가'.repeat(80)};
 for(const next of [{who:'T20',text:'네!!'},{who:'manager',text:'응'},{who:'',text:'방금 바꿨네.'},long])
  for(const before of [undefined,{who:'T20',text:'네'},long]){
   expect(lineDelay(before,next)).toBeGreaterThanOrEqual(600);
   expect(lineDelay(before,next)).toBeLessThanOrEqual(2000);
  }
});
