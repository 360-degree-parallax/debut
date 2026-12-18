import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from './worker.mjs';

const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
const origin = 'https://game.example';
const url = 'https://feedback.example/api/reports';
function fixture(t) {
  const db = new DatabaseSync(':memory:');
  db.exec(schema);
  t.after(() => db.close());
  const env = {FEEDBACK_ORIGINS:origin,FEEDBACK_DB:{prepare(sql) { return {bind(...args) {
    const q = db.prepare(sql);
    return {run:async () => ({success:true,meta:q.run(...args)}), first:async field => q.get(...args)?.[field] ?? null};
  }}; }}};
  const post = (value, extras={}, configuration=env) => worker.fetch(new Request(url, {
    method:'POST',headers:{origin,'content-type':'application/json',...extras},
    body:typeof value==='string' ? value : JSON.stringify(value),
  }), configuration);
  return {db,env,post};
}
const report = (extras={}) => ({
  reportId:randomUUID(), message:'선택지가 잘려요.', category:'layout', page:'visual-novel', scene:'d1.meet',
  device:{model:'iPhone',source:'browser'}, screen:{width:390,height:844}, viewport:{width:844,height:390},
  gameViewport:{width:844,height:390}, orientation:'landscape', dpr:3, build:'ab123', ...extras,
});

test('stores only previewed telemetry plus a server time and unresolved default', async t => {
  const {db,post} = fixture(t);
  const r = report();
  const start = Date.now();
  const res = await post(r, {'User-Agent':'never-store-this','CF-Connecting-IP':'192.0.2.40','Referer':'https://secret.example'});
  assert.equal(res.status, 201);
  assert.equal(res.headers.get('access-control-allow-origin'), origin);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await res.json(), {accepted:true,id:r.reportId});
  const row = db.prepare('SELECT * FROM feedback_reports').get();
  assert.equal(row.status, 'unresolved');
  assert.equal(row.resolved_at, null);
  assert.equal(row.body, r.message);
  assert.equal(row.screen_height, 844);
  assert.equal(row.viewport_height, 390);
  assert.equal(row.model, 'iPhone');
  assert.ok(row.created_at >= start && row.created_at <= Date.now());
  assert.doesNotMatch(JSON.stringify(row), /never-store-this|192\.0\.2\.40|secret\.example/);
});

test('same receipt is idempotent and cannot edit the existing report', async t => {
  const {db,post} = fixture(t);
  const r = report();
  assert.equal((await post(r)).status, 201);
  const retry = await post({...r,message:'변경'});
  assert.equal(retry.status, 200);
  assert.deepEqual(await retry.json(), {accepted:true,id:r.reportId});
  assert.deepEqual(db.prepare('SELECT body FROM feedback_reports').all().map(row => row.body), [r.message]);
});

test('only exact game origin may use preflight / writes; nothing is publicly readable', async t => {
  const {env,post} = fixture(t);
  const pre = await worker.fetch(new Request(url, {method:'OPTIONS',headers:{origin,'Access-Control-Request-Method':'POST'}}), env);
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('access-control-allow-methods'), 'POST');
  assert.equal(pre.headers.get('access-control-allow-credentials'), null);
  assert.equal((await post(report(), {origin:origin+'.not-game.example'})).status, 403);
  assert.equal((await worker.fetch(new Request(url), env)).status, 403);
  assert.equal((await worker.fetch(new Request(url, {headers:{origin}}), env)).status, 405);
  assert.equal((await worker.fetch(new Request('https://feedback.example/admin', {headers:{origin}}), env)).status, 404);
  assert.equal((await post(report(), {}, {FEEDBACK_ORIGINS:origin})).status, 503);
});

test('wrong content, forbidden fields, malformed device data and byte overruns fail before storage', async t => {
  const {db,post} = fixture(t);
  for (const extra of [
    {account:'private'},{rawUserAgent:'no'},{scene:'https://url.invalid'},{message:' '},{message:'a'.repeat(1001)},
    {message:'a\u0000b'},{category:'unexpected'},{page:'private-page'},{device:{source:'unavailable',model:'Pixel'}},
    {device:{source:'browser',model:'x',ip:'x'}},{viewport:{width:0,height:390}},{orientation:'portrait'},{dpr:64},{build:'test/secret'},
  ]) assert.equal((await post(report(extra))).status, 400, JSON.stringify(extra));
  assert.equal((await post('{')).status, 400);
  assert.equal((await post(report(), {'content-type':'text/plain'})).status, 415);
  assert.equal((await post('x'.repeat(8193))).status, 413);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM feedback_reports').get().n, 0);
});

test('caps new requests without identifying reporters, but acknowledges accepted retries', async t => {
  const {db,post}=fixture(t);
  const r=report();
  assert.equal((await post(r)).status,201);
  const trials=await Promise.all(Array.from({length:60},()=>post(report())));
  assert.equal(trials.filter(res=>res.status===201).length,59);
  assert.equal(trials.find(res=>res.status===429).headers.get('retry-after'),'60');
  assert.equal((await post(r)).status,200);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM feedback_reports').get().n,60);
});

test('database failures never return a receipt or leak details',async t=>{
  const {post}=fixture(t);
  const res=await post(report(),{}, {FEEDBACK_ORIGINS:origin,FEEDBACK_DB:{prepare(){throw Error('secret');}}});
  assert.equal(res.status,503);
  assert.deepEqual(await res.json(),{error:'unconfirmed'});
});
