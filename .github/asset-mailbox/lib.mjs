// 에셋 우편함 이슈 중계: 이슈 댓글을 읽어 작업 상태를 다시 계산한다.
// 따로 저장하는 곳이 없다. 매번 이슈 댓글 전체(+이전 이슈에서 넘겨받은 요약)로 같은 결과를 만든다.
// 댓글 본문은 데이터일 뿐이다. 이 코드는 댓글 내용을 실행하지 않고 JSON으로만 읽는다.

export const AGENTS = new Set(['claude', 'codex', 'muse']);
export const BOT_LOGIN = 'github-actions[bot]';
export const ROLLOVER_AT = 2400; // 이슈당 댓글 약 2,500개에서 더 못 단다는 보고가 있어 여유를 둔다
export const NAMES = { claude: 'Claude', codex: 'Codex', muse: 'Muse', mailbox: 'Mailbox', all: 'All' };
export const KO = { claude: '듀', codex: '덱스', muse: '뮤즈', mutt: '무트 님' }; // 무트 님이 부르는 이름: 덱스 = Codex, 듀 = Claude, 뮤즈 = Muse
const ALIAS = { claude: 'claude', '듀': 'claude', codex: 'codex', dex: 'codex', '덱스': 'codex', muse: 'muse', '뮤즈': 'muse', mailbox: 'mailbox', all: 'all', '모두': 'all' };
// 각자 언제 우편함을 읽는지(사용자 결정 2026-12-18). 「세션이 열린 동안만」은 그 에이전트 작업이 열려 있을 때만 읽는다는 뜻.
export const READS = { codex: '세션이 열린 동안만', muse: '세션이 열린 동안만', claude: '클라우드 예약 실행, 1시간마다' };
const NEXT = { null: ['queued', 'blocked', 'failed'], queued: ['running', 'blocked', 'failed'], running: ['ready', 'blocked', 'failed'] };
const TERMINAL = new Set(['ready', 'blocked', 'failed', 'canceled']);
const JOB_ID = /^job_[A-Za-z0-9_-]{4,64}$/;
const SHA = /^[0-9a-f]{7,40}$/;
const REF_KEYS = ['sha256', 'width', 'height', 'mime', 'bytes']; // 공개 이슈에는 파일 확인값만

// 첫 줄 머리표: [Claude → Codex] / [덱스 → 뮤즈] / [Mailbox → Codex]. 영어 · 한국어 이름 둘 다 읽는다.
export function header(body) {
  const m = /^\s*\[\s*(Claude|Codex|Dex|Muse|Mailbox|듀|덱스|뮤즈)\s*(?:→|->)\s*(Claude|Codex|Dex|Muse|All|듀|덱스|뮤즈|모두)\s*\]/i.exec(String(body ?? ''));
  return m ? { from: ALIAS[m[1].toLowerCase()], to: ALIAS[m[2].toLowerCase()] } : null;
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

// 믿는 작성자: 세 에이전트는 저장소 소유자 계정으로 올린다(AGENT-WORKFLOWS 「PR 댓글 소통」). 우편함 알림은 워크플로 봇만.
export function trusted(c, { extraLogins = [] } = {}) {
  const login = c.user?.login;
  if (login === BOT_LOGIN) return 'bot';
  if (c.author_association === 'OWNER' || extraLogins.includes(login)) return 'agent';
  return null;
}

const text = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
function cleanRefs(list, problems, url) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 5).map((a) => {
    const extra = Object.keys(a ?? {}).filter((k) => !REF_KEYS.includes(k));
    if (extra.length) problems.push({ url, why: `artifact_refs에는 확인값(${REF_KEYS.join('·')})만 적어요. 뺀 항목: ${extra.join(', ')}` });
    return Object.fromEntries(REF_KEYS.filter((k) => a?.[k] !== undefined).map((k) => [k, typeof a[k] === 'number' ? a[k] : text(a[k], 64)]));
  });
}

