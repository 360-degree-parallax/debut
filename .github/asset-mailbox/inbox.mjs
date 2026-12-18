// 내 앞으로 온 것만 보여 주는 도구. 무트 님 컴퓨터의 Claude Code 세션(또는 Codex · Muse)이 몇 분마다 돌린다.
// 사용: node .github/asset-mailbox/inbox.mjs --me claude [--done <댓글id> ...]
// - 우편함 이슈(본문에 channel 표식, 열린 것)를 gh(본인 로그인)로 읽는다. API 키는 쓰지 않는다.
// - 「→ 나」 「→ All」 댓글, 내가 작업자인 job, 나에게 온 [Mailbox] 알림 중 아직 처리 안 한 것만 출력한다.
// - 처리 표시는 두 겹: 내가 단 답 댓글의 `re-<댓글id>` 표식(이슈에 남음) + 답이 필요 없을 때 --done으로 적는 로컬 장부.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { AGENTS, header, blocks, hiddenMarks, trusted, readIssueMeta, reduce, shown } from './lib.mjs';

export function pending(issues, { me, handled = new Set() }) {
  const out = [];
  for (const { issue, comments } of issues) {
    const answered = new Set(comments.flatMap((c) => hiddenMarks(c.body).filter((m) => m.kind === 'msg' && m.value.startsWith(`${me}:re-`)).map((m) => m.value.slice(me.length + 4))));
    const state = reduce(comments, { carry: readIssueMeta(issue.body).inherit });
    for (const c of comments) {
      const who = trusted(c); const h = header(c.body);
      if (!who || !h || h.from === me) continue;
      const mine = h.to === me || h.to === 'all' || blocks(c.body).some((b) => b.ok && b.value.kind === 'job' && b.value.worker === me);
      if (!mine || answered.has(String(c.id)) || handled.has(String(c.id))) continue;
      out.push({ issue: issue.number, comment_id: c.id, url: c.html_url, from: h.from, at: c.created_at, body: c.body.slice(0, 4000) });
    }
    const myJobs = state.jobs.filter((j) => j.worker === me && !['ready', 'blocked', 'failed'].includes(j.status ?? 'requested'));
    if (myJobs.length) out.push({ issue: issue.number, open_jobs_for_me: myJobs.map((j) => ({ job_id: j.job_id, revision: j.revision, status: j.status ?? 'requested', next_seq: j.seq + 1, shown: shown(j), request: j.request_url })) });
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
  const me = arg('--me'); if (!AGENTS.has(me)) { console.error('--me는 claude·codex·muse'); process.exit(2); }
  const repo = arg('--repo') ?? '360-degree-parallax/debut';
  const ledger = path.join(os.homedir(), '.asset-mailbox', `${me}-handled.txt`);
  const done = process.argv.flatMap((a, i) => (process.argv[i - 1] === '--done' ? [a] : []));
  if (done.length) { fs.mkdirSync(path.dirname(ledger), { recursive: true }); fs.appendFileSync(ledger, done.join('\n') + '\n'); console.log(`처리함으로 적음: ${done.join(', ')}`); process.exit(0); }
  const handled = new Set(fs.existsSync(ledger) ? fs.readFileSync(ledger, 'utf8').split('\n').filter(Boolean) : []);
  const api = (p) => JSON.parse(execFileSync('gh', ['api', p], { encoding: 'utf8', maxBuffer: 64 << 20 }));
  const all = (p) => { const r = []; for (let n = 1; n <= 30; n++) { const l = api(`${p}${p.includes('?') ? '&' : '?'}per_page=100&page=${n}`); r.push(...l); if (l.length < 100) break; } return r; };
  const issues = all(`repos/${repo}/issues?state=open`).filter((i) => !i.pull_request && readIssueMeta(i.body).channel).map((issue) => ({ issue, comments: all(`repos/${repo}/issues/${issue.number}/comments`) }));
  console.log(JSON.stringify(pending(issues, { me, handled }), null, 2));
}
