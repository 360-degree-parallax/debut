#!/usr/bin/env node
// 작업 전 막는 것(AGENTS.md의 절대 규칙만): 만들어진 파일 직접 고치기 · play/ 커밋 · 세로 화면 CSS · 키 값 · main 강제 push
export function check(tool, input) {
  if (tool === 'Bash') {
    const cmd = String(input.command ?? '');
    const push = cmd.match(/\bgit\b[^\n;&|]*\bpush\b([^\n;&|]*)/)?.[1];
    if (push !== undefined) {
      const args = push.trim().split(/\s+/).filter(Boolean);
      const force = args.some((a) => a === '-f' || a.startsWith('--force') || a.startsWith('+'));
      const names = args.filter((a) => !a.startsWith('-'));
      if (force && (names.length < 2 || names.some((a) => /(^|[:+/])main$/.test(a)))) return 'main 강제 push 금지. 원격에 없는 커밋이 있으면 합친 뒤 다시 push합니다.';
    }
    if (/\bgit\b[^\n;&|]*\badd\b[^\n;&|]*\s(\.\/)?play(\/|\s|$)/.test(cmd)) return 'play/ 빌드 결과는 커밋하지 않습니다. Pages가 main에서 직접 빌드합니다.';
    return null;
  }
  const path = String(input.file_path ?? '').replaceAll('\\', '/');
  const text = String(input.new_string ?? input.content ?? '');
  if (/\/04-scenario\/event-map\.(html|json)$/.test(path)) return '만들어진 파일입니다. 원본을 고친 뒤 python3 04-scenario/event-map.py로 다시 만듭니다.';
  if (/\/debut[^/]*\/play\//.test(path)) return 'play/는 빌드 결과입니다. game/src를 고칩니다.';
  if (/\/game\/.*\.(css|tsx?)$/.test(path) && /@media[^{]*orientation\s*:\s*portrait/.test(text) && !/orientation\s*:\s*portrait/.test(String(input.old_string ?? '')))
    return '가로 화면만 만듭니다(DEC-193). 세로용 CSS를 새로 넣지 않습니다.';
  if (/sk-ant-[A-Za-z0-9_-]{20,}|\bpst-[A-Za-z0-9]{30,}|\bghp_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{30,}|AKIA[0-9A-Z]{16}\b/.test(text)) return '키 값으로 보이는 글이 있습니다. 공개 저장소이니 코드 · 문서에 넣지 않습니다.';
  return null;
}
if (import.meta.main ?? process.argv[1]?.endsWith('guard.mjs')) {
  let raw = '';
  for await (const d of process.stdin) raw += d;
  try {
    const j = JSON.parse(raw), why = check(j.tool_name, j.tool_input ?? {});
    if (why) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: why } }));
  } catch { /* 읽지 못하면 막지 않음 */ }
}
