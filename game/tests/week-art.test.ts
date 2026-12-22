import {describe,it,expect} from 'vitest';
import table from '../data/week-art.json';
import missions from '../data/weekly-missions.json';
import {goalArt,weekArt} from '../src/core/week-art';
import {hasArt} from '../src/art';

const all=(Array.isArray(missions)?missions:(missions as unknown as {missions:unknown[]}).missions) as {id:string;category:string}[];

describe('DEC-197 하루 화면 그림',()=>{
  it('연결표의 그림이 모두 있음',()=>{
    const files=[...Object.values(table.goal.mission),...Object.values(table.goal.category),...table.goal.spare,
      ...Object.entries(table.day).filter(([k])=>k!=='tasks').flatMap(([,v])=>v as string[])];
    expect(files.filter(f=>!hasArt(f))).toEqual([]);
  });
  it('어떤 목표 네 장이 나와도 배경이 서로 다름',()=>{
    for(let i=0;i<all.length;i++)for(let j=0;j<all.length;j++){
      const four=[all[i]!,all[j]!,all[(i+7)%all.length]!,all[(j+13)%all.length]!].filter((m,k,a)=>a.indexOf(m)===k);
      const art=goalArt(four,hasArt);
      expect(art.every(Boolean)).toBe(true);
      expect(new Set(art).size).toBe(four.length);
    }
  });
  it('같은 업무가 닷새여도 그림이 되풀이되지 않음',()=>{
    const art=weekArt(Array(5).fill({task:'practice_group'}),hasArt);
    expect(new Set(art).size).toBe(5);
  });
  it('촬영하는 날과 빈 날은 그에 맞는 그림',()=>{
    const art=weekArt([{task:'practice_group',shoot:true},undefined],hasArt);
    expect(art).toEqual([table.day.shoot[0],table.day.rest[0]]);
  });
});
