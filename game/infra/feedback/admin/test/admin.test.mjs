import {test} from 'node:test';
import assert from 'node:assert/strict';
import { handleFeedbackAdmin } from '../worker.mjs';
import { reportRoute, routeFilter, pages } from '../map.mjs';
import { createDB, fakeIntakeRequest, feedback, fixtureId, intakeHandler,
  issueToken, mockedJWKS, ownerEnv, testOrigin } from './fixtures.mjs';

const admin = 'https://debut-feedback-admin.example.test';
const postedHtml = '<script>not markup</script>\n이 버튼이 잘려요.';
const owner = await issueToken();
const request=(path,{jwt=owner, method='GET', data, origin=admin, headers={}}={})=>new Request(admin+path,{
  method, headers:{ ...(jwt?{'Cf-Access-Jwt-Assertion':jwt}:{}),
    ...(method==='PATCH'?{Origin:origin,'Content-Type':'application/json'}:{}),...headers },
  body:method==='PATCH'?(typeof data==='string'?data:JSON.stringify(data)):undefined
});
const result = async response=>({status:response.status,...await response.json()});
const get = (path,env,opt)=>handleFeedbackAdmin(request(path,opt),env,mockedJWKS);
const patch = (id,data,env,opt={})=>get('/api/reports/'+id,env,{method:'PATCH',data,...opt});

