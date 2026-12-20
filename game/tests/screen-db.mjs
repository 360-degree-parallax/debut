// Run from game/. Keep reviewed images independent from CI screenshots.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { pages, locatePage } from '../infra/feedback/admin/map.mjs';

const read = path => readFileSync('../'+path,'utf8');
const { screens } = JSON.parse(read('01-database/screens.json'));
const flow = read('game/docs/plans/user-flow.md');
const index = read('01-database/screens.md');
const byId = new Map(screens.map(s => [s.id,s]));
assert.equal(byId.size,screens.length,'duplicate screen id');
assert.deepEqual([...byId.keys()].sort(),pages.map(p=>p.id).sort());
for (const {path} of JSON.parse(read('01-database/catalog.json'))) {
  assert(statSync('../'+path).isFile(),path);
}
for (const page of pages) {
  const row = byId.get(page.id);
  for (const key of Object.keys(page)) assert.deepEqual(row[key],page[key],page.id+' '+key);
  const visited = new Set();
  for (let p=row; p; p=byId.get(p.parent)) {
    assert(!visited.has(p.id),'parent cycle '+p.id);
    visited.add(p.id);
    if (p.parent) assert(byId.has(p.parent),p.parent);
  }
  assert.equal(flow.split('id="view-'+row.id+'"').length,2,row.id);
  assert(index.includes('#view-'+row.id+')'),row.id);
  if (row.status==='group') {
    assert(byId.get(row.representative)?.capture,row.id);
    continue;
  }
  if (row.status==='unavailable') {
    assert.equal(row.capture,null,row.id);
    continue;
  }
  assert.equal(row.status,'matched',row.id);
  assert.equal(locatePage(row.observed.page,row.observed.scene)?.id,row.id,row.id);
  assert.equal(row.observedId,row.id,row.id);
  assert(statSync('../'+row.capture).size>0,row.capture);
  assert(flow.includes('screens/'+row.id+'.webp'),row.id);
}
console.log('screen DB verified',screens.length);
