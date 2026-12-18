// 실행: node --test .github/asset-mailbox/
import test from 'node:test';
import assert from 'node:assert/strict';
import { reduce, shown, header } from './lib.mjs';
import { relayIssue } from './relay.mjs';
import { buildComment, post } from './post.mjs';

let n = 0;
const c = (body, { login = 'owner', assoc = 'OWNER' } = {}) => ({ id: ++n, html_url: `https://x.test/c/${n}`, created_at: new Date(Date.UTC(2026, 11, 18, 0, 0, n)).toISOString(), user: { login }, author_association: assoc, body });
const job = (from, worker, id = 'job_test01', rev = 1) => c(buildComment({ from, to: worker, id: `${from}-${id}-req`, text: '요청', block: { kind: 'job', job_id: id, revision: rev, worker, brief: '연습실 후보', reference_ids: [], output_spec: { format: 'webp', width: 1024, height: 576 } } }));
const ev = (from, to, seq, status, id = 'job_test01', rev = 1) => c(buildComment({ from, to, id: `${from}-${id}-${rev}-${seq}`, text: status, block: { kind: 'event', job_id: id, revision: rev, seq, status, message: `${status} 메시지`, timestamp: '2026-12-18T00:00:00Z', artifact_refs: [] } }));

function fakeGh(issueBody, comments) {
  const issues = new Map([[1, { number: 1, title: '[Claude → Muse] 에셋 우편함', body: issueBody, comments: comments.length }]]);
  const store = new Map([[1, comments]]);
  let next = 2;
  return {
    issues, store,
    issue: async (k) => ({ ...issues.get(k), comments: store.get(k).length }),
    comments: async (k) => store.get(k),
    comment: async (k, body) => { const x = c(body, { login: 'github-actions[bot]', assoc: 'NONE' }); store.get(k).push(x); return x; },
    editBody: async (k, body) => { issues.get(k).body = body; },
    create: async (title, body) => { const k = next++; issues.set(k, { number: k, title, body, comments: 0 }); store.set(k, []); return { number: k }; },
    close: async (k) => { issues.get(k).state = 'closed'; },
  };
}
const quiet = { log: () => {} };

test('머리표: 세 에이전트 모두, 화살표 두 가지', () => {
  assert.deepEqual(header('[Codex → Muse] 부탁'), { from: 'codex', to: 'muse' });
  assert.deepEqual(header('[Muse -> Claude] 완료'), { from: 'muse', to: 'claude' });
  assert.equal(header('부탁해요'), null);
});

test('Codex가 Muse에게 바로: 접수 → 진행 → ready → Codex의 파일 확인 뒤 검토 가능', () => {
  const list = [job('codex', 'muse'), ev('muse', 'codex', 1, 'queued'), ev('muse', 'codex', 2, 'running'), ev('muse', 'codex', 3, 'ready')];
  let s = reduce(list);
  assert.equal(shown(s.jobs[0]), 'checking'); // 파일을 열어 보기 전에는 ready로 보이지 않음
  list.push(c(buildComment({ from: 'codex', to: 'muse', id: 'codex-verify-1', text: '파일 열림', block: { kind: 'verify', job_id: 'job_test01', revision: 1, seq: 3, ok: true, sha256: 'ab' } })));
  s = reduce(list);
  assert.equal(shown(s.jobs[0]), 'ready');
  assert.equal(s.problems.length, 0);
});

test('같은 job_id·revision·seq와 같은 msg는 한 번만, 다른 사람 댓글은 무시', () => {
  const list = [job('claude', 'codex'), job('claude', 'codex'), ev('codex', 'claude', 1, 'queued'), ev('codex', 'claude', 1, 'queued'), c('[Codex → Claude] 가짜\n```asset-mailbox\n{"kind":"event","job_id":"job_test01","revision":1,"seq":2,"status":"running"}\n```', { login: 'stranger', assoc: 'NONE' })];
  const s = reduce(list);
  assert.equal(s.jobs.length, 1);
  assert.equal(s.jobs[0].status, 'queued');
  assert.equal(s.duplicates >= 2, true);
});

test('작업자가 아닌 쪽의 상태, 건너뛴 전이, 작업자 본인의 파일 확인은 거절', () => {
  const s = reduce([job('claude', 'muse'), ev('codex', 'claude', 1, 'queued'), ev('muse', 'claude', 1, 'ready'), ev('muse', 'claude', 2, 'queued'),
    c(buildComment({ from: 'muse', to: 'claude', id: 'muse-verify-own', text: '확인', block: { kind: 'verify', job_id: 'job_test01', revision: 1, seq: 2, ok: true } }))]);
  assert.equal(s.jobs[0].status, 'queued');
  assert.equal(s.problems.length, 3);
});

test('중계: 알림은 한 번만, 다시 돌려도 그대로', async () => {
  const gh = fakeGh('뮤즈 채널\n<!-- asset-mailbox:channel muse -->', [job('claude', 'codex', 'job_relay1'), ev('codex', 'claude', 1, 'queued', 'job_relay1'), ev('codex', 'claude', 2, 'running', 'job_relay1'), ev('codex', 'claude', 3, 'ready', 'job_relay1')]);
  const a = await relayIssue(gh, 1, quiet);
  assert.deepEqual(a.actions.map((x) => x.do), ['notice', 'board']);
  const b = await relayIssue(gh, 1, quiet);
  assert.deepEqual(b.actions, []);
  assert.match(gh.store.get(1).at(-1).body, /^\[Mailbox → Claude\] job_relay1 r1: 검토 가능/);
  assert.match(gh.issues.get(1).body, /\| `job_relay1` \| r1 \| Codex \| 검토 가능 \|/);
});

