import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

export const testIssuer = 'https://debut-fixture.cloudflareaccess.com';
export const testAudience = 'abcde1234567890-test';
const issuerResponse = testIssuer + '/cdn-cgi/access/certs';
const signAlgorithm = { name:'RSASSA-PKCS1-v1_5', modulusLength:2048,
  publicExponent:new Uint8Array([1,0,1]), hash:'SHA-256' };
const signKey = await crypto.subtle.generateKey(signAlgorithm,true,['sign','verify']);
const jwk = {...await crypto.subtle.exportKey('jwk',signKey.publicKey),kid:'fixture',alg:'RS256',use:'sig'};
const b64 = v => Buffer.from(v).toString('base64url');
export async function issueToken(changes={}, badSignature=false) {
  const now = Math.floor(Date.now()/1000);
  const header = b64(JSON.stringify({ alg:'RS256',kid:'fixture' }));
  const data = b64(JSON.stringify({iss:testIssuer,aud:[testAudience],sub:'user-fixture',
    email:'owner@example.test',iat:now-15,exp:now+900,...changes}));
  const message = header+'.'+data;
  const signed = new Uint8Array(await crypto.subtle.sign(signAlgorithm,signKey.privateKey,new TextEncoder().encode(message)));
  if (badSignature) signed[17] ^= 1;
  return message+'.'+b64(signed);
}
export function mockedJWKS(url) {
  if (url !== issuerResponse) throw new Error('Unexpected network route');
  return Promise.resolve(Response.json({keys:[jwk]}));
}
const intakeFile = file => process.env.DEBUT_FEEDBACK_INTAKE_DIR
  ? pathToFileURL(resolve(process.env.DEBUT_FEEDBACK_INTAKE_DIR,file))
  : new URL('../../'+file,import.meta.url);
const adminMigration = new URL('../migrations/0002_workflow.sql',import.meta.url);

export async function createDB(installAdmin=true) {
  const db = new DatabaseSync(':memory:');
  db.exec(await readFile(intakeFile('schema.sql'),'utf8'));
  const runner=(stmt,args)=>({
    async first(col) { const row=stmt.get(...args);return (col?row?.[col]:row)??null; },
    async all() {return {success:true,results:stmt.all(...args)};},
    async run() {return {success:true, meta:{changes:stmt.run(...args).changes}};},
    bind(...vals) {return runner(stmt,vals);},
  });
  const binding={
    prepare(sql) {return runner(db.prepare(sql),[]);},
    async batch(prepared) {
      db.exec('BEGIN');
      try {
        // Statement execution occurs synchronously before promises resolve.
        const results=await Promise.all(prepared.map(q=>q.all()));
        db.exec('COMMIT');return results;
      } catch(e) {db.exec('ROLLBACK');throw e;}
    },
  };
  async function install() { db.exec(await readFile(adminMigration,'utf8')); db.exec(await readFile(new URL('0003_screenshot.sql',adminMigration),'utf8')); }
  if (installAdmin) await install();
  return {db,install,binding};
}

export const testOrigin = 'https://game.example.test';
export const fixtureId = n => '01234567-89ab-4cde-8fab-01234567890'+n;
export function feedback(n, partial={}) {
  return {reportId:fixtureId(n),message:'재현용 테스트 제보 '+n,category:'layout',page:'weekly-planner',scene:'grid',
    device:{model:'iPhone 테스트',source:'manual'},screen:{width:844,height:390},viewport:{width:844,height:390},
    gameViewport:{width:808,height:360},orientation:'landscape',dpr:3,build:'test-build',...partial};
}
export const fakeIntakeRequest = (r, method='POST', path='/api/reports') =>
  new Request('https://intake.example.test'+path,{method,headers:{ Origin:testOrigin,'Content-Type':'application/json'},
    body:method==='GET'?undefined:JSON.stringify(r)});
export async function intakeHandler() { return (await import(intakeFile('worker.mjs').href)).default.fetch; }
export const ownerEnv = binding=>({ACCESS_ISSUER:testIssuer,ACCESS_AUDIENCE:testAudience,
  ACCESS_OWNER_EMAILS:'OWNER@EXAMPLE.TEST',FEEDBACK_DB:binding});
