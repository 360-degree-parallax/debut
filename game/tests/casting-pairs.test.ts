import {expect,it} from 'vitest';
import {RULES as R,TEST_FIXTURE as F} from '../src/core/config';
import {newGame} from '../src/core/setup';
import {serialize,deserialize} from '../src/core/save';
import {castingEncounter,confirmCasting,contractKey,recordRequest} from '../src/core/project-casting';
import scenes from '../data/casting-pairs.json';

const ids=['T01','T02','T03','T20'];
const jobs:Record<string,string>={T01:'advert',T02:'editing',T03:'lyrics',T20:'acting'};
it.each(ids.flatMap(a=>ids.filter(b=>a!==b).map(b=>[a,b] as const)))('%s 배정 · %s 탈락 장면의 방향과 저장', (a,b)=>{
  const s=newGame(9,ids,R,F);
  const job=jobs[b!]!;
  s.processed.push(contractKey(1)+a);
  recordRequest(s,2,job,a);
  expect(confirmCasting(s,2,job,a!,10,R,true)).toBe(true);
  const restored=deserialize(serialize(s));
  expect(castingEncounter(restored,2)).toBeUndefined();
  const scene=castingEncounter(restored,2,true)!;
  expect(scene.peer).toBe(b);
  expect([scene.title,...scene.lines]).toEqual(scenes[(a+':'+b) as keyof typeof scenes]);
  const speakers=new Set(scene.lines.filter(l=>l.includes('　')).map(l=>l.split('　')[0]));
  expect(speakers).toEqual(new Set(s.members.filter(m=>m.id===a||m.id===b).map(m=>m.name.slice(1))));
  recordRequest(restored,3,job,a);
  confirmCasting(restored,3,job,a!,3);
  expect(castingEncounter(restored,3)).toBeUndefined();
  expect(castingEncounter(restored,2,true)).toEqual(scene);
});
it('첫 배정과 기회 회복에는 갈등 장면이 붙지 않는다',()=>{
  const s=newGame(9,ids,R,F);
  confirmCasting(s,1,'advert','T03',3);
  expect(castingEncounter(s,1)).toBeUndefined();
  confirmCasting(s,2,'advert','T03',3);
  expect(castingEncounter(s,2)?.peer).toBe('T01');
  confirmCasting(s,2,'acting','T01',10,R,true);
  expect(castingEncounter(s,2,true)).toBeUndefined();
  expect(castingEncounter(s,2)?.peer).toBe('T01');
});
