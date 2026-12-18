// GitHub Actions에서 도는 우편함 중계. 이슈 댓글 → 상태 재계산 → 현황판(이슈 본문) 고침 → 필요한 알림만 댓글 → 댓글이 많으면 다음 이슈로 넘김.
// 실행: GITHUB_TOKEN, GITHUB_REPOSITORY 필요. ISSUE_NUMBER가 있으면 그 이슈만, 없으면 채널 표식이 있는 열린 이슈 전부.
// DRY_RUN=1이면 아무것도 쓰지 않고 할 일만 출력한다.
import { reduce, noticesToPost, noticeBody, renderBoard, readIssueMeta, withBoard, ROLLOVER_AT } from './lib.mjs';

export function apiClient({ token, repo, fetchImpl = fetch }) {
  const base = `https://api.github.com/repos/${repo}`;
  const call = async (method, path, body) => {
    const r = await fetchImpl(`${base}${path}`, { method, headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${(await r.text()).slice(0, 200)}`);
    return r.status === 204 ? null : r.json();
  };
  return {
    issue: (n) => call('GET', `/issues/${n}`),
    openIssues: async () => { const all = []; for (let p = 1; p <= 10; p++) { const l = await call('GET', `/issues?state=open&per_page=100&page=${p}`); all.push(...l); if (l.length < 100) break; } return all.filter((i) => !i.pull_request); },
    comments: async (n) => { const all = []; for (let p = 1; p <= 30; p++) { const l = await call('GET', `/issues/${n}/comments?per_page=100&page=${p}`); all.push(...l); if (l.length < 100) break; } return all; },
    comment: (n, body) => call('POST', `/issues/${n}/comments`, { body }),
    editBody: (n, body) => call('PATCH', `/issues/${n}`, { body }),
    create: (title, body) => call('POST', '/issues', { title, body }),
    close: (n) => call('PATCH', `/issues/${n}`, { state: 'closed', state_reason: 'completed' }),
  };
}

export async function relayIssue(gh, number, { dryRun = false, extraLogins = [], rolloverAt = ROLLOVER_AT, log = console.log } = {}) {
  const issue = await gh.issue(number);
  const meta = readIssueMeta(issue.body);
  if (!meta.channel) return { number, skipped: '채널 표식 없음' };
  if (meta.next) return { number, skipped: `#${meta.next}로 넘어간 이슈` };
  const comments = await gh.comments(number);
  const state = reduce(comments, { carry: meta.inherit, extraLogins });
  const actions = [];
  for (const n of noticesToPost(state)) {
    const to = n.job.requested_by === n.job.worker ? 'all' : n.job.requested_by;
    actions.push({ do: 'notice', key: n.key });
    if (!dryRun) { await gh.comment(number, noticeBody(n, to)); state.notices.add(n.key); }
  }
  let board = renderBoard(state, { channel: meta.channel, prev: meta.prev });
  const total = (issue.comments ?? comments.length) + actions.length;
  if (total >= rolloverAt) {
    actions.push({ do: 'rollover' });
    if (!dryRun) {
      const carry = readIssueMeta(board).carry;
      const base = issue.title.replace(/\s*\(\d+\)$/, '');
      const nth = (Number(/\((\d+)\)$/.exec(issue.title)?.[1]) || 1) + 1;
      const head = String(issue.body ?? '').replace(/<!-- asset-mailbox:board:start -->[\s\S]*?<!-- asset-mailbox:board:end -->/, '').replace(/<!-- asset-mailbox:(prev|inherit|next) [^>]*-->\n?/g, '').trimEnd();
      const created = await gh.create(`${base} (${nth})`, `${head}\n\n이전 이슈 #${number}에서 이어집니다. 진행 중이던 작업은 아래 현황판으로 넘겨받았어요.\n<!-- asset-mailbox:prev ${number} -->\n<!-- asset-mailbox:inherit ${Buffer.from(JSON.stringify(carry)).toString('base64')} -->\n`);
      await gh.comment(number, `[Mailbox → All] 댓글이 많아 #${created.number}에서 이어 갑니다. 새 요청과 상태는 그쪽에 달아 주세요.\n\n<!-- asset-mailbox:notice rollover -->`);
      board = renderBoard(state, { channel: meta.channel, prev: meta.prev, next: created.number }).replace('<!-- asset-mailbox:board:end -->', `<!-- asset-mailbox:next ${created.number} -->\n<!-- asset-mailbox:board:end -->`);
      await gh.editBody(number, withBoard(issue.body, board));
      await gh.close(number);
      await relayIssue(gh, created.number, { dryRun, extraLogins, rolloverAt, log });
      return { number, actions, next: created.number };
    }
  }
  const newBody = withBoard(issue.body, board);
  if (newBody !== issue.body) { actions.push({ do: 'board' }); if (!dryRun) await gh.editBody(number, newBody); }
  log(JSON.stringify({ number, channel: meta.channel, jobs: state.jobs.length, duplicates: state.duplicates, problems: state.problems.length, actions }));
  return { number, actions, state };
}

export async function main(env = process.env) {
  const gh = apiClient({ token: env.GITHUB_TOKEN, repo: env.GITHUB_REPOSITORY });
  const extraLogins = String(env.ASSET_MAILBOX_LOGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const dryRun = env.DRY_RUN === '1';
  const targets = env.ISSUE_NUMBER ? [Number(env.ISSUE_NUMBER)] : (await gh.openIssues()).filter((i) => readIssueMeta(i.body).channel).map((i) => i.number);
  for (const n of targets) await relayIssue(gh, n, { dryRun, extraLogins });
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e.message); process.exit(1); });
