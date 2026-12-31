// 이벤트맵 「고민과 회복」 칸에서 고친 값과 글이 원본을 거쳐 새 판의 규칙까지 닿는지(#511 recovery-map에서 옮김). 디스크의 원본은 건드리지 않는다.
// @ts-expect-error 시험에서만 쓰는 node
import {readFileSync} from 'node:fs';
import {afterEach,expect,it,vi} from 'vitest';
// @ts-expect-error 툴은 mjs
import {fields,fieldProblems} from '../tools/event-tool/fields.mjs';
// @ts-expect-error 툴은 mjs
import {canEdit,nearOf,putSource} from '../tools/source-edit.mjs';

type Field={file:string;at:(string|number)[];tab:string;page:string};
const list=(fields() as Field[]).filter(f=>f.page==='고민과 회복');
function edit(file:string,path:string,v:unknown){
  const f=list.find(x=>x.file===file&&x.at.join('/')===path)!,text=readFileSync(file,'utf8'),o=JSON.parse(text);
  const row={at:f.at,was:f.at.reduce((x:any,k)=>x[k],o),v,near:nearOf(o,f.at)};
  const out=putSource(text,file,[row]);expect(out.bad).toEqual([]);
  return {text:out.text as string,back:()=>putSource(out.text,file,[{...row,v:row.was,was:v}]).text===text};
}
afterEach(()=>{vi.doUnmock('../config/recovery.json');vi.doUnmock('../data/team-care.json');vi.resetModules();});

it('칸이 모두 운영 › 고민과 회복에 있고 원본을 고칠 수 있다',()=>{
  expect(list.length).toBeGreaterThan(30);
  expect(list.every(f=>f.tab==='운영'&&canEdit(f.file))).toBe(true);
  expect(fieldProblems()).toEqual([]);
});
it('감점과 쉬는 날을 고치면 새 판의 성공 가능성과 28일이 함께 바뀌고, 되돌리면 원본과 같다',async()=>{
  const a=edit('config/recovery.json','pressure',12),b=edit('data/team-care.json','absence/safeDays',10),c=edit('data/team-care.json','text/rift','{이름:은/는} 문을 닫았다.');
  expect([a.back(),b.back(),c.back()]).toEqual([true,true,true]);
  const care=JSON.parse(b.text);care.text.rift=JSON.parse(c.text).text.rift;
  vi.resetModules();vi.doMock('../config/recovery.json',()=>({default:JSON.parse(a.text)}));vi.doMock('../data/team-care.json',()=>({default:care}));
  const {newStoryGame,act}=await import('../src/game');
  const {adjustment}=await import('../src/core/recovery'),{remember,absenceTask}=await import('../src/core/absence'),{CARE_TEXT}=await import('../src/core/team-care');
  const s=newStoryGame(7);act.nameCompany(s,'온결');act.prologue(s,'한결','f','nerve');
  s.members[0]!.recovery={practice:{day:s.day,source:'x',until:s.day+7,style:'talk',ready:false}};
  expect(adjustment(s,'train_solo',['T01']).personal).toBe(-12);
  remember(s,'T01','ask','u1');s.day+=5;remember(s,'T01','ask','u2');absenceTask(s,'care_talk',['T01']);
  expect(s.teamOps!.numbers.safeT01).toBe(s.day+10);
  expect(CARE_TEXT.rift).toBe('{이름:은/는} 문을 닫았다.');
});