export function reduce(comments, { carry = null, extraLogins = [] } = {}) {
  const jobs = new Map(); // key job#rev
  const seen = new Set(); // job#rev#seq
  const notices = new Set(); // 이미 단 알림
  const messages = new Map(); // 같은 msg 표식은 한 번만 센다
  const problems = [];
  let duplicates = 0;
  let lastAt = carry?.last_at ?? null;
  if (carry) for (const j of carry.jobs ?? []) { jobs.set(`${j.job_id}#${j.revision}`, { ...j }); for (let s = 1; s <= j.seq; s++) seen.add(`${j.job_id}#${j.revision}#${s}`); }
  if (carry) for (const k of carry.notices ?? []) notices.add(k);

  for (const c of comments) {
    const who = trusted(c, { extraLogins });
    if (!who) continue; // 공개 저장소: 다른 사람 댓글은 읽지 않는다
    const url = c.html_url;
    const h = header(c.body);
    for (const mk of hiddenMarks(c.body)) {
      if (mk.kind === 'notice' && (who === 'bot' || h?.from === 'mailbox')) notices.add(mk.value); // 로컬 시험에서는 알림이 소유자 계정으로 달림
      if (who === 'agent' && mk.kind === 'msg') { if (messages.has(mk.value)) duplicates++; else messages.set(mk.value, url); }
    }
    if (who !== 'agent') continue;
    if (!h || !AGENTS.has(h.from)) { if (blocks(c.body).length) problems.push({ url, why: '첫 줄 머리표([보낸 쪽 → 받는 쪽])가 없어 블록을 읽지 않음' }); continue; }
    for (const b of blocks(c.body)) {
      if (!b.ok) { problems.push({ url, why: b.error }); continue; }
      const v = b.value;
      const kind = v.kind === 'status' ? 'event' : v.kind ?? (v.status ? 'event' : v.brief ? 'job' : null); // 뮤즈가 실제로 kind:"status"로 보냄(#260) → 상태로 읽음
      const key = `${v.job_id}#${v.revision}`;
      if (!JOB_ID.test(String(v.job_id ?? '')) || !Number.isInteger(v.revision) || v.revision < 1) { problems.push({ url, why: 'job_id 또는 revision 형식이 맞지 않음' }); continue; }
      const j = jobs.get(key);
      if (kind === 'job') {
        if (j) { duplicates++; continue; } // 같은 job_id·revision 재전송은 새 작업이 아님(한 번만 실행)
        if (!AGENTS.has(v.worker)) { problems.push({ url, why: 'worker가 claude·codex·muse 중 하나가 아님' }); continue; }
        // 담당이 받은 지시를 결과와 함께 옮겨 적은 경우(예: 채팅으로 받은 지시를 이슈에 처음 남길 때): 받는 쪽(머리표의 →)을 지시한 쪽으로 본다.
        const requester = v.worker === h.from ? (AGENTS.has(h.to) && h.to !== v.worker ? h.to : null) : h.from;
        if (!requester) { problems.push({ url, why: '자기 자신에게 맡긴 작업은 받지 않음' }); continue; }
        const baseSha = text(v.base_sha, 40).toLowerCase();
        if (baseSha && !SHA.test(baseSha)) problems.push({ url, why: 'base_sha는 7~40자리 커밋 해시' });
        // 수정은 새 revision: 끝나지 않은 옛 revision은 「새 revision으로 교체」가 되고 담당은 새 것만 가져간다.
        for (const old of jobs.values()) if (old.job_id === v.job_id && old.revision < v.revision && !old.canceled && !old.superseded && !['ready', 'blocked', 'failed'].includes(old.status)) Object.assign(old, { superseded: { by: v.revision, url, at: c.created_at }, updated_url: url, updated_at: c.created_at });
        jobs.set(key, { job_id: v.job_id, revision: v.revision, worker: v.worker, requested_by: requester, mock: v.mock === true, brief: text(v.brief, 200), base_sha: SHA.test(baseSha) ? baseSha : '', done: text(v.done ?? v.output_spec?.done, 200),
          status: null, seq: 0, message: '', cause: '', next_action: '', artifact_refs: [], verified: null, canceled: null,
          request_url: url, posted_at: c.created_at, read_at: null, updated_url: url, updated_at: c.created_at });
        lastAt = c.created_at;
        continue;
      }
      if (!j) { problems.push({ url, why: `${key} 지시가 없는데 온 ${kind ?? '블록'}` }); continue; }
      if (j.canceled) { problems.push({ url, why: `${key}는 취소된 작업` }); continue; }
      if (j.superseded && kind !== 'verify') { problems.push({ url, why: `${key}는 r${j.superseded.by}로 교체됨. 새 revision으로 보내요` }); continue; }
      if (kind === 'event') {
        const sk = `${key}#${v.seq}`;
        if (!Number.isInteger(v.seq) || v.seq < 1) { problems.push({ url, why: 'seq는 1 이상 정수' }); continue; }
        if (seen.has(sk)) { duplicates++; continue; } // 같은 job_id·revision·seq는 한 번만
        if (h.from !== j.worker) { problems.push({ url, why: `${key}의 담당은 ${j.worker}인데 ${h.from}이 상태를 보냄` }); continue; }
        if (v.seq <= j.seq) { problems.push({ url, why: `seq ${v.seq}가 이미 받은 ${j.seq}보다 작음` }); continue; }
        if (!(NEXT[j.status] ?? []).includes(v.status)) { problems.push({ url, why: `${j.status ?? '지시 등록'} → ${v.status} 전이는 허용 안 됨` }); continue; }
        if (['blocked', 'failed'].includes(v.status) && !(text(v.cause, 1) && text(v.next_action, 1))) problems.push({ url, why: `${v.status}에는 cause(원인)와 next_action(다음 행동)을 한 줄씩 적어요` });
        seen.add(sk);
        Object.assign(j, { status: v.status, seq: v.seq, message: text(v.message, 300), cause: text(v.cause, 200), next_action: text(v.next_action, 200), artifact_refs: cleanRefs(v.artifact_refs, problems, url), updated_url: url, updated_at: c.created_at });
        if (v.status === 'queued' || (!j.read_at && v.status !== 'queued')) j.read_at = c.created_at; // 담당이 접수 댓글을 단 때 = 실제로 읽은 때
        lastAt = c.created_at;
      } else if (kind === 'verify') {
        // 뮤즈 결과 파일은 공개 이슈에 올리지 않는다. 요청한 쪽이 비공개 경로로 받은 파일을 열어 본 뒤에만 검토 가능.
        if (h.from === j.worker) { problems.push({ url, why: '파일 확인은 담당이 아닌 쪽이 남김' }); continue; }
        if (j.status !== 'ready' || v.seq !== j.seq) { problems.push({ url, why: `확인 기록의 seq ${v.seq}가 지금 ready seq ${j.seq}와 다름` }); continue; }
        // 확인값이 담당이 적은 sha256과 다르면 열었어도 검토 가능으로 올리지 않는다.
        const want = j.artifact_refs.map((a) => a.sha256).filter(Boolean); const got = text(v.sha256, 64).toLowerCase();
        const mismatch = v.ok === true && want.length > 0 && !want.includes(got);
        if (mismatch) problems.push({ url, why: `${key} 파일 확인값(sha256)이 담당이 적은 값과 다름` });
        j.verified = { by: h.from, ok: v.ok === true && !mismatch, sha256: got, note: mismatch ? '확인값(sha256)이 다름' : text(v.note, 200), url, at: c.created_at };
        Object.assign(j, { updated_url: url, updated_at: c.created_at });
        lastAt = c.created_at;
      } else if (kind === 'cancel') {
        if (h.from !== j.requested_by) { problems.push({ url, why: '취소는 지시한 쪽만' }); continue; }
        if (j.status === 'ready' && (!needsFile(j) || j.verified?.ok)) { problems.push({ url, why: '이미 검토 가능한 작업은 취소 대신 무트 님이 채택하지 않으면 됨' }); continue; }
        j.canceled = { reason: text(v.reason, 200), url, at: c.created_at };
        Object.assign(j, { updated_url: url, updated_at: c.created_at });
        lastAt = c.created_at;
      } else problems.push({ url, why: 'kind는 job·event·verify·cancel 중 하나' });
    }
  }
  return { jobs: [...jobs.values()], notices, messages, problems, duplicates, lastAt };
}

