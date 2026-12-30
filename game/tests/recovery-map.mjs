// node tests/recovery-map.mjs · 실제 이벤트맵 칸과 원본 편집기를 사용하고 디스크의 원본은 건드리지 않는다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {fields,fieldProblems} from '../tools/event-tool/fields.mjs';
import {canEdit,nearOf,putSource} from '../tools/source-edit.mjs';

const read=file=>readFileSync(file,'utf8');
const list=fields().filter(f=>f.file==='config/recovery.json');
assert.deepEqual(fieldProblems(),[]);
const field=list.find(f=>f.at.join('/')==='policy/conflict/mediate');
assert.equal(field.tab,'운영');
assert.ok(canEdit(field.file));
const original=read(field.file);
const was=JSON.parse(original).policy.conflict.mediate;
const row={at:field.at,was,v:was===1?3:1,near:nearOf(JSON.parse(original),field.at)};
const changed=putSource(original,field.file,[row]);
assert.deepEqual(changed.bad,[]);
assert.ok(putSource(changed.text,field.file,[{...row,v:0}]).bad.length);
const restored=putSource(changed.text,field.file,[{...row,v:was,was:row.v}]);
assert.equal(restored.text,original);
for(const [text,expected] of [[original,was],[changed.text,row.v],[restored.text,was]]){
  const src=read('src/core/recovery.ts').replace("import rules from '../../config/recovery.json';",'const rules='+text+';')
  .replace("import text from '../../data/team-care.json';",'const text='+read('data/team-care.json')+';').replace("'../text/josa'",JSON.stringify('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(read('src/text/josa.ts'))).toString('base64')));
  const runtime=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(src)).toString('base64'));
  assert.equal(runtime.policyFor('train_joint','mediate'),expected);
}
console.log(list.length+' fields · '+was+' → '+row.v+' → '+was+' OK');