async function sample(installAdmin=true) {
  const db = await createDB(installAdmin);
  const raw = await intakeHandler();
  const send=(report,method,path)=>raw(fakeIntakeRequest(report,method,path),{FEEDBACK_DB:db.binding,FEEDBACK_ORIGINS:testOrigin});
  const reports = [
    feedback(1,{message:postedHtml}),
    feedback(2,{page:'link',scene:'d1.dm',category:'navigation',device:{model:null,source:'unavailable'}}),
    feedback(3,{page:'post',scene:'detail',category:'interaction'}),
    feedback(4,{page:'pulse',scene:'compare',category:'writing'}),
    feedback(5,{page:'weekend',scene:'evidence',category:'writing'}),
  ];
  for (const v of reports) assert.equal((await send(v)).status,201);
  return {...db,send,env:ownerEnv(db.binding)};
}
test('unconfigured, missing and invalid Access assertions never touch data or reveal any admin route',async()=>{
  const denied = ['/', '/admin', '/styles.css','/app.js','/api/index','/api/reports','/api/reports/'+fixtureId(1)];
  let reads=0;const env=ownerEnv({prepare(){reads++;throw Error('query');}});
  for(const path of denied) assert.equal((await get(path,env,{jwt:null})).status,401);
  assert.equal((await get('/',{...env,ACCESS_OWNER_EMAILS:''})).status,503);
  assert.equal((await get('/',{...env,ACCESS_ISSUER:'https://wrong.example.test'})).status,503);
  assert.equal((await get('/api/reports',env,{jwt:await issueToken({aud:['different-aud-123']})})).status,401);
  assert.equal((await get('/api/reports',env,{jwt:await issueToken({exp:0})})).status,401);
  assert.equal((await get('/api/reports',env,{jwt:await issueToken({iss:'https://wrong.example.test'})})).status,401);
  assert.equal((await get('/api/reports',env,{jwt:await issueToken({},true)})).status,401);
  assert.equal((await get('/api/reports',env,{jwt:await issueToken({email:'other@example.test'})})).status,403);
  assert.equal(reads,0);
});
test('exact public intake schema and handler survive admin migration after initial reports',async(t)=>{
  const f=await sample(false);t.after(()=>f.db.close());
  assert.equal((await get('/api/reports',f.env)).status,503);
  await f.install();
  assert.equal((await f.send(feedback(1))).status,200);
  const rows=(await result(await get('/api/reports',f.env))).items;
  assert.equal(rows.length,5);
  assert.equal(rows.find(v=>v.id===fixtureId(1)).body,postedHtml);
  assert.equal(rows.find(v=>v.id===fixtureId(1)).category,'layout');
  assert.equal(rows.find(v=>v.id===fixtureId(1)).workflow_version,0);
  assert.equal((await f.send(feedback(1),'GET')).status,405);
  assert.equal((await f.send(feedback(1),'GET','/admin')).status,404);
});
test('reports, category, page counts, and authored paths use the same filters and fall back honestly',async(t)=>{
  const f=await sample();t.after(()=>f.db.close());
  const index=await result(await get('/api/index',f.env));
  assert.equal(index.categories.length,9);
  assert.equal(index.statusGroups.length,2);
  assert.ok(index.pages.length>40);
  assert.equal(new Set(pages.map(p=>p.id)).size,pages.length);
  assert.ok(pages.every((p,i)=>!p.parent||pages.slice(0,i).some(t=>t.id===p.parent)));
  assert.deepEqual(routeFilter('pulse-review').pairs,[{page:'pulse',scene:'review'},{page:'pulse',scene:'compare'}]);
  assert.deepEqual(reportRoute('weekend','evidence').trail,['HOME','매니저의 방','검수 자료']);
  assert.deepEqual(reportRoute('pulse','compare').trail,['PULSE','글 검수','단서 대조']);
  const a=await result(await get('/api/reports?node=home&category=layout&q=iPhone',f.env));
  assert.equal(a.total,1);assert.equal(a.pageCounts['weekly-grid'],1);
  assert.deepEqual(a.items[0].route.trail,['HOME','주간표','예상 성적표 · 첫날 주간표']);
  const b=await result(await get('/api/reports?node=pulse-review',f.env));
  assert.equal(b.total,1);assert.equal(b.items[0].id,fixtureId(4));assert.equal(b.pageCounts['pulse-compare'],1);
  const c=await result(await get('/api/reports?node=link',f.env));
  assert.equal(c.items[0].route.unknownScene,true);assert.deepEqual(c.items[0].route.trail,['LINK']);
  assert.equal(c.items[0].model,null);
  assert.equal((await get('/api/reports?group=resolved&status=unresolved',f.env)).status,400);
  assert.equal((await get('/api/reports?node=abc&offset=-1',f.env)).status,400);
  assert.equal((await result(await get('/api/reports?q=%25',f.env))).total,0);
});
test('operator reassigns, resolves, and reopens without changing original feedback; conflicts do not overwrite',async(t)=>{
  const f=await sample();t.after(()=>f.db.close());
  const id=fixtureId(1);
  const update={version:0,status:'fixed',category:'interaction',detail:'tap',duplicateOf:null};
  assert.equal((await patch(id,update,f.env,{origin:'https://elsewhere.example.test'})).status,403);
  assert.equal((await patch(id,update,f.env,{headers:{'Sec-Fetch-Site':'cross-site'}})).status,403);
  assert.equal((await patch(id,{...update,message:'edit original'},f.env)).status,400);
  assert.equal((await patch(id,{...update,detail:'clipped'},f.env)).status,400);
  assert.equal((await patch(id,' '.repeat(3000),f.env)).status,400);
  const done=await result(await patch(id,update,f.env));
  assert.equal(done.status,200);
  assert.equal(done.item.category,'layout');
  assert.equal(done.item.operator_category,'interaction');
  assert.equal(done.item.operator_detail,'tap');
  assert.equal(done.item.workflow_version,1);
  assert.equal(typeof done.item.resolved_at,'number');
  assert.equal((await patch(id,update,f.env)).status,409);
  const found=await result(await get('/api/reports?group=resolved&category=interaction&detail=tap',f.env));
  assert.deepEqual(found.items.map(r=>r.id),[id]);assert.equal(found.statusCounts.fixed,1);
  const again=await result(await patch(id,{...update,version:1,status:'retest'},f.env));
  assert.equal(again.item.resolved_at,null);assert.equal(again.item.status,'retest');
  assert.equal((await result(await get('/api/reports?group=resolved',f.env))).total,0);
});
test('duplicate references only an existing canonical report, preserving the incoming row',async(t)=>{
  const f=await sample();t.after(()=>f.db.close());
  const a=fixtureId(1), b=fixtureId(2), c=fixtureId(3);
  const dupe=duplicateOf=>({version:0,status:'duplicate',category:null,detail:null,duplicateOf});
  assert.equal((await patch(a,dupe(a),f.env)).status,400);
  assert.equal((await patch(a,dupe(fixtureId(9)),f.env)).status,409);
  assert.equal((await result(await patch(a,dupe(b),f.env))).item.duplicate_of,b);
  assert.equal((await patch(b,dupe(c),f.env)).status,409);
  assert.equal((await patch(c,dupe(a),f.env)).status,409);
  assert.equal((await result(await get('/api/reports/'+a,f.env))).item.body,postedHtml);
});
test('admin presents a private no-store shell, denies cross-origin methods, and renders message text only',async()=>{
  const env=ownerEnv(null);
  const index=await get('/admin',env);
  assert.equal(index.status,200);
  assert.match(index.headers.get('Cache-Control'),/private, no-store/);
  assert.match(index.headers.get('Content-Security-Policy'),/frame-ancestors 'none'/);
  assert.equal(index.headers.get('Access-Control-Allow-Origin'),null);
  assert.equal(index.headers.get('X-Robots-Tag'),'noindex, nofollow, noarchive');
  assert.match(await index.text(),/운영자 전용/);
  const app=await (await get('/app.js',env)).text();
  assert.match(app,/createTextNode/);
  assert.match(app,/replace\(\/\\s\+\/g/);
  assert.doesNotMatch(app,/innerHTML/);
  assert.equal((await get('/api/reports',env)).status,503);
});

test('optional screenshot is immutable on retry and only readable through authenticated image route', async t => {
  const {env,db}=await sample();
  t.after(()=>db.close());
  const raw=await intakeHandler();
  const screenshot='UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoIAAgAAUAmJaACdLoB+AADsAD+8ut//NgVzXPv9//S4P0uD9Lg/9KQAAA=';
  const send=image=>{
    const req=fakeIntakeRequest(feedback(6,{screenshot:image}));
    req.headers.set('Content-Type','application/json; capture=webp');
    return raw(req,{FEEDBACK_DB:env.FEEDBACK_DB,FEEDBACK_ORIGINS:testOrigin});
  };
  assert.equal((await send('invalid')).status,400);
  assert.equal((await send('A'.repeat(280000))).status,413);
  assert.equal((await send(screenshot)).status,201);
  assert.equal((await send(screenshot)).status,200);
  const path='/api/reports/'+fixtureId(6);
  assert.equal((await get(path+'/image',env,{jwt:null})).status,401);
  assert.equal((await get('/api/reports/'+fixtureId(1)+'/image',env)).status,404);
  assert.equal((await (await get(path,env)).json()).item.has_capture,1);
  assert.equal((await (await get('/api/reports',env)).text()).includes(screenshot),false);
  const img=await get(path+'/image',env);
  assert.match(img.headers.get('cache-control'),/no-store/);
  assert.equal(img.headers.get('content-type'),'image/webp');
  assert.equal(Buffer.from(await img.arrayBuffer()).toString('base64'),screenshot);
});