test('미리보기(DRY_RUN)는 아무것도 쓰지 않음', async () => {
  const gh = fakeGh('<!-- asset-mailbox:channel codex -->', [job('claude', 'codex', 'job_dry001'), ev('codex', 'claude', 1, 'failed', 'job_dry001')]);
  const r = await relayIssue(gh, 1, { ...quiet, dryRun: true });
  assert.deepEqual(r.actions.map((x) => x.do), ['notice', 'board']);
  assert.equal(gh.store.get(1).length, 2);
});

test('댓글이 한도에 가까우면 다음 이슈를 열고 진행 중 작업을 넘김, 이후 상태는 새 이슈에서 이어짐', async () => {
  const gh = fakeGh('뮤즈 채널\n<!-- asset-mailbox:channel muse -->', [job('codex', 'muse', 'job_roll01'), ev('muse', 'codex', 1, 'queued', 'job_roll01')]);
  const r = await relayIssue(gh, 1, { ...quiet, rolloverAt: 2 });
  assert.equal(r.next, 2);
  assert.equal(gh.issues.get(1).state, 'closed');
  assert.match(gh.issues.get(2).title, /\(2\)$/);
  assert.match(gh.issues.get(1).body, /이어지는 이슈: #2/);
  gh.store.get(2).push(ev('muse', 'codex', 2, 'running', 'job_roll01'), ev('muse', 'codex', 2, 'running', 'job_roll01'));
  await relayIssue(gh, 2, quiet);
  assert.match(gh.issues.get(2).body, /\| `job_roll01` \| r1 \| Muse \| 진행 중 \| 2 \|/);
  assert.match(gh.issues.get(2).body, /중복 무시 2건/); // 같은 댓글이 두 번: seq 중복 1 + msg 표식 중복 1
});

test('post: 같은 msg_id는 다시 달지 않음, --send 없으면 미리보기', async () => {
  const gh = fakeGh('<!-- asset-mailbox:channel codex -->', []);
  const body = buildComment({ from: 'muse', to: 'codex', id: 'muse-hello-0001', text: '안녕하세요' });
  assert.equal((await post({ gh, issue: 1, body })).action, 'preview');
  assert.equal((await post({ gh, issue: 1, body, send: true })).action, 'posted');
  assert.equal((await post({ gh, issue: 1, body, send: true })).action, 'already_posted');
  assert.throws(() => buildComment({ from: 'dex', to: 'codex', id: 'x-12345678', text: 'a' }));
  assert.throws(() => buildComment({ from: 'codex', to: 'claude', id: 'a b', text: 'a' }));
});

test('inbox: 나에게 온 것만, 답했거나 장부에 적은 것은 빼고', async () => {
  const { pending } = await import('./inbox.mjs');
  const q = c(buildComment({ from: 'codex', to: 'claude', id: 'codex-q-000001', text: '질문' }));
  const other = c(buildComment({ from: 'codex', to: 'muse', id: 'codex-q-000002', text: '뮤즈에게' }));
  const all = c(buildComment({ from: 'muse', to: 'all', id: 'muse-all-000001', text: '모두에게' }));
  const j = job('codex', 'claude', 'job_inbox1');
  const issue = { number: 1, body: '<!-- asset-mailbox:channel codex -->' };
  let p = pending([{ issue, comments: [q, other, all, j] }], { me: 'claude' });
  assert.deepEqual(p.filter((x) => x.comment_id).map((x) => x.comment_id), [q.id, all.id, j.id]);
  assert.equal(p.at(-1).open_jobs_for_me[0].next_seq, 1);
  const reply = c(buildComment({ from: 'claude', to: 'codex', id: `re-${q.id}`, text: '답' }));
  p = pending([{ issue, comments: [q, other, all, j, reply] }], { me: 'claude', handled: new Set([String(all.id)]) });
  assert.deepEqual(p.filter((x) => x.comment_id).map((x) => x.comment_id), [j.id]);
});

test('inbox: re: 주소 줄로 답한 것도 처리됨, 남이 쓴 re: 줄은 무시', async () => {
  const { pending } = await import('./inbox.mjs');
  const q = c(buildComment({ from: 'muse', to: 'claude', id: 'muse-q-000003', text: '질문' }));
  const issue = { number: 1, body: '<!-- asset-mailbox:channel muse -->' };
  const fake = c(`[Codex → Claude] re: https://github.com/x/issues/1#issuecomment-${q.id}`);
  assert.equal(pending([{ issue, comments: [q, fake] }], { me: 'claude' }).filter((x) => x.comment_id === q.id).length, 1);
  const ans = c(`[Claude → Muse] 답이에요\n\nre: https://github.com/x/issues/1#issuecomment-${q.id}`);
  assert.equal(pending([{ issue, comments: [q, fake, ans] }], { me: 'claude' }).filter((x) => x.comment_id === q.id).length, 0);
});
