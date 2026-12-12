// 비주얼 노벨 대화 화면(VnStage)의 순수 계산: 문장 나누기 · 타자 글자 수 · 말하는 사람 · 빛깔 · 그림 배율.
// 화면 · 브라우저 API 없음 — 시험(tests/vn.test.ts)이 직접 부른다.

export interface VnLine { who: string; name?: string; text: string; mood?: string }

/** 문장 끝(. ! ? … 뒤 공백 · 줄바꿈)에서 끊고, max줄을 넘으면 이웃 문장을 묶어 max줄로 맞춤. 빈 글은 []. */
export function splitSentences(text: string, max = 3): string[] {
  const parts = text.split(/\n+/).flatMap((p) => p.split(/(?<=[.!?…。]["'”’)」』]*)\s+/u)).map((p) => p.trim()).filter(Boolean);
  if (parts.length <= max) return parts;
  const size = Math.ceil(parts.length / max);
  const out: string[] = [];
  for (let i = 0; i < parts.length; i += size) out.push(parts.slice(i, i + size).join(' '));
  return out;
}

/** 타자 효과로 지금 보일 글자 수: 한 번에 한 글자, 전체를 넘지 않음. */
export const typeNext = (n: number, total: number): number => Math.min(total, n + 1);
/** 글을 n글자만 자르고 나머지를 돌려줌(나머지는 안 보이게 자리만 차지 — 줄 바꿈이 흔들리지 않음). */
export function typeSplit(chars: string[], n: number): [string, string] {
  const k = Math.max(0, Math.min(chars.length, n));
  return [chars.slice(0, k).join(''), chars.slice(k).join('')];
}

/** 지금 말하는 사람: idx까지 보인 줄 중 마지막 비(非)매니저 줄의 who(무대에 선 사람일 때만). 없으면 null. 매니저·해설 줄은 바꾸지 않음. */
export function activeSpeaker(lines: readonly VnLine[], idx: number, cast: readonly string[], me = 'manager'): string | null {
  for (let i = Math.min(idx, lines.length - 1); i >= 0; i--) {
    const w = lines[i]!.who;
    if (w === me || !w) continue;
    return cast.includes(w) ? w : null;
  }
  return null;
}

/** 이름표 빛깔 번호(0~3): 무대에 선 순서, 없으면 글자 합. 해설 · 매니저는 null(중립). */
export function toneOf(who: string, cast: readonly string[], me = 'manager'): number | null {
  if (!who || who === me) return null;
  const i = cast.indexOf(who);
  if (i >= 0) return i % 4;
  let h = 0;
  for (const c of who) h = (h + c.charCodeAt(0)) % 4;
  return h;
}

/** 글 한 번 탭에 보일 길이(글자 수). 글 상자는 1~2줄이라 이만큼씩 끊음 */
export const CHUNK_MAX = 40;

/** 한 문장이 max보다 길 때: 쉼표 · 줄표 · 접속에서, 없으면 max 근처 공백에서 끊음 */
function splitLong(s: string, max: number): string[] {
  if (s.length <= max) return [s];
  const cut = (() => {
    const lim = Math.min(s.length - 1, max);
    for (let i = lim; i > max * 0.4; i--) if (/[,，、—–]/.test(s[i - 1]!)) return i;
    for (let i = lim; i > max * 0.4; i--) if (s[i] === ' ') return i;
    return lim;
  })();
  return [s.slice(0, cut).trim(), ...splitLong(s.slice(cut).trim(), max)].filter(Boolean);
}
/** 한 줄 글을 탭 한 번 분량(≤max자)으로 나눔: 문장 끝에서 끊고, 짧은 이웃 문장은 max 안에서 묶고, 너무 긴 문장은 쉼표 · 길이로 끊음. */
export function chunkText(text: string, max = CHUNK_MAX): string[] {
  const sents = splitSentences(text, 99).flatMap((s) => splitLong(s, max));
  const out: string[] = [];
  for (const s of sents) {
    const last = out[out.length - 1];
    if (last !== undefined && last.length + 1 + s.length <= max) out[out.length - 1] = `${last} ${s}`;
    else out.push(s);
  }
  return out;
}

/** 글 상자 한 줄에 들어갈 글자 수(17px 글자 · 좌우 여백 · ▶ 칸 뺀 폭 기준)로 한 번 탭 분량(두 줄 − 여유)을 정함. 24~44자. */
export function chunkMax(vw: number): number {
  const textW = Math.min(vw, 960) - 32 - 32 - 52;
  const perLine = Math.floor(textW / 16.5);
  return Math.max(24, Math.min(44, perLine * 2 - 3));
}

/** 전신 도트 배율(정수 1~3): 화면 높이의 약 58%까지 키우되 ×3을 넘기지 않음(64px 도트를 더 키우면 뭉개짐), n명이 가로에 겹치지 않게(한 명 폭 ≈ 35px × 배율). */
export function spriteScale(vw: number, vh: number, n: number): number {
  const byH = Math.floor((0.58 * vh) / 64);
  const byW = Math.floor(vw / (Math.max(1, n) * 35));
  return Math.max(1, Math.min(3, byH, byW));
}

/** 이름표가 있을 때 줄 앞의 「이름:」과 바깥 「」를 뗌(이름이 두 번 나오지 않게). 짝이 안 맞는 괄호는 그대로. */
export function stripSpeaker(text: string, name?: string): string {
  let s = text.trim();
  if (name) {
    const m = s.match(new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*[:：]\\s*`));
    if (m) s = s.slice(m[0].length);
  }
  if (name && s.startsWith('「') && s.endsWith('」') && !s.slice(1, -1).match(/[「」]/)) s = s.slice(1, -1).trim();
  return s;
}

/** 다음 줄로 갈 때: 타자 중이면 그 줄을 끝까지, 아니면 다음 줄. last = 마지막 줄이면 그대로. */
export type VnStep = { idx: number; done: boolean };
export function tapStep(idx: number, last: number, typing: boolean): VnStep {
  if (typing) return { idx, done: true };
  if (idx < last) return { idx: idx + 1, done: false };
  return { idx, done: true };
}
