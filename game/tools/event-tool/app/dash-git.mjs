// 대시보드의 GitHub 자료: 검사 · 배포 · 최근 병합 · 열린 PR의 충돌. 로그인 없는 조회는 한 시간에 60번이라 10분에 한 번만 읽는다.
// 읽지 못하면 앞서 읽은 것과 그 시각을 그대로 둔다. 한 번도 못 읽었으면 null이고 화면은 「확인 못 함」이라고 적는다.
import { get } from './github.mjs';

const KEY = 'debut.tool.git', EVERY = 600000;
let kept = (() => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } })(), busy = false, failed = 0;
const day = (t) => Date.parse(t);
/** 고친 파일의 자리로 영향을 나눈다 */
function areas(files) {
  const out = new Set();
  for (const f of files) {
    if (/^game\/tools\/event-tool\//.test(f)) out.add('이벤트맵');
    else if (/^game\/(public|art)\//.test(f)) out.add('그림 · 소리');
    else if (/^game\/(data|config)\//.test(f) || /^04-scenario\/.*\.json$/.test(f)) out.add('원고 · 자료');
    else if (/^game\/src\//.test(f)) out.add('게임 화면 · 규칙');
    else if (/^(game\/(tests|tools)|\.github)\//.test(f)) out.add('검사 · 도구');
  }
  return [...out].slice(0, 3).join(', ') || '문서';
}
const who = (ref) => (ref.startsWith('claude/') ? 'Claude' : ref.startsWith('codex/') ? 'Codex' : '확인 안 됨');
async function load() {
  const [runs, closed, open, commits] = await Promise.all([get('/actions/runs?branch=main&event=push&per_page=30'), get('/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=30'), get('/pulls?state=open&base=main&per_page=30'), get('/commits?sha=main&per_page=50')]);
  const was = new Map((kept?.merged ?? []).map((p) => [p.no, p]));
  const merged = await Promise.all((closed ?? []).filter((p) => p.merged_at).sort((a, b) => day(b.merged_at) - day(a.merged_at)).slice(0, 6).map(async (p) => was.get(p.number) ?? { no: p.number, title: p.title, who: who(p.head.ref), at: p.merged_at, area: areas(((await get(`/pulls/${p.number}/files?per_page=100`)) ?? []).map((f) => f.filename)) }));
  const stuck = (await Promise.all((open ?? []).slice(0, 5).map((p) => get(`/pulls/${p.number}`)))).filter((p) => p?.mergeable === false).map((p) => ({ no: p.number, title: p.title }));
  // 작업 번호가 적힌 PR과 커밋
  const refs = {}, see = (text, x) => { for (const no of new Set(String(text).match(/\b(EVT|TXT|BAL|AST|SYS|UX)-[0-9a-z]{6}\b/g))) (refs[no] ??= []).push(x); };
  for (const p of open ?? []) see(`${p.title}\n${p.body}\n${p.head?.ref}`, { kind: 'open', text: `PR #${p.number}`, at: p.created_at, url: p.html_url });
  for (const p of closed ?? []) if (p.merged_at) see(`${p.title}\n${p.body}`, { kind: 'merged', text: `PR #${p.number}`, sha: p.merge_commit_sha, at: p.merged_at, url: p.html_url });
  for (const c of commits ?? []) see(c.commit.message, { kind: 'commit', text: c.sha.slice(0, 8), sha: c.sha, at: c.commit.committer.date, url: c.html_url });
  return { at: Date.now(), refs, merged, stuck, runs: (runs?.workflow_runs ?? []).map((r) => ({ job: r.path.split('/').at(-1).split('@')[0], sha: r.head_sha, state: r.status === 'completed' ? r.conclusion : 'running', at: r.updated_at, made: r.head_commit?.timestamp ?? r.created_at, url: r.html_url })) };
}
export const git = () => kept;
export const gitFailed = () => failed > 0;
/** force = 「새로 확인」. 다 읽으면 done()을 부른다 */
export async function readGit(done, force) {
  if (busy || (!force && Date.now() - Math.max(kept?.at ?? 0, failed) < EVERY)) return;
  busy = true;
  try { kept = await load(); failed = 0; try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* 못 남기면 이번 화면에서만 */ } } catch { failed = Date.now(); }
  busy = false; done();
}
/** 작업 하나(game-check.yml 등)의 지금 버전 상태 { state: ok · bad · run · old · new · none · lost, at, sha, url } */
export function jobState(file, { sha, at }) {
  if (!kept) return { state: 'lost' };
  const own = kept.runs.filter((r) => r.job === file), here = own.find((r) => r.sha === sha);
  if (here) return { ...here, state: here.state === 'running' ? 'run' : here.state === 'success' ? 'ok' : ['cancelled', 'skipped'].includes(here.state) ? 'none' : 'bad' };
  const last = own.find((r) => r.state === 'success');
  return last ? { ...last, state: day(last.made) > day(at) ? 'new' : 'old' } : { state: 'none' };
}
/** 병합한 것이 배포됐는가: 성공한 마지막 배포의 커밋이 병합보다 늦다 */
export function deployed(p) { const live = kept?.runs.find((r) => r.job === 'pages.yml' && r.state === 'success'); return !!live && day(live.made) >= day(p.at) - 5000; }