// 지금 단계와 다음 차례. ready는 「검토 가능」일 뿐 채택·게임 반영이 아니다.
// 결과 파일이 있는 작업: 뮤즈 작업 전부, 또는 담당이 artifact_refs(확인값)를 적은 작업. 요청한 쪽이 열어 봐야 검토 가능.
export const needsFile = (j) => j.worker === 'muse' || (j.artifact_refs ?? []).length > 0;

export function stage(j) {
  const w = j.worker;
  if (j.canceled) return { key: 'canceled', label: '취소됨', next: null };
  if (j.superseded) return { key: 'superseded', label: `r${j.superseded.by}로 교체됨`, next: null };
  if (j.status === null) return { key: 'requested', label: `${KO[w]} 확인 대기`, next: w };
  if (j.status === 'queued') return { key: 'queued', label: '접수됨, 제작 대기', next: w };
  if (j.status === 'running') return { key: 'running', label: '제작 중', next: w };
  if (j.status === 'ready') {
    if (needsFile(j) && !j.verified?.ok) return { key: 'checking', label: j.verified ? '파일 확인 대기 (열지 못함)' : '파일 확인 대기', next: j.requested_by };
    return { key: 'ready', label: '검토 가능', next: 'mutt' };
  }
  return { key: j.status, label: j.status === 'blocked' ? '막힘' : '실패', next: j.requested_by };
}
export const shown = (j) => stage(j).key;

