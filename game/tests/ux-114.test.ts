import {it,expect} from 'vitest';
import {postGroups} from '../src/core/post-filter';
import type {PostRow} from '../src/core/post';
it('보류·검수는 중복 집계하지 않고 안내·만료는 완료에서 뺀다',()=>{
 const rows=[
  {id:'rv:1',bucket:'need',state:'need',deadline:14*1440},
  {id:'offer',kind:'offer',state:'hold',bucket:'need',deadline:14*1440-1},
  {state:'info'},{state:'expired'},{state:'booked'}
 ] as PostRow[];
 const g=postGroups(rows,13,()=>true);
 expect(g.approval).toEqual([rows[0]]);
 expect(g.week).toEqual(g.conflict);
 expect(g.conflict).toEqual([rows[1]]);
 expect(g.need).toHaveLength(2);
 expect(g.done).toEqual([rows[4]]);
});
