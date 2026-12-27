// 모든 data/*.json 글 검사(DEC-100 · Codex 글 작업용). 글 = 띄어쓰기가 있거나 한글이 든 문자열(id 같은 '가드_낮음' · 영문 키는 뺌).
// ① 숨김 값 낱말이 화면 글에 없음(이미 있던 설명 글 몇 곳은 ALLOW) ② 변수 {…}는 이미 쓰는 이름만(새 변수는 Claude에게 구조 요청).
import { describe, expect, it } from 'vitest';
const HIDDEN = ['라포', '가드', '케미', '콤비', '크랙', '충성', '기질', '화법', '포텐'];
const ALLOW = new Set([
  'opening.json.routes.street.desc', 'opening.json.potentialLabel', 'opening.json.select.hint',
  'hand.json.rest[2].note', 'idol-types.json.growth[0].note', 'idol-types.json.growth[14].name',
]);
const VAR = /\{([^{}:\s"]+)(?::[^{}]*)?\}/g;
/** 답에 적는 지표({표승재::호감도+2}). 화면에는 글로 나오지 않고 게이지로 바뀐다 */
const FX = /^\{(표승재|진태건|남도하|안준희|그룹|나)::[^{}]+\}$/;
const isText = (s: string) => s.includes(' ') || !(s.includes('_') || /^[\x00-\x7f]*$/.test(s));

function walk(o: unknown, path: string, out: [string, string][]): void {
  if (typeof o === 'string') { if (isText(o)) out.push([path, o]); return; }
  if (Array.isArray(o)) { o.forEach((v, i) => walk(v, `${path}[${i}]`, out)); return; }
  if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (!k.startsWith('_')) walk(v, `${path}.${k}`, out);
}
const FILES = import.meta.glob('../data/*.json', { eager: true, import: 'default' }) as Record<string, unknown>;
const all: [string, string][] = [];
for (const [f, d] of Object.entries(FILES)) walk(d, f.replace('../data/', ''), all);

const KNOWN = new Set(['A', 'adv', 'B', 'avg', 'cards', 'm', 'n', 'name', 'practice', 'rest', 'target', 'w', '고향', '곡', '시각', '그룹', '기자', '날', '날짜', '닉', '대상', '대회', '라운드', '라이벌', '라이벌멤버', '라이벌회사', '리더', '메달', '무대', '방향', '사건', '상', '상대', '새이름', '선물', '센터', '쇼', '시상식', '실력', '옷', '싫어함', '어떻게', '업무', '유형', '이름', '이름A', '이름B', '이름들', '종목', '좋아함', '축', '출신', '취미', '친구', '결과', '남은', '업무', '평가', '칸', '출처', '마감', '콘셉트', '타이틀', '특기', '특집', '회사', '짝', '부름', '부르는이', '형', '야', '후보', '문', 'time', 'left', 'max', '제목', '일정', '옮김', '활동', '능력', '전', '후']);

describe('data 글 전체 검사', () => {
  it('숨김 값 낱말이 화면 글에 없다', () => {
    const bad = all.filter(([p, t]) => !ALLOW.has(p) && HIDDEN.some((h) => t.includes(h))).map(([p, t]) => `${p}: ${t.slice(0, 40)}`);
    expect(bad).toEqual([]);
  });
  it('변수 이름은 이미 쓰는 것만', () => {
    const bad = new Set<string>();
    for (const [p, t] of all) for (const m of t.matchAll(VAR)) if (!KNOWN.has(m[1]!) && !FX.test(m[0])) bad.add(`${p}: {${m[1]}}`);
    expect([...bad]).toEqual([]);
  });
});