export function chain(j) {
  const s = stage(j).key;
  const steps = [['requested', `${KO[j.requested_by]} 지시 등록`], ['requested', `${KO[j.worker]} 확인 대기`], ['queued', '접수됨'], ['running', '제작 중']];
  if (needsFile(j)) steps.push(['checking', '파일 확인 대기']);
  steps.push(['ready', '검토 가능']);
  if (['blocked', 'failed', 'canceled', 'superseded'].includes(s)) return `${steps.slice(0, 2).map((x) => x[1]).join(' → ')} → … → **${stage(j).label}**`;
  const at = steps.findIndex((x, i) => x[0] === s && i > 0);
  return steps.map((x, i) => (i === at ? `**${x[1]}**` : x[1])).join(' → ');
}

export function noticesToPost(state) {
  const out = [];
  for (const j of state.jobs) {
    const s = shown(j);
    if (!['ready', 'blocked', 'failed', 'canceled'].includes(s)) continue;
    const key = s === 'canceled' ? `${j.job_id}#${j.revision}#cancel` : `${j.job_id}#${j.revision}#${j.seq}`;
    if (!state.notices.has(key)) out.push({ key, job: j, shown: s });
  }
  return out;
}

const cell = (t) => String(t ?? '').replace(/[|\r\n<>`]/g, ' ').replace(/@/g, '@\u200b').slice(0, 120);
export function kst(t) {
  if (!t) return '—';
  const d = new Date(new Date(t).getTime() + 9 * 3600e3).toISOString();
  return `${d.slice(5, 10)} ${d.slice(11, 16)}`;
}

export function noticeBody({ job, shown: s, key }) {
  const st = stage(job);
  const to = s === 'canceled' ? job.worker : s === 'ready' ? 'all' : job.requested_by;
  const lines = [`[Mailbox → ${NAMES[to]}] ${job.job_id} r${job.revision}: ${st.label}`, ''];
  lines.push(`- 담당: ${KO[job.worker]} · 지시: ${KO[job.requested_by]} · seq ${job.seq}`);
  if (s === 'canceled') lines.push(`- 취소 이유: ${cell(job.canceled.reason) || '(없음)'}`, '- 이 revision은 더 진행하지 않아요.');
  else if (s === 'ready') lines.push(`- 내용: ${cell(job.message) || '(없음)'}`, '- 검토 가능하다는 뜻이고, 채택이나 게임 반영은 아니에요. 채택은 무트 님이 정해요.');
  else lines.push(`- 원인: ${cell(job.cause) || '(안 적힘)'}`, `- 다음 행동: ${cell(job.next_action) || '(안 적힘)'}`);
  lines.push(`- 원래 요청: ${job.request_url}`, `- 근거 댓글: ${job.updated_url}`, '', `<!-- asset-mailbox:notice ${key} -->`);
  return lines.join('\n');
}

export function renderBoard(state, { channel, prev = null, next = null } = {}) {
  const open = state.jobs.filter((j) => stage(j).next);
  const turns = {};
  for (const j of open) turns[stage(j).next] = (turns[stage(j).next] ?? 0) + 1;
  const turnLine = Object.keys(turns).length ? Object.entries(turns).map(([who, n]) => `${KO[who]} ${n}건`).join(' · ') : '없음';
  const sorted = state.jobs.slice().sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at))).slice(0, 30);
  const rows = sorted.map((j) => {
    const st = stage(j);
    const shaCell = j.base_sha ? j.base_sha.slice(0, 7) : '—';
    return `| ${j.job_id} r${j.revision}${j.mock ? ' (모의)' : ''} | ${KO[j.worker]} | ${st.label} | ${st.next ? KO[st.next] : '—'} | ${kst(j.posted_at)} / ${j.read_at ? kst(j.read_at) : '안 읽음'} | ${shaCell} | [요청](${j.request_url}) · [최근](${j.updated_url}) |`;
  });
  // 첫 줄들: 작업마다 다음 차례 · 단계 줄 · 원래 요청 링크(무트 님 지시 2026-12-18). 검토 가능(다음 차례 무트 님)은 맨 뒤.
  const rank = (j) => (stage(j).next === 'mutt' ? 1 : 0);
  const details = sorted.filter((j) => stage(j).next).sort((a, b) => rank(a) - rank(b) || String(a.updated_at).localeCompare(String(b.updated_at))).slice(0, 10).map((j) => {
    const st = stage(j);
    const extra = ['blocked', 'failed'].includes(st.key) ? ` · 원인: ${cell(j.cause) || '안 적힘'} · 다음 행동: ${cell(j.next_action) || '안 적힘'}` : st.key === 'checking' && j.verified ? ` · 열지 못함: ${cell(j.verified.note) || '이유 안 적힘'}` : '';
    return `- **${KO[st.next]} 차례** · ${j.job_id} r${j.revision}${j.mock ? ' (모의)' : ''}: ${chain(j)} · [원래 요청](${j.request_url})${j.done ? ` · 완료 조건: ${cell(j.done)}` : ''}${extra}`;
  });
  const carry = { jobs: state.jobs.filter((j) => !j.superseded && (!TERMINAL.has(j.canceled ? 'canceled' : j.status) || shown(j) === 'checking')), notices: [...state.notices], last_at: state.lastAt };
  return [
    '<!-- asset-mailbox:board:start -->',
    `**다음 차례: ${turnLine}** · 마지막 갱신 ${kst(state.lastAt)} KST`,
    ...details,
    '',
    `### 작업 현황 (${NAMES[channel] ?? channel} 우편함, 워크플로가 자동으로 고침)`,
    prev ? `이전 이슈: #${prev}` : '',
    next ? `**이어지는 이슈: #${next}**` : '',
    '',
    '| 작업 | 담당 | 지금 단계 | 다음 차례 | 올라감 / 담당이 읽음 | 기준 SHA | 댓글 |',
    '|---|---|---|---|---|---|---|',
    ...(rows.length ? rows : ['| (없음) | | | | | | |']),
    '',
    `「올라감」은 지시 댓글이 GitHub에 달린 시각, 「담당이 읽음」은 담당이 접수(queued) 댓글을 단 시각이에요. 읽는 때: 덱스 ${READS.codex} · 뮤즈 ${READS.muse} · 듀 ${READS.claude}.`,
    '「검토 가능」은 채택이나 게임 반영이 아니에요. 결과 파일은 이 이슈에 올리지 않고 비공개 공유 폴더나 채팅으로 전달해요.',
    `중복 무시 ${state.duplicates}건 · 읽지 않은 블록 ${state.problems.length}건${state.problems.length ? `: ${state.problems.slice(-5).map((p) => `${p.url} (${cell(p.why)})`).join(' · ')}` : ''}`,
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
