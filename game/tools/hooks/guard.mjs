#!/usr/bin/env node
// 작업 전 막는 것(AGENTS.md의 절대 규칙만): 만들어진 파일 직접 고치기 · play/ 커밋 · 세로 화면 CSS · 키 값 · main 강제 push
import { TOOL, isLocked, LOCKED } from '../event-lock.mjs';

const LOCK = `이벤트 자료는 이벤트 툴로만 고칩니다(${TOOL}). 툴에서 저장하면 04-scenario/event-inbox/*.json으로 올라가고 game/tools/event-apply.mjs가 넣습니다. 직접 고치지 않습니다.`;
const NAMES = new Set(LOCKED.map((f) => f.split('/').pop()));

/** 셸 글을 명령 토막으로 나눈다. 따옴표 안의 ; | > 는 글자로 본다 */
function segments(cmd) {
  const out = [[]];
  let word = null;
  const end = () => { if (word !== null) out.at(-1).push(word); word = null; };
  for (const m of cmd.matchAll(/'([^']*)'|"((?:\\.|[^"\\])*)"|\\([\s\S])|(\d*&?>>?[|&]?)|(&&|\|\||[;|&\n()<])|([ \t]+)|([^'"\\\d&>;|\n()< \t]+|[\s\S])/g)) {
    const [, single, double, esc, redirect, sep, space, plain] = m;
    if (redirect) { if (/^\d+$/.test(word ?? '')) word = null; end(); out.at(-1).push({ redirect }); } else if (sep) { end(); out.push([]); } else if (space) end();
    else word = (word ?? '') + (single ?? double ?? esc ?? plain);
  }
  end();
  return out;
}

/** 잠근 파일에 쓰는 뚜렷한 꼴만 본다. 변수 · xargs · 스크립트 파일을 거치는 것은 GitHub 검사가 잡는다 */
function writesLocked(cmd) {
  const inData = /\bcd\s+[^;&|\n]*\bdata\b/.test(cmd);
  const hit = (w) => typeof w === 'string' && (isLocked(w) || (/(^|\/)data\/[^/]*\*[^/]*$|(^|\/)game\/data\/?$/.test(w)) ||
    (NAMES.has(w.replace(/^(\.\/)?(data\/)?/, '')) && (inData || /^(\.\/)?data\//.test(w))));
  // heredoc 본문은 명령이 아니다. 다만 해석기에 넘긴 글에서 쓰는 함수와 잠근 파일이 함께 보이면 막는다
  const shell = cmd.replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2(?=\n|$)/g, '$3');
  if (/\b(node|python3?|ruby|perl)\b[^\n]*(\s-[a-z]*[ec]\b|<<)/.test(cmd) && /writeFile|appendFile|write_text|json\.dump\(|open\([^)]*,\s*['"][wa]|rmSync|unlink|renameSync/.test(cmd) &&
    cmd.split(/['"`\s(),=]+/).some(hit)) return true;
  return segments(shell).some((parts) => {
    if (parts.some((w, i) => w.redirect && hit(parts[i + 1]))) return true;
    const words = parts.filter((w, i) => typeof w === 'string' && !parts[i - 1]?.redirect);
    while (words.length && /^(\w+=.*|sudo|env|command|nice|time|then|do|else)$/.test(words[0])) words.shift();
    const [name = '', ...args] = words, files = args.filter((a) => !a.startsWith('-')), bin = name.split('/').pop();
    if (/^(tee|mv|rm|truncate|shred|unlink)$/.test(bin)) return args.some(hit);
    if (/^(sed|perl)$/.test(bin)) return args.some((a) => /^(--in-place|-[a-zA-Z]*i)/.test(a)) && args.some(hit);
    if (/^(cp|install|rsync|ln)$/.test(bin)) return hit(files.at(-1)) || args.some((a, i) => /^(-t|--target-directory=)/.test(a) && hit(a.replace(/^(-t|--target-directory=)/, '') || args[i + 1]));
    if (bin === 'dd') return args.some((a) => a.startsWith('of=') && hit(a.slice(3)));
    if (bin === 'git') return /^(rm|mv)$/.test(files[0] ?? '') && args.some(hit);
    return false;
  });
}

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
    if (writesLocked(cmd)) return LOCK;
    return null;
  }
  const path = String(input.file_path ?? '').replaceAll('\\', '/');
  const text = String(input.new_string ?? input.content ?? '');
  if (isLocked(path)) return LOCK;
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
