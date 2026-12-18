// 실행: node --test .github/asset-mailbox/
import test from 'node:test';
import assert from 'node:assert/strict';
import { reduce, shown, header, renderBoard, noticesToPost, noticeBody } from './lib.mjs';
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
  assert.match(gh.store.get(1).at(-1).body, /^\[Mailbox → All\] job_relay1 r1: 검토 가능/);
  assert.match(gh.store.get(1).at(-1).body, /채택이나 게임 반영은 아니에요/);
  assert.match(gh.issues.get(1).body, /\| job_relay1 r1 \| 덱스 \| 검토 가능 \| 무트 님 \|/);
  assert.match(gh.issues.get(1).body, /^\*\*다음 차례: 무트 님 1건\*\* · 마지막 갱신 12-18 09:00 KST/m);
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
  assert.match(gh.issues.get(2).body, /\| job_roll01 r1 \| 뮤즈 \| 제작 중 \| 뮤즈 \|/);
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

test('한 건 지시: base_sha·완료 조건이 현황판에, 없어도 예전 지시는 그대로 읽힘', () => {
  const full = c(buildComment({ from: 'codex', to: 'muse', id: 'codex-full-r1', text: '요청', block: { kind: 'job', job_id: 'job_full01', revision: 1, worker: 'muse', brief: '연습실 후보', base_sha: '73a10c6', done: '1024x576 webp 한 장, 사람 없음' } }));
  const s = reduce([full, job('claude', 'codex', 'job_old001')]);
  assert.equal(s.jobs.length, 2);
  assert.equal(s.jobs[0].base_sha, '73a10c6');
  assert.equal(s.jobs[1].base_sha, '');
  const board = renderBoard(s, { channel: 'muse' });
  assert.match(board, /완료 조건: 1024x576 webp 한 장, 사람 없음/);
  assert.match(board, /\| 73a10c6 \|/);
  assert.match(board, /뮤즈 1건 · 덱스 1건|덱스 1건 · 뮤즈 1건/);
});

test('취소는 지시한 쪽만, 취소 뒤 상태는 거절, 담당에게 알림', () => {
  const list = [job('codex', 'muse', 'job_cncl01'), ev('muse', 'codex', 1, 'queued', 'job_cncl01'),
    c(buildComment({ from: 'muse', to: 'codex', id: 'muse-cancel-x', text: '취소', block: { kind: 'cancel', job_id: 'job_cncl01', revision: 1, reason: '내가 취소' } })),
    c(buildComment({ from: 'codex', to: 'muse', id: 'codex-cancel-1', text: '취소', block: { kind: 'cancel', job_id: 'job_cncl01', revision: 1, reason: '방향이 바뀜' } })),
    ev('muse', 'codex', 2, 'running', 'job_cncl01')];
  const s = reduce(list);
  assert.equal(shown(s.jobs[0]), 'canceled');
  assert.equal(s.problems.length, 2);
  const n = noticesToPost(s);
  assert.equal(n.length, 1);
  assert.match(noticeBody(n[0]), /^\[Mailbox → Muse\] job_cncl01 r1: 취소됨/);
});

test('막힘·실패는 원인과 다음 행동 한 줄, 빠지면 표시', () => {
  const bad = c(buildComment({ from: 'muse', to: 'codex', id: 'muse-fail-1', text: '실패', block: { kind: 'event', job_id: 'job_fail01', revision: 1, seq: 1, status: 'failed', message: '실패' } }));
  const good = c(buildComment({ from: 'muse', to: 'codex', id: 'muse-fail-2', text: '실패', block: { kind: 'event', job_id: 'job_fail02', revision: 1, seq: 1, status: 'failed', cause: '참조 이미지를 못 찾음', next_action: '덱스가 참조 ID를 다시 보내기' } }));
  const s = reduce([job('codex', 'muse', 'job_fail01'), bad, job('codex', 'muse', 'job_fail02'), good]);
  assert.equal(s.problems.length, 1);
  const board = renderBoard(s, { channel: 'muse' });
  assert.match(board, /원인: 참조 이미지를 못 찾음 · 다음 행동: 덱스가 참조 ID를 다시 보내기/);
  assert.match(board, /다음 차례: 덱스 2건/);
});

