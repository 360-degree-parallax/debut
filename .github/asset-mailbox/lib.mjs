// 에셋 우편함 이슈 중계: 이슈 댓글을 읽어 작업 상태를 다시 계산한다.
// 저장소를 두지 않는다. 매번 이슈 댓글 전체(+이어받은 요약)로부터 같은 결과를 만든다.

export const AGENTS = new Set(['claude', 'codex', 'muse']);
export const BOT_LOGIN = 'github-actions[bot]';
export const ROLLOVER_AT = 2400; // 이슈당 댓글 2,500개에서 더 못 단다는 보고가 있어 여유를 둔다
const NAMES = { claude: 'Claude', codex: 'Codex', muse: 'Muse', mailbox: 'Mailbox' };
const NEXT = { null: ['queued', 'blocked', 'failed'], queued: ['running', 'blocked', 'failed'], running: ['ready', 'blocked', 'failed'] };
const TERMINAL = new Set(['ready', 'blocked', 'failed']);
const JOB_ID = /^job_[A-Za-z0-9_-]{4,64}$/;

// 첫 줄 머리표: [Claude → Codex] / [Muse → Claude] / [Mailbox → Codex]
export function header(body) {
  const m = /^\s*\[(Claude|Codex|Muse|Mailbox)\s*(?:→|->)\s*(Claude|Codex|Muse|All)\]/i.exec(String(body ?? ''));
  return m ? { from: m[1].toLowerCase(), to: m[2].toLowerCase() } : null;
}

// ```asset-mailbox ... ``` 안의 JSON 하나씩. 깨진 블록은 오류로 돌려준다.
export function blocks(body) {
  const out = [];
  for (const m of String(body ?? '').matchAll(/```asset-mailbox[ \t]*\r?\n([\s\S]*?)```/g)) {
    try { out.push({ ok: true, value: JSON.parse(m[1]) }); } catch (e) { out.push({ ok: false, error: `JSON을 읽지 못함: ${e.message}` }); }
  }
  return out;
}

export const hiddenMarks = (body) => [...String(body ?? '').matchAll(/<!-- asset-mailbox:(\w+) ([^>]*?) -->/g)].map((m) => ({ kind: m[1], value: m[2].trim() }));

// 믿는 작성자: 에이전트 셋은 저장소 소유자 계정으로 올린다(AGENT-WORKFLOWS 「PR 댓글 소통」). 우편함 알림은 워크플로 봇만.
export function trusted(c, { extraLogins = [] } = {}) {
  const login = c.user?.login;
  if (login === BOT_LOGIN) return 'bot';
  if (c.author_association === 'OWNER' || extraLogins.includes(login)) return 'agent';
  return null;
}

