import { hasArt } from '../src/art';
import { expect, it } from 'vitest';
import { linkContact } from '../src/ui/link-contacts';

it('LINK 업무·가족·친구·특수 연락처마다 실제 인장 한 장을 구분한다',()=>{
  const ids=['ceo','senior','producer','trainer','writer','planner','rivalmgr','crew','reporter',
    'visitor','applicant','junk','group',...['T01','T02','T03','T20'].flatMap(id=>['family:'+id,'friend:'+id])];
  const files=ids.map(linkContact);
  expect(new Set(files).size).toBe(21);
  for(const file of files) expect(hasArt(file!),file).toBe(true);
  for(const id of ['T01','family:T99','friend','unknown','alumni:T01','meet-0']) expect(linkContact(id)).toBeUndefined();
});
