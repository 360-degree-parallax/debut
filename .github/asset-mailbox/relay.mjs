// GitHub Actions에서 도는 우편함 중계. 이슈 댓글 → 상태 재계산 → 현황판(이슈 본문) 고침 → 필요한 알림만 댓글 → 댓글이 많으면 다음 이슈로 넘김.
// 실행: Actions에서는 GITHUB_TOKEN, GITHUB_REPOSITORY. 로컬은 토큰 없이 gh 로그인으로(ghFetch). ISSUE_NUMBER가 있으면 그 이슈만, 없으면 채널 표식이 있는 열린 이슈 전부.
// DRY_RUN=1이면 아무것도 쓰지 않고 할 일만 출력한다.
// 추가 비용 0원 장치: 공개 저장소가 아니면(사설 저장소는 Actions 분 단위 과금) 아무것도 안 하고 끝낸다.
// API 남은 횟수가 MIN_REMAINING보다 적으면 그 자리에서 멈춘다(GITHUB_TOKEN 한도 저장소당 시간당 1,000회).
// 댓글 본문은 JSON으로만 읽고, 셸에 넘기거나 실행하지 않는다.
import { execFileSync } from 'node:child_process';
import { reduce, noticesToPost, noticeBody, renderBoard, readIssueMeta, withBoard, ROLLOVER_AT } from './lib.mjs';

export const MIN_REMAINING = 100;
export class Stop extends Error {}

export function apiClient({ token, repo, fetchImpl = fetch, apiUrl = 'https://api.github.com', minRemaining = MIN_REMAINING }) {
  const root = apiUrl.replace(/\/$/, '');
  const base = `${root}/repos/${repo}`;
  const stats = { calls: 0, writes: 0, remaining: null };
  const call = async (method, path, body) => {
    if (stats.remaining !== null && stats.remaining < minRemaining) throw new Stop(`API 남은 횟수 ${stats.remaining}회로 기준 ${minRemaining}회 아래라 멈춤`);
    const r = await fetchImpl(`${base}${path}`, { method, headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    stats.calls++; if (method !== 'GET') stats.writes++;
    const left = r.headers?.get?.('x-ratelimit-remaining'); if (left !== null && left !== undefined && left !== '') stats.remaining = Number(left);
    if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${(await r.text()).slice(0, 200)}`);
    return r.status === 204 ? null : r.json();
  };
  return {
    stats,
    repoInfo: () => call('GET', ''),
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
    actions.push({ do: 'notice', key: n.key });
    if (!dryRun) { await gh.comment(number, noticeBody(n)); state.notices.add(n.key); }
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

// 내 컴퓨터 · Claude 세션에서 실제 이슈로 시험할 때(GITHUB_TOKEN 없음): 설치된 gh(본인 로그인)로 같은 요청을 보낸다. 토큰을 따로 두지 않는다.
export function ghFetch(url, { method = 'GET', body } = {}) {
  const path = new URL(url).pathname.replace(/^\//, '') + new URL(url).search;
  let out;
  try { out = execFileSync('gh', ['api', '-X', method, path, '--include', ...(body ? ['--input', '-'] : [])], { encoding: 'utf8', input: body, maxBuffer: 64 << 20 }); }
  catch (e) { out = String(e.stdout ?? ''); if (!out) throw e; }
  const [head, ...rest] = out.split(/\r?\n\r?\n/);
  const status = Number(/HTTP\/[\d.]+ (\d+)/.exec(head)?.[1] ?? 0);
  const left = /^x-ratelimit-remaining:\s*(\d+)/im.exec(head)?.[1] ?? null;
  const text = rest.join('\n\n');
  return Promise.resolve({ ok: status >= 200 && status < 300, status, headers: { get: (k) => (k === 'x-ratelimit-remaining' ? left : null) }, json: async () => JSON.parse(text), text: async () => text });
}

export async function main(env = process.env, { fetchImpl = env.GITHUB_ACTIONS === 'true' || env.GITHUB_API_URL ? fetch : ghFetch, log = console.log } = {}) {
  const gh = apiClient({ token: env.GITHUB_TOKEN, repo: env.GITHUB_REPOSITORY || '360-degree-parallax/debut', fetchImpl, apiUrl: env.GITHUB_API_URL || 'https://api.github.com', minRemaining: Number(env.ASSET_MAILBOX_MIN_REMAINING) || MIN_REMAINING });
  const extraLogins = String(env.ASSET_MAILBOX_LOGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const dryRun = env.DRY_RUN === '1';
  const results = [];
  try {
    const repo = await gh.repoInfo();
    if (repo.private || repo.visibility !== undefined && repo.visibility !== 'public') { log('공개 저장소가 아니라 멈춤(사설 저장소 Actions는 유료 분 단위라 추가 비용 0원 원칙에 어긋남)'); return { stopped: 'private', stats: gh.stats }; }
    const targets = env.ISSUE_NUMBER ? [Number(env.ISSUE_NUMBER)] : (await gh.openIssues()).filter((i) => readIssueMeta(i.body).channel).map((i) => i.number);
    for (const n of targets) results.push(await relayIssue(gh, n, { dryRun, extraLogins, log }));
  } catch (e) {
    if (e instanceof Stop) { log(e.message); return { stopped: 'rate', results, stats: gh.stats }; }
    throw e;
  }
  log(JSON.stringify({ api_calls: gh.stats.calls, writes: gh.stats.writes, remaining: gh.stats.remaining }));
  return { results, stats: gh.stats };
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e.message); process.exit(1); });