export function reduce(comments, { carry = null, extraLogins = [] } = {}) {
  const jobs = new Map(); // key job#rev
  const seen = new Set(); // job#rev#seq
  const notices = new Set(); // 이미 단 알림: job#rev#seq
  const messages = new Map(); // 같은 msg 표식은 한 번만 센다
  const problems = [];
  let duplicates = 0;
  if (carry) for (const j of carry.jobs ?? []) { jobs.set(`${j.job_id}#${j.revision}`, { ...j }); for (let s = 1; s <= j.seq; s++) seen.add(`${j.job_id}#${j.revision}#${s}`); }
  if (carry) for (const k of carry.notices ?? []) notices.add(k);

  for (const c of comments) {
    const who = trusted(c, { extraLogins });
    if (!who) continue; // 공개 저장소: 다른 사람 댓글은 읽지 않는다
    const h = header(c.body);
    for (const mk of hiddenMarks(c.body)) {
      if (who === 'bot' && mk.kind === 'notice') notices.add(mk.value);
      if (who === 'agent' && mk.kind === 'msg') {
        if (messages.has(mk.value)) duplicates++; else messages.set(mk.value, c.html_url);
      }
    }
    if (who !== 'agent') continue;
    if (!h || !AGENTS.has(h.from)) { if (blocks(c.body).length) problems.push({ url: c.html_url, why: '첫 줄 머리표([보낸 쪽 → 받는 쪽])가 없어 블록을 읽지 않음' }); continue; }
    for (const b of blocks(c.body)) {
      if (!b.ok) { problems.push({ url: c.html_url, why: b.error }); continue; }
      const v = b.value; const kind = v.kind ?? (v.status ? 'event' : v.brief ? 'job' : null);
      const key = `${v.job_id}#${v.revision}`;
      if (!JOB_ID.test(String(v.job_id ?? '')) || !Number.isInteger(v.revision) || v.revision < 1) { problems.push({ url: c.html_url, why: 'job_id 또는 revision 형식이 맞지 않음' }); continue; }
      if (kind === 'job') {
        if (jobs.has(key)) { duplicates++; continue; } // 같은 job_id·revision 재전송은 새 작업이 아님
        if (!AGENTS.has(v.worker)) { problems.push({ url: c.html_url, why: 'worker가 claude·codex·muse 중 하나가 아님' }); continue; }
        jobs.set(key, { job_id: v.job_id, revision: v.revision, worker: v.worker, requested_by: h.from, brief: String(v.brief ?? '').slice(0, 200), status: null, seq: 0, message: '', artifact_refs: [], verified: null, request_url: c.html_url, updated_url: c.html_url, at: c.created_at });
      } else if (kind === 'event') {
        const j = jobs.get(key);
        const sk = `${key}#${v.seq}`;
        if (!j) { problems.push({ url: c.html_url, why: `${key} 접수 기록이 없는 상태 이벤트` }); continue; }
        if (!Number.isInteger(v.seq) || v.seq < 1) { problems.push({ url: c.html_url, why: 'seq는 1 이상 정수' }); continue; }
        if (seen.has(sk)) { duplicates++; continue; } // 같은 job_id·revision·seq는 한 번만
        if (h.from !== j.worker) { problems.push({ url: c.html_url, why: `${key}의 작업자는 ${j.worker}인데 ${h.from}이 상태를 보냄` }); continue; }
        if (v.seq <= j.seq) { problems.push({ url: c.html_url, why: `seq ${v.seq}가 이미 받은 ${j.seq}보다 작음` }); continue; }
        if (!(NEXT[j.status] ?? []).includes(v.status)) { problems.push({ url: c.html_url, why: `${j.status ?? '접수 전'} → ${v.status} 전이는 허용 안 됨` }); continue; }
        seen.add(sk);
        Object.assign(j, { status: v.status, seq: v.seq, message: String(v.message ?? '').slice(0, 300), artifact_refs: Array.isArray(v.artifact_refs) ? v.artifact_refs.slice(0, 5) : [], updated_url: c.html_url, at: v.timestamp ?? c.created_at });
      } else if (kind === 'verify') {
        // 뮤즈 결과 파일은 공개 이슈에 링크하지 않는다. 작업자가 아닌 쪽(보통 요청한 쪽)이 파일을 받아 열어 본 뒤에만 ready로 본다.
        const j = jobs.get(key);
        if (!j || h.from === j.worker) { problems.push({ url: c.html_url, why: '파일 확인 기록은 작업자가 아닌 쪽이, 접수된 작업에만' }); continue; }
        if (j.status !== 'ready' || v.seq !== j.seq) { problems.push({ url: c.html_url, why: `확인 기록의 seq ${v.seq}가 현재 ready seq ${j.seq}와 다름` }); continue; }
        j.verified = { by: h.from, ok: v.ok === true, sha256: String(v.sha256 ?? '').slice(0, 64), note: String(v.note ?? '').slice(0, 200), url: c.html_url };
      } else problems.push({ url: c.html_url, why: 'kind는 job·event·verify 중 하나' });
    }
  }
  return { jobs: [...jobs.values()], notices, messages, problems, duplicates };
}

// 화면에 보일 상태. ready는 「검토 가능」이고 채택·게임 반영이 아니다.
export function shown(j) {
  if (j.status === 'ready' && j.worker === 'muse') return j.verified?.ok ? 'ready' : j.verified ? 'blocked' : 'checking';
  return j.status ?? 'requested';
}
const LABEL = { requested: '요청됨', queued: '접수', running: '진행 중', checking: '파일 확인 대기', ready: '검토 가능', blocked: '막힘', failed: '실패' };

