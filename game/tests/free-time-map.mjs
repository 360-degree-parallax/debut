// node tests/free-time-map.mjs · 이벤트맵 숫자 편집, 게임 자동 선택, 복구 확인
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {fields,fieldProblems} from '../tools/event-tool/fields.mjs';
import {nearOf,putSource} from '../tools/source-edit.mjs';
const read=file=>readFileSync(file,'utf8');
const list=fields().filter(f=>f.file==='config/free-time.json');
assert.deepEqual(fieldProblems(),[]);
const field=list.find(f=>f.at.join('/')==='quiet');
assert.equal(field.tab,'운영');
const original=read(field.file);
const was=JSON.parse(original).quiet;
const row={at:field.at,was,v:was===0?1:0,near:nearOf(JSON.parse(original),field.at)};
const changed=putSource(original,field.file,[row]);
assert.deepEqual(changed.bad,[]);
assert.ok(putSource(changed.text,field.file,[{...row,v:2}]).bad.length);
const restored=putSource(changed.text,field.file,[{...row,v:was,was:row.v}]);
assert.equal(restored.text,original);
const code=src=>'data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(src)).toString('base64');
const recovery=code(read('src/core/recovery.ts').replace("import rules from '../../config/recovery.json';",'const rules='+read('config/recovery.json')+';')
  .replace("import text from '../../data/team-care.json';",'const text='+read('data/team-care.json')+';').replace("'../text/josa'",JSON.stringify('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(read('src/text/josa.ts'))).toString('base64'))));
const discovery=conf=>code(read('src/core/discovery.ts')
  .replace("import rules from '../../config/weekend-free.json';",'const rules='+conf+';')
  .replace("import notes from '../../data/practice-notes.json';",'const notes='+read('data/practice-notes.json')+';')
  .replace("'./rng'",JSON.stringify(code('export function hashStr'+read('src/core/rng.ts').split('export function hashStr')[1])))
  .replace("'./recovery'",JSON.stringify(recovery)));
const weekend=read('config/weekend-free.json');
for(const [text,expected] of [[original,was],[changed.text,row.v],[restored.text,was]]){
  const runtime=await import(code(read('src/core/free-time.ts')
    .replace("import balance from '../../config/free-time.json';",'const balance='+text+';')
    .replace("'./discovery'",JSON.stringify(discovery(weekend)))
    .replace("'./recovery'",JSON.stringify(recovery))));
  const m={state:{mental:100,stamina:100},broadcast:{phase:'quiet',until:15}};
  assert.equal(runtime.autoMember(m,10).action,Object.keys(runtime.actions)[expected]);
}
console.log(list.length+' fields · '+was+' → '+row.v+' → '+was+' OK');

const outdoor=fields().filter(f=>f.file==='config/weekend-free.json');
const destination=outdoor.find(f=>f.at.join('/')==='broadcast');
assert.equal(destination.tab,'운영');
const orig=JSON.parse(weekend).broadcast;
const change={at:destination.at,was:orig,v:(orig+1)%4,near:nearOf(JSON.parse(weekend),destination.at)};
const revised=putSource(weekend,destination.file,[change]);
assert.deepEqual(revised.bad,[]);
const undo=putSource(revised.text,destination.file,[{...change,was:change.v,v:orig}]);
assert.equal(undo.text,weekend);
for(const [src,expected] of [[weekend,orig],[revised.text,change.v],[undo.text,orig]]){
  const runtime=await import(discovery(src));
  assert.equal(runtime.preference({broadcast:{phase:'quiet',until:15}},10).place,expected);
}
console.log(outdoor.length+' weekend fields · '+orig+' → '+change.v+' → '+orig+' OK');