test('파일: 확인값만 남기고 경로·주소는 빼며, 열지 못하면 계속 파일 확인 대기', () => {
  const ready = c(buildComment({ from: 'muse', to: 'codex', id: 'muse-ready-f', text: 'ready', block: { kind: 'event', job_id: 'job_file01', revision: 1, seq: 3, status: 'ready', artifact_refs: [{ sha256: 'ab'.repeat(32), width: 1024, height: 576, mime: 'image/webp', bytes: 12345, ref: 'https://drive.example/secret' }] } }));
  const list = [job('codex', 'muse', 'job_file01'), ev('muse', 'codex', 1, 'queued', 'job_file01'), ev('muse', 'codex', 2, 'running', 'job_file01'), ready];
  let s = reduce(list);
  assert.deepEqual(Object.keys(s.jobs[0].artifact_refs[0]), ['sha256', 'width', 'height', 'mime', 'bytes']);
  assert.equal(s.problems.length, 1);
  list.push(c(buildComment({ from: 'codex', to: 'muse', id: 'codex-vfy-no', text: '못 염', block: { kind: 'verify', job_id: 'job_file01', revision: 1, seq: 3, ok: false, note: '공유 폴더에 파일이 아직 없음' } })));
  s = reduce(list);
  assert.equal(shown(s.jobs[0]), 'checking');
  assert.equal(noticesToPost(s).length, 0);
  const board = renderBoard(s, { channel: 'muse' });
  assert.match(board, /\| 파일 확인 대기 \(열지 못함\) \| 덱스 \|/);
  assert.match(board, /^- \*\*덱스 차례\*\* · job_file01 r1: .*\*\*파일 확인 대기\*\*.*열지 못함: 공유 폴더에 파일이 아직 없음/m);
});

test('모의 작업 한 건: 가짜 GitHub API로 등록·가져가기·완료·중복·취소·실패·반환 위치·비용 장치', async () => {
  const { runMock } = await import('./mock-run.mjs');
  const r = await runMock();
  for (const s of r.steps) assert.ok(s.ok, s.step);
});

test('담당이 받은 지시를 결과와 함께 옮겨 적으면 받는 쪽을 지시한 쪽으로 읽음', () => {
  const body = buildComment({ from: 'claude', to: 'codex', id: 'claude-echo-r1', text: '결과', block: { kind: 'job', job_id: 'job_echo01', revision: 1, worker: 'claude', brief: '검사 명령 한 줄' } }) + '\n\n```asset-mailbox\n' + JSON.stringify({ kind: 'event', job_id: 'job_echo01', revision: 1, seq: 1, status: 'queued' }) + '\n```\n```asset-mailbox\n' + JSON.stringify({ kind: 'event', job_id: 'job_echo01', revision: 1, seq: 2, status: 'running' }) + '\n```\n```asset-mailbox\n' + JSON.stringify({ kind: 'event', job_id: 'job_echo01', revision: 1, seq: 3, status: 'ready', message: '한 줄' }) + '\n```';
  const s = reduce([c(body)]);
  assert.equal(s.jobs[0].requested_by, 'codex');
  assert.equal(shown(s.jobs[0]), 'ready');
  assert.equal(reduce([c(buildComment({ from: 'claude', to: 'all', id: 'claude-self-1', text: 'x', block: { kind: 'job', job_id: 'job_self01', revision: 1, worker: 'claude', brief: 'x' } }))]).problems.length, 1);
});

// ── 덧붙임 (2026-12-18 둘째 정리): 실제 #260 댓글 · 수정 revision · 확인값 대조 · 한국어 머리표 · 모의 작업 숨김 ──
test('실제 뮤즈 댓글처럼 kind:"status"로 보낸 상태도 읽음', () => {
  const s = reduce([job('codex', 'muse', 'job_alias1'), c('[Muse → Codex] 접수했습니다.\n\n```asset-mailbox\n{"kind":"status","job_id":"job_alias1","revision":1,"seq":1,"status":"queued","message":"접수"}\n```')]);
  assert.equal(s.jobs[0].status, 'queued');
  assert.equal(s.problems.length, 0);
});

test('한국어 이름 머리표: [덱스 → 뮤즈] = [Codex → Muse]', () => {
  assert.deepEqual(header('[덱스 → 뮤즈] 부탁'), { from: 'codex', to: 'muse' });
  assert.deepEqual(header('[듀 -> 모두] 알림'), { from: 'claude', to: 'all' });
});

