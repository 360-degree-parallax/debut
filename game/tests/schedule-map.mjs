import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fields,fieldProblems} from '../tools/event-tool/fields.mjs';
import {nearOf,putSource} from '../tools/source-edit.mjs';
const cards=fields().filter(x=>x.file==='config/schedule.json');
assert.equal(fieldProblems().filter(x=>x.includes('schedule.json')).length,0);
for(const f of cards){
  assert.equal(f.tab,'운영');
  const src=readFileSync(f.file,'utf8'),obj=JSON.parse(src);
  const was=f.at.reduce((a,k)=>a[k],obj),v=was===0?1:0;
  const change={at:f.at,was,v,near:nearOf(obj,f.at)};
  const updated=putSource(src,f.file,[change]);
  assert.deepEqual(updated.bad,[]);
  assert.equal(f.at.reduce((a,k)=>a[k],JSON.parse(updated.text)),v);
  const undo=putSource(updated.text,f.file,[{...change,was:v,v:was}]);
  assert.equal(undo.text,src);
}
assert.ok(cards.length>=100);
console.log(cards.length,'schedule fields roundtrip OK');
