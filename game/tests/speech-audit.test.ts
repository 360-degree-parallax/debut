import {it,expect} from 'vitest';
import {act,newStoryGame,R,F} from '../src/game';
import {beginTutorialB} from '../src/core/tutorial-b';
import {CHAT,groupSpeech} from '../src/core/chat';
import {secondPracticeLog} from '../src/core/day2-practice';
import {cameraLog} from '../src/core/day3-practice';
import {tutScene,tutView} from '../src/core/tutscene';
import {serialize,deserialize} from '../src/core/save';

function permutations(ids:string[]):string[][]{
  if(!ids.length)return [[]];
  return ids.flatMap(id=>permutations(ids.filter(x=>x!==id)).map(rest=>[id,...rest]));
}

it('단톡 30편 × 네 명 배역 순열 × d4.group 전후, 저장 복원 포함',()=>{
  const s=story();
  s.day=3;
  const intro=s.opening!.t4!;
  expect(intro.script).toBe(true);
  expect(CHAT.group.length).toBeGreaterThanOrEqual(30);
  for(const after of [false,true]){
    if(after) (intro.flags??={})['s:d4.group']='1';
    const st=deserialize(serialize(s))!;
    for(const ids of permutations(['T01','T02','T03','T20'])){
      for(const g of CHAT.group){
        const cast=ids.slice(0,g.cast);
        for(const row of g.lines){
          const [role,casual,polite,to]=row;
          const from=cast['ABCD'.indexOf(role)];
          const targets=to==='*'?cast:[cast['ABCD'.indexOf(to)]];
          const pairs=['T03>T02','T20>T02','T20>T01','T01>T02','T03>T01','T20>T03'];
          const high=targets.some(id=>pairs.includes(`${from}>${id}`));
          expect(groupSpeech(st,row,cast,R),g.id).toBe(high?polite:casual);
        }
      }
    }
  }
});

it('연습 기록과 다시 읽기는 원본의 발화 시점을 유지한다',()=>{
  const s=story();
  const text=(id:string)=>tutView(s,R,tutScene(id)!).lines.map(l=>l.text).join(' ');
  expect(text('b.mirror')).toContain('여기서 형 다 보여요.');
  expect(text('d1.meet')).toContain('승재 형, 그분 아직 저한테는 인사도 안 하셨어요.');
  expect(text('d1.meet')).not.toContain('승재야, 너도');
  expect(secondPracticeLog(s,0).map(l=>l.text).join(' ')).toMatch(/저 지금 형 안 보고 했어요.*어떻게 알아요/);
  expect(cameraLog(s,0,'no').map(l=>l.text)).toContain('아, 형 들어오니까 되게 좁네요.');
});

function story(){
  const s=newStoryGame(413);
  act.tut.gender(s,'f');
  act.tut.choose(s,'d1.pro-b','nerve');
  act.tut.finishPrologue(s);
  beginTutorialB(s,F);
  act.t4.next(s);
  act.tut.nameManager(s,'한결');
  act.t4.done(s,false);
  return s;
}

it('같은 사진을 다시 찍자고 해도 준희는 어느 형에게나 존대한다',()=>{
  const st=story();
  const row=CHAT.group.find(g=>g.id==='g_combi_photo')!.lines[3]!;
  expect(groupSpeech(st,row,['T01','T20'],R)).toBe('다시 찍어요');
  expect(groupSpeech(st,row,['T03','T20'],R)).toBe('다시 찍어요');
});