test('수정은 새 revision: 옛 revision은 교체됨, 담당은 새 것만 가져감, 옛 revision 상태는 읽지 않음', async () => {
  const { pending } = await import('./inbox.mjs');
  const list = [job('codex', 'muse', 'job_rev001', 1), ev('muse', 'codex', 1, 'queued', 'job_rev001', 1), job('codex', 'muse', 'job_rev001', 2), ev('muse', 'codex', 2, 'running', 'job_rev001', 1)];
  const s = reduce(list);
  assert.equal(shown(s.jobs.find((j) => j.revision === 1)), 'superseded');
  assert.equal(s.jobs.find((j) => j.revision === 1).status, 'queued');
  const p = pending([{ issue: { number: 1, body: '<!-- asset-mailbox:channel muse -->' }, comments: list }], { me: 'muse' });
  assert.deepEqual(p.flatMap((x) => x.open_jobs_for_me ?? []).map((x) => x.revision), [2]);
  assert.match(renderBoard(s, { channel: 'muse' }), /\| job_rev001 r1 \| 뮤즈 \| r2로 교체됨 \| — \|/);
});

test('파일 확인값(sha256)이 담당이 적은 값과 다르면 열었어도 파일 확인 대기', () => {
  const sha = 'cd'.repeat(32);
  const list = [job('codex', 'muse', 'job_sha001'), ev('muse', 'codex', 1, 'queued', 'job_sha001'), ev('muse', 'codex', 2, 'running', 'job_sha001'),
    c(buildComment({ from: 'muse', to: 'codex', id: 'muse-sha-ready', text: 'ready', block: { kind: 'event', job_id: 'job_sha001', revision: 1, seq: 3, status: 'ready', artifact_refs: [{ sha256: sha }] } })),
    c(buildComment({ from: 'codex', to: 'muse', id: 'codex-sha-bad', text: '열었음', block: { kind: 'verify', job_id: 'job_sha001', revision: 1, seq: 3, ok: true, sha256: 'ef'.repeat(32) } }))];
  assert.equal(shown(reduce(list).jobs[0]), 'checking');
  list.push(c(buildComment({ from: 'codex', to: 'muse', id: 'codex-sha-ok', text: '열었음', block: { kind: 'verify', job_id: 'job_sha001', revision: 1, seq: 3, ok: true, sha256: sha } })));
  assert.equal(shown(reduce(list).jobs[0]), 'ready');
});

test('모의 작업("mock":true)은 --mock 없이 받은편지함에 안 나옴', async () => {
  const { pending } = await import('./inbox.mjs');
  const m = c(buildComment({ from: 'codex', to: 'claude', id: 'codex-mock-live', text: '모의', block: { kind: 'job', job_id: 'job_mock_live1', revision: 1, worker: 'claude', brief: '모의', mock: true } }));
  const issue = { number: 1, body: '<!-- asset-mailbox:channel codex -->' };
  assert.deepEqual(pending([{ issue, comments: [m] }], { me: 'claude' }), []);
  assert.equal(pending([{ issue, comments: [m] }], { me: 'claude', mock: true }).flatMap((x) => x.open_jobs_for_me ?? []).length, 1);
  assert.match(renderBoard(reduce([m]), { channel: 'codex' }), /job_mock_live1 r1 \(모의\)/);
});

test('담당이 확인값을 적은 작업은 뮤즈가 아니어도 파일 확인 대기, 로컬에서 단 알림도 한 번만', async () => {
  const sha = '12'.repeat(32);
  const list = [job('codex', 'claude', 'job_file02'), ev('claude', 'codex', 1, 'queued', 'job_file02'), ev('claude', 'codex', 2, 'running', 'job_file02'),
    c(buildComment({ from: 'claude', to: 'codex', id: 'claude-file02-ready', text: 'ready', block: { kind: 'event', job_id: 'job_file02', revision: 1, seq: 3, status: 'ready', artifact_refs: [{ sha256: sha }] } }))];
  assert.equal(shown(reduce(list).jobs[0]), 'checking');
  const local = [...list, c('[Mailbox → Codex] job_file02 r1: 파일 확인 대기\n\n<!-- asset-mailbox:notice job_file02#1#3 -->')];
  assert.ok(reduce(local).notices.has('job_file02#1#3'));
  assert.ok(!reduce([...list, c('[Codex → Claude] 가짜\n<!-- asset-mailbox:notice job_file02#1#3 -->')]).notices.has('job_file02#1#3'));
});

test('inbox: [Mailbox] 알림은 소유자 계정으로 달렸어도(로컬 실행) 할 일로 넘기지 않음', async () => {
  const { pending } = await import('./inbox.mjs');
  const n = c('[Mailbox → Claude] job_x r2: 취소됨\n\n<!-- asset-mailbox:notice job_x#2#cancel -->');
  assert.deepEqual(pending([{ issue: { number: 1, body: '<!-- asset-mailbox:channel codex -->' }, comments: [n] }], { me: 'claude' }), []);
});
