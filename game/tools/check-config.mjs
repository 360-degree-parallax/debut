// config 값마다 status · source가 있는지, fixtures가 시험전용인지, 데이터 사본이 원본과 같은지 검사.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { badMoods } from './mood-check.mjs';
const ok = new Set(['확정', '승인대기', '가안']);
const rules = JSON.parse(readFileSync(new URL('../config/rules.json', import.meta.url), 'utf8'));
const errs = [];
function walk(o, path) {
  for (const [k, v] of Object.entries(o)) {
    if (k.startsWith('_')) continue;
    if (v && typeof v === 'object' && 'value' in v) {
      if (!ok.has(v.status)) errs.push(`${path}${k}: status 없음/틀림 (${v.status})`);
      if (!v.source) errs.push(`${path}${k}: source 없음`);
    } else if (v && typeof v === 'object') walk(v, `${path}${k}.`);
    else errs.push(`${path}${k}: {value,status,source} 모양이 아님`);
  }
}
walk(rules, '');
const fx = JSON.parse(readFileSync(new URL('../fixtures/test-start.json', import.meta.url), 'utf8'));
if (fx.status !== '시험전용') errs.push('fixtures/test-start.json: status가 시험전용이 아님');
const memberWork = JSON.parse(readFileSync(new URL('../data/member-work.json', import.meta.url), 'utf8'));
if (!ok.has(memberWork.status)) errs.push('data/member-work.json: status 없음/틀림');
for (const key of ['seed','session','budget','block','release']) {
  if (!rules.memberWork?.[key]?.value) errs.push('memberWork.' + key + ': 설정 없음');
}
const nb = JSON.parse(readFileSync(new URL('../data/notebook.json', import.meta.url), 'utf8'));
if (!ok.has(nb.status)) errs.push('data/notebook.json: status 없음/틀림');
const nbui = JSON.parse(readFileSync(new URL('../data/notebook-ui.json', import.meta.url), 'utf8'));
if (!ok.has(nbui.status)) errs.push('data/notebook-ui.json: status 없음/틀림');
const hand = JSON.parse(readFileSync(new URL('../data/hand.json', import.meta.url), 'utf8'));
if (!ok.has(hand.status)) errs.push('data/hand.json: status 없음/틀림');
const opn = JSON.parse(readFileSync(new URL('../data/opening.json', import.meta.url), 'utf8'));
if (!ok.has(opn.status)) errs.push('data/opening.json: status 없음/틀림');
const life = JSON.parse(readFileSync(new URL('../data/life.json', import.meta.url), 'utf8'));
if (!ok.has(life.status)) errs.push('data/life.json: status 없음/틀림');
const feed = JSON.parse(readFileSync(new URL('../data/feed.json', import.meta.url), 'utf8'));
if (!ok.has(feed.status)) errs.push('data/feed.json: status 없음/틀림');
for (const f of ['member-colors', 'asks', 'raising', 'bgm', 'bonds', 'naming', 'concepts', 'alumni', 'followups', 'today', 'tutorial', 'expression-alias', 'songs', 'pressure', 'support', 'budget', 'dorm', 'signpost', 'talk-ui', 'talk-rewards', 'shop-ui', 'feed-ui', 'vigor-ui', 'aichat-ui', 'aichat-safety', 'script-log-ui', 'return-loop', 'notebook-pages', 'notebook-notes', 'post-ui', 'ambience', 'sound-ui', 'edition-ui']) {
  const j = JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url), 'utf8'));
  if (!ok.has(j.status)) errs.push(`data/${f}.json: status 없음/틀림`);
}
errs.push(...badMoods());
try { execFileSync('node', [fileURLToPath(new URL('./sync-data.mjs', import.meta.url)), '--check'], { stdio: 'inherit' }); }
catch { errs.push('데이터 사본이 원본과 다름'); }
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
console.log('config 검사 통과');