export function noticesToPost(state) {
  const out = [];
  for (const j of state.jobs) {
    const s = shown(j);
    if (!['ready', 'blocked', 'failed'].includes(s)) continue;
    const key = `${j.job_id}#${j.revision}#${j.seq}`;
    if (!state.notices.has(key)) out.push({ key, job: j, shown: s });
  }
  return out;
}

const cell = (t) => String(t ?? '').replace(/[|\r\n<>]/g, ' ').replace(/@/g, '@\u200b').slice(0, 120);

export function noticeBody({ key, job, shown: s }, to) {
  const lines = [
    `[Mailbox → ${NAMES[to] ?? 'All'}] ${job.job_id} r${job.revision}: ${LABEL[s]}`,
    '',
    `- 작업자: ${NAMES[job.worker]} · seq ${job.seq} · 요청: ${NAMES[job.requested_by]}`,
    `- 내용: ${cell(job.message) || '(없음)'}`,
    `- 근거 댓글: ${job.updated_url}`,
  ];
  if (s === 'ready') lines.push('- 검토 가능하다는 뜻이고, 채택이나 게임 반영은 아니에요.');
  if (s === 'blocked' && job.verified && !job.verified.ok) lines.push('- 우편함이 결과 파일을 열지 못해 ready로 올리지 않았어요.');
  lines.push('', `<!-- asset-mailbox:notice ${key} -->`);
  return lines.join('\n');
}

export function renderBoard(state, { channel, prev = null, next = null } = {}) {
  const rows = state.jobs.slice().sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 30)
    .map((j) => `| \`${j.job_id}\` | r${j.revision} | ${NAMES[j.worker]} | ${LABEL[shown(j)]} | ${j.seq} | ${cell(j.message)} |`);
  const carry = { jobs: state.jobs.filter((j) => !TERMINAL.has(j.status) || shown(j) === 'checking'), notices: [...state.notices] };
  return [
    '<!-- asset-mailbox:board:start -->',
    `### 작업 현황 (${NAMES[channel] ?? channel} 채널, 워크플로가 자동으로 고침)`,
    prev ? `이전 이슈: #${prev}` : '',
    next ? `**이어지는 이슈: #${next}**` : '',
    '',
    '| job_id | rev | 작업자 | 상태 | seq | 마지막 메시지 |',
    '|---|---|---|---|---|---|',
    ...(rows.length ? rows : ['| (없음) | | | | | |']),
    '',
    `중복 무시 ${state.duplicates}건 · 읽지 않은 댓글 ${state.problems.length}건${state.problems.length ? `: ${state.problems.slice(-5).map((p) => `${p.url} (${cell(p.why)})`).join(' · ')}` : ''}`,
    `<!-- asset-mailbox:carry ${Buffer.from(JSON.stringify(carry)).toString('base64')} -->`,
    '<!-- asset-mailbox:board:end -->',
  ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');
}

export function readIssueMeta(body) {
  const marks = hiddenMarks(body);
  const channel = marks.find((m) => m.kind === 'channel')?.value ?? null;
  const prev = Number(marks.find((m) => m.kind === 'prev')?.value) || null;
  const decode = (kind) => { const raw = marks.find((m) => m.kind === kind)?.value; if (!raw) return null; try { return JSON.parse(Buffer.from(raw, 'base64').toString('utf8')); } catch { return null; } };
  const next = Number(marks.find((m) => m.kind === 'next')?.value) || null;
  // inherit: 이전 이슈에서 넘겨받은 미완료 작업(이 이슈 본문에 한 번 적힘). carry: 이 이슈 현황판의 최신 요약(다음 이슈로 넘길 것).
  return { channel, prev, next, inherit: decode('inherit'), carry: decode('carry') };
}

export function withBoard(body, board) {
  const s = String(body ?? '');
  const re = /<!-- asset-mailbox:board:start -->[\s\S]*?<!-- asset-mailbox:board:end -->/;
  return re.test(s) ? s.replace(re, board) : `${s.trimEnd()}\n\n${board}\n`;
}
