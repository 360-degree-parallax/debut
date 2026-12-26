// DEC-239 멤버 비교 「겹친 별」의 계산.
import {describe,it,expect} from 'vitest';
import {columns,points,scaleTop,spread,tapMember} from '../src/ui/team-star-model';
import {R} from '../src/game';

describe('별 비교',()=>{
  const floors=R.notebook.skillGrade;
  it('꼭대기 = 가장 높은 값보다 한 칸 위 등급 경계',()=>{
    expect(scaleTop([1200,4500],floors)).toBe(5000);
    expect(scaleTop([5000],floors)).toBe(6500);
    expect(scaleTop([9999],floors)).toBe(10000);
    expect(scaleTop([10000],floors)).toBe(10000);
    expect(scaleTop([],floors)).toBeGreaterThan(0);
  });
  it('꼭짓점은 넘치지 않음',()=>{
    for(const [x,y] of points([0,5,50,500,1,1,1],0,0,100,5))expect(Math.hypot(x,y)).toBeLessThanOrEqual(100.001);
  });
  it('겹친 점은 벌림, 떨어진 점은 그대로',()=>{
    const out=spread([[10,10],[10,10],[60,60]],0,7);
    expect(Math.hypot(out[0]![0]-out[1]![0],out[0]![1]-out[1]![1])).toBeGreaterThanOrEqual(8);
    expect(out[2]).toEqual([60,60]);
  });
  it('1~6명 무대는 가운데 별(283~710)을 비우고 서로 안 겹침',()=>{
    for(let n=1;n<=6;n++){
      const c=columns(n);
      expect(c).toHaveLength(n);
      c.forEach((a,i)=>{expect(a.x+a.w<=320||a.x>=689).toBe(true);c.slice(i+1).forEach(b=>expect(a.x+a.w<=b.x||b.x+b.w<=a.x).toBe(true));});
    }
  });
  it('처음 누르면 켜고 다시 누르면 상세',()=>{
    expect(tapMember(null,'a')).toEqual({who:'a',detail:null});
    expect(tapMember('a','b')).toEqual({who:'b',detail:null});
    expect(tapMember('a','a')).toEqual({who:'a',detail:'a'});
  });
});
