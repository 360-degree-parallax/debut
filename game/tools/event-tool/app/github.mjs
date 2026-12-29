// 저장한 뒤의 상태: 「올리는 중」 → 「검토 중」 → 「게임에 들어갔어요」. GitHub에서 확인한 것만 올려 적는다.
//   검토 중 = 저장한 파일 이름이 든 PR이 있다. 게임에 들어갔어요 = main에 병합했고, 게임 자료에 들어갔고, 그 커밋이 든 배포(pages.yml)가 성공했다.
// 확인하지 못하면(연결 · 횟수 제한) 앞서 확인한 상태를 그대로 둔다. 모르는 것을 「게임에 들어갔어요」라고 적지 않는다.
import { h } from './dom.mjs';
import { saveSent, sentInfo, sentNow } from './state.mjs';
import { syncTop } from './frame.mjs';

const REPO = 'https://github.com/360-degree-parallax/debut', API = 'https://api.github.com/repos/360-degree-parallax/debut';
const get = async (path) => {
  const r = await fetch(API + path, { headers: { accept: 'application/vnd.github+json' } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('GitHub ' + r.status);
  return r.json();
};
/** 파일 이름이 든 PR. GitHub에서 새 파일을 올리면 첫 커밋 글과 PR 제목에 파일 이름이 들어간다 */
async function find(rec) {
  const list = (await get('/pulls?state=all&sort=created&direction=desc&per_page=10')) ?? [];
  for (const p of list.filter((p) => Date.parse(p.created_at) >= rec.at - 600000).slice(0, 5)) {
    if (`${p.title} ${p.body ?? ''}`.includes(rec.file) || ((await get(`/pulls/${p.number}/commits`)) ?? []).some((c) => c.commit.message.includes(rec.file))) return p;
  }
  return null;
}
async function look(rec) {
  const pr = rec.pr ? await get(`/pulls/${rec.pr}`) : await find(rec);
  if (!pr) return { ...rec, note: rec.pr ? rec.note : 'PR을 아직 찾지 못했어요.' };
  if (!pr.merged_at && pr.state === 'closed') return { ...rec, pr: null, stage: 'sent', closed: true, note: `PR #${pr.number}은 병합하지 않고 닫혔어요.` };
  const review = (note = '') => ({ ...rec, closed: false, pr: pr.number, stage: 'review', note });
  if (!pr.merged_at) return review();
  if (pr.base.ref !== 'main') return review('main이 아닌 가지에 병합했어요.');
  const sha = pr.merge_commit_sha;
  // 넣지 못한 파일은 받는 곳에 그대로 남는다
  if (await get(`/contents/04-scenario/event-inbox/${encodeURIComponent(rec.file)}?ref=${sha}`)) return review('병합했지만 게임 자료에 들어가지 않았어요.');
  const head = (await get('/actions/workflows/pages.yml/runs?branch=main&status=success&per_page=1'))?.workflow_runs?.[0]?.head_sha;
  if (head && (head === sha || ['ahead', 'identical'].includes((await get(`/compare/${sha}...${head}`))?.status))) return { ...review(), stage: 'live' };
  return review('병합했어요. 배포는 아직 확인되지 않았어요.');
}
let busy = false, last = 0;
/** 화면에 돌아오거나 저장 창을 열 때. 로그인 없는 조회는 한 시간에 60번이라 1분에 한 번만(force = 「상태 확인」) */
async function checkSent(force) {
  const rec = sentInfo();
  if (!rec?.file || rec.stage === 'live' || busy || !force && Date.now() - last < 60000) return;
  busy = true; last = Date.now();
  let next = null;
  try { next = await look(rec); } catch { next = { ...rec, note: '지금은 GitHub에서 확인할 수 없어요.' }; }
  busy = false;
  if (sentInfo()?.file !== rec.file) return; // 그사이 새로 저장했다
  saveSent(next); syncTop();
}
addEventListener('focus', () => checkSent());

/** n = 내 변경 수. 지금 내용이 올린 것과 같거나(또는 게임에 들어가 비었거나) 할 때만 올린 것의 상태를 말한다.
    live = 배포 확인, review = PR 있음, sent = GitHub 화면을 열었고 PR은 아직 못 찾음, '' = 안 올림(닫힌 PR 포함) */
function sendState(n) {
  const rec = sentInfo();
  if (rec?.pr && (sentNow() || !n)) return rec.stage === 'live' ? 'live' : 'review';
  return n && sentNow() && !rec?.closed ? 'sent' : '';
}
const SENT = { live: '게임에 들어갔어요', review: '검토 중', sent: '올리는 중', '': 'GitHub에는 아직 안 올렸어요' };
/** 저장 창의 상태 줄. 올린 적이 없으면 없다. 검토 중에는 PR 보기가 가장 큰 단추다 */
function sendLine(n) {
  const rec = sentInfo();
  if (!rec?.file) return null;
  const at = sendState(n);
  return h('div.sendst', { role: 'status' }, h('b', {}, SENT[at]), rec.note && h('span', {}, rec.note),
    rec.pr && h('a.btn.' + (at === 'review' ? 'main' : 'soft'), { href: `${REPO}/pull/${rec.pr}`, target: '_blank', rel: 'noopener' }, at === 'review' ? `PR #${rec.pr} 보기` : `PR #${rec.pr}`),
    rec.stage !== 'live' && h('button.btn.line', { onclick: () => checkSent(true) }, '상태 확인'));
}

export { REPO, checkSent, get, sendLine, sendState };
